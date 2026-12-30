"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, Banknote, Check, ClipboardCheck, Eye, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/modal/Modal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DataTable } from "@/components/table/DataTable";
import { requestHrisApi, bodyData, apiErrorMessage } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { BillingIdentityCell } from "@/components/invoice/BillingIdentityCell";
import { checkpointRoleLabel, InvoiceReviewTimeline, PROFORMA_REVIEW_STAGES, BILLING_REVIEW_STAGES, INVOICE_REVIEW_STAGES, PAYMENT_REVIEW_STAGES, type InvoiceCheckpointItem } from "@/components/invoice/InvoiceReviewTimeline";

type Row = {
  id: string;
  status: "MENUNGGU" | "DISETUJUI" | "DIKEMBALIKAN";
  tahap: string;
  label_tahap: string;
  sumber_jenis: string;
  sumber_id: string;
  created_at: string;
  file_bukti?: string | null;
  alur_checkpoint_list?: InvoiceCheckpointItem[];
  sumber?: {
    nomor_job_list?: string[];
    nomor_kjl?: string | null;
    judul?: string;
    referensi?: string;
    pelanggan?: string;
    nilai?: number | null;
    nilai_dibayar?: number | null;
    nilai_sisa?: number | null;
    mata_uang?: string;
    kontrak?: {
      nama?: string | null;
      nomor?: string | null;
      nilai_idr?: number | null;
      nilai_valas?: number | null;
      mata_uang?: string;
      tanggal_mulai?: string | null;
      tanggal_selesai?: string | null;
    } | null;
    termin?: {
      nomor: number;
      nilai: number;
      persentase?: number | null;
      jatuh_tempo?: string | null;
    } | null;
    status_invoice?: string;
    status_faktur_pajak?: string;
    nsfp?: string | null;
    nomor_kontrak?: string | null;
    proforma?: {
      nomor?: string | null;
      diterbitkan_pada?: string | null;
      tarif_ppn?: number;
      nilai_netto_idr?: number | null;
      dpp_idr?: number | null;
      ppn_idr?: number | null;
      bruto_idr?: number | null;
      dpp_valas?: number | null;
      ppn_valas?: number | null;
      bruto_valas?: number | null;
      mata_uang?: string;
      nilai_netto_valas?: number | null;
      kurs_pajak?: number | null;
    } | null;
    dokumen?: { label: string; path: string }[];
    penerimaan?: { label: string; tanggal: string; referensi?: string | null; nominal: number; nominal_teralokasi?: number; mata_uang?: string; nominal_valas?: number | null; nominal_teralokasi_valas?: number | null; file_bukti?: string | null; nama_pengirim?: string | null; nomor_invoice?: string | null }[];
    penerimaan_kontrak?: { label: string; tanggal: string; referensi?: string | null; nominal: number; nominal_teralokasi?: number; mata_uang?: string; nominal_valas?: number | null; nominal_teralokasi_valas?: number | null; file_bukti?: string | null; nama_pengirim?: string | null; nomor_invoice?: string | null }[];
  };
};
type Decision = "DISETUJUI" | "DIKEMBALIKAN";
type StatusFilter = "MENUNGGU" | "DISETUJUI" | "DIKEMBALIKAN" | "SEMUA";
type TableRow = Row & {
  table_tahap: string;
  table_judul: string;
  table_pelanggan: string;
  table_nilai: string;
  table_tanggal: string;
};

const RETURNABLE = new Set(["PROFORMA_PENGUJI", "PROFORMA_SUBKOOR", "PROFORMA_VIP", "INVOICE_SUBKOOR", "INVOICE_VIP"]);
const uploadedFileUrl = (path: string) => {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
};
const formatMoney = (value: number, currency = "IDR") => currency === "USD"
  ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
  : formatRupiah(value);
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};
const stagesFor = (row: Row) => row.tahap.startsWith("PROFORMA")
  ? PROFORMA_REVIEW_STAGES
  : row.tahap === "DOKUMEN_PNBP"
    ? BILLING_REVIEW_STAGES
    : row.tahap.startsWith("INVOICE_")
      ? INVOICE_REVIEW_STAGES
      : PAYMENT_REVIEW_STAGES;

function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0 border-l-2 border-slate-200 py-0.5 pl-3"><p className="text-xs text-muted-foreground">{label}</p><div className="mt-1 break-words text-sm font-medium">{children}</div></div>;
}

export function InvoiceCheckpointQueue({
  stageFilter,
  initialStatusFilter = "SEMUA",
  title = "Validasi Proforma, Invoice & Pembayaran",
  description = "Daftar menampilkan tahap yang menjadi kewenangan Anda, termasuk keputusan sebelumnya. Buka detail untuk memeriksa nilai, dokumen, dan riwayat persetujuan.",
}: {
  stageFilter?: string[];
  initialStatusFilter?: StatusFilter;
  title?: string;
  description?: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [detailTarget, setDetailTarget] = useState<Row | null>(null);
  const [target, setTarget] = useState<Row | null>(null);
  const [decision, setDecision] = useState<Decision>("DISETUJUI");
  const [note, setNote] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await requestHrisApi(`/api/keuangan/invoice-checkpoint?status=${statusFilter}`);
      setRows((bodyData<Row[]>(response) ?? []) as Row[]);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Antrean verifikasi belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openDecision(row: Row) {
    setTarget(row);
    setDecision("DISETUJUI");
    setNote("");
    setEvidenceFile(null);
    setError("");
  }

  async function submitDecision() {
    if (!target) return;
    if (decision === "DIKEMBALIKAN" && !note.trim()) {
      setError("Catatan perbaikan wajib diisi.");
      return;
    }
    if (evidenceFile && evidenceFile.size > 10 * 1024 * 1024) {
      setError("Lampiran konfirmasi maksimal 10 MB.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const form = new FormData();
      form.append("keputusan", decision);
      if (note.trim()) form.append("catatan", note.trim());
      if (evidenceFile) form.append("file", evidenceFile);
      await requestHrisApi(`/api/keuangan/invoice-checkpoint/${target.id}`, {
        method: "PATCH",
        body: form,
      });
      setTarget(null);
      await load();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Verifikasi gagal disimpan."));
    } finally {
      setSaving(false);
    }
  }

  const filteredRows = stageFilter ? rows.filter((row) => stageFilter.includes(row.tahap)) : rows;
  const tableRows: TableRow[] = filteredRows.map((row) => ({
    ...row,
    table_tahap: `${row.label_tahap} ${row.sumber_jenis.replaceAll("_", " ")}`,
    table_judul: [row.sumber?.judul, ...(row.sumber?.nomor_job_list ?? []), row.sumber?.nomor_kjl, row.sumber?.pelanggan].filter(Boolean).join(" "),
    table_pelanggan: `${row.sumber?.pelanggan ?? "—"} ${row.sumber?.referensi ?? "—"}`,
    table_nilai: row.sumber?.nilai == null ? "—" : formatMoney(row.sumber.nilai, row.sumber.mata_uang),
    table_tanggal: formatDate(row.created_at),
  }));
  const pendingCount = filteredRows.filter((row) => row.status === "MENUNGGU").length;
  const approvedCount = filteredRows.filter((row) => row.status === "DISETUJUI").length;
  const returnedCount = filteredRows.filter((row) => row.status === "DIKEMBALIKAN").length;

  const columns = [
    {
      key: "table_judul",
      header: "Pekerjaan / Pelanggan",
      render: (row: TableRow) => <BillingIdentityCell name={row.sumber_jenis === "INVOICE" ? row.sumber?.kontrak?.nama : row.sumber?.judul} customer={row.sumber?.pelanggan} jobs={row.sumber?.nomor_job_list} kjl={row.sumber?.nomor_kjl} />,
    },
    {
      key: "table_pelanggan",
      header: "Kontrak / Referensi tagihan",
      render: (row: TableRow) => <div className="min-w-36 space-y-1"><p className="font-medium">{row.sumber?.nomor_kontrak || row.sumber?.kontrak?.nomor || "Kontrak belum tercatat"}</p>{row.sumber?.proforma?.nomor && <p className="text-xs text-muted-foreground">Proforma: {row.sumber.proforma.nomor}</p>}{row.sumber_jenis === "INVOICE" && <p className="text-xs text-muted-foreground">Invoice: {row.sumber?.judul}</p>}{row.sumber?.termin && <p className="text-xs text-muted-foreground">Termin {row.sumber.termin.nomor}</p>}</div>,
    },
    {
      key: "table_tahap",
      header: "TAHAP VERIFIKASI",
      render: (row: TableRow) => <div className="min-w-44 space-y-1"><span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">{row.label_tahap}</span><p className="text-xs text-muted-foreground">{row.sumber_jenis.replaceAll("_", " ")}</p></div>,
    },
    {
      key: "table_nilai",
      header: "NILAI",
      render: (row: TableRow) => <span className="whitespace-nowrap font-semibold">{row.table_nilai}</span>,
    },
    {
      key: "table_tanggal",
      header: "MASUK",
      render: (row: TableRow) => <span className="whitespace-nowrap text-sm text-muted-foreground">{row.table_tanggal}</span>,
    },
    {
      key: "status",
      header: "STATUS / ROLE PENANGGUNG JAWAB",
      render: (row: TableRow) => <div className="min-w-48 space-y-1">
        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${row.status === "MENUNGGU" ? "bg-amber-50 text-amber-800" : row.status === "DISETUJUI" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
          {row.status === "MENUNGGU" ? "Perlu validasi" : row.status === "DISETUJUI" ? "Disetujui" : "Dikembalikan"}
        </span>
        <p className={`text-xs leading-4 ${row.status === "MENUNGGU" ? "font-semibold text-amber-800" : "text-muted-foreground"}`}>
          {row.status === "MENUNGGU" ? "Menunggu tindakan:" : row.status === "DISETUJUI" ? "Tahap pemeriksa:" : "Dikembalikan oleh:"} {checkpointRoleLabel(row.tahap)}
        </p>
      </div>,
    },
    {
      key: "aksi",
      header: "AKSI",
      filterable: false,
      className: "w-52",
      render: (row: TableRow) => <div className="flex items-center justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => setDetailTarget(row)}><Eye size={14} /> Detail</Button>
        {row.status === "MENUNGGU" && <Button type="button" size="sm" onClick={() => openDecision(row)}><ClipboardCheck size={14} /> Validasi</Button>}
      </div>,
    },
  ];

  const docs = detailTarget?.sumber?.dokumen ?? [];
  const receipts = detailTarget?.sumber?.penerimaan_kontrak ?? detailTarget?.sumber?.penerimaan ?? [];
  const receiptTotals = receipts.reduce<{ bruto: Record<string, number>; netto: Record<string, number> }>((totals, receipt) => {
    const grossCurrency = receipt.mata_uang === "USD" && receipt.nominal_valas != null ? "USD" : "IDR";
    const gross = grossCurrency === "USD" ? receipt.nominal_valas! : receipt.nominal;
    const netCurrency = receipt.nominal_teralokasi_valas != null ? "USD" : "IDR";
    const net = receipt.nominal_teralokasi_valas ?? receipt.nominal_teralokasi ?? 0;
    totals.bruto[grossCurrency] = (totals.bruto[grossCurrency] ?? 0) + gross;
    totals.netto[netCurrency] = (totals.netto[netCurrency] ?? 0) + net;
    return totals;
  }, { bruto: {}, netto: {} });
  const contract = detailTarget?.sumber?.kontrak;
  const term = detailTarget?.sumber?.termin;
  const currentRequest = detailTarget?.sumber;
  const proforma = currentRequest?.proforma;
  const receiptSummary = (field: "bruto" | "netto") => {
    const entries = Object.entries(receiptTotals[field]).filter(([, amount]) => amount > 0);
    return entries.length ? entries.map(([currency, amount]) => <span key={currency} className="block">{formatMoney(amount, currency)}</span>) : <span className="text-muted-foreground">Belum ada penerimaan</span>;
  };
  const contractValue = contract?.mata_uang === "USD" && contract.nilai_valas != null
    ? <><span className="block">{formatMoney(contract.nilai_valas, "USD")}</span>{contract.nilai_idr != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">Nilai kontrak: {formatRupiah(contract.nilai_idr)}</span>}</>
    : contract?.nilai_idr != null ? formatRupiah(contract.nilai_idr) : "—";
  const requestValue = currentRequest?.mata_uang === "USD" && proforma?.nilai_netto_valas != null
    ? <><span className="block">{formatMoney(proforma.nilai_netto_valas, "USD")}</span>{proforma.nilai_netto_idr != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">Setara {formatRupiah(proforma.nilai_netto_idr)}</span>}</>
    : currentRequest?.nilai == null ? "—" : formatRupiah(currentRequest.nilai);
  const taxPending = target?.tahap === "PEMBAYARAN_PJU" && (!target.sumber?.status_faktur_pajak || target.sumber.status_faktur_pajak === "BELUM_DICATAT");

  return (
    <div className="space-y-4">
      {error && !target && (
        <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
      )}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold"><ClipboardCheck size={18} /> {title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
            <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}><RotateCcw size={16} /> Muat ulang</Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-3.5 py-3 text-xs">
            <p className="text-sm font-medium text-slate-700">{statusFilter === "SEMUA" ? "Ringkasan semua keputusan" : `${rows.length} data pada filter ini`}</p>
            {statusFilter === "SEMUA" && <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-900">Perlu validasi {pendingCount}</span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-medium text-emerald-900">Disetujui {approvedCount}</span>
              <span className="rounded-full bg-rose-100 px-2.5 py-1 font-medium text-rose-900">Dikembalikan {returnedCount}</span>
            </div>}
          </div>
          {loading ? (
            <div className="flex justify-center py-12 text-muted-foreground"><LoaderCircle className="animate-spin" /></div>
          ) : error ? null : (
            <DataTable
              rows={tableRows}
              rowKey={(row: TableRow) => row.id}
              columns={columns}
              searchPlaceholder="Cari tahap, Job/invoice, pelanggan, atau referensi…"
              filters={[{ field: "status", label: "Status pemeriksaan", options: [
                { label: "Perlu validasi", value: "MENUNGGU" },
                { label: "Sudah disetujui", value: "DISETUJUI" },
                { label: "Dikembalikan", value: "DIKEMBALIKAN" },
              ] }]}
              filterValues={{ status: statusFilter === "SEMUA" ? "__all" : statusFilter }}
              onFilterChange={(_field, value) => setStatusFilter(value === "__all" ? "SEMUA" : value as StatusFilter)}
              emptyMessage={statusFilter === "MENUNGGU" ? "Tidak ada verifikasi yang menunggu Anda." : "Tidak ada data untuk status yang dipilih."}
              tableClassName="min-w-[76rem]"
            />
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detail pemeriksaan tagihan"
        description={detailTarget ? `${detailTarget.label_tahap} · ${detailTarget.sumber?.judul ?? "Data tagihan"}` : undefined}
        size="xl"
        bodyClassName="space-y-4"
        footer={<Button type="button" variant="outline" onClick={() => setDetailTarget(null)}>Tutup</Button>}
      >
        {detailTarget && <>
          <section className="space-y-3 border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold">Kontrak & pelanggan</h3>
                <p className="mt-1 text-xs text-muted-foreground">Informasi sumber tagihan yang sedang diperiksa.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">{detailTarget.label_tahap}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryItem label="Pelanggan">{detailTarget.sumber?.pelanggan ?? "—"}</SummaryItem>
              <SummaryItem label="Nama kontrak">{contract?.nama ?? "—"}</SummaryItem>
              <SummaryItem label="Nomor kontrak">{contract?.nomor ?? detailTarget.sumber?.nomor_kontrak ?? "Belum tercatat"}</SummaryItem>
              <SummaryItem label="Nilai kontrak">{contractValue}</SummaryItem>
              <SummaryItem label="Pekerjaan / invoice">{detailTarget.sumber?.judul ?? "Data sumber tidak ditemukan"}</SummaryItem>
              <SummaryItem label="Termin">{term ? `Termin ${term.nomor}` : detailTarget.sumber?.referensi ?? "—"}</SummaryItem>
              {term && <SummaryItem label="Nilai termin">{formatRupiah(term.nilai)}{term.persentase != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">{new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(term.persentase)}% dari kontrak</span>}</SummaryItem>}
              <SummaryItem label="Tanggal masuk antrean">{formatDate(detailTarget.created_at)}</SummaryItem>
              {contract?.tanggal_mulai && <SummaryItem label="Periode kontrak">{formatDate(contract.tanggal_mulai)} – {formatDate(contract.tanggal_selesai)}</SummaryItem>}
            </div>
          </section>

          <section className="space-y-3 border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div><h3 className="text-sm font-semibold">Ringkasan nilai</h3><p className="mt-1 text-xs text-muted-foreground">Nilai proforma, pajak, dan pembayaran yang sudah tercatat untuk kontrak ini.</p></div>
              {detailTarget.sumber?.status_invoice && <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">Invoice {detailTarget.sumber.status_invoice.replaceAll("_", " ")}</span>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryItem label={detailTarget.sumber?.status_invoice ? "Nilai invoice (netto)" : "Nilai proforma (netto)"}>{requestValue}</SummaryItem>
              {proforma?.dpp_idr != null && <SummaryItem label="Dasar Pengenaan Pajak (DPP)">{formatRupiah(proforma.dpp_idr)}{proforma.mata_uang === "USD" && proforma.dpp_valas != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">{formatMoney(proforma.dpp_valas, "USD")}</span>}</SummaryItem>}
              {proforma?.ppn_idr != null && <SummaryItem label={`PPN (${proforma.tarif_ppn ?? 0}%)`}>{formatRupiah(proforma.ppn_idr)}{proforma.mata_uang === "USD" && proforma.ppn_valas != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">{formatMoney(proforma.ppn_valas, "USD")}</span>}</SummaryItem>}
              {proforma?.bruto_idr != null && <SummaryItem label="Total proforma (bruto)">{formatRupiah(proforma.bruto_idr)}{proforma.mata_uang === "USD" && proforma.bruto_valas != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">{formatMoney(proforma.bruto_valas, "USD")}</span>}</SummaryItem>}
              <SummaryItem label="Diterima dari pelanggan · bruto">{receiptSummary("bruto")}</SummaryItem>
              <SummaryItem label="Dialokasikan ke tagihan · netto">{receiptSummary("netto")}</SummaryItem>
              {detailTarget.sumber?.nilai_dibayar != null && <SummaryItem label="Dibayar pada invoice ini">{formatRupiah(detailTarget.sumber.nilai_dibayar)}</SummaryItem>}
              {detailTarget.sumber?.nilai_sisa != null && <SummaryItem label="Sisa invoice">{formatRupiah(detailTarget.sumber.nilai_sisa)}</SummaryItem>}
              {proforma?.nomor && <SummaryItem label={detailTarget.sumber?.status_invoice ? "Nomor invoice" : "Nomor proforma"}>{proforma.nomor}</SummaryItem>}
              {proforma?.diterbitkan_pada && <SummaryItem label={detailTarget.sumber?.status_invoice ? "Tanggal invoice" : "Tanggal proforma"}>{formatDate(proforma.diterbitkan_pada)}</SummaryItem>}
              {proforma?.mata_uang === "USD" && proforma.kurs_pajak != null && <SummaryItem label="Kurs pajak">Rp {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 }).format(proforma.kurs_pajak)} / USD</SummaryItem>}
            </div>
          </section>

          {detailTarget.alur_checkpoint_list && detailTarget.alur_checkpoint_list.length > 0 && (
            <InvoiceReviewTimeline title="Riwayat dan tahap verifikasi" stages={stagesFor(detailTarget)} checkpoints={detailTarget.alur_checkpoint_list} />
          )}

          <section className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-sm font-semibold"><FileText size={16} /> Dokumen pendukung</h3>
              {docs.length ? <div className="flex flex-wrap gap-2">
                {docs.map((document, index) => <a key={`${document.path}-${index}`} href={uploadedFileUrl(document.path)} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"><FileText size={14} /><span className="max-w-72 truncate">{document.label}</span><ArrowUpRight size={13} /></a>)}
              </div> : <p className="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">Belum ada dokumen pendukung yang tercatat.</p>}
              {detailTarget.sumber?.status_faktur_pajak && <p className="text-sm"><span className="text-muted-foreground">Status Faktur Pajak:</span> <strong>{detailTarget.sumber.status_faktur_pajak.replaceAll("_", " ")}</strong>{detailTarget.sumber.nsfp && <span className="ml-2 text-xs text-muted-foreground">NSFP {detailTarget.sumber.nsfp}</span>}</p>}
            </div>
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-sm font-semibold"><Banknote size={16} /> Riwayat penerimaan kontrak</h3>
              {receipts.length ? <div className="divide-y divide-slate-200">{receipts.map((receipt, index) => <div key={`${receipt.referensi ?? receipt.tanggal}-${index}`} className="py-3 text-sm first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2"><strong>{receipt.label}</strong><span className="text-xs text-muted-foreground">{formatDate(receipt.tanggal)}</span></div>
                <p className="mt-1 text-xs text-muted-foreground">{receipt.nomor_invoice ? `Invoice ${receipt.nomor_invoice} · ` : ""}Referensi {receipt.referensi || "—"}{receipt.nama_pengirim ? ` · ${receipt.nama_pengirim}` : ""}</p>
                <p className="mt-1 font-medium">Mutasi {formatRupiah(receipt.nominal)}{receipt.nominal_valas != null && <span className="ml-1 text-xs font-normal text-muted-foreground">({formatMoney(receipt.nominal_valas, "USD")})</span>}{receipt.nominal_teralokasi != null ? ` · Dialokasikan ${formatRupiah(receipt.nominal_teralokasi)}` : ""}{receipt.nominal_teralokasi_valas != null && <span className="ml-1 text-xs font-normal text-muted-foreground">({formatMoney(receipt.nominal_teralokasi_valas, "USD")})</span>}</p>
                {receipt.file_bukti && <a href={uploadedFileUrl(receipt.file_bukti)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Buka bukti penerimaan <ArrowUpRight size={12} /></a>}
              </div>)}</div> : <p className="text-sm text-muted-foreground">Belum ada penerimaan yang ditautkan ke kontrak ini.</p>}
            </div>
          </section>
        </>}
      </Modal>

      <Modal
        open={Boolean(target)}
        onClose={() => !saving && setTarget(null)}
        title={target?.tahap === "PROFORMA_PJU" ? "Catat konfirmasi pelanggan" : "Validasi pendapatan"}
        description={target ? `${target.label_tahap} · ${target.sumber?.judul ?? "Data tagihan"}` : undefined}
        size="md"
        bodyClassName="space-y-4"
        footer={<>
          <Button type="button" variant="outline" onClick={() => setTarget(null)} disabled={saving}>Batal</Button>
          <Button type="button" onClick={() => void submitDecision()} disabled={saving || Boolean(taxPending)}>
            {saving ? <LoaderCircle className="animate-spin" /> : decision === "DISETUJUI" ? <Check /> : <RotateCcw />}
            {saving ? "Menyimpan…" : target?.tahap === "PROFORMA_PJU" ? "Catat persetujuan pelanggan" : decision === "DISETUJUI" ? target?.tahap === "PROFORMA_VIP" ? "Setujui & sahkan proforma" : "Setujui verifikasi" : "Kirim perbaikan"}
          </Button>
        </>}
      >
        {target && <>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <div className="grid gap-2 rounded-xl border bg-muted/20 p-3 sm:grid-cols-2">
            <SummaryItem label="Tahap">{target.label_tahap}</SummaryItem>
            <SummaryItem label="Pelanggan">{target.sumber?.pelanggan ?? "—"}</SummaryItem>
            <SummaryItem label="Tagihan">{target.sumber?.judul ?? "Data sumber tidak ditemukan"}</SummaryItem>
            <SummaryItem label={target.tahap === "PROFORMA_PJU" ? "Nilai netto" : "Nilai"}>{target.sumber?.nilai == null ? "—" : formatMoney(target.sumber.nilai, target.sumber.mata_uang)}</SummaryItem>
          </div>
          {target.tahap === "PROFORMA_PJU" && target.sumber?.proforma && <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-sky-200 pb-3">
              <div><h3 className="text-sm font-semibold">Rincian proforma yang dikonfirmasi</h3><p className="mt-1 text-xs text-muted-foreground">Cocokkan angka ini dengan proforma yang diterima pelanggan.</p></div>
              <span className="rounded-full border border-sky-200 bg-white px-2.5 py-1 text-xs font-medium text-sky-900">{target.sumber.proforma.nomor ?? "Nomor proforma belum tersedia"}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <SummaryItem label="Nilai jasa / netto">{target.sumber.proforma.nilai_netto_idr == null ? "—" : formatRupiah(target.sumber.proforma.nilai_netto_idr)}{target.sumber.proforma.mata_uang === "USD" && target.sumber.proforma.nilai_netto_valas != null && <span className="mt-1 block text-xs font-normal text-muted-foreground">Nilai kontrak: {formatMoney(target.sumber.proforma.nilai_netto_valas, "USD")}</span>}</SummaryItem>
              <SummaryItem label="Dasar Pengenaan Pajak (DPP)">{target.sumber.proforma.dpp_idr == null ? "—" : formatRupiah(target.sumber.proforma.dpp_idr)}</SummaryItem>
              <SummaryItem label={`PPN (${target.sumber.proforma.tarif_ppn ?? 0}%)`}>{target.sumber.proforma.ppn_idr == null ? "—" : formatRupiah(target.sumber.proforma.ppn_idr)}</SummaryItem>
              <SummaryItem label="Total tagihan proforma (bruto)">{target.sumber.proforma.bruto_idr == null ? "—" : formatRupiah(target.sumber.proforma.bruto_idr)}</SummaryItem>
              <SummaryItem label="Nomor kontrak">{target.sumber.nomor_kontrak ?? "Belum tercatat"}</SummaryItem>
              <SummaryItem label="Tanggal proforma">{formatDate(target.sumber.proforma.diterbitkan_pada)}</SummaryItem>
              {target.sumber.proforma.mata_uang === "USD" && target.sumber.proforma.kurs_pajak != null && <SummaryItem label="Kurs pajak">Rp {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 }).format(target.sumber.proforma.kurs_pajak)} / USD</SummaryItem>}
            </div>
          </section>}
          {target.tahap === "PROFORMA_VIP" && <Alert className="border-emerald-200 bg-emerald-50 text-emerald-950"><AlertDescription>Persetujuan ini mengesahkan draft yang sama sebagai proforma resmi dan memberi nomor proforma. Billing tidak perlu menerbitkan proforma kedua.</AlertDescription></Alert>}
          {target.tahap === "PROFORMA_PJU" && <Alert className="border-sky-200 bg-sky-50 text-sky-950"><AlertDescription>Konfirmasi bahwa pelanggan menyetujui rincian proforma yang sudah terbit. Tahap ini tidak menerbitkan proforma baru. Setelah persetujuan dicatat, Keu Billing mencatat Faktur Pajak lalu menerbitkan invoice resmi.</AlertDescription></Alert>}
          {target.tahap === "PEMBAYARAN_PJU" && <section className={`rounded-xl border p-4 ${taxPending ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
            <h3 className="text-sm font-semibold">Data Faktur Pajak</h3>
            <p className="mt-1 text-sm">Status: <strong>{taxPending ? "Belum dicatat" : target.sumber?.status_faktur_pajak === "TERBIT" ? "Terbit" : "Tidak diperlukan"}</strong></p>
            {target.sumber?.nsfp && <p className="mt-1 text-xs text-muted-foreground">NSFP {target.sumber.nsfp}</p>}
            {taxPending && <p className="mt-2 text-xs text-amber-950">Invoice baru mencatat status pajak saat Faktur Pajak sudah direkam sebelum invoice terbit. Untuk invoice lama yang belum memiliki status pajak, lengkapi datanya di menu Faktur Pajak.</p>}
          </section>}
          {RETURNABLE.has(target.tahap) && <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Keputusan</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => setDecision("DISETUJUI")} className={`rounded-lg border p-3 text-left text-sm ${decision === "DISETUJUI" ? "border-emerald-400 bg-emerald-50 text-emerald-950" : "bg-background hover:bg-muted/40"}`}><span className="font-semibold">{target.tahap === "PROFORMA_PJU" ? "Pelanggan menyetujui" : "Setujui"}</span><span className="mt-1 block text-xs opacity-80">{target.tahap === "PROFORMA_VIP" ? "Sahkan draft yang sama sebagai proforma resmi." : "Lanjutkan ke tahap berikutnya."}</span></button>
              <button type="button" onClick={() => setDecision("DIKEMBALIKAN")} className={`rounded-lg border p-3 text-left text-sm ${decision === "DIKEMBALIKAN" ? "border-amber-400 bg-amber-50 text-amber-950" : "bg-background hover:bg-muted/40"}`}><span className="font-semibold">Minta perbaikan</span><span className="mt-1 block text-xs opacity-80">Kembalikan pengajuan kepada pengaju.</span></button>
            </div>
          </fieldset>}
          <label className="grid gap-2 text-sm font-medium">
            Catatan {decision === "DIKEMBALIKAN" ? "perbaikan *" : "(opsional)"}
            <textarea className="min-h-28 rounded-md border border-input bg-background px-3 py-2 font-normal" value={note} onChange={(event) => setNote(event.target.value)} placeholder={decision === "DIKEMBALIKAN" ? "Jelaskan data atau dokumen yang perlu diperbaiki" : "Tambahkan catatan verifikasi bila diperlukan"} />
          </label>
          {target.tahap === "PROFORMA_PJU" && <label className="grid gap-2 text-sm font-medium">
            Lampiran BA / bukti konfirmasi (opsional)
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setEvidenceFile(event.target.files?.[0] ?? null)} className="block w-full rounded-md border bg-background px-3 py-2 text-sm font-normal file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm" />
            <span className="text-xs font-normal text-muted-foreground">PDF, JPG, atau PNG; maksimal 10 MB. Persetujuan tetap dapat dicatat tanpa lampiran.</span>
          </label>}
        </>}
      </Modal>
    </div>
  );
}
