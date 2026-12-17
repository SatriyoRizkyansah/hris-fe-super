import RetailContractWorkDetailPage from "../../../../retail/pembagian-pekerjaan/[contractId]/RetailContractWorkDetailPage";

export default function Page({ params }: { params: { contractId: string } }) {
  return <RetailContractWorkDetailPage contractId={params.contractId} />;
}
