import { useState, type FormEvent } from "react";
import { MessageSquareHeart } from "lucide-react";
import { levels, questions } from "../lib/satisfaction";
import { Notice, Submit } from "./UI";
import "../satisfaction.css";

type FormProps =
  | { mode: "applicant"; onSubmit: (scores: number[], comment: string) => Promise<void> }
  | { mode: "preview"; onClose: () => void };

// Preview has no application ID, query client or submission callback.
export default function SatisfactionForm(props: FormProps) {
  const preview = props.mode === "preview";
  const [open, setOpen] = useState(preview);
  const [finished, setFinished] = useState(false);
  const [scores, setScores] = useState<number[]>(() => questions.map(() => 0));
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || scores.includes(0)) return;
    if (props.mode === "preview") {
      setComment("");
      setFinished(true);
      return;
    }
    setFailed(false);
    setBusy(true);
    try {
      await props.onSubmit(scores, comment);
      setComment("");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (props.mode === "preview" && finished) {
    return (
      <section className="sat-card no-print" aria-label="ผลทดลองกรอกคะแนน">
        <h2 role="status">ทดลองส่งสำเร็จ · ไม่มีการบันทึกข้อมูล</h2>
        <p>คะแนนทดลองไม่รวมในรายงานหรือไฟล์ CSV</p>
        {questions.map((q, i) => (
          <div key={q} className="sat-row">
            <span>{q}</span>
            <strong>{scores[i]} / 5</strong>
          </div>
        ))}
        <div className="sat-buttons">
          <button type="button" className="btn outline" onClick={props.onClose}>กลับไปรายงาน</button>
          <button type="button" className="sat-action" onClick={() => {
            setScores(questions.map(() => 0));
            setFinished(false);
          }}>ทดลองใหม่</button>
        </div>
      </section>
    );
  }

  const answered = scores.filter(Boolean).length;
  return (
    <section className="sat-card no-print" aria-label="ประเมินระบบรับสมัคร">
      <div className="sat-head">
        <span className="sat-icon"><MessageSquareHeart aria-hidden="true" /></span>
        <div>
          <h2>สมัครงานครั้งนี้เป็นอย่างไรบ้าง?</h2>
          <p>แบบประเมิน 4 ข้อ ตอบได้ตามสมัครใจ ไม่มีผลต่อการคัดเลือก</p>
        </div>
        {!open && <button type="button" className="sat-action" onClick={() => setOpen(true)}>ทำแบบประเมิน</button>}
      </div>
      {open && <form onSubmit={send} className="sat-form">
        <div className="sat-progress">
          <span>1 น้อยที่สุด · 5 มากที่สุด</span>
          <span aria-live="polite">ตอบแล้ว {answered}/{questions.length} ข้อ</span>
        </div>
        <progress value={answered} max={questions.length} aria-label="ความคืบหน้า" />
        {questions.map((question, i) => (
          <fieldset key={question} disabled={busy}>
            <legend>{i + 1}. {question}</legend>
            <div className="sat-scale">
              {levels.map((label, j) => (
                <label key={label}>
                  <input required type="radio" name={"score"+i} value={j+1}
                    checked={scores[i] === j+1}
                    onChange={() => setScores(previous => previous.map((v,k) => k===i ? j+1 : v))} />
                  <span><b>{j+1}</b>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <label className="sat-comment">
          <strong>อยากให้เราปรับปรุงอะไรเพิ่มเติม? (ไม่บังคับ)</strong>
          <span>โปรดเว้นชื่อ เบอร์โทร เลขผู้สมัคร และข้อมูลส่วนตัวอื่น ๆ</span>
          <textarea maxLength={500} rows={3} disabled={busy} value={comment}
            onChange={event => setComment(event.target.value)} placeholder="เขียนข้อเสนอแนะที่นี่" />
        </label>
        <div className="sat-privacy">
          <span>{preview ? "ระบบจะไม่บันทึกคะแนนและข้อเสนอแนะที่ทดลองกรอก" :
            "ส่งได้ครั้งเดียวต่อใบสมัคร รายงานแสดงคะแนนรวมและข้อเสนอแนะโดยไม่ระบุชื่อ"}</span>
          <span>{comment.length}/500</span>
        </div>
        {failed && <Notice kind="error">ยังยืนยันการส่งแบบประเมินไม่ได้ กรุณาลองอีกครั้ง ใบสมัครไม่ได้รับผลกระทบ</Notice>}
        <div className="sat-buttons">
          <button type="button" className="btn outline" disabled={busy} onClick={preview ? props.onClose : () => setOpen(false)}>
            {preview ? "กลับไปรายงาน" : "ไว้ภายหลัง"}
          </button>
          <Submit busy={busy}>{preview ? "ทดลองส่งคะแนน" : "ส่งแบบประเมิน"}</Submit>
        </div>
      </form>}
    </section>
  );
}
