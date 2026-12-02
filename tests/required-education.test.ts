import { describe, expect, it } from "vitest";
import { alignEducation, requiredEducationIssue, educationDocuments, educationLevelLabel, educationDocumentLabel, qualificationDocumentLabel, transcriptDocumentLabel, PAYMENT_DOCUMENT_LABEL, EDUCATION_LEVELS } from "../src/lib/required-education";
const row = { degree: "วุฒิตัวอย่าง", major: "สาขา", institution: "มหาวิทยาลัย", graduation_year: "2569", gpa: "0" };
const levels = ["ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก"];
describe("required education", () => {
  it("shows full vocational names without changing stored values", () => {
    expect(educationLevelLabel("ปวช.")).toBe("ประกาศนียบัตรวิชาชีพ");
    expect(educationLevelLabel("ปวส.")).toBe("ประกาศนียบัตรวิชาชีพชั้นสูง");
    expect(educationLevelLabel("ปริญญาตรี")).toBe("ปริญญาตรี");
    expect(educationDocumentLabel("หลักฐานคุณวุฒิ — ปวส.")).toBe("สำเนาประกาศนียบัตร/ใบรับรองคุณวุฒิ — ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)");
    expect(alignEducation([row], ["ปวส."])[0].education_level).toBe("ปวส.");
  });
  it("normalizes every supported qualification and preserves other labels", () => {
    const expected = [
      "สำเนาหลักฐานการสำเร็จการศึกษา/ใบรับรองคุณวุฒิ — มัธยมศึกษาตอนปลาย",
      "สำเนาประกาศนียบัตร/ใบรับรองคุณวุฒิ — ประกาศนียบัตรวิชาชีพ (ปวช.)",
      "สำเนาประกาศนียบัตร/ใบรับรองคุณวุฒิ — ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)",
      "สำเนาปริญญาบัตร/ใบรับรองคุณวุฒิ — ปริญญาตรี",
      "สำเนาปริญญาบัตร/ใบรับรองคุณวุฒิ — ปริญญาโท",
      "สำเนาปริญญาบัตร/ใบรับรองคุณวุฒิ — ปริญญาเอก",
    ];
    expect(EDUCATION_LEVELS.map(qualificationDocumentLabel)).toEqual(expected);
    expect(EDUCATION_LEVELS.map(level => educationDocumentLabel("หลักฐานคุณวุฒิ — " + level))).toEqual(expected);
    expect(expected.map(educationDocumentLabel)).toEqual(expected);
    expect(educationDocumentLabel("สำเนาทะเบียนบ้าน")).toBe("สำเนาทะเบียนบ้าน");
    for (const level of EDUCATION_LEVELS) {
      const docs = educationDocuments([], [level]);
      expect(docs[0].label).toBe(qualificationDocumentLabel(level));
      expect(docs[0].key).toBe("degree_1");
      expect(docs[1].key).toBe("transcript_1");
    }
  });
  it("standardizes transcripts and payment display without changing document keys", () => {
    const expected = [
      "สำเนาใบรายงานผลการศึกษา (Transcript) — มัธยมศึกษาตอนปลาย",
      "สำเนาใบรายงานผลการศึกษา (Transcript) — ประกาศนียบัตรวิชาชีพ (ปวช.)",
      "สำเนาใบรายงานผลการศึกษา (Transcript) — ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)",
      "สำเนาใบรายงานผลการศึกษา (Transcript) — ปริญญาตรี",
      "สำเนาใบรายงานผลการศึกษา (Transcript) — ปริญญาโท",
      "สำเนาใบรายงานผลการศึกษา (Transcript) — ปริญญาเอก",
    ];
    expect(EDUCATION_LEVELS.map(transcriptDocumentLabel)).toEqual(expected);
    expect(EDUCATION_LEVELS.map(level => educationDocumentLabel("ใบรายงานผลการศึกษา — " + level))).toEqual(expected);
    expect(EDUCATION_LEVELS.map(level => educationDocumentLabel("ใบรายงานผลการศึกษา — " + educationLevelLabel(level)))).toEqual(expected);
    expect(expected.map(educationDocumentLabel)).toEqual(expected);
    expect(educationDocumentLabel("ใบรายงานผลการศึกษา (Transcript)")).toBe("สำเนาใบรายงานผลการศึกษา (Transcript)");
    expect(educationDocumentLabel("payment")).toBe("หลักฐานการชำระเงินค่าธรรมเนียมการสมัครสอบ");
    expect(educationDocumentLabel("สลิปชำระเงิน")).toBe(PAYMENT_DOCUMENT_LABEL);
    expect(educationDocumentLabel(PAYMENT_DOCUMENT_LABEL)).toBe(PAYMENT_DOCUMENT_LABEL);
    EDUCATION_LEVELS.forEach((level, i) => {
      expect(educationDocuments([], [level])[1]).toEqual({key:"transcript_1", label:expected[i], required:true});
    });
  });
  it("leaves legacy jobs unchanged", () => {
    expect(alignEducation([row], [])).toEqual([row]);
    expect(requiredEducationIssue([row], [])).toBeNull();
  });
  it("creates fixed slots and rejects incomplete and duplicate levels", () => {
    const aligned = alignEducation([row], levels);
    expect(aligned.map(r => r.education_level)).toEqual(levels);
    expect(requiredEducationIssue(aligned, levels)).not.toBeNull();
    const complete = levels.map(education_level => ({ ...row, education_level }));
    expect(requiredEducationIssue(complete, levels)).toBeNull();
    expect(requiredEducationIssue([complete[0], complete[0], complete[2]], levels)).not.toBeNull();
    expect(requiredEducationIssue(complete.slice(0,2), levels)).not.toBeNull();
  });
  it("preserves the degree data by level across unordered DB rows", () => {
    const complete = levels.map(education_level => ({ ...row, degree: education_level, education_level }));
    expect(alignEducation([...complete].reverse(), levels)).toEqual(complete);
  });
  it("requires separate documents without duplicate keys", () => {
    const docs = educationDocuments([{key:"photo",label:"รูป",required:true},{key:"degree",label:"เดิม",required:false}], levels);
    expect(docs.map(d => d.key)).toEqual(["photo","degree","degree_1","transcript_1","degree_2","transcript_2","degree_3","transcript_3"]);
    expect(docs.find(d => d.key === "degree")?.required).toBe(false);
    expect(docs.filter(d => d.key !== "degree").every(d=>d.required)).toBe(true);
  });
});
