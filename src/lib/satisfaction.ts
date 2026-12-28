// The order maps to scores[1..4] in the database. Keep existing positions stable.
export const questions = [
  "ความชัดเจนของประกาศและคุณสมบัติ",
  "ความสะดวกในการกรอกใบสมัคร",
  "ความสะดวกในการแนบเอกสาร",
  "ความพึงพอใจโดยรวม",
];
export const levels = ["น้อยที่สุด", "น้อย", "ปานกลาง", "มาก", "มากที่สุด"];
export type Report = {
  counts: number[][];
  comments: string[];
  commentCount: number;
  rounds: {id: string; name: string}[];
};
export function summarize(bins: number[]) {
  const total = bins.reduce((sum,n) => sum + n, 0);
  const points = bins.reduce((sum,n,i) => sum + n * (i+1), 0);
  return {
    total, average: total ? (points/total).toFixed(2) : "–",
    high: total ? (100*(bins[3]+bins[4])/total).toFixed(1)+"%" : "–",
  };
}
export function reportCsv(counts: number[][]) {
  const lines = [["หัวข้อ","จำนวนคำตอบ","คะแนนเฉลี่ย","สัดส่วนคะแนน 4–5",...levels]];
  counts.forEach((bins,i) => {
    const s = summarize(bins);
    lines.push([questions[i],String(s.total),s.average,s.high,...bins.map(String)]);
  });
  return "\uFEFF" + lines.map(row => row.join(",")).join("\r\n");
}
