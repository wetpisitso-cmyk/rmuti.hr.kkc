import { ChristmasTrim } from "../components/ChristmasTrim";
import { useState } from "react";
import "../announcements-page.css";
import "../applicant-discovery.css";
import { useRecruitmentClock } from "../hooks/useRecruitmentClock";
import { jobLevels, matchesJob, newsCategory, newsTabs, remainingTime, type NewsTab } from "../lib/applicant-discovery";
import { recruitmentPhase } from "../lib/recruitment-calendar";
import { getHomeStatDestination, type HomeStatAction } from "../lib/home-stat-navigation";
import { Link, useParams } from "react-router-dom";
import { LineOAButton } from "../components/LineOAButton";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  UserRound,
  FileCheck2,
  BriefcaseBusiness,
  Timer,
  CalendarDays,
  Building2,
  ChevronRight,
  FileText,
  GraduationCap,
  Users,
  Mail,
  Phone,
  MapPin,
  Megaphone,
  Download,
  Search,
  X,
} from "lucide-react";
import { rows } from "../services/api";
import { useCatalog } from "../hooks/useCatalog";
import { dateTH, money, numberTH, safeUrl } from "../lib/format";
import { State, Title, Notice } from "../components/UI";
import type { Announcement, Job, PublishedResult } from "../types/models";
import { outcomeLabels } from "../types/models";
import { bannerUrl } from "../lib/announcementBanner";
import RecruitmentCalendar from "../components/RecruitmentCalendar";
import CampusMap from "../components/CampusMap";
import { supabase } from "../lib/supabase";
export function jobState(j: Job, now = Date.now()) {
  if (
    !j.recruitment_rounds ||
    j.archived ||
    j.recruitment_rounds.archived ||
    !j.published ||
    !j.recruitment_rounds.published
  )
    return "closed";
  const phase = recruitmentPhase(j, now);
  return phase === "closing" ? "open" : phase;
}

function Deadline({ job, now }: { job: Job; now: number }) {
  const close = job.recruitment_rounds.closes_at;
  const left = Date.parse(close) - now;
  if (jobState(job, now) !== "open") return null;
  return (
    <div className={"job-deadline" + (left <= 48 * 3600000 ? " is-urgent" : "")}>
      <strong role="timer"><Timer size={18} aria-hidden="true" />{remainingTime(left)}</strong>
      <time dateTime={close}>ปิดรับ {dateTH(close, true)} น. (เวลาไทย)</time>
    </div>
  );
}

function JobCard({ job: j, now }: { job: Job; now: number }) {
  const s = jobState(j, now);
  return (
    <article className="job-card">
      <div className="card-top">
        <span className={`category ${j.category}`}>
          {j.category === "academic" ? (
            <GraduationCap size={15} />
          ) : (
            <BriefcaseBusiness size={15} />
          )}{" "}
          {j.category === "academic" ? "สายวิชาการ" : "สายสนับสนุน"}
        </span>
        <span className={`badge ${s}`}>
          {s === "open"
            ? "เปิดรับสมัคร"
            : s === "upcoming"
              ? "เตรียมเปิดรับ"
              : "ปิดรับสมัคร"}
        </span>
      </div>
      <div className="job-description">
        <small className="job-type">{j.employment_type}</small>
        <h3>{j.title}</h3>
        <p><Building2 size={16} />{j.departments?.name}</p>
        <p><GraduationCap size={16} />คุณวุฒิที่กำหนด {jobLevels(j).join(" และ ")}</p>
        <p>
          <CalendarDays size={16} />
          {dateTH(j.recruitment_rounds.opens_at)} – {dateTH(j.recruitment_rounds.closes_at)}
        </p>
      </div>
      <Deadline job={j} now={now} />
      <div className="job-card-bottom">
        <span>
          <strong>{j.vacancies}</strong> อัตรา
        </span>
        <div className="job-card-actions">
          <Link className="job-card-detail-link" to={`/jobs/${j.id}`}>
            ดูรายละเอียด <ArrowRight size={16} aria-hidden="true" />
          </Link>
          {s === "open" && (
            <Link
              className="job-card-apply-link"
              to={`/apply/${j.id}`}
              aria-label={`สมัครตำแหน่ง ${j.title}`}
            >
              <UserRound size={16} aria-hidden="true" />
              สมัครตำแหน่งนี้ <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
export function Home() {
  const { jobs } = useCatalog();
  const now = useRecruitmentClock(jobs.data);
  const [level, setLevel] = useState("");
  const [department, setDepartment] = useState("");
  const resetFilters = () => { setLevel(""); setDepartment(""); };
  const [state, setState] = useState("open"),
    [vacanciesFirst, setVacanciesFirst] = useState(false);
  const list = (jobs.data || []).filter(
    (j) =>
      j.published &&
      !j.archived &&
      j.recruitment_rounds?.published &&
      !j.recruitment_rounds.archived &&
      (state === "all" || jobState(j, now) === state),
  );
  const levels = [...new Set(list.flatMap(jobLevels))].sort((a,b) => a.localeCompare(b,"th"));
  const departments = [...new Map(list.map(j => [j.department_id, j.departments?.name || "ไม่ระบุหน่วยงาน"]))]
    .sort((a,b) => a[1].localeCompare(b[1],"th"));
  const filtered = list.filter(j => matchesJob(j, level, department));
  const displayedJobs = vacanciesFirst ? filtered.sort((a, b) => b.vacancies - a.vacancies || a.title.localeCompare(b.title, "th")) : filtered;
  const news = useQuery({
    queryKey: ["announcements", "home"],
    queryFn: () => rows<Announcement>("announcements", "*", "created_at", 3),
  });
  const open = (jobs.data || []).filter(
    (j) =>
      j.published && j.recruitment_rounds?.published && jobState(j, now) === "open",
  );
  const navigateStat = (action: HomeStatAction) => {
    const destination = getHomeStatDestination(action, open.length > 0);
    resetFilters();
    setState(destination.filter);
    setVacanciesFirst(destination.vacanciesFirst);
    document.getElementById(destination.section)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="rmuti-apple-home">
      <div className="hero">
        <div className="container hero-inner">
          <div>
            <div className="hero-tag">
              <span /> RMUTI KHON KAEN · RECRUITMENT
            </div>
            <h1>
              โอกาสใหม่
              <br />
              <span>เริ่มต้นที่ <b>มทร.อีสาน ขอนแก่น</b></span>
            </h1>
            <h2 className="hero-subtitle">ระบบรับสมัครบุคลากรออนไลน์</h2>
            <p>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</p>
            <p className="hero-support-copy">ร่วมเป็นส่วนหนึ่งในการขับเคลื่อนการศึกษา นวัตกรรม และพัฒนาสังคม ไปกับ มทร.อีสาน วิทยาเขตขอนแก่น</p>
            <div className="hero-actions">
              <button type="button" onClick={() => navigateStat("positions")} className="btn primary">
                <BriefcaseBusiness size={18} /> ดูตำแหน่งที่เปิดรับ <ArrowRight size={18} />
              </button>
              <Link className="btn hero-outline" to="/login">
                <UserRound size={18}/> เข้าสู่ระบบ
              </Link>
              <LineOAButton variant="hero" />
            </div>
            <div className="hero-caption">
              <ShieldCheck size={15}/> สมัครสมาชิก · กรอกข้อมูล · ติดตามผลได้ในที่เดียว
            </div>
          </div>
          <div className="campus-visual">
            <ChristmasTrim />
            <div className="campus-photo-frame">
              <img
                src={`${import.meta.env.BASE_URL}rmuti-building.webp`}
                alt="อาคารมหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น"
                loading="eager"
                decoding="async"
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
              <div className="campus-photo-quote" aria-hidden="true">สร้างคน<br/>สร้างเทคโนโลยี<br/>สร้างสังคมที่ยั่งยืน</div>
              <div className="campus-photo-caption">
                <span className="campus-photo-dot" />
                <div><strong>RMUTI KHON KAEN</strong><small>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน</small></div>
              </div>
            </div>
            <div className="campus-floating-stats" aria-label="สถิติการเปิดรับสมัคร">
              <div><BriefcaseBusiness size={19}/><span><strong>{numberTH(open.length)}</strong><small>ตำแหน่งเปิดรับ</small></span></div>
              <div><Users size={19}/><span><strong>{numberTH(open.reduce((n, j) => n + j.vacancies, 0))}</strong><small>อัตราที่เปิดรับ</small></span></div>
            </div>
          </div>
        </div>
      </div>
      <div className="container home-stats-strip" aria-label="สรุปข้อมูลการเปิดรับสมัคร">
        <div className="home-stat-intro"><Users size={27} /><span><strong>ภาพรวมการรับสมัคร</strong><small>ข้อมูลรอบปัจจุบัน</small></span></div>
        <button type="button" className="home-stat-pill home-stat-positions" onClick={() => navigateStat("positions")} aria-label={`ดูตำแหน่งที่เปิดรับสมัครทั้งหมด ${numberTH(open.length)} ตำแหน่ง`}>
          <span className="home-stat-icon orange" aria-hidden="true"><BriefcaseBusiness size={28} /></span>
          <span className="home-stat-body">
            <span className="home-stat-kicker">ตำแหน่งที่เปิดรับสมัคร</span>
            <span className="home-stat-value"><strong className="home-stat-number">{numberTH(open.length)}</strong><span className="home-stat-unit">ตำแหน่ง</span></span>
            <small className="home-stat-caption">ดูรายละเอียดตำแหน่งงานทั้งหมด</small>
          </span>
          <span className="home-stat-arrow" aria-hidden="true"><ArrowRight size={19} /></span>
        </button>
        <button type="button" className="home-stat-pill home-stat-vacancies" onClick={() => navigateStat("vacancies")} aria-label={`ดูจำนวนอัตราที่เปิดรับทั้งหมด ${numberTH(open.reduce((sum, j) => sum + j.vacancies, 0))} อัตรา`}>
          <span className="home-stat-icon navy" aria-hidden="true"><Users size={28} /></span>
          <span className="home-stat-body">
            <span className="home-stat-kicker">จำนวนอัตราที่เปิดรับ</span>
            <span className="home-stat-value"><strong className="home-stat-number">{numberTH(open.reduce((sum, j) => sum + j.vacancies, 0))}</strong><span className="home-stat-unit">อัตรา</span></span>
            <small className="home-stat-caption">ตรวจสอบอัตราว่างและคุณสมบัติ</small>
          </span>
          <span className="home-stat-arrow" aria-hidden="true"><ArrowRight size={19} /></span>
        </button>
        <button type="button" className={`home-stat-pill home-stat-status ${open.length ? "is-open" : "is-closed"}`} onClick={() => navigateStat("status")} aria-label={open.length ? "สถานะเปิดรับสมัครอยู่ ดูตำแหน่งที่เปิดรับ" : "ตรวจสอบประกาศรับสมัครล่าสุด"}>
          <span className="home-stat-icon green" aria-hidden="true"><CalendarDays size={28} /></span>
          <span className="home-stat-body">
            <span className="home-stat-kicker">สถานะการรับสมัคร</span>
            <strong className="home-stat-status-text">{open.length ? "เปิดรับสมัครอยู่" : "ยังไม่เปิดรับสมัคร"}</strong>
            <small className="home-stat-status-note"><span className="home-stat-status-dot" aria-hidden="true" />{open.length ? "สมัครได้ตามช่วงเวลาที่ประกาศ" : "ติดตามกำหนดการครั้งถัดไป"}</small>
          </span>
          <span className="home-stat-arrow" aria-hidden="true"><ArrowRight size={19} /></span>
        </button>
      </div>
      <State loading={jobs.isPending} error={jobs.error}>
        <RecruitmentCalendar jobs={jobs.data || []} now={now} collapsible />
      </State>
      <div className="container section home-content-sections" id="positions">
        <section id="home-job-results" className="home-content-frame home-results-frame" aria-label="รายการตำแหน่งรับสมัคร">
          <div className="home-results-heading">
            <div>
              <span className="eyebrow">{state === "closed" ? "PAST POSITIONS" : state === "upcoming" ? "UPCOMING POSITIONS" : "OPEN POSITIONS"}</span>
              <h2>{state === "closed" ? "ตำแหน่งที่ปิดรับสมัครแล้ว" : state === "upcoming" ? "ตำแหน่งที่เตรียมเปิดรับสมัคร" : "ตำแหน่งที่เปิดรับสมัคร"}</h2>
            </div>
            <span className="section-count" aria-live="polite">พบ {displayedJobs.length} ตำแหน่ง</span>
          </div>
          <State loading={jobs.isPending} error={jobs.error}>
            {list.length > 0 && (
              <div className="job-filters" role="group" aria-label="กรองตำแหน่งงาน">
                <label><GraduationCap size={18} />คุณวุฒิ
                  <select value={level} onChange={e => setLevel(e.target.value)}>
                    <option value="">ทุกคุณวุฒิ</option>
                    {levels.map(v => <option key={v}>{v}</option>)}
                    {level && !levels.includes(level) && <option>{level}</option>}
                  </select>
                </label>
                <label><Building2 size={17} />หน่วยงาน
                  <select value={department} onChange={e => setDepartment(e.target.value)}>
                    <option value="">ทุกหน่วยงาน</option>
                    {departments.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    {department && !departments.some(([id]) => id === department) &&
                      <option value={department}>หน่วยงานที่เลือก (ปิดรับแล้ว)</option>}
                  </select>
                </label>
                <button type="button" disabled={!level && !department} onClick={resetFilters}>
                  <X size={15} /> ล้างตัวกรอง
                </button>
              </div>
            )}
            {!list.length ? (
              <p className="muted">ขณะนี้ยังไม่มีตำแหน่งเปิดรับสมัคร สามารถติดตามกำหนดการครั้งถัดไปได้ที่ข่าวและประกาศ</p>
            ) : !displayedJobs.length ? (
              <p className="muted" role="status">ไม่พบตำแหน่งที่ตรงกับเงื่อนไข ลองเปลี่ยนคุณวุฒิหรือหน่วยงาน หรือล้างตัวกรอง</p>
            ) : (
              <div className="job-grid">
                {displayedJobs.map(j => <JobCard key={j.id} job={j} now={now} />)}
              </div>
            )}
          </State>
        </section>
        <section id="home-news-section" className="home-content-frame home-news-frame" aria-label="ประกาศและข่าวสาร">
        <Title
          eyebrow="LATEST NEWS"
          title="ประกาศและข่าวสาร"
          action={
            <Link className="text-link" to="/announcements">
              ดูทั้งหมด <ChevronRight size={18} />
            </Link>
          }
        />
        <State
          loading={news.isPending}
          error={news.error}
          empty={!news.data?.length}
        >
          <div className="news-grid">
            {news.data
              ?.filter((n) => n.published)
              .map((n) => (
                <article className="news-card" key={n.id}>
                  {bannerUrl(n.banner_path) ? <img className="announcement-card-banner" src={bannerUrl(n.banner_path)} alt={`แบนเนอร์ ${n.title}`} loading="lazy" /> : <FileText />}
                  <small>{dateTH(n.created_at)}</small>
                  <h3><Link to={`/announcements/${n.id}`}>{n.title}</Link></h3>
                  <p>{n.content.slice(0, 150)}</p>
                  <Link className="text-link" to={`/announcements/${n.id}`}>อ่านรายละเอียด <ArrowRight size={16}/></Link>
                  {safeUrl(n.attachment_url) && (
                    <a
                      className="text-link"
                      href={safeUrl(n.attachment_url)!}
                      target="_blank"
                      rel="noreferrer"
                    >
                      อ่านเอกสาร <ArrowRight size={16} />
                    </a>
                  )}
                </article>
              ))}
          </div>
        </State>
        </section>
      </div>
      <section className="container home-steps-section home-content-frame home-howto-frame">
        <div className="home-steps-heading">
          <div><span className="eyebrow">HOW TO APPLY</span><h2>ขั้นตอนการสมัคร</h2><p>สมัครออนไลน์และติดตามสถานะได้ง่ายในบัญชีของคุณ</p></div>
          <Link className="text-link" to="/guide">ดูรายละเอียดขั้นตอน <ArrowRight size={16}/></Link>
        </div>
        <div className="home-steps-grid">
          {[
            { icon: UserRound, title:"สมัครสมาชิก", info:"สร้างบัญชีด้วยอีเมลและรหัสผ่าน" },
            { icon: FileText, title:"กรอกใบสมัคร", info:"บันทึกข้อมูลและแนบเอกสารตามประกาศ" },
            { icon: FileCheck2, title:"ติดตามสถานะ", info:"Admin ตรวจใบสมัครและกำหนดเลขผู้สมัคร" },
            { icon: CheckCircle2, title:"เข้าสอบ / สัมภาษณ์", info:"ติดตามประกาศวันเวลาและผลการคัดเลือก" },
          ].map((step, index) => {
            const StepIcon=step.icon;
            return <div className="home-step" key={step.title}>
              <span className="home-step-number">{index+1}</span>
              <StepIcon size={23}/>
              <div><h3>{step.title}</h3><p>{step.info}</p></div>
            </div>;
          })}
        </div>
      </section>
      <CampusMap />
    </div>
  );
}
export function JobDetail() {
  const { id } = useParams();
  const { jobs } = useCatalog();
  const now = useRecruitmentClock(jobs.data);
  const j = jobs.data?.find((j) => j.id === id);
  return (
    <div className="container section">
      <Link className="breadcrumb" to="/">
        ตำแหน่งเปิดรับ <ChevronRight size={16} /> รายละเอียดตำแหน่ง
      </Link>
      <State
        loading={jobs.isPending}
        error={
          jobs.error || (!jobs.isPending && !j ? new Error("NOT_FOUND") : null)
        }
      >
        {j && (
          <>
            <Title
              eyebrow={j.category === "academic" ? "สายวิชาการ" : "สายสนับสนุน"}
              title={j.title}
              description={j.departments?.name}
            />
            <div className="detail-grid">
              <div>
                {j.recruitment_rounds?.description?.trim() && (
                  <section className="panel">
                    <h2>รายละเอียดรอบรับสมัคร</h2>
                    <p className="pre-wrap">{j.recruitment_rounds.description}</p>
                  </section>
                )}
                <section className="panel">
                  <h2>คุณสมบัติและเงื่อนไข</h2>
                  <p className="pre-wrap">{j.qualifications}</p>
                </section>
                <section className="panel">
                  <h2>เอกสารประกอบการสมัคร</h2>
                  <ul className="document-list">
                    {j.required_documents.map((d) => (
                      <li key={d.key}>
                        <FileText size={18} />
                        {d.label}
                        <span>{d.required ? "จำเป็น" : "ถ้ามี"}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="muted">
                    PDF / JPG / PNG ไม่เกิน {j.max_file_mb} MB ต่อไฟล์
                  </p>
                </section>
                {j.fee_amount > 0 && (
                  <section className="panel">
                    <h2>ค่าธรรมเนียม {money(j.fee_amount)}</h2>
                    <p className="pre-wrap">{j.payment_instructions}</p>
                  </section>
                )}
              </div>
              <aside>
                <div className="panel sticky-summary">
                  <span className={`badge ${jobState(j, now)}`}>
                    {jobState(j, now) === "open"
                      ? "เปิดรับสมัคร"
                      : jobState(j, now) === "upcoming"
                        ? "เตรียมเปิดรับ"
                        : "ปิดรับสมัคร"}
                  </span>
                  <h2>รายละเอียดการรับสมัคร</h2>
                  <Deadline job={j} now={now} />
                  <dl className="summary-list">
                    <dt>จำนวน</dt>
                    <dd>{j.vacancies} อัตรา</dd>
                    <dt>ประเภทการจ้าง</dt>
                    <dd>{j.employment_type}</dd>
                    <dt>เปิดรับสมัคร</dt>
                    <dd>{dateTH(j.recruitment_rounds.opens_at, true)}</dd>
                    <dt>ปิดรับสมัคร</dt>
                    <dd>{dateTH(j.recruitment_rounds.closes_at, true)}</dd>
                    <dt>ค่าธรรมเนียม</dt>
                    <dd>
                      {j.fee_amount > 0 ? money(j.fee_amount) : "ไม่เรียกเก็บ"}
                    </dd>
                  </dl>
                  {jobState(j, now) === "open" && (
                    <Link className="btn primary w-full" to={`/apply/${j.id}`}>
                      สมัครตำแหน่งนี้ <ArrowRight size={18} />
                    </Link>
                  )}
                  {safeUrl(j.announcement_url) && (
                    <a
                      className="btn outline w-full mt-3"
                      href={safeUrl(j.announcement_url)!}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText size={18} /> ดาวน์โหลดประกาศ
                    </a>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </State>
    </div>
  );
}
export function Announcements() {
  const [tab, setTab] = useState<NewsTab>("ทั้งหมด");
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const q = useQuery({
    queryKey: ["announcements"],
    queryFn: () => rows<Announcement>("announcements"),
  });
  const published = (q.data || []).filter((a) => a.published);
  const term = keyword.trim().toLocaleLowerCase("th");
  const matches = published
    .filter((a) => !term || (a.title + " " + (a.content || "")).toLocaleLowerCase("th").includes(term));
  const categories = matches.map(a => newsCategory(a.title));
  const visible = matches
    .filter((_, index) => tab === "ทั้งหมด" || categories[index] === tab)
    .sort((a, b) => sort === "newest"
      ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      : new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  return (
    <div className="ann-page">
      <header className="ann-hero">
        <div className="ann-container">
          <nav className="ann-crumb" aria-label="เส้นทางนำทาง">
            <Link to="/">หน้าแรก</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">ข่าวและประกาศ</span>
          </nav>
          <div className="ann-hero-grid">
            <div>
              <span className="ann-kicker"><Megaphone size={16} aria-hidden="true" /> RMUTI KHON KAEN · ANNOUNCEMENTS</span>
              <h1>ข่าวและประกาศ</h1>
              <p>ติดตามข่าวสารการรับสมัครบุคลากร กำหนดการสอบ และประกาศผลการคัดเลือกจากมหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</p>
            </div>
            <div className="ann-hero-stat" aria-label="จำนวนประกาศที่เผยแพร่">
              <small>ประกาศที่เผยแพร่</small>
              <strong>{q.isPending ? "–" : numberTH(published.length)} <em>รายการ</em></strong>
            </div>
          </div>
        </div>
      </header>

      <main className="ann-container ann-main">
        <div className="ann-toolbar">
          <div className="ann-toolbar-title">
            <h2>ประกาศทั้งหมด</h2>
            <p>เลือกอ่านรายละเอียดหรือดาวน์โหลดเอกสารประกาศได้ทันที</p>
          </div>
          <div className="ann-controls">
            <label className="ann-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="ค้นหาหัวข้อประกาศ..."
                aria-label="ค้นหาหัวข้อหรือเนื้อหาประกาศ"
              />
              {keyword && <button className="ann-clear" type="button" aria-label="ล้างคำค้นหา" onClick={() => setKeyword("")}><X size={15} /></button>}
            </label>
            <select
              className="ann-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
              aria-label="เรียงลำดับประกาศ"
            >
              <option value="newest">ใหม่ล่าสุด</option>
              <option value="oldest">เก่าสุด</option>
            </select>
          </div>
        </div>
        <State loading={q.isPending} error={q.error} empty={!published.length}>
          <div className="news-filters" role="group" aria-label="ประเภทประกาศ">
            {newsTabs.map(name => (
              <button key={name} type="button" aria-pressed={name === tab} onClick={() => setTab(name)}>
                {name}
                <span>{name === "ทั้งหมด" ? matches.length : categories.filter(v => v === name).length}</span>
              </button>
            ))}
          </div>
          <div className="ann-results-note" role="status">
            แสดง {numberTH(visible.length)} จาก {numberTH(published.length)} ประกาศ
          </div>
          {visible.length ? (
            <div className="ann-grid">
              {visible.map((a, index) => {
                const image = bannerUrl(a.banner_path);
                const attachment = safeUrl(a.attachment_url);
                return (
                  <article className={"ann-card" + (index === 0 ? " ann-card-featured" : "")} key={a.id}>
                    <Link className="ann-card-cover" to={"/announcements/" + a.id} aria-label={"อ่านประกาศ " + a.title}>
                      {image ? (
                        <img src={image} alt={"แบนเนอร์ประกาศ " + a.title} loading={index === 0 ? "eager" : "lazy"} />
                      ) : (
                        <div className="ann-art-fallback"><Megaphone size={44} aria-hidden="true" /><span>RMUTI KHON KAEN</span></div>
                      )}
                    </Link>
                    <div className="ann-card-body">
                      <div className="ann-meta">
                        <span className="ann-category">{newsCategory(a.title)}</span>
                        <span className="ann-date"><CalendarDays size={14} aria-hidden="true" /> {dateTH(a.created_at)}</span>
                      </div>
                      <h2><Link to={"/announcements/" + a.id}>{a.title}</Link></h2>
                      <p className="ann-excerpt">{a.content}</p>
                      <div className="ann-card-actions">
                        <Link className="ann-view" to={"/announcements/" + a.id}>
                          อ่านรายละเอียด <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        {attachment && (
                          <a className="ann-download" href={attachment} target="_blank" rel="noreferrer">
                            <Download size={16} aria-hidden="true" /> ดาวน์โหลดเอกสาร
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="ann-empty" role="status">
              <Search size={35} aria-hidden="true" />
              <h3>ไม่พบประกาศที่ตรงกับเงื่อนไข</h3>
              <p>ลองเปลี่ยนประเภทประกาศหรือคำค้นหา</p>
              <button className="ann-view" type="button" onClick={() => { setKeyword(""); setTab("ทั้งหมด"); }}>แสดงประกาศทั้งหมด</button>
            </div>
          )}
        </State>
      </main>
    </div>
  );
}

export function AnnouncementDetail() {
  const { id } = useParams();
  const q = useQuery({
    queryKey: ["announcement-detail", id], enabled: !!id,
    queryFn: async () => {
      const {data,error} = await supabase.from("announcements")
        .select("*").eq("id",id!).eq("published",true).maybeSingle();
      if(error) throw error;
      return data as Announcement|null;
    },
  });
  const a = q.data;
  return (
    <div className="ann-page ann-detail">
      <header className="ann-hero">
        <div className="ann-container">
          <nav className="ann-crumb" aria-label="เส้นทางนำทาง">
            <Link to="/">หน้าแรก</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link to="/announcements">ข่าวและประกาศ</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">รายละเอียดประกาศ</span>
          </nav>
          <span className="ann-kicker"><Megaphone size={16} aria-hidden="true" /> RMUTI KHON KAEN · ANNOUNCEMENT</span>
          <h1>{a?.title || "รายละเอียดประกาศ"}</h1>
          {a && <p><CalendarDays size={17} aria-hidden="true" /> เผยแพร่เมื่อ {dateTH(a.created_at)}</p>}
        </div>
      </header>
      <main className="ann-container ann-detail-main">
        <State loading={q.isPending} error={q.error}>
          {!a ? (
            <div className="ann-detail-sheet"><Notice>ไม่พบประกาศหรือยังไม่เผยแพร่</Notice></div>
          ) : (
            <article className="ann-detail-sheet">
              {bannerUrl(a.banner_path) && (
                <img className="ann-detail-image" src={bannerUrl(a.banner_path)} alt={"แบนเนอร์ประกาศ " + a.title} />
              )}
              <h2 className="ann-detail-heading"><FileText size={19} aria-hidden="true" /> รายละเอียดประกาศ</h2>
              <p className="ann-detail-copy">{a.content}</p>
              <div className="ann-detail-actions">
                {safeUrl(a.attachment_url) && (
                  <a className="ann-view" href={safeUrl(a.attachment_url)!} target="_blank" rel="noreferrer">
                    <Download size={17} aria-hidden="true" /> ดาวน์โหลดเอกสารประกาศ
                  </a>
                )}
                <Link className="ann-detail-back" to="/announcements">กลับไปหน้าประกาศ <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
            </article>
          )}
        </State>
      </main>
    </div>
  );
}
export function Results() {
  const q = useQuery({
    queryKey: ["published-results"],
    queryFn: () =>
      rows<PublishedResult>("published_results", "*", "published_at"),
  });
  return (
    <div className="container section">
      <Title
        eyebrow="PUBLISHED RESULTS"
        title="ประกาศผลการคัดเลือก"
        description="รายชื่อที่ผ่านการอนุมัติให้เผยแพร่โดยเจ้าหน้าที่"
      />
      <State loading={q.isPending} error={q.error} empty={!q.data?.length}>
        {q.data?.map((r) => (
          <section className="panel" key={r.id}>
            <h2>{r.title}</h2>
            <p className="muted">เผยแพร่ {dateTH(r.published_at, true)}</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>เลขผู้สมัคร</th>
                    <th>ชื่อ–นามสกุล</th>
                    <th>ผล</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row) => (
                    <tr key={row.number}>
                      <td>{row.number}</td>
                      <td>{row.name}</td>
                      <td>{outcomeLabels[row.outcome] || row.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </State>
    </div>
  );
}
export function Guide() {
  const q = useQuery({
    queryKey: ["settings"],
    queryFn: () => rows("app_settings", "*", "key"),
  });
  const c = q.data?.find((x) => x.key === "contact")?.value;
  return (
    <div className="container section">
      <Title eyebrow="APPLICANT GUIDE" title="เริ่มสมัครได้ใน 5 ขั้นตอน" />
      <div className="steps-guide">
        {[
          ["01", "สร้างบัญชี", "ใช้อีเมลและรหัสผ่านอย่างน้อย 8 ตัวอักษร"],
          ["02", "กรอกข้อมูล", "ข้อมูลส่วนตัว การศึกษา และประสบการณ์"],
          ["03", "แนบเอกสาร", "อัปโหลดเอกสารบังคับให้ครบตามประกาศ"],
          ["04", "ยืนยันใบสมัคร", "ตรวจทานและส่งใบสมัคร รอ Admin ตรวจและออกเลขผู้สมัคร"],
          ["05", "ติดตามผล", "ดูสถานะ แก้ไขเอกสาร และดาวน์โหลดบัตรสอบ"],
        ].map(([n, t, d]) => (
          <div className="panel" key={n}>
            <strong className="step-number">{n}</strong>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
      <div className="detail-grid">
        <section className="panel">
          <h2>คำถามที่พบบ่อย</h2>
          {[
            [
              "ลืมรหัสผ่านทำอย่างไร?",
              "เลือก “ลืมรหัสผ่าน” กรอกอีเมล แล้วเปิดลิงก์ตั้งรหัสผ่านใหม่ในอีเมล",
            ],
            [
              "แก้ใบสมัครหลังส่งได้ไหม?",
              "แก้ได้เมื่อเจ้าหน้าที่แจ้งให้แก้ไข และอยู่ภายในกำหนดเวลาที่แจ้ง",
            ],
            [
              "ไม่พบอีเมลรับใบสมัครต้องส่งใหม่ไหม?",
              "ไม่ต้องส่งใหม่ หากมีเลขผู้สมัครแล้ว ให้ติดตามสถานะจากใบสมัครของฉัน",
            ],
            [
              "ใช้มือถือสมัครได้ไหม?",
              "ใช้ได้ทั้งมือถือ แท็บเล็ต และคอมพิวเตอร์ โดยเตรียมไฟล์เอกสารให้พร้อม",
            ],
            [
              "สลิปอัปโหลดแล้วถือว่าชำระสำเร็จไหม?",
              "สถานะจะเป็นรอตรวจจนกว่าเจ้าหน้าที่ตรวจและยืนยัน",
            ],
          ].map(([a, b]) => (
            <details key={a}>
              <summary>{a}</summary>
              <p>{b}</p>
            </details>
          ))}
        </section>
        <section className="panel">
          <h2>ติดต่อหน่วยงาน</h2>
          <State loading={q.isPending} error={q.error}>
            <p>
              <Users size={18} /> {c?.department}
            </p>
            <p>
              <MapPin size={18} /> {c?.address}
            </p>
            <p>
              <CalendarDays size={18} /> {c?.hours}
            </p>
            {c?.phone && (
              <p>
                <Phone size={18} /> {c.phone}
              </p>
            )}
            {c?.email && (
              <p>
                <Mail size={18} /> {c.email}
              </p>
            )}
            {!c?.phone && !c?.email && (
              <Notice>ช่องทางโทรศัพท์และอีเมลจะประกาศโดยผู้ดูแลระบบ</Notice>
            )}
          </State>
        </section>
      </div>
    </div>
  );
}
