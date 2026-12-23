import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import {
  bangkokISO,
  bangkokInput,
  dateTH,
  downloadCSV,
  money,
  printPage,
} from "../../lib/format";
import { State, Title, Field } from "../../components/UI";
import { ThaiDateField } from "../../components/ThaiDateField";

type Mode = "finance" | "payments" | "eligible";
const titles = {
  finance: "รายงานการเงิน",
  payments: "ตรวจสอบการชำระเงิน",
  eligible: "รายชื่อผู้มีสิทธิสอบ",
};
type Entry = {
  id: string;
  number: string;
  name: string;
  job: string;
  time: string;
  amount?: number;
};

async function load(mode: Mode, from: string, to: string) {
  const rows: Entry[] = [];
  for (let offset = 0; ;) {
    if (mode === "finance") {
      const q = supabase
        .from("payment_records")
        .select(
          "id,amount,paid_at,applications!inner(application_number,job_positions(title))",
          { count: "exact" },
        )
        .eq("status", "confirmed")
        .order("paid_at", { ascending: false })
        .order("id");
      if (from) q.gte("paid_at", bangkokISO(from));
      if (to)
        q.lt(
          "paid_at",
          new Date(Date.parse(bangkokISO(to)) + 86400000).toISOString(),
        );
      const r = await q.range(offset, offset + 499);
      if (r.error) throw r.error;
      for (const p of r.data) {
        const a = Array.isArray(p.applications)
          ? p.applications[0]
          : p.applications;
        const j = Array.isArray(a?.job_positions)
          ? a.job_positions[0]
          : a?.job_positions;
        rows.push({
          id: p.id,
          number: a?.application_number || "—",
          name: "",
          job: j?.title || "—",
          amount: Number(p.amount),
          time: p.paid_at,
        });
      }
      if (!r.data.length || rows.length >= (r.count ?? 0)) break;
    } else {
      const q = supabase
        .from("applications")
        .select(
          "id,application_number,first:personal_data->>first_name,last:personal_data->>last_name,submitted_at,job_positions(title)",
          { count: "exact" },
        )
        .not("submitted_at", "is", null)
        .is("archived_at", null)
        .neq("status", "withdrawn")
        .order("submitted_at")
        .order("id");
      if (mode === "payments") q.eq("payment_status", "pending");
      else q.eq("status", "eligible");
      const r = await q.range(offset, offset + 499);
      if (r.error) throw r.error;
      for (const a of r.data) {
        const j = Array.isArray(a.job_positions)
          ? a.job_positions[0]
          : a.job_positions;
        rows.push({
          id: a.id,
          number: a.application_number || "รอออกเลข",
          name: [a.first, a.last].join(" "),
          job: j?.title || "—",
          time: a.submitted_at,
        });
      }
      if (!r.data.length || rows.length >= (r.count ?? 0)) break;
    }
    offset = rows.length;
  }
  return rows;
}

export default function Register({ mode }: { mode: Mode }) {
  const finance = mode === "finance",
    payments = mode === "payments";
  const today = bangkokInput(new Date().toISOString()).slice(0, 10);
  const [from, setFrom] = useState(finance ? today.slice(0, 8) + "01" : ""),
    [to, setTo] = useState(finance ? today : "");
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(0);
  const invalid = Boolean(from && to && from > to);
  const q = useQuery({
    queryKey: ["staff-register", mode, from, to],
    queryFn: () => load(mode, from, to),
    enabled: !invalid,
  });
  const visible = (q.data || []).filter((a) =>
    [a.name, a.number, a.job]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  const total =
    visible.reduce((sum, r) => sum + Math.round((r.amount || 0) * 100), 0) /
    100;
  const last = Math.max(0, Math.ceil(visible.length / 30) - 1),
    start = Math.min(page, last) * 30;
  const csv = () =>
    downloadCSV(
      visible.map((a) => ({
        เลขผู้สมัคร: a.number,
        ตำแหน่ง: a.job,
        ...(finance
          ? { วันที่ชำระ: dateTH(a.time, true), จำนวนเงิน: a.amount }
          : { ชื่อ: a.name, ส่งใบสมัคร: dateTH(a.time, true) }),
      })),
      mode + ".csv",
    );
  return (
    <>
      <Title
        title={titles[mode]}
        description={
          finance
            ? "รายการที่ยืนยันรับเงินแล้วตามวันที่ชำระ รวมใบสมัครในคลังสำรอง"
            : payments
              ? "ใบสมัครที่รอตรวจสลิป เรียงตามเวลาส่งใบสมัคร"
              : "อ้างอิงสถานะผ่านคุณสมบัติปัจจุบัน ก่อนเผยแพร่ให้ตรวจสอบกับประกาศที่อนุมัติแล้ว"
        }
        action={
          !payments && (
            <div className="flex gap-2 no-print">
              <button
                className="btn outline"
                disabled={!visible.length}
                onClick={csv}
              >
                CSV
              </button>
              <button
                className="btn primary"
                disabled={!visible.length}
                onClick={printPage}
              >
                พิมพ์หน้านี้
              </button>
            </div>
          )
        }
      />
      <section className="filter-card no-print">
        <div className="form-grid">
          {finance && (
            <>
              <ThaiDateField
                label="ชำระตั้งแต่"
                value={from}
                onChange={(v) => {
                  setFrom(v);
                  setPage(0);
                }}
              />
              <ThaiDateField
                label="ถึงวันที่"
                value={to}
                onChange={(v) => {
                  setTo(v);
                  setPage(0);
                }}
              />
            </>
          )}
          <Field
            label={
              finance ? "ค้นหาเลขผู้สมัคร / ตำแหน่ง" : "ค้นหาชื่อ / เลขผู้สมัคร / ตำแหน่ง"
            }
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
      </section>
      <section className="panel">
        {invalid ? (
          <p role="alert">วันที่เริ่มต้องไม่เกินวันที่สิ้นสุด</p>
        ) : (
          <State loading={q.isPending} error={q.error}>
            <h2>
              {visible.length} รายการ {finance && " · รวม " + money(total)}
            </h2>
            {finance && (
              <p>
                {dateTH(from)} – {dateTH(to)}
              </p>
            )}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>เลขผู้สมัคร</th>
                    {!finance && <th>ชื่อผู้สมัคร</th>}
                    <th>ตำแหน่ง</th>
                    <th>{finance ? "วันที่ชำระ" : "ส่งใบสมัคร"}</th>
                    {finance && <th>จำนวนเงิน</th>}
                    {payments && <th>ดำเนินการ</th>}
                  </tr>
                </thead>
                <tbody>
                  {visible.slice(start, start + 30).map((a) => (
                    <tr key={a.id}>
                      <td>{a.number}</td>
                      {!finance && <td>{a.name}</td>}
                      <td>{a.job}</td>
                      <td>{dateTH(a.time, true)}</td>
                      {finance && <td>{money(a.amount!)}</td>}
                      {payments && (
                        <td>
                          <Link
                            className="btn primary small"
                            to={"/staff/applications/" + a.id + "?payment"}
                          >
                            ตรวจสลิป
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {last > 0 && (
              <div className="pagination">
                <button
                  className="btn small outline no-print"
                  disabled={!start}
                  onClick={() => setPage(start / 30 - 1)}
                >
                  ก่อนหน้า
                </button>
                หน้า {start / 30 + 1} / {last + 1}
                <button
                  className="btn small outline no-print"
                  disabled={start / 30 === last}
                  onClick={() => setPage(start / 30 + 1)}
                >
                  ถัดไป
                </button>
              </div>
            )}
          </State>
        )}
      </section>
    </>
  );
}
