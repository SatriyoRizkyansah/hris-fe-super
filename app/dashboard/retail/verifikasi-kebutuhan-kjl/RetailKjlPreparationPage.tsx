"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { ClipboardCheck, FlaskConical, LoaderCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/modal/Modal";
import { RetailCommercialWorkflow } from "@/components/retail/RetailCommercialWorkflow";
import { kjlReadiness } from "@/components/retail/kjl-readiness";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { jobCategoryLabel, jobSampleRequirementLabel } from "@/lib/pengujian/job-workflow";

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
      key: "kategori_job",
      header: "JENIS KAJIAN / LAYANAN",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><span className="inline-flex max-w-full rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">{jobCategoryLabel(row.kategori_job)}</span>{jobSampleRequirementLabel(row.kategori_job, row.ada_sampel) && <p className="mt-1.5 text-xs text-muted-foreground">Sampel: {jobSampleRequirementLabel(row.kategori_job, row.ada_sampel)}</p>}</div>,
    },
    {
      key: "scope",
      header: "RUANG LINGKUP",
      className: "min-w-[15rem] max-w-[24rem]",
      render: (row: Row) => {
        const readiness = kjlReadiness(row);
        const firstLine = row.rincian_layanan?.[0];
        return <div><p className="line-clamp-2 font-medium">{firstLine?.nama_layanan ?? "Tarif layanan belum dipilih"}</p><p className="mt-1 text-xs text-muted-foreground">{readiness.itemCount} rincian layanan{readiness.isCalibration ? ` · kebutuhan kalibrasi ${readiness.calibrationPlanCount}/${readiness.itemCount}` : ` · metode ${readiness.methodCount}/${readiness.itemCount}`} · pelaksana {readiness.plannedAnalystCount}/{readiness.itemCount || 0}</p></div>;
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
      render: (row: Row) => <Button size="sm" variant={selected?.id === row.id ? "default" : "outline"} onClick={() => setSelected(row)}><ClipboardCheck size={15} /> Lengkapi KJL</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canPrepare) return <Alert variant="destructive" className="m-6"><AlertDescription>Halaman Verifikasi Kebutuhan KJL hanya dapat digunakan Pemtek PILT dan Superadmin.</AlertDescription></Alert>;

  return <main className="space-y-6 pb-8">
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-violet-50 p-5 shadow-sm sm:p-7">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-violet-800"><FlaskConical size={17} /> Operasional · Retail</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Verifikasi Kebutuhan KJL</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Layanan, jumlah, dan tarif sudah disusun PILT Customer Service. Pemtek memilih metode yang terhubung dengan tarif, memastikan kelompok pengujian dari Mapping Pengujian, dan menetapkan pelaksana sebelum mengirim KJL ke Ketua Kelompok.</p>
      </div>
      <Button type="button" variant="outline" onClick={() => void requirementsQuery.refetch()} disabled={requirementsQuery.isFetching}>
        {requirementsQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang
      </Button>
    </header>

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Antrean verifikasi teknis Pemtek</CardTitle><CardDescription className="mt-1">Tahap ini dimulai setelah PILT CS mengirimkan layanan dan tarif. Perbaikan dari Ketua Kelompok kembali ke Pemtek.</CardDescription></div>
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
          { label: "Layanan dari PILT CS · menunggu Pemtek", value: "MENUNGGU_PEMTEK" },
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

    <Modal
      open={Boolean(selected)}
      onClose={() => setSelected(null)}
      title="Verifikasi Kebutuhan KJL · Pemtek"
      description={selected ? `${selected.nomor_job ?? "Job"} · Order ${selected.nomor_order_pilt ?? "belum tercatat"} · ${selected.nama_pelanggan ?? selected.client?.nama ?? "Klien belum tercatat"}` : undefined}
      size="full"
      contentClassName="!max-h-[94dvh]"
      bodyClassName="space-y-4 bg-muted/20"
      footer={<Button type="button" variant="outline" onClick={() => setSelected(null)}>Tutup</Button>}
    >
      {selected && <>
        <RetailCommercialWorkflow
          key={String(selected.id)}
          mode="pemtek"
          job={selected}
          role={role}
          onChanged={async () => { await requirementsQuery.refetch(); setSelected(null); }}
        />
      </>}
    </Modal>
  </main>;
}
