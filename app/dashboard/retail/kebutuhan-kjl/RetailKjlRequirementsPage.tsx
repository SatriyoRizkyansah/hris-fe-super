"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Eye, FlaskConical, LoaderCircle, RefreshCw, Users } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { kjlAnalystTasks, kjlLineGroup, kjlLineMappings, kjlLineMethod, kjlReadiness } from "@/components/retail/kjl-readiness";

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

function displayDate(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

const validationLabels: Record<string, string> = {
  MENUNGGU_PEMTEK: "Menunggu Pemtek",
  MENUNGGU_KETUA_KELOMPOK: "Menunggu validasi Ketua Kelompok",
  PERLU_PERBAIKAN: "Perlu perbaikan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
  SUBKONTRAK: "Subkontrak",
  LEGACY: "Data lama",
};

function validationTone(value: unknown): "ok" | "warn" | "danger" | "neutral" {
  if (value === "DISETUJUI") return "ok";
  if (value === "PERLU_PERBAIKAN" || value === "MENUNGGU_KETUA_KELOMPOK" || value === "MENUNGGU_PEMTEK") return "warn";
  if (value === "DITOLAK") return "danger";
  return "neutral";
}

export default function RetailKjlRequirementsPage() {
  const user = useCurrentUser();
  const canView = user.data?.canViewRetail === true;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detail, setDetail] = useState<Row | null>(null);
  const deferredSearch = useDeferredValue(search.trim());

  const requirementsQuery = use_query({
    tag: "retail",
    method: "retailKjlRequirements",
    params: { page, limit: pageSize, query: deferredSearch, status_validasi_teknis: statusFilter },
    enabled: canView,
    queryFn: async ({ page: currentPage, limit, query, status_validasi_teknis }) => {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(limit) });
      if (query) params.set("query", query);
      if (status_validasi_teknis && status_validasi_teknis !== "__all") params.set("status_validasi_teknis", String(status_validasi_teknis));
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
      className: "min-w-[12rem]",
      render: (row: Row) => <div><p className="text-xs font-medium text-sky-800">Order {row.nomor_order_pilt ?? "—"}</p><p className="mt-0.5 font-semibold">{row.nomor_job}</p><p className="mt-1 text-xs text-muted-foreground">{row.nama_pekerjaan || "Nama pekerjaan belum ditetapkan"} · {displayDate(row.tanggal_permohonan)}</p></div>,
    },
    {
      key: "client_unit",
      header: "KLIEN / UNIT",
      className: "min-w-[12rem]",
      render: (row: Row) => <div><p className="font-medium">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p></div>,
    },
    {
      key: "specification",
      header: "SPESIFIKASI KJL",
      className: "min-w-[16rem] max-w-[24rem]",
      render: (row: Row) => { const readiness = kjlReadiness(row); const firstLine = row.rincian_layanan?.[0]; return <div><p className="line-clamp-2 font-medium">{firstLine?.nama_layanan ?? "Belum ada rincian layanan"}</p><p className="mt-1 text-xs text-muted-foreground">{readiness.itemCount} rincian · metode {readiness.methodCount}/{readiness.itemCount || 0}</p>{firstLine && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{kjlLineMethod(firstLine) || "Metode belum dicatat"}</p>}</div>; },
    },
    {
      key: "readiness",
      header: "KESIAPAN",
      className: "min-w-[14rem] max-w-[20rem]",
      render: (row: Row) => { const readiness = kjlReadiness(row); return <div><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge>{readiness.missing.length ? <p className="mt-1.5 text-xs leading-relaxed text-amber-800">{readiness.missing[0]}</p> : <p className="mt-1.5 text-xs text-muted-foreground">Kelompok dan metode tercatat.</p>}</div>; },
    },
    {
      key: "analysts",
      header: "PELAKSANA ANALISIS",
      className: "min-w-[13rem] max-w-[18rem]",
      render: (row: Row) => { const planned = [...new Set((row.rincian_layanan ?? []).flatMap((line: Row) => (line.analis_list ?? []).map((entry: Row) => entry.analis?.nama).filter(Boolean)))]; return <div><p className="font-medium">{planned.length ? `${planned.length} analis rencana` : "Belum ditetapkan"}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{planned.join(", ") || "Pemtek memilih pelaksana pada KJL."}</p></div>; },
    },
    {
      key: "status",
      header: "STATUS KJL",
      className: "min-w-[12rem]",
      render: (row: Row) => <StatusBadge status={validationTone(row.status_validasi_teknis)}>{validationLabels[String(row.status_validasi_teknis)] ?? String(row.status_validasi_teknis ?? "Belum ditetapkan").replaceAll("_", " ")}</StatusBadge>,
    },
    {
      key: "action",
      header: "AKSI",
      className: "min-w-[9rem] text-right",
      render: (row: Row) => <Button size="sm" variant="outline" onClick={() => setDetail(row)}><Eye size={15} /> Detail KJL</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canView) return <Alert variant="destructive" className="m-6"><AlertDescription>Akun ini tidak memiliki akses untuk melihat kebutuhan KJL Retail.</AlertDescription></Alert>;

  const readiness = detail ? kjlReadiness(detail) : null;
  const detailTasks = detail ? kjlAnalystTasks(detail) : [];

  return <main className="space-y-6 pb-8">
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-sky-50 p-5 shadow-sm sm:p-7">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-sky-800"><ClipboardList size={17} /> Operasional · Retail</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Kebutuhan KJL</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Periksa ruang lingkup dan spesifikasi setiap KJL: analisis, kelompok/unit, metode uji, serta penugasan analis yang sudah tercatat.</p>
      </div>
      <Button type="button" variant="outline" onClick={() => void requirementsQuery.refetch()} disabled={requirementsQuery.isFetching}>
        {requirementsQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang
      </Button>
    </header>

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Daftar kebutuhan dan spesifikasi</CardTitle><CardDescription className="mt-1">KJL menyimpan metode, kandidat produk/sifat uji dari Mapping Pengujian, serta rencana analis. Tugas aktual tetap dicatat pada pelaksanaan teknis.</CardDescription></div>
        <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{total} KJL</span>
      </CardHeader>
      <CardContent className="p-5">
        {requirementsQuery.isError ? <EmptyData label={apiErrorMessage(requirementsQuery.error, "Daftar kebutuhan KJL belum dapat dimuat.")} action={<Button variant="outline" size="sm" onClick={() => void requirementsQuery.refetch()}>Coba lagi</Button>} /> : requirementsQuery.isLoading ? <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat kebutuhan KJL...</div> : <DataTable
          rows={rows}
          rowKey={(row, index) => String(row.id ?? index)}
          columns={columns}
          remoteSearch
          searchValue={search}
          onSearchChange={(value) => { setSearch(value); setPage(1); }}
          searchPlaceholder="Cari nomor order, Job, klien, atau nama analisis"
          filters={[{ field: "status_validasi_teknis", label: "Status KJL", options: [
            { label: "Semua status", value: "__all" },
            { label: "Menunggu Pemtek", value: "MENUNGGU_PEMTEK" },
            { label: "Menunggu validasi Ketua", value: "MENUNGGU_KETUA_KELOMPOK" },
            { label: "Disetujui", value: "DISETUJUI" },
            { label: "Perlu perbaikan", value: "PERLU_PERBAIKAN" },
            { label: "Ditolak", value: "DITOLAK" },
            { label: "Subkontrak", value: "SUBKONTRAK" },
          ] }]}
          filterValues={{ status_validasi_teknis: statusFilter }}
          onFilterChange={(_field, value) => { setStatusFilter(value); setPage(1); }}
          emptyMessage="Belum ada permohonan KJL pada alur ini."
          tableClassName="min-w-[92rem]"
          pagination={{ page, pageSize, total, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
        />}
      </CardContent>
    </Card>

    <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Spesifikasi KJL · ${detail?.nomor_job ?? ""}`} description="Ruang lingkup, metode uji, kandidat produk/sifat uji, dan analis rencana." size="xl" bodyClassName="space-y-4">
      {detail && readiness ? <>
        <ModalSection title="Identitas permohonan" description="Informasi order yang menaungi kebutuhan KJL ini.">
          <ModalDetailGrid>
            <ModalDetailItem label="Nomor order" value={detail.nomor_order_pilt} />
            <ModalDetailItem label="Nomor Job" value={detail.nomor_job} />
            <ModalDetailItem label="Klien" value={detail.nama_pelanggan ?? detail.client?.nama} />
            <ModalDetailItem label="Unit pelaksana" value={detail.unit_pelaksana?.nama_unit} />
            <ModalDetailItem label="Jenis pekerjaan" value={String(detail.kategori_job ?? "Belum ditentukan").replaceAll("_", " ")} />
            <ModalDetailItem label="Tanggal permohonan" value={displayDate(detail.tanggal_permohonan)} />
          </ModalDetailGrid>
        </ModalSection>

        <ModalSection title="Kesiapan KJL" description="Periksa ruang lingkup, metode, produk/sifat uji, dan analis yang ditetapkan Pemtek sebelum KJL ditinjau.">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3"><span><strong>{readiness.itemCount}</strong> rincian · kelompok {readiness.groupCount}/{readiness.itemCount} · metode {readiness.methodCount}/{readiness.itemCount}</span><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge></div>
            {readiness.missing.length ? <ul className="list-inside list-disc space-y-1 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm text-amber-900">{readiness.missing.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-sm text-emerald-900">Metode, kelompok/unit, mapping produk/sifat uji, dan pelaksana rencana sudah tercatat untuk rincian yang memerlukan sampel.</p>}
          </div>
        </ModalSection>

        <ModalSection title="Spesifikasi dan metode" description="Rincian tarif, kelompok/unit, produk dan sifat uji yang akan diterima, metode, serta analis rencana.">
          {detail.rincian_layanan?.length ? <div className="divide-y rounded-xl border">{detail.rincian_layanan.map((line: Row, index: number) => {
            const mappings = kjlLineMappings(line);
            return <article key={line.id ?? index} className="space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{index + 1}. {line.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan} · {formatRupiah(line.tarif)} / unit</p></div><strong className="shrink-0 text-sm tabular-nums">{formatRupiah(line.subtotal)}</strong></div>
              <dl className="grid gap-2 rounded-lg bg-muted/30 p-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">Analisis / parameter</dt><dd className="mt-0.5">{line.parameter_uji || line.tarif_master?.parameter_uji || line.nama_layanan || "Belum dicatat"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Metode uji</dt><dd className="mt-0.5">{kjlLineMethod(line) || "Belum dicatat"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Kelompok / unit pelaksana</dt><dd className="mt-0.5">{kjlLineGroup(line) || "Belum dipetakan"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Produk / sifat uji yang cocok</dt><dd className="mt-0.5">{mappings.length ? mappings.map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ") : "Belum ada mapping aktif untuk metode ini"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Pelaksana rencana</dt><dd className="mt-0.5">{line.analis_list?.length ? line.analis_list.map((entry: Row) => entry.analis?.nama).filter(Boolean).join(", ") : "Belum ditetapkan"}</dd></div>
              </dl>
            </article>;
          })}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Rincian analisis belum dikirim oleh Pemtek.</p>}
        </ModalSection>

        <ModalSection title="Pelaksanaan teknis" description="Pemtek menetapkan analis rencana di KJL. Tugas aktual tetap dicatat saat pembagian pekerjaan teknis.">
          {detail.rincian_layanan?.some((line: Row) => line.analis_list?.length) && <div className="divide-y rounded-lg border">{detail.rincian_layanan.filter((line: Row) => line.analis_list?.length).map((line: Row) => <div key={line.id} className="flex flex-wrap items-start justify-between gap-2 p-3 text-sm"><span><strong>{line.nama_layanan}</strong><span className="block text-xs text-muted-foreground">{line.parameter_uji || "Analisis belum dicatat"} · {kjlLineMethod(line) || "Metode belum dicatat"}</span></span><span className="text-right font-medium">{line.analis_list.map((entry: Row) => entry.analis?.nama).filter(Boolean).join(", ")}</span></div>)}</div>}
          {detailTasks.length ? <div className="divide-y rounded-xl border">{detailTasks.map((task: Row) => <div key={task.id} className="flex flex-wrap items-start justify-between gap-3 p-3 text-sm"><div><p className="font-medium">{task.nama_tugas}</p><p className="mt-1 text-xs text-muted-foreground">{task.parameter_uji ? `Analisis: ${task.parameter_uji} · ` : ""}Metode: {task.metode_uji_master?.nama || task.metode_uji || "Belum dicatat"} · Status: {String(task.status ?? "-").replaceAll("_", " ")}</p></div><span className="inline-flex items-center gap-1.5 font-medium"><Users size={14} />{task.analis?.nama ?? "Belum ditugaskan"}</span></div>)}</div> : <div className="flex items-start gap-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground"><FlaskConical size={17} className="mt-0.5 shrink-0" /><p>Tugas aktual dibuat pada tahap pembagian pekerjaan teknis. Daftar analis rencana dari KJL tampil di atas.</p></div>}
        </ModalSection>
        <div className="flex justify-end"><Link href={`/dashboard/retail/${encodeURIComponent(String(detail.id))}`} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><Eye size={15} /> Buka detail Job</Link></div>
      </> : null}
    </Modal>
  </main>;
}
