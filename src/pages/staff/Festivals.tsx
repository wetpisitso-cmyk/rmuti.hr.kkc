import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { rows, rpc } from "../../services/api";
import { FestivalBanner } from "../../components/ChristmasTheme";
import { ChristmasTrim } from "../../components/ChristmasTrim";
import { bangkokDate, definition, matches, parseSchedule, thaiDate, validate, type Festival, type Schedule } from "../../lib/festivals";
import "./festivals.css";

function Editor({saved, reload}: {saved:Schedule;reload:()=>void}) {
  const qc=useQueryClient();
  const now=bangkokDate();
  const [plan,setPlan]=useState(saved);
  const [selected,select]=useState(matches(saved,now)[0]?.id ?? "christmas");
  const [day,setDay]=useState(now);
  const [check,setCheck]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [error,setError]=useState("");
  const item=plan.items.find(t=>t.id===selected)!;
  const [,name,icon]=definition(selected);
  const candidates=day ? matches(plan,day) : [];
  const show=check ? candidates[0] : item;
  const invalid=plan.items.find(t=>validate(t));
  const dirty=JSON.stringify(saved)!==JSON.stringify(plan);
  const live=matches(saved,now)[0];
  function patch(value:Partial<Festival>){
    setCheck(false);setStatus("");setError("");
    setPlan({...plan,items:plan.items.map(t=>t.id===selected?{...t,...value}:t)});
  }
  async function publish(){
    if (busy || invalid || !dirty) return;
    setBusy(true);setStatus("");setError("");
    try {
      const rev=await rpc<number>("save_festival_themes",{p_revision:plan.revision,p_value:{enabled:plan.enabled,items:plan.items}});
      const updated={...plan,revision:rev};
      setPlan(updated);
      qc.setQueryData(["settings"],(old?:{key:string;value:unknown}[]) =>
        old?.map(r=>r.key==="festival_themes"?{...r,value:updated}:r));
      setStatus("บันทึกแล้ว หน้าแรกจะใช้ตารางใหม่เมื่อโหลดอีกครั้ง");
    } catch(e) {
      const msg=(e as {message?:string})?.message ?? "";
      setError(msg.includes("FESTIVAL_VERSION_CONFLICT")?"มีผู้แก้ไขตารางนี้แล้ว กรุณาโหลดข้อมูลล่าสุดก่อนบันทึกอีกครั้ง":"บันทึกไม่สำเร็จ กรุณาตรวจสอบสิทธิ์และการเชื่อมต่อ แล้วลองอีกครั้ง");
    } finally {setBusy(false);}
  }
  return <div className="festival-admin">
    <div className="fa-heading">
      <div><h1>ธีมเทศกาล</h1><p>หน้าแรกวันนี้ · {thaiDate(now)} · {live ? definition(live.id)[1] : "ธีมปกติ"}</p></div>
      <a className="btn outline" href="#/" target="_blank" rel="noopener noreferrer">ดูหน้าเว็บจริง ↗</a>
    </div>
    <fieldset disabled={busy} className="fa-body">
      <div className="fa-master">
        <label><input type="checkbox" checked={plan.enabled} onChange={e=>{setPlan({...plan,enabled:e.target.checked});setStatus("");setCheck(true);setDay(now);}}/> เปิดระบบธีมอัตโนมัติ</label>
        <span>{plan.items.filter(t=>t.enabled).length} จาก {plan.items.length} ธีมเปิดใช้งาน · เวลาไทย</span>
      </div>
      <div className="fa-columns">
        <section className="fa-card">
          <label>เลือกเทศกาล
            <select value={selected} onChange={e=>{select(e.target.value as Festival["id"]);setCheck(false);}}>
              {plan.items.map(t=><option key={t.id} value={t.id}>{t.enabled?"✓ ":""}{definition(t.id)[1]}</option>)}
            </select>
          </label>
          <label className="fa-toggle"><input type="checkbox" checked={item.enabled} onChange={e=>patch({enabled:e.target.checked})}/> เปิดใช้ธีมนี้ตามวันที่กำหนด</label>
          <div className="fa-dates">
            <label>วันเริ่ม<input type="date" value={item.start} onChange={e=>patch({start:e.target.value})}/><small>{thaiDate(item.start)}</small></label>
            <label>วันสิ้นสุด<input type="date" value={item.end} onChange={e=>patch({end:e.target.value})}/><small>{thaiDate(item.end)}</small></label>
          </div>
          <label className="fa-toggle"><input type="checkbox" checked={item.annual} onChange={e=>patch({annual:e.target.checked})}/> ใช้วันและเดือนเดิมทุกปี</label>
          <small>เริ่ม 00.00 น. ถึงสิ้นวันสุดท้าย หากวันเทศกาลเปลี่ยนทุกปีให้ระบุวันที่จริงและไม่เลือกซ้ำ</small>
          <label>ข้อความบนหน้าแรก
            <textarea rows={3} value={item.message} maxLength={160} onChange={e=>patch({message:e.target.value})}/>
          </label>
          <small>{item.message.length}/160 ตัวอักษร · ข้อความที่บันทึกเป็นข้อมูลสาธารณะ</small>
          <label>ระดับเอฟเฟกต์
            <select value={item.density} onChange={e=>patch({density:Number(e.target.value)})}>
              {["ไม่มีภาพเคลื่อนไหว","เบา","ปานกลาง","มาก"].map((v,i)=><option key={v} value={i}>{v}</option>)}
            </select>
          </label>
        </section>
        <section className="fa-card">
          <h2>ตัวอย่างก่อนเผยแพร่</h2>
          <div className="fa-tabs">
            <button aria-pressed={!check} onClick={()=>setCheck(false)}>{icon} {name}</button>
            <button aria-pressed={check} onClick={()=>setCheck(true)}>จำลองตามวันที่</button>
          </div>
          {check && <label>ตรวจตารางวันที่<input type="date" value={day} onChange={e=>setDay(e.target.value)}/><small>{thaiDate(day)}</small></label>}
          <div className="fa-preview">
            {show && <FestivalBanner key={show.id} item={show} preview/>}
            <div className="campus-visual">
              {show?.id==="christmas" && <ChristmasTrim/>}
              <img src={import.meta.env.BASE_URL+"rmuti-building.webp"} alt="อาคารวิทยาเขตขอนแก่น"/>
            </div>
          </div>
          <p>{check ? (show ? "แสดงธีม "+definition(show.id)[1] : "ใช้หน้าเว็บปกติ") : "ตัวอย่างธีมที่เลือก แม้ยังไม่ได้เปิดใช้งาน"}</p>
          {check && candidates.length>1 && <p>ธีมที่ทับซ้อนกัน · {candidates.slice(1).map(t=>definition(t.id)[1]).join(" · ")}</p>}
          <small>หากวันที่ตรงกัน ระบบเลือกธีมเฉพาะปีก่อนธีมรายปี แล้วเลือกช่วงที่สั้นกว่า หากเท่ากันจะใช้ลำดับในรายการ</small>
          <h2>ตารางที่เปิดไว้</h2>
          {plan.items.filter(t=>t.enabled).map(t=><button className="fa-entry" key={t.id} onClick={()=>{select(t.id);setCheck(false);}}>
            <b>{definition(t.id)[2]} {definition(t.id)[1]}</b><small>{t.start&&t.end?thaiDate(t.start)+" – "+thaiDate(t.end):"รอกำหนดวันที่"}{t.annual?" · ทุกปี":""}</small>
          </button>)}
          {!plan.enabled && <p>ปิดระบบอัตโนมัติอยู่ เมื่อบันทึกจะใช้หน้าเว็บปกติ</p>}
        </section>
      </div>
      <div className="fa-actions">
        <div role="status">{invalid ? <button className="fa-error" onClick={()=>select(invalid.id)}>{definition(invalid.id)[1]} · {validate(invalid)}</button> :
          error ? <span className="fa-error">{error}</span> : dirty ? "ยังไม่ได้บันทึกการแก้ไข" : status || "ไม่มีการแก้ไขค้างอยู่"}</div>
        <button className="btn outline" onClick={()=>{if(!dirty||window.confirm("ยกเลิกการแก้ไขที่ยังไม่บันทึกและโหลดข้อมูลล่าสุดหรือไม่"))reload();}}>โหลดข้อมูลล่าสุด</button>
        <button className="btn primary" onClick={publish} disabled={busy||!!invalid||!dirty}>{busy?"กำลังบันทึก…":"บันทึกและเผยแพร่"}</button>
      </div>
    </fieldset>
  </div>;
}

export default function Festivals() {
  const {role}=useAuth();
  const [epoch,setEpoch]=useState(0);
  const q=useQuery({queryKey:["settings"],queryFn:()=>rows("app_settings","*","key"), enabled:role==="admin",refetchOnMount:"always"});
  if(role!=="admin")return <p>สำหรับผู้ดูแลระบบเท่านั้น</p>;
  if(q.isPending || q.isFetching)return <p>กำลังโหลดตารางเทศกาล…</p>;
  const row=q.data?.find(t=>t.key==="festival_themes");
  if(!row)return <button onClick={()=>void q.refetch()}>โหลดการตั้งค่าไม่สำเร็จ กดเพื่อลองอีกครั้ง</button>;
  return <Editor key={epoch} saved={parseSchedule(row.value,bangkokDate())} reload={()=>void q.refetch().then(result=>{if(result.isSuccess)setEpoch(v=>v+1);})}/>;
}
