import { RetailContractDetailPage } from "../../../../kontrak-retail/RetailContractPages";

export default function ProjectContractDetailRoute({ params }: { params: { id: string } }) {
  return <RetailContractDetailPage id={params.id} />;
}
