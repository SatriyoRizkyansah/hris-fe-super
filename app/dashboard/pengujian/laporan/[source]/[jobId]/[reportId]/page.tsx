import { JobReportViewer } from "@/components/pengujian/JobReportViewer";

export default function Page({ params }: { params: { source: string; jobId: string; reportId: string } }) {
  return <JobReportViewer source={params.source} jobId={params.jobId} reportId={params.reportId} />;
}
