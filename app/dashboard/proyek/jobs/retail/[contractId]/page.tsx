import { redirect } from "next/navigation";

export default function Page({ params }: { params: { contractId: string } }) {
  redirect(`/dashboard/retail/pembagian-pekerjaan/${encodeURIComponent(params.contractId)}`);
}
