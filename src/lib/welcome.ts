export type Slide = { path: string; alt: string };
export type Plan = { enabled: boolean; revision: number; items: Slide[] };
export const campus: Slide = {
  path: "campus",
  alt: "มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น",
};
export const guide: Slide = { path: "guide", alt: "ขั้นตอนการสมัครงาน" };
export const bucket = "welcome-slides";
export function parseWelcome(value: unknown): Plan | null {
  const plan = value as Plan | undefined;
  if (
    typeof plan?.enabled !== "boolean" ||
    !Number.isInteger(plan.revision) ||
    !Array.isArray(plan.items) ||
    plan.items.length === 0 ||
    plan.items.length > 10
  )
    return null;
  const paths = new Set<string>();
  for (const s of plan.items) {
    if (
      typeof s?.path !== "string" ||
      !/^(?:campus|guide|slides\/[0-9a-f-]{36}\.webp)$/.test(s.path) ||
      paths.has(s.path) ||
      typeof s.alt !== "string" ||
      !s.alt.trim() ||
      s.alt.length > 180
    )
      return null;
    paths.add(s.path);
  }
  return plan;
}
export function ordered<T>(list: T[], index: number, delta: number) {
  const next = [...list],
    target = index + delta;
  if (
    index >= 0 &&
    index < next.length &&
    target >= 0 &&
    target < next.length
  ) {
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}
export function slideIndex(current: number, delta: number, length: number) {
  return length > 0 ? (((current + delta) % length) + length) % length : 0;
}
