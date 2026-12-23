import ProyekDetailClientPage from "./ProyekDetailClientPage";

export default function Page({ params, searchParams }: { params: { id: string }; searchParams?: Record<string, string | string[] | undefined> }) {
  const returnValue = searchParams?.kembali;
  const returnTo = Array.isArray(returnValue) ? returnValue[0] : returnValue;
  return <ProyekDetailClientPage id={params.id} returnTo={returnTo} />;
}
