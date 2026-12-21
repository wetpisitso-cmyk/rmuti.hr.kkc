import { ChristmasTheme } from "./ChristmasTheme";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { resetPageHorizontalScroll } from "../lib/layout-scroll";
import { isStaffNoticeResolved } from "../lib/staff-notice-status";
import { LineOAButton } from "./LineOAButton";
import {
  GraduationCap,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Files,
  Archive,
  FileSpreadsheet,
  ReceiptText,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Users,
  UserRound,
  Settings,
  Palette,
  ClipboardCheck,
  Megaphone,
  ShieldCheck,
  ArrowUpRight,
  BookOpenCheck,
  Bell,
  Globe,
  Facebook,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { supabase, supabaseUrl } from "../lib/supabase";
import { useQuery } from "@tanstack/react-query";
import { rows } from "../services/api";
export function Brand({ inHeader = false }: { inHeader?: boolean } = {}) {
  const [logo, setLogo] = useState(true);
  return (
    <Link to="/" className={inHeader ? "brand header-brand" : "brand"}>
      {inHeader ? (
        logo ? (
          <img
            className="header-crest"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="ตรามหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน"
            width={54}
            height={68}
            onError={() => setLogo(false)}
          />
        ) : (
          <GraduationCap className="header-crest-fallback" size={40} aria-hidden="true" />
        )
      ) : (
        <span className="brand-mark">
          {logo ? (
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="ตรามหาวิทยาลัย"
              onError={() => setLogo(false)}
            />
          ) : (
            <GraduationCap size={28} />
          )}
        </span>
      )}
      <span>
        <strong>
          RMUTI <span>KHON KAEN</span>
        </strong>
        <small>ระบบรับสมัครบุคลากรออนไลน์</small>
      </span>
    </Link>
  );
}

// A compact, approximate unique-browser counter. It stores no names, IPs or
// visitor IDs: each browser contributes at most once if local storage persists.
const visitStorageKey = "rmuti-kkc-visit-counted-v1";
let visitRequest: Promise<number> | null = null;
function getVisitTotal(): Promise<number> {
  if (visitRequest) return visitRequest;
  visitRequest = (async () => {
    let previouslyCounted = false;
    try {
      previouslyCounted = window.localStorage.getItem(visitStorageKey) === "1";
    } catch {
      // Private mode may disable local storage. Never increment in that case.
      previouslyCounted = true;
    }
    const response = await fetch(`${supabaseUrl}/functions/v1/website-visits`, {
      method: previouslyCounted ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Visitor count unavailable");
    const data: unknown = await response.json();
    const total = (data as { total?: unknown }).total;
    if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
      throw new Error("Visitor count malformed");
    }
    if (!previouslyCounted) {
      try { window.localStorage.setItem(visitStorageKey, "1"); } catch { /* optional */ }
    }
    return total;
  })();
  visitRequest.catch(() => { visitRequest = null; });
  return visitRequest;
}
function VisitorCount() {
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    void getVisitTotal().then((count) => {
      if (active) setTotal(count);
    }).catch(() => { /* Keep the page functional when the counter is unavailable. */ });
    return () => { active = false; };
  }, []);
  if (total === null) return null;
  return (
    <span className="site-visitor-count" title="จำนวนเบราว์เซอร์โดยประมาณ เริ่มนับหลังเปิดใช้ฟีเจอร์นี้">
      <Users size={14} aria-hidden="true" />
      ผู้เข้าชมโดยประมาณ {new Intl.NumberFormat("th-TH").format(total)} ครั้ง
    </span>
  );
}

export function Layout() {
  const a = useAuth(),
    nav = useNavigate();
  const [open, setOpen] = useState(false);
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => rows("app_settings", "*", "key"),
  });
  const unreadNotifications = useQuery({
    queryKey: ["header-notification-count", a.session?.user.id, a.role],
    enabled: Boolean(a.session && ["applicant", "admin", "hr"].includes(a.role || "")),
    refetchInterval: 30_000,
    queryFn: async () => {
      const userId = a.session!.user.id;
      // Applicant notices have no staff review state, so a simple unread count is sufficient.
      if (a.role === "applicant") {
        const { count, error } = await supabase.from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .is("read_at", null)
          .like("event_key", "%");
        if (error) throw error;
        return count || 0;
      }

      // The staff inbox already hides notices for reviewed applications.
      // Match that rule in the header instead of counting all read_at IS NULL.
      // Paginate to avoid silently truncating the count at the API row limit.
      const unreadNotices: { application_id: string | null; read_at: string | null }[] = [];
      const pageSize = 500;
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase.from("notifications")
          .select("application_id,read_at")
          .eq("user_id", userId)
          .like("event_key", "staff-application:%")
          .is("read_at", null)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        unreadNotices.push(...(data || []));
        if (!data || data.length < pageSize) break;
      }
      if (!unreadNotices.length) return 0;

      const applicationIds = [...new Set(unreadNotices
        .map(n => n.application_id)
        .filter((id): id is string => Boolean(id)))];
      const reviewedIds = new Set<string>();
      for (let i = 0; i < applicationIds.length; i += 150) {
        const batch = applicationIds.slice(i, i + 150);
        const [applications, steps] = await Promise.all([
          supabase.from("applications").select("id,status").in("id", batch),
          supabase.from("application_review_steps").select("application_id").in("application_id", batch),
        ]);
        if (applications.error) throw applications.error;
        if (steps.error) throw steps.error;
        for (const application of applications.data || []) {
          if (["eligible", "ineligible", "withdrawn"].includes(application.status)) {
            reviewedIds.add(application.id);
          }
        }
        for (const step of steps.data || []) reviewedIds.add(step.application_id);
      }

      return unreadNotices.filter(n => !isStaffNoticeResolved(n, reviewedIds)).length;
    },
  });
  const contact = settings?.find((s) => s.key === "contact")?.value;
  const logout = async () => {
    await supabase.auth.signOut();
    nav("/");
    setOpen(false);
  };
  return (
    <>
      <ChristmasTheme />
      <header className="header">
        <div className="university-topbar">
          <div className="container university-topbar-inner">
            <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน · วิทยาเขตขอนแก่น</span>
            <span><strong>RMUTI KKC</strong> / HUMAN RESOURCES RECRUITMENT</span>
          </div>
        </div>
        <div className="container header-inner" data-signed-in={!!a.session}>
          <Brand inHeader />
          <button
            className="icon-btn mobile-only"
            aria-label="เปิดเมนู"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav
            className={open ? "main-nav open" : "main-nav"}
            onClick={() => setOpen(false)}
          >
            <NavLink to="/" end>
              ตำแหน่งเปิดรับ
            </NavLink>
            <NavLink to="/announcements">ประกาศ</NavLink>
            {a.session && <NavLink to="/dashboard">ใบสมัครของฉัน</NavLink>}
            <NavLink to="/guide">คู่มือผู้สมัคร / ติดต่อ</NavLink>
            {a.session ? (
              <>
                {a.role === "admin" && (
                  <Link className="btn small outline" to="/staff">
                    หน้าสำหรับเจ้าหน้าที่
                  </Link>
                )}
                {["applicant", "admin", "hr"].includes(a.role || "") && (
                  <Link className="header-notification-link" to={a.role === "applicant" ? "/dashboard#my-notifications" : "/staff#staff-notifications"}
                    aria-label={`การแจ้งเตือน ${unreadNotifications.data || 0} ข้อความยังไม่อ่าน`}>
                    <Bell size={19} aria-hidden="true" />
                    <span>แจ้งเตือน</span>
                    {(unreadNotifications.data || 0) > 0 && (
                      <span className="header-notification-count">{unreadNotifications.data}</span>
                    )}
                  </Link>
                )}
                <NavLink className="header-profile-link" to="/profile">
                  <UserRound size={19} aria-hidden="true" />
                  โปรไฟล์
                </NavLink>
                <button
                  className="icon-btn"
                  title="ออกจากระบบ"
                  aria-label="ออกจากระบบ"
                  onClick={logout}
                >
                  <LogOut size={20} />
                </button>
              </>
            ) : (
              <Link className="btn small primary" to="/login">
                เข้าสู่ระบบ <ArrowUpRight size={16} />
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner footer-refined">
          <div className="footer-identity">
            <Brand />
            <div className="footer-unit">
              <strong>{contact?.department || "แผนกงานบริหารงานบุคคล"}</strong>
              <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</span>
            </div>
          </div>
          <nav className="footer-navigation" aria-label="ช่องทางติดต่อและเว็บไซต์ที่เกี่ยวข้อง">
            <LineOAButton variant="footer" />
            <a className="footer-official-link" href="https://www.kkc.rmuti.ac.th/"
              target="_blank" rel="noopener noreferrer"
              aria-label="เว็บไซต์ มทร.อีสาน วิทยาเขตขอนแก่น (เปิดแท็บใหม่)">
              <Globe size={18} aria-hidden="true" />
              <span>มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a className="footer-official-link" href="https://www.facebook.com/hr.rmutikkc"
              target="_blank" rel="noopener noreferrer"
              aria-label="Facebook แผนกงานบริหารงานบุคคล (เปิดแท็บใหม่)">
              <Facebook size={18} aria-hidden="true" />
              <span>แผนกงานบริหารงานบุคคล</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a className="footer-official-link" href="https://rmd.kkc.rmuti.ac.th/%E0%B8%97%E0%B8%B3%E0%B9%80%E0%B8%99%E0%B8%B5%E0%B8%A2%E0%B8%9A%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B8%B9%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%AB%E0%B8%B2%E0%B8%A3/%E0%B9%81%E0%B8%9C%E0%B8%99%E0%B8%81%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%87%E0%B8%B2%E0%B8%99%E0%B8%9A%E0%B8%B8%E0%B8%84%E0%B8%84%E0%B8%A5-2/"
              target="_blank" rel="noopener noreferrer"
              aria-label="เว็บไซต์แผนกงานบริหารงานบุคคล (เปิดแท็บใหม่)">
              <Globe size={18} aria-hidden="true" />
              <span>เว็บไซต์งานบุคคล</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </nav>
          <div className="footer-trust-info">
            <span className="footer-privacy-note">
              <ShieldCheck size={16} aria-hidden="true" />
              เอกสารส่วนบุคคลเข้าถึงตามสิทธิ์
            </span>
            <VisitorCount />
          </div>
        </div>
      </footer>
    </>
  );
}
const links = [
  ["", "ภาพรวม", LayoutDashboard, ""],
  ["applications", "ตรวจใบสมัคร", Files, "review"],
  ["application-records", "คลังใบสมัครที่ตรวจแล้ว", Archive, "review"],
  ["roster", "รายชื่อผู้สมัคร / PDF / Excel", FileSpreadsheet, "reports"],
  ["payment-slips", "ดาวน์โหลดสลิปค่าสมัคร", ReceiptText, "reports"],
  ["jobs", "ตำแหน่งรับสมัคร", BriefcaseBusiness, "manage_jobs"],
  ["rounds", "รอบรับสมัคร", CalendarDays, "manage_jobs"],
  ["departments", "หน่วยงาน", Building2, "manage_jobs"],
  ["exams", "การสอบและคะแนน", ClipboardCheck, "exams"],
  ["exam-cards", "จัดการบัตรประจำตัวผู้สมัครสอบ", FileSpreadsheet, "exams"],
  ["publish", "ประกาศและเผยแพร่", Megaphone, "publish"],
  ["users", "บัญชีและสิทธิ์", Users, "admin"],
  ["festivals", "ธีมเทศกาล", Palette, "admin"],
  ["settings", "ตั้งค่า / ประวัติ", Settings, "admin"],
  ["guide", "คู่มือการใช้งาน Admin", BookOpenCheck, "admin"],
] as const;
export function StaffLayout() {
  const a = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  // On browser restore or staff-route navigation, a previously scrolled-wide
  // element can leave the whole dashboard displaced to the left.
  // Keep vertical scroll exactly where it was; only restore horizontal origin.
  useEffect(() => {
    const reset = () => resetPageHorizontalScroll(window);
    reset();
    const frame = window.requestAnimationFrame(reset);
    window.addEventListener("pageshow", reset);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", reset);
    };
  }, [pathname]);
  return (
    <div className="staff-shell">
      <aside className={open ? "sidebar open" : "sidebar"}>
        <div className="sidebar-heading">
          <div className="sidebar-campus-badge">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="ตรามหาวิทยาลัย"
              onError={(e) => { e.currentTarget.style.display = "none"; }} />
            <div><strong>RMUTI KKC</strong><small>HUMAN RESOURCES</small></div>
          </div>
          <span className="eyebrow">HR WORKSPACE</span>
          <h2>จัดการการรับสมัคร</h2>
          <small>
            {a.profile?.first_name} {a.profile?.last_name} ·{" "}
            {a.role === "admin" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"}
          </small>
        </div>
        {links
          .filter((l) => l[0] === "festivals" ? a.role === "admin" : !l[3] || a.can(l[3]))
          .map(([p, label, Icon]) => (
            <NavLink
              key={p}
              end={p === ""}
              to={`/staff${p ? "/" + p : ""}`}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        <div className="sidebar-note">
          ทุกการเปลี่ยนสถานะมีประวัติ
          <br />
          ตรวจข้อมูลก่อนเผยแพร่ผล
        </div>
      </aside>
      <section className="staff-main">
        <button
          className="btn outline mobile-only mb-4"
          onClick={() => setOpen(!open)}
        >
          <Menu size={18} /> เมนูเจ้าหน้าที่
        </button>
        <Outlet />
      </section>
    </div>
  );
}
