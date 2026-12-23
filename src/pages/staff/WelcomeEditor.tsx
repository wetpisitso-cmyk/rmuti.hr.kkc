import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowDown, ImagePlus, Eye } from "lucide-react";
import { Title, State, Notice, Field } from "../../components/UI";
import { supabase } from "../../lib/supabase";
import { rows, rpc } from "../../services/api";
import {
  bucket,
  campus,
  guide,
  ordered,
  parseWelcome,
  type Plan,
} from "../../lib/welcome";
import {
  SlideArt,
  WelcomeDialog,
  type DisplaySlide,
} from "../../components/Welcome";
import { useAuth } from "../../hooks/useAuth";
import "./welcome-editor.css";

type Draft = DisplaySlide & { file?: Blob };
async function compress(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error("FORMAT");
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 1920 / img.width, 1920 / img.height);
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.92, 0.82, 0.72, 0.6]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality),
      );
      if (blob?.type === "image/webp" && blob.size <= 1572864) return blob;
    }
    throw Error("SIZE");
  } finally {
    img.close();
  }
}

function Editor({ saved }: { saved: Plan }) {
  const qc = useQueryClient();
  const [enabled, setEnabled] = useState(saved.enabled);
  const [items, setItems] = useState<Draft[]>(saved.items);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const [preview, setPreview] = useState<number | null>(null);
  const urls = useRef(new Set<string>());
  const uploaded = useRef(new Set<string>());
  const [baseline, setBaseline] = useState(saved);
  const clean = items.map(({ path, alt }) => ({ path, alt: alt.trim() }));
  const dirty =
    enabled !== baseline.enabled ||
    JSON.stringify(clean) !== JSON.stringify(baseline.items);
  useEffect(() => {
    const links = urls.current;
    return () => {
      links.forEach((link) => URL.revokeObjectURL(link));
    };
  }, []);
  function change(next: Draft[]) {
    setError("");
    setSuccess("");
    setItems(next);
  }
  async function pick(file: File, index?: number) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const blob = await compress(file);
      const preview = URL.createObjectURL(blob);
      urls.current.add(preview);
      const draft = {
        path: "slides/" + crypto.randomUUID() + ".webp",
        alt: file.name.replace(/\.[^.]+$/, "").slice(0, 180),
        file: blob,
        preview,
      };
      if (index === undefined) change([...items, draft]);
      else change(items.map((entry, i) => (i === index ? draft : entry)));
    } catch {
      setError(
        "เตรียมรูปไม่สำเร็จ กรุณาใช้ JPG, PNG หรือ WebP ไม่เกิน 12 MB หรือลดขนาดภาพ",
      );
    } finally {
      setBusy(false);
    }
  }
  function picker(index?: number) {
    return (
      <label className="btn outline small welcome-picker">
        <ImagePlus size={16} />
        {index === undefined ? "เพิ่มภาพ" : "เปลี่ยนภาพ"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={index === undefined && items.length >= 10}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void pick(file, index);
          }}
        />
      </label>
    );
  }
  async function save() {
    if (busy || !dirty || !items.length || items.some((s) => !s.alt.trim()))
      return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      for (const draft of items) {
        if (!draft.file || uploaded.current.has(draft.path)) continue;
        const { error } = await supabase.storage
          .from(bucket)
          .upload(draft.path, draft.file, {
            upsert: false,
            contentType: "image/webp",
            cacheControl: "3600",
          });
        if (error) throw Error("UPLOAD");
        uploaded.current.add(draft.path);
      }
      const revision = await rpc<number>("save_welcome_slides", {
        p_value: { enabled, items: clean },
        p_revision: baseline.revision,
      });
      const next = { enabled, items: clean, revision };
      qc.setQueryData(["settings"], (old?: { key: string; value: unknown }[]) =>
        old?.map((s) =>
          s.key === "welcome_slides" ? { ...s, value: next } : s,
        ),
      );
      setBaseline(next);
      setItems(clean);
      urls.current.forEach((link) => URL.revokeObjectURL(link));
      urls.current.clear();
      setSuccess("บันทึกแล้ว การตั้งค่าใหม่จะมีผลเมื่อเปิดหรือรีเฟรชหน้าแรก");
    } catch (e) {
      const message = (e as { message?: string }).message || "";
      setError(
        message.includes("WELCOME_CONFLICT")
          ? "มีการแก้ไขจากบัญชีอื่น โปรดโหลดค่าล่าสุดก่อนแก้ไขอีกครั้ง"
          : message === "UPLOAD"
            ? "อัปโหลดไม่สำเร็จ กรุณาตรวจสิทธิ์และลองอีกครั้ง"
            : "บันทึกไม่สำเร็จ โปรดตรวจข้อมูลและลองใหม่",
      );
    } finally {
      setBusy(false);
    }
  }
  const conflict = saved.revision > baseline.revision;
  return (
    <>
      <Title
        title="ภาพเปิดเว็บไซต์"
        description="แสดงทุกครั้งที่เปิดหรือรีเฟรชหน้าแรกของระบบรับสมัคร"
        action={
          <Link className="btn outline" to="/staff/settings">
            กลับการตั้งค่า
          </Link>
        }
      />
      <fieldset className="welcome-editor" disabled={busy}>
        <section className="panel stack">
          <label className="welcome-switch">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked);
                setSuccess("");
              }}
            />
            เปิดใช้งานหน้าแนะนำเว็บไซต์
          </label>
          <p>
            ใช้รูปแนวนอน 16:9 เช่น 1920 × 1080 พิกเซล รองรับ JPG, PNG และ WebP ไม่เกิน
            12 MB ต่อภาพ สูงสุด 10 ภาพ
          </p>
          <small>
            ใช้เฉพาะภาพสำหรับเผยแพร่สาธารณะ
            การนำภาพออกจากสไลด์จะเก็บไฟล์เดิมไว้ในพื้นที่สาธารณะ
          </small>
          <div className="welcome-actions">
            {picker()}
            {[campus, guide]
              .filter((x) => !items.some((i) => i.path === x.path))
              .map((x) => (
                <button
                  key={x.path}
                  className="btn outline small"
                  onClick={() => change([...items, x])}
                  disabled={items.length >= 10}
                >
                  {x.path === "campus" ? "เพิ่มภาพวิทยาเขต" : "เพิ่มขั้นตอนการสมัคร"}
                </button>
              ))}
          </div>
        </section>
        {items.map((entry, index) => (
          <article className="panel welcome-item" key={entry.path}>
            <div className="wi-art">
              <SlideArt item={entry} />
            </div>
            <div className="stack">
              {["campus", "guide"].includes(entry.path) ? (
                <strong>
                  {index + 1}. {entry.alt}
                </strong>
              ) : (
                <Field
                  label={
                    "คำอธิบายภาพที่ " + (index + 1) + " สำหรับผู้ใช้โปรแกรมอ่านหน้าจอ"
                  }
                  required
                  maxLength={180}
                  value={entry.alt}
                  onChange={(e) =>
                    change(
                      items.map((x, i) =>
                        i === index ? { ...x, alt: e.target.value } : x,
                      ),
                    )
                  }
                />
              )}
              <div className="welcome-actions">
                <button
                  className="btn outline small"
                  aria-label={"เลื่อนภาพที่ " + (index + 1) + " ขึ้น"}
                  disabled={!index}
                  onClick={() => change(ordered(items, index, -1))}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  className="btn outline small"
                  aria-label={"เลื่อนภาพที่ " + (index + 1) + " ลง"}
                  disabled={index === items.length - 1}
                  onClick={() => change(ordered(items, index, 1))}
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  className="btn outline small"
                  onClick={() => setPreview(index)}
                >
                  <Eye size={16} />
                  ดูตัวอย่าง
                </button>
                {picker(index)}
                <button
                  className="btn outline small"
                  onClick={() => change(items.filter((_, i) => i !== index))}
                >
                  นำออก
                </button>
              </div>
            </div>
          </article>
        ))}
        {!items.length && <p>กรุณาเพิ่มภาพอย่างน้อย 1 ภาพ</p>}
        {(error || conflict) && (
          <Notice kind="error">
            {error || "มีการเปลี่ยนแปลงจากบัญชีอื่น โปรดโหลดค่าล่าสุด"}
          </Notice>
        )}
        {success && <Notice kind="success">{success}</Notice>}
        <div className="welcome-actions">
          <button
            className="btn primary"
            onClick={save}
            disabled={
              busy ||
              conflict ||
              !dirty ||
              !items.length ||
              items.some((s) => !s.alt.trim())
            }
          >
            {busy ? "กำลังดำเนินการ…" : "บันทึกและเผยแพร่"}
          </button>
          <button
            className="btn outline"
            onClick={async () => {
              const latest = await qc
                .fetchQuery({
                  queryKey: ["settings"],
                  queryFn: () => rows("app_settings", "*", "key"),
                  staleTime: 0,
                })
                .catch(() => null);
              const current = parseWelcome(
                latest?.find((r) => r.key === "welcome_slides")?.value,
              );
              if (!current) {
                setError("โหลดค่าล่าสุดไม่สำเร็จ");
                return;
              }
              setBaseline(current);
              change(current.items);
              setEnabled(current.enabled);
            }}
          >
            ยกเลิกการแก้ไขและโหลดค่าล่าสุด
          </button>
          <a href="#/" target="_blank" rel="noopener noreferrer">
            เปิดหน้าเว็บจริง ↗
          </a>
        </div>
      </fieldset>
      {preview !== null && (
        <WelcomeDialog
          items={items}
          preview
          start={preview}
          onEnter={() => setPreview(null)}
        />
      )}
    </>
  );
}

export default function WelcomeEditor() {
  const auth = useAuth();
  const q = useQuery({
    queryKey: ["settings"],
    queryFn: () => rows("app_settings", "*", "key"),
  });
  const saved = parseWelcome(
    q.data?.find((x) => x.key === "welcome_slides")?.value,
  );
  if (auth.role !== "admin") return <Notice kind="error">เฉพาะผู้ดูแลระบบ</Notice>;
  return (
    <State loading={q.isPending} error={q.error}>
      {saved ? (
        <Editor saved={saved} />
      ) : (
        <Notice kind="error">ไม่พบการตั้งค่าภาพเปิดเว็บไซต์</Notice>
      )}
    </State>
  );
}
