import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { rpc } from "../services/api";
import SatisfactionForm from "./SatisfactionForm";

export default function Satisfaction({ applicationId, userId }: { applicationId: string; userId: string }) {
  const client = useQueryClient();
  const key = ["satisfaction", userId, applicationId];
  const status = useQuery({
    queryKey: key,
    queryFn: () => rpc<boolean>("application_satisfaction", {p_application: applicationId}),
    retry: 1,
    staleTime: 60_000,
  });

  async function submit(scores: number[], comment: string) {
    await client.cancelQueries({queryKey: key});
    await rpc<boolean>("application_satisfaction", {
      p_application: applicationId, p_scores: scores, p_comment: comment.trim() || null,
    });
    // Both a new submission and a retry of an accepted submission are complete.
    client.setQueryData(key, true);
  }

  if (status.data === true) return (
    <div className="sat-thanks no-print" role="status">
      <CheckCircle2 size={20} /> ขอบคุณที่ประเมินระบบรับสมัคร เราได้รับคำตอบแล้ว
    </div>
  );
  if (status.data === undefined) {
    if (!status.isError) return null;
    return <div className="no-print">โหลดแบบประเมินไม่สำเร็จ ใบสมัครของคุณยังอยู่ในระบบ{" "}
      <button type="button" className="btn outline" onClick={() => void status.refetch()}>ลองอีกครั้ง</button>
    </div>;
  }
  return <SatisfactionForm mode="applicant" onSubmit={submit} />;
}
