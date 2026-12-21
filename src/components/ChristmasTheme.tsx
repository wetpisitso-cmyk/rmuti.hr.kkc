import { useEffect, useState, type CSSProperties } from "react";
import { Snowflake, Sparkles, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { rows } from "../services/api";
import { bangkokDate, definition, matches, parseSchedule, type Festival } from "../lib/festivals";

type Preference = "on" | "quiet" | "off";
function reduced() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
function initialPreference(key: string, preview: boolean): Preference {
  try {
    const saved = !preview && sessionStorage.getItem(key);
    if (saved === "quiet" || saved === "off") return saved;
  } catch { /* Private browsing */ }
  return reduced() ? "quiet" : "on";
}

function Particles({ item }: {item: Festival}) {
  const count = [0,16,36,56][item.density];
  const christmas = item.id === "christmas";
  const icon = definition(item.id)[2];
  return (
    <div id="xmas-snow" aria-hidden="true" data-density={item.density}>
      {Array.from({length:count}, (_,i) => (
        <i key={i} style={{
          "--x": ((i * 38.197) % 100) + "%",
          "--duration": (13 + i % 11) + "s",
          "--start": -(i * 7.31 % (13 + i % 11)) + "s",
          "--wave": (3 + i % 4) + "s",
          "--size": (10 + i * 7 % 11) + "px",
          "--ice": ["#6994bd", "#fff", "#a2bfda", "#fffdf8"][i % 4],
          "--opacity": 0.55 + (i % 5) * 0.08,
        } as CSSProperties}>
          {christmas ? <Snowflake /> : <span>{i%3===1 ? "✦" : icon}</span>}
        </i>
      ))}
    </div>
  );
}

export function FestivalBanner({item, preview = false}: {item: Festival; preview?: boolean}) {
  const [id,name,icon,palette] = definition(item.id);
  const christmas = id === "christmas";
  const key = christmas ? "rmuti-christmas-preference" : "rmuti-festival-"+id;
  const [preference,setPreference] = useState(() => initialPreference(key,preview));
  const hasEffects = item.density > 0;
  const moving = hasEffects && preference === "on";
  const label = (moving ? "ปิด" : "เปิด") + (christmas ? "หิมะ" : "เอฟเฟกต์");
  function choose(value: Preference) {
    setPreference(value);
    if (preview) return;
    try { sessionStorage.setItem(key,value); } catch { /* Keep the in-memory choice. */ }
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
    return <button type="button" id="xmas-reopen" onClick={()=>choose(reduced()?"quiet":"on")}>
      {christmas ? <Snowflake size={18}/> : <Sparkles size={18}/>} เปิดธีม{name}
    </button>;
  }
  return (
    <>
      <aside id="festive-bar" aria-label={"ธีม"+name} data-theme={id} data-palette={palette} data-motion={moving}>
        <div className="xmas-greeting">
          {christmas ? <Sparkles aria-hidden="true"/> : <em aria-hidden="true">{icon}</em>}
          <b>{christmas ? "Merry Christmas" : name}</b><i aria-hidden="true" />
          <span>{item.message}</span>
          <Sparkles aria-hidden="true"/>
        </div>
        <div className="fest-controls">
          {hasEffects && <button type="button" id="xmas-snow-toggle" aria-label={label} title={label}
            onClick={()=>choose(moving?"quiet":"on")}>
            {christmas ? <Snowflake size={17}/> : <Sparkles size={17}/>}<span>{label}</span>
          </button>}
          {!preview && <button type="button" id="xmas-dismiss" aria-label={"ปิดธีม"+name}
            title={"ปิดธีม"+name} onClick={()=>choose("off")}><X size={17} /></button>}
        </div>
      </aside>
      {moving && <Particles item={item}/>}
    </>
  );
}

function ScheduledBanner() {
  // Share public settings with Layout; recheck open tabs after midnight or edits.
  const {data} = useQuery({
    queryKey:["settings"],
    queryFn:()=>rows("app_settings","*","key"),
    refetchInterval: 60_000, refetchOnWindowFocus:"always",
  });
  const [today,setToday] = useState(() => bangkokDate());
  useEffect(()=>{
    const tick = ()=>setToday(bangkokDate());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange",tick);
    return ()=>{window.clearInterval(timer); document.removeEventListener("visibilitychange",tick);};
  },[]);
  if (!data) return null;
  const schedule = parseSchedule(data.find(s=>s.key==="festival_themes")?.value,today);
  const active = matches(schedule,today)[0];
  return active ? <FestivalBanner key={active.id} item={active}/> : null;
}

export function ChristmasTheme() {
  const { pathname } = useLocation();
  return pathname === "/" ? <ScheduledBanner/> : null;
}
