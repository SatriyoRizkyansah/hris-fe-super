"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, FilePlus2, LockKeyhole } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { InvoiceWorkflowBadge, InvoiceWorkflowProgress } from "@/components/invoice/InvoiceWorkflowStatus";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken, useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { envelopeRows, requestHrisApi, unwrapEnvelope } from "@/lib/hris/api";
import { formatDate, formatRupiah, humanizeStatus, projectStatusLabel, projectStatusTone } from "@/lib/hris/format";

type TerminRow = {
  id: string;
  nomor_termin: number;
  persentase?: number;
  nilai_termin?: number;
  nilai?: number;
  nominal?: number;
  status: string;
  nilai_terbit?: number;
  nilai_dibayar?: number;
  nilai_diajukan?: number;
  sisa_kuota?: number;
  legacy_invoice_mapping_missing?: boolean;
  invoice_block_reason?: string | null;
  invoice_list?: InvoiceSummary[];
  pengajuan_invoice_list?: InvoiceRequestSummary[];
  created_at?: string;
  catatan_keuangan?: string | null;
  divalidasi_keuangan_pada?: string | null;
  dicairkan_pada?: string | null;
  invoice?: { id: string; status: string; nominal: number; nominal_dibayar: number } | null;
  proyek?: {
    id: string;
    no_kontrak: string;
    nama_proyek: string;
    tahun_fiscal: number;
    status_proyek: string;
    nilai_kontrak?: number;
    total_direct_cost?: number;
    total_margin?: number;
    termin_list?: { id: string; nomor_termin: number; persentase: number; nilai_termin: number; status: string; nilai_terbit?: number; nilai_dibayar?: number; nilai_diajukan?: number; sisa_kuota?: number; invoice_list?: InvoiceSummary[]; pengajuan_invoice_list?: InvoiceRequestSummary[] }[];
    job_list?: { id: string; job_proyek_id?: string; nomor_job: string; nama_job?: string | null; nilai_alokasi?: number | null; direct_cost?: number; nilai_ditagihkan?: number; sisa_alokasi?: number; unit_pemilik?: { id?: string; kode_unit?: string; nama_unit?: string } | null }[];
    ro_list?: { id: string; kode_ro: string; nama_ro: string; nilai_rencana: number; total_plafon: number; unit_koordinator?: { nama_unit?: string }; mak?: { kode_mak?: string; nama_mak?: string }; transaksi_list?: { debit: number }[] }[];
  };
};
type InvoiceSummary = {
  id: string;
  nomor_invoice?: string;
  status: string;
  nominal: number;
  nominal_dibayar: number;
    alokasi_job_list?: { nilai_netto: number; job_proyek?: { id?: string; nomor_job?: string; nama_job?: string | null } }[];
};
type InvoiceRequestSummary = {
  id: string;
  status: string;
  mata_uang?: string;
  nilai_netto_idr?: number;
  total_netto_valas?: number;
  nomor_proforma?: string | null;
  proforma_customer_approved?: boolean;
  created_at?: string;
  job_list?: { nilai_netto_idr?: number; nilai_netto_valas?: number; job?: { nomor_job?: string; nama_job?: string | null; unit_pemilik?: { nama_unit?: string } | null } }[];
};
type RetailBillingRow = {
  id: string;
  nomor_job: string;
  nama_pelanggan: string;
  mengikuti_flow_jlt?: boolean;
  ada_sampel?: boolean;
  nomor_lhu?: string | null;
  tanggal_lhu?: string | null;
  bukti_hasil_list?: { jenis_laporan?: string; nomor_laporan?: string; tanggal_laporan?: string }[];
  tanggal_perconto_diterima?: string | null;
  nilai_layanan?: number | string;
  tahun_fiscal?: number;
  unit_pelaksana_id?: string;
  unit_pelaksana?: { nama_unit?: string } | null;
  pengajuan_invoice_list?: InvoiceRequestSummary[];
};
type RetailUnitRow = { id: string; kode_unit: string; nama_unit: string };
type TerminQueueQuery = { query?: string; status?: string; tahun_fiscal?: number; page: number; limit: number };
const ALL = "__all";
const SOURCES = { PROJECT: "project", RETAIL: "retail" } as const;
const statusLabels: Record<string, string> = {
  MENUNGGU_INVOICE: "Menunggu pengajuan DPM",
  MENUNGGU_BILLING: "Menunggu pemeriksaan Billing",
  PERLU_PERBAIKAN: "Perlu perbaikan DPM",
  DITOLAK_KEUANGAN: "Invoice ditolak",
  MENUNGGU_PEMBAYARAN: "Menunggu pembayaran",
  SEBAGIAN_DIBAYAR: "Dibayar sebagian",
  CAIR: "Cair",
};
const statusOptions = Object.keys(statusLabels);

function listRows<T>(value: unknown): T[] {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current as T[];
    if (Array.isArray(current.list)) return current.list as T[];
    current = current.data;
  }
  return [];
}

function responseEnvelope(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current.data) || current.pagination) return current;
    current = current.data;
  }
  return {};
}

export default function TerminQueuePage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(ALL);
  const [year, setYear] = useState(ALL);
  const [source, setSource] = useState<string>(SOURCES.PROJECT);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [retailPage, setRetailPage] = useState(1);
  const [retailPageSize, setRetailPageSize] = useState(10);
  const [retailUnit, setRetailUnit] = useState(ALL);
  const [detail, setDetail] = useState<TerminRow | null>(null);
  const currentUser = useCurrentUser();
  const role = currentUser.data?.role?.toLowerCase() ?? "";
  const canReviewJobInvoice = ["superadmin", "keu_billing"].includes(role);
  const request = use_query({
    tag: "masterProyek",
    method: "terminQueue",
    params: { search, status, year, page, pageSize },
    queryFn: async () => {
      setBrowserToken();
      const endpoint = browserApi.masterProyek.proyekGetTerminQueueControllerGetTerminQueue as unknown as (params: { query: TerminQueueQuery; format: "json" }) => Promise<unknown>;
      return endpoint({
        query: {
          query: search || undefined,
          status: status === ALL ? undefined : status,
          tahun_fiscal: year === ALL ? undefined : Number(year),
          page,
          limit: pageSize,
        },
        format: "json",
      });
    },
  });
  const rows = envelopeRows<TerminRow>(request.data);
  const pagination = unwrapEnvelope<unknown>(request.data).pagination;
  const total = Number(pagination?.total_datas ?? rows.length);
  const totalPages = Number(pagination?.total_pages ?? Math.max(1, Math.ceil(total / pageSize)));
  const projectRows = useMemo(() => {
    const projectKey = (row: TerminRow) => row.proyek?.id ?? `unknown-${row.id}`;
    const latestCreatedAtByProject = new Map<string, number>();
    for (const row of rows) {
      const createdAt = row.created_at ? Date.parse(row.created_at) : 0;
      const timestamp = Number.isFinite(createdAt) ? createdAt : 0;
      const key = projectKey(row);
      latestCreatedAtByProject.set(key, Math.max(latestCreatedAtByProject.get(key) ?? 0, timestamp));
    }
    return [...rows].sort((left, right) => {
      const leftProject = projectKey(left);
      const rightProject = projectKey(right);
      if (leftProject === rightProject) return left.nomor_termin - right.nomor_termin;

      const newestFirst = (latestCreatedAtByProject.get(rightProject) ?? 0) - (latestCreatedAtByProject.get(leftProject) ?? 0);
      if (newestFirst !== 0) return newestFirst;
      return (left.proyek?.nama_proyek ?? "").localeCompare(right.proyek?.nama_proyek ?? "", "id");
    });
  }, [rows]);
  const unitsQuery = use_query({
    tag: "retail",
    method: "retailBillingUnits",
    params: {},
    queryFn: async () => requestHrisApi("/api/retail/units"),
  });
  const retailUnits = listRows<RetailUnitRow>(unitsQuery.data);
  const retailUnitOptions = useMemo(() => retailUnits.map((unit) => ({
    value: unit.id,
    label: [unit.kode_unit, unit.nama_unit].filter(Boolean).join(" · "),
  })), [retailUnits]);
  const retailQuery = use_query({
    tag: "retail",
    method: "retailBillingQueue",
    params: { search, year, page: retailPage, pageSize: retailPageSize, retailUnit },
    queryFn: async () => {
      const query = new URLSearchParams({ status: "SIAP_DITAGIH", page: String(retailPage), limit: String(retailPageSize) });
      if (search.trim()) query.set("query", search.trim());
      if (year !== ALL) query.set("tahun_fiscal", year);
      if (retailUnit !== ALL) query.set("unit_pelaksana_id", retailUnit);
      return requestHrisApi(`/api/retail/jobs?${query.toString()}`);
    },
  });
  const retailRows = listRows<RetailBillingRow>(retailQuery.data);
  const retailPagination = responseEnvelope(retailQuery.data).pagination;
  const retailTotal = Number(retailPagination?.total_datas ?? retailRows.length);
  const retailTotalPages = Number(retailPagination?.total_pages ?? Math.max(1, Math.ceil(retailTotal / retailPageSize)));
  const years = useMemo(() => Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() - i)), []);
  const priorUnpaid = (row: TerminRow) => row.proyek?.termin_list?.find((term) => term.nomor_termin < row.nomor_termin && term.status !== "CAIR");
  return (
    <section className="hris-page space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Penagihan</h1>
        <p className="mt-1 text-sm text-muted-foreground">Termin proyek menjadi kuota penagihan kontrak. DPM mengajukan tagihan untuk tiap Job; Billing menyiapkan draft pajak, validasi berjenjang mengesahkannya sebagai proforma, lalu Billing menerbitkan invoice resmi. Tagihan Retail dikelola terpisah.</p>
      </header>
      <section className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="space-y-5 p-4 sm:p-5">
          <div role="tablist" aria-label="Sumber penagihan" className="inline-flex rounded-lg border bg-muted/40 p-1">
            <button
              id="tab-termin-proyek"
              type="button"
              role="tab"
              aria-selected={source === SOURCES.PROJECT}
              aria-controls="panel-termin-proyek"
              onClick={() => setSource(SOURCES.PROJECT)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${source === SOURCES.PROJECT ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Termin Proyek
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{request.isFetching ? "…" : total}</span>
            </button>
            <button
              id="tab-tagihan-retail"
              type="button"
              role="tab"
              aria-selected={source === SOURCES.RETAIL}
              aria-controls="panel-tagihan-retail"
              onClick={() => setSource(SOURCES.RETAIL)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${source === SOURCES.RETAIL ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Tagihan Retail
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{retailQuery.isFetching ? "…" : retailTotal}</span>
            </button>
          </div>

          {source === SOURCES.PROJECT ? (
            <div id="panel-termin-proyek" role="tabpanel" aria-labelledby="tab-termin-proyek">
              {request.isError ? <EmptyData label="Daftar termin proyek belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void request.refetch()}>Coba lagi</Button>} /> : <DataTable<TerminRow>
                rows={projectRows}
                rowKey={(row) => row.id}
                groupBy={(row) => row.proyek?.id ?? `unknown-${row.id}`}
                groupHeader={(groupRows) => {
                  const project = groupRows[0]?.proyek;
                  const allTerms = project?.termin_list ?? [];
                  const paidTerms = allTerms.length
                    ? allTerms.filter((term) => term.status === "CAIR").length
                    : groupRows.filter((term) => term.status === "CAIR").length;
                  const termCount = allTerms.length || groupRows.length;
                  return (
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
                      <div>
                        <h2 className="font-semibold">{project?.nama_proyek ?? "Proyek tidak diketahui"}</h2>
                        <p className="text-xs text-muted-foreground">{project?.no_kontrak ?? "—"} · TA {project?.tahun_fiscal ?? "—"} · {termCount} termin</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={projectStatusTone(project?.status_proyek)}>{projectStatusLabel(project?.status_proyek)}</StatusBadge>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{paidTerms}/{termCount} cair</span>
                      </div>
                    </header>
                  );
                }}
                remoteSearch
                searchValue={search}
                searchPlaceholder="Cari kode atau nama proyek…"
                onSearchChange={(value) => {
                  setSearch(value);
                  setPage(1);
                  setRetailPage(1);
                }}
                rowsPerPageOptions={[10, 20, 50]}
                filters={[
                  { field: "status", label: "Status tagihan", options: statusOptions.map((value) => ({ value, label: statusLabels[value] })) },
                  { field: "tahun_fiscal", label: "Tahun fiskal", options: years.map((value) => ({ value, label: value })) },
                ]}
                filterValues={{ status, tahun_fiscal: year }}
                onFilterChange={(field, value) => {
                  if (field === "status") setStatus(value);
                  if (field === "tahun_fiscal") {
                    setYear(value);
                    setRetailPage(1);
                  }
                  setPage(1);
                }}
                pagination={{
                  page,
                  pageSize,
                  total,
                  totalPages,
                  onPageChange: setPage,
                  onPageSizeChange: (value) => {
                    setPageSize(value);
                    setPage(1);
                  },
                }}
                emptyMessage={request.isLoading ? "Memuat termin proyek…" : "Tidak ada termin proyek pada filter ini."}
                columns={[
                  {
                    key: "termin",
                    header: "Termin / Persentase",
                    className: "min-w-[11rem] whitespace-nowrap",
                    render: (row) => (
                      <div>
                        <p className="font-medium">Termin {row.nomor_termin}</p>
                        <p className="text-xs text-muted-foreground">{Number(row.persentase ?? 0)}% dari kontrak</p>
                      </div>
                    ),
                  },
                  { key: "nilai", header: "Kuota termin", className: "min-w-[12rem] tabular-nums", render: (row) => <div className="space-y-0.5 whitespace-nowrap"><p>{formatRupiah(row.nilai_termin ?? row.nilai ?? row.nominal ?? 0)}</p><p className="text-xs text-muted-foreground">Terbit {formatRupiah(row.nilai_terbit ?? 0)} - Menunggu Billing {formatRupiah(row.nilai_diajukan ?? 0)}</p><p className="text-xs text-muted-foreground">Sisa belum dialokasikan {formatRupiah(row.sisa_kuota ?? row.nilai_termin ?? 0)} - Dibayar {formatRupiah(row.nilai_dibayar ?? 0)}</p></div> },
                  { key: "tanggal", header: "Terdaftar", className: "min-w-[8rem] whitespace-nowrap", render: (row) => formatDate(row.created_at) },
                  {
                    key: "status",
                    header: "Status",
                    className: "min-w-[10rem]",
                    render: (row) => <InvoiceWorkflowBadge status={row.status}>{statusLabels[row.status] ?? humanizeStatus(row.status)}</InvoiceWorkflowBadge>,
                  },
                  {
                    key: "aksi",
                    header: "Aksi",
                    className: "min-w-[15rem] whitespace-nowrap text-right",
                    render: (row) => {
                      const blocked = priorUnpaid(row);
                      const activeRequests = (row.pengajuan_invoice_list ?? []).filter((request) => ["DIAJUKAN", "PROFORMA_TERBIT"].includes(request.status));
                      const needsCorrection = (row.pengajuan_invoice_list ?? []).some((request) => request.status === "PERLU_PERBAIKAN");
                      return (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => setDetail(row)}>
                            <Eye size={14} /> Rincian
                          </Button>
                          {activeRequests.length > 0 ? (
                            <span className="max-w-40 whitespace-normal text-left text-xs text-muted-foreground">{activeRequests.length} pengajuan Job sedang diproses Billing</span>
                          ) : needsCorrection ? (
                            <span className="max-w-40 whitespace-normal text-left text-xs text-amber-700">Ada pengajuan yang perlu diperbaiki DPM</span>
                          ) : blocked && Number(row.sisa_kuota ?? 0) > 0 ? (
                            <span className="max-w-28 whitespace-normal text-left text-xs text-muted-foreground">Menunggu Termin {blocked.nomor_termin} cair</span>
                          ) : Number(row.sisa_kuota ?? 0) > 0 ? (
                            <span className="max-w-40 whitespace-normal text-left text-xs text-muted-foreground">Menunggu pengajuan invoice dari DPM</span>
                          ) : null}
                          {row.legacy_invoice_mapping_missing && (
                            <span className="flex max-w-44 items-start gap-1 whitespace-normal text-left text-xs text-amber-700" title="Invoice proyek lama harus ditinjau dan dipetakan ke Job sebelum invoice baru dapat diterbitkan.">
                              <LockKeyhole size={13} className="mt-0.5 shrink-0" /> Invoice lama perlu dipetakan ke Job
                            </span>
                          )}
                        </div>
                      );
                    },
                  },
                ]}
              />}
            </div>
          ) : (
            <div id="panel-tagihan-retail" role="tabpanel" aria-labelledby="tab-tagihan-retail">
              {unitsQuery.isError && <EmptyData className="mb-3 min-h-0 border-0 p-3 [&_.empty-pyramid]:hidden" label="Daftar unit pelaksana belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void unitsQuery.refetch()}>Coba lagi</Button>} />}
              <p className="mb-3 text-sm text-muted-foreground">Order retail tampil setelah LHU/LHS melewati checkpoint dan review teknis final yang aktif, lalu Job siap ditagih.</p>
              {retailQuery.isError ? <EmptyData label="Daftar tagihan retail belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void retailQuery.refetch()}>Coba lagi</Button>} /> : <DataTable<RetailBillingRow>
                title="Tagihan layanan retail"
                rows={retailRows}
                rowKey={(row) => row.id}
                remoteSearch
                searchValue={search}
                searchPlaceholder="Cari nomor job, klien, atau nomor hasil…"
                onSearchChange={(value) => {
                  setSearch(value);
                  setRetailPage(1);
                  setPage(1);
                }}
                rowsPerPageOptions={[10, 20, 50]}
                filters={[
                  { field: "tahun_fiscal", label: "Tahun fiskal", options: years.map((value) => ({ value, label: value })) },
                  { field: "unit_pelaksana_id", label: "Unit pelaksana", options: retailUnitOptions },
                ]}
                filterValues={{ tahun_fiscal: year, unit_pelaksana_id: retailUnit }}
                onFilterChange={(field, value) => {
                  if (field === "tahun_fiscal") {
                    setYear(value);
                    setPage(1);
                  }
                  if (field === "unit_pelaksana_id") setRetailUnit(value);
                  setRetailPage(1);
                }}
                pagination={{
                  page: retailPage,
                  pageSize: retailPageSize,
                  total: retailTotal,
                  totalPages: retailTotalPages,
                  onPageChange: setRetailPage,
                  onPageSizeChange: (value) => {
                    setRetailPageSize(value);
                    setRetailPage(1);
                  },
                }}
                emptyMessage={retailQuery.isLoading ? "Memuat order retail…" : "Tidak ada order retail yang siap ditagih."}
                columns={[
                  {
                    key: "order",
                    header: "Order / Klien",
                    className: "min-w-[14rem]",
                    render: (job) => (
                      <div>
                        <p className="font-medium">{job.nomor_job}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{job.nama_pelanggan}</p>
                      </div>
                    ),
                  },
                  {
                    key: "lhu",
                    header: "LHU / LHS · Unit",
                    className: "min-w-[14rem]",
                    render: (job) => (
                      <div>
                        <p>{job.ada_sampel === false ? "LHS" : "LHU"} {job.bukti_hasil_list?.[0]?.nomor_laporan || job.nomor_lhu || "—"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{job.unit_pelaksana?.nama_unit ?? "Unit belum tersedia"}</p>
                      </div>
                    ),
                  },
                  { key: "nominal", header: "Nilai tagihan", className: "min-w-[10rem] whitespace-nowrap tabular-nums", render: (job) => formatRupiah(job.nilai_layanan ?? 0) },
                  {
                    key: "siap_ditagih",
                    header: "Siap ditagih",
                    className: "min-w-[10rem]",
                    render: (job) => (
                      <div>
                        <StatusBadge status="warn">Siap ditagih</StatusBadge>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDate(job.bukti_hasil_list?.[0]?.tanggal_laporan ?? job.tanggal_lhu ?? job.tanggal_perconto_diterima)}</p>
                      </div>
                    ),
                  },
                  {
                    key: "aksi",
                    header: "Aksi",
                    className: "min-w-[15rem] whitespace-nowrap text-right",
                    render: (job) => (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" render={<Link href={`/dashboard/retail/${encodeURIComponent(job.id)}`} />}>
                          <Eye size={14} /> Rincian
                        </Button>
                        {job.mengikuti_flow_jlt ? (
                          (() => {
                            const request = Array.isArray(job.pengajuan_invoice_list) ? job.pengajuan_invoice_list[0] : null;
                            const canReview = request && ["DIAJUKAN", "PROFORMA_TERBIT"].includes(String(request.status));
                            return canReview ? (
                              <Button size="sm" render={<Link href={`/dashboard/invoice?reviewRetailRequestId=${encodeURIComponent(String(request.id))}`} />}>
                                <FilePlus2 size={14} /> Tinjau proforma
                              </Button>
                            ) : (
                              <span className="self-center text-xs text-muted-foreground">
                                {request?.status === "PERLU_PERBAIKAN" ? "Menunggu perbaikan PJU Admin" : "Menunggu pengajuan PJU Admin"}
                              </span>
                            );
                          })()
                        ) : (
                          <Button size="sm" render={<Link href={`/dashboard/invoice?createRetail=1&retailJobId=${encodeURIComponent(job.id)}`} />}>
                            <FilePlus2 size={14} /> Terbitkan Invoice
                          </Button>
                        )}
                      </div>
                    ),
                  },
                ]}
              />}
            </div>
          )}
        </div>
      </section>
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Rincian termin" size="lg">
        {detail &&
          (() => {
            const project = detail.proyek;
            const blocked = priorUnpaid(detail);
            return (
              <div className="space-y-5">
                <section className="rounded-lg border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">{project?.nama_proyek ?? "Proyek"}</h3>
                      <p className="text-sm text-muted-foreground">
                        {project?.no_kontrak} · Tahun fiskal {project?.tahun_fiscal}
                      </p>
                    </div>
                    <InvoiceWorkflowBadge status={detail.status}>{statusLabels[detail.status] ?? humanizeStatus(detail.status)}</InvoiceWorkflowBadge>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Nilai kontrak proyek</p>
                      <p className="font-semibold">{formatRupiah(project?.nilai_kontrak)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Direct cost</p>
                      <p className="font-semibold">{formatRupiah(project?.total_direct_cost)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Margin proyek</p>
                      <p className="font-semibold">{formatRupiah(project?.total_margin)}</p>
                    </div>
                  </div>
                </section>
                {detail.legacy_invoice_mapping_missing && (
                  <Alert>
                    <LockKeyhole className="h-4 w-4" />
                    <AlertTitle>Invoice lama belum dipetakan ke Job</AlertTitle>
                    <AlertDescription>
                      Tagihan proyek baru ditahan sampai administrator meninjau dan menetapkan Job untuk invoice lama. Sistem tidak menebak pembagian nilainya.
                    </AlertDescription>
                  </Alert>
                )}
                <section>
                  <h3 className="mb-2 font-semibold">Rincian termin dan urutan pencairan</h3>
                  <div className="space-y-2">
                    {(project?.termin_list ?? []).map((term) => (
                      <article key={term.id} className={`space-y-3 rounded-lg border p-3 ${term.id === detail.id ? "border-primary bg-primary/5" : ""}`}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-medium">Termin {term.nomor_termin} · {term.persentase}% dari kontrak</p>
                            <p className="text-sm font-semibold tabular-nums">Kuota {formatRupiah(term.nilai_termin)}</p>
                          </div>
                    <InvoiceWorkflowBadge status={term.status}>{statusLabels[term.status] ?? humanizeStatus(term.status)}</InvoiceWorkflowBadge>
                        </div>
                        <div className="grid gap-2 rounded-md bg-background/80 p-3 text-sm sm:grid-cols-3">
                          <div><p className="text-xs text-muted-foreground">Invoice diterbitkan</p><p className="mt-0.5 font-medium tabular-nums">{formatRupiah(term.nilai_terbit ?? 0)}</p></div>
                          <div><p className="text-xs text-muted-foreground">Sisa kuota untuk invoice</p><p className="mt-0.5 font-medium tabular-nums">{formatRupiah(term.sisa_kuota ?? term.nilai_termin)}</p></div>
                          <div><p className="text-xs text-muted-foreground">Penerimaan tervalidasi</p><p className="mt-0.5 font-medium tabular-nums">{formatRupiah(term.nilai_dibayar ?? 0)}</p></div>
                        </div>
                        {term.pengajuan_invoice_list?.length ? (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pengajuan invoice dari DPM</p>
                            {term.pengajuan_invoice_list.map((request) => (
                              <div key={request.id} className="rounded-md border bg-background p-3">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                      {request.job_list?.map((line) => `${line.job?.nomor_job ?? "Job"} · ${line.job?.nama_job ?? "Tanpa nama"}`).join(", ") || "Pengajuan Job"}
                                    </p>
                                    {request.job_list?.map((line, index) => (
                                      <p key={`${request.id}-job-${index}`} className="text-xs text-muted-foreground">{line.job?.unit_pemilik?.nama_unit ?? "DPM belum ditentukan"}</p>
                                    ))}
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {request.nomor_proforma ? `Proforma ${request.nomor_proforma} · ` : ""}
                                      Diajukan {formatDate(request.created_at)}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center justify-end gap-2">
                                    <strong className="whitespace-nowrap text-sm tabular-nums">
                                      {request.mata_uang === "USD"
                                        ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Number(request.total_netto_valas ?? 0))
                                        : formatRupiah(request.nilai_netto_idr ?? 0)}
                                    </strong>
                                    <InvoiceWorkflowBadge status={request.status}>{statusLabels[request.status] ?? humanizeStatus(request.status)}</InvoiceWorkflowBadge>
                                    {canReviewJobInvoice && ["DIAJUKAN", "PROFORMA_TERBIT"].includes(request.status) && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        render={<Link href={`/dashboard/invoice?reviewRequestId=${encodeURIComponent(request.id)}`} />}
                                      >
                                        <Eye size={14} /> Tinjau di Billing
                                      </Button>
                                    )}
                                  </div>
                                </div>
                                <div className="mt-3">
                                  <InvoiceWorkflowProgress status={request.status} proformaCustomerApproved={request.proforma_customer_approved === true} compact />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">Belum ada pengajuan invoice DPM pada termin ini.</p>
                        )}
                        {term.invoice_list?.length ? (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Invoice pada termin ini</p>
                            {term.invoice_list.map((invoice) => (
                              <div key={invoice.id} className="rounded-md border bg-background p-3">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="break-all text-sm font-medium">{invoice.nomor_invoice || "Invoice tanpa nomor"}</p>
                                    <p className="text-xs text-muted-foreground">Tagihan {formatRupiah(invoice.nominal)} · Dibayar {formatRupiah(invoice.nominal_dibayar)}</p>
                                  </div>
                                  <StatusBadge status={projectStatusTone(invoice.status)}>{statusLabels[invoice.status] ?? humanizeStatus(invoice.status)}</StatusBadge>
                                </div>
                                {invoice.alokasi_job_list?.length ? (
                                  <div className="mt-2 border-t pt-2">
                                    <p className="mb-1 text-xs text-muted-foreground">Nilai netto invoice dialokasikan ke Job</p>
                                    <div className="space-y-1">
                                      {invoice.alokasi_job_list.map((allocation, allocationIndex) => (
                                        <div key={`${invoice.id}-${allocationIndex}`} className="flex flex-wrap justify-between gap-2 text-xs">
                                          <span>{allocation.job_proyek?.nomor_job ?? "Job"} · {allocation.job_proyek?.nama_job ?? "Tanpa nama"}</span>
                                          <strong className="tabular-nums">{formatRupiah(allocation.nilai_netto)}</strong>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : <p className="text-xs text-muted-foreground">Belum ada invoice yang diterbitkan untuk termin ini.</p>}
                      </article>
                    ))}
                  </div>
                  {blocked ? (
                    <Alert className="mt-3 border-amber-300 bg-amber-50 text-amber-950">
                      <LockKeyhole size={16} />
                      <AlertTitle>Tertahan urutan termin</AlertTitle>
                      <AlertDescription>
                        Termin {blocked.nomor_termin} masih {statusLabels[blocked.status] ?? humanizeStatus(blocked.status)}. Invoice Termin {detail.nomor_termin} baru dapat diajukan setelah termin sebelumnya cair.
                      </AlertDescription>
                    </Alert>
                  ) : null}
                </section>
                {project?.job_list?.length ? (
                  <section>
                    <h3 className="mb-2 font-semibold">Alokasi nilai per Job</h3>
                    <div className="space-y-2">
                      {project.job_list.map((job) => (
                        <div key={job.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,minmax(8rem,auto))] sm:items-center">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{job.nomor_job} · {job.nama_job || "Job belum diberi nama"}</p>
                            <p className="truncate text-xs text-muted-foreground">{job.unit_pemilik?.nama_unit ?? "DPM belum ditentukan"}</p>
                          </div>
                          <div><p className="text-xs text-muted-foreground">Nilai Job</p><p className="text-sm font-medium tabular-nums">{formatRupiah(job.nilai_alokasi)}</p></div>
                          <div><p className="text-xs text-muted-foreground">Sudah ditagihkan</p><p className="text-sm font-medium tabular-nums">{formatRupiah(job.nilai_ditagihkan ?? 0)}</p></div>
                          <div><p className="text-xs text-muted-foreground">Sisa alokasi Job</p><p className="text-sm font-medium tabular-nums">{formatRupiah(job.sisa_alokasi ?? 0)}</p></div>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}
                <Alert className="border-sky-200 bg-sky-50/70 text-sky-950">
                  <AlertTitle>Alur invoice proyek</AlertTitle>
                  <AlertDescription>
                    Termin adalah batas total tagihan dalam kontrak, bukan invoice yang diterbitkan otomatis. DPM mengajukan tagihan per Job dengan memilih termin yang masih memiliki kuota. Billing menyiapkan draft pajak; setelah Penguji, Subkoordinator Keuangan, dan Kepala Bagian Umum menyetujuinya, sistem otomatis mengesahkan draft yang sama sebagai proforma. Billing kemudian menerbitkan invoice resmi, dan Bendahara Penerimaan mencatat pembayaran. Termin dinyatakan cair setelah kuotanya tertagih dan penerimaannya tervalidasi.
                  </AlertDescription>
                </Alert>
                {project?.ro_list?.length ? (
                  <section>
                    <h3 className="mb-2 font-semibold">Rencana RO proyek</h3>
                    <div className="space-y-2">
                      {project.ro_list.map((ro) => (
                        <div key={ro.id} className="flex flex-wrap justify-between gap-3 rounded-lg border p-3">
                          <div>
                            <p className="font-medium">{ro.nama_ro}</p>
                            <p className="text-xs text-muted-foreground">
                              {ro.kode_ro} · {ro.unit_koordinator?.nama_unit ?? "Unit—"} · MAK {ro.mak?.kode_mak ?? "—"} {ro.mak?.nama_mak ?? ""}
                            </p>
                          </div>
                          <p className="text-sm">
                            Rencana <strong>{formatRupiah(ro.nilai_rencana)}</strong>
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Diajukan {formatDate(detail.created_at)}
                  {detail.divalidasi_keuangan_pada ? ` · Divalidasi ${formatDate(detail.divalidasi_keuangan_pada)}` : ""}
                  {detail.dicairkan_pada ? ` · Dicairkan ${formatDate(detail.dicairkan_pada)}` : ""}
                </p>
              </div>
            );
          })()}
      </Modal>
    </section>
  );
}
