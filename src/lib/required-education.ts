import type { Education } from "../types/models";
import type { DocRequirement } from "../types/models";

export const EDUCATION_LEVELS = ["มัธยมศึกษาตอนปลาย","ปวช.","ปวส.","ปริญญาตรี","ปริญญาโท","ปริญญาเอก"] as const;

// Display names are separate from the stable database values.
export function educationLevelLabel(level: string): string {
  if (level === "ปวช.") return "ประกาศนียบัตรวิชาชีพ";
  if (level === "ปวส.") return "ประกาศนียบัตรวิชาชีพชั้นสูง";
  return level;
}

export function qualificationDocumentLabel(level: string): string {
  if (level === "มัธยมศึกษาตอนปลาย") return "สำเนาหลักฐานการสำเร็จการศึกษา/ใบรับรองคุณวุฒิ — " + level;
  if (level === "ปวช." || level === "ปวส.") return "สำเนาประกาศนียบัตร/ใบรับรองคุณวุฒิ — " + educationLevelLabel(level) + " (" + level + ")";
  return "สำเนาปริญญาบัตร/ใบรับรองคุณวุฒิ — " + level;
}

export const PAYMENT_DOCUMENT_LABEL = "หลักฐานการชำระเงินค่าธรรมเนียมการสมัครสอบ";

export function transcriptDocumentLabel(level: string): string {
  const suffix = level === "ปวช." || level === "ปวส." ? educationLevelLabel(level) + " (" + level + ")" : level;
  return "สำเนาใบรายงานผลการศึกษา (Transcript)" + (suffix ? " — " + suffix : "");
}

export function educationDocumentLabel(label: string): string {
  if (["payment", "สลิปชำระเงิน", "สลิปการชำระเงิน", "หลักฐานชำระเงิน", "หลักฐานการชำระเงิน"].includes(label)) return PAYMENT_DOCUMENT_LABEL;
  if (label === "ใบรายงานผลการศึกษา (Transcript)" || label === "ใบรายงานผลการศึกษา") return transcriptDocumentLabel("");
  // Old signed snapshots keep their original values; only the display is normalized.
  for (const level of EDUCATION_LEVELS) {
    if (label === "หลักฐานคุณวุฒิ — " + level || label === "หลักฐานคุณวุฒิ — " + educationLevelLabel(level)) {
      return qualificationDocumentLabel(level);
    }
    if (label === "ใบรายงานผลการศึกษา — " + level || label === "ใบรายงานผลการศึกษา — " + educationLevelLabel(level)) {
      return transcriptDocumentLabel(level);
    }
  }
  return label.replace(/ — (ปวช\.|ปวส\.)$/, (_, level: string) => " — " + educationLevelLabel(level));
}

export function requiredEducationIssue(rows: Education[], levels: string[]): string | null {
  if (!levels.length) return null;
  if (rows.length !== levels.length || levels.some(level => !rows.some(row =>
    row.education_level === level && row.degree.trim() && row.major.trim() && row.institution.trim()
    && String(row.graduation_year ?? "").trim() && String(row.gpa ?? "").trim()
  ))) return "กรุณากรอกข้อมูลการศึกษาให้ครบทุกคุณวุฒิที่กำหนด: " + levels.map(educationLevelLabel).join(" / ");
  return null;
}

// Keep data for matching levels; unclassified entries can be reviewed in the new slots.
export function alignEducation(rows: Education[], levels: string[]): Education[] {
  if (!levels.length) return rows;
  const remaining = rows.filter(row => !row.education_level || !levels.includes(row.education_level));
  return levels.map(level => ({
    ...(rows.find(row => row.education_level === level) ?? remaining.shift() ??
      { degree: "", major: "", institution: "", graduation_year: "", gpa: "" }),
    education_level: level,
  }));
}

export function educationDocuments(docs: DocRequirement[], levels: string[]): DocRequirement[] {
  if (!levels.length) return docs;
  const other = docs.filter(d => !/^(degree|transcript)_[123]$/.test(d.key)).map(d => /^(degree|transcript)$/.test(d.key) ? { ...d, required: false } : d);
  return [...other, ...levels.flatMap((level, i) => [
    { key: "degree_" + (i + 1), label: qualificationDocumentLabel(level), required: true },
    { key: "transcript_" + (i + 1), label: transcriptDocumentLabel(level), required: true },
  ])];
}
