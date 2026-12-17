import { redirect } from "next/navigation";

export default function Page({ params }: { params: { contractId: string } }) {
  redirect(`/dashboard/proyek/jobs/retail/${encodeURIComponent(params.contractId)}`);
}
