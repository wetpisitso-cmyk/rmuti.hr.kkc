import { Link } from "react-router-dom";
import { scrollToGuideSection } from "../../lib/guide-scroll";
import { ArrowRight, BookOpenCheck, BriefcaseBusiness, CalendarDays, ClipboardCheck, CreditCard, FileDown, FileSignature, FileText, LockKeyhole, Megaphone, Settings, ShieldCheck, Trash2, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
type GuideStep={number:string;title:string;description:string;details:string[];Icon:LucideIcon;to?:string;label?:string};
const workflow:GuideStep[]=[
 {number:"01",title:"เข้าสู่ระบบ Admin",description:"ใช้บัญชีผู้ดูแลระบบที่ได้รับสิทธิ์",details:["เข้าหน้าเข้าสู่ระบบ Admin ด้วย Username และ Password ที่กำหนดไว้","หากเป็นบัญชี Admin เดิมที่ยังไม่มี Username ให้ตั้งค่าจากหน้าตั้งค่าระบบก่อน","ไม่แบ่งปันรหัสผ่าน และออกจากระบบเมื่อใช้งานเสร็จ"],Icon:LockKeyhole,to:"/admin/login",label:"หน้าเข้าสู่ระบบ"},
 {number:"02",title:"ตั้งค่าหน่วยงานและรอบรับสมัคร",description:"จัดเตรียมข้อมูลก่อนเปิดรับสมัคร",details:["ตรวจสอบชื่อหน่วยงาน ข้อมูลติดต่อ และนโยบายข้อมูลส่วนบุคคลในเมนูตั้งค่า","ไปที่ «รอบการรับสมัคร» กำหนดปี พ.ศ. วันเริ่ม–สิ้นสุด และจำนวนตำแหน่งต่อคน","ตรวจทานวันเวลาให้ถูกต้องก่อนเลือกเผยแพร่รอบ"],Icon:CalendarDays,to:"/staff/rounds",label:"จัดการรอบรับสมัคร"},
 {number:"03",title:"สร้างตำแหน่งและรายการเอกสาร",description:"ประกาศตำแหน่งให้ผู้สมัครเห็น",details:["ไปเมนู «ตำแหน่งรับสมัคร» แล้วเพิ่มหรือแก้ไขตำแหน่ง","เลือกหน่วยงาน รอบรับสมัคร คุณสมบัติ จำนวนอัตรา และค่าธรรมเนียม (ถ้ามี)","กำหนดประเภทเอกสารบังคับ/ถ้ามี โดยตั้งขนาดไฟล์สูงสุดได้ 1–3 MB ต่อไฟล์","เลือกเผยแพร่เมื่อรายละเอียดถูกต้องครบถ้วน ตำแหน่งที่เก็บถาวรจะไม่เปิดรับสมัครใหม่"],Icon:BriefcaseBusiness,to:"/staff/jobs",label:"จัดการตำแหน่ง"},
 {number:"04",title:"ตรวจสอบและค้นหาใบสมัคร",description:"อ่านรายละเอียดและหลักฐานก่อนพิจารณา",details:["เปิด «ตรวจใบสมัคร» กรองตามปี รอบ ตำแหน่ง หน่วยงาน สถานะ หรือค้นหาชื่อ/เลขผู้สมัคร","เปิดใบสมัครที่ต้องการ เพื่อตรวจข้อมูลส่วนตัว คุณวุฒิ และเอกสารแนบ","บันทึกหมายเหตุภายใน หรือส่งกลับให้แก้ไขเมื่อเอกสารไม่ครบ/ข้อมูลผิด","เปลี่ยนสถานะการตรวจคุณสมบัติตามผลการพิจารณา"],Icon:ClipboardCheck,to:"/staff/applications",label:"ตรวจใบสมัคร"},
 {number:"05",title:"ตรวจหลักฐานชำระเงิน",description:"กรณีตำแหน่งที่เรียกเก็บค่าธรรมเนียม",details:["เปิดใบสมัครที่มีหลักฐานชำระเงิน แล้วดูสลิป ยอดเงิน และวันเวลาชำระ","ตรวจความถูกต้องก่อนกดยืนยันหรือไม่ยืนยันรายการชำระเงิน","การอัปโหลดสลิปของผู้สมัครไม่ทำให้สถานะชำระเงินผ่านโดยอัตโนมัติ"],Icon:CreditCard,to:"/staff/applications",label:"เปิดรายการใบสมัคร"},
 {number:"06",title:"ออกเลขผู้สมัครแบบกำหนดเอง",description:"เลขภาษาไทย ภาษาอังกฤษ และตัวเลข",details:["เปิดใบสมัครที่ส่งแล้ว ไปที่ส่วน «ออกเลขผู้สมัครโดย Admin»","กำหนดเลขได้อิสระ เช่น มทร.ขก./๒๕๖๙/๐๐๑ หรือ HR-2569-001","ระบบตรวจเลขซ้ำ และอาจล็อกการเปลี่ยนเลขหลังมีลายเซ็นรับรองแล้ว","ตรวจเลขให้ถูกต้องก่อนกดยืนยันการออกเลข"],Icon:FileText,to:"/staff/applications",label:"จัดการเลขผู้สมัคร"},
 {number:"07",title:"เซ็นรับรองก่อนอนุมัติ PDF",description:"ทุกขั้นต้องเสร็จก่อนผู้สมัครดาวน์โหลดได้",details:["ตรวจข้อมูลผู้สมัครและเอกสารแนบให้เสร็จทั้งสองขั้น แล้วตรวจสลิป (ถ้ามี) ให้สถานะยืนยันแล้ว","บันทึกผลเป็น «ผ่านคุณสมบัติ» และกำหนดเลขผู้สมัครในแท็บ «เลขที่และ PDF»","Admin วาดลายเซ็นในช่องรับรองและกดยืนยันการลงนามก่อน ลายเซ็นที่บันทึกแล้วไม่สามารถลงนามทับได้","เมื่อเซ็นเรียบร้อยจึงกด «ยืนยันให้ดาวน์โหลดใบสมัคร»; ระบบตรวจสิทธิ์ในฐานข้อมูลด้วย"],Icon:FileSignature,to:"/staff/applications",label:"ตรวจและรับรองใบสมัคร"},
 {number:"08",title:"กำหนดสอบและบันทึกผล",description:"จัดการเลขสอบ คะแนน และผลคัดเลือก",details:["เมนู «จัดห้องสอบ» ใช้สร้างกำหนดสอบและเลือกเผยแพร่ตามรอบ","กำหนดผู้เข้าสอบ เลขสอบ และข้อมูลที่จำเป็นผ่านเมนูของระบบ","บันทึกคะแนนและผลร่าง ตรวจความถูกต้องก่อนขั้นตอนเผยแพร่"],Icon:ClipboardCheck,to:"/staff/exams",label:"การสอบและคะแนน"},
 {number:"09",title:"ประกาศพร้อมแบนเนอร์ / เผยแพร่ผล",description:"ข่าวและผลคัดเลือกมีขั้นตอนเผยแพร่แยกกัน",details:["เปิด «ประกาศและเผยแพร่ผล» → «ข่าว / เอกสารประกาศ» แล้วเพิ่มหัวข้อ เนื้อหา และลิงก์ไฟล์ (ถ้ามี)","เพิ่มรูปแบนเนอร์ JPG/PNG/WebP ได้ ระบบแปลงเป็น WebP ก่อนจัดเก็บ ใช้ปุ่มตัวอย่าง เปลี่ยนรูป หรือนำรูปออก","ติ๊ก «เผยแพร่ประกาศ» ก่อนบันทึกเพื่อให้ผู้สมัครเห็นบนหน้าแรกและหน้าประกาศ","ในแท็บ «ตรวจร่าง / เผยแพร่รายชื่อ» ให้เลือกรายการสอบ ตรวจข้อมูล และกดเผยแพร่ผลเมื่ออนุมัติแล้ว"],Icon:Megaphone,to:"/staff/publish",label:"ประกาศและเผยแพร่"},
 {number:"10",title:"บัญชีผู้ใช้ ตั้งค่าธนาคาร และประวัติ",description:"ตรวจสอบการตั้งค่าส่วนกลางและดูแลข้อมูลอย่างปลอดภัย",details:["หน้าภาพรวมและตรวจใบสมัครมีตัวกรองและเครื่องมือส่งออกตามสิทธิ์","เมนู «จัดการบัญชีและสิทธิ์» จัดการบทบาทและสิทธิ์เจ้าหน้าที่","เมนู «ตั้งค่าเว็บไซต์และเทศกาล» ตั้ง Username Admin ข้อมูลติดต่อ นโยบายความเป็นส่วนตัว และระยะเวลาเก็บข้อมูล","กำหนดธนาคาร เลขบัญชี และ QR Code ส่วนกลาง (PNG/JPG ไม่เกิน 1 MB) ไม่ต้องกรอกบัญชีซ้ำทุกตำแหน่ง","ก่อนลบข้อมูลผู้สมัครทดสอบ ตรวจว่ามีสลิป ใบรับชำระเงิน และไฟล์แนบหรือไม่; ข้อมูลการเงินอาจถูกป้องกันการลบถาวร"],Icon:Settings,to:"/staff/settings",label:"ตั้งค่าเว็บไซต์และเทศกาล"},
];
const faq=[
 ["ผู้สมัครยังดาวน์โหลดใบสมัคร PDF ไม่ได้ เพราะอะไร?","ต้องตรวจข้อมูลและเอกสารครบ ยืนยันชำระเงิน (ถ้ามี) บันทึกผ่านคุณสมบัติ ออกเลขผู้สมัคร Admin เซ็นรับรอง และจึงกด «ยืนยันให้ดาวน์โหลดใบสมัคร» ระบบตรวจสิทธิ์ในฐานข้อมูลด้วย"],
 ["ออกเลขภาษาไทยได้หรือไม่?","ได้ สามารถกรอกเลขที่ภาษาไทยและรูปแบบที่ต้องการได้โดยไม่ซ้ำกัน แต่บางกรณีไม่สามารถเปลี่ยนเลขได้หลังรับรองลายเซ็น"],
 ["อัปโหลดเอกสารได้ขนาดเท่าไร?","ระบบจำกัดไฟล์ใหม่สูงสุด 3 MB ต่อไฟล์ รวมรูปภาพ PDF และสลิป สามารถกำหนดขนาดต่ำกว่านี้ได้ตามตำแหน่ง"],
 ["ต้องตั้งบัญชีธนาคารซ้ำทุกตำแหน่งไหม?","ไม่ต้อง ตั้งที่เมนู «ตั้งค่าเว็บไซต์และเทศกาล» เพียงจุดเดียว ส่วนตำแหน่งกำหนดเฉพาะค่าธรรมเนียมและคำแนะนำเพิ่มเติมได้"],
 ["ลงลายเซ็นไม่ได้หรือช่องเซ็นไม่ขึ้นเพราะอะไร?","เปิดใบสมัครในบัญชี Admin ไปแท็บ «เลขที่และ PDF» และตรวจว่าใบสมัครผ่านคุณสมบัติ มีเลขผู้สมัคร ยืนยันค่าธรรมเนียม (ถ้ามี) และได้กดยืนยันตรวจข้อมูลกับเอกสารครบ"],
 ["เพิ่มรูปแบนเนอร์ประกาศที่ไหน?","เปิด «ประกาศและเผยแพร่ผล» → «ข่าว / เอกสารประกาศ» เพิ่มหรือแก้ไขประกาศ แล้วอัปโหลด JPG/PNG/WebP ซึ่งระบบบีบอัดก่อนเก็บ"],
 ["เหตุใดลบตำแหน่งไม่สำเร็จ?","หากมีใบสมัครหรือข้อมูลที่อ้างอิงตำแหน่ง ระบบอาจไม่อนุญาตให้ลบถาวร ให้ใช้ «เก็บถาวร» เพื่อหยุดเผยแพร่และคงข้อมูลเดิมก่อน"],
 ["เจ้าหน้าที่ทุกคนเห็นเมนู Admin หรือไม่?","ไม่ เมนูถูกจำกัดตามบทบาทและสิทธิ์ ส่วนคู่มือนี้ต้องเป็นบัญชี Admin เท่านั้น ผู้สมัครทั่วไปเข้าไม่ได้"],
 ["มอบหมายงานให้เจ้าหน้าที่อย่างไร?","เปิด ผู้ดูแลระบบ → มอบหมายงาน ระบุงาน ผู้รับผิดชอบ และกำหนดส่ง ผู้รับผิดชอบกดทำเสร็จแล้วได้จาก ภาพรวม → งานของฉัน"],
 ["ต้องการดูประวัติการเปลี่ยนแปลงทำอย่างไร?","เปิดเมนู «ประวัติการใช้งาน» และตรวจรายการในส่วนประวัติการเปลี่ยนแปลงล่าสุด"],
];
export default function AdminGuide(){
 const auth=useAuth();
 if(auth.loading) return <div className="manual-page"><p>กำลังตรวจสอบสิทธิ์…</p></div>;
 if(!auth.session || auth.role!=="admin") return <div className="manual-page"><div className="manual-access-denied"><ShieldCheck size={26}/><h2>สงวนสิทธิ์เฉพาะผู้ดูแลระบบ</h2><p>คู่มือฉบับนี้เข้าถึงได้เฉพาะบัญชี Admin ที่ได้รับอนุญาต</p></div></div>;
 return <div className="manual-page admin-manual">
  <header className="manual-hero">
   <div className="manual-hero-content">
    <span className="manual-eyebrow"><ShieldCheck size={17}/> ADMINISTRATOR HANDBOOK · PRIVATE</span>
    <h1>คู่มือการใช้งาน<br/><span>สำหรับผู้ดูแลระบบ</span></h1>
    <p>แนวทางใช้งานหลังบ้านตั้งแต่เปิดรอบรับสมัคร ตรวจเอกสาร ออกเลข รับรองใบสมัคร ไปจนถึงการเผยแพร่ผล</p>
    <div className="manual-hero-actions">
     <Link className="btn manual-light-btn" to="/staff"><ArrowRight size={18}/> กลับหน้าภาพรวม</Link>
     <button type="button" className="btn manual-ghost-btn" onClick={() => scrollToGuideSection("admin-workflow")}><BookOpenCheck size={17}/> อ่านขั้นตอนการทำงาน</button>
    </div>
   </div>
   <div className="manual-hero-art" aria-hidden="true"><div className="manual-art-icon"><ShieldCheck size={76} strokeWidth={1.5}/></div><span className="manual-art-label"><LockKeyhole size={17}/> ADMIN ACCESS ONLY</span></div>
  </header>
  <nav className="manual-topic-nav" aria-label="สารบัญคู่มือผู้ดูแลระบบ">
   <button type="button" onClick={() => scrollToGuideSection("admin-menu")}><Settings size={17}/> เมนูหลังบ้าน</button>
   <button type="button" onClick={() => scrollToGuideSection("admin-workflow")}><ClipboardCheck size={17}/> ขั้นตอน Admin</button>
   <button type="button" onClick={() => scrollToGuideSection("admin-pdf")}><FileSignature size={17}/> อนุมัติ PDF</button>
   <button type="button" onClick={() => scrollToGuideSection("admin-faq")}><BookOpenCheck size={17}/> คำถามที่พบบ่อย</button>
  </nav>
  <section className="manual-info-banner admin-manual-info">
   <div><LockKeyhole size={23}/><span><strong>สิทธิ์เฉพาะ Admin</strong><small>เข้าสู่ระบบก่อนอ่านคู่มือ</small></span></div>
   <div><FileSignature size={23}/><span><strong>ออกเลข / อนุมัติ PDF</strong><small>ตรวจสอบก่อนรับรองทุกครั้ง</small></span></div>
   <div><ShieldCheck size={23}/><span><strong>คุ้มครองข้อมูลผู้สมัคร</strong><small>ตรวจสอบก่อนส่งออกและลบข้อมูล</small></span></div>
  </section>
  <section className="manual-section manual-framed-section" id="admin-workflow">
   <div className="manual-section-heading"><div><span className="manual-kicker">ADMIN WORKFLOW</span><h2>ขั้นตอนการจัดการระบบ 10 ขั้นตอน</h2><p>อ้างอิงชื่อเมนูและสิทธิ์จากระบบที่กำลังใช้งานจริง</p></div></div>
   <div className="manual-steps">
    {workflow.map(({number,title,description,details,Icon,to,label})=><article className="manual-step" key={number}>
     <div className="manual-step-top"><span className="manual-step-number">{number}</span><span className="manual-step-icon"><Icon size={25}/></span></div>
     <h3>{title}</h3><p className="manual-step-summary">{description}</p>
     <ul>{details.map(detail=><li key={detail}>{detail}</li>)}</ul>
     {to&&<Link className="manual-step-link" to={to}>{label} <ArrowRight size={16}/></Link>}
    </article>)}
   </div>
  </section>
  <section className="manual-section manual-framed-section manual-admin-quick" id="admin-menu">
   <div className="manual-section-heading"><div><span className="manual-kicker">QUICK ACCESS</span><h2>เมนูที่ใช้บ่อย</h2></div></div>
   <div className="manual-quick-links">
    {[{to:"/staff/applications",Icon:ClipboardCheck,label:"ตรวจใบสมัคร"},{to:"/staff/jobs",Icon:BriefcaseBusiness,label:"ตำแหน่งรับสมัคร"},{to:"/staff/rounds",Icon:CalendarDays,label:"รอบรับสมัคร"},{to:"/staff/publish",Icon:Megaphone,label:"ประกาศและผล"},{to:"/staff/users",Icon:Users,label:"บัญชีและสิทธิ์"},{to:"/staff/settings",Icon:Settings,label:"ตั้งค่าเว็บไซต์และเทศกาล"}].map(({to,Icon,label})=><Link to={to} key={to}><Icon size={21}/><span>{label}</span><ArrowRight size={16}/></Link>)}
   </div>
  </section>
  <section className="manual-section manual-framed-section" id="admin-pdf">
   <div className="manual-section-heading"><div><span className="manual-kicker">APPROVAL CHECKLIST</span><h2>เช็กลิสต์ก่อนกดเปิดดาวน์โหลด PDF</h2><p>ใช้ตรวจครบทุกข้อก่อน Admin ลงลายเซ็นและอนุมัติ</p></div></div>
   <div className="manual-after-grid">
    {["ตรวจข้อมูลผู้สมัครเรียบร้อย","ตรวจเอกสารแนบครบถ้วน","ตรวจและยืนยันค่าธรรมเนียม (ถ้ามี)","สถานะผ่านคุณสมบัติ","มีเลขผู้สมัครที่ถูกต้อง","Admin ลงลายเซ็นรับรองแล้ว","Admin กดยืนยันให้ดาวน์โหลด PDF"].map((label,i)=><div className="manual-after-item" key={label}><span className="manual-after-num">{i+1}</span><ShieldCheck size={20}/><strong>{label}</strong></div>)}
   </div>
   <div className="manual-inline-note"><FileSignature size={20}/><span>ต้องลงลายเซ็นก่อนอนุมัติ ดาวน์โหลด PDF จะยังไม่เปิดสำหรับผู้สมัครหากยังขาดขั้นตอนใดขั้นตอนหนึ่ง</span></div>
  </section>
  <section className="manual-section manual-admin-help" id="admin-faq">
   <div className="manual-section-heading"><div><span className="manual-kicker">TROUBLESHOOTING</span><h2>คำถามที่พบบ่อยสำหรับ Admin</h2></div></div>
   <div className="manual-faq-list">{faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
   <p className="manual-admin-warning"><Trash2 size={18}/> ก่อนลบข้อมูลผู้สมัครหรือตำแหน่ง โปรดตรวจสอบผลกระทบ เพราะการลบถาวรอาจไม่สามารถกู้คืนได้</p>
   <Link className="manual-step-link" to="/staff/settings"><FileDown size={17}/> ตั้งค่าเว็บไซต์และเทศกาล <ArrowRight size={16}/></Link>
  </section>
 </div>;
}
