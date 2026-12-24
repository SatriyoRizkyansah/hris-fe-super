import PengujianDistributionPage from "./PengujianDistributionPage";
import { redirect } from "next/navigation";

export default function Page({ searchParams }: { searchParams?: { tahap?: string } }) {
  if (searchParams?.tahap === "serah-lab" || searchParams?.tahap === "lab-perconto") {
    redirect("/dashboard/pengujian/pembagian");
  }
  if (searchParams?.tahap === "analis" || searchParams?.tahap === "laboratorium") {
    redirect("/dashboard/pengujian/distribusi");
  }
  return <PengujianDistributionPage />;
}
