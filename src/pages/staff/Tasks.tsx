import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../hooks/useAuth";
import { dateTH, bangkokInput } from "../../lib/format";
import { errorTH } from "../../lib/errors";
import { Field, Select, State, Title, Notice } from "../../components/UI";
import { ThaiDateField } from "../../components/ThaiDateField";

async function staffNames() {
  const roles = await supabase
    .from("user_roles")
    .select("user_id")
    .in("role", ["admin", "hr"]);
  if (roles.error) throw roles.error;
  if (!roles.data.length) return [];
  const names = await supabase
    .from("profiles")
    .select("id,first_name,last_name")
    .in(
      "id",
      roles.data.map((r) => r.user_id),
    )
    .order("first_name");
  if (names.error) throw names.error;
  return names.data.map((r) => ({
    id: r.id,
    name:
      [r.first_name, r.last_name].join(" ").trim() ||
      "เจ้าหน้าที่ " + r.id.slice(0, 8),
  }));
}

export default function Tasks({ manage = false }: { manage?: boolean }) {
  const uid = useAuth().session!.user.id;
  const qc = useQueryClient();
  const [due, setDue] = useState(""),
    [done, setDone] = useState(false),
    [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const people = useQuery({
    queryKey: ["staff-names", uid],
    queryFn: staffNames,
    enabled: manage,
  });
  const tasks = useQuery({
    queryKey: ["staff-tasks", uid, manage, done, page],
    queryFn: async () => {
      let q = supabase
        .from("staff_tasks")
        .select("id,assignee,title,due_date,done", { count: "exact" })
        .eq("done", done);
      if (!manage) q = q.eq("assignee", uid);
      const result = await q
        .order("due_date")
        .order("id")
        .range(page * 25, page * 25 + 24);
      if (result.error) throw result.error;
      return result;
    },
  });
  async function save(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
      setPage(0);
      await qc.invalidateQueries({ queryKey: ["staff-tasks"] });
    } catch (e) {
      setError(errorTH(e));
    } finally {
      setBusy(false);
    }
  }
  function assign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      values = new FormData(form);
    if (!due) return;
    void save(async () => {
      const { error } = await supabase.from("staff_tasks").insert({
        assignee: values.get("assignee"),
        title: String(values.get("title")).trim(),
        due_date: due,
      });
      if (error) throw error;
      form.reset();
      setDue("");
      setDone(false);
    }, "มอบหมายงานแล้ว");
  }
  const today = bangkokInput(new Date().toISOString()).slice(0, 10);
  return (
    <>
      <Title
        title={manage ? "มอบหมายงาน" : "งานของฉัน"}
        description={
          manage ? "ติดตามงานของเจ้าหน้าที่ทุกคน" : "งานที่ผู้ดูแลระบบมอบหมายให้คุณ"
        }
      />
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}
      {manage && (
        <State loading={people.isPending} error={people.error}>
          <form className="panel stack" onSubmit={assign}>
            <Field
              name="title"
              label="งานที่มอบหมาย"
              placeholder="เช่น ตรวจใบสมัครรอบเดือนธันวาคม"
              maxLength={200}
              required
              pattern=".*\S.*"
            />
            <div className="form-grid">
              <Select label="ผู้รับผิดชอบ" name="assignee" required>
                <option value="">เลือกเจ้าหน้าที่</option>
                {people.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
              <ThaiDateField
                required
                label="กำหนดส่ง"
                value={due}
                onChange={setDue}
              />
            </div>
            <button className="btn primary" disabled={busy}>
              มอบหมายงาน
            </button>
          </form>
        </State>
      )}
      <section className="panel">
        <div className="tabs">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              className={v === done ? "active" : ""}
              onClick={() => {
                setDone(v);
                setPage(0);
              }}
            >
              {v ? "เสร็จแล้ว" : "รอดำเนินการ"}
            </button>
          ))}
        </div>
        <State
          loading={tasks.isPending}
          error={tasks.error}
          empty={!tasks.data?.data.length}
        >
          {tasks.data?.data.map((t) => (
            <div key={t.id} className="work-row">
              <div>
                <strong>{t.title}</strong>
                <small>
                  {manage &&
                    (people.data?.find((p) => p.id === t.assignee)?.name ||
                      "ไม่พบเจ้าหน้าที่") + " · "}
                  กำหนดส่ง {dateTH(t.due_date)}{" "}
                  {!done && t.due_date < today ? " · เกินกำหนด" : ""}
                </small>
              </div>
              <button
                className="btn outline small"
                disabled={busy}
                onClick={() =>
                  void save(
                    async () => {
                      const r = await supabase
                        .from("staff_tasks")
                        .update({ done: !done })
                        .eq("id", t.id)
                        .eq("done", done)
                        .select("id")
                        .single();
                      if (r.error) throw r.error;
                    },
                    done ? "เปิดงานอีกครั้งแล้ว" : "บันทึกว่างานเสร็จแล้ว",
                  )
                }
              >
                {done ? "เปิดงานอีกครั้ง" : "ทำเสร็จแล้ว"}
              </button>
            </div>
          ))}
        </State>
        <div className="pagination">
          <button
            className="btn outline small"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            ก่อนหน้า
          </button>
          <span>หน้า {page + 1}</span>
          <button
            className="btn outline small"
            disabled={(tasks.data?.count || 0) <= (page + 1) * 25}
            onClick={() => setPage(page + 1)}
          >
            ถัดไป
          </button>
        </div>
      </section>
    </>
  );
}
