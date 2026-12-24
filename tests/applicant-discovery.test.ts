import { describe, expect, it } from "vitest";
import { matchesJob, newsCategory, remainingTime, unspecified } from "../src/lib/applicant-discovery";
import { recruitmentPhase } from "../src/lib/recruitment-calendar";
import type { Job } from "../src/types/models";

describe("public job discovery", () => {
  const job = { department_id: "it", required_education_levels: ["ปริญญาตรี", "ปริญญาโท"] };
  it("matches each recorded degree together with the selected department", () => {
    expect(matchesJob(job, "ปริญญาโท", "it")).toBe(true);
    expect(matchesJob(job, "ปริญญาตรี", "eng")).toBe(false);
    expect(matchesJob(job, "ปวส.", "it")).toBe(false);
    expect(matchesJob(job, "", "")).toBe(true);
  });
  it("does not infer requirements for older jobs", () => {
    const legacy = { department_id: "eng" };
    expect(matchesJob(legacy, unspecified, "eng")).toBe(true);
    expect(matchesJob(legacy, "ปวส.", "")).toBe(false);
    expect(matchesJob(legacy, "", "eng")).toBe(true);
  });
  it("displays days, hours and minutes, never a negative duration", () => {
    expect(remainingTime(90060000)).toBe("เหลือ 1 วัน 1 ชม. 1 นาที");
    expect(remainingTime(60000)).toBe("เหลือ 1 นาที");
    expect(remainingTime(59999)).toBe("เหลือไม่ถึง 1 นาที");
    expect(remainingTime(-1)).toBe("");
    expect(remainingTime(NaN)).toBe("");
  });
  it("uses Bangkok closing time including the final eligible instant", () => {
    const timed = {recruitment_rounds: {opens_at: "2026-12-20T00:00:00+07:00", closes_at: "2026-12-24T16:30:00+07:00"}} as Job;
    const end = Date.parse("2026-12-24T09:30:00Z");
    expect(recruitmentPhase(timed, end)).toBe("closing");
    expect(recruitmentPhase(timed, end + 1)).toBe("closed");
  });
  it.each([
    ["ประกาศรับสมัครสอบคัดเลือกบุคคลเพื่อจ้างเป็นลูกจ้างเงินรายได้", "รับสมัครงาน"],
    ["ประกาศรายชื่อผู้มีสิทธิสอบคัดเลือกบุคคล", "ผู้มีสิทธิสอบ"],
    ["รายชื่อผู้มีสิทธิ์ เข้าสอบสัมภาษณ์", "ผู้มีสิทธิสอบ"],
    ["ประกาศรายชื่อผู้ผ่านการคัดเลือกความรู้ความสามารถเฉพาะตำแหน่ง", "ผลการคัดเลือก"],
    ["ประกาศผลสอบคัดเลือกบุคคล", "ผลการคัดเลือก"],
    ["ข่าวดี! ระบบรับสมัครงาน มี LINE Official Account แล้ว", "ข่าวทั่วไป"],
  ])("classifies %s", (title, group) => expect(newsCategory(title)).toBe(group));
});
