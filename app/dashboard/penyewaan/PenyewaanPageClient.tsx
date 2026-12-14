"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, FileText, Plus, RefreshCw, Search, Send, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MoneyInput } from "@/components/ui/money-input";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, bodyData, requestHrisApi, uploadHrisFile, uploadHrisForm } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type TermDraft = { persentase: string; jatuh_tempo: string; syarat_tagihan: string };
type ContractForm = {
  client_id: string; unit_host_id: string; jenis_pelayanan_id: string; layanan_id: string;
  nama_kontrak: string; nomor_kontrak: string; tanggal_mulai_kontrak: string;
  tanggal_selesai_kontrak: string; tanggal_penyewaan: string; tarif_dikenakan: string;
  kebutuhan: string; kategori_tarif: string; persentase_batas_tarif: string;
  mode_tagihan: "SEKALIGUS" | "TERMIN"; referensi_kontrak_payung: string; catatan: string;
};

const LIMIT = 50_000_000;
const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const blankForm = (): ContractForm => ({
  client_id: "", unit_host_id: "", jenis_pelayanan_id: "", layanan_id: "", nama_kontrak: "", nomor_kontrak: "",
  tanggal_mulai_kontrak: today(), tanggal_selesai_kontrak: "", tanggal_penyewaan: today(), tarif_dikenakan: "",
  kebutuhan: "1", kategori_tarif: "UMUM", persentase_batas_tarif: "100", mode_tagihan: "SEKALIGUS",
  referensi_kontrak_payung: "", catatan: "",
});
function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}
function payload<T = Row>(value: unknown): T | null {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object" && "data" in current; depth += 1) current = current.data;
  return current && typeof current === "object" ? current as T : null;
}
function displayDate(value: unknown) {
  if (!value) return "—";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("id-ID");
}
function statusTone(status: string): "ok" | "warn" | "danger" | "neutral" {
  if (["AKTIF", "LUNAS", "INVOICE_TERBIT", "DIREKONSILIASI", "DISETUJUI"].includes(status)) return "ok";
  if (["DIAJUKAN", "PROFORMA_TERBIT", "MENUNGGU_PEMBAYARAN", "MENUNGGU_KETUA_KELOMPOK"].includes(status)) return "warn";
  if (["DIBATALKAN", "DITOLAK", "DITOLAK_KEUANGAN"].includes(status)) return "danger";
  return "neutral";
}
function statusLabel(status: string) {
  const labels: Record<string, string> = { DRAFT: "Draft", MENUNGGU_PEMBAYARAN: "Menunggu pembayaran", MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok", DISETUJUI: "Disetujui", DITOLAK: "Ditolak", AKTIF: "Aktif", SELESAI: "Selesai", DIBATALKAN: "Dibatalkan", DIAJUKAN: "Menunggu Billing", PROFORMA_TERBIT: "Proforma terbit", INVOICE_TERBIT: "Invoice terbit", DITERBITKAN: "Ditagihkan", SEBAGIAN_DIBAYAR: "Dibayar sebagian", TERCATAT: "Diterima", DIREKONSILIASI: "Dicocokkan ke invoice", LUNAS: "Lunas" };
  return labels[status] ?? status.replaceAll("_", " ");
}

export default function PenyewaanPageClient() {
  const [tab, setTab] = useState<"kontrak" | "tagihan">("kontrak");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("__all");
  const [page, setPage] = useState(1);
  const [openCreate, setOpenCreate] = useState(false);
  const [detailContractId, setDetailContractId] = useState<string | null>(null);
  const [detailRequest, setDetailRequest] = useState<Row | null>(null);
  const [requestStatus, setRequestStatus] = useState("__all");
  const [form, setForm] = useState<ContractForm>(blankForm());
  const [terms, setTerms] = useState<TermDraft[]>([{ persentase: "100", jatuh_tempo: "", syarat_tagihan: "" }]);
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [issueError, setIssueError] = useState("");
  const [proformaTarget, setProformaTarget] = useState<Row | null>(null);
  const [issueTarget, setIssueTarget] = useState<Row | null>(null);
  const [tanggalTerbit, setTanggalTerbit] = useState(today());
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState("");
  const [taxStatus, setTaxStatus] = useState<"TERBIT" | "TIDAK_DIPERLUKAN">("TIDAK_DIPERLUKAN");
  const [nsfp, setNsfp] = useState("");
  const [taxReason, setTaxReason] = useState("");
  const [taxFile, setTaxFile] = useState<File | null>(null);
  const [taxRate, setTaxRate] = useState("12");
  const [billingNote, setBillingNote] = useState("");
  const [advanceTarget, setAdvanceTarget] = useState<Row | null>(null);
  const [advanceMethod, setAdvanceMethod] = useState<"TRANSFER" | "EDC">("TRANSFER");
  const [advanceDate, setAdvanceDate] = useState(today());
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceReference, setAdvanceReference] = useState("");
  const [advanceSender, setAdvanceSender] = useState("");
  const [advanceNote, setAdvanceNote] = useState("");
  const [advanceAccount, setAdvanceAccount] = useState("");
  const [advanceFile, setAdvanceFile] = useState<File | null>(null);
  const [advanceError, setAdvanceError] = useState("");
  const [reviewTarget, setReviewTarget] = useState<Row | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const user = useCurrentUser();
  const role = user.data?.role?.toLowerCase() ?? "";
  const canCreate = ["superadmin", "pilt", "pilt_pemtek", "pju_admin"].includes(role);
  const canBill = ["superadmin", "keu_billing"].includes(role);
  const canReceiveAdvance = ["superadmin", "pilt_kasir"].includes(role);
  const canReviewContract = ["superadmin", "ketua_kelompok"].includes(role);
  const thresholdInfo = use_query({ tag: "penyewaan", method: "options", params: {}, queryFn: () => requestHrisApi("/api/penyewaan/options") });
  const options = payload<Row>(thresholdInfo.data) ?? {};
  const categories = Array.isArray(options.kategori_tarif) ? options.kategori_tarif as Row[] : [];
  const clients = Array.isArray(options.client) ? options.client as Row[] : [];
  const units = Array.isArray(options.unit_kerja) ? options.unit_kerja as Row[] : [];
  const accounts = Array.isArray(options.rekening) ? options.rekening as Row[] : [];
  const serviceGroups = Array.isArray(options.jenis) ? options.jenis as Row[] : [];
  const serviceGroup = serviceGroups.find((item) => String(item.id) === form.jenis_pelayanan_id);
  const services = Array.isArray(serviceGroup?.layanan_list) ? serviceGroup.layanan_list as Row[] : [];
  const selectedService = services.find((item) => String(item.id) === form.layanan_id);
  const clientComboboxOptions = useMemo(() => clients.map((client) => ({
    value: String(client.id), label: String(client.nama), badges: client.npwp ? [`NPWP ${client.npwp}`] : [],
  })), [clients]);
  const unitComboboxOptions = useMemo(() => [
    { value: "", label: "Belum ditetapkan" },
    ...units.map((unit) => ({ value: String(unit.id), label: `${unit.kode_unit ?? ""} — ${unit.nama_unit ?? "Unit kerja"}` })),
  ], [units]);
  const serviceGroupComboboxOptions = useMemo(() => serviceGroups.map((group) => ({ value: String(group.id), label: String(group.nama) })), [serviceGroups]);
  const serviceComboboxOptions = useMemo(() => services.map((service) => ({
    value: String(service.id), label: `${service.kode} — ${service.nama}`,
    badges: [`${formatRupiah(Number(service.tarif_normal))}/${service.satuan}`],
  })), [services]);
  const categoryComboboxOptions = useMemo(() => categories.map((category) => ({
    value: String(category.key), label: String(category.label), badges: [`Batas ${category.max}%`],
  })), [categories]);
  const accountComboboxOptions = useMemo(() => accounts.map((account) => ({
    value: String(account.id),
    label: `${account.nama_bank} · ${account.nomor_rekening}`,
    badges: [String(account.nama_rekening ?? "")].filter(Boolean),
  })), [accounts]);
  const contractValue = Math.round((Number(form.tarif_dikenakan) || 0) * (Number(form.kebutuhan) || 0));
  const needsUpfront = contractValue <= LIMIT;
  const pctTotal = terms.reduce((sum, term) => sum + (Number(term.persentase) || 0), 0);
  const contractQuery = use_query({
    tag: "penyewaan", method: "contracts", params: { query: query || undefined, status: status === "__all" ? undefined : status, page, limit: 10 },
    queryFn: (params) => requestHrisApi(`/api/penyewaan/kontrak?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])).toString()}`),
  });
  const requestQuery = use_query({
    tag: "penyewaan", method: "invoice-queue", params: { query: query || undefined, status: requestStatus === "__all" ? undefined : requestStatus, page, limit: 10 },
    enabled: tab === "tagihan" && (canBill || canCreate),
    queryFn: (params) => requestHrisApi(`/api/penyewaan/pengajuan-invoice?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])).toString()}`),
  });
  const detailContractQuery = use_query({
    tag: "penyewaan", method: "contract-detail", params: { id: detailContractId ?? "" }, enabled: Boolean(detailContractId),
    queryFn: ({ id }) => requestHrisApi(`/api/penyewaan/kontrak/${id}`),
  });
  const contractRows = rowsOf(contractQuery.data);
  const requestRows = rowsOf(requestQuery.data);
  const contractMeta = (contractQuery.data as any)?.pagination;
  const requestMeta = (requestQuery.data as any)?.pagination;
  const contractTotalPages = Number(contractMeta?.total_pages ?? 1);
  const requestTotalPages = Number(requestMeta?.total_pages ?? 1);
  const activeTotalPages = tab === "kontrak" ? contractTotalPages : requestTotalPages;
  const activeTotalRows = Number(tab === "kontrak" ? contractMeta?.total_datas ?? contractRows.length : requestMeta?.total_datas ?? requestRows.length);
  const detailContract = payload<Row>(detailContractQuery.data);
  const advanceReceived = Number(advanceTarget?.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT" && !item.pengajuan_invoice_penyewaan_id).reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);
  const advanceRemaining = Math.max(0, Number(advanceTarget?.target_bruto_dimuka ?? 0) - advanceReceived);
  const issueAdvanceTotal = Number(issueTarget?.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT").reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);

  const createMutation = use_mutation<unknown, Error, void>({
    tag: "penyewaan", method: "create-contract", invalidateKeys: [apiQueryKeys.resource("penyewaan")], successMessage: "Kontrak dikirim kepada Ketua Kelompok untuk divalidasi.",
    mutationFn: async () => {
      if (!contractFile) throw new Error("PDF kontrak wajib diunggah.");
      if (!form.client_id || !form.unit_host_id || !form.jenis_pelayanan_id || !form.layanan_id || !form.nama_kontrak.trim() || !form.nomor_kontrak.trim()) throw new Error("Lengkapi pelanggan, unit host, layanan, nama, dan nomor kontrak.");
      if (!form.tanggal_selesai_kontrak || !form.tanggal_penyewaan) throw new Error("Lengkapi semua tanggal kontrak dan penyewaan.");
      if (contractValue <= 0) throw new Error("Nilai kontrak harus lebih dari nol.");
      if (needsUpfront && form.mode_tagihan !== "SEKALIGUS") throw new Error("Kontrak sampai Rp50 juta wajib dibayar sekaligus di muka.");
      if (form.mode_tagihan === "TERMIN" && Math.round(pctTotal * 100) / 100 !== 100) throw new Error("Total persentase termin harus tepat 100%.");
      const uploadResult = await uploadHrisFile("/api/penyewaan/upload-kontrak", contractFile);
      const uploaded = bodyData<Row>(uploadResult);
      if (!uploaded?.path) throw new Error("Path file kontrak tidak diterima dari server.");
      const termList = form.mode_tagihan === "SEKALIGUS" ? undefined : terms.map((term, index) => ({ nomor_termin: index + 1, persentase: Number(term.persentase), jatuh_tempo: term.jatuh_tempo || undefined, syarat_tagihan: term.syarat_tagihan.trim() || undefined }));
      return requestHrisApi("/api/penyewaan/kontrak", { method: "POST", body: JSON.stringify({
        client_id: form.client_id, unit_host_id: form.unit_host_id || undefined, jenis_pelayanan_id: form.jenis_pelayanan_id, layanan_id: form.layanan_id,
        nama_kontrak: form.nama_kontrak.trim(), nomor_kontrak: form.nomor_kontrak.trim(), tanggal_mulai_kontrak: form.tanggal_mulai_kontrak,
        tanggal_selesai_kontrak: form.tanggal_selesai_kontrak, tanggal_penyewaan: form.tanggal_penyewaan, tarif_dikenakan: Number(form.tarif_dikenakan),
        kebutuhan: Number(form.kebutuhan), kategori_tarif: form.kategori_tarif, persentase_batas_tarif: Number(form.persentase_batas_tarif),
        mode_tagihan: form.mode_tagihan, file_kontrak_path: uploaded.path, referensi_kontrak_payung: form.referensi_kontrak_payung || undefined,
        catatan: form.catatan || undefined, termin_list: termList,
      }) });
    },
    onSuccess: () => { setOpenCreate(false); setForm(blankForm()); setTerms([{ persentase: "100", jatuh_tempo: "", syarat_tagihan: "" }]); setContractFile(null); },
  });
  const requestMutation = use_mutation<unknown, Error, { contractId: string; termId: string }>({
    tag: "penyewaan", method: "submit-invoice-request", invalidateKeys: [apiQueryKeys.resource("penyewaan")], successMessage: "Tagihan penyewaan dikirim ke antrean Billing.",
    mutationFn: ({ contractId, termId }) => requestHrisApi(`/api/penyewaan/kontrak/${contractId}/pengajuan-invoice`, { method: "POST", body: JSON.stringify({ termin_id: termId }) }),
  });
  const proformaMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan", method: "issue-proforma", invalidateKeys: [apiQueryKeys.resource("penyewaan")], successMessage: "Proforma penyewaan diterbitkan.",
    mutationFn: ({ id }) => requestHrisApi(`/api/penyewaan/pengajuan-invoice/${id}/proforma`, { method: "POST", body: JSON.stringify({ tarif_ppn: Number(taxRate), catatan_billing: billingNote || undefined }) }),
    onSuccess: () => { setProformaTarget(null); setBillingNote(""); },
  });
  const issueMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan", method: "issue-invoice", invalidateKeys: [apiQueryKeys.resource("penyewaan"), apiQueryKeys.resource("keuanganInvoiceDanSettlement"), apiQueryKeys.resource("mutasiBank")], successMessage: (_data, { id }) => {
      const request = requestRows.find((row) => String(row.id) === id);
      return Number(request?.kontrak?.nilai_kontrak ?? 0) <= LIMIT
        ? "Invoice akhir Penyewaan terbit, uang muka otomatis dicocokkan, dan invoice berstatus lunas."
        : "Invoice Penyewaan berhasil diterbitkan.";
    },
    mutationFn: async ({ id }) => {
      if (taxStatus === "TERBIT" && (!taxFile || !/^\d{17}$/.test(nsfp))) throw new Error("NSFP 17 digit dan PDF Faktur Pajak wajib diisi.");
      if (taxStatus === "TIDAK_DIPERLUKAN" && !taxReason.trim()) throw new Error("Isi alasan Faktur Pajak tidak diperlukan.");
      return uploadHrisForm(`/api/penyewaan/pengajuan-invoice/${id}/terbitkan`, {
        tanggal_terbit: tanggalTerbit, tanggal_jatuh_tempo: tanggalJatuhTempo, status_faktur_pajak: taxStatus,
        nsfp: taxStatus === "TERBIT" ? nsfp : "", alasan_faktur_tidak_diperlukan: taxStatus === "TIDAK_DIPERLUKAN" ? taxReason : "",
      }, taxStatus === "TERBIT" ? taxFile ?? undefined : undefined);
    },
    onSuccess: () => { setIssueTarget(null); setTaxFile(null); setNsfp(""); setTaxReason(""); setIssueError(""); },
  });
  const advanceMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan", method: "record-advance", invalidateKeys: [apiQueryKeys.resource("penyewaan"), apiQueryKeys.resource("mutasiBank")], successMessage: (_data, { id }) => {
      const contract = contractRows.find((row) => String(row.id) === id);
      const alreadyReceived = Number(contract?.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT").reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);
      const isFull = alreadyReceived + Number(advanceAmount) >= Number(contract?.target_bruto_dimuka ?? 0);
      return isFull ? "Pembayaran dimuka lunas. Kontrak aktif dan penyewaan dapat dimulai." : "Penerimaan dicatat. Pelunasan diperlukan sebelum penyewaan dimulai.";
    },
    mutationFn: async ({ id }) => {
      if (!advanceAccount || !advanceDate || !advanceAmount || !advanceReference.trim() || !advanceFile) throw new Error("Rekening, tanggal, nominal, referensi bank, dan bukti penerimaan wajib diisi.");
      return uploadHrisForm(`/api/penyewaan/kontrak/${id}/penerimaan-dimuka`, {
        rekening_id: advanceAccount,
        metode: advanceMethod,
        tanggal_transaksi: advanceDate,
        nominal: advanceAmount,
        referensi_bank: advanceReference.trim(),
        nama_pengirim: advanceSender.trim(),
        keterangan: advanceNote.trim(),
      }, advanceFile);
    },
    onSuccess: () => { setAdvanceTarget(null); setAdvanceFile(null); setAdvanceError(""); setAdvanceAmount(""); setAdvanceReference(""); setAdvanceSender(""); setAdvanceNote(""); },
  });
  const reviewMutation = use_mutation<unknown, Error, { id: string; keputusan: "DISETUJUI" | "DITOLAK" }>({
    tag: "penyewaan", method: "review-contract", invalidateKeys: [apiQueryKeys.resource("penyewaan")],
    successMessage: (_data, { keputusan }) => keputusan === "DISETUJUI" ? "Kontrak disetujui. Tahap pembayaran dimuka terbuka." : "Kontrak penyewaan ditolak.",
    mutationFn: ({ id, keputusan }) => {
      if (keputusan === "DITOLAK" && !reviewNote.trim()) throw new Error("Isi alasan penolakan terlebih dahulu.");
      return requestHrisApi(`/api/penyewaan/kontrak/${id}/validasi`, { method: "POST", body: JSON.stringify({ keputusan, catatan: reviewNote.trim() || undefined }) });
    },
    onSuccess: () => { setReviewTarget(null); setReviewNote(""); },
  });
  const completeMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan", method: "complete-contract", invalidateKeys: [apiQueryKeys.resource("penyewaan")], successMessage: "Penyewaan ditandai selesai. Tagihan akhir dapat diajukan ke Billing.",
    mutationFn: ({ id }) => requestHrisApi(`/api/penyewaan/kontrak/${id}/selesai`, { method: "POST" }),
  });
  const reconcileAdvanceMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan", method: "reconcile-advance", invalidateKeys: [apiQueryKeys.resource("penyewaan"), apiQueryKeys.resource("keuanganInvoiceDanSettlement"), apiQueryKeys.resource("mutasiBank")], successMessage: "Uang muka dicocokkan ke invoice akhir; status invoice menjadi lunas.",
    mutationFn: ({ id }) => requestHrisApi(`/api/penyewaan/pengajuan-invoice/${id}/rekonsiliasi-dimuka`, { method: "POST" }),
  });

  function updateForm<K extends keyof ContractForm>(key: K, value: ContractForm[K]) { setForm((current) => ({ ...current, [key]: value })); }
  function openNewContract() {
    setError("");
    setForm(blankForm());
    setTerms([{ persentase: "100", jatuh_tempo: "", syarat_tagihan: "" }]);
    setContractFile(null);
    setOpenCreate(true);
  }
  function beginInvoiceIssue(row: Row) {
    setIssueTarget(row);
    setIssueError("");
    setTanggalTerbit(today());
    setTanggalJatuhTempo("");
    setTaxStatus("TIDAK_DIPERLUKAN");
    setTaxFile(null);
    setTaxReason("");
  }
  function beginAdvanceReceipt(row: Row) {
    setAdvanceTarget(row);
    setAdvanceMethod("TRANSFER");
    setAdvanceDate(today());
    setAdvanceAmount("");
    setAdvanceReference("");
    setAdvanceSender(String(row.nama_pelanggan_snapshot ?? ""));
    setAdvanceNote("");
    setAdvanceAccount("");
    setAdvanceFile(null);
    setAdvanceError("");
  }

  const filters = useMemo(() => [{ value: "__all", label: "Semua status" }, { value: "MENUNGGU_KETUA_KELOMPOK", label: "Menunggu Ketua Kelompok" }, { value: "DITOLAK", label: "Ditolak" }, { value: "DRAFT", label: "Draft" }, { value: "MENUNGGU_PEMBAYARAN", label: "Menunggu pembayaran dimuka" }, { value: "AKTIF", label: "Aktif" }, { value: "SELESAI", label: "Selesai" }, { value: "DIBATALKAN", label: "Dibatalkan" }], []);

  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-gradient-to-r from-white to-amber-50 p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">Modul terpisah · Pengelolaan sewa</p>
          <h1 className="mt-1 text-2xl font-bold">Penyewaan</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Kelola validasi kontrak, pembayaran dimuka, masa sewa, dan penerbitan tagihan akhir.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {role === "superadmin" && <Button variant="outline" render={<Link href="/dashboard/penyewaan/master" />}>Master layanan sewa <ArrowRight /></Button>}
          {canCreate && <Button onClick={openNewContract}><Plus /> Catat kontrak</Button>}
        </div>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-3 !p-4 sm:flex-row sm:items-center sm:justify-between sm:!p-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{tab === "kontrak" ? "Kontrak Penyewaan" : "Antrean tagihan"}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{tab === "kontrak" ? "Lihat kontrak, nilai, jadwal, dan progres setiap tagihan." : "Pantau pengajuan, proforma, penerimaan uang muka, dan invoice akhir."}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Daftar Penyewaan">
              <button type="button" role="tab" aria-selected={tab === "kontrak"} onClick={() => { setTab("kontrak"); setPage(1); }} className={`inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium transition-colors ${tab === "kontrak" ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>Kontrak</button>
              {(canBill || canCreate) && <button type="button" role="tab" aria-selected={tab === "tagihan"} onClick={() => { setTab("tagihan"); setPage(1); }} className={`inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium transition-colors ${tab === "tagihan" ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>Antrean tagihan</button>}
            </div>
            <Button variant="outline" size="sm" className="h-9" onClick={() => { void contractQuery.refetch(); if (canBill || canCreate) void requestQuery.refetch(); }}><RefreshCw size={14} /> Muat ulang</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-3 !p-4 sm:grid-cols-[minmax(0,1fr)_13rem] sm:!p-5">
          <label className="relative min-w-0"><span className="mb-1.5 block text-xs font-medium text-slate-700">Kata kunci</span><Search className="absolute left-3 top-[2.35rem] size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={tab === "kontrak" ? "ID, nomor kontrak, pelanggan, atau layanan" : "Nomor kontrak atau nama pelanggan"} className="h-9 pl-9 text-sm" /></label>
          {tab === "kontrak" ? <label className="grid gap-1.5 text-xs font-medium text-slate-700"><span>Status kontrak</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"><option value="__all">Semua status</option>{filters.slice(1).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label> : <label className="grid gap-1.5 text-xs font-medium text-slate-700"><span>Status tagihan</span><select value={requestStatus} onChange={(event) => { setRequestStatus(event.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"><option value="__all">Semua status</option><option value="DIAJUKAN">Menunggu Billing</option><option value="PERLU_PERBAIKAN">Perlu perbaikan</option><option value="PROFORMA_TERBIT">Proforma terbit</option><option value="INVOICE_TERBIT">Invoice terbit</option><option value="DIBATALKAN">Dibatalkan</option><option value="DITERBITKAN">Menunggu pelunasan</option><option value="SEBAGIAN_DIBAYAR">Dibayar sebagian</option><option value="LUNAS">Lunas</option></select></label>}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div><h2 className="text-sm font-semibold text-slate-900">{tab === "kontrak" ? "Daftar kontrak" : "Daftar pengajuan tagihan"}</h2><p className="mt-0.5 text-[11px] text-muted-foreground">{activeTotalRows} data, urutan terbaru lebih dulu</p></div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">Halaman {page} dari {Math.max(1, activeTotalPages)}</span>
        </div>
        {tab === "kontrak" ? (
          contractQuery.isLoading ? <p className="py-12 text-center text-sm text-muted-foreground">Memuat kontrak sewa...</p> : contractQuery.isError ? <EmptyData label="Daftar kontrak belum dapat dimuat." action={<Button variant="outline" size="sm" onClick={() => void contractQuery.refetch()}>Coba lagi</Button>} /> : (
            <DataTable hideSearch hidePagination tableClassName="table-fixed" tableContainerClassName="!rounded-none !border-0 !shadow-none" rows={contractRows} rowKey={(row) => String(row.id)} columns={[
              { key: "contract", header: "Kontrak / Pelanggan", className: "min-w-56", render: (row) => <div className="min-w-0"><div className="truncate font-semibold" title={`${row.id_kontrak} - ${row.nama_kontrak}`}>{row.id_kontrak} - {row.nama_kontrak}</div><div className="mt-0.5 truncate text-xs text-muted-foreground" title={`${row.nomor_kontrak} - ${row.nama_pelanggan_snapshot}`}>{row.nomor_kontrak} - {row.nama_pelanggan_snapshot}</div></div> },
              { key: "service", header: "Jenis / Layanan", className: "min-w-48", render: (row) => <div className="min-w-0"><div className="truncate" title={String(row.nama_jenis_snapshot)}>{row.nama_jenis_snapshot}</div><div className="mt-0.5 truncate text-xs text-muted-foreground" title={String(row.nama_layanan_snapshot)}>{row.nama_layanan_snapshot}</div></div> },
              { key: "period", header: "Jadwal", className: "w-48", render: (row) => <div className="whitespace-nowrap text-xs"><div>{displayDate(row.tanggal_mulai_kontrak)} s.d. {displayDate(row.tanggal_selesai_kontrak)}</div><div className="mt-0.5 text-muted-foreground">Sewa {displayDate(row.tanggal_penyewaan)}</div></div> },
              { key: "amount", header: "Nilai kontrak", className: "w-40", render: (row) => {
                const received = Number(row.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT").reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);
                return <div className="whitespace-nowrap font-semibold">{formatRupiah(Number(row.nilai_kontrak ?? 0))}<div className="mt-0.5 text-xs font-normal text-muted-foreground">{Number(row.nilai_kontrak ?? 0) <= LIMIT ? `Uang muka ${formatRupiah(received)} / ${formatRupiah(Number(row.target_bruto_dimuka ?? 0))}` : row.mode_tagihan === "TERMIN" ? "Dengan termin" : "Sekaligus"}</div></div>;
              } },
              { key: "status", header: "Status", className: "w-40", render: (row) => {
                const shownStatus = row.status_validasi === "MENUNGGU_KETUA_KELOMPOK" || row.status_validasi === "DITOLAK" ? row.status_validasi : row.status;
                return <StatusBadge status={statusTone(String(shownStatus))}>{statusLabel(String(shownStatus))}</StatusBadge>;
              } },
              { key: "action", header: "Aksi / Tagihan", className: "min-w-64", render: (row) => {
                const upfront = Number(row.nilai_kontrak ?? 0) <= LIMIT;
                const received = Number(row.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT").reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);
                const target = Number(row.target_bruto_dimuka ?? 0);
                const paid = received === target && target > 0;
                const readyToBill = upfront ? row.status === "SELESAI" && paid : ["AKTIF", "SELESAI"].includes(String(row.status));
                return <div className="flex min-w-60 flex-wrap items-center gap-1.5">
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setDetailContractId(String(row.id))}><Eye size={13} /> Detail</Button>
                  {canReviewContract && row.status_validasi === "MENUNGGU_KETUA_KELOMPOK" && <Button size="sm" className="h-7 px-2 text-xs" onClick={() => { setReviewTarget(row); setReviewNote(""); }}><CheckCircle2 size={13} /> Validasi</Button>}
                  {canReceiveAdvance && row.status === "MENUNGGU_PEMBAYARAN" && received < target && <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => beginAdvanceReceipt(row)}><Wallet size={13} /> Catat pembayaran</Button>}
                  {canCreate && row.status === "AKTIF" && <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={completeMutation.isPending} onClick={() => completeMutation.mutate({ id: String(row.id) })}>Tandai selesai</Button>}
                  {(row.termin_list as Row[] ?? []).map((term) => {
                    const request = (row.pengajuan_invoice_list as Row[] ?? []).find((item) => item.termin_id === term.id);
                    return request ? <StatusBadge key={term.id} status={statusTone(String(request.invoice?.status ?? request.status))}>{`T${term.nomor_termin}: ${statusLabel(String(request.invoice?.status ?? request.status))}`}</StatusBadge> : canCreate && readyToBill ? <Button key={term.id} variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={requestMutation.isPending} onClick={() => requestMutation.mutate({ contractId: String(row.id), termId: String(term.id) })}><Send size={13} /> Ajukan tagihan</Button> : null;
                  })}
                </div>;
              } },
            ]} emptyMessage="Belum ada kontrak penyewaan." />
          )
        ) : (
          requestQuery.isLoading ? <p className="py-12 text-center text-sm text-muted-foreground">Memuat antrean tagihan...</p> : requestQuery.isError ? <EmptyData label="Antrean tagihan belum dapat dimuat." action={<Button variant="outline" size="sm" onClick={() => void requestQuery.refetch()}>Coba lagi</Button>} /> : (
            <DataTable hideSearch hidePagination tableClassName="table-fixed" tableContainerClassName="!rounded-none !border-0 !shadow-none" rows={requestRows} rowKey={(row) => String(row.id)} columns={[
              { key: "request", header: "Kontrak / Pelanggan", className: "min-w-56", render: (row) => <div className="min-w-0"><div className="truncate font-medium" title={`${row.kontrak?.id_kontrak} - ${row.kontrak?.nama_kontrak}`}>{row.kontrak?.id_kontrak} - {row.kontrak?.nama_kontrak}</div><div className="mt-0.5 truncate text-xs text-muted-foreground" title={`${row.kontrak?.nomor_kontrak} - ${row.kontrak?.nama_pelanggan_snapshot}`}>{row.kontrak?.nomor_kontrak} - {row.kontrak?.nama_pelanggan_snapshot}</div></div> },
              { key: "term", header: "Porsi tagihan", className: "w-40", render: (row) => <div>Termin {row.termin?.nomor_termin} / {Number(row.termin?.persentase ?? 0)}%<div className="mt-0.5 text-xs text-muted-foreground">{formatRupiah(Number(row.nilai_netto_idr ?? 0))}</div></div> },
              { key: "date", header: "Jatuh tempo", className: "w-32", render: (row) => displayDate(row.invoice?.tanggal_jatuh_tempo ?? row.termin?.jatuh_tempo) },
              { key: "proforma", header: "Proforma", className: "w-40", render: (row) => <span className="text-xs">{row.nomor_proforma ?? "Belum terbit"}</span> },
              { key: "status", header: "Status", className: "w-36", render: (row) => <StatusBadge status={statusTone(String(row.invoice?.status ?? row.status))}>{statusLabel(String(row.invoice?.status ?? row.status))}</StatusBadge> },
              { key: "actions", header: "Aksi", className: "min-w-60", render: (row) => {
                const upfront = Number(row.kontrak?.nilai_kontrak ?? 0) <= LIMIT;
                const received = Number(row.pembayaran_dimuka_list?.filter((item: Row) => item.status === "TERCATAT").reduce((sum: number, item: Row) => sum + Number(item.nominal_bruto ?? 0), 0) ?? 0);
                const gross = Number(row.bruto_idr ?? 0);
                const advanceComplete = !upfront || received === gross;
                return <div className="flex min-w-48 flex-col items-start gap-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setDetailRequest(row)}><Eye size={13} /> Detail</Button>
                    {canBill && !row.invoice && row.status === "DIAJUKAN" && <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={proformaMutation.isPending} onClick={() => { setProformaTarget(row); setTaxRate("12"); setBillingNote(""); }}><FileText size={13} /> Proforma</Button>}
                    {canReceiveAdvance && !row.invoice && row.status === "PROFORMA_TERBIT" && upfront && received < gross && <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => beginAdvanceReceipt(row)}><Wallet size={13} /> Catat uang muka</Button>}
                    {canBill && !row.invoice && row.status === "PROFORMA_TERBIT" && <Button size="sm" className="h-7 px-2 text-xs" disabled={issueMutation.isPending || !advanceComplete} title={!advanceComplete ? "Penerimaan uang muka harus penuh sebelum invoice akhir diterbitkan" : undefined} onClick={() => beginInvoiceIssue(row)}><FileText size={13} /> Terbitkan invoice</Button>}
                    {canReceiveAdvance && row.invoice?.status === "DITERBITKAN" && row.pembayaran_dimuka_list?.some((item: Row) => item.status === "TERCATAT") && <Button size="sm" className="h-7 px-2 text-xs" title="Penyelesaian untuk invoice lama yang terbit sebelum pencocokan otomatis tersedia." disabled={reconcileAdvanceMutation.isPending} onClick={() => reconcileAdvanceMutation.mutate({ id: String(row.id) })}><CheckCircle2 size={13} /> Selesaikan pencocokan lama</Button>}
                  </div>
                  {upfront && row.status === "PROFORMA_TERBIT" && <span className="text-[10px] text-muted-foreground">Diterima {formatRupiah(received)} dari {formatRupiah(gross)}</span>}
                  {row.invoice?.nomor_invoice && <span className="text-[11px] text-muted-foreground">{row.invoice.nomor_invoice}</span>}
                </div>;
              } },
            ]} emptyMessage="Belum ada pengajuan tagihan Penyewaan." />
          )
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>{activeTotalRows ? `Menampilkan ${(page - 1) * 10 + 1}-${Math.min(page * 10, activeTotalRows)} dari ${activeTotalRows} data` : "Belum ada data"}</span>
          <div className="flex items-center gap-2"><Button variant="outline" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Sebelumnya</Button><span className="min-w-12 text-center">{page} / {Math.max(1, activeTotalPages)}</span><Button variant="outline" size="sm" className="h-8" disabled={page >= activeTotalPages} onClick={() => setPage((current) => current + 1)}>Berikutnya</Button></div>
        </div>
      </Card>

      <aside className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border bg-background p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nilai sampai Rp50 juta</p><p className="mt-1 font-semibold">Tagihan sekaligus di muka</p></div>
        <div className="rounded-lg border bg-background p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nilai di atas Rp50 juta</p><p className="mt-1 font-semibold">Sekaligus atau dengan termin</p></div>
        <div className="rounded-lg border bg-background p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Uang muka ≤ Rp50 juta</p><p className="mt-1 font-semibold">Persetujuan Ketua Kelompok → pembayaran dimuka PILT → masa sewa → invoice akhir lunas</p></div>
      </aside>

      <Modal
        open={Boolean(detailContractId)}
        onClose={() => setDetailContractId(null)}
        title={detailContract?.nama_kontrak ?? "Detail kontrak Penyewaan"}
        description={detailContract ? `${detailContract.id_kontrak} - ${detailContract.nomor_kontrak}` : "Memuat identitas, layanan, nilai, dan riwayat tagihan kontrak."}
        size="lg"
        bodyClassName="space-y-4"
        footer={<Button variant="outline" onClick={() => setDetailContractId(null)}>Tutup</Button>}
      >
        {detailContractQuery.isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Memuat detail kontrak...</p> : detailContractQuery.isError ? <Alert variant="destructive"><AlertDescription>Detail kontrak belum dapat dimuat. Tutup lalu coba buka kembali.</AlertDescription></Alert> : detailContract ? <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2"><span className="font-mono text-xs">{detailContract.id_kontrak}</span><StatusBadge status={statusTone(String(detailContract.status_validasi === "MENUNGGU_KETUA_KELOMPOK" || detailContract.status_validasi === "DITOLAK" ? detailContract.status_validasi : detailContract.status))}>{statusLabel(String(detailContract.status_validasi === "MENUNGGU_KETUA_KELOMPOK" || detailContract.status_validasi === "DITOLAK" ? detailContract.status_validasi : detailContract.status))}</StatusBadge></div>
          <ModalSection title="Persetujuan Ketua Kelompok" description="Kontrak disetujui sebelum kasir PILT mencatat pembayaran dimuka.">
            <div className="space-y-2">{(detailContract.validasi_list as Row[] ?? []).length ? (detailContract.validasi_list as Row[]).map((review) => <div key={review.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background px-3 py-2.5"><div><p className="text-sm font-medium">{statusLabel(String(review.keputusan))} · {review.reviewer?.nama ?? "Reviewer"}</p><p className="mt-0.5 text-xs text-muted-foreground">{displayDate(review.created_at)}{review.catatan ? ` · ${review.catatan}` : ""}</p></div><StatusBadge status={statusTone(String(review.keputusan))}>{statusLabel(String(review.keputusan))}</StatusBadge></div>) : <p className="rounded-md border border-dashed px-3 py-3 text-xs text-muted-foreground">Belum ada keputusan. Status: {statusLabel(String(detailContract.status_validasi))}.</p>}</div>
          </ModalSection>
          <ModalSection title="Pelanggan dan layanan">
            <ModalDetailGrid>
              <ModalDetailItem label="Pelanggan" value={detailContract.nama_pelanggan_snapshot} />
              <ModalDetailItem label="DPM/KP3 host" value={detailContract.unit_host ? `${detailContract.unit_host.kode_unit} | ${detailContract.unit_host.nama_unit}` : "Belum ditetapkan"} />
              <ModalDetailItem label="Jenis pelayanan" value={detailContract.nama_jenis_snapshot} />
              <ModalDetailItem label="Layanan" value={`${detailContract.nama_layanan_snapshot} (${detailContract.satuan_snapshot})`} />
              <ModalDetailItem label="Alamat penagihan" value={detailContract.alamat_penagihan_snapshot || "Belum diisi"} className="sm:col-span-2" />
            </ModalDetailGrid>
          </ModalSection>
          <ModalSection title="Periode dan nilai kontrak">
            <ModalDetailGrid>
              <ModalDetailItem label="Nomor kontrak" value={detailContract.nomor_kontrak} />
              <ModalDetailItem label="Tanggal penyewaan" value={displayDate(detailContract.tanggal_penyewaan)} />
              <ModalDetailItem label="Masa kontrak" value={`${displayDate(detailContract.tanggal_mulai_kontrak)} s.d. ${displayDate(detailContract.tanggal_selesai_kontrak)}`} />
              <ModalDetailItem label="Kategori tarif" value={detailContract.kategori_tarif || "Tidak ditentukan"} />
              <ModalDetailItem label="Tarif master" value={formatRupiah(Number(detailContract.tarif_normal_snapshot ?? 0))} />
              <ModalDetailItem label="Tarif dikenakan x kebutuhan" value={`${formatRupiah(Number(detailContract.tarif_dikenakan ?? 0))} x ${detailContract.kebutuhan} ${detailContract.satuan_snapshot}`} />
              <ModalDetailItem label="Nilai kontrak" value={formatRupiah(Number(detailContract.nilai_kontrak ?? 0))} />
              <ModalDetailItem label="Pola pembayaran" value={Number(detailContract.nilai_kontrak ?? 0) <= LIMIT ? "Sekaligus di muka (hingga Rp50 juta)" : detailContract.mode_tagihan === "TERMIN" ? "Dengan termin" : "Sekaligus"} />
            </ModalDetailGrid>
          </ModalSection>
          <ModalSection title="Termin dan progres tagihan" description="Riwayat pengajuan dan invoice untuk setiap porsi kontrak.">
            <div className="space-y-2">{(detailContract.termin_list as Row[] ?? []).map((term) => {
              const request = (detailContract.pengajuan_invoice_list as Row[] ?? []).find((item) => item.termin_id === term.id);
              return <div key={term.id} className="flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium">Termin {term.nomor_termin} - {Number(term.persentase ?? 0)}% - {formatRupiah(Number(term.nominal ?? 0))}</p><p className="mt-0.5 text-xs text-muted-foreground">Jatuh tempo: {displayDate(term.jatuh_tempo)}{term.syarat_tagihan ? ` | ${term.syarat_tagihan}` : ""}</p></div><div className="flex items-center gap-2">{request?.invoice?.nomor_invoice && <span className="text-xs text-muted-foreground">{request.invoice.nomor_invoice}</span>}<StatusBadge status={statusTone(String(request?.invoice?.status ?? request?.status ?? "neutral"))}>{request ? statusLabel(String(request.invoice?.status ?? request.status)) : "Belum diajukan"}</StatusBadge></div></div>;
            })}</div>
          </ModalSection>
          {(detailContract.pembayaran_dimuka_list as Row[] ?? []).length > 0 && <ModalSection title="Riwayat pembayaran dimuka" description={`Pembayaran diterima setelah persetujuan. Total ${formatRupiah((detailContract.pembayaran_dimuka_list as Row[]).filter((item) => item.status === "TERCATAT" || item.status === "DIREKONSILIASI").reduce((sum, item) => sum + Number(item.nominal_bruto ?? 0), 0))} dari ${formatRupiah(Number(detailContract.target_bruto_dimuka ?? 0))}.`}>
            <div className="space-y-2">{(detailContract.pembayaran_dimuka_list as Row[]).map((advance) => <div key={advance.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background px-3 py-2.5">
              <div><p className="text-sm font-medium">{formatRupiah(Number(advance.nominal_bruto))} · {advance.metode === "EDC" ? "EDC" : "Transfer bank"}</p><p className="mt-0.5 text-xs text-muted-foreground">{displayDate(advance.tanggal)} · {advance.mutasi_bank?.referensi_bank ?? "Tanpa referensi"} · dicatat {advance.pencatat?.nama ?? "Kasir PILT"}</p></div>
              <StatusBadge status={statusTone(String(advance.status))}>{statusLabel(String(advance.status))}</StatusBadge>
            </div>)}</div>
          </ModalSection>}
          <ModalSection title="Dokumen dan catatan">
            <ModalDetailGrid>
              <ModalDetailItem label="Dokumen kontrak" value={detailContract.file_kontrak || "Belum tersedia"} className="sm:col-span-2" />
              <ModalDetailItem label="Referensi kontrak payung" value={detailContract.referensi_kontrak_payung || "Tidak ada"} />
              <ModalDetailItem label="Catatan" value={detailContract.catatan || "Tidak ada"} />
            </ModalDetailGrid>
          </ModalSection>
        </> : null}
      </Modal>

      <Modal
        open={Boolean(detailRequest)}
        onClose={() => setDetailRequest(null)}
        title="Detail pengajuan tagihan"
        description={detailRequest ? `${detailRequest.kontrak?.id_kontrak ?? "Kontrak"} - Termin ${detailRequest.termin?.nomor_termin ?? "?"}` : undefined}
        size="lg"
        bodyClassName="space-y-4"
        footer={<Button variant="outline" onClick={() => setDetailRequest(null)}>Tutup</Button>}
      >
        {detailRequest && <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2"><span className="font-mono text-xs">Pengajuan {String(detailRequest.id).slice(0, 8).toUpperCase()}</span><StatusBadge status={statusTone(String(detailRequest.invoice?.status ?? detailRequest.status))}>{statusLabel(String(detailRequest.invoice?.status ?? detailRequest.status))}</StatusBadge></div>
          <ModalSection title="Kontrak dan pelanggan">
            <ModalDetailGrid>
              <ModalDetailItem label="ID kontrak" value={detailRequest.kontrak?.id_kontrak} />
              <ModalDetailItem label="Nomor kontrak" value={detailRequest.kontrak?.nomor_kontrak} />
              <ModalDetailItem label="Nama kontrak" value={detailRequest.kontrak?.nama_kontrak} />
              <ModalDetailItem label="Pelanggan" value={detailRequest.kontrak?.nama_pelanggan_snapshot} />
              <ModalDetailItem label="Layanan" value={`${detailRequest.kontrak?.nama_jenis_snapshot ?? ""} - ${detailRequest.kontrak?.nama_layanan_snapshot ?? ""}`} className="sm:col-span-2" />
            </ModalDetailGrid>
          </ModalSection>
          <ModalSection title="Rincian tagihan">
            <ModalDetailGrid>
              <ModalDetailItem label="Termin" value={`Termin ${detailRequest.termin?.nomor_termin ?? "?"} / ${Number(detailRequest.termin?.persentase ?? 0)}%`} />
              <ModalDetailItem label="Jatuh tempo" value={displayDate(detailRequest.invoice?.tanggal_jatuh_tempo ?? detailRequest.termin?.jatuh_tempo)} />
              <ModalDetailItem label="Nilai tagihan netto" value={formatRupiah(Number(detailRequest.nilai_netto_idr ?? 0))} />
              <ModalDetailItem label="DPP / PPN / bruto" value={detailRequest.dpp_idr != null ? `${formatRupiah(Number(detailRequest.dpp_idr))} / ${formatRupiah(Number(detailRequest.ppn_idr ?? 0))} / ${formatRupiah(Number(detailRequest.bruto_idr ?? 0))}` : "Belum dihitung"} />
              <ModalDetailItem label="Diajukan pada" value={displayDate(detailRequest.created_at)} />
              <ModalDetailItem label="Catatan pemohon" value={detailRequest.catatan_pemohon || "Tidak ada"} />
              <ModalDetailItem label="Nomor proforma" value={detailRequest.nomor_proforma || "Belum terbit"} />
              <ModalDetailItem label="Catatan Billing" value={detailRequest.catatan_billing || "Tidak ada"} />
            </ModalDetailGrid>
          </ModalSection>
          <ModalSection title="Invoice resmi">
            {detailRequest.invoice ? <ModalDetailGrid>
              <ModalDetailItem label="Nomor invoice" value={detailRequest.invoice.nomor_invoice} />
              <ModalDetailItem label="Tanggal terbit" value={displayDate(detailRequest.invoice.tanggal_terbit)} />
              <ModalDetailItem label="Status invoice" value={statusLabel(String(detailRequest.invoice.status))} />
              <ModalDetailItem label="Pembayaran" value={`${formatRupiah(Number(detailRequest.invoice.nominal_dibayar ?? 0))} dari ${formatRupiah(Number(detailRequest.invoice.nominal ?? 0))}`} />
              <ModalDetailItem label="Faktur Pajak" value={detailRequest.invoice.status_faktur_pajak === "TERBIT" ? `Terbit - NSFP ${detailRequest.invoice.nsfp ?? "?"}` : detailRequest.invoice.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? `Tidak diperlukan - ${detailRequest.invoice.alasan_faktur_tidak_diperlukan ?? ""}` : "Belum dicatat"} className="sm:col-span-2" />
            </ModalDetailGrid> : <p className="rounded-md border border-dashed px-3 py-4 text-xs text-muted-foreground">Invoice resmi belum diterbitkan.</p>}
          </ModalSection>
          <ModalSection title="Penerimaan uang muka" description="Uang yang masuk sebelum layanan diberikan akan dipasangkan ke invoice akhir agar pelanggan tidak membayar dua kali.">
            {(detailRequest.pembayaran_dimuka_list as Row[] ?? []).length ? <div className="space-y-2">
              {(detailRequest.pembayaran_dimuka_list as Row[]).map((advance) => <div key={advance.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background px-3 py-2.5">
                <div><p className="text-sm font-medium">{formatRupiah(Number(advance.nominal_bruto))} · {advance.mutasi_bank?.referensi_bank ?? "Tanpa referensi"}</p><p className="mt-0.5 text-xs text-muted-foreground">{displayDate(advance.tanggal)} · {advance.mutasi_bank?.rekening?.nama_bank ?? "Rekening"} {advance.mutasi_bank?.rekening?.nomor_rekening ?? ""}</p></div>
                <StatusBadge status={statusTone(String(advance.status))}>{statusLabel(String(advance.status))}</StatusBadge>
              </div>)}
              <p className="text-xs text-muted-foreground">Total tercatat: {formatRupiah((detailRequest.pembayaran_dimuka_list as Row[]).reduce((sum, item) => sum + Number(item.nominal_bruto ?? 0), 0))} dari bruto proforma {formatRupiah(Number(detailRequest.bruto_idr ?? 0))}.</p>
            </div> : <p className="rounded-md border border-dashed px-3 py-4 text-xs text-muted-foreground">Belum ada pembayaran dimuka yang dicatat untuk kontrak ini.</p>}
          </ModalSection>
        </>}
      </Modal>

      <Modal
        open={Boolean(advanceTarget)}
        onClose={() => { setAdvanceTarget(null); setAdvanceError(""); }}
        title="Catat pembayaran dimuka"
        description={advanceTarget ? `${advanceTarget.id_kontrak ?? "Kontrak"} · ${advanceTarget.nama_kontrak ?? "Penyewaan"}` : undefined}
        size="lg"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setAdvanceTarget(null)}>Batal</Button><Button disabled={advanceMutation.isPending} onClick={() => { setAdvanceError(""); advanceMutation.mutate({ id: String(advanceTarget?.id ?? "") }, { onError: (cause) => setAdvanceError(apiErrorMessage(cause)) }); }}>{advanceMutation.isPending ? "Mencatat..." : "Catat penerimaan"}</Button></>}
      >
        {advanceTarget && <div className="space-y-4">
          <Alert className="border-sky-200 bg-sky-50 py-2.5 text-sky-950"><AlertDescription className="text-xs leading-5">Setelah Ketua Kelompok menyetujui kontrak, Kasir PILT mencatat uang yang benar-benar diterima. Pembayaran boleh dicicil; penyewaan baru aktif setelah total bruto lunas. Tagihan akhir diajukan setelah masa sewa selesai.</AlertDescription></Alert>
          <ModalSection title="Progres pembayaran" description="Catat penerimaan sesuai uang yang benar-benar masuk; jangan melebihi sisa tagihan.">
            <ModalDetailGrid>
              <ModalDetailItem label="Nilai bruto yang harus diterima" value={formatRupiah(Number(advanceTarget.target_bruto_dimuka ?? 0))} />
              <ModalDetailItem label="Sudah diterima" value={formatRupiah(advanceReceived)} />
              <ModalDetailItem label="Sisa yang perlu diterima" value={formatRupiah(advanceRemaining)} />
            </ModalDetailGrid>
          </ModalSection>
          {advanceError && <Alert variant="destructive"><AlertDescription>{advanceError}</AlertDescription></Alert>}
          <ModalSection title="Detail penerimaan bank">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Rekening penerimaan *</span><FilterCombobox options={accountComboboxOptions} value={advanceAccount} onValueChange={setAdvanceAccount} label="Cari rekening bank" /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Tanggal transaksi *</span><Input type="date" value={advanceDate} onChange={(event) => setAdvanceDate(event.target.value)} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Cara bayar *</span><select value={advanceMethod} onChange={(event) => setAdvanceMethod(event.target.value as "TRANSFER" | "EDC")} className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"><option value="TRANSFER">Transfer bank</option><option value="EDC">EDC</option></select></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Nominal masuk *</span><MoneyInput value={advanceAmount} onValueChange={setAdvanceAmount} placeholder="Nominal transfer" /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Referensi transfer / struk *</span><Input value={advanceReference} onChange={(event) => setAdvanceReference(event.target.value)} placeholder="Nomor referensi bank atau struk EDC" maxLength={150} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Nama pengirim</span><Input value={advanceSender} onChange={(event) => setAdvanceSender(event.target.value)} placeholder="Nama pengirim transfer" maxLength={200} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Keterangan</span><Input value={advanceNote} onChange={(event) => setAdvanceNote(event.target.value)} placeholder="Catatan penerimaan" maxLength={500} /></label>
            </div>
            <DocumentUploadField label="Bukti penerimaan bank *" accept=".pdf,.jpg,.jpeg,.png" value={advanceFile} onChange={setAdvanceFile} />
          </ModalSection>
        </div>}
      </Modal>

      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => { setReviewTarget(null); setReviewNote(""); }}
        title="Validasi kontrak penyewaan"
        description={reviewTarget ? `${reviewTarget.id_kontrak} · ${reviewTarget.nama_kontrak}` : undefined}
        size="md"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => { setReviewTarget(null); setReviewNote(""); }}>Batal</Button><Button variant="outline" className="border-rose-200 text-rose-700 hover:bg-rose-50" disabled={reviewMutation.isPending || !reviewNote.trim()} onClick={() => reviewTarget && reviewMutation.mutate({ id: String(reviewTarget.id), keputusan: "DITOLAK" })}>Tolak kontrak</Button><Button disabled={reviewMutation.isPending} onClick={() => reviewTarget && reviewMutation.mutate({ id: String(reviewTarget.id), keputusan: "DISETUJUI" })}>{reviewMutation.isPending ? "Menyimpan..." : "Setujui kontrak"}</Button></>}
      >
        {reviewTarget && <div className="space-y-4">
          <Alert className="border-sky-200 bg-sky-50 py-2.5 text-sky-950"><AlertDescription className="text-xs leading-5">Periksa pelanggan, layanan, masa sewa, dan nilai kontrak. Setelah disetujui, Kasir PILT dapat mencatat pembayaran dimuka; untuk nilai sampai Rp50 juta, layanan baru aktif setelah pembayaran bruto lunas.</AlertDescription></Alert>
          <ModalSection title="Ringkasan kontrak">
            <ModalDetailGrid>
              <ModalDetailItem label="Pelanggan" value={reviewTarget.nama_pelanggan_snapshot} />
              <ModalDetailItem label="Unit host" value={reviewTarget.unit_host?.nama_unit ?? "Belum ditetapkan"} />
              <ModalDetailItem label="Layanan" value={reviewTarget.nama_layanan_snapshot} />
              <ModalDetailItem label="Masa sewa" value={`${displayDate(reviewTarget.tanggal_mulai_kontrak)} s.d. ${displayDate(reviewTarget.tanggal_selesai_kontrak)}`} />
              <ModalDetailItem label="Nilai kontrak" value={formatRupiah(Number(reviewTarget.nilai_kontrak ?? 0))} />
              <ModalDetailItem label="Aturan pembayaran" value={Number(reviewTarget.nilai_kontrak ?? 0) <= LIMIT ? "Lunas dimuka sebelum layanan dimulai" : "Sekaligus atau sesuai termin"} />
            </ModalDetailGrid>
          </ModalSection>
          <label className="grid gap-1.5 text-sm font-medium"><span>Catatan keputusan {"(wajib jika ditolak)"}</span><Input value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Alasan penolakan atau catatan untuk pencatat" maxLength={1000} /></label>
        </div>}
      </Modal>

      <Modal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Catat kontrak penyewaan"
        description="Isi data pelanggan, layanan, periode, nilai sewa, dan dokumen kontrak. Tarif master menjadi acuan; nilai kontrak dihitung otomatis."
        size="xl"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setOpenCreate(false)}>Batal</Button><Button disabled={createMutation.isPending || !contractFile || (needsUpfront && form.mode_tagihan !== "SEKALIGUS")} onClick={() => { setError(""); createMutation.mutate(undefined, { onError: (cause) => setError(apiErrorMessage(cause)) }); }}>{createMutation.isPending ? "Menyimpan..." : "Simpan kontrak"}</Button></>}
      >
        <div className="space-y-4">
          <Alert className="border-sky-200 bg-sky-50 py-2.5 text-sky-950">
            <AlertDescription className="text-xs leading-5"><strong>Aturan pembayaran:</strong> nilai kontrak sampai Rp50.000.000 wajib dibayar sekaligus di muka. Nilai di atasnya dapat dibayar sekaligus atau dengan termin.</AlertDescription>
          </Alert>
          {error && <Alert variant="destructive" className="py-2"><AlertDescription className="text-xs">{error}</AlertDescription></Alert>}

          <ModalSection title="Pelanggan dan layanan" description="Pilih data dari master. Ketik pada dropdown untuk mencari jika daftarnya panjang.">
            <div className="grid items-start gap-x-5 gap-y-4 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Pelanggan *</span><FilterCombobox options={clientComboboxOptions} value={form.client_id} onValueChange={(value) => updateForm("client_id", value)} label="Cari pelanggan" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Unit pelaksana / host *</span><FilterCombobox options={unitComboboxOptions.filter((option) => option.value)} value={form.unit_host_id} onValueChange={(value) => updateForm("unit_host_id", value)} label="Cari unit pelaksana" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Jenis pelayanan *</span><FilterCombobox options={serviceGroupComboboxOptions} value={form.jenis_pelayanan_id} onValueChange={(value) => { updateForm("jenis_pelayanan_id", value); updateForm("layanan_id", ""); updateForm("tarif_dikenakan", ""); }} label="Cari kelompok layanan" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Layanan Penyewaan *</span><FilterCombobox options={serviceComboboxOptions} value={form.layanan_id} onValueChange={(value) => { const service = services.find((item) => String(item.id) === value); updateForm("layanan_id", value); updateForm("tarif_dikenakan", service ? String(service.tarif_normal) : ""); }} label={form.jenis_pelayanan_id ? "Cari layanan" : "Pilih jenis pelayanan dulu"} disabled={!form.jenis_pelayanan_id} /></label>
            </div>
            {selectedService && <div className="rounded-md border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs text-sky-950"><span className="font-medium">Tarif master terpilih:</span> {formatRupiah(Number(selectedService.tarif_normal))}/{selectedService.satuan}. Tarif ini terisi sebagai nilai awal dan masih dapat disesuaikan.</div>}
          </ModalSection>

          <ModalSection title="Identitas dan periode kontrak" description="Salin nomor kontrak dari dokumen resmi. ID kontrak internal dibuat otomatis oleh sistem.">
            <div className="grid items-start gap-x-5 gap-y-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium"><span>Nama kontrak *</span><Input value={form.nama_kontrak} onChange={(event) => updateForm("nama_kontrak", event.target.value)} placeholder="Contoh: Sewa ruang kantor" /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Nomor pada dokumen kontrak *</span><Input value={form.nomor_kontrak} onChange={(event) => updateForm("nomor_kontrak", event.target.value)} placeholder="Salin nomor yang tercantum pada dokumen" /><span className="text-[11px] font-normal leading-4 text-muted-foreground">ID kontrak internal dibuat otomatis saat disimpan.</span></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Mulai kontrak *</span><Input type="date" value={form.tanggal_mulai_kontrak} onChange={(event) => updateForm("tanggal_mulai_kontrak", event.target.value)} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Selesai kontrak *</span><Input type="date" value={form.tanggal_selesai_kontrak} onChange={(event) => updateForm("tanggal_selesai_kontrak", event.target.value)} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Tanggal penyewaan *</span><Input type="date" value={form.tanggal_penyewaan} onChange={(event) => updateForm("tanggal_penyewaan", event.target.value)} /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Kategori tarif *</span><FilterCombobox options={categoryComboboxOptions} value={form.kategori_tarif} onValueChange={(value) => { const category = categories.find((item) => item.key === value); updateForm("kategori_tarif", value); updateForm("persentase_batas_tarif", String(category?.max ?? 100)); }} label="Pilih kategori tarif" /><span className="text-[11px] font-normal leading-4 text-muted-foreground">Persentase batas berasal dari referensi kategori; rumus penerapannya belum diverifikasi.</span></label>
            </div>
          </ModalSection>

          <ModalSection title="Nilai sewa dan pembayaran" description="Nilai kontrak dihitung dari tarif yang dikenakan dikalikan kebutuhan.">
            <div className="grid items-start gap-x-5 gap-y-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium"><span>Tarif yang dikenakan per satuan *</span><MoneyInput value={form.tarif_dikenakan} onValueChange={(value) => updateForm("tarif_dikenakan", value)} placeholder="0" /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Kebutuhan *</span><Input type="number" min="0.001" step="0.001" value={form.kebutuhan} onChange={(event) => updateForm("kebutuhan", event.target.value)} /><span className="text-[11px] font-normal text-muted-foreground">Satuan: {selectedService?.satuan ?? "mengikuti layanan"}</span></label>
            </div>
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
              <div><p className="text-[11px] text-muted-foreground">Perhitungan</p><p className="mt-0.5 text-base font-semibold tabular-nums">{formatRupiah(contractValue)}</p><p className="text-[11px] text-muted-foreground">{formatRupiah(Number(form.tarif_dikenakan) || 0)} x {Number(form.kebutuhan) || 0} {selectedService?.satuan ?? "unit"}</p></div>
              <div className="sm:border-l sm:pl-4"><p className="text-[11px] text-muted-foreground">Pola pembayaran</p><p className="mt-0.5 text-sm font-semibold">{needsUpfront ? "Sekaligus 100% di muka" : form.mode_tagihan === "TERMIN" ? "Dibayar dengan termin" : "Sekaligus 100%"}</p><p className="text-[11px] text-muted-foreground">{needsUpfront ? "Wajib untuk kontrak sampai Rp50 juta." : "Pilih sekaligus atau termin."}</p></div>
            </div>
            {contractValue <= LIMIT ? <Alert className="border-amber-200 bg-amber-50 py-2 text-amber-950"><AlertDescription className="text-xs">Kontrak sampai Rp50 juta wajib memakai pembayaran sekaligus di muka.</AlertDescription></Alert> : (
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold">Pilih pola pembayaran *</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors ${form.mode_tagihan === "SEKALIGUS" ? "border-slate-900 bg-slate-50" : "hover:bg-muted/30"}`}><input type="radio" name="mode_tagihan_penyewaan" className="mt-0.5 accent-slate-900" checked={form.mode_tagihan === "SEKALIGUS"} onChange={() => { updateForm("mode_tagihan", "SEKALIGUS"); setTerms([{ persentase: "100", jatuh_tempo: "", syarat_tagihan: "" }]); }} /><span><strong className="block text-xs">Sekaligus</strong><span className="text-[11px] text-muted-foreground">Tagihan 100% dalam satu kali pembayaran.</span></span></label>
                  <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors ${form.mode_tagihan === "TERMIN" ? "border-slate-900 bg-slate-50" : "hover:bg-muted/30"}`}><input type="radio" name="mode_tagihan_penyewaan" className="mt-0.5 accent-slate-900" checked={form.mode_tagihan === "TERMIN"} onChange={() => { updateForm("mode_tagihan", "TERMIN"); setTerms([{ persentase: "100", jatuh_tempo: "", syarat_tagihan: "" }]); }} /><span><strong className="block text-xs">Dengan termin</strong><span className="text-[11px] text-muted-foreground">Bagi tagihan ke beberapa tahap; total harus 100%.</span></span></label>
                </div>
              </fieldset>
            )}
            {contractValue > LIMIT && form.mode_tagihan === "TERMIN" && <div className="space-y-2 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-3"><div><h3 className="text-xs font-semibold">Rencana termin</h3><p className="mt-0.5 text-[11px] text-muted-foreground">Atur persentase dan jadwal setiap tagihan.</p></div><Button type="button" variant="outline" size="sm" className="h-7" onClick={() => setTerms((current) => [...current, { persentase: "0", jatuh_tempo: "", syarat_tagihan: "" }])}><Plus size={13} /> Tambah termin</Button></div>
              <div className="space-y-2">{terms.map((term, index) => <div key={index} className="grid items-end gap-2 rounded-md border bg-background p-3 sm:grid-cols-[6rem_9rem_minmax(0,1fr)_auto]"><label className="grid gap-1 text-[11px] font-medium"><span>Termin {index + 1} (%)</span><Input type="number" min="0" max="100" step="0.01" value={term.persentase} onChange={(event) => setTerms((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, persentase: event.target.value } : item))} /></label><label className="grid gap-1 text-[11px] font-medium"><span>Jatuh tempo</span><Input type="date" value={term.jatuh_tempo} onChange={(event) => setTerms((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, jatuh_tempo: event.target.value } : item))} /></label><label className="grid gap-1 text-[11px] font-medium"><span>Syarat tagihan</span><Input value={term.syarat_tagihan} onChange={(event) => setTerms((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, syarat_tagihan: event.target.value } : item))} placeholder="Opsional" /></label><Button type="button" variant="outline" size="sm" className="h-9" disabled={terms.length <= 1} onClick={() => setTerms((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Hapus</Button></div>)}</div>
              <p className={`text-xs font-medium ${Math.round(pctTotal * 100) / 100 === 100 ? "text-emerald-700" : "text-rose-700"}`}>Total porsi {pctTotal}% - {Math.round(pctTotal * 100) / 100 === 100 ? "sudah sesuai 100%" : "harus tepat 100%"}</p>
            </div>}
          </ModalSection>

          <ModalSection title="Dokumen dan catatan" description="Unggah kontrak yang menjadi dasar pencatatan Penyewaan.">
            <DocumentUploadField label="Dokumen kontrak (PDF) *" accept=".pdf,application/pdf" value={contractFile} onChange={setContractFile} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium"><span>Referensi kontrak payung</span><Input value={form.referensi_kontrak_payung} onChange={(event) => updateForm("referensi_kontrak_payung", event.target.value)} placeholder="Opsional" /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Catatan</span><Input value={form.catatan} onChange={(event) => updateForm("catatan", event.target.value)} placeholder="Opsional" /></label>
            </div>
          </ModalSection>
        </div>
      </Modal>

      <Modal
        open={Boolean(proformaTarget)}
        onClose={() => setProformaTarget(null)}
        title="Terbitkan proforma Penyewaan"
        description={`${proformaTarget?.kontrak?.nama_kontrak ?? "Kontrak"} - Termin ${proformaTarget?.termin?.nomor_termin ?? "?"}`}
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setProformaTarget(null)}>Batal</Button><Button disabled={proformaMutation.isPending} onClick={() => proformaTarget && proformaMutation.mutate({ id: String(proformaTarget.id) })}>Terbitkan proforma</Button></>}
      >
        {Number(proformaTarget?.kontrak?.nilai_kontrak ?? 0) <= LIMIT && <Alert className="border-sky-200 bg-sky-50 py-2.5 text-sky-950"><AlertDescription className="text-xs leading-5">Pembayaran dimuka sudah dicatat Kasir PILT setelah kontrak disetujui. Proforma ini diproses setelah masa sewa selesai; penerimaan yang sama otomatis diperhitungkan saat invoice akhir diterbitkan.</AlertDescription></Alert>}
        <ModalSection title="Rincian proforma" description="Tinjau pengaturan pajak dan tambahkan catatan untuk Billing.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium"><span>Tarif PPN (%)</span><Input type="number" min="0" max="100" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>Catatan Billing</span><Input value={billingNote} onChange={(event) => setBillingNote(event.target.value)} placeholder="Opsional" /></label>
          </div>
        </ModalSection>
      </Modal>

      <Modal
        open={Boolean(issueTarget)}
        onClose={() => { setIssueTarget(null); setIssueError(""); }}
        title="Terbitkan invoice Penyewaan"
        description={`${issueTarget?.kontrak?.nama_kontrak ?? "Kontrak"} - Proforma ${issueTarget?.nomor_proforma ?? "?"}`}
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => { setIssueTarget(null); setIssueError(""); }}>Batal</Button><Button disabled={issueMutation.isPending} onClick={() => issueTarget && issueMutation.mutate({ id: String(issueTarget.id) }, { onError: (cause) => setIssueError(apiErrorMessage(cause)) })}>Terbitkan invoice</Button></>}
      >
        <div className="space-y-4">
          {issueError && <Alert variant="destructive" className="py-2"><AlertDescription className="text-xs">{issueError}</AlertDescription></Alert>}
          {Number(issueTarget?.kontrak?.nilai_kontrak ?? 0) <= LIMIT && <Alert className="border-amber-200 bg-amber-50 py-2.5 text-amber-950"><AlertDescription className="text-xs leading-5">Invoice akhir hanya dapat diterbitkan setelah uang muka penuh tercatat. Total tercatat {formatRupiah(issueAdvanceTotal)} dari bruto proforma {formatRupiah(Number(issueTarget?.bruto_idr ?? 0))}. Setelah diterbitkan, sistem otomatis mencocokkan uang muka dan menetapkan invoice lunas.</AlertDescription></Alert>}
          <ModalSection title="Tanggal invoice" description="Isi tanggal penerbitan dan jatuh tempo sesuai kesepakatan tagihan.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium"><span>Tanggal terbit *</span><Input type="date" value={tanggalTerbit} onChange={(event) => setTanggalTerbit(event.target.value)} /></label>
              <label className="grid gap-1.5 text-sm font-medium"><span>Jatuh tempo</span><Input type="date" value={tanggalJatuhTempo} onChange={(event) => setTanggalJatuhTempo(event.target.value)} /></label>
            </div>
          </ModalSection>
          <ModalSection title="Faktur Pajak" description="Tentukan apakah Faktur Pajak diterbitkan untuk invoice ini.">
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Status Faktur Pajak</legend>
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors ${taxStatus === "TERBIT" ? "border-slate-900 bg-slate-50" : "hover:bg-muted/30"}`}><input type="radio" name="status_faktur_pajak_penyewaan" className="mt-0.5 accent-slate-900" checked={taxStatus === "TERBIT"} onChange={() => setTaxStatus("TERBIT")} /><span><strong className="block">Faktur Pajak diterbitkan</strong><span className="text-[11px] text-muted-foreground">Isi NSFP dan unggah PDF Faktur Pajak.</span></span></label>
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors ${taxStatus === "TIDAK_DIPERLUKAN" ? "border-slate-900 bg-slate-50" : "hover:bg-muted/30"}`}><input type="radio" name="status_faktur_pajak_penyewaan" className="mt-0.5 accent-slate-900" checked={taxStatus === "TIDAK_DIPERLUKAN"} onChange={() => setTaxStatus("TIDAK_DIPERLUKAN")} /><span><strong className="block">Tidak diperlukan</strong><span className="text-[11px] text-muted-foreground">Wajib sertakan alasan.</span></span></label>
            </fieldset>
            {taxStatus === "TERBIT" ? <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium"><span>NSFP * <span className="text-[11px] font-normal text-muted-foreground">{nsfp.length}/17 digit</span></span><Input inputMode="numeric" placeholder="17 digit angka" value={nsfp} maxLength={17} onChange={(event) => setNsfp(event.target.value.replace(/\D/g, ""))} /></label><div className="sm:col-span-2"><DocumentUploadField label="Faktur Pajak (PDF) *" accept=".pdf,application/pdf" value={taxFile} onChange={setTaxFile} /></div></div> : <label className="grid gap-1.5 text-sm font-medium"><span>Alasan Faktur Pajak tidak diperlukan *</span><Input value={taxReason} onChange={(event) => setTaxReason(event.target.value)} placeholder="Tuliskan alasan dan dasar pengecualian" /></label>}
          </ModalSection>
        </div>
      </Modal>
    </section>
  );
}
