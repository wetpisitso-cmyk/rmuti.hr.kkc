import type { Job } from "../types/models";

export const newsTabs = ["ทั้งหมด", "รับสมัครงาน", "ผู้มีสิทธิสอบ", "ผลการคัดเลือก", "ข่าวทั่วไป"] as const;
export type NewsTab = (typeof newsTabs)[number];

// Titles are public. Avoid matching boilerplate in the body of a different notice.
export function newsCategory(title: string): Exclude<NewsTab, "ทั้งหมด"> {
  const text = title.replace(/\s+/g, "");
  if (/ผล(การ)?(สอบ|คัดเลือก|สรรหา|ประเมิน)|ผู้ผ่าน(การ)?(สอบ|คัดเลือก|ประเมิน|สรรหา)|ผู้ได้รับการคัดเลือก|ผู้สอบได้/.test(text))
    return "ผลการคัดเลือก";
  if (/ผู้มีสิทธิ์?(เข้า)?(รับการ)?(สอบ|คัดเลือก|ประเมิน|สัมภาษณ์)|ห้องสอบ|กำหนดการสอบ/.test(text))
    return "ผู้มีสิทธิสอบ";
  if (/ประกาศรับสมัคร|เปิดรับสมัคร|ขยาย(ระยะ)?เวลารับสมัคร|รับสมัคร(สอบ|บุคคล|พนักงาน|ลูกจ้าง|อาจารย์|คัดเลือก)/.test(text))
    return "รับสมัครงาน";
  return "ข่าวทั่วไป";
}

export const unspecified = "ดูตามประกาศ";
type FilterJob = Pick<Job, "required_education_levels" | "department_id">;

export function jobLevels(job: FilterJob) {
  const levels = job.required_education_levels?.map(level => level.trim()).filter(Boolean);
  return levels?.length ? levels : [unspecified];
}

export function matchesJob(job: FilterJob, level: string, department: string) {
  return (!department || job.department_id === department) &&
    (!level || jobLevels(job).includes(level));
}

export function remainingTime(ms: number) {
  if (ms < 0 || !Number.isFinite(ms)) return "";
  if (ms < 60000) return "เหลือไม่ถึง 1 นาที";
  const minutes = Math.floor(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return "เหลือ " + [
    days && days + " วัน",
    (hours || days) && hours + " ชม.",
    minutes % 60 + " นาที",
  ].filter(Boolean).join(" ");
}
