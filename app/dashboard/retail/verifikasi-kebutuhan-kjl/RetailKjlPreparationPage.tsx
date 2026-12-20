"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { ClipboardCheck, Eye, FlaskConical, LoaderCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RetailCommercialWorkflow } from "@/components/retail/RetailCommercialWorkflow";
import { kjlReadiness } from "@/components/retail/kjl-readiness";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";

type Row = Record<string, any>;

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function paginationOf(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (current.pagination) return current.pagination as { total_datas?: number; total_pages?: number };
    current = current.data;
  }
  return { total_datas: 0, total_pages: 1 };
}

const statusLabels: Record<string, string> = {
  MENUNGGU_PEMTEK: "Menunggu Pemtek",
  PERLU_PERBAIKAN: "Perlu perbaikan Pemtek",
};

export default function RetailKjlPreparationPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const canPrepare = role === "superadmin" || role === "pilt_pemtek";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("MENUNGGU_PEMTEK");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Row | null>(null);
  const deferredSearch = useDeferredValue(search.trim());

  const requirementsQuery = use_query({
    tag: "retail",
    method: "retailKjlPreparationQueue",
    params: { page, limit: pageSize, query: deferredSearch, status_validasi_teknis: statusFilter },
    enabled: canPrepare,
    queryFn: async ({ page: currentPage, limit, query, status_validasi_teknis }) => {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(limit) });
      if (query) params.set("query", query);
      if (status_validasi_teknis) params.set("status_validasi_teknis", String(status_validasi_teknis));
      return requestHrisApi(`/api/retail/kebutuhan-kjl?${params.toString()}`);
    },
  });

  const rows = useMemo(() => rowsOf(requirementsQuery.data), [requirementsQuery.data]);
  const pagination = paginationOf(requirementsQuery.data);
  const total = Number(pagination.total_datas ?? rows.length);
  const totalPages = Math.max(1, Number(pagination.total_pages ?? 1));

  const columns = [
    {
      key: "job",
      header: "ORDER / JOB",
      className: "min-w-[14rem]",
      render: (row: Row) => <div><p className="text-xs font-medium text-sky-800">Order {row.nomor_order_pilt ?? "Belum tercatat"}</p><p className="mt-0.5 font-semibold">{row.nomor_job ?? "Nomor Job belum tersedia"}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{row.nama_pekerjaan || "Nama pekerjaan menunggu penetapan Ketua Kelompok"}</p></div>,
    },
    {
      key: "client_unit",
      header: "KLIEN / UNIT",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><p className="font-medium">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.nama_unit ?? "Unit pelaksana belum ditetapkan"}</p></div>,
    },
    {
      key: "scope",
      header: "RUANG LINGKUP",
      className: "min-w-[15rem] max-w-[24rem]",
      render: (row: Row) => {
        const readiness = kjlReadiness(row);
        const firstLine = row.rincian_layanan?.[0];
        return <div><p className="line-clamp-2 font-medium">{firstLine?.nama_layanan ?? "Tarif layanan belum dipilih"}</p><p className="mt-1 text-xs text-muted-foreground">{readiness.itemCount} rincian layanan · metode {readiness.methodCount}/{readiness.itemCount || 0} · pelaksana {readiness.plannedAnalystCount}/{readiness.itemCount || 0}</p></div>;
      },
    },
    {
      key: "readiness",
      header: "KELENGKAPAN",
      className: "min-w-[14rem] max-w-[21rem]",
      render: (row: Row) => {
        const readiness = kjlReadiness(row);
        return <div><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap diajukan ke Ketua" : "Lengkapi data KJL"}</StatusBadge>{readiness.missing.length > 0 && <p className="mt-1.5 text-xs leading-relaxed text-amber-800">{readiness.missing[0]}</p>}</div>;
      },
    },
    {
      key: "status",
      header: "STATUS",
      className: "min-w-[12rem]",
      render: (row: Row) => <StatusBadge status={row.status_validasi_teknis === "PERLU_PERBAIKAN" ? "warn" : "neutral"}>{statusLabels[String(row.status_validasi_teknis)] ?? "Menunggu Pemtek"}</StatusBadge>,
    },
    {
      key: "action",
      header: "AKSI",
      className: "min-w-[11rem] text-right",
      render: (row: Row) => <Button size="sm" variant={selected?.id === row.id ? "default" : "outline"} onClick={() => { setSelected(row); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("kjl-pemtek-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }))); }}><Eye size={15} /> Lengkapi KJL</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canPrepare) return <Alert variant="destructive" className="m-6"><AlertDescription>Halaman Verifikasi Kebutuhan KJL hanya dapat digunakan Pemtek PILT dan Superadmin.</AlertDescription></Alert>;

  return <main className="space-y-6 pb-8">
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-violet-50 p-5 shadow-sm sm:p-7">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-violet-800"><FlaskConical size={17} /> Operasional · Retail</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Verifikasi Kebutuhan KJL</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Pemtek melengkapi tarif, metode uji, mapping produk/sifat uji, dan rencana analis di sini. Setelah dikirim, KJL berpindah ke antrean Ketua Kelompok untuk ditinjau.</p>
      </div>
      <Button type="button" variant="outline" onClick={() => void requirementsQuery.refetch()} disabled={requirementsQuery.isFetching}>
        {requirementsQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang
      </Button>
    </header>

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Antrean kebutuhan KJL</CardTitle><CardDescription className="mt-1">Prioritas awal menampilkan permohonan yang menunggu Pemtek. Gunakan filter untuk membuka kembali permohonan yang dikembalikan untuk perbaikan.</CardDescription></div>
        <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{total} permohonan</span>
      </CardHeader>
      <CardContent className="p-5">
        {requirementsQuery.isError ? <EmptyData label={apiErrorMessage(requirementsQuery.error, "Antrean KJL belum dapat dimuat.")} action={<Button variant="outline" size="sm" onClick={() => void requirementsQuery.refetch()}>Coba lagi</Button>} /> : requirementsQuery.isLoading ? <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean KJL...</div> : <DataTable
          rows={rows}
          rowKey={(row, index) => String(row.id ?? index)}
          columns={columns}
          remoteSearch
          searchValue={search}
          onSearchChange={(value) => { setSearch(value); setPage(1); }}
          searchPlaceholder="Cari nomor order, Job, klien, atau rincian layanan"
          filters={[{ field: "status_validasi_teknis", label: "Status KJL", options: [
            { label: "Menunggu Pemtek", value: "MENUNGGU_PEMTEK" },
            { label: "Perlu perbaikan Pemtek", value: "PERLU_PERBAIKAN" },
          ] }]}
          filterValues={{ status_validasi_teknis: statusFilter }}
          onFilterChange={(_field, value) => { setStatusFilter(value); setSelected(null); setPage(1); }}
          emptyMessage={statusFilter === "PERLU_PERBAIKAN" ? "Tidak ada KJL yang sedang meminta perbaikan." : "Tidak ada KJL yang menunggu tindakan Pemtek."}
          tableClassName="min-w-[82rem]"
          pagination={{ page, pageSize, total, totalPages, onPageChange: (nextPage) => { setPage(nextPage); setSelected(null); }, onPageSizeChange: (size) => { setPageSize(size); setPage(1); setSelected(null); } }}
        />}
      </CardContent>
    </Card>

    {selected && <Card id="kjl-pemtek-editor" className="scroll-mt-24 overflow-hidden border-violet-200 shadow-sm">
      <CardHeader className="border-b bg-violet-50/50 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-800"><ClipboardCheck size={15} /> Verifikasi Pemtek</div><CardTitle className="mt-1">{selected.nomor_job} · {selected.nama_pekerjaan || selected.nama_pelanggan || "Kebutuhan KJL"}</CardTitle><CardDescription className="mt-1">Order {selected.nomor_order_pilt ?? "belum tercatat"} · {selected.nama_pelanggan ?? selected.client?.nama ?? "Klien belum tercatat"}</CardDescription></div>
          <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>Tutup rincian</Button>
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-5">
        <RetailCommercialWorkflow
          key={String(selected.id)}
          mode="pemtek"
          job={selected}
          role={role}
          onChanged={async () => { await requirementsQuery.refetch(); setSelected(null); }}
        />
      </CardContent>
    </Card>}
  </main>;
}
