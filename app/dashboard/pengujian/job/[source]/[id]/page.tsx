import PengujianWorkPage from "../../../PengujianWorkPage";

export default function Page({
  params,
  searchParams,
}: {
  params: { source: string; id: string };
  searchParams?: { stage?: string; kembali?: string; tugas?: string };
}) {
  const stages = ["sampel", "pembagian", "serah-lab", "lab-perconto", "analis", "laboratorium", "laporan", "verifikasi"];
  const detailStage = stages.includes(searchParams?.stage ?? "")
    ? (searchParams?.stage as "sampel" | "pembagian" | "serah-lab" | "lab-perconto" | "analis" | "laboratorium" | "laporan" | "verifikasi")
    : undefined;
  const requestedReturnTo = searchParams?.kembali;
  const returnTo = requestedReturnTo?.startsWith("/dashboard/pengujian/") && !requestedReturnTo.startsWith("//")
    ? requestedReturnTo
    : "/dashboard/pengujian";
  return (
    <PengujianWorkPage
      view="detail"
      source={params.source}
      jobId={params.id}
      detailStage={detailStage}
      returnTo={returnTo}
      taskId={searchParams?.tugas}
    />
  );
}
