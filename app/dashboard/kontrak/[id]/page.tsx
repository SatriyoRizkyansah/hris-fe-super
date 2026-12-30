import { RetailContractDetailPage } from "../../kontrak-retail/RetailContractPages";

export default function Page({ params }: { params: { id: string } }) {
  return <RetailContractDetailPage id={params.id} />;
}
