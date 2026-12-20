"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

export default function RetailTariffPage() {
  const user = useCurrentUser();
  const [search, setSearch] = useState("");
  const isAdmin = user.data?.role?.toLowerCase() === "superadmin";
  const query = use_query({
    tag: "retail",
    method: "retailTariffs",
    params: { search },
    enabled: isAdmin,
    queryFn: async ({ search: text }) => requestHrisApi(`/api/retail/tarif?include_inactive=true${text ? `&query=${encodeURIComponent(text)}` : ""}`),
  });
  const tariffs = useMemo(() => rowsOf(query.data), [query.data]);

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!isAdmin) return <Alert variant="destructive" className="m-6"><AlertDescription>Master tarif retail hanya dapat dikelola Superadmin.</AlertDescription></Alert>;

  return <section className="hris-page space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Referensi harga layanan</p>
        <h1 className="mt-1 text-2xl font-bold">Tarif Retail</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">PILT CS memilih layanan dan tarif ini saat menyusun KJL Retail. Susunan layanan dan perubahan tarif dikelola dari satu tempat di Katalog Analisis.</p>
      </div>
      <Button render={<Link href="/dashboard/katalog-analisis" />}><FlaskConical size={16} /> Buka Katalog Analisis <ArrowRight size={15} /></Button>
    </header>

    <Alert>
      <AlertDescription>Halaman ini hanya menampilkan daftar. Tambah atau ubah tarif di Katalog Analisis agar setiap tarif selalu terhubung ke layanan dan breadcrumb-nya berasal dari struktur yang sama.</AlertDescription>
    </Alert>

    <Card><CardContent className="space-y-4 !p-5 sm:!p-6">
      <div><h2 className="font-semibold">Daftar tarif</h2><p className="mt-1 text-sm text-muted-foreground">Tarif nonaktif tetap ditampilkan untuk riwayat pengelolaan.</p></div>
      {query.isError ? <EmptyData label={apiErrorMessage(query.error) || "Master tarif belum dapat dimuat."} action={<Button size="sm" variant="outline" onClick={() => void query.refetch()}>Coba lagi</Button>} /> : <DataTable
        rows={tariffs}
        rowKey={(row, index) => String(row.id ?? index)}
        remoteSearch
        searchValue={search}
        searchPlaceholder="Cari kode, layanan, atau kelompok..."
        onSearchChange={setSearch}
        emptyMessage={query.isLoading ? "Memuat tarif..." : "Belum ada tarif."}
        columns={[
          { key: "code", header: "KODE / LAYANAN", className: "min-w-[18rem]", render: (row: Row) => <div><p className="font-semibold">{row.kode} · {row.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{row.path_layanan || row.kategori || "Layanan"}</p></div> },
          { key: "method", header: "METODE / SATUAN", render: (row: Row) => <div><p>{row.metode_uji || "—"}</p><p className="mt-1 text-xs text-muted-foreground">Per {row.satuan || "—"}</p></div> },
          { key: "price", header: "TARIF / PERIODE", className: "whitespace-nowrap", render: (row: Row) => <div><p>{row.harga_min != null && row.harga_max != null && Number(row.harga_min) !== Number(row.harga_max) ? `${formatRupiah(row.harga_min)} – ${formatRupiah(row.harga_max)}` : formatRupiah(row.tarif)}</p><p className="mt-1 text-xs text-muted-foreground">{row.tahun_periode ?? "Tanpa periode"}</p></div> },
          { key: "status", header: "STATUS", render: (row: Row) => <StatusBadge status={row.status_aktif ? "ok" : "neutral"}>{row.status_aktif ? "Aktif" : "Nonaktif"}</StatusBadge> },
        ]}
      />}
    </CardContent></Card>
  </section>;
}
