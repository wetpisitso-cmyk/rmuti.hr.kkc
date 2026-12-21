// Empty dates deliberately require a calendar or campus announcement.
export const themes = [
  ["newyear","วันขึ้นปีใหม่","🎆","navy","01-01","01-03","สวัสดีปีใหม่ ขอให้ทุกท่านพบแต่ความสุขและความสำเร็จ"],
  ["children","วันเด็กแห่งชาติ","🎈","sky","","","ส่งกำลังใจให้เด็กไทยทุกคนเติบโตอย่างมีความสุข"],
  ["lunar","ตรุษจีน","🏮","red","","","ซินเจียยู่อี่ ซินนี้ฮวดไช้"],
  ["love","วาเลนไทน์","♥","rose","02-14","02-14","ส่งต่อความรักและความปรารถนาดีให้กัน"],
  ["makha","วันมาฆบูชา","🪷","gold","","","ร่วมทำความดีและรักษาศีลในวันมาฆบูชา"],
  ["songkran","สงกรานต์","💧","sky","04-13","04-15","สุขสันต์วันสงกรานต์ เดินทางปลอดภัยทุกเส้นทาง"],
  ["plough","วันพืชมงคล","🌾","gold","","","ร่วมสืบสานพระราชพิธีพืชมงคล"],
  ["visakha","วันวิสาขบูชา","🪷","gold","","","ร่วมทำบุญและเวียนเทียนในวันวิสาขบูชา"],
  ["queen","วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าฯ พระบรมราชินี","✦","violet","06-03","06-03","ขอพระองค์ทรงพระเจริญ"],
  ["lent","วันเข้าพรรษา","🕯️","gold","","","ร่วมสืบสานประเพณีเข้าพรรษา"],
  ["king","วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระเจ้าอยู่หัว","✦","gold","07-28","07-28","ขอพระองค์ทรงพระเจริญ"],
  ["mother","วันแม่แห่งชาติ","❀","sky","08-12","08-12","ร่วมระลึกถึงพระคุณแม่"],
  ["memorial","วันนวมินทรมหาราช","✧","grey","10-13","10-13","น้อมรำลึกในพระมหากรุณาธิคุณอันหาที่สุดมิได้"],
  ["halloween","ฮาโลวีน","🎃","violet","10-31","10-31","Happy Halloween"],
  ["krathong","ลอยกระทง","🪷","navy","","","ร่วมสืบสานประเพณีลอยกระทง ใส่ใจสายน้ำ"],
  ["father","วันพ่อแห่งชาติ","✿","gold","12-05","12-05","ร่วมระลึกถึงพระคุณพ่อ"],
  ["christmas","คริสต์มาส","❄","rose","12-01","12-31","สุขสันต์วันคริสต์มาส จาก แผนกงานบริหารงานบุคคล"],
  ["countdown","ส่งท้ายปีเก่า","🎉","navy","12-31","12-31","ส่งท้ายปีเก่า ต้อนรับปีใหม่"],
  ["khon","ดอกคูนเสียงแคน","✿","gold","","","ม่วนซื่นสงกรานต์ขอนแก่น"],
  ["silk","เทศกาลไหมนานาชาติขอนแก่น","❖","violet","","","ร่วมสืบสานภูมิปัญญาผ้าไหมอีสาน"],
  ["rocket","บุญบั้งไฟ","✴","sky","","","ร่วมสืบสานประเพณีบุญบั้งไฟ"],
  ["candle","ประเพณีแห่เทียนพรรษา","🕯️","gold","","","สืบสานงานศิลป์ถิ่นอีสาน"],
  ["degree","พิธีพระราชทานปริญญาบัตร","🎓","navy","","","ขอแสดงความยินดีกับบัณฑิตทุกท่าน"],
  ["campus","วันสถาปนามหาวิทยาลัย","✦","orange","","","ร่วมภาคภูมิใจในวันสถาปนา มทร.อีสาน"],
] as const;
export type ThemeId = typeof themes[number][0];
export type Festival = {
  id: ThemeId; enabled: boolean; start: string; end: string;
  annual: boolean; density: number; message: string;
};
export type Schedule = { enabled: boolean; revision: number; items: Festival[] };
export const definition = (id: ThemeId) => themes.find(t => t[0] === id)!;
export const bangkokDate = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone:"Asia/Bangkok", year:"numeric", month:"2-digit", day:"2-digit" }).format(now);
export const thaiDate = (day: string) => day && new Intl.DateTimeFormat("th-TH", {
  timeZone:"Asia/Bangkok", day:"numeric", month:"short", year:"numeric",
}).format(new Date(day + "T00:00:00+07:00"));

export function defaults(year: string): Festival[] {
  return themes.map(([id,,,color,start,end,message]) => ({
    id, start:start ? year+"-"+start : "", end:end ? year+"-"+end : "",
    annual:!!start, density:color==="grey" ? 0 : id==="christmas" ? 2 : 1,
    message, enabled:id==="christmas",
  }));
}
export function parseSchedule(value: unknown, today: string): Schedule {
  const base = defaults(today.slice(0,4));
  if (!value || typeof value !== "object") return {enabled:true, revision:0, items:base};
  const data = value as Schedule;
  if (!Array.isArray(data.items)) return {enabled:false, revision:0, items:base};
  return { enabled:data.enabled === true, revision:data.revision, items:base.map(item =>
    data.items.find(row => row?.id === item.id) ?? {...item,enabled:false}) };
}

export function validate(item: Festival): string {
  if (!item.message.trim() || item.message.length>160) return "กรอกข้อความ 1–160 ตัวอักษร";
  if (!item.enabled && !item.start && !item.end) return "";
  if (!item.start || !item.end) return "กรุณาระบุวันที่เริ่มและสิ้นสุด";
  if (item.start > item.end) return "วันสิ้นสุดต้องไม่ก่อนวันเริ่ม";
  if (item.annual && item.start.slice(0,4) !== item.end.slice(0,4))
    return "กำหนดวันซ้ำในปีเดียวกัน หรือยกเลิกการแสดงซ้ำเพื่อกำหนดช่วงข้ามปี";
  return "";
}

// A one-time event overrides a recurring one. Within a group, shorter events
// take priority, then the order of the catalogue above resolves exact ties.
export function matches(schedule: Schedule, day: string): Festival[] {
  if (!schedule.enabled) return [];
  const span = (e: Festival) => Date.parse(e.end)-Date.parse(e.start);
  return schedule.items.filter(e => {
    if (!e.enabled || validate(e)) return false;
    const date = e.annual ? day.slice(5) : day;
    return date >= (e.annual ? e.start.slice(5) : e.start) && date <= (e.annual ? e.end.slice(5) : e.end);
  }).sort((a,b)=> Number(a.annual)-Number(b.annual) || span(a)-span(b));
}
