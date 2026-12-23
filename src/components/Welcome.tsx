import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { bucket, slideIndex, type Slide } from "../lib/welcome";
import { supabaseUrl } from "../lib/supabase";
import "./welcome.css";

export type DisplaySlide = Slide & { preview?: string };
const assets = import.meta.env.BASE_URL;
export function SlideArt({ item }: { item: DisplaySlide }) {
  const [broken, setBroken] = useState(false);
  const builtIn = item.path === "campus" || item.path === "guide";
  if (!builtIn && !broken)
    return (
      <img
        className="wi-photo"
        onError={() => setBroken(true)}
        alt={item.alt}
        src={
          item.preview ||
          supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + item.path
        }
      />
    );
  if (item.path === "guide")
    return (
      <div className="wi-guide">
        <span>RMUTI KHON KAEN</span>
        <strong>ขั้นตอนการสมัครงาน</strong>
        <ol>
          {[
            "เลือกตำแหน่งที่เปิดรับ",
            "กรอกใบสมัครและแนบเอกสาร",
            "ยืนยันการส่งและติดตามผลใน “ใบสมัครของฉัน”",
          ].map((t, i) => (
            <li key={t}>
              <b>0{i + 1}</b>
              {t}
            </li>
          ))}
        </ol>
      </div>
    );
  return (
    <div className="wi-campus">
      <img
        className="wi-building"
        src={assets + "rmuti-building.webp"}
        alt="อาคารวิทยาเขตขอนแก่น"
      />
      <div className="wi-copy">
        <img
          className="wi-crest"
          src={assets + "logo.png"}
          alt="ตรามหาวิทยาลัย"
        />
        <span>RMUTI KHON KAEN</span>
        <strong>
          ระบบรับสมัคร
          <br />
          บุคลากรออนไลน์
        </strong>
        <i aria-hidden="true" />
        <p>
          มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน
          <br />
          <b>วิทยาเขตขอนแก่น</b>
        </p>
        {broken && <small>โหลดภาพประกาศไม่ได้</small>}
      </div>
    </div>
  );
}

export function WelcomeDialog({
  items,
  onEnter,
  preview = false,
  start = 0,
}: {
  items: DisplaySlide[];
  onEnter: () => void;
  preview?: boolean;
  start?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    button = useRef<HTMLButtonElement>(null),
    touch = useRef<number | null>(null);
  const [index, setIndex] = useState(start);
  const count = items.length;
  const pos = slideIndex(index, 0, count);
  function shift(n: number) {
    setIndex((i) => slideIndex(i, n, count));
  }
  useLayoutEffect(() => {
    const node = dialog.current!;
    const saved = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    node.showModal();
    button.current?.focus({ preventScroll: true });
    return () => {
      node.close();
      document.documentElement.style.overflow = saved;
    };
  }, []);
  return createPortal(
    <dialog
      className="wi-modal"
      ref={dialog}
      aria-label={preview ? "ตัวอย่างหน้าเปิดเว็บไซต์" : "ยินดีต้อนรับสู่ระบบรับสมัครบุคลากร"}
      onCancel={(e) => {
        e.preventDefault();
        onEnter();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          shift(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className="wi-wrap">
        <div
          className="wi-frame"
          role="region"
          aria-roledescription="สไลด์"
          aria-label="ภาพประชาสัมพันธ์"
          onTouchStart={(e) => {
            touch.current =
              e.touches.length === 1 ? e.touches[0].clientX : null;
          }}
          onTouchEnd={(e) => {
            if (touch.current !== null) {
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 48) shift(dx < 0 ? 1 : -1);
            }
            touch.current = null;
          }}
        >
          <div className="wi-art" aria-live="polite">
            {items[pos] ? (
              <SlideArt key={items[pos].path} item={items[pos]} />
            ) : (
              <span>กำลังเตรียมภาพ…</span>
            )}
          </div>
          {count > 1 && (
            <>
              <button
                type="button"
                className="wi-nav wi-prev"
                aria-label="ภาพก่อนหน้า"
                onClick={() => shift(-1)}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="wi-nav wi-next"
                aria-label="ภาพถัดไป"
                onClick={() => shift(1)}
              >
                <ChevronRight />
              </button>
            </>
          )}
        </div>
        <button
          className="wi-enter"
          type="button"
          ref={button}
          onClick={onEnter}
        >
          {preview ? "กลับไปแก้ไข" : (
            <span>
              <span style={{ whiteSpace: "nowrap" }}>เข้าสู่เว็บไซต์ สมัครงานออนไลน์</span>{"  "}
              <span style={{ whiteSpace: "nowrap" }}>มทร.อีสานขอนแก่น</span>
            </span>
          )}
          <ArrowRight size={19} />
        </button>
        {count > 1 && (
          <div className="wi-dots">
            {items.map((item, i) => (
              <button
                type="button"
                key={item.path}
                aria-label={"ภาพที่ " + (i + 1)}
                aria-current={pos === i ? "true" : undefined}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
