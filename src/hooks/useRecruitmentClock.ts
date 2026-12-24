import { useEffect, useState } from "react";
import type { Job } from "../types/models";

// One local clock per page. Supabase accepts the closing instant inclusively.
// Wake at the next countdown change or round boundary, without polling the API.
export function useRecruitmentClock(jobs: readonly Job[] | undefined) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!jobs?.length) return;
    let timer: number;
    function update() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const time = Date.now();
      setNow(time);
      let delay = 60000;
      for (const job of jobs || []) {
        const round = job.recruitment_rounds;
        if (!round?.published || round.archived || !job.published || job.archived) continue;
        const start = Date.parse(round.opens_at) - time;
        const left = Date.parse(round.closes_at) - time;
        if (start > 0) delay = Math.min(delay, start);
        else if (left >= 0) delay = Math.min(delay, left % 60000 + 1);
      }
      timer = window.setTimeout(update, delay);
    }
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, [jobs]);
  return now;
}
