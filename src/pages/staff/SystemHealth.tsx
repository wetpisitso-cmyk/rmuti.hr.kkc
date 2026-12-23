import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Activity,
  Database,
  Cloud,
  HardDrive,
  Bell,
  CheckCircle2,
  CircleHelp,
  AlertTriangle,
  CircleX,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";
import { dateTH, numberTH } from "../../lib/format";
import {
  healthSchema,
  probe,
  summary,
  storageChecks,
  sizeLabel,
  levelNames,
  type Level,
  type Check,
  type Probe,
} from "../../lib/system-health";
import "./system-health.css";

const icons = {
  ok: CheckCircle2,
  error: CircleX,
  warning: AlertTriangle,
  unknown: CircleHelp,
};
const unavailable: Check = { level: "unknown", detail: "รอข้อมูลจากฐานข้อมูล" };
function measured(p: Probe<unknown>, ok: string, fail: string): Check {
  return p.ok
    ? { level: "ok", detail: ok, ms: p.ms }
    : {
        level: "error",
        detail: (p.timeout ? "เกินเวลารอ 12 วินาที · " : "") + fail,
        ms: p.ms,
      };
}
async function scan() {
  const [web, auth, db, metrics, drive] = await Promise.all([
    probe(async (signal) => {
      const response = await fetch(
        new URL(import.meta.env.BASE_URL, location.origin),
        { signal, method: "HEAD", cache: "no-store" },
      );
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        throw Error();
    }),
    probe(async () => {
      const r = await supabase.auth.getUser();
      if (r.error || !r.data.user) throw Error();
    }),
    probe(async (signal) => {
      const r = await supabase
        .from("recruitment_rounds")
        .select("id", { head: true })
        .limit(1)
        .abortSignal(signal);
      if (r.error) throw Error();
    }),
    probe(async (signal) => {
      const r = await supabase.rpc("admin_system_health").abortSignal(signal);
      if (r.error) throw Error();
      return healthSchema.parse(r.data);
    }),
    probe(async (signal) => {
      const { data, error } = await supabase.functions.invoke(
        "check-drive-connection",
        { body: {}, signal },
      );
      if (error || typeof data?.connected !== "boolean") throw Error();
      return data.connected === true;
    }),
  ]);
  const m = metrics.ok ? metrics.value : null;
  const gd = measured(
    drive,
    "บัญชีบริการมีสิทธิ์สร้างไฟล์ในโฟลเดอร์",
    "ตรวจการเชื่อมต่อบริการ Google Drive",
  );
  if (drive.ok && !drive.value) {
    gd.level = m?.provider === "supabase" ? "warning" : "error";
    gd.detail = "ตรวจสิทธิ์บัญชีบริการและการแชร์โฟลเดอร์ Google Drive";
  }
  const checks = [
    measured(web, "หน้าแรกตอบกลับจากเครือข่ายนี้", "ลองเปิดหน้าแรกและตรวจเครือข่าย"),
    measured(auth, "ยืนยันบัญชีที่กำลังใช้งานได้", "ตรวจเครือข่ายหรือลองเข้าสู่ระบบอีกครั้ง"),
    measured(db, "อ่านตารางรอบรับสมัครได้", "ตรวจการเชื่อมต่อ Supabase และสิทธิ์อ่าน"),
    measured(
      metrics,
      "อ่านข้อมูลสรุปสำหรับผู้ดูแลได้",
      "ตรวจสิทธิ์แอดมินและฟังก์ชัน admin_system_health",
    ),
    gd,
    ...(m ? storageChecks(m) : Array<Check>(4).fill(unavailable)),
  ];
  return { checks, m, at: new Date().toISOString() };
}
const names = [
  "เว็บไซต์รับสมัคร",
  "การยืนยันตัวตน",
  "ฐานข้อมูล Supabase",
  "ข้อมูลสรุป",
  "Google Drive",
  "ปลายทางอัปโหลด",
  "Supabase Storage",
  "ประวัติสำรองไฟล์",
  "คิวจัดการไฟล์",
];
function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
function Status({ level }: { level: Level }) {
  const Icon = icons[level];
  return (
    <span className={"sh-status sh-" + level}>
      <Icon size={16} />
      {levelNames[level]}
    </span>
  );
}
export default function SystemHealth() {
  const auth = useAuth();
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  const [auto, setAuto] = useState(true);
  const [onlyIssues, setOnlyIssues] = useState(false);
  const q = useQuery({
    queryKey: ["admin-system-health", auth.session?.user.id],
    enabled: auth.role === "admin" && online,
    queryFn: scan,
    retry: false,
    refetchInterval: auto ? 300000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: auto,
    refetchOnReconnect: true,
    refetchOnMount: "always",
  });
  const checks = q.data?.checks || [];
  const m = q.data?.m;
  const issues = checks.filter((c) => c.level !== "ok").length;
  const state = !online || q.isError ? "unknown" : summary(checks);
  const items = [
    {
      icon: Database,
      name: "ฐานข้อมูล",
      value: m ? sizeLabel(m.dbBytes) : "—",
      info: "ขนาดฐานข้อมูล PostgreSQL",
    },
    {
      icon: HardDrive,
      name: "Supabase Storage",
      value: m ? sizeLabel(m.storage.bytes) : "—",
      info: m
        ? numberTH(m.storage.objects) + " ไฟล์ทุกพื้นที่ รวมเฉพาะขนาดที่ทราบ"
        : "รอข้อมูล",
    },
    {
      icon: Cloud,
      name: "เอกสารใน Drive",
      value: m ? sizeLabel(m.drive.bytes) : "—",
      info: m ? numberTH(m.drive.files) + " ไฟล์ตามทะเบียนเอกสารปัจจุบัน" : "รอข้อมูล",
    },
    {
      icon: Bell,
      name: "การแจ้งเตือนในเว็บ",
      value: m ? numberTH(m.notifications) : "—",
      info: "รายการที่สร้างใน 24 ชั่วโมงล่าสุด",
    },
  ];
  return (
    <div className="sh-root">
      <header className="sh-head">
        <div>
          <span className="sh-overline">
            <Activity size={17} /> RMUTI KKC · ผู้ดูแลระบบ
          </span>
          <h1>สถานะระบบ</h1>
          <p aria-live="polite">
            {!online
              ? "ออฟไลน์ · ข้อมูลเดิมอาจไม่ตรงกับปัจจุบัน"
              : q.isFetching
                ? "กำลังตรวจสอบบริการ…"
                : q.isError
                  ? "ตรวจสอบไม่สำเร็จ"
                  : q.data
                    ? "ตรวจล่าสุด " + dateTH(q.data.at, true) + " น. · เวลาไทย"
                    : "รอการตรวจ"}
          </p>
        </div>
        <div className="sh-controls">
          <button
            className="btn primary"
            type="button"
            disabled={!online || q.isFetching}
            onClick={() => void q.refetch()}
          >
            <RefreshCw
              size={16}
              className={q.isFetching ? "animate-spin" : ""}
            />
            ตรวจอีกครั้ง
          </button>
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => setAuto(e.target.checked)}
            />{" "}
            ตรวจทุก 5 นาทีเมื่อเปิดหน้านี้
          </label>
        </div>
      </header>
      <div className="sh-grid">
        {items.map(({ icon: Icon, name, value, info }) => (
          <article className="panel" key={name}>
            <div>
              <Icon size={18} />
              {name}
            </div>
            <strong>{value}</strong>
            <small>{info}</small>
          </article>
        ))}
      </div>
      <section className="panel sh-services">
        <div className="sh-heading">
          <h2>ผลตรวจบริการ</h2>
          <Status level={state} />
          <button
            className="btn outline small"
            aria-pressed={onlyIssues}
            onClick={() => setOnlyIssues((v) => !v)}
          >
            {onlyIssues ? "ดูทั้งหมด" : "เฉพาะจุดที่ต้องตรวจ (" + issues + ")"}
          </button>
        </div>
        {checks.map((c, i) =>
          onlyIssues && c.level === "ok" ? null : (
            <div className="sh-line" key={names[i]}>
              <b>{names[i]}</b>
              <Status level={c.level} />
              <div>
                {c.detail}
                {i === 7 && m?.backup.last && (
                  <small>ตรวจสำเนาล่าสุด {dateTH(m.backup.last, true)} น.</small>
                )}
              </div>
              <small>{c.ms !== undefined ? numberTH(c.ms) + " ms" : ""}</small>
            </div>
          ),
        )}
        {online && onlyIssues && checks.length > 0 && !issues && (
          <p>ไม่พบรายการที่ต้องตรวจเพิ่มจากผลล่าสุด</p>
        )}
        <p className="sh-caption">
          เวลาตอบกลับวัดจากเครื่องนี้ ขนาดไฟล์เป็นยอดใช้งานที่ตรวจนับได้
          ระบบไม่ได้นำโควตาทั้งบัญชีมาคำนวณ
        </p>
        <div className="sh-links">
          <Link to="/staff/backup">สำรองและกู้คืนข้อมูล →</Link>
          <Link to="/staff/history">ประวัติการใช้งาน →</Link>
        </div>
      </section>
    </div>
  );
}
