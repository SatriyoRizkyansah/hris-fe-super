"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleDollarSign, Eye, FileCheck2, FileText, LoaderCircle, Paperclip, Printer, Wallet, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { NomorPembayaranPreview, useNomorPembayaranPreview } from "@/components/common/NomorPembayaranPreview";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { RetailJobEvidenceWorkflow } from "@/components/retail/RetailJobEvidenceWorkflow";
import { RetailCommercialWorkflow } from "@/components/retail/RetailCommercialWorkflow";
import { RetailInvoiceRequestWorkflow } from "@/components/retail/RetailInvoiceRequestWorkflow";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type RetailDetailTab = "ringkasan" | "commercial" | "pekerjaan" | "keuangan";
type ExpenseForm = { nama_kegiatan: string; tanggal: string; jumlah: string; keterangan: string };
type PaymentForm = { nomor_pembayaran?: string; tanggal_bayar: string; metode: "BANK" | "TUNAI"; catatan: string };
type HandoverForm = { tanggal_serah_terima: string; nama_penerima: string };
type KjlChecklistState = "done" | "current" | "attention" | "waiting";
const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const blankExpense = (): ExpenseForm => ({ nama_kegiatan: "", tanggal: today(), jumlah: "", keterangan: "" });
const blankPayment = (): PaymentForm => ({ nomor_pembayaran: "", tanggal_bayar: today(), metode: "BANK", catatan: "" });
const blankHandover = (): HandoverForm => ({ tanggal_serah_terima: today(), nama_penerima: "" });

function payload(value: unknown): Row {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object" && current.data && typeof current.data === "object"; index += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

function dateLabel(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function fileUrl(path: string) {
  const normalized = path
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "")
    .replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function statusInfo(status: string): { label: string; tone: "ok" | "warn" | "danger" | "neutral" } {
  const map: Record<string, { label: string; tone: "ok" | "warn" | "danger" | "neutral" }> = {
    PENGUJIAN: { label: "Dalam pengujian", tone: "warn" },
    PERMOHONAN_DITERIMA: { label: "Permohonan diterima", tone: "neutral" },
    PERCONTO_DITERIMA: { label: "Perconto diterima", tone: "neutral" },
    LHU_TERBIT: { label: "LHU terbit", tone: "warn" },
    SIAP_DITAGIH: { label: "Siap ditagih", tone: "warn" },
    INVOICE_DITERBITKAN: { label: "Invoice diterbitkan", tone: "warn" },
    LUNAS: { label: "Lunas", tone: "ok" },
    SELESAI: { label: "Selesai", tone: "ok" },
    DIBATALKAN: { label: "Dibatalkan", tone: "danger" },
  };
  return map[status] ?? { label: status.replaceAll("_", " ") || "—", tone: "neutral" };
}

function kjlTechnicalStatus(status: string) {
  const map: Record<string, { label: string; tone: "ok" | "warn" | "danger" | "neutral" }> = {
    MENUNGGU_PILT_CS: { label: "Menunggu susun layanan", tone: "warn" },
    MENUNGGU_PEMTEK: { label: "Menunggu Pemtek", tone: "warn" },
    MENUNGGU_KETUA_KELOMPOK: { label: "Menunggu validasi Ketua", tone: "warn" },
    PERLU_PERBAIKAN: { label: "Perlu perbaikan", tone: "danger" },
    DISETUJUI: { label: "KJL disetujui", tone: "ok" },
    DITOLAK: { label: "KJL ditolak", tone: "danger" },
    SUBKONTRAK: { label: "Subkontrak", tone: "ok" },
    LEGACY: { label: "Data proses lama", tone: "neutral" },
  };
  return map[status] ?? { label: status.replaceAll("_", " ") || "Belum ada status", tone: "neutral" as const };
}

function kjlPaymentStatus(status: string) {
  const map: Record<string, { label: string; tone: "ok" | "warn" | "danger" | "neutral" }> = {
    TIDAK_BERLAKU: { label: "Belum ditetapkan", tone: "neutral" },
    BELUM_DIBAYAR: { label: "Belum dibayar", tone: "warn" },
    SEBAGIAN: { label: "Dibayar sebagian", tone: "warn" },
    LUNAS: { label: "Lunas", tone: "ok" },
    REFUND_DIAJUKAN: { label: "Refund diajukan", tone: "warn" },
    REFUND_SEBAGIAN: { label: "Refund sebagian", tone: "danger" },
    REFUND_SELESAI: { label: "Refund selesai", tone: "danger" },
  };
  return map[status] ?? { label: status.replaceAll("_", " ") || "Belum ada status", tone: "neutral" as const };
}

function expenseStatus(status: string): { label: string; tone: "ok" | "warn" | "danger" | "neutral" } {
  const map: Record<string, { label: string; tone: "ok" | "warn" | "danger" | "neutral" }> = {
    DIAJUKAN: { label: "Menunggu Keuangan - Penguji", tone: "warn" },
    DISETUJUI_KARWAS: { label: "Menunggu Keuangan", tone: "ok" },
    DISETUJUI_KEUANGAN: { label: "Menunggu Kabag", tone: "ok" },
    DISETUJUI_KABAG: { label: "Menunggu Bendahara Pengeluaran", tone: "ok" },
    DITOLAK_KARWAS: { label: "Ditolak", tone: "danger" },
    DITOLAK_KEUANGAN: { label: "Ditolak Keuangan", tone: "danger" },
    DITOLAK_KABAG: { label: "Ditolak Kabag", tone: "danger" },
    DIBAYAR: { label: "Dibayar", tone: "ok" },
    DIBATALKAN: { label: "Dibatalkan", tone: "neutral" },
  };
  return map[status] ?? { label: status.replaceAll("_", " ") || "—", tone: "neutral" };
}

const flowSteps = [
  { title: "Terima order / sampel", role: "PILT", detail: "Catat permohonan dan data sampel jika jalurnya menggunakan sampel." },
  { title: "Verifikasi dokumen hasil", role: "Reviewer sesuai keluaran Job", detail: "LHU melewati checkpoint teknis; dokumen hasil lain diajukan langsung ke Koordinator." },
  { title: "Terbitkan invoice", role: "KEU_BILLING", detail: "Invoice menjadi piutang klien." },
  { title: "Catat penerimaan", role: "KEU_BENDAHARA_PENDAPATAN", detail: "Cocokkan mutasi bank sampai lunas." },
  { title: "Serah terima hasil", role: "PILT", detail: "Dokumen hasil sesuai keluaran Job diserahkan setelah invoice lunas." },
];

const jltRetailSteps = [
  { title: "Susun layanan dan tarif", role: "PILT Customer Service", detail: "PILT CS memilih layanan dari katalog dan menetapkan jumlah serta tarif sebelum mengirimkannya ke Pemtek." },
  { title: "Lengkapi kelompok pengujian", role: "PILT Pemtek", detail: "Pemtek memilih metode yang sesuai dengan tarif, memeriksa kelompok pengujian, lalu menetapkan pelaksana." },
  { title: "Validasi KJL dan diskon", role: "Ketua Kelompok", detail: "Ketua menetapkan nama pekerjaan dan diskon, lalu menyetujui atau meminta perbaikan KJL." },
  { title: "Buat kontrak", role: "PILT Customer Service", detail: "PILT Customer Service mencatat data kontrak dari KJL yang disetujui dan dapat mencetaknya dalam Bahasa Indonesia atau Inggris." },
  { title: "Pembayaran di muka", role: "Kasir PILT", detail: "Nilai Retail di bawah Rp50 juta otomatis wajib dibayar di muka. Penerimaan boleh tercatat satu atau beberapa kali, tetapi harus lunas sebelum pekerjaan teknis dimulai; tidak memakai termin." },
  { title: "Pekerjaan dan dokumen hasil", role: "Pelaksana teknis / reviewer", detail: "Pekerjaan diselesaikan dan dokumen sesuai keluaran Job diajukan melalui tahapan yang berlaku." },
  { title: "Proforma dan invoice", role: "PJU Admin → Billing", detail: "PJU Admin mengajukan proforma. Billing memeriksa dan menerbitkan invoice akhir dengan rekonsiliasi uang muka." },
  { title: "Serah terima hasil", role: "PILT", detail: "Setelah tagihan selesai, PILT menyerahkan laporan hasil kepada klien dan mencatat buktinya." },
];

const retailDetailTabs: { id: RetailDetailTab; label: string; description: string }[] = [
  { id: "ringkasan", label: "Ringkasan & alur", description: "Lihat posisi order, nilai, dan informasi pokok." },
  { id: "commercial", label: "Data KJL & pembayaran", description: "Lihat layanan, validasi teknis, kontrak, dan pembayaran di muka." },
  { id: "pekerjaan", label: "Pekerjaan & hasil", description: "Lihat perconto, proses teknis, laporan, dan serah terima." },
  { id: "keuangan", label: "Keuangan & belanja", description: "Kelola pengajuan invoice dan kebutuhan belanja order." },
];

function currentFlowIndex(status: string, handoverRecorded: boolean, invoicePaid: boolean) {
  if (handoverRecorded) return 5;
  if (invoicePaid || ["LUNAS", "SELESAI"].includes(status)) return 4;
  if (["PENGUJIAN", "PERMOHONAN_DITERIMA", "PERCONTO_DITERIMA"].includes(status)) return 0;
  if (["LHU_TERBIT", "SIAP_DITAGIH"].includes(status)) return 1;
  if (status === "INVOICE_DITERBITKAN") return 2;
  return 0;
}

export default function RetailOrderDetailPage({ id }: { id: string }) {
  const [activeTab, setActiveTab] = useState<RetailDetailTab>("ringkasan");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(blankExpense);
  const [expenseError, setExpenseError] = useState("");
  const [expenseDetail, setExpenseDetail] = useState<Row | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [supportFile, setSupportFile] = useState<File | null>(null);
  const [supportError, setSupportError] = useState("");
  const [paymentExpense, setPaymentExpense] = useState<Row | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentForm>(blankPayment);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentError, setPaymentError] = useState("");
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handoverForm, setHandoverForm] = useState<HandoverForm>(blankHandover);
  const [handoverFile, setHandoverFile] = useState<File | null>(null);
  const [handoverError, setHandoverError] = useState("");

  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    if (requestedTab && retailDetailTabs.some((tab) => tab.id === requestedTab)) {
      setActiveTab(requestedTab as RetailDetailTab);
    }
  }, [id]);

  const user = useCurrentUser();
  const role = user.data?.role?.toLowerCase() ?? "";
  const canViewRetail = user.data?.canViewRetail === true;
  const canManage = user.data?.canManageRetail === true;
  const canRecordHandover = canManage;
  const canBill = ["superadmin", "keu_billing"].includes(role);
  const unitCode = user.data?.unitKerjaKode?.trim().toLocaleUpperCase("id-ID") ?? "";
  const canSettle = ["superadmin", "keu_bendahara_pendapatan"].includes(role);
  const canReviewKarwas = ["superadmin", "keu_penguji"].includes(role);
  const canReviewKeuangan = role === "superadmin" || role === "keu_subkoor";
  const canReviewKabag = role === "superadmin" || role === "kepala_bagian_umum";
  const canReviewExpense = canReviewKarwas || canReviewKeuangan || canReviewKabag;
  const canPayExpense = ["superadmin", "keu_bendahara_pengeluaran"].includes(role);
  // Pratinjau nomor pembayaran otomatis untuk modal pembayaran belanja retail.
  const paymentNomor = useNomorPembayaranPreview({ enabled: canPayExpense && Boolean(paymentExpense) && !(paymentForm.nomor_pembayaran ?? "").trim(), tanggal: paymentForm.tanggal_bayar });
  const invalidate = [apiQueryKeys.resource("retail")];
  const detail = use_query({
    tag: "retail",
    method: "retailJobDetail",
    params: { id },
    enabled: canViewRetail,
    queryFn: async () => requestHrisApi(`/api/retail/jobs/${id}`),
  });
  const job = payload(detail.data);
  const status = String(job.status ?? "");
  const invoice = job.invoice && typeof job.invoice === "object" ? (job.invoice as Row) : {};
  const expenses = Array.isArray(job.pengajuan_belanja) ? (job.pengajuan_belanja as Row[]) : [];
  const serviceItems = Array.isArray(job.rincian_layanan) ? (job.rincian_layanan as Row[]) : [];
  const documents = Array.isArray(job.dokumen) ? (job.dokumen as Row[]) : [];
  const expectedReport = inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil;
  const expectedReportLabel = jobOutputLabel(expectedReport);
  const handoverDocumentType = expectedReport === "LHU" ? "BUKTI_SERAH_TERIMA_LHU" : expectedReport === "LHS" ? "BUKTI_SERAH_TERIMA_LHS" : "BUKTI_SERAH_TERIMA_HASIL";
  const handoverDocument = documents.find((document) => document.jenis === "BUKTI_SERAH_TERIMA_HASIL" || document.jenis === handoverDocumentType) ?? null;
  const paid = Number(invoice.nominal_dibayar ?? 0);
  const isInvoicePaid = invoice.status === "LUNAS";
  const isJltFlow = job.mengikuti_flow_jlt === true;
  useEffect(() => {
    if (!job.id) return;
    if (isJltFlow && activeTab === "ringkasan") setActiveTab("commercial");
    if (!isJltFlow && activeTab === "commercial") setActiveTab("ringkasan");
  }, [activeTab, isJltFlow, job.id]);
  const advanceRows: Row[] = Array.isArray(job.pembayaran_dimuka) ? job.pembayaran_dimuka : [];
  const activeAdvances = advanceRows.filter((payment) => payment.status === "TERCATAT");
  const advanceReceived = activeAdvances.reduce((sum, payment) => sum + Number(payment.nominal_bruto ?? 0), 0);
  const paymentStatus = String(job.status_pembayaran_dimuka ?? "TIDAK_BERLAKU");
  const advanceRequiredNet = Number(job.nilai_layanan ?? 0);
  const advancePpn = advanceRequiredNet > 0 ? Math.round((Math.round((advanceRequiredNet * 11) / 12) * 12) / 100) : 0;
  const advanceRequiredGross = advanceRequiredNet + advancePpn;
  const outstandingGross = Math.max(0, advanceRequiredGross - advanceReceived);
  const latestReport = Array.isArray(job.bukti_hasil_list) ? job.bukti_hasil_list[0] : null;
  const latestInvoiceRequest = Array.isArray(job.pengajuan_invoice_list) ? job.pengajuan_invoice_list[0] : null;
  const resultFile = latestReport?.file_path ?? job.file_lhu;
  const technicalStatus = String(job.status_validasi_teknis ?? "");
  const advanceIsPaid = advanceRequiredGross > 0 && advanceReceived >= advanceRequiredGross;
  const contractRecorded = Boolean(job.kontrak?.id);
  const retailFlowIndex = handoverDocument
    ? jltRetailSteps.length
    : latestInvoiceRequest?.status === "INVOICE_TERBIT" || invoice.id
      ? 7
      : ["DIAJUKAN", "PROFORMA_TERBIT"].includes(String(latestInvoiceRequest?.status ?? "")) || status === "SIAP_DITAGIH" || latestReport?.status === "FINAL_VERIFIED"
        ? 6
        : latestReport && latestReport.status !== "FINAL_VERIFIED"
          ? 5
          : advanceIsPaid
            ? 5
            : ["DISETUJUI", "SUBKONTRAK"].includes(technicalStatus)
              ? contractRecorded ? (advanceIsPaid ? 5 : 4) : 3
              : technicalStatus === "MENUNGGU_KETUA_KELOMPOK"
                ? 2
                : technicalStatus === "MENUNGGU_PEMTEK" || technicalStatus === "PERLU_PERBAIKAN"
                  ? 1
                : 0;

  const createExpenseMutation = use_mutation<unknown, Error, ExpenseForm>({
    tag: "retail",
    method: "createRetailExpense",
    invalidateKeys: invalidate,
    mutationFn: async (form) =>
      requestHrisApi(`/api/retail/jobs/${id}/pengajuan-belanja`, {
        method: "POST",
        body: JSON.stringify({ ...form, jumlah: Number(form.jumlah) }),
      }),
    onSuccess: async () => {
      await detail.refetch();
      setExpenseOpen(false);
      setExpenseForm(blankExpense());
      setExpenseError("");
    },
    onError: (cause) => setExpenseError(apiErrorMessage(cause)),
  });

  const reviewExpenseMutation = use_mutation<unknown, Error, { id: string; disetujui: boolean; catatan: string }>({
    tag: "retail",
    method: "reviewRetailExpense",
    invalidateKeys: invalidate,
    mutationFn: async ({ id: expenseId, disetujui, catatan }) =>
      requestHrisApi(`/api/retail/pengajuan-belanja/${expenseId}/${expenseDetail?.status === "DIAJUKAN" ? "review" : expenseDetail?.status === "DISETUJUI_KARWAS" ? "validasi-keuangan" : "validasi-kabag"}`, {
        method: "POST",
        body: JSON.stringify({ disetujui, catatan }),
      }),
    onSuccess: async () => {
      await detail.refetch();
      setExpenseDetail(null);
      setReviewMode(false);
      setReviewNote("");
      setReviewError("");
    },
    onError: (cause) => setReviewError(apiErrorMessage(cause)),
  });

  const payExpenseMutation = use_mutation<unknown, Error, { id: string; form: PaymentForm; file: File }>({
    tag: "retail",
    method: "payRetailExpense",
    invalidateKeys: invalidate,
    mutationFn: async ({ id: expenseId, form, file }) =>
      uploadHrisFile(`/api/retail/pengajuan-belanja/${expenseId}/bayar`, file, {
        ...(form.nomor_pembayaran ? { nomor_pembayaran: form.nomor_pembayaran } : {}),
        tanggal_bayar: form.tanggal_bayar,
        metode: form.metode,
        ...(form.catatan ? { catatan: form.catatan } : {}),
      }),
    onSuccess: async () => {
      await detail.refetch();
      setPaymentExpense(null);
      setPaymentForm(blankPayment());
      setPaymentFile(null);
      setPaymentError("");
    },
    onError: (cause) => setPaymentError(apiErrorMessage(cause)),
  });

  const uploadSupportMutation = use_mutation<unknown, Error, { id: string; file: File }>({
    tag: "retail",
    method: "uploadRetailExpenseDocument",
    invalidateKeys: invalidate,
    mutationFn: async ({ id: expenseId, file }) => uploadHrisFile(`/api/retail/pengajuan-belanja/${expenseId}/dokumen`, file),
    onSuccess: async (response) => {
      await detail.refetch();
      const updated = payload(response);
      setExpenseDetail((current) => (current ? { ...current, ...updated } : current));
      setSupportFile(null);
      setSupportError("");
    },
    onError: (cause) => setSupportError(apiErrorMessage(cause)),
  });

  const handoverMutation = use_mutation<unknown, Error, { form: HandoverForm; file: File }>({
    tag: "retail",
    method: "recordRetailResultHandover",
    invalidateKeys: invalidate,
    mutationFn: async ({ form, file }) =>
      uploadHrisFile(`/api/retail/jobs/${id}/serah-terima-hasil`, file, {
        tanggal_serah_terima: form.tanggal_serah_terima,
        nama_penerima: form.nama_penerima.trim(),
      }),
    onSuccess: async () => {
      await detail.refetch();
      setHandoverOpen(false);
      setHandoverForm(blankHandover());
      setHandoverFile(null);
      setHandoverError("");
    },
    onError: (cause) => setHandoverError(apiErrorMessage(cause)),
  });

  function issueInvoice() {
    window.location.assign(`/dashboard/invoice?createRetail=1&retailJobId=${encodeURIComponent(id)}`);
  }

  function recordReceipt() {
    if (invoice.id) window.location.assign(`/dashboard/invoice?settleInvoiceId=${encodeURIComponent(String(invoice.id))}`);
  }

  async function submitExpense() {
    if (!expenseForm.nama_kegiatan.trim() || !expenseForm.tanggal || !expenseForm.jumlah.trim()) {
      setExpenseError("Barang/kebutuhan, tanggal, dan nominal wajib diisi.");
      return;
    }
    const amount = Number(expenseForm.jumlah);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setExpenseError("Nominal harus berupa bilangan bulat lebih besar dari nol.");
      return;
    }
    try {
      setExpenseError("");
      await createExpenseMutation.mutateAsync(expenseForm);
    } catch (cause) {
      setExpenseError(apiErrorMessage(cause));
    }
  }

  async function reviewExpense(disetujui: boolean) {
    if (!expenseDetail) return;
    if (!disetujui && !reviewNote.trim()) {
      setReviewError("Alasan penolakan wajib diisi.");
      return;
    }
    try {
      setReviewError("");
      await reviewExpenseMutation.mutateAsync({ id: String(expenseDetail.id), disetujui, catatan: reviewNote.trim() });
    } catch (cause) {
      setReviewError(apiErrorMessage(cause));
    }
  }

  async function payExpense() {
    if (!paymentExpense || !paymentForm.tanggal_bayar || !paymentFile) {
      setPaymentError("Tanggal bayar dan bukti pembayaran wajib diisi.");
      return;
    }
    try {
      setPaymentError("");
      await payExpenseMutation.mutateAsync({ id: String(paymentExpense.id), form: paymentForm, file: paymentFile });
    } catch (cause) {
      setPaymentError(apiErrorMessage(cause));
    }
  }

  async function submitHandover() {
    if (!handoverForm.tanggal_serah_terima || !handoverForm.nama_penerima.trim() || !handoverFile) {
      setHandoverError("Tanggal, nama penerima, dan bukti serah terima wajib diisi.");
      return;
    }
    try {
      setHandoverError("");
      await handoverMutation.mutateAsync({ form: handoverForm, file: handoverFile });
    } catch (cause) {
      setHandoverError(apiErrorMessage(cause));
    }
  }

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canViewRetail)
    return (
      <Alert variant="destructive" className="m-6">
        <AlertTitle>Akses ditolak</AlertTitle>
        <AlertDescription>Detail Proyek Retail hanya tersedia untuk Superadmin, role Keuangan, Koordinator Umum, dan operator retail yang ditetapkan.</AlertDescription>
      </Alert>
    );
  if (detail.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memuat order retail...</div>;
  if (detail.isError || !job.id)
    return (
      <div className="space-y-4 p-6">
        <EmptyData
          label="Detail order retail belum dapat dimuat."
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => void detail.refetch()}>
              Coba lagi
            </Button>
          }
        />
        <Button variant="outline" render={<Link href="/dashboard/retail" />}>
          <ArrowLeft size={16} /> Kembali ke Layanan Retail
        </Button>
      </div>
    );

  const progressIndex = currentFlowIndex(status, Boolean(handoverDocument), isInvoicePaid);
  const currentStatus = statusInfo(isInvoicePaid && ["INVOICE_DITERBITKAN", "LUNAS"].includes(status) ? "LUNAS" : status);
  const retailActionTargets = [
    { label: "Susun layanan dan tarif", href: "/dashboard/retail/susun-kjl", roles: ["pilt_cs"] },
    { label: "Lengkapi metode dan kelompok", href: "/dashboard/retail/verifikasi-kebutuhan-kjl", roles: ["pilt_pemtek"] },
    { label: "Buka validasi KJL", tab: "commercial" as const, target: "retail-commercial-actions", roles: ["ketua_kelompok"] },
    { label: "Buka pencatatan kontrak", tab: "commercial" as const, target: "retail-commercial-actions", roles: ["pilt_cs"] },
    { label: "Buka pembayaran di muka", href: `/dashboard/retail/pembayaran?job=${encodeURIComponent(String(job.nomor_job ?? ""))}`, roles: ["pilt_kasir"] },
    { label: "Buka pekerjaan dan dokumen hasil", tab: "pekerjaan" as const, target: "retail-evidence-actions", roles: ["pju_admin", "ketua_kelompok", "koordinator", "pimpinan", "laboratorium", "analis"] },
    { label: "Buka pengajuan proforma", tab: "keuangan" as const, target: "retail-invoice-request-actions", roles: ["pju_admin"] },
    { label: "Buka serah terima hasil", tab: "pekerjaan" as const, target: "retail-handover-actions", roles: ["pilt_cs", "pilt_manager_operasional"] },
  ];
  const latestInvoiceStatus = String(latestInvoiceRequest?.status ?? "");
  const invoiceAction = retailFlowIndex !== 6
    ? undefined
    : role === "superadmin" && latestInvoiceStatus === "DIAJUKAN"
      ? { label: "Lihat validasi proforma", href: "/dashboard/proforma/validasi", roles: ["superadmin"] }
      : role === "superadmin" && latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved !== true
        ? { label: "Konfirmasi proforma pelanggan", href: "/dashboard/proforma/validasi", roles: ["superadmin"] }
        : role === "superadmin"
          ? { label: latestInvoiceStatus === "PROFORMA_TERBIT" ? "Lihat proses invoice" : "Buka pengajuan proforma", tab: "keuangan" as const, target: "retail-invoice-request-actions", roles: ["superadmin"] }
      : role === "pju_admin"
      ? latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved !== true
        ? { label: "Konfirmasi proforma pelanggan", href: "/dashboard/proforma/validasi", roles: ["pju_admin"] }
        : latestInvoiceStatus === "DIAJUKAN" || (latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved === true)
          ? undefined
          : { label: latestInvoiceStatus === "PERLU_PERBAIKAN" ? "Perbaiki pengajuan proforma" : "Ajukan proforma", tab: "keuangan" as const, target: "retail-invoice-request-actions", roles: ["pju_admin"] }
      : ["keu_subkoor", "kepala_bagian_umum"].includes(role) && latestInvoiceStatus === "DIAJUKAN"
        ? { label: "Validasi proforma", href: "/dashboard/proforma/validasi", roles: [role] }
        : role === "keu_billing" && latestInvoiceStatus === "DIAJUKAN"
          ? { label: "Buka antrean Billing", href: "/dashboard/proforma", roles: [role] }
          : role === "keu_billing" && latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved === true
            ? { label: "Lanjutkan pemeriksaan tagihan", href: "/dashboard/proforma/validasi", roles: [role] }
            : role === "keu_penguji" && latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved === true
              ? { label: "Terbitkan invoice akhir", href: "/dashboard/proforma/penguji", roles: [role] }
              : undefined;
  const currentRetailAction = retailFlowIndex === 6 ? invoiceAction : retailActionTargets[retailFlowIndex];
  const currentActionAvailable = Boolean(currentRetailAction && (
    role === "superadmin" || currentRetailAction.roles.includes(role) ||
    (retailFlowIndex === 5 && (job.can_upload_bukti_hasil || job.can_checkpoint_bukti_hasil || job.can_review_l1_bukti_hasil || job.can_review_l2_bukti_hasil)) ||
    (retailFlowIndex === 7 && canRecordHandover)
  ));
  function openCurrentRetailAction() {
    if (!currentRetailAction) return;
    if ("href" in currentRetailAction && currentRetailAction.href) {
      window.location.assign(currentRetailAction.href);
      return;
    }
    if ("tab" in currentRetailAction && currentRetailAction.tab && currentRetailAction.target) {
      setActiveTab(currentRetailAction.tab);
      window.setTimeout(() => document.getElementById(currentRetailAction.target)?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    }
  }

  const technicalInfo = kjlTechnicalStatus(technicalStatus);
  const paymentInfo = kjlPaymentStatus(paymentStatus);
  const technicalApproved = ["DISETUJUI", "SUBKONTRAK"].includes(technicalStatus);
  const reportFinal = latestReport?.status === "FINAL_VERIFIED";
  const invoiceInProcess = ["DIAJUKAN", "PROFORMA_TERBIT", "PERLU_PERBAIKAN", "INVOICE_TERBIT"].includes(latestInvoiceStatus);
  const kjlChecklist: { title: string; detail: string; state: KjlChecklistState }[] = [
    {
      title: "Layanan dan tarif KJL",
      detail: serviceItems.length ? `${serviceItems.length} rincian layanan tercatat` : "Belum ada layanan dan tarif",
      state: serviceItems.length ? "done" : technicalStatus === "MENUNGGU_PILT_CS" ? "current" : "waiting",
    },
    {
      title: "Metode dan pelaksana",
      detail: technicalStatus === "MENUNGGU_PEMTEK" ? "Sedang dilengkapi Pemtek" : technicalStatus === "PERLU_PERBAIKAN" ? "KJL perlu diperbaiki" : ["MENUNGGU_KETUA_KELOMPOK", "DISETUJUI", "SUBKONTRAK"].includes(technicalStatus) ? "Diteruskan ke tahap validasi Ketua" : "Menunggu layanan KJL disusun",
      state: ["MENUNGGU_KETUA_KELOMPOK", "DISETUJUI", "SUBKONTRAK"].includes(technicalStatus) ? "done" : technicalStatus === "MENUNGGU_PEMTEK" ? "current" : technicalStatus === "PERLU_PERBAIKAN" ? "attention" : "waiting",
    },
    {
      title: "Validasi Ketua Kelompok",
      detail: technicalStatus === "DISETUJUI" ? "KJL disetujui" : technicalStatus === "SUBKONTRAK" ? "KJL ditandai sebagai subkontrak" : technicalStatus === "DITOLAK" ? "KJL ditolak" : technicalStatus === "PERLU_PERBAIKAN" ? "Menunggu perbaikan KJL" : "Menunggu pemeriksaan Ketua",
      state: technicalApproved ? "done" : technicalStatus === "DITOLAK" ? "attention" : ["MENUNGGU_KETUA_KELOMPOK", "PERLU_PERBAIKAN"].includes(technicalStatus) ? "current" : "waiting",
    },
    {
      title: "Kontrak",
      detail: contractRecorded ? `Nomor ${job.kontrak?.nomor_kontrak ?? job.kontrak?.id_kontrak ?? "tercatat"}` : technicalApproved ? "Siap dibuat oleh PILT CS" : "Dibuat setelah KJL disetujui",
      state: contractRecorded ? "done" : technicalApproved ? "current" : "waiting",
    },
    {
      title: "Pembayaran di muka",
      detail: `${formatRupiah(advanceReceived)} diterima dari ${formatRupiah(advanceRequiredGross)} · sisa ${formatRupiah(outstandingGross)}`,
      state: advanceIsPaid || paymentStatus === "LUNAS" ? "done" : contractRecorded ? "current" : "waiting",
    },
    {
      title: "Pekerjaan dan dokumen hasil",
      detail: reportFinal ? `${expectedReport} sudah final` : latestReport ? `${expectedReport} sedang diperiksa` : advanceIsPaid ? "Pekerjaan dapat dimulai; dokumen hasil belum diajukan" : "Menunggu pembayaran di muka lunas",
      state: reportFinal ? "done" : latestReport ? "current" : advanceIsPaid || status === "PENGUJIAN" ? "current" : "waiting",
    },
    {
      title: "Proforma dan invoice",
      detail: invoice.nomor_invoice ? `Invoice ${invoice.nomor_invoice}` : latestInvoiceStatus ? latestInvoiceStatus.replaceAll("_", " ") : "Belum diajukan",
      state: invoice.id || latestInvoiceStatus === "INVOICE_TERBIT" ? "done" : invoiceInProcess ? latestInvoiceStatus === "PERLU_PERBAIKAN" ? "attention" : "current" : "waiting",
    },
    {
      title: "Serah terima hasil",
      detail: handoverDocument ? `Diserahkan kepada ${handoverDocument.nama_penerima || "klien"} pada ${dateLabel(handoverDocument.tanggal_serah_terima)}` : resultFile && isInvoicePaid ? "Siap dicatat oleh PILT" : "Setelah invoice lunas dan hasil final",
      state: handoverDocument ? "done" : resultFile && isInvoicePaid ? "current" : "waiting",
    },
  ];
  const checklistDoneCount = kjlChecklist.filter((item) => item.state === "done").length;
  const kjlProgressPercent = retailFlowIndex >= jltRetailSteps.length ? 100 : Math.round(((retailFlowIndex + 1) / jltRetailSteps.length) * 100);
  const contractValue = Number(job.kontrak?.nilai_kontrak_idr ?? 0);

  return (
    <section className="hris-page space-y-6">
      {isJltFlow && <header className="space-y-5 rounded-2xl border bg-background p-5 shadow-sm sm:p-7">
        <Button variant="ghost" size="sm" className="-ml-2" render={<Link href="/dashboard/retail" />}>
          <ArrowLeft size={16} /> Semua Permohonan KJL
        </Button>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">Detail permohonan KJL</p>
            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight sm:text-3xl">{job.nama_pekerjaan || job.nama_pelanggan || "Permohonan KJL"}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{job.nama_pelanggan} <span className="px-1.5">·</span> {job.unit_pelaksana?.nama_unit ?? "Unit pelaksana belum tersedia"}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span><strong className="font-semibold text-foreground">No. KJL</strong> {job.nomor_order_pilt ?? job.nomor_job}</span>
              {job.alokasi_dpm_list?.length ? <span><strong className="font-semibold text-foreground">Job</strong> {job.alokasi_dpm_list.map((item: { nomor_job: string }) => item.nomor_job).join(", ")}</span> : null}
              <span><strong className="font-semibold text-foreground">Diajukan</strong> {dateLabel(job.tanggal_permohonan)}</span>
              {job.kontrak?.nomor_kontrak && <span><strong className="font-semibold text-foreground">Kontrak</strong> {job.kontrak.nomor_kontrak}</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
            <StatusBadge status={technicalInfo.tone}>{technicalInfo.label}</StatusBadge>
            <StatusBadge status={currentStatus.tone}>Job: {currentStatus.label}</StatusBadge>
            <StatusBadge status={paymentInfo.tone}>Uang muka: {paymentInfo.label}</StatusBadge>
            {invoice.nomor_invoice && <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium">Invoice {invoice.nomor_invoice}</span>}
          </div>
        </div>
      </header>}
      {!isJltFlow && <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
        <div>
          <Button variant="ghost" size="sm" className="mb-2 -ml-2" render={<Link href="/dashboard/retail" />}>
            <ArrowLeft size={16} /> Semua Order Retail
          </Button>
          <h1 className="text-2xl font-bold">{job.nama_pelanggan}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Order {job.nomor_order_pilt ?? job.nomor_job} · Job {job.nomor_job} · {job.unit_pelaksana?.nama_unit ?? "Unit belum tersedia"} · Diterima {dateLabel(job.tanggal_perconto_diterima ?? job.tanggal_permohonan)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={currentStatus.tone}>{currentStatus.label}</StatusBadge>
          {invoice.nomor_invoice && <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium">Invoice {invoice.nomor_invoice}</span>}
        </div>
      </header>}

      {isJltFlow && <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.85fr)]">
        <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
          <div className="border-b px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Progres permohonan</p>
                <h2 className="mt-1 text-lg font-semibold">{retailFlowIndex >= jltRetailSteps.length ? "Seluruh proses selesai" : jltRetailSteps[retailFlowIndex]?.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{retailFlowIndex >= jltRetailSteps.length ? "Hasil sudah diserahterimakan kepada klien." : `Penanggung jawab: ${jltRetailSteps[retailFlowIndex]?.role}`}</p>
              </div>
              {currentActionAvailable && currentRetailAction && <Button size="sm" className="shrink-0" onClick={openCurrentRetailAction}><ArrowRight size={15} /> {currentRetailAction.label}</Button>}
            </div>
            <div className="mt-5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${kjlProgressPercent}%` }} /></div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{retailFlowIndex >= jltRetailSteps.length ? jltRetailSteps.length : retailFlowIndex + 1}/{jltRetailSteps.length} tahap</span>
            </div>
          </div>
          {status === "DIBATALKAN" ? <div className="p-5"><Alert variant="destructive"><AlertDescription>Permohonan dibatalkan dan tidak dapat dilanjutkan.</AlertDescription></Alert></div> : <ol className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
            {kjlChecklist.map((item, index) => {
              const done = item.state === "done";
              const current = item.state === "current";
              const attention = item.state === "attention";
              return <li key={item.title} className={`flex min-w-0 gap-3 rounded-xl border p-3 ${done ? "border-emerald-200 bg-emerald-50/60" : current ? "border-sky-200 bg-sky-50/60" : attention ? "border-amber-200 bg-amber-50/60" : "bg-muted/10"}`}>
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-600 text-white" : current ? "bg-sky-700 text-white" : attention ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"}`}>{done ? <Check size={14} /> : index + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
                  <p className={`mt-2 text-[10px] font-semibold uppercase tracking-wide ${done ? "text-emerald-700" : current ? "text-sky-800" : attention ? "text-amber-800" : "text-muted-foreground"}`}>{done ? "Selesai" : current ? "Sedang diproses" : attention ? "Perlu tindak lanjut" : "Belum dimulai"}</p>
                </div>
              </li>;
            })}
          </ol>}
          <div className="border-t bg-muted/20 px-5 py-3 text-xs text-muted-foreground sm:px-6">Checklist selesai <strong className="text-foreground">{checklistDoneCount} dari {kjlChecklist.length}</strong></div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ringkasan nilai</p><p className="mt-1 text-sm text-muted-foreground">Nilai jasa setelah diskon</p></div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><CircleDollarSign size={19} /></span>
            </div>
            <p className="mt-3 break-words text-2xl font-bold tracking-tight tabular-nums">{formatRupiah(advanceRequiredNet)}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/30 p-3"><p className="text-[11px] text-muted-foreground">Uang muka diterima</p><p className="mt-1 break-words text-sm font-semibold tabular-nums">{formatRupiah(advanceReceived)}</p></div>
              <div className="rounded-xl bg-amber-50 p-3"><p className="text-[11px] text-amber-800">Sisa uang muka</p><p className="mt-1 break-words text-sm font-semibold tabular-nums text-amber-950">{formatRupiah(outstandingGross)}</p></div>
            </div>
            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Nilai sebelum diskon</span><span className="text-right font-medium tabular-nums">{formatRupiah(job.nilai_sebelum_diskon ?? job.nilai_layanan)}</span></div>
              {Number(job.diskon_nominal ?? 0) > 0 && <div className="flex justify-between gap-3"><span className="text-muted-foreground">Diskon Ketua Kelompok</span><span className="text-right font-medium tabular-nums">− {formatRupiah(job.diskon_nominal)}</span></div>}
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">PPN uang muka</span><span className="text-right font-medium tabular-nums">{formatRupiah(advancePpn)}</span></div>
              <div className="flex justify-between gap-3 border-t pt-2"><span className="font-medium">Total uang muka bruto</span><span className="text-right font-semibold tabular-nums">{formatRupiah(advanceRequiredGross)}</span></div>
            </div>
          </div>
          <div className="rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kontrak</p><h2 className="mt-1 font-semibold">{contractRecorded ? job.kontrak?.nomor_kontrak ?? job.kontrak?.id_kontrak ?? "Kontrak tercatat" : "Belum tercatat"}</h2></div>
              {contractRecorded ? <StatusBadge status="ok">Tercatat</StatusBadge> : <StatusBadge status="neutral">Menunggu</StatusBadge>}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-sm">
              <div><dt className="text-xs text-muted-foreground">Tanggal kontrak</dt><dd className="mt-1 font-medium">{contractRecorded ? dateLabel(job.kontrak?.tanggal_kontrak) : "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Nilai kontrak</dt><dd className="mt-1 font-medium tabular-nums">{contractValue ? formatRupiah(contractValue) : "—"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-muted-foreground">Pelanggan pada kontrak</dt><dd className="mt-1 font-medium">{job.kontrak?.nama_pelanggan_snapshot ?? job.nama_pelanggan ?? "—"}</dd></div>
            </dl>
            {contractRecorded && job.kontrak?.id && <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline" href={`/dashboard/kontrak/${job.kontrak.id}`}>Buka detail kontrak <ArrowRight size={14} /></Link>}
          </div>
        </aside>
      </section>}

      <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="flex gap-2 overflow-x-auto p-2" role="tablist" aria-label="Bagian detail order retail">
          {retailDetailTabs.filter((tab) => isJltFlow ? tab.id !== "ringkasan" : tab.id !== "commercial").map((tab) => (
            <button
              key={tab.id}
              id={`retail-detail-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="retail-detail-panel"
              onClick={() => setActiveTab(tab.id)}
              className={`min-w-max rounded-xl px-4 py-2.5 text-left transition-colors ${activeTab === tab.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
            >
              <span className="block text-sm font-semibold">{tab.label}</span>
            </button>
          ))}
        </div>
      </section>

      <div id="retail-detail-panel" role="tabpanel" aria-labelledby={`retail-detail-tab-${activeTab}`} className="space-y-6">
        <p className="sr-only">{retailDetailTabs.find((tab) => tab.id === activeTab)?.description}</p>
      {isJltFlow && <section hidden style={{ display: "none" }} className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 bg-sky-50/60 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden sm:px-6">
            <span className="min-w-0"><span className="block font-semibold">Panduan proses order retail</span><span className="mt-1 block text-sm text-muted-foreground">{status === "DIBATALKAN" ? "Order dibatalkan." : `Tahap saat ini: ${jltRetailSteps[retailFlowIndex]?.title ?? "Order selesai"} · ${jltRetailSteps[retailFlowIndex]?.role ?? "PILT"}.`}</span></span>
            <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-sky-800"><span className="hidden sm:inline">Lihat alur lengkap</span><ChevronDown size={18} className="transition-transform group-open:rotate-180" /></span>
          </summary>
          <div className="border-t">
        <div className="px-5 py-4 sm:px-6">
          <h2 className="mt-1 text-lg font-semibold">Urutan kerja dan penanggung jawab</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ikuti tahap dari penawaran sampai hasil diserahkan. Status berwarna menunjukkan posisi order ini sekarang.</p>
        </div>
        {status === "DIBATALKAN" ? <div className="p-5"><Alert variant="destructive"><AlertDescription>Order dibatalkan dan tidak dapat dilanjutkan.</AlertDescription></Alert></div> : <>
          <ol className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7 sm:p-5">
            {jltRetailSteps.map((step, index) => {
              const complete = index < retailFlowIndex;
              const active = index === retailFlowIndex && retailFlowIndex < jltRetailSteps.length;
              return <li key={step.title} className={`min-w-0 rounded-xl border p-3 ${active ? "border-sky-300 bg-sky-50/70 ring-1 ring-sky-200" : complete ? "border-emerald-200 bg-emerald-50/50" : "bg-muted/10"}`}>
                <div className="flex items-center gap-2"><span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${complete ? "bg-emerald-600 text-white" : active ? "bg-sky-700 text-white" : "bg-muted text-muted-foreground"}`}>{complete ? <Check size={13} /> : index + 1}</span><p className="min-w-0 truncate text-xs font-semibold">{step.title}</p></div>
                <p className={`mt-2 text-[10px] font-semibold uppercase tracking-wide ${active ? "text-sky-800" : "text-muted-foreground"}`}>{step.role}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{step.detail}</p>
                <p className={`mt-2 text-[11px] font-semibold ${complete ? "text-emerald-700" : active ? "text-sky-800" : "text-muted-foreground"}`}>{complete ? "Selesai" : active ? "Tahap saat ini" : "Berikutnya"}</p>
              </li>;
            })}
          </ol>
          <div className="border-t bg-muted/20 px-5 py-4 sm:px-6">
            {retailFlowIndex >= jltRetailSteps.length ? <p className="text-sm font-semibold text-emerald-800">Order selesai. Laporan hasil sudah diserahkan kepada klien.</p> : <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Yang perlu dilakukan sekarang</p>
                <p className="mt-1 text-sm font-semibold">{jltRetailSteps[retailFlowIndex]?.role}: {[
                "PILT CS memilih layanan, menetapkan jumlah dan tarif, lalu meneruskan KJL ke Pemtek.",
                "Pemtek menetapkan metode dari Mapping Pengujian, kelompok pengujian, dan pelaksana lalu meneruskan KJL ke Ketua.",
                "Tetapkan nama pekerjaan dan diskon, lalu setujui KJL atau minta perbaikan.",
                "PILT Customer Service isi nomor, tanggal, masa, dan mata uang kontrak; setelah disimpan kontrak dapat dicetak.",
                "Catat pembayaran di muka beserta bukti sampai seluruh nilai bruto lunas.",
                `Selesaikan pengujian dan ajukan ${expectedReport} untuk pemeriksaan teknis.`,
                latestInvoiceStatus === "DIAJUKAN" ? "Pengajuan sudah dikirim dan sedang menunggu validasi berjenjang." : latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved !== true ? "Proforma sudah terbit. PJU Admin mencatat konfirmasi pelanggan sebelum proses invoice dilanjutkan." : latestInvoiceStatus === "PROFORMA_TERBIT" ? "Konfirmasi pelanggan sudah dicatat. Keuangan melanjutkan pemeriksaan pajak dan penerbitan invoice akhir." : latestInvoiceStatus === "PERLU_PERBAIKAN" ? "Pengajuan perlu diperbaiki. PJU Admin lengkapi koreksi lalu kirim ulang." : "PJU Admin ajukan proforma untuk diproses Keuangan.",
                `Catat serah terima ${expectedReport} kepada klien setelah tagihan dinyatakan selesai.`,
                ][retailFlowIndex]}</p>
                {!currentActionAvailable && <p className="mt-1 text-xs text-muted-foreground">{retailFlowIndex === 6 && latestInvoiceStatus === "DIAJUKAN" ? "Pengajuan menunggu validasi berjenjang oleh Keuangan." : retailFlowIndex === 6 && latestInvoiceStatus === "PROFORMA_TERBIT" && latestInvoiceRequest?.proforma_customer_approved !== true ? "Menunggu PJU Admin mencatat persetujuan pelanggan atas proforma." : retailFlowIndex === 6 && latestInvoiceStatus === "PROFORMA_TERBIT" ? "Keuangan melanjutkan pemeriksaan dokumen, pajak, dan penerbitan invoice." : retailFlowIndex === 6 ? "Tahap ini dimulai oleh PJU Admin setelah dokumen hasil final." : `Aksi tahap ini ditangani oleh ${jltRetailSteps[retailFlowIndex]?.role}.`}</p>}
              </div>
              {currentActionAvailable && currentRetailAction && <Button type="button" className="shrink-0" onClick={openCurrentRetailAction}><ArrowRight size={15} /> {currentRetailAction.label}</Button>}
            </div>}
          </div>
        </>}
          </div>
        </details>
      </section>}

      {isJltFlow && <div id="retail-commercial-actions" hidden={activeTab !== "commercial"} style={{ display: activeTab === "commercial" ? undefined : "none" }}><RetailCommercialWorkflow job={job} role={role} onChanged={() => detail.refetch()} /></div>}
      <div id="retail-evidence-actions" hidden={activeTab !== "pekerjaan"} style={{ display: activeTab === "pekerjaan" ? undefined : "none" }}><RetailJobEvidenceWorkflow job={job} onChanged={() => detail.refetch()} /></div>
      {isJltFlow && <div id="retail-invoice-request-actions" hidden={activeTab !== "keuangan"} style={{ display: activeTab === "keuangan" ? undefined : "none" }} className="space-y-5">
        <Card className="border-sky-200 bg-sky-50/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 !p-4 sm:!p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">Pembagian Job dan RO</h2>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Setelah KJL disetujui dan kontrak dicatat, kelola pembagian analisis KJL ke Job, alokasi nilai, dan RO DPM di ruang kerja Proyek &amp; RO. Validasi RO juga diproses dari antrean bersama di sana.</p>
            </div>
            {job.id ? <Button variant="outline" render={<Link href={`/dashboard/proyek/${encodeURIComponent(String(job.id))}`} />}>Buka detail Proyek &amp; RO</Button> : <p className="max-w-sm text-sm text-amber-800">Detail Proyek &amp; RO belum tersedia.</p>}
          </CardContent>
        </Card>
        <RetailInvoiceRequestWorkflow job={job} role={role} onChanged={async () => { await detail.refetch(); }} />
      </div>}

      {isJltFlow && <section id="retail-handover-actions" hidden={activeTab !== "pekerjaan"} style={{ display: activeTab === "pekerjaan" ? undefined : "none" }} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
        <div className="min-w-0">
          <h2 className="font-semibold">Serah terima hasil kepada klien</h2>
          <p className="mt-1 text-sm text-muted-foreground">PILT mencatat penerima dan bukti penyerahan {expectedReportLabel} setelah dokumen final dan invoice lunas. Setelah dicatat, order otomatis selesai.</p>
          {handoverDocument && <p className="mt-2 text-sm font-medium text-emerald-700">Hasil sudah diserahkan kepada {handoverDocument.nama_penerima || "klien"} pada {dateLabel(handoverDocument.tanggal_serah_terima)}.</p>}
          {!handoverDocument && (!isInvoicePaid || !resultFile) && <p className="mt-2 text-xs text-amber-700">Tombol serah terima terbuka setelah {expectedReport} final tersedia dan invoice lunas.</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {handoverDocument && <StatusBadge status="ok">Order selesai</StatusBadge>}
          {canRecordHandover && isInvoicePaid && resultFile && !handoverDocument && <Button onClick={() => { setHandoverForm(blankHandover()); setHandoverFile(null); setHandoverError(""); setHandoverOpen(true); }}><FileCheck2 size={15} /> Catat serah terima {expectedReport}</Button>}
        </div>
      </section>}

      {!isJltFlow && <section hidden={activeTab !== "keuangan"} style={{ display: activeTab === "keuangan" ? undefined : "none" }} className="rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold">Alur order dan penagihan</h2>
          <p className="mt-1 text-sm text-muted-foreground">Setiap tahap menunjukkan siapa yang memproses dan kapan langkah berikutnya tersedia.</p>
        </div>
        {status === "DIBATALKAN" ? (
          <Alert variant="destructive">
            <AlertDescription>Order dibatalkan dan tidak dapat dilanjutkan.</AlertDescription>
          </Alert>
        ) : (
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {flowSteps.map((step, index) => {
              const complete = index < progressIndex;
              const active = index === progressIndex && progressIndex < flowSteps.length;
              return (
                <li key={step.title} className="relative min-w-0">
                  <div className="flex items-start gap-3">
                    <span
                      className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${complete ? "bg-emerald-600 text-white" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {complete ? <Check size={15} /> : index + 1}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className={`text-sm font-semibold leading-snug ${active ? "text-foreground" : complete ? "text-emerald-800" : "text-muted-foreground"}`}>{step.title}</p>
                      <p className="mt-1 text-[11px] font-semibold tracking-wide text-muted-foreground">{step.role}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.detail}</p>
                      <p className={`mt-2 text-xs font-medium ${complete ? "text-emerald-700" : active ? "text-primary" : "text-muted-foreground"}`}>{complete ? "Selesai" : active ? "Tahap saat ini" : "Menunggu"}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
          {canBill && status === "SIAP_DITAGIH" && !invoice.id && (
            <Button onClick={issueInvoice}>
              <FileText size={15} /> Terbitkan Invoice
            </Button>
          )}
          {canSettle && status === "INVOICE_DITERBITKAN" && (
            <Button onClick={recordReceipt}>
              <CircleDollarSign size={15} /> Catat Penerimaan
            </Button>
          )}
          {canManage && isInvoicePaid && resultFile && (
            <a className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted" href={fileUrl(String(resultFile))} target="_blank" rel="noreferrer">
              <Printer size={15} /> Lihat / Cetak {expectedReport}
            </a>
          )}
          {canRecordHandover && isInvoicePaid && resultFile && !handoverDocument && (
            <Button
              onClick={() => {
                setHandoverForm(blankHandover());
                setHandoverFile(null);
                setHandoverError("");
                setHandoverOpen(true);
              }}
            >
              <FileCheck2 size={15} /> Catat Serah Terima
            </Button>
          )}
          {handoverDocument && <StatusBadge status="ok">Serah terima tercatat</StatusBadge>}
        </div>
        <div className="mt-5 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 sm:flex-row sm:items-center">
          <Wallet className="size-4 shrink-0 text-amber-700" />
          <p className="text-sm leading-relaxed text-amber-950">
            <strong>Belanja bahan bila diperlukan:</strong> ajukan dari tahap pengujian, Keuangan - Penguji meninjau dan mencadangkan OPS_KANTOR, lalu Bendahara mencatat pembayaran.
          </p>
        </div>
      </section>}

      {!isJltFlow && <div hidden={activeTab !== "ringkasan"} style={{ display: activeTab === "ringkasan" ? undefined : "none" }} className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Nilai layanan", value: formatRupiah(job.nilai_layanan), icon: CircleDollarSign, accent: "bg-sky-50 text-sky-700" },
          { label: "Penerimaan tercatat", value: formatRupiah(paid), icon: CircleDollarSign, accent: "bg-emerald-50 text-emerald-700" },
          { label: "Sisa piutang", value: formatRupiah(Math.max(0, Number(invoice.nominal ?? 0) - paid)), icon: Wallet, accent: "bg-amber-50 text-amber-700" },
        ].map(({ label, value, icon: Icon, accent }) => (
          <Card key={label}>
            <CardContent className="flex min-h-[112px] items-center justify-between gap-4 !p-5 sm:!p-6">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="mt-2 break-words text-xl font-semibold tracking-tight tabular-nums">{value}</p>
              </div>
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${accent}`}>
                <Icon size={19} />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
      }

      {!isJltFlow && <details hidden={activeTab !== "ringkasan"} style={{ display: activeTab === "ringkasan" ? undefined : "none" }} className="group overflow-hidden rounded-2xl border bg-background shadow-sm">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden sm:px-6">
          <span><span className="block font-semibold">Informasi order dan pekerjaan</span><span className="mt-1 block text-sm text-muted-foreground">Identitas order, kategori, keluaran hasil, sampel bila berlaku, dan dokumen pendukung.</span></span>
          <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{expectedReport} · {latestReport?.nomor_laporan ?? "belum diajukan"}</span>
        </summary>
        <div className="border-t">
        <dl className="grid gap-x-8 px-5 py-2 sm:grid-cols-2 sm:px-6">
          {[
            ["Nomor KJL", job.nomor_order_pilt ?? job.nomor_job],
            ["Nama klien", job.nama_pelanggan],
            ["Unit pelaksana", job.unit_pelaksana?.nama_unit ?? "—"],
            ["Jenis pekerjaan", job.kategori_job ? String(job.kategori_job).replaceAll("_", " ") : "Belum ditetapkan"],
            ["Keluaran hasil", expectedReportLabel],
            ...(job.ada_sampel == null ? [["Kebutuhan sampel", "Belum ditentukan"]] : []),
            ...(job.ada_sampel === true ? [["Status perconto", job.perconto_list?.length ? `${job.perconto_list.length} perconto diterima` : job.nomor_tanda_terima_perconto ? "Tanda terima lama tercatat" : "Menunggu penerimaan PILT"]] : []),
            [`Nomor ${expectedReport}`, latestReport?.nomor_laporan ?? job.nomor_lhu ?? "Belum diajukan"],
            ["Tanggal laporan", dateLabel(latestReport?.tanggal_laporan ?? job.tanggal_lhu)],
            ["Catatan umum order", job.detail_perconto ?? "—"],
            ["Nomor invoice", invoice.nomor_invoice ?? "Belum diterbitkan"],
            ["Status tagihan", invoice.status ? String(invoice.status).replaceAll("_", " ") : "Belum ditagihkan"],
          ].map(([label, value]) => (
            <div key={String(label)} className="border-b py-3">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-4 border-t px-5 py-4 text-sm sm:px-6">
          {job.file_tanda_terima && (
            <a className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline" href={fileUrl(String(job.file_tanda_terima))} target="_blank" rel="noreferrer">
              <Paperclip size={14} /> Tanda terima perconto
            </a>
          )}
        </div>
        </div>
      </details>
      }

      <details hidden={activeTab !== "pekerjaan"} style={{ display: activeTab === "pekerjaan" ? undefined : "none" }} className="group overflow-hidden rounded-2xl border bg-background shadow-sm">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden sm:px-6">
          <span><span className="block font-semibold">Dokumen hasil dan serah terima</span><span className="mt-1 block text-sm text-muted-foreground">Buka untuk melihat file laporan dan bukti penyerahan kepada klien.</span></span>
          <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{handoverDocument ? "Hasil diserahkan" : resultFile ? "Laporan tersedia" : "Belum ada file hasil"}</span>
        </summary>
        <div className="border-t">
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
          <div className="min-w-0 rounded-xl border p-4">
            <p className="text-sm font-semibold">Laporan hasil {expectedReport}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {latestReport?.nomor_laporan ?? job.nomor_lhu ?? `Nomor ${expectedReport} belum diajukan`}
              {(latestReport?.tanggal_laporan ?? job.tanggal_lhu) ? ` · ${dateLabel(latestReport?.tanggal_laporan ?? job.tanggal_lhu)}` : ""}
            </p>
            {resultFile && isInvoicePaid ? (
              <a className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline" href={fileUrl(String(resultFile))} target="_blank" rel="noreferrer">
                <FileText size={15} /> Buka / unduh {expectedReport}
              </a>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{resultFile ? `${expectedReport} tersedia setelah invoice lunas.` : `File ${expectedReport} belum diajukan.`}</p>
            )}
          </div>
          <div className="min-w-0 rounded-xl border p-4">
            <p className="text-sm font-semibold">Bukti serah terima</p>
            {handoverDocument ? (
              <>
                <p className="mt-1 text-xs text-muted-foreground">
                  Diterima oleh {handoverDocument.nama_penerima || "—"} · {dateLabel(handoverDocument.tanggal_serah_terima)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Dicatat oleh {handoverDocument.pengunggah?.nama || "—"} · {dateLabel(handoverDocument.created_at)}
                </p>
                <a className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline" href={fileUrl(String(handoverDocument.path_file))} target="_blank" rel="noreferrer">
                  <Paperclip size={15} /> {handoverDocument.nama_file || "Buka bukti serah terima"}
                </a>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">Belum ada bukti serah terima yang diunggah.</p>
            )}
          </div>
        </div>
        </div>
      </details>

      <details hidden={activeTab !== "pekerjaan"} style={{ display: activeTab === "pekerjaan" ? undefined : "none" }} className="group overflow-hidden rounded-2xl border bg-background shadow-sm">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden sm:px-6">
          <span><span className="block font-semibold">Perconto dan rincian layanan</span><span className="mt-1 block text-sm text-muted-foreground">Buka untuk memeriksa sampel yang diterima dan item layanan yang disepakati.</span></span>
          <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{job.ada_sampel === false ? "Tanpa sampel" : `${(job.perconto_list ?? []).length} perconto`} · {serviceItems.length} layanan</span>
        </summary>
        <div className="border-t">
        {job.ada_sampel !== false && (
          <div className="space-y-2 p-4 sm:p-5">
            {(job.perconto_list ?? []).length ? (job.perconto_list as Row[]).map((sample) => (
              <div key={String(sample.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                <div>
                  <p className="font-medium">{sample.nomor_perconto} · {sample.sifat_perconto}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{sample.jumlah} {sample.satuan} · diterima {dateLabel(sample.tanggal_diterima)} oleh {sample.penerima?.nama ?? "PILT"}</p>
                  {sample.keterangan && <p className="mt-1 text-sm text-muted-foreground">{sample.keterangan}</p>}
                </div>
              </div>
            )) : job.nomor_tanda_terima_perconto ? (
              <p className="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">Tanda terima lama {job.nomor_tanda_terima_perconto} tercatat pada {dateLabel(job.tanggal_perconto_diterima)}. Data ini belum memiliki rincian perconto terstruktur.</p>
            ) : (
              <p className="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">Belum ada perconto diterima. PILT dapat mencatatnya di halaman Penerimaan Sampel setelah order aktif.</p>
            )}
          </div>
        )}
        {serviceItems.length ? (
          <div className="overflow-x-auto p-4 sm:p-5">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="w-12 p-3">No.</th>
                  <th className="p-3">Nama</th>
                  <th className="w-24 p-3 text-right">Jumlah</th>
                  <th className="w-32 p-3">Satuan</th>
                  <th className="w-40 p-3">ID sampel</th>
                  <th className="min-w-64 p-3">Keterangan / analisa</th>
                </tr>
              </thead>
              <tbody>
                {serviceItems.map((item, index) => (
                  <tr key={String(item.id ?? index)} className="border-b last:border-0 align-top">
                    <td className="p-3 text-muted-foreground">{index + 1}</td>
                    <td className="p-3 font-medium">{item.nama_layanan || "—"}</td>
                    <td className="p-3 text-right tabular-nums">{item.jumlah ?? 1}</td>
                    <td className="p-3">{item.satuan || "—"}</td>
                    <td className="p-3">{item.id_sampel || "—"}</td>
                    <td className="whitespace-pre-wrap p-3 text-muted-foreground">{item.catatan || item.parameter_uji || item.metode_uji || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-sm text-muted-foreground sm:px-6">{job.detail_perconto || "Belum ada rincian sampel yang dicatat."}</div>
        )}
        </div>
      </details>

      <section hidden={activeTab !== "keuangan"} style={{ display: activeTab === "keuangan" ? undefined : "none" }} className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-muted/30 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-semibold">Pengajuan belanja bahan</h2>
            <p className="mt-1 text-sm text-muted-foreground">Riwayat kebutuhan bahan untuk order ini dan status pemeriksaan/pembayarannya.</p>
          </div>
          {canManage && status === "PENGUJIAN" && (
            <Button
              onClick={() => {
                setExpenseForm(blankExpense());
                setExpenseError("");
                setExpenseOpen(true);
              }}
            >
              <Wallet size={15} /> Ajukan Belanja
            </Button>
          )}
        </div>
        {expenses.length ? (
          <div className="overflow-x-auto p-4 sm:p-5">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="rounded-l-lg p-3">Pengajuan</th>
                  <th className="p-3">Kebutuhan</th>
                  <th className="p-3 text-right">Nominal</th>
                  <th className="p-3">Status</th>
                  <th className="rounded-r-lg p-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => {
                  const value = expenseStatus(String(expense.status ?? ""));
                  return (
                    <tr key={String(expense.id)} className="border-b last:border-0">
                      <td className="p-3">
                        <p className="font-medium">{expense.nomor_pengajuan}</p>
                        <p className="text-xs text-muted-foreground">{dateLabel(expense.tanggal)}</p>
                      </td>
                      <td className="p-3">
                        <p>{expense.nama_kegiatan}</p>
                        {expense.keterangan && <p className="mt-0.5 text-xs text-muted-foreground">{expense.keterangan}</p>}
                      </td>
                      <td className="p-3 text-right font-medium tabular-nums">{formatRupiah(expense.jumlah)}</td>
                      <td className="p-3">
                        <StatusBadge status={value.tone}>{value.label}</StatusBadge>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setExpenseDetail(expense);
                              setReviewMode(false);
                              setReviewNote("");
                              setReviewError("");
                            }}
                          >
                            <Eye size={14} /> Rincian
                          </Button>
                          {((canReviewKarwas && expense.status === "DIAJUKAN") || (canReviewKeuangan && expense.status === "DISETUJUI_KARWAS") || (canReviewKabag && expense.status === "DISETUJUI_KEUANGAN")) && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setExpenseDetail(expense);
                                setReviewMode(true);
                                setReviewNote("");
                                setReviewError("");
                              }}
                            >
                              <Check size={14} /> Review
                            </Button>
                          )}
                          {canPayExpense && expense.status === "DISETUJUI_KABAG" && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setPaymentExpense(expense);
                                setPaymentForm(blankPayment());
                                setPaymentFile(null);
                                setPaymentError("");
                              }}
                            >
                              <CircleDollarSign size={14} /> Catat Bayar
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Belum ada pengajuan belanja bahan untuk order ini.</div>
        )}
      </section>
      </div>

      <Modal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="Ajukan Belanja Layanan Retail"
        description={`KJL ${job.nomor_order_pilt ?? job.nomor_job} · ${job.nama_pelanggan} · sumber dana OPS_KANTOR`}
        size="md"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setExpenseOpen(false)}>
              Batal
            </Button>
            <Button disabled={createExpenseMutation.isPending} onClick={submitExpense}>
              {createExpenseMutation.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <Wallet size={15} />} Kirim ke Keuangan - Penguji
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm sm:col-span-2">
            Barang / kebutuhan *
            <Input maxLength={200} value={expenseForm.nama_kegiatan} onChange={(event) => setExpenseForm((current) => ({ ...current, nama_kegiatan: event.target.value }))} placeholder="Contoh: reagen untuk pengujian sampel" />
          </label>
          <label className="grid gap-1 text-sm">
            Tanggal pengajuan *<Input type="date" value={expenseForm.tanggal} onChange={(event) => setExpenseForm((current) => ({ ...current, tanggal: event.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            Nominal *<MoneyInput value={expenseForm.jumlah} onValueChange={(value) => setExpenseForm((current) => ({ ...current, jumlah: value }))} placeholder="0" />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Rincian dan alasan
            <textarea
              className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
              maxLength={500}
              value={expenseForm.keterangan}
              onChange={(event) => setExpenseForm((current) => ({ ...current, keterangan: event.target.value }))}
              placeholder="Jumlah dan satuan barang untuk order ini"
            />
          </label>
        </div>
        <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">Saldo OPS_KANTOR dicadangkan setelah Keuangan - Penguji menyetujui. Bendahara mencatat pengeluaran setelah pembayaran dilakukan.</p>
        {expenseError && (
          <Alert variant="destructive">
            <AlertDescription>{expenseError}</AlertDescription>
          </Alert>
        )}
      </Modal>

      <Modal
        open={Boolean(expenseDetail)}
        onClose={() => {
          setExpenseDetail(null);
          setReviewMode(false);
          setReviewError("");
        }}
        title={reviewMode ? (expenseDetail?.status === "DIAJUKAN" ? "Validasi Keuangan - Penguji" : expenseDetail?.status === "DISETUJUI_KARWAS" ? "Validasi Keuangan" : "Persetujuan Kabag") : "Rincian Pengajuan Belanja Retail"}
        description={expenseDetail ? `${expenseDetail.nomor_pengajuan} · KJL ${job.nomor_order_pilt ?? job.nomor_job} · ${job.nama_pelanggan}` : undefined}
        size="lg"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setExpenseDetail(null);
                setReviewMode(false);
              }}
            >
              Tutup
            </Button>
            {expenseDetail && !reviewMode && canManage && expenseDetail.status === "DIAJUKAN" && (
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted">
                <Paperclip size={14} />
                {supportFile ? supportFile.name : "Lampirkan dokumen"}
                <input
                  className="sr-only"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(event) => {
                    setSupportFile(event.target.files?.[0] ?? null);
                    setSupportError("");
                  }}
                />
              </label>
            )}
            {expenseDetail && !reviewMode && supportFile && (
              <Button variant="outline" disabled={uploadSupportMutation.isPending} onClick={() => uploadSupportMutation.mutate({ id: String(expenseDetail.id), file: supportFile })}>
                {uploadSupportMutation.isPending ? <LoaderCircle className="animate-spin" size={15} /> : <Paperclip size={15} />} Unggah
              </Button>
            )}
            {expenseDetail &&
              reviewMode &&
              canReviewExpense &&
              ((canReviewKarwas && expenseDetail.status === "DIAJUKAN") || (canReviewKeuangan && expenseDetail.status === "DISETUJUI_KARWAS") || (canReviewKabag && expenseDetail.status === "DISETUJUI_KEUANGAN")) && (
                <>
                  <Button variant="destructive" disabled={reviewExpenseMutation.isPending} onClick={() => reviewExpense(false)}>
                    {reviewExpenseMutation.isPending ? <LoaderCircle className="animate-spin" size={15} /> : <X size={15} />} Tolak
                  </Button>
                  <Button disabled={reviewExpenseMutation.isPending} onClick={() => reviewExpense(true)}>
                    {reviewExpenseMutation.isPending ? <LoaderCircle className="animate-spin" size={15} /> : <Check size={15} />}{" "}
                    {expenseDetail.status === "DIAJUKAN" ? "Setujui & Reservasi" : expenseDetail.status === "DISETUJUI_KARWAS" ? "Setujui Validasi Keuangan" : "Setujui sebagai Kabag"}
                  </Button>
                </>
              )}
          </>
        }
      >
        {expenseDetail && (
          <>
            <ModalSection title="Rincian kebutuhan dan sumber dana">
              <dl className="grid gap-x-6 sm:grid-cols-2">
                {[
                  ["Nomor pengajuan", expenseDetail.nomor_pengajuan],
                  ["Status", expenseStatus(String(expenseDetail.status ?? "")).label],
                  ["KJL retail", `${job.nomor_order_pilt ?? job.nomor_job} · ${job.nama_pelanggan}`],
                  ["Unit pelaksana", job.unit_pelaksana?.nama_unit ?? "—"],
                  ["Barang / kebutuhan", expenseDetail.nama_kegiatan],
                  ["Tanggal pengajuan", dateLabel(expenseDetail.tanggal)],
                  ["Nominal", formatRupiah(expenseDetail.jumlah)],
                  ["Sumber dana", `OPS_KANTOR · TA ${job.tahun_fiscal ?? "—"}`],
                  ["Diajukan oleh", expenseDetail.pembuat?.nama ?? "—"],
                  ["Keterangan", expenseDetail.keterangan ?? "—"],
                ].map(([label, value]) => (
                  <div key={String(label)} className="border-b py-2.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </ModalSection>
            <ModalSection title="Riwayat persetujuan dan pembayaran" description="Rincian pemeriksa, catatan keputusan, dan pembayaran untuk setiap tahap.">
              <dl className="grid gap-x-6 sm:grid-cols-2">
                <div className="border-b py-2.5">
                  <dt className="text-xs text-muted-foreground">Validasi Keuangan - Penguji</dt>
                  <dd className="mt-1 text-sm font-medium">{expenseDetail.pemeriksa?.nama ? `${expenseDetail.pemeriksa.nama} · ${dateLabel(expenseDetail.diperiksa_pada)}` : "Belum diproses"}</dd>
                  <dd className="mt-1 text-xs text-muted-foreground">{expenseDetail.catatan_pemeriksa || "Tidak ada catatan."}</dd>
                </div>
                <div className="border-b py-2.5">
                  <dt className="text-xs text-muted-foreground">Validasi Keuangan</dt>
                  <dd className="mt-1 text-sm font-medium">{expenseDetail.validator_keuangan?.nama ? `${expenseDetail.validator_keuangan.nama} · ${dateLabel(expenseDetail.divalidasi_keuangan_pada)}` : "Belum diproses"}</dd>
                  <dd className="mt-1 text-xs text-muted-foreground">{expenseDetail.catatan_keuangan || "Tidak ada catatan."}</dd>
                </div>
                <div className="border-b py-2.5">
                  <dt className="text-xs text-muted-foreground">Persetujuan Kabag</dt>
                  <dd className="mt-1 text-sm font-medium">{expenseDetail.validator_kabag?.nama ? `${expenseDetail.validator_kabag.nama} · ${dateLabel(expenseDetail.divalidasi_kabag_pada)}` : "Belum diproses"}</dd>
                  <dd className="mt-1 text-xs text-muted-foreground">{expenseDetail.catatan_kabag || "Tidak ada catatan."}</dd>
                </div>
                <div className="border-b py-2.5">
                  <dt className="text-xs text-muted-foreground">Nomor pembayaran</dt>
                  <dd className="mt-1 text-sm font-medium">{expenseDetail.nomor_pembayaran ?? "Belum dibayar"}</dd>
                </div>
                <div className="border-b py-2.5">
                  <dt className="text-xs text-muted-foreground">Tanggal bayar / Bendahara</dt>
                  <dd className="mt-1 text-sm font-medium">{expenseDetail.tanggal_bayar ? `${dateLabel(expenseDetail.tanggal_bayar)} · ${expenseDetail.pembayar?.nama ?? "—"}` : "—"}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-3 text-sm">
                {expenseDetail.file_dokumen && (
                  <a className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline" href={fileUrl(String(expenseDetail.file_dokumen))} target="_blank" rel="noreferrer">
                    <Paperclip size={14} /> Dokumen pendukung
                  </a>
                )}
                {expenseDetail.file_bukti_bayar && (
                  <a className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline" href={fileUrl(String(expenseDetail.file_bukti_bayar))} target="_blank" rel="noreferrer">
                    <FileText size={14} /> Bukti pembayaran
                  </a>
                )}
                {!expenseDetail.file_dokumen && !expenseDetail.file_bukti_bayar && <span className="text-muted-foreground">Belum ada dokumen terlampir.</span>}
              </div>
              {supportError && (
                <Alert variant="destructive">
                  <AlertDescription>{supportError}</AlertDescription>
                </Alert>
              )}
            </ModalSection>
            {reviewMode && (
              <label className="grid gap-1 text-sm">
                {expenseDetail.status === "DIAJUKAN" ? "Catatan Keuangan - Penguji" : expenseDetail.status === "DISETUJUI_KARWAS" ? "Catatan validasi Keuangan" : "Catatan persetujuan Kabag"}
                <span className="text-xs text-muted-foreground">Wajib diisi jika pengajuan ditolak.</span>
                <textarea
                  className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                  maxLength={500}
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                  placeholder="Catatan pemeriksaan atau alasan penolakan"
                />
              </label>
            )}
            {reviewError && (
              <Alert variant="destructive">
                <AlertDescription>{reviewError}</AlertDescription>
              </Alert>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(paymentExpense)}
        onClose={() => {
          setPaymentExpense(null);
          setPaymentError("");
        }}
        title="Catat Pembayaran Belanja Retail"
        description={paymentExpense ? `${paymentExpense.nomor_pengajuan} · ${paymentExpense.nama_kegiatan} · ${formatRupiah(paymentExpense.jumlah)}` : undefined}
        size="md"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setPaymentExpense(null)}>
              Batal
            </Button>
            <Button disabled={payExpenseMutation.isPending} onClick={payExpense}>
              {payExpenseMutation.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <CircleDollarSign size={15} />} Simpan Pembayaran
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Nomor pembayaran
            <Input maxLength={100} placeholder={paymentNomor.placeholder} value={paymentForm.nomor_pembayaran ?? ""} onChange={(event) => setPaymentForm((current) => ({ ...current, nomor_pembayaran: event.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            Tanggal bayar *<Input type="date" value={paymentForm.tanggal_bayar} onChange={(event) => setPaymentForm((current) => ({ ...current, tanggal_bayar: event.target.value }))} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Cara bayar *<select className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal" value={paymentForm.metode} onChange={(event) => setPaymentForm((current) => ({ ...current, metode: event.target.value as "BANK" | "TUNAI" }))}><option value="BANK">Transfer bank</option><option value="TUNAI">Tunai</option></select></label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Bukti pembayaran *<Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setPaymentFile(event.target.files?.[0] ?? null)} />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Catatan
            <textarea
              className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
              maxLength={500}
              value={paymentForm.catatan}
              onChange={(event) => setPaymentForm((current) => ({ ...current, catatan: event.target.value }))}
            />
          </label>
        </div>
        {!(paymentForm.nomor_pembayaran ?? "").trim() && <NomorPembayaranPreview nomor={paymentNomor.nomorOtomatis} />}
        {paymentError && (
          <Alert variant="destructive">
            <AlertDescription>{paymentError}</AlertDescription>
          </Alert>
        )}
      </Modal>

      <Modal
        open={handoverOpen}
        onClose={() => setHandoverOpen(false)}
        title={`Catat Serah Terima ${expectedReport}`}
        description={`${job.nomor_job} · ${expectedReport} ${latestReport?.nomor_laporan ?? job.nomor_lhu ?? "—"}`}
        size="md"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setHandoverOpen(false)}>
              Batal
            </Button>
            <Button disabled={handoverMutation.isPending} onClick={submitHandover}>
              {handoverMutation.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <FileCheck2 size={15} />} Simpan Serah Terima
            </Button>
          </>
        }
      >
        <p className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-900">Invoice sudah lunas. Catat penerima dan unggah tanda terima atau berita acara untuk menyelesaikan order.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Tanggal serah terima *<Input type="date" value={handoverForm.tanggal_serah_terima} onChange={(event) => setHandoverForm((current) => ({ ...current, tanggal_serah_terima: event.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            Nama penerima *<Input maxLength={200} value={handoverForm.nama_penerima} onChange={(event) => setHandoverForm((current) => ({ ...current, nama_penerima: event.target.value }))} placeholder={`Nama penerima ${expectedReport}`} />
          </label>
          <div className="sm:col-span-2">
            <DocumentUploadField label="Bukti serah terima *" accept=".pdf,.jpg,.jpeg,.png" value={handoverFile} onChange={setHandoverFile} disabled={handoverMutation.isPending} className="p-3 sm:p-3" />
            <p className="mt-1 text-xs text-muted-foreground">Unggah tanda terima atau berita acara (PDF, JPG, atau PNG; maks. 10 MB).</p>
          </div>
        </div>
        {handoverError && (
          <Alert variant="destructive">
            <AlertDescription>{handoverError}</AlertDescription>
          </Alert>
        )}
      </Modal>
    </section>
  );
}
