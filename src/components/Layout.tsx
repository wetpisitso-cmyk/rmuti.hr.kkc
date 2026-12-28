import { Suspense } from "react";
import { WelcomeDialog } from "./Welcome";
import { campus, parseWelcome } from "../lib/welcome";
import { ChristmasTheme } from "./ChristmasTheme";
import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { resetPageHorizontalScroll } from "../lib/layout-scroll";
import { isStaffNoticeResolved } from "../lib/staff-notice-status";
import { LineOAButton } from "./LineOAButton";
import {
  GraduationCap,
  Menu,
  X,
  LogOut,
  ChevronDown,
  RefreshCw,
  LayoutDashboard,
  FileSpreadsheet,
  BriefcaseBusiness,
  Users,
  UserRound,
  Settings,
  ClipboardCheck,
  ShieldCheck,
  ArrowUpRight,
  Bell,
  Globe,
  Facebook,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { supabase, supabaseUrl } from "../lib/supabase";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { rows } from "../services/api";
export function Brand({ inHeader = false }: { inHeader?: boolean } = {}) {
  const [logo, setLogo] = useState(true);
  return (
    <Link to="/" className={inHeader ? "brand header-brand" : "brand"}>
      {inHeader ? (
        logo ? (
          <img
            className="header-crest"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="ตรามหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน"
            width={54}
            height={68}
            onError={() => setLogo(false)}
          />
        ) : (
          <GraduationCap
            className="header-crest-fallback"
            size={40}
            aria-hidden="true"
          />
        )
      ) : (
        <span className="brand-mark">
          {logo ? (
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="ตรามหาวิทยาลัย"
              onError={() => setLogo(false)}
            />
          ) : (
            <GraduationCap size={28} />
          )}
        </span>
      )}
      <span>
        <strong>
          RMUTI <span>KHON KAEN</span>
        </strong>
        <small>ระบบรับสมัครบุคลากรออนไลน์</small>
      </span>
    </Link>
  );
}

// A compact, approximate unique-browser counter. It stores no names, IPs or
// visitor IDs: each browser contributes at most once if local storage persists.
const visitStorageKey = "rmuti-kkc-visit-counted-v1";
let visitRequest: Promise<number> | null = null;
function getVisitTotal(): Promise<number> {
  if (visitRequest) return visitRequest;
  visitRequest = (async () => {
    let previouslyCounted = false;
    try {
      previouslyCounted = window.localStorage.getItem(visitStorageKey) === "1";
    } catch {
      // Private mode may disable local storage. Never increment in that case.
      previouslyCounted = true;
    }
    const response = await fetch(`${supabaseUrl}/functions/v1/website-visits`, {
      method: previouslyCounted ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Visitor count unavailable");
    const data: unknown = await response.json();
    const total = (data as { total?: unknown }).total;
    if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
      throw new Error("Visitor count malformed");
    }
    if (!previouslyCounted) {
      try {
        window.localStorage.setItem(visitStorageKey, "1");
      } catch {
        /* optional */
      }
    }
    return total;
  })();
  visitRequest.catch(() => {
    visitRequest = null;
  });
  return visitRequest;
}
function VisitorCount() {
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    void getVisitTotal()
      .then((count) => {
        if (active) setTotal(count);
      })
      .catch(() => {
        /* Keep the page functional when the counter is unavailable. */
      });
    return () => {
      active = false;
    };
  }, []);
  if (total === null) return null;
  return (
    <span
      className="site-visitor-count"
      title="จำนวนเบราว์เซอร์โดยประมาณ เริ่มนับหลังเปิดใช้ฟีเจอร์นี้"
    >
      <Users size={14} aria-hidden="true" />
      ผู้เข้าชมโดยประมาณ {new Intl.NumberFormat("th-TH").format(total)} ครั้ง
    </span>
  );
}

function Entrance({ value, pending, onEnter }: {
  value: unknown;
  pending: boolean;
  onEnter: () => void;
}) {
  const [slow, setSlow] = useState(false);
  const config = parseWelcome(value);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), 1800);
    return () => window.clearTimeout(timer);
  }, [pending]);
  if (!pending && !config?.enabled) return null;
  if (pending && !slow) return <div className="wi-loading" role="status">กำลังเปิดเว็บไซต์…</div>;
  return <WelcomeDialog items={config?.items || [campus]} onEnter={onEnter} />;
}

export function Layout() {
  const location = useLocation();
  // Only a fresh page load at home can open the welcome screen.
  const [entranceKey, setEntranceKey] = useState(() =>
    location.pathname === "/" ? location.key : null,
  );
  const a = useAuth(),
    nav = useNavigate();
  const [open, setOpen] = useState(false);
  const { data: settings, isPending: waitingSettings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => rows("app_settings", "*", "key"),
  });
  const unreadNotifications = useQuery({
    queryKey: ["header-notification-count", a.session?.user.id, a.role],
    enabled: Boolean(
      a.session && ["applicant", "admin", "hr"].includes(a.role || ""),
    ),
    refetchInterval: 30_000,
    queryFn: async () => {
      const userId = a.session!.user.id;
      // Applicant notices have no staff review state, so a simple unread count is sufficient.
      if (a.role === "applicant") {
        const { count, error } = await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .is("read_at", null)
          .like("event_key", "%");
        if (error) throw error;
        return count || 0;
      }

      // The staff inbox already hides notices for reviewed applications.
      // Match that rule in the header instead of counting all read_at IS NULL.
      // Paginate to avoid silently truncating the count at the API row limit.
      const unreadNotices: {
        application_id: string | null;
        read_at: string | null;
      }[] = [];
      const pageSize = 500;
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
          .from("notifications")
          .select("application_id,read_at")
          .eq("user_id", userId)
          .like("event_key", "staff-application:%")
          .is("read_at", null)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        unreadNotices.push(...(data || []));
        if (!data || data.length < pageSize) break;
      }
      if (!unreadNotices.length) return 0;

      const applicationIds = [
        ...new Set(
          unreadNotices
            .map((n) => n.application_id)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      const reviewedIds = new Set<string>();
      for (let i = 0; i < applicationIds.length; i += 150) {
        const batch = applicationIds.slice(i, i + 150);
        const [applications, steps] = await Promise.all([
          supabase.from("applications").select("id,status").in("id", batch),
          supabase
            .from("application_review_steps")
            .select("application_id")
            .in("application_id", batch),
        ]);
        if (applications.error) throw applications.error;
        if (steps.error) throw steps.error;
        for (const application of applications.data || []) {
          if (
            ["eligible", "ineligible", "withdrawn"].includes(application.status)
          ) {
            reviewedIds.add(application.id);
          }
        }
        for (const step of steps.data || [])
          reviewedIds.add(step.application_id);
      }

      return unreadNotices.filter((n) => !isStaffNoticeResolved(n, reviewedIds))
        .length;
    },
  });
  const contact = settings?.find((s) => s.key === "contact")?.value;
  const logout = async () => {
    await supabase.auth.signOut();
    nav("/");
    setOpen(false);
  };
  return (
    <>
      {location.pathname === "/" && entranceKey === location.key && (
        <Entrance
          value={settings?.find((s) => s.key === "welcome_slides")?.value}
          pending={waitingSettings}
          onEnter={() => setEntranceKey(null)}
        />
      )}
      <ChristmasTheme />
      <header className="header">
        <div className="university-topbar">
          <div className="container university-topbar-inner">
            <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน · วิทยาเขตขอนแก่น</span>
            <span>
              <strong>RMUTI KKC</strong> / HUMAN RESOURCES RECRUITMENT
            </span>
          </div>
        </div>
        <div className="container header-inner" data-signed-in={!!a.session}>
          <Brand inHeader />
          <button
            className="icon-btn mobile-only"
            aria-label="เปิดเมนู"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav
            className={open ? "main-nav open" : "main-nav"}
            onClick={() => setOpen(false)}
          >
            <NavLink to="/" end>
              ตำแหน่งเปิดรับ
            </NavLink>
            <NavLink to="/announcements">ประกาศ</NavLink>
            {a.session && <NavLink to="/dashboard">ใบสมัครของฉัน</NavLink>}
            <NavLink to="/guide">คู่มือผู้สมัคร / ติดต่อ</NavLink>
            {a.session ? (
              <>
                {a.role === "admin" && (
                  <Link className="btn small outline" to="/staff">
                    หน้าสำหรับเจ้าหน้าที่
                  </Link>
                )}
                {["applicant", "admin", "hr"].includes(a.role || "") && (
                  <Link
                    className="header-notification-link"
                    to={
                      a.role === "applicant"
                        ? "/dashboard#my-notifications"
                        : "/staff/notifications"
                    }
                    aria-label={`การแจ้งเตือน ${unreadNotifications.data || 0} ข้อความยังไม่อ่าน`}
                  >
                    <Bell size={19} aria-hidden="true" />
                    <span>แจ้งเตือน</span>
                    {(unreadNotifications.data || 0) > 0 && (
                      <span className="header-notification-count">
                        {unreadNotifications.data}
                      </span>
                    )}
                  </Link>
                )}
                <NavLink className="header-profile-link" to="/profile">
                  <UserRound size={19} aria-hidden="true" />
                  โปรไฟล์
                </NavLink>
                <button
                  className="icon-btn"
                  title="ออกจากระบบ"
                  aria-label="ออกจากระบบ"
                  onClick={logout}
                >
                  <LogOut size={20} />
                </button>
              </>
            ) : (
              <Link className="btn small primary" to="/login">
                เข้าสู่ระบบ <ArrowUpRight size={16} />
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner footer-refined">
          <div className="footer-identity">
            <Brand />
            <div className="footer-unit">
              <strong>{contact?.department || "แผนกงานบริหารงานบุคคล"}</strong>
              <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</span>
            </div>
          </div>
          <nav
            className="footer-navigation"
            aria-label="ช่องทางติดต่อและเว็บไซต์ที่เกี่ยวข้อง"
          >
            <LineOAButton variant="footer" />
            <a
              className="footer-official-link"
              href="https://www.kkc.rmuti.ac.th/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="เว็บไซต์ มทร.อีสาน วิทยาเขตขอนแก่น (เปิดแท็บใหม่)"
            >
              <Globe size={18} aria-hidden="true" />
              <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a
              className="footer-official-link"
              href="https://www.facebook.com/hr.rmutikkc"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook แผนกงานบริหารงานบุคคล (เปิดแท็บใหม่)"
            >
              <Facebook size={18} aria-hidden="true" />
              <span>แผนกงานบริหารงานบุคคล</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a
              className="footer-official-link"
              href="https://rmd.kkc.rmuti.ac.th/%E0%B8%97%E0%B8%B3%E0%B9%80%E0%B8%99%E0%B8%B5%E0%B8%A2%E0%B8%9A%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B8%B9%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%AB%E0%B8%B2%E0%B8%A3/%E0%B9%81%E0%B8%9C%E0%B8%99%E0%B8%81%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%87%E0%B8%B2%E0%B8%99%E0%B8%9A%E0%B8%B8%E0%B8%84%E0%B8%84%E0%B8%A5-2/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="เว็บไซต์แผนกงานบริหารงานบุคคล (เปิดแท็บใหม่)"
            >
              <Globe size={18} aria-hidden="true" />
              <span>เว็บไซต์งานบุคคล</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </nav>
          <div className="footer-trust-info">
            <span className="footer-privacy-note">
              <ShieldCheck size={16} aria-hidden="true" />
              เอกสารส่วนบุคคลเข้าถึงตามสิทธิ์
            </span>
            <VisitorCount />
            <small className="footer-credit" lang="th">
              <strong>พัฒนาและออกแบบระบบโดย</strong>
              <br />
              นายเวชพิสิฐ โสภา
              <br />
              แผนกบริหารงานบุคคล วิทยาเขตขอนแก่น
            </small>
          </div>
        </div>
      </footer>
    </>
  );
}
const groups = [
  {
    title: "ภาพรวม",
    icon: LayoutDashboard,
    items: [
      ["", "แดชบอร์ด", ""],
      ["tasks", "งานของฉัน", ""],
      ["notifications", "ศูนย์แจ้งเตือน", ""],
      ["calendar", "ปฏิทินการรับสมัคร", ""],
    ],
  },
  {
    title: "จัดการการรับสมัคร",
    icon: BriefcaseBusiness,
    items: [
      ["rounds", "รอบการรับสมัคร", "manage_jobs"],
      ["jobs", "ตำแหน่งรับสมัคร", "manage_jobs"],
      ["applications", "ตรวจใบสมัคร", "review"],
      ["payments", "ตรวจสอบการชำระเงิน", "payments"],
      ["application-records", "คลังใบสมัคร", "review"],
      ["departments", "หน่วยงาน", "manage_jobs"],
    ],
  },
  {
    title: "การสอบและประกาศผล",
    icon: ClipboardCheck,
    items: [
      ["eligible", "รายชื่อผู้มีสิทธิสอบ", "exams"],
      ["exams", "จัดห้องสอบ", "exams"],
      ["exam-cards", "บัตรประจำตัวสอบ", "exams"],
      ["scores", "บันทึกคะแนน", "exams"],
      ["publish", "ประกาศและเผยแพร่ผล", "publish"],
    ],
  },
  {
    title: "รายงาน",
    icon: FileSpreadsheet,
    items: [
      ["statistics", "สถิติการรับสมัคร", "reports"],
      ["satisfaction", "ความพึงพอใจ", "reports"],
      ["finance", "รายงานการเงิน", "reports"],
      ["executive", "รายงานสำหรับผู้บริหาร", "reports"],
      ["roster", "ส่งออกเอกสารราชการ", "reports"],
      ["payment-slips", "ดาวน์โหลดสลิปค่าสมัคร", "reports"],
    ],
  },
  {
    title: "ผู้ดูแลระบบ",
    icon: Settings,
    items: [
      ["users", "จัดการบัญชีและสิทธิ์", "admin"],
      ["assign", "มอบหมายงาน", "admin"],
      ["settings", "ตั้งค่าเว็บไซต์และเทศกาล", "admin"],
      ["history", "ประวัติการใช้งาน", "admin"],
      ["backup", "สำรองและกู้คืนข้อมูล", "admin"],
      ["system", "สถานะระบบ", "admin"],
      ["guide", "คู่มือเจ้าหน้าที่", "admin"],
    ],
  },
] as const;

function StaffMenu({ close }: { close: () => void }) {
  const a = useAuth();
  const { pathname, search } = useLocation();
  const segment = pathname.split("/")[2] || "";
  const current =
    segment === "festivals" || segment === "welcome"
      ? "settings"
      : segment === "applications" && search.includes("payment")
        ? "payments"
        : segment;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  return (
    <nav aria-label="งานเจ้าหน้าที่" className="work-menu">
      {groups.map(({ title, icon: Icon, items }, i) => {
        const visible = items.filter(([, , p]) =>
          p === "admin" ? a.role === "admin" : !p || a.can(p),
        );
        if (!visible.length) return null;
        const active = visible.some(([path]) => path === current);
        const show = expanded[title] ?? active;
        return (
          <div
            key={title}
            className={active ? "work-group selected" : "work-group"}
          >
            <button
              type="button"
              aria-expanded={show}
              aria-controls={"work-" + i}
              onClick={() =>
                setExpanded((prev) => ({ ...prev, [title]: !show }))
              }
            >
              <Icon size={18} />
              <span>{title}</span>
              <ChevronDown size={16} />
            </button>
            <div hidden={!show} id={"work-" + i}>
              {visible.map(([path, label]) => (
                <Link
                  key={path}
                  aria-current={current === path ? "page" : undefined}
                  to={path ? "/staff/" + path : "/staff"}
                  onClick={close}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function StaffToolbar({ toggle, open }: { toggle: () => void; open: boolean }) {
  const client = useQueryClient();
  const [status, setStatus] = useState("");
  const busy = status === "กำลังรีเฟรช…";
  async function refresh() {
    setStatus("กำลังรีเฟรช…");
    try {
      await client.refetchQueries(
        { type: "active" },
        { throwOnError: true, cancelRefetch: false },
      );
      setStatus("อัปเดตแล้ว " + new Date().toLocaleTimeString("th-TH"));
    } catch {
      setStatus("รีเฟรชไม่ครบ โปรดลองอีกครั้ง");
    }
  }
  return (
    <div className="work-bar no-print">
      <button
        type="button"
        className="btn outline work-toggle"
        aria-expanded={open}
        aria-controls="staff-menu"
        onClick={toggle}
      >
        {open ? <X size={17} /> : <Menu size={17} />}{" "}
        {open ? "ปิดเมนู" : "เมนูเจ้าหน้าที่"}
      </button>
      <small role="status">{status}</small>
      <button
        type="button"
        className="btn outline small"
        disabled={busy}
        onClick={refresh}
      >
        <RefreshCw className={busy ? "animate-spin" : ""} size={16} /> รีเฟรชข้อมูล
      </button>
    </div>
  );
}
export function StaffLayout() {
  const a = useAuth();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  // On browser restore or staff-route navigation, a previously scrolled-wide
  // element can leave the whole dashboard displaced to the left.
  // Keep vertical scroll exactly where it was; only restore horizontal origin.
  useEffect(() => {
    const reset = () => resetPageHorizontalScroll(window);
    reset();
    const frame = window.requestAnimationFrame(reset);
    window.addEventListener("pageshow", reset);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", reset);
    };
  }, [pathname]);
  if (pathname === "/staff" && hash === "#staff-notifications")
    return <Navigate to="/staff/notifications" replace />;
  return (
    <div className="staff-shell">
      <StaffToolbar key={pathname} open={open} toggle={() => setOpen(!open)} />
      <aside id="staff-menu" className={open ? "sidebar open" : "sidebar"}>
        <div className="sidebar-heading">
          <div className="sidebar-campus-badge">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="ตรามหาวิทยาลัย"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div>
              <strong>RMUTI KKC</strong>
              <small>HUMAN RESOURCES</small>
            </div>
          </div>
          <span className="eyebrow">HR WORKSPACE</span>
          <h2>จัดการการรับสมัคร</h2>
          <small>
            {a.profile?.first_name} {a.profile?.last_name} ·{" "}
            {a.role === "admin" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"}
          </small>
        </div>
        <StaffMenu key={pathname} close={() => setOpen(false)} />
        <div className="sidebar-note">
          ทุกการเปลี่ยนสถานะมีประวัติ
          <br />
          ตรวจข้อมูลก่อนเผยแพร่ผล
        </div>
      </aside>
      <section className="staff-main">
        <Suspense fallback={<p role="status">กำลังโหลด…</p>}>
          <Outlet />
        </Suspense>
      </section>
    </div>
  );
}
