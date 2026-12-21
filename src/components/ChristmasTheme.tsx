import { useEffect, useState, type CSSProperties } from "react";
import { Snowflake, Sparkles, X } from "lucide-react";
import { useLocation } from "react-router-dom";

const key = "rmuti-christmas-preference";
type Preference = "on" | "quiet" | "off";

function initialPreference(): Preference {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === "quiet" || saved === "off") return saved;
  } catch { /* Optional on devices that block browser storage. */ }
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "quiet" : "on";
}

function Snow() {
  // Use a stable pattern so refreshing the notification count does not restart the animation.
  const [flakes] = useState(() => Array.from({ length: 36 }, (_, i) => ({
    "--x": ((i * 38.197) % 100) + "%",
    "--duration": (13 + i % 11) + "s",
    "--start": -(i * 7.31 % (13 + i % 11)) + "s",
    "--wave": (3 + i % 4) + "s",
    "--size": (10 + i * 7 % 11) + "px",
    "--ice": ["#6994bd", "#fff", "#a2bfda", "#fffdf8"][i % 4],
    "--opacity": 0.55 + (i % 5) * 0.08,
  } as CSSProperties)));
  return (
    <div id="xmas-snow" aria-hidden="true">
      {flakes.map((style, i) => <i key={i} style={style}><Snowflake /></i>)}
    </div>
  );
}

function HolidayControls() {
  const [preference, setPreference] = useState(initialPreference);
  const moving = preference === "on";
  const label = moving ? "ปิดหิมะ" : "เปิดหิมะ";

  function choose(value: Preference) {
    setPreference(value);
    try { sessionStorage.setItem(key, value); } catch { /* Keep the in-memory choice. */ }
  }

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (query?.matches) setPreference(current => current === "on" ? "quiet" : current);
    };
    query?.addEventListener?.("change", stop);
    return () => query?.removeEventListener?.("change", stop);
  }, []);

  if (preference === "off") {
    return (
      <button type="button" id="xmas-reopen" onClick={() => choose(
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "quiet" : "on"
      )}>
        <Snowflake size={18} aria-hidden="true" /> เปิดธีมคริสต์มาส
      </button>
    );
  }
  return (
    <>
      <aside id="festive-bar" aria-label="ธีมคริสต์มาส" data-motion={moving}>
        <div className="xmas-greeting">
          <Sparkles aria-hidden="true" />
          <b lang="en">Merry Christmas</b><i aria-hidden="true" />
          <span>สุขสันต์วันคริสต์มาส จาก แผนกงานบริหารงานบุคคล</span>
          <Sparkles aria-hidden="true" />
        </div>
        <div className="fest-controls">
          <button type="button" id="xmas-snow-toggle" aria-label={label} title={label}
            onClick={() => choose(moving ? "quiet" : "on")}>
            <Snowflake size={17} aria-hidden="true" /><span>{label}</span>
          </button>
          <button type="button" id="xmas-dismiss" aria-label="ปิดธีมคริสต์มาส"
            title="ปิดธีมคริสต์มาส" onClick={() => choose("off")}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      </aside>
      {moving && <Snow />}
    </>
  );
}

export function ChristmasTheme() {
  const { pathname } = useLocation();
  if (pathname !== "/") return null;
  const month = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok", month: "2-digit",
  }).format(new Date());
  return month === "12" ? <HolidayControls /> : null;
}
