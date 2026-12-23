import { describe, expect, it } from "vitest";
import {
  campus,
  guide,
  ordered,
  slideIndex,
  parseWelcome,
} from "../src/lib/welcome";
const plan = { enabled: true, revision: 1, items: [campus, guide] };
describe("homepage entrance", () => {
  it("accepts campus artwork, disabled plans and storage paths", () => {
    expect(parseWelcome(plan)).toEqual(plan);
    const p = {
      ...plan,
      enabled: false,
      items: [
        {
          path: "slides/5ce91afd-4ab7-44b1-b214-7717a1d5cff3.webp",
          alt: "ประชาสัมพันธ์",
        },
      ],
    };
    expect(parseWelcome(p)).toEqual(p);
  });
  it("rejects invalid, external or repeated images", () => {
    for (const items of [
      [],
      [campus, campus],
      [{ path: "https://example.com", alt: "xx" }],
      [null],
      [{ path: "guide", alt: " " }],
    ]) {
      expect(parseWelcome({ ...plan, items })).toBeNull();
    }
    expect(parseWelcome(null)).toBeNull();
  });
  it("wraps slides and handles single image", () => {
    expect(slideIndex(0, -1, 2)).toBe(1);
    expect(slideIndex(1, 1, 2)).toBe(0);
    expect(slideIndex(0, 1, 1)).toBe(0);
  });
  it("reorders without mutating saved items", () => {
    expect(ordered(plan.items, 0, 1)).toEqual([guide, campus]);
    expect(ordered(plan.items, 1, 1)).toEqual([campus, guide]);
    expect(plan.items).toEqual([campus, guide]);
  });
});
