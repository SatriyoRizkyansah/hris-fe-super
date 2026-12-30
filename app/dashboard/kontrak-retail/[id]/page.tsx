import { RetailContractDetailPage } from "../RetailContractPages";

export default function Page({ params }: { params: { id: string } }) {
  return <RetailContractDetailPage id={params.id} />;
}
