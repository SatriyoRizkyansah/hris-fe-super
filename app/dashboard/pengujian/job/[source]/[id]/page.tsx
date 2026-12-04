import PengujianWorkPage from "../../../PengujianWorkPage";

export default function Page({
  params,
}: {
  params: { source: string; id: string };
}) {
  return (
    <PengujianWorkPage view="detail" source={params.source} jobId={params.id} />
  );
}
