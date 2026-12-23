import PengujianWorkPage from "../../../PengujianWorkPage";

export default function Page({
  params,
  searchParams,
}: {
  params: { source: string; id: string };
  searchParams?: { stage?: string; kembali?: string; tugas?: string; alokasi?: string };
}) {
  const stages = ["sampel", "pembagian", "serah-lab", "lab-perconto", "analis", "laboratorium", "laporan", "verifikasi"] as const;
  const requestedReturnTo = searchParams?.kembali;
  const returnTo = requestedReturnTo?.startsWith("/dashboard/pengujian/") && !requestedReturnTo.startsWith("//")
    ? requestedReturnTo
    : "/dashboard/pengujian";
  const queueStages: Record<string, (typeof stages)[number]> = {
    "/dashboard/pengujian/sampel": "sampel",
    "/dashboard/pengujian/pembagian": "pembagian",
    "/dashboard/pengujian/serah-lab": "serah-lab",
    "/dashboard/pengujian/laboratorium/perconto": "lab-perconto",
    "/dashboard/pengujian/tugas-analis": "analis",
    "/dashboard/pengujian/laboratorium": "laboratorium",
    "/dashboard/pengujian/laboratorium/laporan": "laporan",
    "/dashboard/pengujian/verifikasi": "verifikasi",
  };
  const returnQueuePath = returnTo.split("?")[0];
  const requestedStage = stages.find((stage) => stage === searchParams?.stage);
  const detailStage = queueStages[returnQueuePath] ?? requestedStage;
  return (
    <PengujianWorkPage
      view="detail"
      source={params.source}
      jobId={params.id}
      detailStage={detailStage}
      returnTo={returnTo}
      taskId={searchParams?.tugas}
      allocationId={searchParams?.alokasi}
    />
  );
}
