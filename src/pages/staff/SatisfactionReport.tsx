import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, RefreshCw, SquarePen } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { rpc } from "../../services/api";
import { Notice, Title } from "../../components/UI";
import { levels, questions, summarize, reportCsv, type Report } from "../../lib/satisfaction";
import SatisfactionForm from "../../components/SatisfactionForm";

export default function SatisfactionReport() {
  const auth = useAuth();
  const [preview, setPreview] = useState(false);
  const isAdmin = auth.role === "admin";
  const [round, setRound] = useState("");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["satisfaction-report", auth.session?.user.id, round, page],
    queryFn: () => rpc<Report>("satisfaction_report", {p_round: round || null, p_page: page}),
    enabled: auth.can("reports") && !(isAdmin && preview),
    gcTime: 0,
  });
  if (isAdmin && preview) {
    const close = () => setPreview(false);
    return <div className="sat-report no-print">
      <Title eyebrow="โหมดทดลอง · สำหรับผู้ดูแลระบบ" title="ทดลองกรอกคะแนน"
        description="ลองตอบแบบเดียวกับผู้สมัครได้ทุกข้อ ข้อมูลทดลองจะไม่ส่งเข้าฐานข้อมูล"
        action={<button type="button" className="btn outline" onClick={close}>กลับไปรายงาน</button>} />
      <SatisfactionForm mode="preview" onClose={close} />
    </div>;
  }
  const report = query.data;
  const summary = report && summarize(report.counts[3]);
  return <div className="sat-report">
    <Title eyebrow="รายงาน" title="ความพึงพอใจต่อระบบรับสมัคร"
      description="หนึ่งคำตอบต่อใบสมัคร คะแนนเต็ม 5 คะแนน"
      action={isAdmin && <button type="button" className="sat-action no-print" onClick={() => setPreview(true)}>
        <SquarePen size={18} aria-hidden="true" /> ทดลองกรอกคะแนน
      </button>} />
    <div className="sat-tools">
      <label>รอบรับสมัคร
        <select value={round} onChange={e => { setRound(e.target.value); setPage(0); }}>
          <option value="">ทุกรอบรับสมัคร</option>
          {round && !report && <option value={round}>รอบที่เลือก</option>}
          {report?.rounds.map(r => <option value={r.id} key={r.id}>{r.name}</option>)}
        </select>
      </label>
      <button className="btn outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
        <RefreshCw size={16}/> อัปเดต
      </button>
      {report && !!summary?.total && <a className="sat-action"
        href={"data:text/csv;charset=utf-8," + encodeURIComponent(reportCsv(report.counts))}
        download={"satisfaction-" + (round || "all") + ".csv"}>
        <Download size={16}/> ส่งออกคะแนน CSV
      </a>}
    </div>
    {query.isError && <Notice kind="error">โหลดรายงานไม่สำเร็จ กรุณากดอัปเดตอีกครั้ง</Notice>}
    {query.isPending && <p role="status">กำลังโหลดรายงาน…</p>}
    {report && summary && (summary.total === 0 ? <Notice>ยังไม่มีคำตอบในรอบนี้</Notice> : <>
      <div className="sat-stats">
        <div>จำนวนคำตอบ<strong>{summary.total.toLocaleString("th-TH")}</strong></div>
        <div>คะแนนโดยรวม<strong>{summary.average} / 5</strong></div>
        <div>ให้คะแนนรวม 4–5<strong>{summary.high}</strong></div>
      </div>
      <section className="sat-card">
        <h2>คะแนนเฉลี่ยรายด้าน</h2>
        <p>คะแนนโดยรวมคำนวณจากคำตอบข้อ 4</p>
        {questions.map((q,i) => {
          const score = summarize(report.counts[i]).average;
          return <div className="sat-row" key={q}>
            <span>{q}</span><strong>{score}</strong>
            <progress value={Number(score)} max={5} aria-label={q}/>
          </div>;
        })}
      </section>
      <section className="sat-card">
        <h2>การกระจายคะแนนโดยรวม</h2>
        {levels.map((label,i) => <div key={label} className="sat-dist">
          <span>{i+1} · {label}</span>
          <progress value={report.counts[3][i]} max={summary.total} aria-label={label}/>
          <strong>{report.counts[3][i]}</strong>
        </div>)}
      </section>
      <section className="sat-card">
        <h2>ข้อเสนอแนะ ({report.commentCount})</h2>
        {!report.commentCount && <p>ยังไม่มีข้อเสนอแนะ</p>}
        {report.comments.map((comment,i) => <blockquote key={i}>{comment}</blockquote>)}
        {(page > 0 || report.commentCount > 10) && <div className="sat-buttons">
          <button className="btn outline" disabled={!page} onClick={() => setPage(page-1)}>ก่อนหน้า</button>
          <span>หน้า {page+1} / {Math.ceil(report.commentCount/10)}</span>
          <button className="btn outline" disabled={(page+1)*10 >= report.commentCount}
            onClick={() => setPage(page+1)}>ถัดไป</button>
        </div>}
      </section>
    </>)}
  </div>;
}
