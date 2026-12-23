import { useQuery } from "@tanstack/react-query";
import { getJobs } from "../../services/api";
import { supabase } from "../../lib/supabase";
import { dateTH } from "../../lib/format";
import RecruitmentCalendar from "../../components/RecruitmentCalendar";
import { State, Title } from "../../components/UI";

export default function Calendar() {
  const jobs = useQuery({ queryKey: ["jobs"], queryFn: getJobs });
  const exams = useQuery({
    queryKey: ["upcoming-exams"],
    queryFn: async () => {
      const r = await supabase
        .from("exam_schedules")
        .select("id,title,exam_at,venue,published")
        .gte("exam_at", new Date().toISOString())
        .order("exam_at")
        .limit(30);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  return (
    <>
      <Title
        title="ปฏิทินการรับสมัคร"
        description="ช่วงรับสมัครที่เผยแพร่แล้วและกำหนดการสอบที่กำลังจะมาถึง"
      />
      <State loading={jobs.isPending} error={jobs.error}>
        <RecruitmentCalendar jobs={jobs.data || []} />
      </State>
      <section className="panel">
        <h2>กำหนดสอบ 30 รายการถัดไป</h2>
        <State
          loading={exams.isPending}
          error={exams.error}
          empty={!exams.data?.length}
        >
          {exams.data?.map((e) => (
            <div className="work-row" key={e.id}>
              <strong>
                {e.title} {!e.published && " (ฉบับร่าง)"}
              </strong>
              <span>
                {dateTH(e.exam_at, true)} · {e.venue}
              </span>
            </div>
          ))}
        </State>
      </section>
    </>
  );
}
