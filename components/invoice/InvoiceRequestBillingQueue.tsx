"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Calculator, Check, Clock3, Eye, FileCheck2, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table";
import { Modal } from "@/components/modal/Modal";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { InvoiceWorkflowBadge, InvoiceWorkflowProgress } from "@/components/invoice/InvoiceWorkflowStatus";
import { InvoiceReviewTimeline, pendingCheckpointRole, PROFORMA_REVIEW_STAGES, PAYMENT_REVIEW_STAGES, type InvoiceCheckpointItem } from "@/components/invoice/InvoiceReviewTimeline";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type Action = "correction" | "proforma" | "issue";
type QueueMode = "billing" | "penguji";
const today = () => new Date().toISOString().slice(0, 10);

function uploadedDocumentUrl(path: string, inline = false) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  const url = `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
  return inline ? `${url}?inline=1` : url;
}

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
  for (let depth = 0; depth < 5 && current && typeof current === "object" && "data" in current; depth += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

function amount(value: unknown, currency: string) {
  if (currency !== "USD") return formatRupiah(value);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value ?? 0));
}

function dateLabel(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return null;
}

function DetailField({ label, value, wide = false }: { label: string; value: unknown; wide?: boolean }) {
  const text = String(value ?? "").trim();
  return <div className={wide ? "sm:col-span-2" : ""}>
    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
    <dd className={`mt-1 break-words text-sm ${text ? "text-foreground" : "text-amber-800"}`}>{text || "Belum tercatat"}</dd>
  </div>;
}

function TaxPreviewItem({ label, value, note, emphasized = false }: { label: string; value: string; note?: string; emphasized?: boolean }) {
  return <div className={`min-w-0 rounded-lg border px-3.5 py-3 ${emphasized ? "border-sky-200 bg-sky-50" : "border-slate-200 bg-white"}`}>
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <p className={`mt-1 break-words text-base font-semibold tabular-nums ${emphasized ? "text-sky-950" : "text-foreground"}`}>{value}</p>
    {note && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>}
  </div>;
}

export function InvoiceRequestBillingQueue({ initialRequestId = "", mode = "billing" }: { initialRequestId?: string; mode?: QueueMode }) {
  const [selectedId, setSelectedId] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [taxRate, setTaxRate] = useState("12");
  const [taxFx, setTaxFx] = useState("");
  const [taxFxDate, setTaxFxDate] = useState(today());
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [paymentScheme, setPaymentScheme] = useState<"LUNAS" | "TERMIN">("TERMIN");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialRequestId) setSelectedId(initialRequestId);
  }, [initialRequestId]);

  const listQuery = use_query({
    tag: "invoiceRequest",
    method: "billingQueue",
    params: {},
    queryFn: () => requestHrisApi("/api/keuangan/pengajuan-invoice?page=1&limit=100"),
  });
  const detailQuery = use_query({
    tag: "invoiceRequest",
    method: "billingDetail",
    params: { id: selectedId },
    enabled: Boolean(selectedId),
    queryFn: ({ id }) => requestHrisApi(`/api/keuangan/pengajuan-invoice/${encodeURIComponent(id)}`),
  });
  const rows = useMemo(() => {
    const items = rowsOf(listQuery.data);
    if (mode !== "penguji") return items;
    return items.filter((row) => row.status === "PROFORMA_TERBIT"
      && row.proforma_customer_approved === true);
  }, [listQuery.data, mode]);
  const detail = unwrap(detailQuery.data);
  const currency = String(detail.mata_uang ?? "IDR");
  const nettoForTax = Number(currency === "USD"
    ? detail.total_netto_valas ?? 0
    : detail.nilai_netto_idr ?? detail.total_netto_idr ?? 0);
  const previewTaxRate = Number(taxRate);
  const previewTaxValid = taxRate.trim() !== "" && Number.isFinite(previewTaxRate) && previewTaxRate >= 0 && previewTaxRate <= 100;
  const roundTwo = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
  const previewDpp = currency === "USD" ? roundTwo((nettoForTax * 11) / 12) : Math.round((nettoForTax * 11) / 12);
  const previewPpn = previewTaxValid
    ? currency === "USD" ? roundTwo((previewDpp * previewTaxRate) / 100) : Math.round((previewDpp * previewTaxRate) / 100)
    : 0;
  const taxFxNumber = Number(taxFx);
  const previewFxValid = currency === "USD" && Number.isFinite(taxFxNumber) && taxFxNumber > 0;
  const previewPpnIdr = currency === "USD" && previewFxValid ? Math.round(previewPpn * taxFxNumber) : previewPpn;
  const previewDppIdr = currency === "USD" && previewFxValid ? Math.round(previewDpp * taxFxNumber) : previewDpp;
  const jobs = Array.isArray(detail.job_list) ? detail.job_list as Row[] : [];
  const project = (detail.proyek ?? {}) as Row;
  const contract = (project.kontrak ?? {}) as Row;
  const projectClient = (project.client ?? {}) as Row;
  const contractClient = (contract.client ?? {}) as Row;
  const proformaCheckpoints = Array.isArray(detail.proforma_checkpoint_list) ? detail.proforma_checkpoint_list as InvoiceCheckpointItem[] : [];
  const invoiceCheckpoints = Array.isArray(detail.invoice_checkpoint_list) ? detail.invoice_checkpoint_list as InvoiceCheckpointItem[] : [];
  const waitingProformaRole = pendingCheckpointRole(proformaCheckpoints);
  const billingDocumentsApproved = proformaCheckpoints.some((item) => item.tahap === "DOKUMEN_PNBP" && item.status === "DISETUJUI");
  const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak));
  const canIssueInvoice = detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && billingDocumentsApproved && taxReady;
  const proformaDraftReady = detail.proforma_draft_ready === true;
  const hasInvoice = Boolean(detail.invoice?.id);
  // Database legacy rows can contain empty strings instead of NULL. Treat both as
  // missing so a blank contract snapshot does not hide populated Master Client data.
  const clientName = firstText(contract.nama_pelanggan_snapshot, contractClient.nama, projectClient.nama, project.nama_client);
  const billingAddress = firstText(contract.alamat_snapshot, contractClient.alamat_penagihan, projectClient.alamat_penagihan, contractClient.alamat, projectClient.alamat);
  const clientRegisteredAddress = firstText(contractClient.alamat_npwp, projectClient.alamat_npwp, contractClient.alamat, projectClient.alamat, contractClient.alamat_penagihan, projectClient.alamat_penagihan, contract.alamat_snapshot);
  const clientNpwp = firstText(contract.npwp_snapshot, contractClient.npwp, projectClient.npwp);
  const billingContact = firstText(contract.bagian_penagihan, contractClient.contact_person, projectClient.contact_person);
  const clientPhone = firstText(contractClient.telepon, projectClient.telepon);
  const taxStatus = String(detail.status_faktur_pajak ?? detail.invoice?.status_faktur_pajak ?? "BELUM_DICATAT");
  const taxNumber = firstText(detail.nsfp, detail.invoice?.nsfp);
  const taxFile = firstText(detail.file_faktur_pajak, detail.invoice?.file_faktur_pajak);
  const invoiceFile = firstText(detail.invoice?.file_invoice);
  const supportDocuments = [
    { group: "Kontrak & proyek", label: "Kontrak bertanda tangan", path: contract.file_kontrak },
    { group: "Kontrak & proyek", label: "Kontrak induk / payung", path: contract.kontrak_induk?.file_kontrak },
    { group: "Kontrak & proyek", label: "Notulen persetujuan", path: project.file_notulen },
    { group: "Kontrak & proyek", label: "Berita Acara Serah Terima (BAST)", path: project.file_bast },
    { group: "Kontrak & proyek", label: "Rencana Anggaran Biaya (RAB)", path: project.file_rab },
    { group: "Pajak & invoice", label: "Faktur Pajak (PDF)", path: taxFile },
    { group: "Pajak & invoice", label: "Invoice resmi (PDF)", path: invoiceFile },
  ].filter((item) => Boolean(item.path));

  const mutation = use_mutation<unknown, Error, { action: Action; id: string }>( {
    tag: "invoiceRequest",
    method: "billingAction",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: (_data, { action: current }) => current === "correction" ? "Catatan perbaikan dikirim ke DPM." : current === "proforma" ? "Draft proforma disimpan dan diajukan untuk validasi." : "Invoice resmi berhasil diterbitkan.",
    mutationFn: async ({ action: current, id }) => {
      if (current === "correction") {
        if (!note.trim()) throw new Error("Catatan perbaikan wajib diisi.");
        return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/perbaikan`, { method: "POST", body: JSON.stringify({ catatan_billing: note.trim() }) });
      }
      if (current === "proforma") {
        const body: Row = { tarif_ppn: Number(taxRate), catatan_billing: note.trim() || undefined };
        if (currency === "USD") {
          if (!Number(taxFx) || Number(taxFx) <= 0 || !taxFxDate) throw new Error("Kurs pajak dan tanggal kurs wajib diisi untuk kontrak USD.");
          body.kurs_pajak = Number(taxFx);
          body.tanggal_kurs_pajak = taxFxDate;
        }
        return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/draft-proforma`, { method: "POST", body: JSON.stringify(body) });
      }
      if (!issueDate) throw new Error("Tanggal terbit invoice wajib diisi.");
      return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/terbitkan`, { method: "POST", body: JSON.stringify({ tanggal_terbit: issueDate, tanggal_jatuh_tempo: dueDate || undefined, skema_pembayaran: paymentScheme }) });
    },
    onSuccess: () => { setAction(null); setNote(""); setFormError(""); void detailQuery.refetch(); },
  });

  const openAction = (next: Action) => {
    setAction(next);
    setFormError("");
    setNote("");
    setTaxRate(String(detail.tarif_ppn ?? 12));
    setTaxFx(String(detail.kurs_pajak_snapshot ?? ""));
    setTaxFxDate(String(detail.tanggal_kurs_pajak ?? today()).slice(0, 10));
    setIssueDate(today());
    setDueDate("");
    setPaymentScheme("TERMIN");
  };

  const startMutation = () => {
    if (!selectedId || !action) return;
    setFormError("");
    mutation.mutate({ id: selectedId, action }, { onError: (error) => setFormError(error.message) });
  };

  const columns = [
    { key: "proyek", header: "Proyek / Kontrak", render: (row: Row) => <span className="font-medium">{row.proyek?.nama_proyek ?? row.proyek?.no_kontrak ?? "Proyek"}</span> },
    { key: "jobs", header: "Job", render: (row: Row) => <span>{(row.job_list ?? []).map((line: Row) => line.job?.nomor_job).filter(Boolean).join(", ") || "—"}</span> },
    { key: "total", header: "Netto", render: (row: Row) => <span className="whitespace-nowrap font-medium tabular-nums">{amount(row.total_netto_valas ?? row.nilai_netto_idr, String(row.mata_uang ?? "IDR"))}</span> },
    { key: "status", header: "Tahap", render: (row: Row) => {
      const docsApproved = row.proforma_checkpoint_list?.some((item: Row) => item.tahap === "DOKUMEN_PNBP" && item.status === "DISETUJUI");
      const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(row.status_faktur_pajak));
      const label = mode === "penguji" && row.status === "PROFORMA_TERBIT" ? !docsApproved ? "Menunggu pemeriksaan Billing" : !taxReady ? "Menunggu Faktur Pajak" : "Siap diterbitkan Penguji" : undefined;
      return <InvoiceWorkflowBadge status={String(row.status)}>{label}</InvoiceWorkflowBadge>;
    } },
    { key: "aksi", header: "Aksi", render: (row: Row) => <Button size="sm" variant="outline" onClick={() => setSelectedId(String(row.id))}><Eye size={14} /> Tinjau</Button> },
  ];

  return (
    <>
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">{mode === "billing" ? "Antrean draft proforma Proyek" : "Penerbitan invoice Proyek oleh Penguji"}</h2><p className="mt-1 text-sm text-muted-foreground">{mode === "billing" ? "Billing menyiapkan draft. Penguji, Subkoordinator Keuangan, lalu Kepala Bagian Umum/VIP memvalidasi secara berurutan." : "Tinjau tagihan yang pelanggan sudah setujui. Detail menunjukkan apakah dokumen Billing dan Faktur Pajak masih ditunggu atau invoice sudah siap diterbitkan."}</p></div>
          <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()} disabled={listQuery.isFetching}><RotateCcw size={14} className={listQuery.isFetching ? "animate-spin" : ""} /> Muat ulang</Button>
        </div>
        {listQuery.isError ? <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">Antrean Billing belum dapat dimuat. <button className="ml-2 underline" onClick={() => void listQuery.refetch()}>Coba lagi</button></div> : listQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat antrean…</p> : <DataTable rows={rows} rowKey={(row: Row) => String(row.id)} columns={columns} searchPlaceholder="Cari proyek, nomor kontrak, proforma, atau Job…" />}
      </section>

      <Modal
        open={Boolean(selectedId)}
        onClose={() => { if (!mutation.isPending) { setSelectedId(""); setAction(null); } }}
        title="Tinjau pengajuan invoice Job"
        description={mode === "billing" ? "Periksa identitas kontrak, Job, termin, nilai, dan dasar pajak untuk menyiapkan draft proforma." : "Periksa proforma yang disetujui pelanggan, dokumen PNBP, Faktur Pajak, dan skema pembayaran sebelum menerbitkan invoice."}
        size="xl"
        bodyClassName="space-y-4"
        footer={<>
          {!detailQuery.isLoading && !detailQuery.isError && detail.status === "DIAJUKAN" && proformaDraftReady && detail.proforma_review_ready === false && <div className="mr-auto flex w-full min-w-0 flex-1 items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-950 sm:w-auto sm:flex-none sm:max-w-[52%]">
            <Clock3 size={15} className="mt-0.5 shrink-0" />
            <span><strong>Menunggu {waitingProformaRole ?? "verifikasi berjenjang"}.</strong> Draft menjadi proforma setelah Penguji, Subkoordinator Keuangan, lalu Kepala Bagian Umum/VIP menyetujui berurutan.</span>
          </div>}
          {!detailQuery.isLoading && !detailQuery.isError && detail.status === "DIAJUKAN" && <>
              {mode === "billing" && <>
                <Button variant="outline" onClick={() => openAction("correction")} disabled={mutation.isPending}><RotateCcw size={15} /> Minta perbaikan</Button>
                {!proformaDraftReady && <Button onClick={() => openAction("proforma")} disabled={mutation.isPending}><Calculator size={15} /> Siapkan draft proforma</Button>}
              </>}
          </>}
          {mode === "penguji" && !detailQuery.isLoading && !detailQuery.isError && detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && <Button onClick={() => openAction("issue")} disabled={mutation.isPending || !canIssueInvoice}><FileText size={15} /> Terbitkan invoice resmi</Button>}
          <Button variant="outline" onClick={() => { setSelectedId(""); setAction(null); }} disabled={mutation.isPending}>Tutup</Button>
        </>}
      >
        {detailQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat detail pengajuan…</p> : detailQuery.isError ? <p className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">Detail pengajuan tidak dapat dimuat.</p> : <>
          {detail.status === "DIAJUKAN" && !proformaDraftReady && <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"><div className="flex items-start gap-3"><Calculator className="mt-0.5 shrink-0" size={18} /><div><p className="font-semibold">Menunggu Billing menyiapkan draft proforma</p><p className="mt-1">Billing mengisi dasar pajak dan menyimpan pratinjau tagihan. Setelah draft disiapkan, Penguji → Subkoordinator Keuangan → Kepala Bagian Umum/VIP memvalidasi berurutan.</p></div></div></div>}
          {detail.status === "DIAJUKAN" && proformaDraftReady && detail.proforma_review_ready === false && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><div className="flex items-start gap-3"><Clock3 className="mt-0.5 shrink-0" size={18} /><div><p className="font-semibold">Draft proforma sedang divalidasi</p><p className="mt-1">Tahap aktif: <strong>{waitingProformaRole ?? "validasi berjenjang"}</strong>. Setelah Penguji, Subkoordinator Keuangan, dan Kepala Bagian Umum menyetujui, draft yang sama otomatis disahkan sebagai proforma.</p></div></div></div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved !== true && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-semibold">Menunggu konfirmasi pelanggan oleh PJU Admin</p><p className="mt-1">Proforma {detail.nomor_proforma ? <strong>{detail.nomor_proforma}</strong> : "resmi"} sudah terbit. PJU Admin mencatat persetujuan pelanggan melalui menu <strong>Verifikasi Pendapatan</strong>. Setelah itu, Keu Billing mencatat Faktur Pajak sebelum menerbitkan invoice resmi. Bukti/BA konfirmasi bersifat opsional.</p></div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"><p className="font-semibold">Konfirmasi pelanggan sudah dicatat</p><p className="mt-1">Proforma {detail.nomor_proforma ? <strong>{detail.nomor_proforma}</strong> : "resmi"} disetujui pelanggan oleh PJU Admin.</p></div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && !billingDocumentsApproved && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-semibold">Menunggu pemeriksaan dokumen oleh Keu Billing</p><p className="mt-1">Billing perlu menyetujui kelengkapan dokumen PNBP terlebih dahulu. Setelah itu, status Faktur Pajak dapat dicatat.</p><a className="mt-2 inline-flex font-semibold underline" href="/dashboard/proforma/validasi">Buka antrean validasi Billing</a></div>}
          {detail.status === "PROFORMA_TERBIT" && detail.proforma_customer_approved === true && billingDocumentsApproved && !taxReady && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-semibold">Pemeriksaan Billing selesai; Faktur Pajak belum dicatat</p><p className="mt-1">Rekam NSFP, tanggal, dan PDF Faktur Pajak, atau catat alasan jika faktur tidak diperlukan. Setelah status tersimpan, Penguji dapat menerbitkan invoice.</p><a className="mt-2 inline-flex font-semibold underline" href="/dashboard/faktur-pajak">Buka antrean Faktur Pajak</a></div>}
          {mode === "penguji" && canIssueInvoice && <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"><p className="font-semibold">Tagihan siap diterbitkan</p><p className="mt-1">Pelanggan sudah menyetujui proforma, dokumen sudah diperiksa Billing, dan status Faktur Pajak sudah dicatat. Penguji dapat menerbitkan invoice serta memilih skema pembayaran.</p></div>}
          <section className="space-y-4 border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h3 className="font-semibold">Identitas proyek dan tagihan</h3><p className="mt-0.5 text-xs text-muted-foreground">Cocokkan order PILT, kontrak, klien, dan termin sebelum menerbitkan dokumen.</p></div>
              <InvoiceWorkflowBadge status={String(detail.status)}>{detail.status === "DIAJUKAN" && detail.proforma_review_ready === false ? `Menunggu ${waitingProformaRole ?? "verifikasi berjenjang"}` : undefined}</InvoiceWorkflowBadge>
            </div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Nama proyek" value={project.nama_proyek} />
              <DetailField label="Nomor order PILT" value={project.nomor_order_pilt} />
              <DetailField label="Tahun proyek" value={project.tahun_fiscal} />
              <DetailField label="Nama klien" value={clientName} />
              <DetailField label="Nomor kontrak" value={contract.nomor_kontrak} />
              <DetailField label="Nama kontrak" value={contract.nama_kontrak} />
              <DetailField label="Termin yang ditagihkan" value={detail.termin?.nomor_termin ? `Termin ${detail.termin.nomor_termin} · ${detail.termin.persentase ?? 0}%` : null} />
              <DetailField label="Nilai termin (IDR)" value={detail.termin?.nilai_termin != null ? formatRupiah(detail.termin.nilai_termin) : null} />
              <DetailField label="Mata uang kontrak" value={currency === "USD" ? `USD · kurs kontrak ${formatRupiah(contract.kurs_kontrak)}/USD` : "Rupiah (IDR)"} />
              <DetailField label="Diajukan oleh" value={detail.pengaju?.nama} />
              <DetailField label="Tanggal pengajuan" value={dateLabel(detail.created_at)} />
            </dl>
          </section>

          <section className="space-y-4 border-b border-slate-200 pb-5">
            <div><h3 className="font-semibold">Identitas penagihan klien</h3><p className="mt-0.5 text-xs text-muted-foreground">Data ini menjadi acuan penerima invoice dan faktur pajak.</p></div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Nama pada kontrak" value={clientName} />
              <DetailField label="NPWP" value={clientNpwp} />
              <DetailField label="Bagian / kontak penagihan" value={billingContact} />
              <DetailField label="Alamat penagihan" value={billingAddress} wide />
              <DetailField label="Alamat NPWP / terdaftar" value={clientRegisteredAddress} wide />
              <DetailField label="Telepon klien" value={clientPhone} />
            </dl>
            {(!billingAddress || !clientNpwp || !billingContact || !clientPhone) && <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950">Data penagihan ditarik dari snapshot kontrak dan Master Client yang tertaut{contractClient.nama ? ` (${contractClient.nama})` : ""}. Kolom yang masih kosong pada sumber tersebut perlu dilengkapi atau dikonfirmasi kepada DPM sebelum invoice resmi diterbitkan.</p>}
          </section>

          <section className="space-y-4 border-b border-slate-200 pb-5">
            <div><h3 className="font-semibold">Kontrak dan dokumen pendukung</h3><p className="mt-0.5 text-xs text-muted-foreground">Periksa nilai kontrak dan semua lampiran terkait sebelum menerbitkan tagihan.</p></div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Jenis kontrak" value={contract.jenis_kontrak} />
              <DetailField label="Nilai kontrak" value={contract.nilai_kontrak_idr != null ? amount(contract.nilai_kontrak_valas ?? contract.nilai_kontrak_idr, currency) : null} />
              <DetailField label="Tanggal kontrak" value={dateLabel(contract.tanggal_kontrak)} />
              <DetailField label="Masa berlaku" value={contract.tanggal_mulai || contract.tanggal_selesai ? `${dateLabel(contract.tanggal_mulai)} – ${dateLabel(contract.tanggal_selesai)}` : null} />
              <DetailField label="Kontrak induk / payung" value={contract.kontrak_induk?.nomor_kontrak ? `${contract.kontrak_induk.nomor_kontrak} · ${contract.kontrak_induk.nama_kontrak}` : "Tidak ada"} />
            </dl>
            <dl className="grid gap-x-6 gap-y-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Status Faktur Pajak" value={taxStatus === "TERBIT" ? "Terbit" : taxStatus === "TIDAK_DIPERLUKAN" ? "Tidak diperlukan" : "Belum dicatat"} />
              {taxStatus === "TERBIT" && <>
                <DetailField label="NSFP" value={taxNumber} />
                <DetailField label="Tanggal Faktur Pajak" value={dateLabel(detail.tanggal_faktur_pajak ?? detail.invoice?.tanggal_faktur_pajak)} />
              </>}
              {taxStatus === "TIDAK_DIPERLUKAN" && <DetailField label="Alasan Faktur Pajak tidak diperlukan" value={detail.alasan_faktur_tidak_diperlukan ?? detail.invoice?.alasan_faktur_tidak_diperlukan} wide />}
            </dl>
            <div className="border-t pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lampiran terkait tagihan</p>
              {supportDocuments.length ? [...new Set(supportDocuments.map((document) => document.group))].map((group) => <div key={group} className="mb-3 last:mb-0"><p className="mb-2 text-xs text-muted-foreground">{group}</p><div className="flex flex-wrap gap-2">{supportDocuments.filter((document) => document.group === group).map((document) => <a key={document.label} href={uploadedDocumentUrl(String(document.path))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200"><FileText size={15} />{document.label}<ArrowUpRight size={14} /></a>)}</div></div>) : <p className="text-sm text-muted-foreground">Belum ada lampiran kontrak, proyek, pajak, atau invoice yang terkait.</p>}
            </div>
          </section>

          <InvoiceWorkflowProgress status={String(detail.status)} invoiceStatus={String(detail.invoice?.status ?? "")} taxStatus={String(detail.status_faktur_pajak ?? detail.invoice?.status_faktur_pajak ?? "")} proformaCheckpoints={proformaCheckpoints} paymentCheckpoints={invoiceCheckpoints} proformaDraftReady={proformaDraftReady} proformaReviewRequired={Boolean(detail.proforma_review_required)} proformaReviewReady={detail.proforma_review_ready === true} proformaCustomerApproved={detail.proforma_customer_approved === true} />
          {proformaDraftReady && <InvoiceReviewTimeline title="Validasi proforma dan konfirmasi pelanggan" stages={PROFORMA_REVIEW_STAGES} checkpoints={proformaCheckpoints} />}
          {(detail.status === "PROFORMA_TERBIT" || hasInvoice) && <>
            <section className="rounded-xl border bg-card p-4">
              <div className="mb-3 border-b pb-3"><h3 className="font-semibold">Tahap setelah proforma terbit</h3><p className="mt-0.5 text-xs text-muted-foreground">PJU Admin mengonfirmasi pelanggan, Billing memeriksa dokumen dan mencatat Faktur Pajak, lalu Penguji menerbitkan invoice. Invoice divalidasi Subkoordinator, Kabag/VIP, dan Bendahara Penerimaan.</p></div>
              <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                <li className={`rounded-lg border p-3 ${detail.proforma_customer_approved === true ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">1 - PJU Admin</p><p className="mt-1 text-sm font-medium">Konfirmasi pelanggan</p><p className="mt-1 text-xs text-muted-foreground">Mencatat persetujuan atas proforma yang sudah terbit.</p><p className="mt-2 text-[11px] font-semibold">{detail.proforma_customer_approved === true ? "SELESAI" : "MENUNGGU"}</p></li>
                <li className={`rounded-lg border p-3 ${["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak)) ? "border-emerald-200 bg-emerald-50" : detail.proforma_customer_approved === true ? "border-sky-200 bg-sky-50" : "bg-muted/20"}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">2 - Keu Billing</p><p className="mt-1 text-sm font-medium">Periksa dokumen & catat Faktur Pajak</p><p className="mt-1 text-xs text-muted-foreground">Memvalidasi kelengkapan PNBP dan mencatat pajak sebelum invoice.</p><p className="mt-2 text-[11px] font-semibold">{["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak)) ? "SELESAI" : detail.proforma_customer_approved === true ? "TAHAP BERIKUTNYA" : "MENUNGGU"}</p></li>
                <li className={`rounded-lg border p-3 ${hasInvoice ? "border-emerald-200 bg-emerald-50" : ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak)) ? "border-sky-200 bg-sky-50" : "bg-muted/20"}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">3 - Penguji</p><p className="mt-1 text-sm font-medium">Terbitkan invoice</p><p className="mt-1 text-xs text-muted-foreground">Memilih skema pembayaran Lunas atau Termin.</p><p className="mt-2 text-[11px] font-semibold">{hasInvoice ? "SELESAI" : ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(detail.status_faktur_pajak)) ? "TAHAP BERIKUTNYA" : "MENUNGGU"}</p></li>
                <li className={`rounded-lg border p-3 ${hasInvoice ? "border-sky-200 bg-sky-50" : "bg-muted/20"}`}><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">4 - Subkoordinator Keuangan</p><p className="mt-1 text-sm font-medium">Validasi invoice</p><p className="mt-1 text-xs text-muted-foreground">Memeriksa nilai, skema pembayaran, dan dokumen.</p><p className="mt-2 text-[11px] font-semibold">{hasInvoice ? "TAHAP BERIKUTNYA" : "MENUNGGU"}</p></li>
                <li className="rounded-lg border bg-muted/20 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">5 - Kabag Umum / VIP</p><p className="mt-1 text-sm font-medium">Persetujuan invoice</p><p className="mt-1 text-xs text-muted-foreground">Tahap setelah persetujuan Subkoordinator.</p><p className="mt-2 text-[11px] font-semibold">MENUNGGU</p></li>
                <li className="rounded-lg border bg-muted/20 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">6 - Bendahara Penerimaan</p><p className="mt-1 text-sm font-medium">Validasi invoice & catat penerimaan</p><p className="mt-1 text-xs text-muted-foreground">Memeriksa invoice, lalu mencatat uang masuk beserta bukti bank.</p><p className="mt-2 text-[11px] font-semibold">MENUNGGU</p></li>
                <li className="rounded-lg border bg-muted/20 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">7 - PJU Admin & Manager Operasional</p><p className="mt-1 text-sm font-medium">Verifikasi pembayaran dan posting lunas</p><p className="mt-1 text-xs text-muted-foreground">PJU Admin memverifikasi pembayaran; Manager Operasional memposting status lunas.</p><p className="mt-2 text-[11px] font-semibold">MENUNGGU</p></li>
              </ol>
            </section>
            {hasInvoice && <InvoiceReviewTimeline title="Verifikasi penerimaan pembayaran" stages={PAYMENT_REVIEW_STAGES} checkpoints={invoiceCheckpoints} />}
          </>}
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b bg-muted/20 px-4 py-3"><h3 className="font-semibold">Job dan laporan hasil</h3><p className="mt-0.5 text-xs text-muted-foreground">Periksa ruang lingkup dan dokumen hasil yang mendukung tagihan setiap Job.</p></div>
            <div className="divide-y">
              {jobs.map((line) => {
                const job = (line.job ?? {}) as Row;
                const reports = Array.isArray(job.bukti_hasil_list) ? job.bukti_hasil_list as Row[] : [];
                const report = reports[0];
                const latestReview = Array.isArray(report?.review_list) ? report.review_list[0] as Row | undefined : undefined;
                const ros = Array.isArray(job.ro_list) ? job.ro_list as Row[] : [];
                return <article key={String(line.id)} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <div className="min-w-0">
                    <p className="font-medium">{job.nomor_job ?? "Job"} · {job.nama_job ?? "Nama Job belum diisi"}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">DPM pemilik: {job.unit_pemilik?.nama_unit ?? "Belum ditetapkan"}{ros.length ? ` · RO ${ros.map((ro) => ro.kode_ro).filter(Boolean).join(", ")}` : ""}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Kategori pekerjaan: {String(job.kategori_job ?? "Belum ditetapkan").replaceAll("_", " ")} · Keluaran: {jobOutputLabel(job.jenis_bukti_hasil)}</p>
                    <div className="mt-3 border-l-2 border-slate-200 pl-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Laporan / dokumen hasil</p>
                          {report ? <><p className="mt-1 text-sm font-medium">{report.jenis_laporan} · {report.nomor_laporan}</p><p className="mt-0.5 text-xs text-muted-foreground">Versi {report.versi} · tanggal {dateLabel(report.tanggal_laporan)} · status {String(report.status ?? "Belum diketahui").replaceAll("_", " ")}</p><p className="mt-0.5 text-xs text-muted-foreground">Diunggah oleh {report.pengunggah?.nama ?? "Belum tercatat"}{latestReview ? ` · Pemeriksaan terakhir: ${String(latestReview.keputusan ?? "").replaceAll("_", " ")} oleh ${latestReview.reviewer?.nama ?? "Belum tercatat"}` : ""}</p></> : <p className="mt-1 text-sm text-amber-800">Belum ada laporan hasil yang terhubung ke Job ini.</p>}
                        </div>
                        {report?.status === "FINAL_VERIFIED" && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">Final verified</span>}
                      </div>
                      {report?.file_path && <a href={uploadedDocumentUrl(String(report.file_path), true)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">{report.jenis_laporan === "LHU" ? "Buka PDF LHU" : "Buka dokumen hasil"}<ArrowUpRight size={14} /></a>}
                    </div>
                  </div>
                  <div className="text-left lg:min-w-44 lg:text-right"><p className="text-xs text-muted-foreground">Nilai netto Job</p><p className="mt-1 font-semibold tabular-nums">{amount(line.nilai_netto_valas ?? line.nilai_netto_idr, currency)}</p></div>
                </article>;
              })}
            </div>
            <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-3 text-sm"><span className="font-semibold">Total netto pengajuan</span><span className="font-semibold tabular-nums">{amount(detail.total_netto_valas ?? detail.nilai_netto_idr, currency)}</span></div>
          </section>
          {(detail.catatan_pemohon || detail.catatan_billing) && <div className="grid gap-2 sm:grid-cols-2">
            {detail.catatan_pemohon && <div className="rounded-md border bg-muted/20 px-3 py-2.5 text-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Catatan DPM</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_pemohon}</p></div>}
            {detail.catatan_billing && <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950"><p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Catatan Billing</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_billing}</p></div>}
          </div>}
          {proformaDraftReady && <section className="rounded-lg border border-sky-200 bg-sky-50 p-3 sm:p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 font-semibold text-sky-950"><FileText size={16} /> {detail.status === "PROFORMA_TERBIT" ? "Proforma terbit" : "Draft proforma untuk validasi"}</div>{detail.nomor_proforma && <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-sky-900">{detail.nomor_proforma}</span>}</div><dl className="mt-3 grid gap-2 sm:grid-cols-3"><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">DPP</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.dpp_valas ?? detail.dpp_idr, currency)}</dd></div><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">PPN</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.ppn_valas ?? detail.ppn_idr, currency)}</dd></div><div className="rounded-md bg-white/90 px-3 py-2"><dt className="text-xs text-sky-800">Total tagihan</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.bruto_valas ?? detail.bruto_idr, currency)}</dd></div></dl>{currency === "USD" && <p className="mt-2 text-xs text-sky-800">Kurs pajak {detail.kurs_pajak_snapshot} pada {String(detail.tanggal_kurs_pajak ?? "").slice(0, 10)}. Snapshot ini dipakai pada invoice resmi.</p>}</section>}
          {detail.status === "INVOICE_TERBIT" && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"><div className="flex items-center gap-2 font-medium"><Check size={16} /> Invoice {detail.invoice?.nomor_invoice ?? "resmi sudah diterbitkan"}</div><div className="mt-3 grid gap-2 border-t border-emerald-200 pt-3 sm:grid-cols-2"><div><p className="text-xs text-emerald-800">Status Faktur Pajak</p><p className="mt-0.5 font-medium">{detail.invoice?.status_faktur_pajak === "TERBIT" ? "Terbit" : detail.invoice?.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? "Tidak diperlukan" : "Belum dicatat"}</p></div>{detail.invoice?.nsfp && <div><p className="text-xs text-emerald-800">NSFP</p><p className="mt-0.5 font-medium tabular-nums">{detail.invoice.nsfp}</p></div>}{detail.invoice?.file_faktur_pajak && <a href={uploadedDocumentUrl(String(detail.invoice.file_faktur_pajak))} target="_blank" rel="noreferrer" className="font-medium text-emerald-800 underline underline-offset-2">Lihat PDF Faktur Pajak</a>}{detail.invoice?.alasan_faktur_tidak_diperlukan && <div className="sm:col-span-2"><p className="text-xs text-emerald-800">Alasan</p><p className="mt-0.5 whitespace-pre-wrap">{detail.invoice.alasan_faktur_tidak_diperlukan}</p></div>}</div></div>}
        </>}
      </Modal>

      <Modal open={Boolean(action)} onClose={() => !mutation.isPending && setAction(null)} title={action === "correction" ? "Minta perbaikan pengajuan" : action === "proforma" ? "Siapkan draft proforma" : "Terbitkan invoice resmi"} description={action === "correction" ? "Tuliskan hal yang perlu diperbaiki oleh DPM/PJU Admin." : action === "proforma" ? "Tetapkan hitungan pajak dan simpan pratinjau. Draft akan diperiksa berjenjang; setelah disetujui, draft yang sama otomatis menjadi proforma." : "Konfirmasi tanggal dan skema pembayaran. Dokumen dan Faktur Pajak sudah dicatat pada tahap sebelumnya."} size={action === "proforma" ? "lg" : "md"} bodyClassName={action === "proforma" ? "space-y-5 bg-slate-50/40" : "space-y-4"} footer={<><Button variant="outline" onClick={() => setAction(null)}>Batal</Button><Button disabled={mutation.isPending} onClick={startMutation}>{mutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : action === "correction" ? <RotateCcw size={15} /> : action === "issue" ? <FileText size={15} /> : <FileCheck2 size={15} />} {action === "correction" ? "Kirim catatan" : action === "proforma" ? "Simpan draft & ajukan validasi" : "Terbitkan invoice"}</Button></>}>
        {action === "correction" && <label className="grid gap-1.5 text-sm">Catatan perbaikan *<textarea className="min-h-28 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Jelaskan data yang harus diperbaiki oleh DPM" /></label>}
        {action === "proforma" && <>
          <section className="overflow-hidden rounded-xl border border-sky-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-100 bg-gradient-to-r from-sky-50 to-white px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 rounded-lg bg-sky-100 p-2 text-sky-800"><Calculator size={18} /></span>
                <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Dasar penerbitan</p><h3 className="mt-0.5 truncate text-sm font-semibold">{project.nama_proyek ?? "Pengajuan invoice proyek"}</h3><p className="mt-1 text-xs text-muted-foreground">{clientName || "Klien belum tercatat"}{detail.termin?.nomor_termin ? ` · Termin ${detail.termin.nomor_termin}` : ""}</p></div>
              </div>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">Mata uang {currency}</span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">Tarif PPN (%)<Input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label>
                {currency === "USD" && <>
                  <label className="grid gap-1.5 text-sm font-medium">Kurs pajak (IDR/USD) *<Input type="number" min="0" step="0.00000001" value={taxFx} onChange={(event) => setTaxFx(event.target.value)} placeholder="Contoh: 15800" /></label>
                  <label className="grid gap-1.5 text-sm font-medium">Tanggal kurs pajak *<Input type="date" value={taxFxDate} onChange={(event) => setTaxFxDate(event.target.value)} /></label>
                </>}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">DPP dihitung sebesar 11/12 dari netto, kemudian PPN dihitung sesuai tarif yang diisi. {currency === "USD" ? "Kurs dan tanggal kurs menjadi snapshot dasar pajak draft proforma." : "Nilai ini disimpan sebagai draft untuk ditinjau validator; nomor proforma resmi terbit setelah semua tahap disetujui."}</p>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Pratinjau perhitungan</h3><p className="mt-0.5 text-xs text-muted-foreground">Periksa netto, dasar PPN, dan total sebelum disimpan.</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">PPN {previewTaxValid ? `${previewTaxRate}%` : "Tarif tidak valid"}</span></div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <TaxPreviewItem label="Netto diajukan" value={amount(nettoForTax, currency)} />
              <TaxPreviewItem label="DPP · 11/12 netto" value={previewTaxValid ? amount(previewDpp, currency) : "—"} note={currency === "USD" && previewFxValid ? `Setara ${formatRupiah(previewDppIdr)}` : undefined} />
              <TaxPreviewItem label={`PPN · ${previewTaxValid ? `${previewTaxRate}%` : "—"}`} value={previewTaxValid ? amount(previewPpn, currency) : "—"} note={currency === "USD" ? previewFxValid ? `Setara ${formatRupiah(previewPpnIdr)} pada kurs pajak` : "Masukkan kurs untuk melihat nilai IDR" : undefined} />
              <TaxPreviewItem label="Total proforma" value={previewTaxValid ? amount(nettoForTax + previewPpn, currency) : "—"} note="Netto + PPN" emphasized />
            </div>
          </section>

          <label className="grid gap-1.5 text-sm font-medium">Catatan Billing <span className="font-normal text-muted-foreground">Opsional · konteks internal dan DPM</span><textarea className="min-h-24 rounded-lg border border-input bg-background px-3 py-2 font-normal" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tambahkan catatan yang perlu diketahui DPM" /></label>
        </>}
        {action === "issue" && <>
          <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm">Tanggal terbit *<Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label><label className="grid gap-1.5 text-sm">Jatuh tempo<Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label></div>
          <label className="grid max-w-sm gap-1.5 text-sm">Skema pembayaran<select className="h-10 rounded-md border border-input bg-background px-3" value={paymentScheme} onChange={(event) => setPaymentScheme(event.target.value as "LUNAS" | "TERMIN")}><option value="LUNAS">Lunas · satu kali pembayaran</option><option value="TERMIN">Termin · sesuai jadwal kontrak</option></select><span className="text-xs text-muted-foreground">Skema ini mengatur cara penagihan. Pembayaran tetap dicatat Bendahara Penerimaan.</span></label>
        </>}
        {(formError || mutation.isError) && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{formError || mutation.error?.message || "Aksi gagal."}</p>}
      </Modal>
    </>
  );
}
