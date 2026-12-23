import { describe, it, expect, vi } from "vitest";
import {
  healthSchema,
  probe,
  sizeLabel,
  storageChecks,
  summary,
  type Metrics,
} from "../src/lib/system-health";
const base: Metrics = {
  provider: "gdrive",
  dbBytes: 1024,
  storage: { bytes: 0, missing: 0, objects: 0, bucket: true },
  drive: { files: 0, bytes: 0 },
  backup: { last: null, failed: 0, verified: 1 },
  cleanup: { total: 0, old: 0 },
  notifications: 0,
};
describe("admin health checks", () => {
  it("never reports green while missing metrics", () => {
    expect(summary([])).toBe("unknown");
    expect(healthSchema.safeParse({ ...base, dbBytes: null }).success).toBe(
      false,
    );
    expect(
      summary(
        storageChecks({ ...base, backup: { ...base.backup, verified: 0 } }),
      ),
    ).toBe("unknown");
  });
  it("separates missing upload configuration and private bucket failure from old queue warnings", () => {
    expect(summary(storageChecks(base))).toBe("ok");
    expect(summary(storageChecks({ ...base, provider: null }))).toBe("error");
    expect(
      summary(
        storageChecks({ ...base, storage: { ...base.storage, bucket: false } }),
      ),
    ).toBe("error");
    expect(
      summary(storageChecks({ ...base, cleanup: { total: 12, old: 12 } })),
    ).toBe("warning");
    expect(
      summary(
        storageChecks({ ...base, backup: { ...base.backup, failed: 3 } }),
      ),
    ).toBe("warning");
  });
  it("formats binary units without assuming a plan quota", () => {
    expect(sizeLabel(1048576)).toBe("1 MiB");
    expect(sizeLabel(0)).toBe("0 B");
  });
  it("keeps failed check errors out of the UI", async () => {
    const result = await probe(async () => {
      throw new Error("raw secret");
    });
    expect(result).toMatchObject({ ok: false, timeout: false });
    expect(JSON.stringify(result)).not.toContain("secret");
  });
  it("times out and aborts the request without losing other results", async () => {
    vi.useFakeTimers();
    try {
      let aborted = false;
      const hanging = probe(
        (signal) =>
          new Promise(() => {
            signal.onabort = () => {
              aborted = true;
            };
          }),
        200,
      );
      const success = probe(async () => 7, 200);
      await vi.advanceTimersByTimeAsync(201);
      expect(await hanging).toMatchObject({ ok: false, timeout: true });
      expect(aborted).toBe(true);
      expect(await success).toMatchObject({ ok: true, value: 7 });
    } finally {
      vi.useRealTimers();
    }
  });
});
