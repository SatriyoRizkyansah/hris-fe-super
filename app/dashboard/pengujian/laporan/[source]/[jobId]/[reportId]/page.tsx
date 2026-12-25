import { JobReportViewer } from "@/components/pengujian/JobReportViewer";

export default function Page({ params, searchParams }: { params: { source: string; jobId: string; reportId: string }; searchParams?: { kembali?: string } }) {
  return <JobReportViewer source={params.source} jobId={params.jobId} reportId={params.reportId} returnTo={searchParams?.kembali} />;
}
