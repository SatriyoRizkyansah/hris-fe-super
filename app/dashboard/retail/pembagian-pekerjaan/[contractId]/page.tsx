import RetailContractWorkDetailPage from "./RetailContractWorkDetailPage";

export default function Page({ params }: { params: { contractId: string } }) {
  return <RetailContractWorkDetailPage contractId={params.contractId} />;
}
