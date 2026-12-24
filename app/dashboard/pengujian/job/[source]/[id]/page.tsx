import PengujianWorkPage from "../../../PengujianWorkPage";
import { redirect } from "next/navigation";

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
    "/dashboard/pengujian/serah-lab": "pembagian",
    "/dashboard/pengujian/laboratorium/perconto": "pembagian",
    "/dashboard/pengujian/tugas-analis": "analis",
    "/dashboard/pengujian/laboratorium": "laboratorium",
    "/dashboard/pengujian/laboratorium/laporan": "laporan",
    "/dashboard/pengujian/verifikasi": "verifikasi",
  };
  const returnQueuePath = returnTo.split("?")[0];
  const requestedStage = stages.find((stage) => stage === searchParams?.stage);
  if (requestedStage === "serah-lab" || requestedStage === "lab-perconto") {
    const query = new URLSearchParams({ stage: "pembagian", kembali: "/dashboard/pengujian/pembagian" });
    if (searchParams?.tugas) query.set("tugas", searchParams.tugas);
    if (searchParams?.alokasi) query.set("alokasi", searchParams.alokasi);
    redirect(`/dashboard/pengujian/job/${params.source}/${params.id}?${query.toString()}`);
  }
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
