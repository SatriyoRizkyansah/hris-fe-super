import PengujianDistributionPage from "./PengujianDistributionPage";

export default function Page({ searchParams }: { searchParams?: { tahap?: string } }) {
  return <PengujianDistributionPage requestedStage={searchParams?.tahap} />;
}
