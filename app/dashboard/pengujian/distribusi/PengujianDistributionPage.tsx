"use client";

import Link from "next/link";
import { useCurrentUser } from "@/lib/api/hooks";
import PengujianWorkPage from "../PengujianWorkPage";

export default function PengujianDistributionPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();

  if (user.isLoading) {
    return <div className="hris-page mx-auto w-full max-w-7xl px-4 py-6 text-sm text-muted-foreground md:px-8">Memeriksa akses...</div>;
  }

  const hasAccess = ["superadmin", "analis", "laboratorium", "ketua_kelompok"].includes(role);

  if (!hasAccess) {
    return (
      <main className="hris-page mx-auto w-full max-w-7xl space-y-4 px-4 py-6 md:px-8">
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Halaman ini menampilkan tugas pengujian sesuai akses role aktif. Aksi pembagian dan persiapan perconto ada di <Link className="font-semibold underline" href="/dashboard/pengujian/pembagian">Penugasan Job</Link>.
        </div>
      </main>
    );
  }

  return <PengujianWorkPage view="distribusi" />;
}
