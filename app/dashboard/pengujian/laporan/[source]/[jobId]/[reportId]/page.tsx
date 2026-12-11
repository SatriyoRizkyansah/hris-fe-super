import { LhuReportViewer } from "@/components/pengujian/LhuReportViewer";

export default function Page({ params }: { params: { source: string; jobId: string; reportId: string } }) {
  return <LhuReportViewer source={params.source} jobId={params.jobId} reportId={params.reportId} />;
}
