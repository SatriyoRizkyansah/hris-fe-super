"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CircleDollarSign, ClipboardList, Eye, LoaderCircle, Plus, ShieldCheck, WalletCards } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { NomorPembayaranPreview, useNomorPembayaranPreview } from "@/components/common/NomorPembayaranPreview";
import { WorkflowDiagram, type WorkflowAction, type WorkflowStage } from "@/components/common/WorkflowDiagram";
import { PurchaseRequestDetailModals } from "@/components/pengajuan-belanja/PurchaseRequestDetailModals";
import { PurchaseRequestReviewModal } from "@/components/pengajuan-belanja/PurchaseRequestReviewModal";
import { browserApi } from "@/lib/api/browser-client";
import { apiData, setBrowserToken, useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { displaySafe } from "@/lib/hris/display-safe";
import type { CreatePengajuanBelanjaDto } from "@/lib/api/generated/api-generated";

type Row = Record<string, any>;
type Form = { ro_id: string; permintaan_pbj_id: string; nama_kegiatan: string; no_kuitansi: string; tanggal: string; jumlah: string; keterangan: string; jenis: "BELANJA_LANGSUNG" | "PANJAR_PERJALANAN" };
type ProjectRow = { id: string; no_kontrak?: string; nama_proyek?: string; tahun_fiscal?: number };
type PaymentForm = { nomor_pembayaran?: string; tanggal_bayar: string; metode?: "BANK" | "TUNAI"; catatan?: string; dana_sumber_id?: string };
type ReviewPengajuanBelanjaDto = { disetujui: boolean; catatan?: string };
type BayarPengajuanBelanjaDto = { nomor_pembayaran?: string; tanggal_bayar: string; metode?: "BANK" | "TUNAI"; catatan?: string; dana_sumber_id: string };
const today = () => new Date().toISOString().slice(0, 10);
const NO_PBJ_REFERENCE = "__tanpa_referensi_pbj__";
const blankForm = (): Form => ({ ro_id: "", permintaan_pbj_id: "", nama_kegiatan: "", no_kuitansi: "", tanggal: today(), jumlah: "", keterangan: "", jenis: "BELANJA_LANGSUNG" });
const blankPayment = (): PaymentForm => ({ nomor_pembayaran: "", tanggal_bayar: today(), metode: "BANK", catatan: "" });
function listRows(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 4 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}
function isLegacyRetailExpense(row: Row) {
  // Distinguish the old retail model from the newer SLIP model explicitly.
  // The old model uses its own endpoints and OPS_KANTOR review modal.
  if (row.record_model === "RETAIL_LEGACY") return true;
  if (row.record_model === "SLIP") return false;
  return row.jenis_sumber === "LAYANAN_RETAIL" && !row.ro;
}
function objectData(value: unknown): Row {
  let current: any = value;
  for (let index = 0; index < 4 && current && typeof current === "object"; index += 1) {
    if (current.data && typeof current.data === "object") current = current.data;
    else break;
  }
  return current && typeof current === "object" ? current : {};
}
function roDisplayName(ro: Row) {
  return displaySafe(ro.nama_ro, "Nama RO belum tersedia");
}
function roAccountingReference(ro: Row) {
  const makCode = displaySafe(ro.kode_mak, "");
  if (makCode) return `MAK ${makCode}`;
  const jobNumber = displaySafe(ro.nomor_job, "");
  return jobNumber ? `Job ${jobNumber}` : null;
}
function formatDateTime(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  DIAJUKAN: "Diajukan",
  DISETUJUI_KARWAS: "Menunggu Subkoor Keuangan",
  DITOLAK_KARWAS: "Ditolak Keuangan - Penguji",
  DISETUJUI_KEUANGAN: "Menunggu Kasubag Keuangan",
  DITOLAK_KEUANGAN: "Ditolak Subkoor Keuangan",
  DISETUJUI_KASUBAG: "Menunggu Kepala Bagian Umum",
  DITOLAK_KASUBAG: "Ditolak Kasubag Keuangan",
  DISETUJUI_KABAG: "Menunggu Bendahara Pengeluaran",
  DITOLAK_KABAG: "Ditolak Kabag",
  DIBAYAR: "Dibayar Bendahara Pengeluaran",
  DIBATALKAN: "Dibatalkan",
};
const pbjStatusLabels: Record<string, string> = {
  TERCATAT: "Kebutuhan tercatat",
  PROSES_PENGADAAN: "Proses pengadaan",
  SPK_TERSEDIA: "SPK tersedia",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};
const excludedPbjPayoutStatuses = new Set(["DITOLAK_KARWAS", "DITOLAK_KEUANGAN", "DITOLAK_KASUBAG", "DITOLAK_KABAG", "DIBATALKAN"]);
function pbjRemainingAmount(pbj: Row): bigint {
  const referenceValue = BigInt(String(pbj.nilai_spk ?? pbj.nilai_estimasi ?? 0));
  const alreadyRequested = (Array.isArray(pbj.pencairan_list) ? pbj.pencairan_list : [])
    .filter((item: Row) => !excludedPbjPayoutStatuses.has(String(item.status)))
    .reduce((total: bigint, item: Row) => total + BigInt(String(item.jumlah ?? 0)), BigInt(0));
  return referenceValue > alreadyRequested ? referenceValue - alreadyRequested : BigInt(0);
}
const statusTone = (status?: string): "ok" | "warn" | "danger" | "neutral" => {
  if (["DIBAYAR", "DISETUJUI_KARWAS", "DISETUJUI_KEUANGAN", "DISETUJUI_KASUBAG", "DISETUJUI_KABAG"].includes(status ?? "")) return "ok";
  if (status === "DIAJUKAN") return "warn";
  if (["DITOLAK_KARWAS", "DITOLAK_KEUANGAN", "DITOLAK_KASUBAG", "DITOLAK_KABAG", "DIBATALKAN"].includes(status ?? "")) return "danger";
  return "neutral";
};

const purchaseWorkflowStages: WorkflowStage[] = [
  {
    title: "Catat kebutuhan PBJ",
    owner: "KOORDINATOR / SUBKOOR",
    icon: ClipboardList,
    color: "sky",
    summary: "Catat rincian barang/jasa dan tautkan ke RO/MAK yang menanggungnya.",
    result: "Kebutuhan PBJ tercatat",
    next: "Saat pembayaran perlu diajukan, buka detail PBJ dan buat SLIP dari sana.",
  },
  {
    title: "Ajukan SLIP",
    owner: "PEMOHON",
    icon: CircleDollarSign,
    color: "sky",
    summary: "Dari detail PBJ, buat permintaan pencairan dengan RO dan nilai acuan terisi otomatis.",
    result: "SLIP diajukan",
    next: "SLIP masuk ke pemeriksaan dan reservasi Keuangan.",
  },
  {
    title: "Review & reservasi",
    owner: "KEU_PENGUJI",
    icon: ShieldCheck,
    color: "violet",
    summary: "Periksa kebutuhan, dokumen, dan kecukupan pagu atau saldo.",
    result: "Disetujui atau ditolak",
    next: "Jika disetujui, komitmen anggaran dan kas yang relevan direservasi sebelum diteruskan ke tahap berikutnya.",
  },
  {
    title: "Validasi Keuangan",
    owner: "KEU_SUBKOOR",
    icon: WalletCards,
    color: "emerald",
    summary: "Periksa kelengkapan administrasi dan kesesuaian pembiayaan.",
    result: "Disetujui atau ditolak",
    next: "Pengajuan yang disetujui diteruskan ke Kasubag Keuangan.",
  },
  {
    title: "Validasi Kasubag Keuangan",
    owner: "KEU_KASUBAG",
    icon: ShieldCheck,
    color: "amber",
    summary: "Lakukan pemeriksaan lanjutan sebelum persetujuan Kepala Bagian Umum.",
    result: "Disetujui atau ditolak",
    next: "Pengajuan yang disetujui diteruskan ke Kepala Bagian Umum.",
  },
  {
    title: "Persetujuan Kepala Bagian Umum",
    owner: "KEPALA_BAGIAN_UMUM",
    icon: ShieldCheck,
    color: "amber",
    summary: "Kabag memberi persetujuan akhir sebelum pembayaran.",
    result: "Siap dibayar",
    next: "Setelah disetujui Kabag, pengajuan diteruskan ke Bendahara Pengeluaran.",
  },
  {
    title: "Pembayaran",
    owner: "BENDAHARA PENGELUARAN",
    icon: CircleDollarSign,
    color: "sky",
    summary: "Catat nomor, tanggal, nominal, dan bukti pembayaran.",
    result: "Pembayaran tercatat",
    next: "Belanja dibukukan ke ledger sumber dana terkait.",
  },
];

export default function PengajuanBelanjaPageClient() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [panjarOnly, setPanjarOnly] = useState(false);
  const [lockedPbjContext, setLockedPbjContext] = useState(false);
  const [noPbjExceptionRequested, setNoPbjExceptionRequested] = useState(false);
  const [detailRequest, setDetailRequest] = useState<Row | null>(null);
  const [retailDetailRequest, setRetailDetailRequest] = useState<Row | null>(null);
  const [retailPaying, setRetailPaying] = useState<Row | null>(null);
  const [reviewing, setReviewing] = useState<Row | null>(null);
  const [paying, setPaying] = useState<Row | null>(null);
  const [form, setForm] = useState<Form>(blankForm);
  const pbjPrefillRef = useRef("");
  const [pbjOptions, setPbjOptions] = useState<Row[]>([]);
  const [pbjOptionsLoading, setPbjOptionsLoading] = useState(false);
  const [payment, setPayment] = useState<PaymentForm>(blankPayment);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentWallets, setPaymentWallets] = useState<Row[]>([]);
  const [paymentWalletsLoading, setPaymentWalletsLoading] = useState(false);
  const [panjarAction, setPanjarAction] = useState<Row | null>(null);
  const [panjarFile, setPanjarFile] = useState<File | null>(null);
  const [panjarForm, setPanjarForm] = useState({ jumlah_realisasi: "", jumlah_pengembalian: "", nomor_penerimaan: "", tanggal_diterima: today(), dana_tujuan_id: "", catatan: "" });
  const [panjarFunding, setPanjarFunding] = useState({ nomor_pembayaran: "", tanggal_bayar: today(), dana_sumber_id: "", catatan: "" });
  const [refundWallets, setRefundWallets] = useState<Row[]>([]);
  const [panjarError, setPanjarError] = useState("");
  const [note, setNote] = useState("");
  const [retailReviewNote, setRetailReviewNote] = useState("");
  const [retailReviewError, setRetailReviewError] = useState("");
  const [retailPayment, setRetailPayment] = useState<PaymentForm>(blankPayment);
  const [retailPaymentFile, setRetailPaymentFile] = useState<File | null>(null);
  const [retailPaymentError, setRetailPaymentError] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("__all");
  const [projectFilter, setProjectFilter] = useState("__all");
  const [coordinatorFilter, setCoordinatorFilter] = useState("__all");
  const [roFilter, setRoFilter] = useState("__all");
  const [fiscalYearFilter, setFiscalYearFilter] = useState("__all");
  const [sourceFilter, setSourceFilter] = useState("__all");
  const [unitPelaksanaFilter, setUnitPelaksanaFilter] = useState("__all");
  const user = useCurrentUser();
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open || form.jenis !== "BELANJA_LANGSUNG" || !form.ro_id || noPbjExceptionRequested) {
      setPbjOptions([]);
      setPbjOptionsLoading(false);
      return;
    }
    let active = true;
    setPbjOptionsLoading(true);
    const params = new URLSearchParams({ ro_id: form.ro_id, limit: "100", page: "1" });
    requestHrisApi(`/api/pbj?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        const options = listRows(response).filter((item) => item.status !== "DIBATALKAN");
        setPbjOptions(options);
        const requestedPbjId = pbjPrefillRef.current;
        if (requestedPbjId) {
          const requestedPbj = options.find((item) => String(item.id) === requestedPbjId);
          if (requestedPbj) {
            setForm((current) => ({ ...current, permintaan_pbj_id: requestedPbjId, nama_kegiatan: requestedPbj.nama_kebutuhan ?? current.nama_kegiatan, jumlah: pbjRemainingAmount(requestedPbj).toString() }));
          } else {
            setError("PBJ dari halaman sebelumnya tidak ditemukan pada RO ini. Pilih PBJ yang benar atau kembali ke detail PBJ.");
          }
          pbjPrefillRef.current = "";
        }
      })
      .catch((cause) => {
        if (active) setError(apiErrorMessage(cause, "Daftar PBJ pada RO belum dapat dimuat."));
      })
      .finally(() => { if (active) setPbjOptionsLoading(false); });
    return () => { active = false; };
  }, [form.jenis, form.ro_id, noPbjExceptionRequested, open]);
  useEffect(() => {
    const requestId = new URLSearchParams(window.location.search).get("pengajuan_id");
    if (!requestId) return;

    let active = true;
    requestHrisApi(`/api/pengajuan-belanja/${encodeURIComponent(requestId)}`)
      .then((response) => {
        const request = objectData(response);
        if (active && request.id) setDetailRequest(request);
      })
      .catch((cause) => {
        if (active) {
          window.dispatchEvent(new CustomEvent("api:error", { detail: { error: cause } }));
        }
      });

    return () => {
      active = false;
    };
  }, []);
  const role = user.data?.role?.toLowerCase() ?? "";
  const canViewRetail = user.data?.canViewRetail === true;
  const canCreate = mounted && ["superadmin", "koordinator", "subkoor"].includes(role);
  const isSuperadmin = role === "superadmin";
  const unitCode = user.data?.unitKerjaKode?.trim().toLocaleUpperCase("id-ID") ?? "";
  const canReviewKarwas = isSuperadmin || role === "keu_penguji";
  const canReviewKeuangan = isSuperadmin || role === "keu_subkoor";
  const canReviewKasubag = isSuperadmin || role === "keu_kasubag";
  const canReviewKabag = isSuperadmin || role === "kepala_bagian_umum";
  const canReview = canReviewKarwas || canReviewKeuangan || canReviewKasubag || canReviewKabag;
  const canPay = isSuperadmin || role === "keu_bendahara_pengeluaran";
  const payingPanjar = paying?.jenis === "PANJAR_PERJALANAN";
  const payingRetail = paying?.ro?.tipe_ro === "RETAIL" || paying?.jenis_sumber === "LAYANAN_RETAIL";
  // Pratinjau nomor pembayaran otomatis untuk setiap modal pembayaran.
  const paymentNomor = useNomorPembayaranPreview({ enabled: canPay && Boolean(paying) && !(payment.nomor_pembayaran ?? "").trim(), tanggal: payment.tanggal_bayar });
  const retailPaymentNomor = useNomorPembayaranPreview({ enabled: canPay && Boolean(retailPaying) && !(retailPayment.nomor_pembayaran ?? "").trim(), tanggal: retailPayment.tanggal_bayar });
  // Pertanggungjawaban panjar hanya boleh dilaporkan oleh pemohon pengajuan.
  const canSubmitPanjar = (request: Row | null) => canCreate && Boolean(request) && String(request?.pembuat?.id ?? request?.dibuat_oleh_id ?? "") === String(user.data?.id ?? "");

  useEffect(() => {
    if (!paying?.id) {
      setPaymentWallets([]);
      return;
    }
    let active = true;
    setPaymentWalletsLoading(true);
    requestHrisApi(`/api/pengajuan-belanja/${encodeURIComponent(String(paying.id))}/sumber-dana`)
      .then((response) => {
        if (!active) return;
        const wallets = listRows(response);
        const usableWallets = payingRetail
          ? wallets.filter((wallet) => wallet.kategori_kamar === "OPS_KANTOR")
          : wallets;
        setPaymentWallets(usableWallets);
        if (payingRetail) {
          if (usableWallets[0]?.id) {
            setPayment((current) => ({ ...current, dana_sumber_id: String(usableWallets[0].id) }));
          } else {
            setError(`Wallet OPS_KANTOR TA ${String(paying.ro?.tahun_fiscal ?? "") } belum tersedia.`);
          }
        }
      })
      .catch((cause) => {
        if (active) {
          setPaymentWallets([]);
          setError(apiErrorMessage(cause, "Daftar kamar dana belum dapat dimuat."));
        }
      })
      .finally(() => {
        if (active) setPaymentWalletsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [paying?.id, payingRetail, paying?.ro?.tahun_fiscal]);

  const panjarMode =
    panjarAction?.panjar?.status === "DIAJUKAN_PERTANGGUNGJAWABAN" ? "review" : panjarAction?.panjar?.status === "MENUNGGU_DANA_TAMBAHAN" ? "topup" : panjarAction?.panjar?.status === "MENUNGGU_PENGEMBALIAN" ? "refund" : "accountability";
  const panjarFundingNomor = useNomorPembayaranPreview({ enabled: canPay && panjarMode === "topup" && !panjarFunding.nomor_pembayaran.trim(), tanggal: panjarFunding.tanggal_bayar });
  // Kamar dana dipakai untuk pencairan dana tambahan (topup) dan penerimaan pengembalian (refund).
  const needsPanjarWallet = panjarMode === "refund" || panjarMode === "topup";
  useEffect(() => {
    if (!needsPanjarWallet || !panjarAction?.id) {
      setRefundWallets([]);
      return;
    }
    let active = true;
    requestHrisApi(`/api/pengajuan-belanja/${encodeURIComponent(String(panjarAction.id))}/sumber-dana`)
      .then((response) => {
        if (active) setRefundWallets(listRows(response));
      })
      .catch((cause) => {
        if (active) setPanjarError(apiErrorMessage(cause, "Daftar kamar tujuan belum dapat dimuat."));
      });
    return () => {
      active = false;
    };
  }, [needsPanjarWallet, panjarAction?.id]);
  const detailStatus = String(detailRequest?.status ?? "");
  const detailRejected = detailStatus.startsWith("DITOLAK_");
  const detailCanceled = detailStatus === "DIBATALKAN";
  const detailPaid = detailStatus === "DIBAYAR";
  const detailApproved = ["DISETUJUI_KARWAS", "DISETUJUI_KEUANGAN", "DISETUJUI_KASUBAG", "DISETUJUI_KABAG", "DIBAYAR"].includes(detailStatus);
  const detailReviewed = Boolean(detailRequest?.diperiksa_pada) || detailApproved || detailRejected;
  const detailSubmitted = detailStatus !== "DRAFT" && Boolean(detailStatus);
  const detailSteps = detailRequest
    ? [
        {
          title: "Pengajuan dikirim",
          state: detailSubmitted ? "done" : "waiting",
          description: detailSubmitted ? `${detailRequest.pembuat?.nama ?? "Pemohon"} · ${formatDateTime(detailRequest.diajukan_pada ?? detailRequest.created_at)}` : "Pengajuan belum dikirim.",
        },
        {
          title: "Pemeriksaan Keuangan - Penguji",
          state: detailStatus === "DITOLAK_KARWAS" ? "rejected" : detailReviewed ? "done" : detailCanceled ? "skipped" : detailSubmitted ? "active" : "waiting",
          description: detailStatus === "DITOLAK_KARWAS"
            ? `Ditolak ${detailRequest.pemeriksa?.nama ? `oleh ${detailRequest.pemeriksa.nama} ` : ""}· ${formatDateTime(detailRequest.diperiksa_pada)}${detailRequest.catatan_pemeriksa ? ` · ${detailRequest.catatan_pemeriksa}` : ""}`
            : detailReviewed
              ? `Disetujui ${detailRequest.pemeriksa?.nama ? `oleh ${detailRequest.pemeriksa.nama} ` : ""}· reservasi pagu ${formatRupiah(detailRequest.reservasi?.nominal ?? detailRequest.jumlah)} · ${formatDateTime(detailRequest.diperiksa_pada)}`
              : detailCanceled
                ? "Proses dihentikan karena pengajuan dibatalkan."
                : detailSubmitted
                  ? "Menunggu pemeriksaan dan reservasi pagu oleh Keuangan - Penguji."
                  : "Menunggu pengajuan dikirim.",
        },
        {
          title: "Validasi Subkoor Keuangan",
          state:
            detailStatus === "DITOLAK_KEUANGAN"
              ? "rejected"
              : Boolean(detailRequest.divalidasi_keuangan_pada) || ["DISETUJUI_KEUANGAN", "DISETUJUI_KASUBAG", "DISETUJUI_KABAG", "DIBAYAR", "DITOLAK_KASUBAG", "DITOLAK_KABAG"].includes(detailStatus)
                ? "done"
                : detailRejected || detailCanceled
                  ? "skipped"
                  : detailStatus === "DISETUJUI_KARWAS"
                    ? "active"
                    : "waiting",
          description: detailRequest.validator_keuangan?.nama
            ? `Diproses oleh ${detailRequest.validator_keuangan.nama} · ${formatDateTime(detailRequest.divalidasi_keuangan_pada)}${detailRequest.catatan_keuangan ? ` · ${detailRequest.catatan_keuangan}` : ""}`
            : "Menunggu validasi Subkoor Keuangan.",
        },
        {
          title: "Validasi Kasubag Keuangan",
          state: detailStatus === "DITOLAK_KASUBAG" ? "rejected" : Boolean(detailRequest.divalidasi_kasubag_pada) || ["DISETUJUI_KASUBAG", "DISETUJUI_KABAG", "DIBAYAR", "DITOLAK_KABAG"].includes(detailStatus) ? "done" : detailRejected || detailCanceled ? "skipped" : detailStatus === "DISETUJUI_KEUANGAN" ? "active" : "waiting",
          description: detailRequest.validator_kasubag?.nama
            ? `Diproses oleh ${detailRequest.validator_kasubag.nama} · ${formatDateTime(detailRequest.divalidasi_kasubag_pada)}${detailRequest.catatan_kasubag ? ` · ${detailRequest.catatan_kasubag}` : ""}`
            : "Menunggu validasi Kasubag Keuangan.",
        },
        {
          title: "Persetujuan Kepala Bagian Umum",
          state: detailStatus === "DITOLAK_KABAG" ? "rejected" : Boolean(detailRequest.divalidasi_kabag_pada) || ["DISETUJUI_KABAG", "DIBAYAR"].includes(detailStatus) ? "done" : detailRejected || detailCanceled ? "skipped" : detailStatus === "DISETUJUI_KASUBAG" ? "active" : "waiting",
          description: detailRequest.validator_kabag?.nama
            ? `Diproses oleh ${detailRequest.validator_kabag.nama} · ${formatDateTime(detailRequest.divalidasi_kabag_pada)}${detailRequest.catatan_kabag ? ` · ${detailRequest.catatan_kabag}` : ""}`
            : "Menunggu persetujuan Kepala Bagian Umum.",
        },
        {
          title: "Pembayaran Bendahara Pengeluaran",
          state: detailPaid ? "done" : detailRejected || detailCanceled ? "skipped" : detailStatus === "DISETUJUI_KABAG" ? "active" : "waiting",
          description: detailPaid
            ? `${detailRequest.pembayaran?.nomor_pembayaran ?? "Pembayaran tercatat"} · ${formatRupiah(detailRequest.pembayaran?.nominal ?? detailRequest.jumlah)} · ${formatDateTime(detailRequest.pembayaran?.tanggal_bayar)}${detailRequest.pembayaran?.pembayar?.nama ? ` · ${detailRequest.pembayaran.pembayar.nama}` : ""}`
            : detailRejected
              ? "Tidak dilanjutkan karena pengajuan ditolak."
              : detailCanceled
                ? "Tidak dilanjutkan karena pengajuan dibatalkan."
                : detailStatus === "DISETUJUI_KABAG"
                  ? "Disetujui Kepala Bagian Umum dan menunggu pembayaran Bendahara Pengeluaran."
                  : "Menunggu persetujuan berjenjang.",
        },
      ]
    : [];
  const retailDetailStatus = String(retailDetailRequest?.status ?? "");
  const retailDetailRejected = retailDetailStatus.startsWith("DITOLAK_");
  const retailDetailCanceled = retailDetailStatus === "DIBATALKAN";
  const retailDetailPaid = retailDetailStatus === "DIBAYAR";
  const retailDetailApproved = ["DISETUJUI_KARWAS", "DISETUJUI_KEUANGAN", "DISETUJUI_KABAG", "DIBAYAR"].includes(retailDetailStatus);
  const retailDetailSteps = retailDetailRequest
    ? [
        {
          title: "Pengajuan dikirim",
          state: retailDetailStatus ? "done" : "waiting",
          description: retailDetailStatus ? `${retailDetailRequest.pembuat?.nama ?? "Pemohon"} · ${formatDateTime(retailDetailRequest.diajukan_pada ?? retailDetailRequest.created_at)}` : "Pengajuan belum dikirim.",
        },
        {
          title: "Pemeriksaan Keuangan - Penguji",
          state: retailDetailRejected ? "rejected" : retailDetailApproved ? "done" : retailDetailCanceled ? "skipped" : "active",
          description: retailDetailRejected
            ? `Ditolak${retailDetailRequest.pemeriksa?.nama ? ` oleh ${retailDetailRequest.pemeriksa.nama}` : ""} · ${formatDateTime(retailDetailRequest.diperiksa_pada)}`
            : retailDetailApproved
              ? `Disetujui${retailDetailRequest.pemeriksa?.nama ? ` oleh ${retailDetailRequest.pemeriksa.nama}` : ""} · ${formatDateTime(retailDetailRequest.diperiksa_pada)}`
              : retailDetailCanceled
                ? "Tidak dilanjutkan karena pengajuan dibatalkan."
                : "Menunggu pemeriksaan Keuangan - Penguji dan reservasi saldo OPS_KANTOR.",
        },
        {
          title: "Validasi Keuangan",
          state:
            retailDetailStatus === "DITOLAK_KEUANGAN"
              ? "rejected"
              : ["DISETUJUI_KEUANGAN", "DISETUJUI_KABAG", "DIBAYAR"].includes(retailDetailStatus)
                ? "done"
                : retailDetailRejected || retailDetailCanceled
                  ? "skipped"
                  : retailDetailStatus === "DISETUJUI_KARWAS"
                    ? "active"
                    : "waiting",
          description: retailDetailRequest.validator_keuangan?.nama
            ? `Diproses oleh ${retailDetailRequest.validator_keuangan.nama} · ${formatDateTime(retailDetailRequest.divalidasi_keuangan_pada)}${retailDetailRequest.catatan_keuangan ? ` · ${retailDetailRequest.catatan_keuangan}` : ""}`
            : "Menunggu validasi Keuangan.",
        },
        {
          title: "Persetujuan Kabag",
          state:
            retailDetailStatus === "DITOLAK_KABAG"
              ? "rejected"
              : ["DISETUJUI_KABAG", "DIBAYAR"].includes(retailDetailStatus)
                ? "done"
                : retailDetailRejected || retailDetailCanceled
                  ? "skipped"
                  : retailDetailStatus === "DISETUJUI_KEUANGAN"
                    ? "active"
                    : "waiting",
          description: retailDetailRequest.validator_kabag?.nama
            ? `Diproses oleh ${retailDetailRequest.validator_kabag.nama} · ${formatDateTime(retailDetailRequest.divalidasi_kabag_pada)}${retailDetailRequest.catatan_kabag ? ` · ${retailDetailRequest.catatan_kabag}` : ""}`
            : "Menunggu persetujuan Kabag.",
        },
        {
          title: "Pembayaran Bendahara Pengeluaran",
          state: retailDetailPaid ? "done" : retailDetailRejected || retailDetailCanceled ? "skipped" : retailDetailStatus === "DISETUJUI_KABAG" ? "active" : "waiting",
          description: retailDetailPaid
            ? `${retailDetailRequest.nomor_pembayaran ?? "Pembayaran tercatat"} · ${formatRupiah(retailDetailRequest.jumlah)} · ${formatDateTime(retailDetailRequest.tanggal_bayar)}${retailDetailRequest.pembayar?.nama ? ` · ${retailDetailRequest.pembayar.nama}` : ""}`
            : retailDetailRejected
              ? "Tidak dilanjutkan karena pengajuan ditolak."
              : retailDetailCanceled
                ? "Tidak dilanjutkan karena pengajuan dibatalkan."
                : retailDetailStatus === "DISETUJUI_KABAG"
                  ? "Disetujui Kabag dan menunggu pembayaran Bendahara Pengeluaran."
                  : "Menunggu persetujuan berjenjang.",
        },
      ]
    : [];
  const listQuery = use_query({
    tag: "keuanganPengajuanBelanja",
    method: "pengajuanBelanjaListControllerList",
    params: {
      query: search || undefined,
      status: status === "__all" ? undefined : status,
      id_proyek: projectFilter === "__all" ? undefined : projectFilter,
      id_unit_koordinator: coordinatorFilter === "__all" ? undefined : coordinatorFilter,
      ro_id: roFilter === "__all" ? undefined : roFilter,
      tahun_fiscal: fiscalYearFilter === "__all" ? undefined : Number(fiscalYearFilter),
      jenis_sumber: sourceFilter === "__all" ? undefined : sourceFilter,
      unit_pelaksana_id: unitPelaksanaFilter === "__all" ? undefined : unitPelaksanaFilter,
      limit: 100,
      page: 1,
    },
    queryFn: async (params) => {
      setBrowserToken();
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") searchParams.set(key, String(value));
      });
      return requestHrisApi(`/api/pengajuan-belanja?${searchParams.toString()}`);
    },
  });
  // Panjar perjalanan punya menu tersendiri (/dashboard/panjar) agar daftarnya tidak tercampur.
  const rows = useMemo(() => listRows(listQuery.data).filter((row) => row.jenis !== "PANJAR_PERJALANAN"), [listQuery.data]);
  const filterOptionsQuery = use_query({
    tag: "keuanganPengajuanBelanja",
    method: "pengajuanBelanjaFilterOptionsControllerFilterOptions",
    params: {},
    queryFn: async () => {
      setBrowserToken();
      return apiData(browserApi.keuanganPengajuanBelanja.pengajuanBelanjaFilterOptionsControllerFilterOptions({ format: "json" }));
    },
  });
  const filterOptionData = objectData(filterOptionsQuery.data);
  const filterRos = Array.isArray(filterOptionData.ro_list) ? (filterOptionData.ro_list as Row[]) : [];
  const filterUnits = Array.isArray(filterOptionData.unit_koordinator_list) ? (filterOptionData.unit_koordinator_list as Row[]) : [];
  const filterProjects = Array.isArray(filterOptionData.proyek_list) ? (filterOptionData.proyek_list as Row[]) : [];
  const filterRetailUnits = Array.isArray(filterOptionData.unit_pelaksana_list) ? (filterOptionData.unit_pelaksana_list as Row[]) : [];
  const coordinatorOptions = useMemo(() => filterUnits.map((unit) => ({ value: String(unit.id), label: [displaySafe(unit.kode_unit, ""), displaySafe(unit.nama_unit, "Koordinator")].filter(Boolean).join(" · ") })), [filterUnits]);
  const retailUnitOptions = useMemo(() => filterRetailUnits.map((unit) => ({ value: String(unit.id), label: [displaySafe(unit.kode_unit, ""), displaySafe(unit.nama_unit, "Unit pelaksana")].filter(Boolean).join(" · ") })), [filterRetailUnits]);
  const filterProjectOptions = useMemo(() => {
    const coordinatorsByProject = new Map<string, Set<string>>();
    for (const ro of filterRos) {
      const projectId = ro.proyek?.id ? String(ro.proyek.id) : "";
      const unitName = ro.unit_koordinator?.nama_unit ? String(ro.unit_koordinator.nama_unit) : "";
      const safeUnitName = displaySafe(unitName, "");
      if (!projectId || !safeUnitName) continue;
      const coordinators = coordinatorsByProject.get(projectId) ?? new Set<string>();
      coordinators.add(`Koor · ${safeUnitName}`);
      coordinatorsByProject.set(projectId, coordinators);
    }
    return filterProjects.map((project) => {
      const badges = [...(coordinatorsByProject.get(String(project.id)) ?? [])];
      return {
        value: String(project.id),
        label: [displaySafe(project.no_kontrak, ""), displaySafe(project.nama_proyek, "Proyek")].filter(Boolean).join(" · "),
        badges: badges.length ? badges : ["Belum ada RO"],
      };
    });
  }, [filterProjects, filterRos]);
  const roFilterOptions = useMemo(
    () =>
      filterRos
        .filter(
          (ro) =>
            (projectFilter === "__all" || String(ro.proyek?.id) === projectFilter) &&
            (coordinatorFilter === "__all" || String(ro.unit_koordinator?.id) === coordinatorFilter) &&
            (fiscalYearFilter === "__all" || String(ro.tahun_fiscal) === fiscalYearFilter),
        )
        .map((ro) => ({ value: String(ro.id), label: roDisplayName(ro) })),
    [filterRos, projectFilter, coordinatorFilter, fiscalYearFilter],
  );
  const fiscalYearOptions = useMemo(() => {
    const years = Array.isArray(filterOptionData.tahun_fiscal_list) ? filterOptionData.tahun_fiscal_list.map(Number) : filterRos.map((ro) => Number(ro.tahun_fiscal));
    return Array.from(new Set(years.filter((year) => year > 0)))
      .sort((a, b) => b - a)
      .map((year) => ({ value: String(year), label: `TA ${year}` }));
  }, [filterOptionData.tahun_fiscal_list, filterRos]);
  const reviewContextQuery = use_query({
    tag: "keuanganPengajuanBelanjaReviewContext",
    method: "pengajuanBelanjaReviewContextControllerReviewContext",
    params: { id: String(reviewing?.id ?? "") },
    enabled: Boolean(reviewing && canReview && ["DIAJUKAN", "DISETUJUI_KARWAS", "DISETUJUI_KEUANGAN", "DISETUJUI_KASUBAG"].includes(String(reviewing.status))),
    queryFn: async ({ id }) => {
      setBrowserToken();
      return apiData(browserApi.keuanganPengajuanBelanja.pengajuanBelanjaReviewContextControllerReviewContext(id, { format: "json" }));
    },
  });
  const reviewContext = objectData(reviewContextQuery.data);
  const reviewRequest = (reviewContext.pengajuan ?? reviewing ?? {}) as Row;
  const reviewProject = (reviewContext.proyek ?? {}) as Row;
  const reviewRoBalance = (reviewContext.ro_balance ?? {}) as Row;
  const reviewOpsBalance = (reviewContext.ops_balance ?? {}) as Row;
  const reviewCashFlow = (reviewContext.arus_kas ?? {}) as Row;
  const reviewChecks = (reviewContext.pemeriksaan ?? {}) as Row;
  const reviewProjectRos = Array.isArray(reviewProject.ro_list) ? (reviewProject.ro_list as Row[]) : [];
  const reviewTerms = Array.isArray(reviewProject.termin_list) ? (reviewProject.termin_list as Row[]) : [];
  const reviewLedger = Array.isArray(reviewContext.ro_ledger?.list) ? (reviewContext.ro_ledger.list as Row[]) : [];
  const projectsQuery = use_query({
    tag: "masterProyek",
    method: "proyekGetDataControllerGetData",
    params: { limit: 200, page: 1 },
    enabled: open && canCreate,
    queryFn: async (params) => {
      setBrowserToken();
      return apiData(browserApi.masterProyek.proyekGetDataControllerGetData(params, { format: "json" }));
    },
  });
  const projects = listRows(projectsQuery.data) as ProjectRow[];
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const rosQuery = use_query({
    tag: "masterRo",
    method: "roGetDataControllerGetData",
    params: { limit: 200, page: 1, id_proyek: selectedProjectId || undefined },
    enabled: open && canCreate && Boolean(selectedProjectId),
    queryFn: async (params) => {
      setBrowserToken();
      return apiData(browserApi.masterRo.roGetDataControllerGetData(params, { format: "json" }));
    },
  });
  const ros = listRows(rosQuery.data);
  useEffect(() => {
    if (!mounted || !canCreate) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("buat") !== "1") return;

    const requestedRoId = params.get("ro_id") ?? "";
    if (!requestedRoId) return;
    const requestedPbjId = params.get("pbj_id") ?? "";
    if (!requestedPbjId) {
      const query = new URLSearchParams({ buat: "1", ro_id: requestedRoId });
      const projectId = params.get("proyek_id");
      if (projectId) query.set("proyek_id", projectId);
      window.history.replaceState(window.history.state, "", window.location.pathname);
      window.location.assign(`/dashboard/pbj?${query.toString()}`);
      return;
    }
    const mappedRo = filterRos.find((row) => String(row.id) === requestedRoId);
    if (!mappedRo) {
      if (filterOptionsQuery.isLoading) return;
      setError("RO yang dipilih tidak ditemukan atau belum dapat diakses. Buka kembali dari detail Job/RO yang sudah disetujui.");
      return;
    }
    const requestedProjectId = params.get("proyek_id") ?? "";
    const projectId = requestedProjectId || String(mappedRo?.proyek?.id ?? "");
    const isRetailRo = mappedRo?.tipe_ro === "RETAIL" || Boolean(mappedRo?.retail_job_alokasi);
    if ((!projectId && !isRetailRo) || (mappedRo?.proyek?.id && String(mappedRo.proyek.id) !== projectId)) {
      setError("Sumber anggaran untuk RO yang dipilih tidak cocok atau tidak tersedia. Buka kembali dari detail Job/RO.");
      return;
    }

    pbjPrefillRef.current = requestedPbjId;
    setLockedPbjContext(true);
    setForm({ ...blankForm(), ro_id: requestedRoId, permintaan_pbj_id: requestedPbjId, ...(isRetailRo ? { nama_kegiatan: String(mappedRo.retail_job_alokasi?.retail_job?.nama_pekerjaan ?? ""), jenis: "BELANJA_LANGSUNG" as const } : {}) });
    setSelectedProjectId(projectId);
    setProjectFilter(projectId);
    setRoFilter(requestedRoId);
    setError("");
    setOpen(true);

    params.delete("buat");
    params.delete("ro_id");
    params.delete("proyek_id");
    params.delete("pbj_id");
    const query = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [mounted, canCreate, filterOptionsQuery.isLoading, filterRos]);
  const projectOptions = projects.map((project) => ({ value: String(project.id), label: [displaySafe(project.no_kontrak, ""), displaySafe(project.nama_proyek, "Proyek"), `TA ${project.tahun_fiscal ?? "—"}`].filter(Boolean).join(" · ") }));
  const retailRoRows = filterRos.filter((ro) => ro.tipe_ro === "RETAIL" || Boolean(ro.retail_job_alokasi));
  const roOptions = (selectedProjectId ? ros : retailRoRows).map((ro) => ({
    value: String(ro.id),
    label: ro.tipe_ro === "RETAIL" || ro.retail_job_alokasi
      ? ["RO Retail", displaySafe(ro.retail_job_alokasi?.retail_job?.nomor_job, ""), displaySafe(ro.retail_job_alokasi?.retail_job?.nama_pekerjaan, ""), displaySafe(ro.unit_koordinator?.nama_unit, ""), `pagu ${formatRupiah(ro.nilai_rencana ?? 0)}`].filter(Boolean).join(" · ")
      : [roDisplayName(ro), roAccountingReference(ro), `sisa ${formatRupiah(ro.sisa_saldo ?? ro.total_plafon)}`].filter(Boolean).join(" · "),
  }));
  const selectedProject = projects.find((project) => String(project.id) === selectedProjectId);
  const selectedRo = ros.find((ro) => String(ro.id) === form.ro_id) ?? filterRos.find((ro) => String(ro.id) === form.ro_id);
  const selectedRetailRo = selectedRo?.tipe_ro === "RETAIL" || Boolean(selectedRo?.retail_job_alokasi);
  const selectedPbj = pbjOptions.find((item) => String(item.id) === form.permintaan_pbj_id);
  const selectedPbjRemaining = selectedPbj ? pbjRemainingAmount(selectedPbj) : null;
  const selectedPbjAmountExceeded = selectedPbjRemaining !== null && BigInt(form.jumlah || "0") > selectedPbjRemaining;
  const pbjComboboxOptions = useMemo(() => [
    ...(form.permintaan_pbj_id === NO_PBJ_REFERENCE ? [{ value: NO_PBJ_REFERENCE, label: "Tanpa referensi PBJ", badges: ["Pengecualian untuk belanja berjalan"] }] : []),
    ...pbjOptions.map((item) => ({
      value: String(item.id),
      label: `${displaySafe(item.nomor_internal, "PBJ")} · ${displaySafe(item.nama_kebutuhan, "Kebutuhan tanpa nama")}`,
      badges: [
        pbjStatusLabels[String(item.status)] ?? String(item.status ?? "Status belum dicatat"),
        item.nomor_spk ? `SPK ${item.nomor_spk}` : `Estimasi ${formatRupiah(item.nilai_estimasi ?? 0)} · SPK belum dicatat`,
      ],
    })),
  ], [form.permintaan_pbj_id, pbjOptions]);
  const retailDetailJob = (retailDetailRequest?.retail_job ?? {}) as Row;
  const retailDetailDocuments = retailDetailRequest
    ? [
        { label: "Dokumen pengajuan belanja", path: retailDetailRequest.file_dokumen },
        { label: "Bukti pembayaran", path: retailDetailRequest.file_bukti_bayar },
        { label: "Surat permohonan layanan", path: retailDetailJob.file_permohonan },
        { label: "Tanda terima perconto", path: retailDetailJob.file_tanda_terima },
        { label: "Laporan hasil uji (LHU)", path: retailDetailJob.file_lhu },
        ...(Array.isArray(retailDetailJob.dokumen) ? retailDetailJob.dokumen.map((document: Row) => ({ label: document.nama_file ?? document.jenis ?? "Dokumen order retail", path: document.path_file })) : []),
      ]
    : [];
  const hasRetailDetailDocuments = retailDetailDocuments.some((document) => typeof document.path === "string" && document.path.length > 0);
  const createMutation = use_mutation<unknown, Error, CreatePengajuanBelanjaDto & { jenis?: string; permintaan_pbj_id?: string }>({
    tag: "keuanganPengajuanBelanja",
    method: "pengajuanBelanjaCreateControllerCreate",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja")],
    mutationFn: async (data) => {
      setBrowserToken();
      return apiData(browserApi.keuanganPengajuanBelanja.pengajuanBelanjaCreateControllerCreate(data, { format: "json" }));
    },
    successMessage: "Pengajuan belanja berhasil dibuat.",
    onSuccess: () => {
      setOpen(false);
      setPanjarOnly(false);
      setLockedPbjContext(false);
      setNoPbjExceptionRequested(false);
      setForm(blankForm());
      setError("");
    },
  });
  const reviewMutation = use_mutation<unknown, Error, { id: string; data: ReviewPengajuanBelanjaDto; stage: "karwas" | "keuangan" | "kasubag" | "kabag" }>({
    tag: "keuanganPengajuanBelanja",
    method: "pengajuanBelanjaReviewControllerReview",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja")],
    mutationFn: async ({ id, data, stage }) => {
      setBrowserToken();
      const path = stage === "karwas" ? "review" : stage === "keuangan" ? "validasi-keuangan" : stage === "kasubag" ? "validasi-kasubag" : "validasi-kabag";
      return requestHrisApi(`/api/pengajuan-belanja/${id}/${path}`, { method: "POST", body: JSON.stringify(data) });
    },
    successMessage: "Keputusan validasi pengajuan berhasil disimpan.",
    onSuccess: () => {
      setReviewing(null);
      setNote("");
      setError("");
    },
  });
  const payMutation = use_mutation<unknown, Error, { id: string; data: BayarPengajuanBelanjaDto; file: File }>({
    tag: "keuanganPengajuanBelanja",
    method: "pengajuanBelanjaBayarControllerBayar",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: async ({ id, data, file }) =>
      uploadHrisFile(`/api/pengajuan-belanja/${id}/bayar`, file, {
        ...(data.nomor_pembayaran ? { nomor_pembayaran: data.nomor_pembayaran } : {}),
        tanggal_bayar: data.tanggal_bayar,
        metode: data.metode ?? "BANK",
        ...(data.dana_sumber_id ? { dana_sumber_id: data.dana_sumber_id } : {}),
        ...(data.catatan ? { catatan: data.catatan } : {}),
      }),
    successMessage: "Pembayaran berhasil dicatat.",
    onSuccess: () => {
      setPaying(null);
      setPayment(blankPayment());
      setPaymentFile(null);
      setError("");
    },
  });
  const panjarSubmitMutation = use_mutation<unknown, Error, { id: string; jumlah_realisasi: number; catatan: string; file: File }>({
    tag: "keuanganPengajuanBelanja",
    method: "submitTravelAdvanceAccountability",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: ({ id, file, jumlah_realisasi, catatan }) => uploadHrisFile(`/api/pengajuan-belanja/${id}/panjar/pertanggungjawaban`, file, { jumlah_realisasi: String(jumlah_realisasi), catatan }),
    successMessage: "Pertanggungjawaban panjar berhasil diajukan ke Keuangan - Penguji.",
    onSuccess: async () => {
      await refreshPanjarDetail();
      setPanjarAction(null);
      setPanjarFile(null);
    },
    onError: (cause) => setPanjarError(apiErrorMessage(cause, "Pertanggungjawaban panjar gagal diajukan.")),
  });
  const panjarReviewMutation = use_mutation<unknown, Error, { id: string; disetujui: boolean; catatan: string }>({
    tag: "keuanganPengajuanBelanja",
    method: "reviewTravelAdvanceAccountability",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: ({ id, ...data }) => {
      setBrowserToken();
      return requestHrisApi(`/api/pengajuan-belanja/${id}/panjar/review`, { method: "POST", body: JSON.stringify(data) });
    },
    successMessage: "Keputusan Keuangan - Penguji atas panjar berhasil disimpan.",
    onSuccess: async () => {
      await refreshPanjarDetail();
      setPanjarAction(null);
    },
    onError: (cause) => setPanjarError(apiErrorMessage(cause, "Review pertanggungjawaban gagal disimpan.")),
  });
  const panjarRefundMutation = use_mutation<unknown, Error, { id: string; file: File; nomor_penerimaan: string; tanggal_diterima: string; dana_tujuan_id: string; catatan: string }>({
    tag: "keuanganPengajuanBelanja",
    method: "receiveTravelAdvanceRefund",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: ({ id, file, ...data }) => uploadHrisFile(`/api/pengajuan-belanja/${id}/panjar/pengembalian`, file, data),
    successMessage: "Penerimaan pengembalian panjar berhasil dicatat.",
    onSuccess: async () => {
      await refreshPanjarDetail();
      setPanjarAction(null);
      setPanjarFile(null);
    },
    onError: (cause) => setPanjarError(apiErrorMessage(cause, "Penerimaan pengembalian panjar gagal dicatat.")),
  });
  const panjarTopupMutation = use_mutation<unknown, Error, { id: string; file: File; nomor_pembayaran?: string; tanggal_bayar: string; dana_sumber_id: string; catatan: string }>({
    tag: "keuanganPengajuanBelanja",
    method: "payTravelAdvanceShortfall",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: ({ id, file, ...data }) =>
      uploadHrisFile(`/api/pengajuan-belanja/${id}/panjar/dana-tambahan`, file, {
        ...(data.nomor_pembayaran ? { nomor_pembayaran: data.nomor_pembayaran } : {}),
        tanggal_bayar: data.tanggal_bayar,
        dana_sumber_id: data.dana_sumber_id,
        ...(data.catatan ? { catatan: data.catatan } : {}),
      }),
    successMessage: "Pencairan dana tambahan panjar berhasil dicatat.",
    onSuccess: async () => {
      await refreshPanjarDetail();
      setPanjarAction(null);
      setPanjarFile(null);
    },
    onError: (cause) => setPanjarError(apiErrorMessage(cause, "Pencairan dana tambahan gagal dicatat.")),
  });
  const retailReviewMutation = use_mutation<unknown, Error, { id: string; disetujui: boolean; stage: "karwas" | "keuangan" | "kabag" }>({
    tag: "keuanganPengajuanBelanja",
    method: "reviewRetailExpense",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("retail"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: async ({ id, disetujui, stage }) => {
      setBrowserToken();
      const path = stage === "karwas" ? "review" : stage === "keuangan" ? "validasi-keuangan" : "validasi-kabag";
      return requestHrisApi(`/api/retail/pengajuan-belanja/${id}/${path}`, {
        method: "POST",
        body: JSON.stringify({ disetujui, catatan: retailReviewNote.trim() || undefined }),
      });
    },
    successMessage: "Review pengajuan retail berhasil disimpan.",
    onSuccess: (response, variables) => {
      const updated = objectData(response);
      const reviewerKey = variables.stage === "karwas" ? "pemeriksa" : variables.stage === "keuangan" ? "validator_keuangan" : "validator_kabag";
      setRetailDetailRequest((current) =>
        current
          ? {
              ...current,
              ...updated,
              [reviewerKey]: updated[reviewerKey] ?? { nama: user.data?.nama ?? "Pemeriksa" },
            }
          : current,
      );
      setRetailReviewNote("");
      setRetailReviewError("");
      const responseMessage = response && typeof response === "object" && "message" in response && typeof response.message === "string" ? response.message : "";
      const stageLabel = variables.stage === "karwas" ? "Keuangan - Penguji" : variables.stage === "keuangan" ? "Keuangan" : "Kabag";
      const fallbackMessage = variables.disetujui ? `Pengajuan belanja retail disetujui pada tahap ${stageLabel}.` : `Pengajuan belanja retail ditolak pada tahap ${stageLabel}.`;
      window.dispatchEvent(new CustomEvent("api:success", { detail: { message: responseMessage || fallbackMessage } }));
    },
    onError: (cause) => setRetailReviewError(apiErrorMessage(cause, "Review pengajuan retail gagal disimpan.")),
  });
  const retailPayMutation = use_mutation<unknown, Error, { id: string; form: PaymentForm; file: File }>({
    tag: "keuanganPengajuanBelanja",
    method: "payRetailExpense",
    invalidateKeys: [apiQueryKeys.resource("keuanganPengajuanBelanja"), apiQueryKeys.resource("retail"), apiQueryKeys.resource("masterDanaOperasional")],
    mutationFn: async ({ id, form, file }) =>
      uploadHrisFile(`/api/retail/pengajuan-belanja/${id}/bayar`, file, {
        ...(form.nomor_pembayaran ? { nomor_pembayaran: form.nomor_pembayaran } : {}),
        tanggal_bayar: form.tanggal_bayar,
        metode: form.metode ?? "BANK",
        ...(form.catatan ? { catatan: form.catatan } : {}),
      }),
    successMessage: "Pembayaran pengajuan retail berhasil dicatat.",
    onSuccess: (response) => {
      const updated = objectData(response);
      setRetailDetailRequest((current) => (current ? { ...current, ...updated } : current));
      setRetailPaying(null);
      setRetailPayment(blankPayment());
      setRetailPaymentFile(null);
      setRetailPaymentError("");
    },
    onError: (cause) => setRetailPaymentError(apiErrorMessage(cause, "Pembayaran pengajuan retail gagal dicatat.")),
  });
  const field = (key: keyof Form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  async function refreshPanjarDetail() {
    if (!panjarAction?.id) return;
    const response = await requestHrisApi(`/api/pengajuan-belanja/${encodeURIComponent(String(panjarAction.id))}`);
    const updated = objectData(response);
    if (updated.id) setDetailRequest(updated);
  }
  function startPanjarAction(request: Row) {
    setDetailRequest(null);
    setPanjarAction(request);
    setPanjarFile(null);
    setPanjarError("");
    setPanjarForm({
      jumlah_realisasi: String(request.panjar?.jumlah_realisasi ?? ""),
      jumlah_pengembalian: String(request.panjar?.jumlah_pengembalian ?? ""),
      nomor_penerimaan: "",
      tanggal_diterima: today(),
      dana_tujuan_id: "",
      catatan: "",
    });
    setPanjarFunding({ nomor_pembayaran: "", tanggal_bayar: today(), dana_sumber_id: "", catatan: "" });
  }
  async function submitPanjarAction(approved?: boolean) {
    if (!panjarAction) return;
    setPanjarError("");
    try {
      if (panjarMode === "accountability") {
        if (!panjarFile || panjarFile.size > 10 * 1024 * 1024 || !panjarFile.name.toLowerCase().endsWith(".pdf")) {
          setPanjarError("Dokumen pertanggungjawaban wajib berupa PDF maksimal 10 MB.");
          return;
        }
        const actual = Number(panjarForm.jumlah_realisasi);
        // Realisasi boleh lebih kecil (ada sisa) atau lebih besar (perlu dana tambahan).
        if (!panjarForm.jumlah_realisasi.trim() || actual < 0) {
          setPanjarError("Realisasi biaya wajib diisi dan tidak boleh negatif.");
          return;
        }
        await panjarSubmitMutation.mutateAsync({ id: String(panjarAction.id), jumlah_realisasi: actual, catatan: panjarForm.catatan.trim(), file: panjarFile });
      } else if (panjarMode === "review") {
        if (approved === false && !panjarForm.catatan.trim()) {
          setPanjarError("Alasan penolakan wajib diisi.");
          return;
        }
        await panjarReviewMutation.mutateAsync({ id: String(panjarAction.id), disetujui: approved === true, catatan: panjarForm.catatan.trim() });
      } else if (panjarMode === "topup") {
        if (!panjarFunding.tanggal_bayar || !panjarFunding.dana_sumber_id || !panjarFile) {
          setPanjarError("Tanggal, kamar sumber dana, dan bukti pembayaran wajib diisi.");
          return;
        }
        if (!panjarFile.name.toLowerCase().endsWith(".pdf") || panjarFile.size > 10 * 1024 * 1024) {
          setPanjarError("Bukti pembayaran wajib berupa PDF maksimal 10 MB.");
          return;
        }
        await panjarTopupMutation.mutateAsync({
          id: String(panjarAction.id),
          nomor_pembayaran: panjarFunding.nomor_pembayaran?.trim() ?? "",
          tanggal_bayar: panjarFunding.tanggal_bayar,
          dana_sumber_id: panjarFunding.dana_sumber_id,
          catatan: panjarFunding.catatan.trim(),
          file: panjarFile,
        });
      } else {
        if (!panjarForm.nomor_penerimaan.trim() || !panjarForm.tanggal_diterima || !panjarForm.dana_tujuan_id || !panjarFile) {
          setPanjarError("Nomor, tanggal, kamar tujuan, dan bukti penerimaan wajib diisi.");
          return;
        }
        if (!panjarFile.name.toLowerCase().endsWith(".pdf") || panjarFile.size > 10 * 1024 * 1024) {
          setPanjarError("Bukti penerimaan wajib berupa PDF maksimal 10 MB.");
          return;
        }
        await panjarRefundMutation.mutateAsync({
          id: String(panjarAction.id),
          nomor_penerimaan: panjarForm.nomor_penerimaan.trim(),
          tanggal_diterima: panjarForm.tanggal_diterima,
          dana_tujuan_id: panjarForm.dana_tujuan_id,
          catatan: panjarForm.catatan.trim(),
          file: panjarFile,
        });
      }
    } catch (cause) {
      setPanjarError(apiErrorMessage(cause, "Proses panjar gagal disimpan."));
    }
  }
  async function submit() {
    if (!form.ro_id || !form.nama_kegiatan.trim() || !form.tanggal || Number(form.jumlah) <= 0) {
      setError("RO, nama kegiatan, tanggal, dan jumlah lebih dari nol wajib diisi.");
      return;
    }
    if (!selectedRo || (!selectedProjectId && !selectedRetailRo)) {
      setError("Pilih RO Proyek atau RO Retail yang menanggung belanja.");
      return;
    }
    if (selectedRetailRo && form.jenis === "PANJAR_PERJALANAN") {
      setError("Panjar perjalanan belum tersedia untuk RO Retail. Gunakan belanja langsung melalui SLIP.");
      return;
    }
    if (form.jenis === "BELANJA_LANGSUNG" && !form.permintaan_pbj_id) {
      setError("Pilih PBJ yang sesuai atau pilih 'Tanpa referensi PBJ' secara eksplisit.");
      return;
    }
    if (form.jenis === "BELANJA_LANGSUNG" && form.permintaan_pbj_id === NO_PBJ_REFERENCE && !form.keterangan.trim()) {
      setError("Jelaskan alasan pengeluaran ini diajukan tanpa referensi PBJ.");
      return;
    }
    if (selectedPbj && selectedPbjRemaining !== null) {
      if (selectedPbjRemaining <= BigInt(0)) {
        setError(`Nilai PBJ ${selectedPbj.nomor_internal} sudah habis diajukan. Pilih PBJ lain atau tanpa referensi PBJ bila sesuai.`);
        return;
      }
      if (selectedPbjAmountExceeded) {
        setError(`Jumlah melebihi sisa nilai PBJ ${selectedPbj.nomor_internal}, yaitu ${formatRupiah(selectedPbjRemaining)}.`);
        return;
      }
    }
    try {
      setError("");
      await createMutation.mutateAsync({
        ro_id: form.ro_id,
        nama_kegiatan: form.nama_kegiatan.trim(),
        no_kuitansi: form.jenis === "PANJAR_PERJALANAN" ? undefined : form.no_kuitansi.trim() || undefined,
        tanggal: form.tanggal,
        jumlah: Number(form.jumlah),
        jenis: form.jenis,
        permintaan_pbj_id: form.jenis === "BELANJA_LANGSUNG" && form.permintaan_pbj_id !== NO_PBJ_REFERENCE ? form.permintaan_pbj_id || undefined : undefined,
        keterangan: form.keterangan.trim() || undefined,
      });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Pengajuan belanja gagal disimpan."));
    }
  }
  async function review(disetujui: boolean) {
    if (!reviewing) return;
    const stage = reviewing.status === "DIAJUKAN" ? "karwas" : reviewing.status === "DISETUJUI_KARWAS" ? "keuangan" : reviewing.status === "DISETUJUI_KEUANGAN" ? "kasubag" : "kabag";
    try {
      setError("");
      await reviewMutation.mutateAsync({ id: String(reviewing.id), stage, data: { disetujui, catatan: note.trim() || undefined } });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Review pengajuan gagal disimpan."));
    }
  }
  async function pay() {
    if (!paying) return;
    if (!payment.tanggal_bayar || !paymentFile) {
      setError("Tanggal dan bukti pembayaran PDF wajib diisi.");
      return;
    }
    if (!paymentFile.name.toLowerCase().endsWith(".pdf") || paymentFile.size > 10 * 1024 * 1024) {
      setError("Bukti pembayaran harus berupa PDF maksimal 10 MB.");
      return;
    }
    if (!payment.dana_sumber_id) {
      setError("Pilih kamar sumber dana yang digunakan untuk pembayaran.");
      return;
    }
    try {
      setError("");
      await payMutation.mutateAsync({
        id: String(paying.id),
        data: {
          nomor_pembayaran: payment.nomor_pembayaran?.trim() || undefined,
          tanggal_bayar: payment.tanggal_bayar,
          dana_sumber_id: payment.dana_sumber_id!,
          catatan: payment.catatan?.trim() || undefined,
        },
        file: paymentFile,
      });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Pembayaran pengajuan gagal disimpan."));
    }
  }

  async function reviewRetail(disetujui: boolean) {
    if (!retailDetailRequest) return;
    if (!disetujui && !retailReviewNote.trim()) {
      setRetailReviewError("Alasan penolakan wajib diisi.");
      return;
    }
    try {
      setRetailReviewError("");
      const stage = retailDetailStatus === "DIAJUKAN" ? "karwas" : retailDetailStatus === "DISETUJUI_KARWAS" ? "keuangan" : "kabag";
      await retailReviewMutation.mutateAsync({ id: String(retailDetailRequest.id), disetujui, stage });
    } catch (cause) {
      setRetailReviewError(apiErrorMessage(cause, "Review pengajuan retail gagal disimpan."));
    }
  }

  async function payRetail() {
    if (!retailPaying) return;
    if (!retailPayment.tanggal_bayar || !retailPaymentFile) {
      setRetailPaymentError("Tanggal bayar dan bukti pembayaran wajib diisi.");
      return;
    }
    try {
      setRetailPaymentError("");
      await retailPayMutation.mutateAsync({
        id: String(retailPaying.id),
        form: { ...retailPayment, nomor_pembayaran: retailPayment.nomor_pembayaran?.trim() || undefined, catatan: retailPayment.catatan?.trim() },
        file: retailPaymentFile,
      });
    } catch (cause) {
      setRetailPaymentError(apiErrorMessage(cause, "Pembayaran pengajuan retail gagal dicatat."));
    }
  }

  function startRetailPayment(request: Row) {
    setRetailPaying(request);
    setRetailDetailRequest(null);
    setRetailPayment(blankPayment());
    setRetailPaymentFile(null);
    setRetailPaymentError("");
  }

  function showPurchaseQueue(nextStatus = "__all") {
    setSearch("");
    setStatus(nextStatus);
    setSourceFilter("__all");
    setProjectFilter("__all");
    setCoordinatorFilter("__all");
    setRoFilter("__all");
    setFiscalYearFilter("__all");
    setUnitPelaksanaFilter("__all");
    window.requestAnimationFrame(() => document.getElementById("pengajuan-belanja-list")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const purchaseWorkflowActions: WorkflowAction[] = [
    {
      label: canCreate ? "Catat kebutuhan PBJ" : "Lihat pengajuan",
      onClick: () => {
        if (!canCreate) return showPurchaseQueue();
        window.location.assign("/dashboard/pbj?buat=1");
      },
    },
    { label: "Lihat antrean Keuangan - Penguji", onClick: () => showPurchaseQueue("DIAJUKAN") },
    { label: "Lihat siap dibayar", onClick: () => showPurchaseQueue("DISETUJUI_KARWAS") },
  ];

  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pengajuan Belanja</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pantau SLIP pencairan yang sudah diajukan. Untuk belanja baru, catat kebutuhan di PBJ terlebih dahulu lalu buat SLIP dari detail PBJ agar referensinya tersambung.</p>
        </div>
        {canCreate && <div className="flex flex-wrap gap-2"><Button render={<Link href="/dashboard/pbj?buat=1" />}><Plus size={18} /> Catat kebutuhan PBJ</Button><Button variant="outline" onClick={() => { setPanjarOnly(true); setLockedPbjContext(false); setNoPbjExceptionRequested(false); setForm({ ...blankForm(), jenis: "PANJAR_PERJALANAN" }); setSelectedProjectId(""); setError(""); setOpen(true); }}>Ajukan panjar perjalanan</Button><Button variant="ghost" size="sm" onClick={() => { setPanjarOnly(false); setLockedPbjContext(false); setNoPbjExceptionRequested(true); setForm({ ...blankForm(), permintaan_pbj_id: NO_PBJ_REFERENCE }); setSelectedProjectId(""); setError(""); setOpen(true); }}>SLIP untuk belanja yang sudah berjalan</Button></div>}
      </header>
      <WorkflowDiagram
        title="Alur Pengajuan Belanja / Pencairan"
        description="Pilih tahap untuk memahami proses dan penanggung jawab, atau gunakan tombol untuk membuka antrean terkait."
        stages={purchaseWorkflowStages}
        actions={purchaseWorkflowActions}
        footerNote="Belanja proyek mengikuti pagu RO. Belanja Retail dibayar dari kas OPS_KANTOR; RO Retail tetap dipakai untuk otorisasi dan pencatatan biaya. Persetujuan Keuangan - Penguji mereservasi anggaran dan saldo sebelum Bendahara membayar."
      />
      <Card id="pengajuan-belanja-list" className="scroll-mt-6">
        <CardContent className="pt-4">
          {listQuery.isLoading && (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">
              Memuat pengajuan belanja…
            </p>
          )}
          {listQuery.isError && (
            <EmptyData
              label="Daftar pengajuan belanja belum dapat dimuat."
              action={
                <Button type="button" variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
                  Coba lagi
                </Button>
              }
            />
          )}
          {!listQuery.isLoading && !listQuery.isError && (
            <>
              {filterOptionsQuery.isError && (
                <EmptyData
                  className="min-h-0 border-0 p-3 [&_.empty-pyramid]:hidden"
                  label="Opsi filter belum dapat dimuat."
                  action={
                    <Button type="button" variant="outline" size="sm" onClick={() => void filterOptionsQuery.refetch()}>
                      Coba lagi
                    </Button>
                  }
                />
              )}
              <DataTable
                rows={rows}
                rowKey={(row, index) => `${String(row.jenis_sumber ?? "PROYEK")}:${String(row.id ?? index)}`}
                remoteSearch
                searchValue={search}
                searchPlaceholder="Cari kegiatan / kuitansi…"
                onSearchChange={setSearch}
                filters={[
                  {
                    field: "jenis_sumber",
                    label: "Asal Pengajuan",
                    options: canViewRetail
                      ? [
                          { value: "PROYEK", label: "Proyek" },
                          { value: "LAYANAN_RETAIL", label: "Proyek Retail" },
                        ]
                      : [{ value: "PROYEK", label: "Proyek" }],
                  },
                  { field: "status", label: "Status", options: Object.entries(statusLabels).map(([value, label]) => ({ value, label })) },
                  { field: "koordinator", label: "Koordinator", options: coordinatorOptions },
                  { field: "proyek", label: "Proyek", options: filterProjectOptions },
                  { field: "ro", label: "RO", options: roFilterOptions },
                  ...(canViewRetail ? [{ field: "unit_pelaksana_id", label: "Unit Pelaksana Retail", options: retailUnitOptions }] : []),
                  { field: "tahun_fiscal", label: "Tahun Fiskal", options: fiscalYearOptions },
                ]}
                filterLayout="balanced-4-3"
                filterValues={{ jenis_sumber: sourceFilter, status, koordinator: coordinatorFilter, proyek: projectFilter, ro: roFilter, unit_pelaksana_id: unitPelaksanaFilter, tahun_fiscal: fiscalYearFilter }}
                onFilterChange={(field, value) => {
                  if (field === "jenis_sumber") setSourceFilter(value);
                  if (field === "status") setStatus(value);
                  if (field === "koordinator") {
                    setCoordinatorFilter(value);
                    setRoFilter("__all");
                  }
                  if (field === "proyek") {
                    setProjectFilter(value);
                    setRoFilter("__all");
                  }
                  if (field === "ro") setRoFilter(value);
                  if (field === "unit_pelaksana_id") setUnitPelaksanaFilter(value);
                  if (field === "tahun_fiscal") {
                    setFiscalYearFilter(value);
                    setRoFilter("__all");
                  }
                }}
                columns={[
                  {
                    key: "nomor_pengajuan",
                    header: "Nomor",
                    className: "min-w-[11rem]",
                    render: (row) => (
                      <div>
                        <p className="font-medium">{displaySafe(row.nomor_pengajuan, "Nomor belum tersedia")}</p>
                        <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.jenis_sumber === "LAYANAN_RETAIL" ? "bg-violet-50 text-violet-700" : "bg-sky-50 text-sky-700"}`}>
                          {row.jenis_sumber === "LAYANAN_RETAIL" ? "Retail · KJL" : "Proyek"}
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "nama_kegiatan",
                    header: "Kebutuhan",
                    className: "min-w-[13rem]",
                    render: (row) => (
                      <div>
                        <p className="font-medium">{displaySafe(row.nama_kegiatan)}</p>
                        {row.keterangan && <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">{displaySafe(row.keterangan)}</p>}
                      </div>
                    ),
                  },
                  {
                    key: "context",
                    header: "Proyek / Order Retail",
                    className: "min-w-[16rem]",
                    render: (row) =>
                      row.jenis_sumber === "LAYANAN_RETAIL" ? (
                        <div>
                          <span className="font-medium">
                            {displaySafe(row.retail_job?.nomor_job, "Order Retail")} · {displaySafe(row.retail_job?.nama_pelanggan, "Klien belum tercatat")}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {displaySafe(row.retail_job?.unit_pelaksana?.nama_unit, "Unit belum tercatat")} · {row.retail_job?.nomor_lhu ? `LHU ${displaySafe(row.retail_job.nomor_lhu, "belum dicatat")}` : "LHU belum dicatat"}
                          </span>
                        </div>
                      ) : row.ro ? (
                        <div>
                          <span>
                            {displaySafe(row.ro.proyek?.no_kontrak, "Kontrak belum tercatat")} · {displaySafe(row.ro.proyek?.nama_proyek, "Proyek")}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {displaySafe(row.ro.nama_ro, "Nama RO belum tersedia")} · {displaySafe(row.ro.unit_koordinator?.nama_unit)}
                            {row.permintaan_pbj?.nomor_internal ? <span className="mt-0.5 block text-xs text-primary">PBJ {displaySafe(row.permintaan_pbj.nomor_internal, "Nomor belum tersedia")} · {displaySafe(row.permintaan_pbj.nama_kebutuhan, "Kebutuhan tanpa nama")}</span> : null}
                          </span>
                        </div>
                      ) : (
                        "—"
                      ),
                  },
                  {
                    key: "dana",
                    header: "Sumber Dana",
                    className: "min-w-[10rem]",
                    render: (row) =>
                      isLegacyRetailExpense(row) ? (
                        <div>
                          <p className="font-medium">{row.dana?.kategori_kamar ?? "OPS_KANTOR"}</p>
                          <p className="text-xs text-muted-foreground">TA {row.dana?.tahun_fiscal ?? row.retail_job?.tahun_fiscal ?? "—"}</p>
                        </div>
                      ) : row.jenis_sumber === "LAYANAN_RETAIL" ? (
                        <div>
                          <p className="font-medium">Kas OPS_KANTOR</p>
                          <p className="text-xs text-muted-foreground">
                            {row.saldo_ops_tersedia == null
                              ? `Wallet TA ${row.ro?.tahun_fiscal ?? row.retail_job?.tahun_fiscal ?? "—"} belum tersedia`
                              : `Tersedia ${formatRupiah(row.saldo_ops_tersedia)}`}
                          </p>
                          <p className="text-xs text-muted-foreground">Pencatatan alokasi: {row.ro?.mak?.kode_mak ?? "MAK belum terhubung"}</p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium">Kamar RO</p>
                          <p className="text-xs text-muted-foreground">
                            {row.ro?.mak?.kode_mak ?? "MAK belum terhubung"}
                            {row.pembayaran?.talangan ? " · talangan OPS_KANTOR" : ""}
                          </p>
                        </div>
                      ),
                  },
                  { key: "tanggal", header: "Tanggal", render: (row) => (row.tanggal ? new Date(row.tanggal).toLocaleDateString("id-ID") : "—") },
                  { key: "jumlah", header: "Jumlah", render: (row) => formatRupiah(row.jumlah) },
                  { key: "status", header: "Status", render: (row) => <StatusBadge status={statusTone(row.status)}>{statusLabels[row.status] ?? row.status ?? "—"}</StatusBadge> },
                  ...(canCreate || canReview || canPay
                    ? [
                        {
                          key: "aksi",
                          header: "Aksi",
                          render: (row: Row) => (
                            <div className="flex flex-wrap gap-2">
                              {isLegacyRetailExpense(row) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRetailDetailRequest(row);
                                    setRetailReviewNote("");
                                    setRetailReviewError("");
                                  }}
                                >
                                  <Eye size={15} /> Detail Pengajuan
                                </Button>
                              )}
                              {!isLegacyRetailExpense(row) && (canCreate || canReview || canPay) && (
                                <Button size="sm" variant="outline" onClick={() => setDetailRequest(row)}>
                                  <Eye size={15} /> {row.jenis_sumber === "LAYANAN_RETAIL" ? "Detail RO Retail" : "Detail"}
                                </Button>
                              )}
                              {((canReviewKarwas && row.status === "DIAJUKAN") || (canReviewKeuangan && row.status === "DISETUJUI_KARWAS") || (canReviewKasubag && row.status === "DISETUJUI_KEUANGAN") || (canReviewKabag && row.status === "DISETUJUI_KASUBAG")) &&
                                !isLegacyRetailExpense(row) && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setReviewing(row);
                                      setNote("");
                                      setError("");
                                    }}
                                  >
                                    Review
                                  </Button>
                                )}
                              {canPay && !isLegacyRetailExpense(row) && row.status === "DISETUJUI_KABAG" && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setPaying(row);
                                    setPayment(blankPayment());
                                    setPaymentFile(null);
                                    setError("");
                                  }}
                                >
                                  <CircleDollarSign size={15} /> Bayar
                                </Button>
                              )}
                            </div>
                          ),
                        },
                      ]
                    : []),
                ]}
              />
            </>
          )}
        </CardContent>
      </Card>
      <PurchaseRequestDetailModals
        detailRequest={detailRequest}
        setDetailRequest={setDetailRequest}
        detailStatus={detailStatus}
        detailSteps={detailSteps}
        retailDetailRequest={retailDetailRequest}
        setRetailDetailRequest={setRetailDetailRequest}
        retailDetailStatus={retailDetailStatus}
        retailDetailRejected={retailDetailRejected}
        retailDetailCanceled={retailDetailCanceled}
        retailDetailPaid={retailDetailPaid}
        retailDetailApproved={retailDetailApproved}
        retailDetailSteps={retailDetailSteps}
        retailDetailJob={retailDetailJob}
        retailDetailDocuments={retailDetailDocuments}
        hasRetailDetailDocuments={hasRetailDetailDocuments}
        canReview={canReview}
        canReviewKarwas={canReviewKarwas}
        canReviewKeuangan={canReviewKeuangan}
        canReviewKabag={canReviewKabag}
        canPay={canPay}
        canSubmitPanjar={canSubmitPanjar}
        canOwnPanjarRole={canCreate}
        onStartPanjar={startPanjarAction}
        retailReviewPending={retailReviewMutation.isPending}
        reviewRetail={reviewRetail}
        retailReviewNote={retailReviewNote}
        setRetailReviewNote={setRetailReviewNote}
        retailReviewError={retailReviewError}
        onStartRetailPayment={startRetailPayment}
        formatDateTime={formatDateTime}
        statusLabels={statusLabels}
        statusTone={statusTone}
      />{" "}
      <Modal
        open={Boolean(retailPaying)}
        onClose={() => {
          setRetailPaying(null);
          setRetailPaymentError("");
        }}
        title="Catat Pembayaran Belanja Retail"
        description={retailPaying ? `${String(retailPaying.nomor_pengajuan ?? "")} · ${String(retailPaying.nama_kegiatan ?? "")} · ${formatRupiah(retailPaying.jumlah)}` : undefined}
        size="md"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setRetailPaying(null)}>
              Batal
            </Button>
            <Button disabled={retailPayMutation.isPending} onClick={payRetail}>
              {retailPayMutation.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <CircleDollarSign size={15} />} Simpan Pembayaran
            </Button>
          </>
        }
      >
        {retailPaying && (
          <>
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="font-medium">
                {String(retailPaying.retail_job?.nomor_job ?? "Order retail")} · {String(retailPaying.retail_job?.nama_pelanggan ?? "Klien")}
              </p>
              <p className="mt-1 text-muted-foreground">Pembayaran dicatat sebagai pengeluaran OPS_KANTOR.</p>
              <p className="mt-2 font-semibold tabular-nums">Nominal {formatRupiah(retailPaying.jumlah)}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Nomor pembayaran
                <Input maxLength={100} placeholder={retailPaymentNomor.placeholder} value={retailPayment.nomor_pembayaran ?? ""} onChange={(event) => setRetailPayment((current) => ({ ...current, nomor_pembayaran: event.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">
                Tanggal bayar *
                <Input type="date" value={retailPayment.tanggal_bayar} onChange={(event) => setRetailPayment((current) => ({ ...current, tanggal_bayar: event.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">
                Cara bayar *
                <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={retailPayment.metode ?? "BANK"} onChange={(event) => setRetailPayment((current) => ({ ...current, metode: event.target.value as "BANK" | "TUNAI" }))}>
                  <option value="BANK">Transfer bank</option><option value="TUNAI">Tunai</option>
                </select>
              </label>
              <div className="sm:col-span-2">
                <DocumentUploadField label="Bukti pembayaran *" accept=".pdf,.jpg,.jpeg,.png" value={retailPaymentFile} onChange={setRetailPaymentFile} disabled={retailPayMutation.isPending} className="p-3 sm:p-3" />
                <p className="mt-1 text-xs text-muted-foreground">Lampirkan bukti transfer atau dokumen pembayaran (PDF/JPG/PNG, maks. 10 MB).</p>
              </div>
              <label className="grid gap-1 text-sm sm:col-span-2">
                Catatan
                <textarea
                  className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                  maxLength={500}
                  value={retailPayment.catatan}
                  onChange={(event) => setRetailPayment((current) => ({ ...current, catatan: event.target.value }))}
                  placeholder="Catatan pembayaran (opsional)"
                />
              </label>
            </div>
            {!(retailPayment.nomor_pembayaran ?? "").trim() && <NomorPembayaranPreview nomor={retailPaymentNomor.nomorOtomatis} />}
            {retailPaymentError && (
              <Alert variant="destructive">
                <AlertDescription>{retailPaymentError}</AlertDescription>
              </Alert>
            )}
          </>
        )}
      </Modal>
      <Modal
        open={open}
        onClose={() => { setOpen(false); setPanjarOnly(false); setLockedPbjContext(false); setNoPbjExceptionRequested(false); }}
        title="Ajukan Pencairan / Belanja"
        description="SLIP mencatat permintaan pencairan. Pengajuan akan mengikuti pemeriksaan dan pembayaran Keuangan."
        size="lg"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => { setOpen(false); setPanjarOnly(false); setLockedPbjContext(false); setNoPbjExceptionRequested(false); }}>
              Batal
            </Button>
            <Button disabled={createMutation.isPending || Boolean(selectedPbjRemaining !== null && selectedPbjRemaining <= BigInt(0)) || selectedPbjAmountExceeded} onClick={submit}>
              {createMutation.isPending && <LoaderCircle className="animate-spin" size={16} />} Kirim Pengajuan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm">
            <p className="font-semibold text-sky-950">PBJ mencatat kebutuhan, SLIP mencatat pencairan</p>
            <p className="mt-1 leading-relaxed text-sky-900">Belanja baru dimulai dari PBJ. Saat pembayaran perlu diajukan, buka detail PBJ lalu pilih Buat SLIP. Form ini tetap menyediakan panjar perjalanan dan pengecualian untuk pengeluaran yang memang sudah berjalan.</p>
          </div>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <div>
              <h3 className="text-sm font-semibold">1. Pilih jenis pengajuan</h3>
              <p className="mt-1 text-xs text-muted-foreground">Belanja langsung dipakai untuk pembayaran kebutuhan. Panjar perjalanan tetap memiliki pertanggungjawaban tersendiri.</p>
            </div>
            {panjarOnly ? <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm"><p className="font-semibold text-amber-950">Panjar perjalanan</p><p className="mt-1 text-xs leading-relaxed text-amber-900">Panjar dicatat dan dipertanggungjawabkan terpisah. Untuk belanja barang/jasa, kembali ke PBJ lalu buat SLIP dari detail kebutuhan.</p></div> : lockedPbjContext ? <div className="rounded-lg border border-violet-200 bg-violet-50/70 px-3 py-3 text-sm"><p className="font-semibold text-violet-950">Belanja langsung dari PBJ</p><p className="mt-1 text-xs leading-relaxed text-violet-900">RO dan kebutuhan PBJ sudah tertaut. Periksa rincian dan jumlah pencairan di bawah.</p></div> : noPbjExceptionRequested ? <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm"><p className="font-semibold text-amber-950">Pengecualian: belanja sudah berjalan</p><p className="mt-1 text-xs leading-relaxed text-amber-900">Gunakan hanya jika transaksi sudah berjalan tanpa PBJ. Pilih sumber anggaran dan jelaskan alasannya di keterangan.</p></div> : <div className="grid gap-2 sm:grid-cols-2">
              {([
                { value: "BELANJA_LANGSUNG", title: "Belanja langsung", description: "Pengajuan pencairan untuk kebutuhan barang/jasa." },
                { value: "PANJAR_PERJALANAN", title: "Panjar perjalanan", description: "Dana perjalanan yang nanti dipertanggungjawabkan." },
              ] as const).map((option) => (
                <button key={option.value} type="button" aria-pressed={form.jenis === option.value} onClick={() => setForm((current) => ({ ...current, jenis: option.value, permintaan_pbj_id: "", jumlah: "" }))} className={`rounded-lg border px-3 py-3 text-left transition-colors ${form.jenis === option.value ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-border bg-background hover:bg-muted/40"}`}>
                  <span className="block text-sm font-semibold">{option.title}</span>
                  <span className={`mt-1 block text-xs leading-relaxed ${form.jenis === option.value ? "text-slate-200" : "text-muted-foreground"}`}>{option.description}</span>
                </button>
              ))}
            </div>}
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <div>
              <h3 className="text-sm font-semibold">2. Pilih sumber anggaran</h3>
              <p className="mt-1 text-xs text-muted-foreground">Untuk proyek pilih proyek dan RO. Untuk Retail, pilih RO dari Job yang sudah disetujui.</p>
            </div>
            {lockedPbjContext ? <p className="rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-2 text-xs text-sky-900">Sumber proyek dan RO dikunci sesuai PBJ yang dipilih. {selectedPbj ? `${selectedPbj.nomor_internal} · ${selectedPbj.nama_kebutuhan}` : pbjOptionsLoading ? "Memuat referensi PBJ…" : "Memuat sumber anggaran…"}</p> : <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1 text-sm">Proyek <span className="text-xs font-normal text-muted-foreground">(tidak diperlukan untuk RO Retail)</span>
                <FilterCombobox options={projectOptions} value={selectedProjectId} onValueChange={(value) => { setSelectedProjectId(value === "__all" ? "" : value); field("ro_id", ""); field("permintaan_pbj_id", noPbjExceptionRequested ? NO_PBJ_REFERENCE : ""); field("jumlah", ""); }} label="Cari nama atau nomor kontrak proyek" />
              </label>
              <label className="grid min-w-0 gap-1 text-sm">RO *
                <FilterCombobox options={roOptions} value={form.ro_id} onValueChange={(value) => {
                  const source = [...ros, ...retailRoRows].find((ro) => String(ro.id) === value);
                  if (source?.tipe_ro === "RETAIL" || source?.retail_job_alokasi) setSelectedProjectId("");
                  field("ro_id", value); field("permintaan_pbj_id", noPbjExceptionRequested ? NO_PBJ_REFERENCE : ""); field("jumlah", "");
                  if (source?.tipe_ro === "RETAIL" || source?.retail_job_alokasi) setForm((current) => ({ ...current, jenis: "BELANJA_LANGSUNG", nama_kegiatan: current.nama_kegiatan || String(source.retail_job_alokasi?.retail_job?.nama_pekerjaan ?? "") }));
                }} label={selectedProjectId ? "Cari RO, Job, atau MAK" : "Pilih RO Retail dari Job yang sudah disetujui"} />
              </label>
            </div>}
            {projectsQuery.isLoading && <p className="text-xs text-muted-foreground">Memuat daftar proyek…</p>}
            {projectsQuery.isError && <EmptyData className="min-h-0 border-0 p-3 [&_.empty-pyramid]:hidden" label="Daftar proyek belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void projectsQuery.refetch()}>Coba lagi</Button>} />}
            {selectedProject && <div className="rounded-lg border bg-muted/20 px-3 py-2"><p className="text-xs font-medium text-muted-foreground">Proyek terpilih</p><p className="mt-0.5 text-sm font-semibold">{selectedProject.no_kontrak} · {selectedProject.nama_proyek}</p><p className="text-xs text-muted-foreground">Tahun fiskal {selectedProject.tahun_fiscal ?? "—"}</p></div>}
            {selectedRo && (selectedProjectId || selectedRetailRo) && <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2"><p className="text-xs font-medium text-emerald-800">{selectedRetailRo ? "RO Retail terpilih" : "RO terpilih"} · {roDisplayName(selectedRo)}</p><p className="mt-0.5 text-xs text-emerald-900">{selectedRetailRo ? [selectedRo.retail_job_alokasi?.retail_job?.nomor_job, selectedRo.retail_job_alokasi?.retail_job?.nama_pekerjaan, selectedRo.unit_koordinator?.nama_unit, `Pagu ${formatRupiah(selectedRo.nilai_rencana ?? 0)}`].filter(Boolean).join(" · ") : [roAccountingReference(selectedRo), `Sisa saldo ${formatRupiah(selectedRo.sisa_saldo ?? selectedRo.total_plafon)}`].filter(Boolean).join(" · ")}</p></div>}
            {rosQuery.isLoading && <p className="text-xs text-muted-foreground">Memuat daftar RO…</p>}
            {rosQuery.isError && <EmptyData className="min-h-0 border-0 p-3 [&_.empty-pyramid]:hidden" label="Daftar RO belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void rosQuery.refetch()}>Coba lagi</Button>} />}
            {selectedProjectId && !rosQuery.isLoading && !rosQuery.isError && !ros.length && <p className="text-xs text-amber-700">Belum ada RO pada proyek ini.</p>}
            {!selectedProjectId && !retailRoRows.length && <p className="text-xs text-muted-foreground">Pilih proyek untuk melihat RO proyek. RO Retail muncul setelah Job dan rencana RO disetujui.</p>}
          </section>

          {form.jenis === "BELANJA_LANGSUNG" && form.ro_id && <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
            <div>
              <h3 className="text-sm font-semibold">3. Referensi PBJ</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{noPbjExceptionRequested ? "Pengeluaran lama ini dicatat tanpa tautan PBJ. Pastikan alasan pengecualian diisi pada keterangan." : "Pilih PBJ pada RO ini. Untuk belanja baru, catat PBJ terlebih dahulu; gunakan pengecualian hanya untuk pengeluaran yang sudah berjalan tanpa proses PBJ."}</p>
            </div>
            {noPbjExceptionRequested ? <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-950">Pengecualian tanpa PBJ aktif. SLIP tetap memakai RO yang dipilih, dan keterangan wajib menjelaskan mengapa pengeluaran sudah berjalan tanpa PBJ.</p> : !lockedPbjContext && <FilterCombobox
              options={pbjComboboxOptions}
              value={form.permintaan_pbj_id}
              onValueChange={(value) => {
                const nextPbjId = value;
                if (nextPbjId === NO_PBJ_REFERENCE) {
                  setForm((current) => ({ ...current, permintaan_pbj_id: NO_PBJ_REFERENCE, jumlah: "" }));
                  return;
                }
                const nextPbj = pbjOptions.find((item) => String(item.id) === nextPbjId);
                setForm((current) => ({
                  ...current,
                  permintaan_pbj_id: nextPbjId,
                  nama_kegiatan: current.nama_kegiatan || nextPbj?.nama_kebutuhan || "",
                  jumlah: nextPbj ? pbjRemainingAmount(nextPbj).toString() : "",
                }));
              }}
              label={pbjOptionsLoading ? "Memuat PBJ pada RO…" : "Pilih referensi PBJ"}
            />}
            {!noPbjExceptionRequested && !lockedPbjContext && form.permintaan_pbj_id !== NO_PBJ_REFERENCE && <Button type="button" variant="link" size="sm" className="h-auto w-fit px-0 text-amber-800" onClick={() => setForm((current) => ({ ...current, permintaan_pbj_id: NO_PBJ_REFERENCE, jumlah: "" }))}>Pengeluaran sudah berjalan tanpa PBJ</Button>}
            {selectedPbj ? <div className="rounded-lg border border-violet-200 bg-white px-3 py-2.5"><p className="text-xs font-medium text-violet-800">PBJ tertaut</p><p className="mt-0.5 text-sm font-semibold">{selectedPbj.nomor_internal} · {selectedPbj.nama_kebutuhan}</p><p className="mt-0.5 text-xs text-muted-foreground">{pbjStatusLabels[String(selectedPbj.status)] ?? selectedPbj.status ?? "Status belum dicatat"}{selectedPbj.nomor_spk ? ` · SPK ${selectedPbj.nomor_spk}` : " · SPK belum dicatat"}</p><p className="mt-1 text-xs text-muted-foreground">Nilai acuan {selectedPbj.nilai_spk != null ? "SPK" : "estimasi"}: {formatRupiah(selectedPbj.nilai_spk ?? selectedPbj.nilai_estimasi ?? 0)}</p><p className="mt-1 text-xs font-medium text-violet-900">Sisa nilai PBJ untuk diajukan: {formatRupiah(selectedPbjRemaining)}</p><p className="mt-1 text-xs text-muted-foreground">Jumlah terisi otomatis dari sisa nilai PBJ. Nilai boleh dikurangi untuk pencairan bertahap; total pengajuan tidak boleh melebihi nilai acuan.</p></div> : form.permintaan_pbj_id === NO_PBJ_REFERENCE ? <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">Pengecualian tanpa PBJ dipilih. Isi keterangan tentang alasan pengeluaran ini sudah berjalan dan tidak melalui proses PBJ.</p> : !lockedPbjContext && !pbjOptionsLoading && pbjOptions.length === 0 ? <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">Belum ada PBJ pada RO ini. Untuk kebutuhan baru, tutup form dan catat PBJ terlebih dahulu.</p> : null}
          </section>}

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <div>
              <h3 className="text-sm font-semibold">{form.jenis === "BELANJA_LANGSUNG" && form.ro_id ? "4. Rincian pencairan" : "3. Rincian pencairan"}</h3>
              <p className="mt-1 text-xs text-muted-foreground">Isi nilai yang diminta sekarang. Persetujuan dan pencatatan pembayaran dilakukan pada tahap berikutnya.</p>
            </div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Nama kegiatan *<Input maxLength={200} value={form.nama_kegiatan} onChange={(event) => field("nama_kegiatan", event.target.value)} placeholder="Ringkasan tujuan pencairan" /></label>
              <label className="grid min-w-0 gap-1 text-sm">Tanggal *<Input type="date" value={form.tanggal} onChange={(event) => field("tanggal", event.target.value)} /></label>
              <label className="grid min-w-0 gap-1 text-sm">Jumlah *<MoneyInput aria-invalid={selectedPbjAmountExceeded || selectedPbjRemaining === BigInt(0)} value={form.jumlah} onValueChange={(value) => field("jumlah", value)} />{selectedPbj ? <span className={`text-xs ${selectedPbjAmountExceeded || selectedPbjRemaining === BigInt(0) ? "text-destructive" : "text-muted-foreground"}`}>{selectedPbjRemaining === BigInt(0) ? "Sisa nilai PBJ sudah habis diajukan." : selectedPbjAmountExceeded ? `Jumlah melebihi sisa nilai PBJ ${formatRupiah(selectedPbjRemaining)}.` : `Terisi otomatis dari sisa nilai PBJ ${formatRupiah(selectedPbjRemaining)}. Bisa dikurangi untuk pencairan bertahap.`}</span> : null}</label>
              {form.jenis === "BELANJA_LANGSUNG" && <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Nomor kuitansi <Input maxLength={100} value={form.no_kuitansi} onChange={(event) => field("no_kuitansi", event.target.value)} placeholder="Isi bila kuitansi sudah tersedia" /></label>}
              <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Keterangan{form.permintaan_pbj_id === NO_PBJ_REFERENCE ? " *" : ""}<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={500} value={form.keterangan} onChange={(event) => field("keterangan", event.target.value)} placeholder={form.permintaan_pbj_id === NO_PBJ_REFERENCE ? "Jelaskan alasan pengeluaran tidak melalui PBJ" : "Catatan pendukung (opsional)"} />{form.permintaan_pbj_id === NO_PBJ_REFERENCE && <span className="text-xs text-muted-foreground">Alasan tanpa PBJ akan ikut tersimpan di catatan SLIP.</span>}</label>
            </div>
          </section>
          {form.jenis === "PANJAR_PERJALANAN" && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">Panjar tidak menggunakan referensi PBJ. Setelah perjalanan, pemohon menyampaikan pertanggungjawaban dan pengembalian bila ada.</p>}
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        </div>
      </Modal>
      <PurchaseRequestReviewModal
        reviewing={reviewing}
        setReviewing={setReviewing}
        reviewRequest={reviewRequest}
        reviewProject={reviewProject}
        reviewRoBalance={reviewRoBalance}
        reviewOpsBalance={reviewOpsBalance}
        reviewCashFlow={reviewCashFlow}
        reviewChecks={reviewChecks}
        reviewProjectRos={reviewProjectRos}
        reviewTerms={reviewTerms}
        reviewLedger={reviewLedger}
        reviewContextQuery={reviewContextQuery}
        reviewMutation={reviewMutation}
        reviewStage={reviewing?.status === "DIAJUKAN" ? "karwas" : reviewing?.status === "DISETUJUI_KARWAS" ? "keuangan" : reviewing?.status === "DISETUJUI_KEUANGAN" ? "kasubag" : "kabag"}
        review={review}
        note={note}
        setNote={setNote}
        error={error}
      />
      <Modal
        open={Boolean(paying)}
        onClose={() => {
          setPaying(null);
          setPaymentFile(null);
          setError("");
        }}
        title="Bayar Pengajuan"
        description={paying ? `${String(paying.nama_kegiatan)} · ${formatRupiah(paying.jumlah)}` : "Pembayaran pengajuan belanja."}
        size="lg"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setPaying(null);
                setPaymentFile(null);
                setError("");
              }}
            >
              Batal
            </Button>
            <Button disabled={payMutation.isPending || !paymentFile || paymentWalletsLoading || !payment.dana_sumber_id} onClick={pay}>
              {payMutation.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <CircleDollarSign size={16} />} Simpan Pembayaran
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Nomor pembayaran
            <Input maxLength={100} placeholder={paymentNomor.placeholder} value={payment.nomor_pembayaran ?? ""} onChange={(event) => setPayment((current) => ({ ...current, nomor_pembayaran: event.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            Tanggal bayar *
            <Input type="date" value={payment.tanggal_bayar} onChange={(event) => setPayment((current) => ({ ...current, tanggal_bayar: event.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            Cara bayar *
            <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={payment.metode ?? "BANK"} onChange={(event) => setPayment((current) => ({ ...current, metode: event.target.value as "BANK" | "TUNAI" }))}>
              <option value="BANK">Transfer bank</option><option value="TUNAI">Tunai</option>
            </select>
          </label>
        </div>
        {!(payment.nomor_pembayaran ?? "").trim() && <NomorPembayaranPreview nomor={paymentNomor.nomorOtomatis} />}
        <section className={`space-y-3 rounded-lg border p-4 ${payingPanjar ? "border-sky-200 bg-sky-50/60" : "border-emerald-200 bg-emerald-50/60"}`}>
          <div>
            <h3 className={`font-semibold ${payingPanjar ? "text-sky-950" : "text-emerald-950"}`}>Pilih kamar sumber dana</h3>
            <p className={`mt-1 text-sm ${payingPanjar ? "text-sky-800" : "text-emerald-800"}`}>
              {payingPanjar
                ? "Pilih kamar yang benar-benar digunakan untuk membayar panjar. Pengembalian sisa panjar dicatat ke kamar tujuan yang dipilih Bendahara."
                : payingRetail
                  ? "Pembayaran belanja Retail selalu menggunakan kas OPS_KANTOR. Sistem mencatat realisasi biaya ini pada RO Retail terkait."
                  : "Pilih kamar yang benar-benar digunakan untuk membayar pengajuan ini. Jika tercatat sebagai talangan proyek, penerimaan invoice akan memulihkan dana ke kamar sumber yang sama."}
            </p>
          </div>
          {payingRetail ? (
            <div className="rounded-md border bg-white px-3 py-2.5 text-sm">
              <p className="font-medium">OPS_KANTOR · TA {paying?.ro?.tahun_fiscal ?? "—"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {paymentWallets[0]
                  ? `${paymentWallets[0].unit_koordinator?.nama_unit ?? "Wallet operasional"} · saldo tersedia ${formatRupiah(paymentWallets[0].saldo_tersedia)}`
                  : "Wallet OPS_KANTOR belum tersedia untuk tahun fiskal ini."}
              </p>
            </div>
          ) : (
            <FilterCombobox
              label="Kamar sumber dana"
              value={payment.dana_sumber_id ?? ""}
              onValueChange={(value) => setPayment((current) => ({ ...current, dana_sumber_id: value }))}
              options={paymentWallets.map((wallet) => ({
                value: String(wallet.id),
                label: `${String(wallet.kategori_kamar ?? "Kamar").replaceAll("_", " ")} · ${String(wallet.unit_koordinator?.nama_unit ?? "Unit")} · tersedia ${formatRupiah(wallet.saldo_tersedia)}`,
              }))}
            />
          )}
          {paymentWalletsLoading && <p className="text-xs text-muted-foreground">Memuat kamar dana…</p>}
          {!paymentWalletsLoading && paymentWallets.length === 0 && <p className="text-xs text-amber-800">Belum ada kamar dana untuk tahun fiskal proyek ini.</p>}
        </section>
        <div>
          <DocumentUploadField label="Bukti pembayaran (PDF) *" accept=".pdf" value={paymentFile} onChange={setPaymentFile} disabled={payMutation.isPending} className="p-3 sm:p-3" />
          <p className="mt-1 text-xs text-muted-foreground">Unggah bukti transfer atau dokumen pembayaran dalam format PDF, maksimal 10 MB.</p>
        </div>
        <label className="grid gap-1 text-sm">
          Catatan
          <textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={500} value={payment.catatan} onChange={(event) => setPayment((current) => ({ ...current, catatan: event.target.value }))} />
        </label>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </Modal>
      <Modal
        open={Boolean(panjarAction)}
        onClose={() => {
          setPanjarAction(null);
          setPanjarFile(null);
          setPanjarError("");
        }}
        title={panjarMode === "review" ? "Tinjau Pertanggungjawaban Panjar" : panjarMode === "topup" ? "Cairkan Dana Tambahan Panjar" : panjarMode === "refund" ? "Catat Pengembalian Panjar" : "Ajukan Pertanggungjawaban Panjar"}
        description={panjarAction ? `${String(panjarAction.nomor_pengajuan)} · ${String(panjarAction.nama_kegiatan)} · Panjar ${formatRupiah(panjarAction.panjar?.nominal)}` : undefined}
        size="lg"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setPanjarAction(null);
                setPanjarFile(null);
                setPanjarError("");
              }}
            >
              Batal
            </Button>
            {panjarMode === "review" ? (
              <>
                <Button variant="destructive" disabled={panjarReviewMutation.isPending} onClick={() => void submitPanjarAction(false)}>
                  {panjarReviewMutation.isPending && <LoaderCircle className="animate-spin" size={15} />} Tolak
                </Button>
                <Button disabled={panjarReviewMutation.isPending} onClick={() => void submitPanjarAction(true)}>
                  {panjarReviewMutation.isPending && <LoaderCircle className="animate-spin" size={15} />} Setujui
                </Button>
              </>
            ) : (
              <Button disabled={panjarSubmitMutation.isPending || panjarReviewMutation.isPending || panjarRefundMutation.isPending || panjarTopupMutation.isPending} onClick={() => void submitPanjarAction()}>
                {(panjarSubmitMutation.isPending || panjarRefundMutation.isPending || panjarTopupMutation.isPending) && <LoaderCircle className="animate-spin" size={15} />}
                {panjarMode === "refund" ? "Simpan Penerimaan" : panjarMode === "topup" ? "Catat Pencairan" : "Kirim ke Keuangan - Penguji"}
              </Button>
            )}
          </>
        }
      >
        {panjarAction && panjarMode === "accountability" && (
          <>
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              Jumlah panjar <strong className="tabular-nums">{formatRupiah(panjarAction.panjar?.nominal)}</strong>. Isi total realisasi biaya perjalanan; sisa atau kekurangan dihitung otomatis oleh sistem.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Realisasi biaya perjalanan *<MoneyInput value={panjarForm.jumlah_realisasi} onValueChange={(value) => setPanjarForm((form) => ({ ...form, jumlah_realisasi: value }))} />
              </label>
              {Number(panjarForm.jumlah_realisasi || 0) > Number(panjarAction.panjar?.nominal ?? 0) ? (
                <label className="grid gap-1 text-sm">
                  Kekurangan biaya (otomatis)
                  <span className="flex h-9 min-w-0 items-center rounded-md border border-amber-200 bg-amber-50 px-3 text-sm font-medium tabular-nums text-amber-800">
                    {formatRupiah(Math.max(0, Number(panjarForm.jumlah_realisasi || 0) - Number(panjarAction.panjar?.nominal ?? 0)))}
                  </span>
                </label>
              ) : (
                <label className="grid gap-1 text-sm">
                  Pengembalian sisa (otomatis)
                  <span className="flex h-9 min-w-0 items-center rounded-md border border-input bg-muted px-3 text-sm tabular-nums text-muted-foreground">
                    {formatRupiah(Math.max(0, Number(panjarAction.panjar?.nominal ?? 0) - Number(panjarForm.jumlah_realisasi || 0)))}
                  </span>
                </label>
              )}
            </div>
            <DocumentUploadField label="Bukti pertanggungjawaban (PDF) *" accept=".pdf" value={panjarFile} onChange={setPanjarFile} disabled={panjarSubmitMutation.isPending} className="p-3 sm:p-3" />
            <label className="grid gap-1 text-sm">
              Catatan untuk Keuangan - Penguji
              <textarea
                className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                maxLength={500}
                value={panjarForm.catatan}
                onChange={(event) => setPanjarForm((form) => ({ ...form, catatan: event.target.value }))}
              />
            </label>
          </>
        )}
        {panjarAction && panjarMode === "review" && (
          <>
            <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2 text-sm">
              <p>
                Realisasi dilaporkan <strong>{formatRupiah(panjarAction.panjar?.jumlah_realisasi)}</strong>
              </p>
              <p>
                {Number(panjarAction.panjar?.jumlah_kekurangan ?? 0) > 0 ? "Kekurangan biaya" : "Sisa untuk dikembalikan"}{" "}
                <strong>{formatRupiah(Number(panjarAction.panjar?.jumlah_kekurangan ?? 0) > 0 ? panjarAction.panjar?.jumlah_kekurangan : panjarAction.panjar?.jumlah_pengembalian)}</strong>
              </p>
              <p className="sm:col-span-2">
                Bukti:{" "}
                {panjarAction.panjar?.file_pertanggungjawaban ? (
                  <a className="text-primary underline" href={String(panjarAction.panjar.file_pertanggungjawaban)} target="_blank" rel="noreferrer">
                    Buka dokumen
                  </a>
                ) : (
                  "—"
                )}
              </p>
            </div>
            <label className="grid gap-1 text-sm">
              Catatan pemeriksa
              <textarea
                className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                maxLength={500}
                value={panjarForm.catatan}
                onChange={(event) => setPanjarForm((form) => ({ ...form, catatan: event.target.value }))}
                placeholder="Wajib jika menolak"
              />
            </label>
          </>
        )}
        {panjarAction && panjarMode === "topup" && (
          <>
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm text-amber-950">
              Keuangan - Penguji menyetujui realisasi <strong>{formatRupiah(panjarAction.panjar?.jumlah_realisasi)}</strong>. Kekurangan biaya yang perlu dicairkan sebesar <strong>{formatRupiah(panjarAction.panjar?.jumlah_kekurangan)}</strong>. Catat
              pencairannya melalui kamar dana yang dipilih.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Nomor pembayaran
                <Input maxLength={100} placeholder={panjarFundingNomor.placeholder} value={panjarFunding.nomor_pembayaran} onChange={(event) => setPanjarFunding((form) => ({ ...form, nomor_pembayaran: event.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">
                Tanggal bayar *<Input type="date" value={panjarFunding.tanggal_bayar} onChange={(event) => setPanjarFunding((form) => ({ ...form, tanggal_bayar: event.target.value }))} />
              </label>
            </div>
            {!panjarFunding.nomor_pembayaran.trim() && <NomorPembayaranPreview nomor={panjarFundingNomor.nomorOtomatis} />}
            <FilterCombobox
              label="Kamar sumber dana"
              value={panjarFunding.dana_sumber_id}
              onValueChange={(value) => setPanjarFunding((form) => ({ ...form, dana_sumber_id: value }))}
              options={refundWallets.map((wallet) => ({
                value: String(wallet.id),
                label: `${String(wallet.kategori_kamar ?? "Kamar").replaceAll("_", " ")} · ${String(wallet.unit_koordinator?.nama_unit ?? "Unit")} · tersedia ${formatRupiah(wallet.saldo_tersedia)}`,
              }))}
            />
            <DocumentUploadField label="Bukti pembayaran dana tambahan (PDF) *" accept=".pdf" value={panjarFile} onChange={setPanjarFile} disabled={panjarTopupMutation.isPending} className="p-3 sm:p-3" />
            <label className="grid gap-1 text-sm">
              Catatan
              <textarea
                className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                maxLength={500}
                value={panjarFunding.catatan}
                onChange={(event) => setPanjarFunding((form) => ({ ...form, catatan: event.target.value }))}
              />
            </label>
          </>
        )}
        {panjarAction && panjarMode === "refund" && (
          <>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-sm text-emerald-950">
              Keuangan - Penguji menyetujui pengembalian sebesar <strong>{formatRupiah(panjarAction.panjar?.jumlah_pengembalian)}</strong>. Pilih kamar tujuan sesuai bukti penerimaan aktual.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Nomor penerimaan *<Input maxLength={100} value={panjarForm.nomor_penerimaan} onChange={(event) => setPanjarForm((form) => ({ ...form, nomor_penerimaan: event.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">
                Tanggal diterima *<Input type="date" value={panjarForm.tanggal_diterima} onChange={(event) => setPanjarForm((form) => ({ ...form, tanggal_diterima: event.target.value }))} />
              </label>
            </div>
            <FilterCombobox
              label="Kamar tujuan penerimaan"
              value={panjarForm.dana_tujuan_id}
              onValueChange={(value) => setPanjarForm((form) => ({ ...form, dana_tujuan_id: value }))}
              options={refundWallets.map((wallet) => ({ value: String(wallet.id), label: `${String(wallet.kategori_kamar ?? "Kamar").replaceAll("_", " ")} · ${String(wallet.unit_koordinator?.nama_unit ?? "Unit")}` }))}
            />
            <DocumentUploadField label="Bukti penerimaan pengembalian (PDF) *" accept=".pdf" value={panjarFile} onChange={setPanjarFile} disabled={panjarRefundMutation.isPending} className="p-3 sm:p-3" />
            <label className="grid gap-1 text-sm">
              Catatan
              <textarea
                className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                maxLength={500}
                value={panjarForm.catatan}
                onChange={(event) => setPanjarForm((form) => ({ ...form, catatan: event.target.value }))}
              />
            </label>
          </>
        )}
        {panjarError && (
          <Alert variant="destructive">
            <AlertDescription>{panjarError}</AlertDescription>
          </Alert>
        )}
      </Modal>
    </section>
  );
}
