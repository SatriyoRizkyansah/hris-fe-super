"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Eye, FileCheck2, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { InvoiceWorkflowProgress } from "@/components/invoice/InvoiceWorkflowStatus";
import { pendingCheckpointRole, type InvoiceCheckpointItem } from "@/components/invoice/InvoiceReviewTimeline";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { BillingIdentityCell } from "@/components/invoice/BillingIdentityCell";

type Row = Record<string, any>;
type Action = "correction" | "proforma" | "issue";
type QueueMode = "billing" | "penguji";
const today = () => new Date().toISOString().slice(0, 10);

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function unwrap(value: unknown): Row {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object" && current.data && typeof current.data === "object"; depth += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

function uploadedDocumentUrl(path: string) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

export function RetailInvoiceRequestBillingQueue({ initialRequestId = "", mode = "billing" }: { initialRequestId?: string; mode?: QueueMode }) {
  const [selectedId, setSelectedId] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [taxRate, setTaxRate] = useState("12");
  const [issueDate, setIssueDate] = useState(today());
  const [formError, setFormError] = useState("");

  useEffect(() => { if (initialRequestId) setSelectedId(initialRequestId); }, [initialRequestId]);

  const listQuery = use_query({
    tag: "invoiceRequest",
    method: "retailBillingQueue",
    params: {},
    queryFn: () => requestHrisApi("/api/keuangan/pengajuan-invoice-retail?page=1&limit=100"),
  });
  const detailQuery = use_query({
    tag: "invoiceRequest",
    method: "retailBillingDetail",
    params: { id: selectedId },
    enabled: Boolean(selectedId),
    queryFn: ({ id }) => requestHrisApi(`/api/keuangan/pengajuan-invoice-retail/${encodeURIComponent(id)}`),
  });
  const rows = useMemo(() => {
    const items: Row[] = rowsOf(listQuery.data).map((row: Row) => ({
      ...row,
      identity: [row.retail_job?.nama_pekerjaan, row.retail_job?.client?.nama, row.retail_job?.nama_pelanggan, row.retail_job?.nomor_order_pilt, ...(row.retail_job?.alokasi_dpm_list ?? []).map((job: Row) => job.nomor_job)].filter(Boolean).join(" "),
      contract: row.retail_job?.kontrak?.nomor_kontrak,
      documents: [row.nomor_proforma, row.invoice?.nomor_invoice].filter(Boolean).join(" "),
    }));
    if (mode !== "penguji") return items;
    return items.filter((row) => row.status === "INVOICE_TERBIT" || (row.status === "PROFORMA_TERBIT" && row.proforma_customer_approved === true));
  }, [listQuery.data, mode]);
  const detail = unwrap(detailQuery.data);
  const job = detail.retail_job && typeof detail.retail_job === "object" ? detail.retail_job as Row : {};
  const proformaCheckpoints = Array.isArray(detail.proforma_checkpoint_list) ? detail.proforma_checkpoint_list as InvoiceCheckpointItem[] : [];
  const paymentCheckpoints = Array.isArray(detail.invoice_checkpoint_list) ? detail.invoice_checkpoint_list as InvoiceCheckpointItem[] : [];
  const waitingProformaRole = pendingCheckpointRole(proformaCheckpoints);
  const billingDocumentsApproved = proformaCheckpoints.some((item) => item.tahap === "DOKUMEN_PNBP" && item.status === "DISETUJUI");
  const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak));
  const canIssueInvoice = detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && billingDocumentsApproved && taxReady;
  const proformaDraftReady = detail.proforma_draft_ready === true;
  const latestReport = Array.isArray(job.bukti_hasil_list) ? job.bukti_hasil_list[0] as Row | undefined : undefined;
  const advances = Array.isArray(job.pembayaran_dimuka) ? job.pembayaran_dimuka as Row[] : [];
  const paidGross = advances.reduce((sum, row) => sum + Number(row.nominal_bruto ?? 0), 0);

  const mutation = use_mutation<unknown, Error, { action: Action; id: string }>({
    tag: "invoiceRequest",
    method: "retailBillingAction",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("retail"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: (_data, variables) => variables.action === "correction" ? "Catatan perbaikan dikirim ke PJU Admin." : variables.action === "proforma" ? "Draft proforma disimpan dan dikirim untuk validasi." : "Invoice akhir Retail berhasil diterbitkan dan uang muka direkonsiliasi.",
    mutationFn: async ({ action: current, id }) => {
      if (current === "correction") {
        if (!note.trim()) throw new Error("Catatan perbaikan wajib diisi.");
        return requestHrisApi(`/api/keuangan/pengajuan-invoice-retail/${id}/perbaikan`, { method: "POST", body: JSON.stringify({ catatan_billing: note.trim() }) });
      }
      if (current === "proforma") {
        return requestHrisApi(`/api/keuangan/pengajuan-invoice-retail/${id}/draft-proforma`, { method: "POST", body: JSON.stringify({ tarif_ppn: Number(taxRate), catatan_billing: note.trim() || undefined }) });
      }
      if (!issueDate) throw new Error("Tanggal terbit invoice wajib diisi.");
      return requestHrisApi(`/api/keuangan/pengajuan-invoice-retail/${id}/terbitkan`, { method: "POST", body: JSON.stringify({ tanggal_terbit: issueDate }) });
    },
    onSuccess: async () => { setAction(null); setNote(""); setFormError(""); await detailQuery.refetch(); await listQuery.refetch(); },
  });

  const openAction = (next: Action) => {
    setAction(next); setFormError(""); setNote(""); setTaxRate(String(detail.tarif_ppn ?? 12));
    setIssueDate(today());
  };
  const runAction = () => {
    if (!selectedId || !action) return;
    setFormError(""); mutation.mutate({ id: selectedId, action }, { onError: (cause) => setFormError(cause.message) });
  };

  const columns = [
    { key: "identity", header: "Pekerjaan / Pelanggan", render: (row: Row) => <BillingIdentityCell name={row.retail_job?.nama_pekerjaan} customer={row.retail_job?.client?.nama ?? row.retail_job?.nama_pelanggan} jobs={(row.retail_job?.alokasi_dpm_list ?? []).map((job: Row) => job.nomor_job)} kjl={row.retail_job?.nomor_order_pilt} /> },
    { key: "contract", header: "Kontrak", render: (row: Row) => <span className="font-medium">{row.retail_job?.kontrak?.nomor_kontrak || "—"}</span> },
    { key: "documents", header: "Proforma / Invoice", render: (row: Row) => <div className="min-w-[10rem] space-y-1"><p className="text-xs">Proforma: {row.nomor_proforma || "Belum terbit"}</p><p className="text-xs">Invoice: {row.invoice?.nomor_invoice || "Belum terbit"}</p></div> },
    { key: "unit", header: "Unit pelaksana", render: (row: Row) => <span>{row.retail_job?.unit_pelaksana?.nama_unit ?? "—"}</span> },
    { key: "nilai", header: "Netto", render: (row: Row) => <span className="whitespace-nowrap font-medium tabular-nums">{formatRupiah(row.nilai_netto_idr)}</span> },
    { key: "status", header: "Tahap", render: (row: Row) => {
      const docsApproved = row.proforma_checkpoint_list?.some((item: Row) => item.tahap === "DOKUMEN_PNBP" && item.status === "DISETUJUI");
      const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(row.status_faktur_pajak));
      const label = mode === "penguji" && row.status === "PROFORMA_TERBIT" ? !docsApproved ? "Menunggu pemeriksaan Billing" : !taxReady ? "Menunggu Faktur Pajak" : "Siap diterbitkan Penguji" : String(row.status).replaceAll("_", " ");
      return <StatusBadge status={mode === "penguji" && label === "Siap diterbitkan Penguji" ? "ok" : mode === "penguji" ? "warn" : row.status === "INVOICE_TERBIT" ? "ok" : row.status === "PERLU_PERBAIKAN" ? "danger" : "warn"}>{label}</StatusBadge>;
    } },
    { key: "aksi", header: "Aksi", render: (row: Row) => <Button size="sm" variant="outline" onClick={() => setSelectedId(String(row.id))}><Eye size={14} /> Tinjau</Button> },
  ];

  return (
    <>
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">{mode === "billing" ? "Antrean draft proforma Retail" : "Penerbitan invoice Retail oleh Penguji"}</h2><p className="mt-1 text-sm text-muted-foreground">{mode === "billing" ? "Billing menyiapkan draft. Penguji, Subkoordinator Keuangan, lalu Kabag/VIP memvalidasi berurutan." : "Tinjau permohonan yang pelanggannya sudah menyetujui proforma. Detail menunjukkan apakah pemeriksaan Billing dan Faktur Pajak masih ditunggu."}</p></div>
          <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()} disabled={listQuery.isFetching}><RotateCcw size={14} className={listQuery.isFetching ? "animate-spin" : ""} /> Muat ulang</Button>
        </div>
        {listQuery.isError ? <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">Antrean proforma Retail belum dapat dimuat. <button className="ml-2 underline" onClick={() => void listQuery.refetch()}>Coba lagi</button></div> : listQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat antrean…</p> : <DataTable rows={rows} rowKey={(row: Row) => String(row.id)} columns={columns} searchPlaceholder="Cari nomor Job, pelanggan, atau unit…" filters={mode === "penguji" ? [{ field: "status", label: "Status invoice", options: [{ value: "PROFORMA_TERBIT", label: "Siap diterbitkan" }, { value: "INVOICE_TERBIT", label: "Invoice terbit" }] }] : []} />}
      </section>

      <Modal
        open={Boolean(selectedId)} onClose={() => { if (!mutation.isPending) { setSelectedId(""); setAction(null); } }}
        title="Tinjau pengajuan proforma Retail"
        description="Periksa hasil final, nilai layanan, dan pembayaran dimuka sebelum melanjutkan dokumen tagihan."
        size="xl" bodyClassName="space-y-3"
        footer={<>
          {mode === "billing" && !detailQuery.isLoading && !detailQuery.isError && detail.status === "DIAJUKAN" && <>
            <Button variant="outline" onClick={() => openAction("correction")} disabled={mutation.isPending}><RotateCcw size={15} /> Minta perbaikan</Button>
            {!proformaDraftReady && <Button onClick={() => openAction("proforma")} disabled={mutation.isPending}><FileCheck2 size={15} /> Siapkan draft proforma</Button>}
            {proformaDraftReady && detail.proforma_review_ready === false && <span className="self-center text-sm text-amber-800">Menunggu {waitingProformaRole ?? "validasi berjenjang"}</span>}
          </>}
          {mode === "penguji" && !detailQuery.isLoading && !detailQuery.isError && detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && <Button onClick={() => openAction("issue")} disabled={mutation.isPending || !canIssueInvoice}><FileText size={15} /> Terbitkan invoice akhir</Button>}
          <Button variant="outline" onClick={() => { setSelectedId(""); setAction(null); }} disabled={mutation.isPending}>Tutup</Button>
        </>}
      >
        {detailQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat detail pengajuan…</p> : detailQuery.isError ? <p className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">Detail pengajuan tidak dapat dimuat.</p> : <>
          {detail.status === "DIAJUKAN" && !proformaDraftReady && <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950"><strong>Menunggu draft Billing.</strong> Billing mengisi dasar pajak dan menyimpan pratinjau. Setelah draft siap, pengajuan masuk ke Subkoordinator Keuangan lalu Kepala Bagian Umum / VIP.</div>}
          {detail.status === "DIAJUKAN" && proformaDraftReady && detail.proforma_review_ready === false && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"><strong>Draft sedang diperiksa oleh {waitingProformaRole ?? "validator berikutnya"}.</strong> Setelah persetujuan Kepala Bagian Umum, draft ini otomatis menjadi proforma resmi.</div>}
          {detail.status === "DIAJUKAN" && proformaDraftReady && detail.proforma_review_ready === true && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"><strong>Semua validasi selesai.</strong> Draft yang sama disahkan sebagai proforma; tidak ada penerbitan draft kedua.</div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved !== true && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"><strong>Menunggu konfirmasi pelanggan oleh PJU Admin.</strong> Proforma {detail.nomor_proforma ?? "resmi"} sudah terbit. PJU Admin mencatat persetujuan pelanggan melalui menu Verifikasi Pendapatan. Sesudah itu, Keu Billing mencatat Faktur Pajak sebelum menerbitkan invoice akhir; bukti/BA konfirmasi opsional.</div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"><strong>Konfirmasi pelanggan sudah dicatat PJU Admin.</strong> Proforma {detail.nomor_proforma ?? "resmi"} sudah dikonfirmasi.</div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && !billingDocumentsApproved && <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"><strong>Menunggu pemeriksaan dokumen oleh Keu Billing.</strong><p className="mt-1">Billing perlu menyetujui kelengkapan dokumen PNBP terlebih dahulu. Setelah itu, status Faktur Pajak dapat dicatat.</p><a className="mt-2 inline-flex font-semibold underline" href="/dashboard/proforma/validasi">Buka antrean validasi Billing</a></div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && billingDocumentsApproved && !taxReady && <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"><strong>Pemeriksaan Billing selesai; Faktur Pajak belum dicatat.</strong><p className="mt-1">Rekam NSFP, tanggal, dan PDF, atau alasan jika faktur tidak diperlukan.</p><a className="mt-2 inline-flex font-semibold underline" href="/dashboard/faktur-pajak">Buka antrean Faktur Pajak</a></div>}
          {mode === "penguji" && canIssueInvoice && <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950"><strong>Retail siap ditagihkan.</strong> Konfirmasi pelanggan, pemeriksaan dokumen, dan pencatatan Faktur Pajak sudah selesai. Invoice akan mengacu pada pembayaran di muka yang sudah diterima.</div>}
          <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Nomor Job</p><p className="mt-1 font-medium">{job.nomor_job} · {job.nama_pelanggan}</p></div>
            <div><p className="text-xs text-muted-foreground">Unit pelaksana</p><p className="mt-1 font-medium">{job.unit_pelaksana?.nama_unit ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Hasil teknis</p><p className="mt-1 font-medium">{latestReport?.jenis_laporan ?? (job.ada_sampel === false ? "LHS" : "LHU")} · {latestReport?.status === "FINAL_VERIFIED" ? "Final verified" : "Belum final"}{latestReport?.nomor_laporan ? ` · ${latestReport.nomor_laporan}` : ""}</p></div>
            <div><p className="text-xs text-muted-foreground">Pelanggan / NPWP</p><p className="mt-1 font-medium">{job.client?.nama ?? job.nama_pelanggan} · {job.client?.npwp ?? job.npwp_pelanggan ?? "NPWP belum tercatat"}</p></div>
            <div><p className="text-xs text-muted-foreground">Nilai layanan netto</p><p className="mt-1 font-medium tabular-nums">{formatRupiah(detail.nilai_netto_idr)}</p></div>
            <div><p className="text-xs text-muted-foreground">Pembayaran dimuka (bruto)</p><p className="mt-1 font-medium tabular-nums">{formatRupiah(paidGross)} · {job.status_pembayaran_dimuka ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Proses pengajuan</p><div className="mt-1"><StatusBadge status={detail.status === "INVOICE_TERBIT" ? "ok" : detail.status === "PERLU_PERBAIKAN" ? "danger" : "warn"}>{String(detail.status).replaceAll("_", " ")}</StatusBadge></div></div>
            <div><p className="text-xs text-muted-foreground">Diajukan oleh</p><p className="mt-1 font-medium">{detail.pengaju?.nama ?? "—"}</p></div>
          </div>
          <InvoiceWorkflowProgress flow="retail" status={String(detail.status)} invoiceStatus={String(detail.invoice?.status ?? "")} taxStatus={String(detail.status_faktur_pajak ?? detail.invoice?.status_faktur_pajak ?? "")} proformaCheckpoints={proformaCheckpoints} paymentCheckpoints={paymentCheckpoints} proformaDraftReady={proformaDraftReady} proformaReviewRequired={Boolean(detail.proforma_review_required)} proformaReviewReady={detail.proforma_review_ready === true} proformaCustomerApproved={detail.proforma_customer_approved === true} />
          {detail.catatan_pemohon && <div className="rounded-md border bg-muted/20 px-3 py-2.5 text-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Catatan PJU Admin</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_pemohon}</p></div>}
          {detail.catatan_billing && <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950"><p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Catatan Billing</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_billing}</p></div>}
          {proformaDraftReady && <section className="rounded-lg border border-sky-200 bg-sky-50 p-3 sm:p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 font-semibold text-sky-950"><FileText size={16} /> {detail.status === "PROFORMA_TERBIT" ? `Proforma ${detail.nomor_proforma}` : "Draft proforma untuk validasi"}</div><span className="font-semibold tabular-nums">Total {formatRupiah(detail.bruto_idr)}</span></div><dl className="mt-3 grid gap-2 sm:grid-cols-3"><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">DPP</dt><dd className="mt-0.5 font-semibold text-sky-950">{formatRupiah(detail.dpp_idr)}</dd></div><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">PPN · {detail.tarif_ppn}%</dt><dd className="mt-0.5 font-semibold text-sky-950">{formatRupiah(detail.ppn_idr)}</dd></div><div className="rounded-md bg-white/90 px-3 py-2"><dt className="text-xs text-sky-800">Uang muka bruto</dt><dd className="mt-0.5 font-semibold text-sky-950">{formatRupiah(paidGross)}</dd></div></dl><p className="mt-2 text-xs text-sky-900">Invoice akhir hanya dapat diterbitkan jika netto, PPN, dan total bruto sama dengan uang muka tercatat.</p></section>}
          {detail.status === "INVOICE_TERBIT" && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"><div className="flex items-center gap-2 font-medium"><Check size={16} /> Invoice akhir {detail.invoice?.nomor_invoice ?? "berhasil diterbitkan"}</div><p className="mt-1">Pembayaran dimuka telah direkonsiliasi. PILT dapat melanjutkan pencatatan serah terima LHU/LHS.</p></div>}
        </>}
      </Modal>

      <Modal open={Boolean(action)} onClose={() => !mutation.isPending && setAction(null)} title={action === "correction" ? "Minta perbaikan pengajuan" : action === "proforma" ? "Siapkan draft proforma Retail" : "Terbitkan invoice akhir Retail"} description={action === "correction" ? "Tuliskan data yang harus diperbaiki PJU Admin." : action === "proforma" ? "Tetapkan pajak dan simpan draft untuk validasi berjenjang. Persetujuan terakhir otomatis mengesahkan draft yang sama sebagai proforma." : "Terbitkan invoice akhir dan tautkan pembayaran dimuka yang sudah diterima."} size="md" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setAction(null)}>Batal</Button><Button disabled={mutation.isPending} onClick={runAction}>{mutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : action === "correction" ? <RotateCcw size={15} /> : <FileCheck2 size={15} />}{action === "correction" ? "Kirim catatan" : action === "proforma" ? "Simpan draft & ajukan validasi" : "Terbitkan invoice"}</Button></>}>
        {action === "correction" && <label className="grid gap-1.5 text-sm">Catatan perbaikan *<textarea className="min-h-24 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: periksa nilai layanan atau dokumen laporan" /></label>}
        {action === "proforma" && <><label className="grid gap-1.5 text-sm">Tarif PPN (%)<Input type="number" min="0" max="100" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label><label className="grid gap-1.5 text-sm">Catatan Billing<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan internal (opsional)" /></label></>}
        {action === "issue" && <>
          <label className="grid max-w-sm gap-1.5 text-sm">Tanggal terbit *<Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label>
        </>}
        {(formError || mutation.isError) && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{formError || apiErrorMessage(mutation.error)}</p>}
      </Modal>
    </>
  );
}
