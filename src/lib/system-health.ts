import { z } from "zod";

const count = z.number().int().nonnegative();
export const healthSchema = z.object({
  dbBytes: count,
  provider: z.string().nullable(),
  storage: z.object({
    objects: count,
    bytes: count,
    missing: count,
    bucket: z.boolean(),
  }),
  drive: z.object({ files: count, bytes: count }),
  backup: z.object({
    verified: count,
    failed: count,
    last: z.string().datetime({ offset: true }).nullable(),
  }),
  cleanup: z.object({ total: count, old: count }),
  notifications: count,
});
export type Metrics = z.infer<typeof healthSchema>;
export type Level = "ok" | "warning" | "error" | "unknown";
export type Check = { level: Level; detail: string; ms?: number };
export type Probe<T> =
  | { ok: true; value: T; ms: number }
  | { ok: false; ms: number; timeout: boolean };
export async function probe<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  limit = 12000,
): Promise<Probe<T>> {
  const controller = new AbortController();
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("timeout"));
      }, limit);
    });
    const value = await Promise.race([fn(controller.signal), timeout]);
    return { ok: true, value, ms: elapsed() };
  } catch {
    return { ok: false, ms: elapsed(), timeout: controller.signal.aborted };
  } finally {
    clearTimeout(timer);
  }
}
export function sizeLabel(n: number) {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return (
    n.toLocaleString("th-TH", { maximumFractionDigits: 2 }) + " " + units[i]
  );
}
export const levelNames = {
  ok: "ปกติ",
  warning: "ควรตรวจสอบ",
  error: "ตรวจไม่ผ่าน",
  unknown: "ยังยืนยันไม่ได้",
};
export function summary(checks: Check[]): Level {
  if (checks.some((c) => c.level === "error")) return "error";
  if (!checks.length || checks.some((c) => c.level === "unknown"))
    return "unknown";
  return checks.some((c) => c.level === "warning") ? "warning" : "ok";
}
export function storageChecks(m: Metrics): Check[] {
  const ready = m.provider === "gdrive" || m.provider === "supabase";
  return [
    {
      level: ready ? "ok" : "error",
      detail: ready
        ? "ไฟล์ใหม่ส่งไปที่ " +
          (m.provider === "gdrive" ? "Google Drive" : "Supabase Storage")
        : "ตรวจการตั้งค่าปลายทางรับเอกสารก่อนเปิดรับสมัคร",
    },
    {
      level: !m.storage.bucket ? "error" : m.storage.missing ? "warning" : "ok",
      detail: !m.storage.bucket
        ? "ตรวจว่ามีพื้นที่ application-files และตั้งเป็นส่วนตัว"
        : m.storage.missing
          ? "มีไฟล์ที่ไม่ทราบขนาด " + m.storage.missing + " ไฟล์"
          : "พบพื้นที่ application-files ที่ตั้งเป็นส่วนตัว",
    },
    {
      level: m.backup.failed ? "warning" : m.backup.verified ? "ok" : "unknown",
      detail: m.backup.failed
        ? "สำรองไม่สำเร็จ " + m.backup.failed + " รายการ โปรดตรวจประวัติสำรอง"
        : m.backup.verified
          ? "เคยตรวจสำเนาแล้ว " +
            m.backup.verified.toLocaleString("th-TH") +
            " ไฟล์"
          : "ยังไม่มีประวัติการตรวจสำเนา",
    },
    {
      level: m.cleanup.old ? "warning" : "ok",
      detail:
        "รอดำเนินการ " +
        m.cleanup.total +
        " รายการ" +
        (m.cleanup.old
          ? " · เกิน 24 ชั่วโมง " +
            m.cleanup.old +
            " รายการ ให้ตรวจคิวกับผู้ดูแลก่อนลบไฟล์"
          : ""),
    },
  ];
}
