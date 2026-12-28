import { describe, expect, it } from "vitest";
import { summarize, reportCsv, questions } from "../src/lib/satisfaction";

describe("satisfaction reports", () => {
  it("uses actual votes, including low scores", () => {
    expect(summarize([1,0,0,1,2])).toEqual({total:4, average:"3.75", high:"75.0%"});
  });
  it("keeps an empty survey distinct from zero satisfaction", () => {
    expect(summarize([0,0,0,0,0])).toEqual({total:0,average:"–",high:"–"});
  });
  it("exports one summary per question in UTF-8 with no response details", () => {
    const csv=reportCsv(questions.map(()=>[0,0,0,0,1]));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.split("\r\n")).toHaveLength(5);
    expect(csv).toContain("ความพึงพอใจโดยรวม,1,5.00,100.0%");
  });
});
