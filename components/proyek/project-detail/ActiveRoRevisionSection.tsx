"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock3, FileClock, LoaderCircle, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { JobWorkflowFields } from "@/components/pengujian/JobWorkflowFields";
import { inferJobOutput, jobNeedsSampleAnswer, jobOutputLabel, jobWorkflowIsComplete, sampleForJobOutput, kategoriJobOptions, type JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiErrorMessage, type ApiEnvelope, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatDate, formatRupiah, humanizeStatus } from "@/lib/hris/format";
import type { ActiveRoRevisionDetailRow, ActiveRoRevisionJobRow, ActiveRoRevisionNewRoRow, ActiveRoRevisionRow, ProjectDetail } from "./types";

type ReviewStage = "layanan" | "umum" | "pimpinan";

function reviewStageForStatus(status: string): ReviewStage | null {
  switch (status) {
    case "MENUNGGU_VALIDASI_LAYANAN": return "layanan";
    case "MENUNGGU_VALIDASI_UMUM": return "umum";
    case "MENUNGGU_VALIDASI_PIMPINAN": return "pimpinan";
    default: return null;
  }
}

const PENDING = new Set([
  "MENUNGGU_ALOKASI_DPM",
  "MENUNGGU_VALIDASI_LAYANAN",
  "MENUNGGU_NOTULEN",
  "MENUNGGU_VALIDASI_UMUM",
  "MENUNGGU_VALIDASI_PIMPINAN",
]);

const stageLabel: Record<string, string> = {
  MENUNGGU_ALOKASI_DPM: "Menunggu rincian dari DPM pemilik RO",
  MENUNGGU_VALIDASI_LAYANAN: "Menunggu pemeriksaan Koordinator Layanan",
  MENUNGGU_NOTULEN: "Menunggu notulen rapat",
  MENUNGGU_VALIDASI_UMUM: "Menunggu pemeriksaan Bagian Umum",
  MENUNGGU_VALIDASI_PIMPINAN: "Menunggu persetujuan Pimpinan",
  DISETUJUI: "Disetujui · seluruh perubahan sudah diterapkan",
  DITOLAK: "Ditolak · pagu RO tetap seperti semula",
};

const statusTone = (status: string): "ok" | "warn" | "danger" | "neutral" =>
  status === "DISETUJUI" ? "ok" : status === "DITOLAK" ? "danger" : "warn";

type UnitOption = { id: string; kode_unit?: string; nama_unit?: string };
type MakOption = { id: string; kode_mak?: string; nama_mak?: string };
type JobRevisionDraft = { key: string; isNew: boolean; job_proyek_id: string; unit_pemilik_id: string; nama_job: string; kategori_job: string; ada_sampel: boolean | null; jenis_bukti_hasil: JenisBuktiHasilJob | null; nilai_alokasi: string };
type NewRoDraft = { key: string; job_source_key: string; mak_id: string; plafon: string; unit_kolaborasi_ids: string[] };

const draftKey = () => `${Date.now()}-${Math.random()}`;
const newJobDraft = (unitId = ""): JobRevisionDraft => ({ key: draftKey(), isNew: true, job_proyek_id: "", unit_pemilik_id: unitId, nama_job: "", kategori_job: "", ada_sampel: null, jenis_bukti_hasil: null, nilai_alokasi: "" });
const newRoDraft = (): NewRoDraft => ({ key: draftKey(), job_source_key: "", mak_id: "", plafon: "", unit_kolaborasi_ids: [] });
const jobCategories = kategoriJobOptions;

function roTitle(ro: { mak?: { kode_mak?: string; nama_mak?: string } | null; kode_ro?: string; nama_ro?: string }) {
  return [ro.mak?.kode_mak, ro.mak?.nama_mak ?? ro.nama_ro ?? ro.kode_ro].filter(Boolean).join(" · ");
}

export function ActiveRoRevisionSection({ project, isLayanan, isUmum, isPimpinan, isDpm, isSuperAdmin, units, maksLoading, maksError, reloadMaks, maks, onChanged }: {
  project: ProjectDetail;
  isLayanan: boolean;
  isUmum: boolean;
  isPimpinan: boolean;
  isDpm: boolean;
  isSuperAdmin: boolean;
  units: UnitOption[];
  maksLoading: boolean;
  maksError: boolean;
  reloadMaks: () => void;
  maks: MakOption[];
  onChanged: () => void | Promise<void>;
}) {
  const ros = useMemo(() => (project.ro_list ?? []).filter((ro) => ro.status_ro === "AKTIF"), [project.ro_list]);
  const packages = project.revisi_aktif_list ?? [];
  const activePackage = packages.find((item) => PENDING.has(item.status));
  // Super Admin is allowed to administer the complete active-project revision flow,
  // even when the API capability flag is missing from an older generated client.
  const canInitiatePackage = isSuperAdmin || project.can_create_revisi_aktif === true;
  const projectUnits = (project.unit_terlibat ?? []).map((unit) => ({ id: unit.id, kode_unit: unit.kode_unit, nama_unit: unit.nama_unit }));
  const unitById = new Map(projectUnits.map((unit) => [unit.id, unit]));
  const currentDpmUnitId = project.unit_akun_proyek_id ?? undefined;
  const makOptions = maks.map((mak) => ({ value: mak.id, label: [mak.kode_mak, mak.nama_mak].filter(Boolean).join(" · ") }));
  const currentEndDate = String(project.berakhir_kontrak ?? "").slice(0, 10);

  function updateNewRo(key: string, changes: Partial<NewRoDraft>) {
    setNewRos((current) => current.map((item) => item.key === key ? { ...item, ...changes } : item));
  }

  const [requestOpen, setRequestOpen] = useState(false);
  const [selectedRoIds, setSelectedRoIds] = useState<string[]>([]);
  const [jobDrafts, setJobDrafts] = useState<JobRevisionDraft[]>([]);
  const [newRos, setNewRos] = useState<NewRoDraft[]>([]);
  const [contractValueDraft, setContractValueDraft] = useState("");
  const [contractEndDate, setContractEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [requestError, setRequestError] = useState("");
  const [editing, setEditing] = useState<{ revision: ActiveRoRevisionRow; detail: ActiveRoRevisionDetailRow } | null>(null);
  const [editingNew, setEditingNew] = useState<{ revision: ActiveRoRevisionRow; detail: ActiveRoRevisionNewRoRow } | null>(null);
  const [editingJob, setEditingJob] = useState<{ revision: ActiveRoRevisionRow; detail: ActiveRoRevisionJobRow } | null>(null);
  const [jobEditForm, setJobEditForm] = useState<{ nama_job: string; kategori_job: string; ada_sampel: boolean | null; jenis_bukti_hasil: JenisBuktiHasilJob | null; nilai_alokasi: string }>({ nama_job: "", kategori_job: "", ada_sampel: null, jenis_bukti_hasil: null, nilai_alokasi: "" });
  const [newCap, setNewCap] = useState("");
  const [deactivateRo, setDeactivateRo] = useState(false);
  const [editError, setEditError] = useState("");
  const [reviewing, setReviewing] = useState<{ revision: ActiveRoRevisionRow; stage: ReviewStage } | null>(null);
  const [approved, setApproved] = useState(true);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [uploading, setUploading] = useState<ActiveRoRevisionRow | null>(null);
  const [minutesFile, setMinutesFile] = useState<File | null>(null);
  const [minutesError, setMinutesError] = useState("");
  const autoActionRevisionRef = useRef<string | null>(null);

  const revisionJobOptions = jobDrafts.map((job) => {
    const original = job.job_proyek_id ? project.job_list?.find((item) => item.id === job.job_proyek_id) : null;
    return {
      value: job.key,
      label: job.isNew ? `Job baru · ${job.nama_job || "Belum diberi nama"}` : `${original?.nomor_job ?? "Job"} · ${job.nama_job || "Tanpa nama"}`,
      badges: [projectUnits.find((unit) => unit.id === job.unit_pemilik_id)?.nama_unit ?? "DPM pemilik"],
    };
  });
  const activeDirectCost = ros.reduce((total, ro) => total + Number(ro.plafon ?? 0), 0);
  const newRoDirectCost = newRos.reduce((total, ro) => total + (Number(ro.plafon) || 0), 0);
  const selectedRoCurrentCap = ros.reduce((total, ro) => total + (selectedRoIds.includes(ro.id) ? Number(ro.plafon ?? 0) : 0), 0);
  const minimumKnownDirectCost = activeDirectCost - selectedRoCurrentCap + newRoDirectCost;
  const contractValue = Number(project.nilai_kontrak ?? 0);
  const proposedContractValue = Number(contractValueDraft || 0);
  const contractValueChanged = Number.isSafeInteger(proposedContractValue) && proposedContractValue > 0 && proposedContractValue !== contractValue;
  const estimatedDirectCost = activeDirectCost + newRoDirectCost;
  const proposedMargin = proposedContractValue - estimatedDirectCost;
  const proposedJobAllocation = jobDrafts.reduce((total, job) => total + (Number(job.nilai_alokasi) || 0), 0);
  const projectCashSnapshot = (project.job_list ?? []).reduce((totals, job) => ({
    invoiced: totals.invoiced + Number(job.ringkasan_keuangan?.ditagihkan ?? 0),
    received: totals.received + Number(job.ringkasan_keuangan?.diterima ?? 0),
    receivable: totals.receivable + Number(job.ringkasan_keuangan?.piutang ?? 0),
  }), { invoiced: 0, received: 0, receivable: 0 });
  const reviewDetails = reviewing?.revision.ro_revisi_list ?? [];
  const reviewNewRos = reviewing?.revision.ro_baru_list ?? [];
  const reviewProposedCapByRo = new Map(reviewDetails.map((detail) => [detail.ro_id, detail.nonaktifkan ? 0 : Number(detail.plafon_diajukan)]));
  const reviewDirectCost = reviewing
    ? ros.reduce((sum, ro) => sum + (reviewProposedCapByRo.get(ro.id) ?? Number(ro.plafon ?? 0)), 0)
      + reviewNewRos.reduce((sum, detail) => sum + Number(detail.plafon_diajukan ?? 0), 0)
    : activeDirectCost;
  const reviewContractValue = reviewing?.revision.nilai_kontrak_diajukan == null
    ? contractValue
    : Number(reviewing.revision.nilai_kontrak_diajukan);
  const reviewMargin = reviewContractValue - reviewDirectCost;

  function updateJobDraft(key: string, changes: Partial<JobRevisionDraft>) {
    setJobDrafts((current) => current.map((item) => item.key === key ? { ...item, ...changes } : item));
    setNewRos((current) => current.map((item) => {
      if (item.job_source_key !== key) return item;
      return { ...item, unit_kolaborasi_ids: changes.unit_pemilik_id ? item.unit_kolaborasi_ids.filter((id) => id !== changes.unit_pemilik_id) : item.unit_kolaborasi_ids };
    }));
  }

  const requestMutation = use_mutation<ApiEnvelope<unknown>, Error, { roIds: string[]; jobChanges: JobRevisionDraft[]; newRos: NewRoDraft[]; contractValue?: number; contractEndDate: string; alasan: string }>({
    tag: "masterProyek",
    method: "active-ro-revision-create",
    mutationFn: async ({ roIds, jobChanges, newRos, contractValue, contractEndDate, alasan }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif`, {
        method: "POST",
        body: JSON.stringify({
          ro_ids: roIds,
          job_perubahan: jobChanges.map((job) => ({
            client_key: job.key,
            job_proyek_id: job.isNew ? undefined : job.job_proyek_id,
            unit_pemilik_id: job.unit_pemilik_id,
            nama_job: job.nama_job.trim(),
            kategori_job: job.kategori_job,
            ada_sampel: job.ada_sampel,
            jenis_bukti_hasil: job.jenis_bukti_hasil,
            nilai_alokasi: Number(job.nilai_alokasi),
          })),
          ro_baru: newRos.map((item) => ({
            job_proyek_id: jobDrafts.find((job) => job.key === item.job_source_key)?.job_proyek_id || undefined,
            job_revisi_key: jobDrafts.find((job) => job.key === item.job_source_key)?.isNew ? item.job_source_key : undefined,
            unit_koordinator_id: jobDrafts.find((job) => job.key === item.job_source_key)?.unit_pemilik_id,
            mak_id: item.mak_id,
            plafon_diajukan: Number(item.plafon),
            unit_kolaborasi_ids: item.unit_kolaborasi_ids,
          })),
          nilai_kontrak_baru: contractValue,
          berakhir_kontrak_baru: contractEndDate || undefined,
          alasan,
        }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setRequestOpen(false);
      setSelectedRoIds([]);
      setJobDrafts([]);
      setNewRos([]);
      setContractValueDraft("");
      setContractEndDate("");
      setReason("");
      await onChanged();
    },
  });

  const submitRoMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; detail: ActiveRoRevisionDetailRow; plafon: number; nonaktifkan: boolean }>({
    tag: "masterProyek",
    method: "active-ro-revision-submit-dpm",
    mutationFn: async ({ revision, detail, plafon, nonaktifkan }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/ro/${detail.ro_id}`, {
        method: "PATCH",
        body: JSON.stringify({ plafon_baru: plafon, nonaktifkan }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setEditing(null);
      setNewCap("");
      setDeactivateRo(false);
      await onChanged();
    },
  });

  const submitNewRoMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; detail: ActiveRoRevisionNewRoRow; plafon: number }>({
    tag: "masterProyek",
    method: "active-ro-revision-submit-new-ro",
    mutationFn: async ({ revision, detail, plafon }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/ro-baru/${detail.id}`, {
        method: "PATCH",
        body: JSON.stringify({ plafon_baru: plafon }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setEditingNew(null);
      setNewCap("");
      await onChanged();
    },
  });

  const submitJobMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; detail: ActiveRoRevisionJobRow; nama_job: string; kategori_job: string; ada_sampel: boolean | null; jenis_bukti_hasil: JenisBuktiHasilJob | null; nilai_alokasi: number }>({
    tag: "masterProyek",
    method: "active-ro-revision-submit-job",
    mutationFn: async ({ revision, detail, nama_job, kategori_job, ada_sampel, jenis_bukti_hasil, nilai_alokasi }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/job/${detail.id}`, {
        method: "PATCH",
        body: JSON.stringify({ nama_job, kategori_job, ada_sampel, jenis_bukti_hasil, nilai_alokasi }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setEditingJob(null);
      await onChanged();
    },
  });

  const reviewMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; stage: ReviewStage; disetujui: boolean; catatan: string }>({
    tag: "masterProyek",
    method: "active-ro-revision-review",
    mutationFn: async ({ revision, stage, disetujui, catatan }) => {
      setBrowserToken();
      const endpoint = stage === "layanan" ? "validasi-layanan" : stage === "umum" ? "validasi-umum" : "validasi-pimpinan";
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/${endpoint}`, {
        method: "PATCH",
        body: JSON.stringify({ disetujui, catatan: catatan.trim() || undefined }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setReviewing(null);
      setReviewNote("");
      await onChanged();
    },
  });

  const minutesMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; file: File }>({
    tag: "masterProyek",
    method: "active-ro-revision-minutes",
    mutationFn: async ({ revision, file }) => {
      setBrowserToken();
      return uploadHrisFile(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/notulen`, file) as Promise<ApiEnvelope<unknown>>;
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setUploading(null);
      setMinutesFile(null);
      await onChanged();
    },
  });

  function openRequest() {
    setSelectedRoIds([]);
    setContractValueDraft(String(project.nilai_kontrak ?? 0));
    setJobDrafts((project.job_list ?? []).map((job) => ({
      key: job.id,
      isNew: false,
      job_proyek_id: job.id,
      unit_pemilik_id: job.unit_pemilik_id ?? "",
      nama_job: job.nama_job ?? "",
      kategori_job: job.kategori_job ?? "",
      ada_sampel: job.ada_sampel ?? null,
      jenis_bukti_hasil: job.jenis_bukti_hasil || null,
      nilai_alokasi: String(job.nilai_alokasi ?? ""),
    })));
    setNewRos([]);
    setContractEndDate("");
    setReason("");
    setRequestError("");
    setRequestOpen(true);
  }

  function toggleRo(roId: string) {
    setSelectedRoIds((current) => current.includes(roId) ? current.filter((id) => id !== roId) : [...current, roId]);
  }

  function submitRequest() {
    if (!Number.isSafeInteger(proposedContractValue) || proposedContractValue <= 0) {
      setRequestError("Nilai kontrak baru harus berupa bilangan bulat lebih dari Rp0.");
      return;
    }
    const jobChanges = jobDrafts.filter((job) => {
      if (job.isNew) return true;
      const original = project.job_list?.find((item) => item.id === job.job_proyek_id);
      return Boolean(original && (job.nama_job.trim() !== (original.nama_job ?? "") || job.kategori_job !== (original.kategori_job ?? "") || job.ada_sampel !== (original.ada_sampel ?? null) || job.jenis_bukti_hasil !== (original.jenis_bukti_hasil ?? null) || Number(job.nilai_alokasi) !== Number(original.nilai_alokasi ?? 0)));
    });
    const validNewRos = newRos.filter((item) => item.job_source_key && item.mak_id && Number(item.plafon) > 0);
    if (jobChanges.some((job) => !job.unit_pemilik_id || job.nama_job.trim().length < 2 || !jobCategories.some((category) => category.value === job.kategori_job) || !jobWorkflowIsComplete(job.kategori_job, job.ada_sampel, job.jenis_bukti_hasil) || !Number.isSafeInteger(Number(job.nilai_alokasi)) || Number(job.nilai_alokasi) <= 0)) {
      setRequestError("Lengkapi nama, kategori, jawaban sampel bila ditanyakan, pemilik DPM, dan nilai alokasi untuk setiap Job yang ditambah atau diubah.");
      return;
    }
    if (newRos.some((item) => !item.job_source_key || !item.mak_id || !Number.isSafeInteger(Number(item.plafon)) || Number(item.plafon) <= 0)) {
      setRequestError("Lengkapi Job, MAK, dan plafon untuk setiap RO baru atau hapus baris yang belum diisi.");
      return;
    }
    if (!selectedRoIds.length && !validNewRos.length && !jobChanges.length && !contractEndDate && !contractValueChanged) {
      setRequestError("Tambahkan perubahan nilai kontrak, RO/Job, atau tanggal akhir kontrak.");
      return;
    }
    if ((jobChanges.length > 0 || contractValueChanged) && proposedJobAllocation !== proposedContractValue) {
      setRequestError(`Total alokasi seluruh Job harus sama dengan nilai kontrak yang diajukan (${formatRupiah(proposedContractValue)}). Saat ini ${formatRupiah(proposedJobAllocation)}.`);
      return;
    }
    for (const job of jobDrafts.filter((item) => item.isNew)) {
      const linkedNewRoTotal = validNewRos.filter((ro) => ro.job_source_key === job.key).reduce((sum, ro) => sum + Number(ro.plafon), 0);
      if (linkedNewRoTotal <= 0) {
        setRequestError(`Tambahkan minimal satu RO baru untuk Job "${job.nama_job || "baru"}" agar nilai Direct Cost-nya memiliki rincian.`);
        return;
      }
      if (linkedNewRoTotal > Number(job.nilai_alokasi)) {
        setRequestError(`Total plafon RO untuk Job "${job.nama_job}" melebihi nilai alokasi Job.`);
        return;
      }
    }
    if (estimatedDirectCost > proposedContractValue && selectedRoIds.length === 0) {
      setRequestError("Direct Cost RO saat ini melebihi nilai kontrak yang diajukan. Pilih RO yang pagunya akan disesuaikan dalam paket revisi.");
      return;
    }
    if (minimumKnownDirectCost > proposedContractValue) {
      setRequestError("Nilai kontrak baru masih lebih kecil dari Direct Cost RO yang tidak ikut direvisi dan RO baru.");
      return;
    }
    if (contractEndDate && project.berakhir_kontrak && contractEndDate <= String(project.berakhir_kontrak).slice(0, 10)) {
      setRequestError("Tanggal akhir kontrak baru harus lebih akhir dari tanggal saat ini.");
      return;
    }
    if (reason.trim().length < 10) {
      setRequestError("Jelaskan alasan revisi minimal 10 karakter.");
      return;
    }
    setRequestError("");
    void requestMutation.mutateAsync({ roIds: selectedRoIds, jobChanges, newRos: validNewRos, contractValue: contractValueChanged ? proposedContractValue : undefined, contractEndDate, alasan: reason.trim() }).catch((error) => {
      setRequestError(apiErrorMessage(error, "Paket revisi belum dapat dibuat."));
    });
  }

  function submitRoProposal() {
    if (!editing) return;
    const amount = Number(newCap);
    if (!Number.isSafeInteger(amount) || (deactivateRo ? amount !== 0 : amount <= 0)) {
      setEditError(deactivateRo ? "RO yang dinonaktifkan harus bernilai Rp0." : "Masukkan pagu RO baru lebih dari Rp0.");
      return;
    }
    setEditError("");
    void submitRoMutation.mutateAsync({ revision: editing.revision, detail: editing.detail, plafon: amount, nonaktifkan: deactivateRo }).catch((error) => {
      setEditError(apiErrorMessage(error, "Perubahan RO belum dapat dikirim."));
    });
  }

  function submitNewRoProposal() {
    if (!editingNew) return;
    const amount = Number(newCap);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setEditError("Masukkan plafon RO baru lebih dari Rp0.");
      return;
    }
    setEditError("");
    void submitNewRoMutation.mutateAsync({ revision: editingNew.revision, detail: editingNew.detail, plafon: amount }).catch((error) => {
      setEditError(apiErrorMessage(error, "Konfirmasi RO baru belum dapat dikirim."));
    });
  }

  function submitJobProposal() {
    if (!editingJob) return;
    const amount = Number(jobEditForm.nilai_alokasi);
    if (jobEditForm.nama_job.trim().length < 2 || !jobCategories.some((item) => item.value === jobEditForm.kategori_job) || !jobWorkflowIsComplete(jobEditForm.kategori_job, jobEditForm.ada_sampel, jobEditForm.jenis_bukti_hasil) || !Number.isSafeInteger(amount) || amount <= 0) {
      setEditError("Lengkapi nama, kategori, jawaban sampel bila ditanyakan, dan nilai alokasi Job yang valid.");
      return;
    }
    setEditError("");
    void submitJobMutation.mutateAsync({ revision: editingJob.revision, detail: editingJob.detail, nama_job: jobEditForm.nama_job.trim(), kategori_job: jobEditForm.kategori_job, ada_sampel: jobEditForm.ada_sampel, jenis_bukti_hasil: jobEditForm.jenis_bukti_hasil, nilai_alokasi: amount }).catch((error) => {
      setEditError(apiErrorMessage(error, "Konfirmasi perubahan Job belum dapat disimpan."));
    });
  }

  function openReview(revision: ActiveRoRevisionRow, stage: ReviewStage) {
    setReviewing({ revision, stage });
    setApproved(true);
    setReviewNote("");
    setReviewError("");
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const revisionId = url.searchParams.get("revisi");
    if (!revisionId || autoActionRevisionRef.current === revisionId) return;

    const revision = packages.find((item) => item.id === revisionId);
    if (!revision) return;

    const stage = reviewStageForStatus(revision.status);
    const canReview = Boolean(stage && (
      isSuperAdmin
      || (isLayanan && stage === "layanan")
      || (isUmum && stage === "umum")
      || (isPimpinan && stage === "pimpinan")
    ));

    if (stage && canReview) {
      setReviewing({ revision, stage });
      setApproved(true);
      setReviewNote("");
      setReviewError("");
    } else if (revision.status === "MENUNGGU_NOTULEN") {
      const canUpload = (isSuperAdmin || isDpm) && (
        isSuperAdmin
        || revision.ro_revisi_list.some((detail) => detail.ro.can_revise_active)
        || revision.ro_baru_list.some((detail) => detail.can_revise_active)
        || Boolean(currentDpmUnitId && project.unit_terlibat?.some((unit) => unit.id === currentDpmUnitId && unit.peran === "PENGUSUL"))
      );
      if (canUpload) {
        setUploading(revision);
        setMinutesFile(null);
        setMinutesError("");
      } else {
        document.getElementById("revisi-proyek-berjalan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      document.getElementById("revisi-proyek-berjalan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    autoActionRevisionRef.current = revisionId;
    url.searchParams.delete("revisi");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [packages, isSuperAdmin, isLayanan, isUmum, isPimpinan, isDpm, currentDpmUnitId, project.unit_terlibat]);

  function submitReview() {
    if (!reviewing) return;
    if (!approved && !reviewNote.trim()) {
      setReviewError("Catatan wajib diisi saat menolak revisi.");
      return;
    }
    setReviewError("");
    void reviewMutation.mutateAsync({ revision: reviewing.revision, stage: reviewing.stage, disetujui: approved, catatan: reviewNote }).catch((error) => {
      setReviewError(apiErrorMessage(error, "Keputusan revisi belum dapat disimpan."));
    });
  }

  function submitMinutes() {
    if (!uploading || !minutesFile) {
      setMinutesError("Pilih dokumen notulen terlebih dahulu.");
      return;
    }
    setMinutesError("");
    void minutesMutation.mutateAsync({ revision: uploading, file: minutesFile }).catch((error) => {
      setMinutesError(apiErrorMessage(error, "Notulen belum dapat diunggah."));
    });
  }

  if (project.status_proyek !== "DISETUJUI_PIMPINAN") return null;

  return (
    <section id="revisi-proyek-berjalan" className="scroll-mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-background shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-gradient-to-r from-slate-50 to-sky-50/70 px-5 py-4">
        <div>
          <div className="flex items-center gap-2"><RefreshCw className="size-4 text-sky-700" /><h2 className="font-semibold">Revisi proyek berjalan</h2></div>
          <p className="mt-1 max-w-4xl text-sm text-muted-foreground">Ajukan perubahan untuk satu atau beberapa RO dalam satu paket. Setiap DPM hanya dapat mengirim perubahan pada RO miliknya; seluruh pagu baru diterapkan bersama setelah persetujuan Pimpinan.</p>
        </div>
        {canInitiatePackage && !activePackage && <Button size="sm" onClick={openRequest}><FileClock className="size-4" /> Ajukan revisi proyek</Button>}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {!ros.length ? <p className="text-sm text-muted-foreground">Belum ada RO aktif yang dapat direvisi.</p> : null}
        {activePackage && <Alert><Clock3 className="size-4" /><AlertDescription>Paket revisi proyek #{activePackage.nomor_revisi} sedang berjalan. DPM pemilik RO yang dipilih mengirim bagiannya secara terpisah.</AlertDescription></Alert>}
        {packages.length === 0 && ros.length > 0 && <p className="text-sm text-muted-foreground">Belum ada riwayat revisi. Perubahan hanya akan berlaku setelah seluruh tahap pemeriksaan selesai.</p>}

        {packages.map((revision) => {
          const details = revision.ro_revisi_list ?? [];
          const newDetails = revision.ro_baru_list ?? [];
          const jobDetails = revision.job_revisi_list ?? [];
          const proposedCapByRo = new Map(details.map((detail) => [detail.ro_id, detail.nonaktifkan ? 0 : Number(detail.plafon_diajukan)]));
          const projectedDirectCost = PENDING.has(revision.status)
            ? ros.reduce((sum, ro) => sum + (proposedCapByRo.get(ro.id) ?? Number(ro.plafon ?? 0)), 0)
              + newDetails.reduce((sum, detail) => sum + Number(detail.plafon_diajukan ?? 0), 0)
            : activeDirectCost;
          const projectedMargin = contractValue - projectedDirectCost;
          const directCostChange = projectedDirectCost - activeDirectCost;
          const stage = reviewStageForStatus(revision.status);
          const canReview = stage !== null && (isSuperAdmin || (isLayanan && stage === "layanan") || (isUmum && stage === "umum") || (isPimpinan && stage === "pimpinan"));
          const canUpload = (isSuperAdmin || isDpm) && revision.status === "MENUNGGU_NOTULEN" && (
            isSuperAdmin ||
            details.some((detail) => detail.ro.can_revise_active) ||
            newDetails.some((detail) => detail.can_revise_active) ||
            Boolean(currentDpmUnitId && project.unit_terlibat?.some((unit) => unit.id === currentDpmUnitId && unit.peran === "PENGUSUL"))
          );

          return (
            <article key={revision.id} className="overflow-hidden rounded-xl border border-border bg-card">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b bg-muted/20 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">Paket revisi proyek #{revision.nomor_revisi}</h3><StatusBadge status={statusTone(revision.status)}>{stageLabel[revision.status] ?? humanizeStatus(revision.status)}</StatusBadge></div>
                  <p className="mt-1 text-xs text-muted-foreground">Diajukan {formatDate(revision.diajukan_pada)} · {jobDetails.length} Job · {details.length + newDetails.length} RO terdampak{revision.berakhir_kontrak_diajukan ? " · perpanjangan kontrak" : ""}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{revision.alasan}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {canReview && stage && <Button size="sm" onClick={() => openReview(revision, stage)}><Check className="size-4" /> Tinjau paket</Button>}
                  {canUpload && <Button size="sm" variant="outline" onClick={() => { setUploading(revision); setMinutesFile(null); setMinutesError(""); }}><Upload className="size-4" /> Unggah notulen</Button>}
                  {PENDING.has(revision.status) && !canReview && !canUpload && <span className="inline-flex items-center gap-1.5 self-center text-xs text-muted-foreground"><Clock3 className="size-3.5" /> Menunggu tahap berikutnya</span>}
                </div>
              </header>

                {PENDING.has(revision.status) && <div className="grid gap-2 border-b bg-slate-50/70 px-4 py-3 sm:grid-cols-3">
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Direct Cost saat ini</p><p className="mt-1 text-sm font-semibold">{formatRupiah(activeDirectCost)}</p></div>
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Estimasi Direct Cost setelah revisi</p><p className="mt-1 text-sm font-semibold">{formatRupiah(projectedDirectCost)}</p><p className={`mt-0.5 text-xs ${directCostChange > 0 ? "text-amber-700" : directCostChange < 0 ? "text-emerald-700" : "text-muted-foreground"}`}>{directCostChange > 0 ? "+" : directCostChange < 0 ? "−" : "Tidak berubah"}{directCostChange !== 0 ? formatRupiah(Math.abs(directCostChange)) : ""}</p></div>
                <div className={`rounded-lg border p-3 ${projectedMargin >= 0 ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"}`}><p className="text-xs text-muted-foreground">Estimasi margin proyek</p><p className={`mt-1 text-sm font-semibold ${projectedMargin >= 0 ? "text-emerald-800" : "text-rose-800"}`}>{formatRupiah(projectedMargin)}</p></div>
                <p className="text-xs text-muted-foreground sm:col-span-3">Estimasi mengikuti nilai usulan saat ini. Nilai RO baru atau perubahan pagu masih dapat menunggu konfirmasi DPM pemilik.</p>
              </div>}

              <div className="divide-y">
                {jobDetails.map((detail) => {
                  const ownerCanSubmit = (isSuperAdmin || (isDpm && detail.can_revise_active)) && revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada;
                  return <div key={detail.id} className="grid gap-3 bg-violet-50/35 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{detail.is_baru ? "Job baru" : `Job ${detail.job_proyek?.nomor_job ?? ""}`}</p><StatusBadge status={detail.is_baru ? "neutral" : "warn"}>{detail.is_baru ? "Usulan Job" : "Revisi Job"}</StatusBadge></div>
                      <p className="mt-1 text-sm">{detail.nama_job_diajukan} <span className="text-xs text-muted-foreground">· {jobCategories.find((item) => item.value === detail.kategori_job_diajukan)?.label ?? humanizeStatus(detail.kategori_job_diajukan)}</span></p>
                      <p className="mt-1 text-xs text-muted-foreground">{detail.unit_pemilik?.nama_unit ?? "DPM tidak tersedia"}</p>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span><span className="text-muted-foreground">Alokasi sebelumnya: </span><strong>{detail.is_baru ? "—" : formatRupiah(Number(detail.nilai_alokasi_sebelum ?? 0))}</strong></span><span><span className="text-muted-foreground">Alokasi usulan: </span><strong className="text-sky-800">{formatRupiah(Number(detail.nilai_alokasi_diajukan))}</strong></span></div>
                      {detail.diajukan_pada && <p className="mt-1 text-xs text-emerald-700">Dikonfirmasi {formatDate(detail.diajukan_pada)}</p>}
                    </div>
                    {ownerCanSubmit ? <Button size="sm" variant="outline" onClick={() => { setEditingJob({ revision, detail }); setJobEditForm({ nama_job: detail.nama_job_diajukan, kategori_job: detail.kategori_job_diajukan, ada_sampel: detail.ada_sampel_diajukan ?? null, jenis_bukti_hasil: detail.jenis_bukti_diajukan ?? null, nilai_alokasi: String(detail.nilai_alokasi_diajukan) }); setEditError(""); }}><Check className="size-4" /> Tinjau Job</Button> : revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada ? <StatusBadge status="warn">Menunggu DPM pemilik</StatusBadge> : detail.diajukan_pada ? <StatusBadge status="ok">Sudah dikonfirmasi</StatusBadge> : null}
                  </div>;
                })}
                {details.map((detail) => {
                  const ownerCanSubmit = (isSuperAdmin || (isDpm && detail.ro.can_revise_active)) && revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada;
                  return (
                    <div key={detail.id} className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{roTitle(detail.ro)}</p><span className="text-xs text-muted-foreground">Revisi RO {detail.nomor_revisi_ro}</span></div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{detail.ro.job_proyek?.nomor_job ? `Job ${detail.ro.job_proyek.nomor_job} · ` : ""}{detail.ro.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}</p>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                          <span><span className="text-muted-foreground">Pagu saat ini: </span><strong>{formatRupiah(Number(detail.plafon_sebelum))}</strong></span>
                          <span><span className="text-muted-foreground">Pagu usulan: </span><strong className={detail.nonaktifkan ? "text-rose-700" : detail.diajukan_pada ? "text-sky-800" : "text-muted-foreground"}>{detail.nonaktifkan ? "Dinonaktifkan" : formatRupiah(Number(detail.plafon_diajukan))}</strong></span>
                          {detail.diajukan_pada && <span className="text-xs text-emerald-700">Dikirim {formatDate(detail.diajukan_pada)}</span>}
                        </div>
                        <Link href={`/dashboard/ro/${detail.ro.id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline">Buka detail RO <ArrowUpRight className="size-3" /></Link>
                      </div>
                      {ownerCanSubmit ? (
                        <Button size="sm" variant="outline" onClick={() => { setEditing({ revision, detail }); setNewCap(String(detail.plafon_diajukan)); setDeactivateRo(false); setEditError(""); }}><ArrowRight className="size-4" /> Isi & kirim revisi</Button>
                      ) : revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada ? (
                        <StatusBadge status="warn">Menunggu DPM pemilik</StatusBadge>
                      ) : detail.diajukan_pada ? (
                        <StatusBadge status="ok">Sudah dikirim DPM</StatusBadge>
                      ) : null}
                    </div>
                  );
                })}
                {newDetails.map((detail) => {
                  const ownerCanSubmit = (isSuperAdmin || (isDpm && detail.can_revise_active)) && revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada;
                  return (
                    <div key={detail.id} className="grid gap-3 bg-sky-50/40 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><p className="font-medium">RO baru · {detail.mak?.kode_mak} · {detail.mak?.nama_mak}</p><StatusBadge status="neutral">Usulan RO</StatusBadge></div>
                        <p className="mt-0.5 text-xs text-muted-foreground">Job {detail.job_proyek?.nomor_job} · {detail.job_proyek?.nama_job ?? ""} · {detail.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}</p>
                        <p className="mt-2 text-sm"><span className="text-muted-foreground">Pagu usulan: </span><strong>{formatRupiah(Number(detail.plafon_diajukan))}</strong></p>
                        {detail.diajukan_pada && <p className="mt-1 text-xs text-emerald-700">Dikonfirmasi {formatDate(detail.diajukan_pada)}</p>}
                      </div>
                      {ownerCanSubmit ? (
                        <Button size="sm" variant="outline" onClick={() => { setEditingNew({ revision, detail }); setNewCap(String(detail.plafon_diajukan)); setEditError(""); }}><Check className="size-4" /> Konfirmasi RO baru</Button>
                      ) : revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada ? (
                        <StatusBadge status="warn">Menunggu DPM pemilik</StatusBadge>
                      ) : detail.diajukan_pada ? (
                        <StatusBadge status="ok">Sudah dikonfirmasi</StatusBadge>
                      ) : null}
                    </div>
                  );
                })}
                {revision.berakhir_kontrak_diajukan && <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/60 px-4 py-3 text-sm">
                  <span><strong>Perpanjangan kontrak</strong><span className="ml-2 text-muted-foreground">{revision.berakhir_kontrak_sebelum ? formatDate(revision.berakhir_kontrak_sebelum) : "Belum ditentukan"} → {formatDate(revision.berakhir_kontrak_diajukan)}</span></span>
                  <StatusBadge status="neutral">Diajukan</StatusBadge>
                </div>}
              </div>
              {(revision.file_notulen || revision.catatan_layanan || revision.catatan_umum || revision.catatan_pimpinan) && <div className="space-y-2 border-t bg-muted/10 px-4 py-3 text-xs text-muted-foreground">
                {revision.file_notulen && <DocumentLinks documents={[{ label: "Notulen rapat revisi", path: revision.file_notulen }]} columns={1} />}
                {revision.catatan_layanan && <p>Catatan Layanan: {revision.catatan_layanan}</p>}
                {revision.catatan_umum && <p>Catatan Bagian Umum: {revision.catatan_umum}</p>}
                {revision.catatan_pimpinan && <p>Catatan Pimpinan: {revision.catatan_pimpinan}</p>}
              </div>}
            </article>
          );
        })}
        <p className="text-xs text-muted-foreground">Pagu baru tidak boleh lebih rendah dari realisasi dan reservasi aktif. Sistem juga menjaga total Direct Cost proyek dan tiap Job tetap di bawah alokasinya.</p>
      </div>

      <Dialog open={requestOpen} onOpenChange={(open) => { if (!open && !requestMutation.isPending) setRequestOpen(false); }}>
        <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
          <div className="shrink-0 border-b px-5 py-4 pr-12">
            <DialogHeader><DialogTitle>Ajukan revisi proyek berjalan</DialogTitle><DialogDescription>Sesuaikan nilai kontrak, Job, pagu RO, atau masa kontrak. Perubahan baru berlaku setelah seluruh tahap persetujuan selesai.</DialogDescription></DialogHeader>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-3 sm:p-4">
              <div><h3 className="text-sm font-semibold">Nilai kontrak proyek</h3><p className="mt-1 text-xs text-muted-foreground">Perubahan nilai kontrak harus diimbangi total alokasi seluruh Job. Kuota termin dihitung ulang saat revisi disetujui, selama tidak lebih kecil dari invoice yang sudah terbit.</p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Nilai kontrak saat ini</p><p className="mt-1 text-base font-semibold">{formatRupiah(contractValue)}</p></div>
                <label className="grid min-w-0 gap-1.5 text-xs font-medium">Nilai kontrak setelah revisi *<MoneyInput value={contractValueDraft} onValueChange={setContractValueDraft} placeholder="0" aria-invalid={!Number.isSafeInteger(proposedContractValue) || proposedContractValue <= 0} /></label>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Alokasi seluruh Job</p><p className="mt-1 text-sm font-semibold">{formatRupiah(proposedJobAllocation)} <span className="font-normal text-muted-foreground">/ {formatRupiah(proposedContractValue)}</span></p></div>
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Direct Cost dengan pagu saat ini</p><p className="mt-1 text-sm font-semibold">{formatRupiah(estimatedDirectCost)}</p></div>
                <div className={`rounded-lg border p-3 ${proposedMargin >= 0 ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"}`}><p className="text-xs text-muted-foreground">Margin sementara</p><p className={`mt-1 text-sm font-semibold ${proposedMargin >= 0 ? "text-emerald-800" : "text-rose-800"}`}>{formatRupiah(proposedMargin)}</p></div>
              </div>
              {estimatedDirectCost > proposedContractValue && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Direct Cost dengan pagu saat ini melebihi nilai kontrak baru sebesar {formatRupiah(estimatedDirectCost - proposedContractValue)}. RO yang dipilih harus diturunkan atau dinonaktifkan oleh DPM pemilik; persetujuan akhir hanya dapat dilakukan jika Direct Cost memenuhi kontrak baru dan tetap menutup realisasi serta dana yang sudah terikat.</p>}
              <p className={`rounded-md px-3 py-2 text-xs ${proposedJobAllocation === proposedContractValue ? "bg-emerald-100/70 text-emerald-800" : "bg-amber-100/70 text-amber-900"}`}>
                {proposedJobAllocation === proposedContractValue ? "Alokasi Job seimbang dengan nilai kontrak yang diajukan." : `Selisih alokasi Job ${formatRupiah(Math.abs(proposedContractValue - proposedJobAllocation))}; sesuaikan nilai Job sebelum mengirim revisi.`}
                {contractValueChanged ? " Kuota termin akan dihitung ulang setelah persetujuan akhir." : " Nilai kontrak belum berubah."}
              </p>
            </section>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">RO aktif yang pagunya akan diubah</legend>
              {ros.map((ro) => {
                const owner = (project.unit_terlibat ?? []).find((unit) => unit.id === ro.id_unit_koordinator)?.nama_unit;
                return <label key={ro.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${selectedRoIds.includes(ro.id) ? "border-sky-300 bg-sky-50/70" : "hover:bg-muted/30"}`}>
                  <input type="checkbox" checked={selectedRoIds.includes(ro.id)} onChange={() => toggleRo(ro.id)} className="mt-1 accent-sky-700" />
                  <span className="min-w-0 flex-1"><strong className="block text-sm">{roTitle(ro)}</strong><span className="block text-xs text-muted-foreground">{ro.nomor_job ? `Job ${ro.nomor_job} · ` : ""}{owner ?? "DPM tidak diketahui"}</span><span className="block text-xs text-muted-foreground">Pagu aktif {formatRupiah(Number(ro.plafon ?? 0))}{ro.can_revise_active ? " · DPM Anda" : ""}</span></span>
                </label>;
              })}
            </fieldset>
            <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/30 p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="text-sm font-semibold">Job dan alokasi Job</h3><p className="mt-1 text-xs text-muted-foreground">Ubah alokasi Job yang terdampak atau tambahkan Job baru. Total alokasi wajib sama dengan nilai kontrak setelah revisi.</p></div>
                <Button type="button" size="sm" variant="outline" onClick={() => setJobDrafts((current) => [...current, newJobDraft(projectUnits[0]?.id ?? "")])}><Plus className="size-4" /> Tambah Job</Button>
              </div>
              {jobDrafts.length === 0 ? <p className="rounded-lg border border-dashed bg-background px-3 py-2.5 text-xs text-muted-foreground">Belum ada Job pada proyek ini. Tambahkan Job sebelum membuat RO baru.</p> : <div className="space-y-3">
                {jobDrafts.map((job, index) => {
                  const original = job.job_proyek_id ? project.job_list?.find((item) => item.id === job.job_proyek_id) : null;
                  const changed = job.isNew || Boolean(original && (job.nama_job.trim() !== (original.nama_job ?? "") || job.kategori_job !== (original.kategori_job ?? "") || job.ada_sampel !== (original.ada_sampel ?? null) || job.jenis_bukti_hasil !== (original.jenis_bukti_hasil ?? null) || Number(job.nilai_alokasi) !== Number(original.nilai_alokasi ?? 0)));
                  return <div key={job.key} className={`space-y-3 rounded-lg border bg-background p-3 ${changed ? "border-violet-300" : "border-border"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><p className="text-sm font-semibold">{job.isNew ? `Job baru ${String(index + 1).padStart(2, "0")}` : `Job ${original?.nomor_job ?? ""}`}</p><StatusBadge status={changed ? "warn" : "neutral"}>{job.isNew ? "Job baru" : changed ? "Akan direvisi" : "Saat ini"}</StatusBadge></div>{job.isNew && <Button type="button" size="sm" variant="ghost" className="text-rose-700 hover:text-rose-800" onClick={() => { setJobDrafts((current) => current.filter((item) => item.key !== job.key)); setNewRos((current) => current.filter((item) => item.job_source_key !== job.key)); }}><Trash2 className="size-4" /> Hapus Job</Button>}</div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Nama Job *<input value={job.nama_job} onChange={(event) => updateJobDraft(job.key, { nama_job: event.target.value })} maxLength={200} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal" placeholder="Nama pekerjaan" /></label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Kategori Job *<FilterCombobox options={jobCategories.map((item) => ({ value: item.value, label: item.label }))} value={job.kategori_job} onValueChange={(value) => updateJobDraft(job.key, { kategori_job: value, ada_sampel: null, jenis_bukti_hasil: null })} label="Pilih kategori" invalid={!job.kategori_job} /></label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Nilai alokasi Job *<MoneyInput value={job.nilai_alokasi} onValueChange={(value) => updateJobDraft(job.key, { nilai_alokasi: value })} placeholder="0" aria-invalid={!job.nilai_alokasi || Number(job.nilai_alokasi) <= 0} /></label>
                      {job.isNew ? <label className="grid min-w-0 gap-1.5 text-xs font-medium">DPM pemilik Job *<FilterCombobox options={projectUnits.map((unit) => ({ value: unit.id, label: `${unit.kode_unit ?? ""} — ${unit.nama_unit ?? "Unit kerja"}` }))} value={job.unit_pemilik_id} onValueChange={(value) => updateJobDraft(job.key, { unit_pemilik_id: value })} label="Pilih DPM" invalid={!job.unit_pemilik_id} /></label> : <div className="grid min-w-0 gap-1.5 text-xs font-medium">DPM pemilik Job<div className="flex h-10 items-center rounded-md border bg-muted/30 px-3 text-sm font-normal">{original?.unit_pemilik?.nama_unit ?? "DPM tidak tersedia"}</div></div>}
                    </div>
                    <JobWorkflowFields category={job.kategori_job} sample={job.ada_sampel} output={job.jenis_bukti_hasil} onSampleChange={(value) => updateJobDraft(job.key, { ada_sampel: value, jenis_bukti_hasil: inferJobOutput(job.kategori_job, value) })} onOutputChange={(value) => updateJobDraft(job.key, { jenis_bukti_hasil: value, ada_sampel: job.kategori_job === "SPECIAL_CASE" ? sampleForJobOutput(job.kategori_job, value) ?? null : job.ada_sampel })} />
                  </div>;
                })}
              </div>}
              <div className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm ${proposedJobAllocation === proposedContractValue ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
                <span>Total alokasi Job setelah revisi</span><strong>{formatRupiah(proposedJobAllocation)} <span className="font-normal">/ {formatRupiah(proposedContractValue)}</span></strong>
                <span className="w-full text-xs">{proposedJobAllocation === proposedContractValue ? "Pembagian nilai kontrak seimbang." : `Selisih ${formatRupiah(Math.abs(proposedContractValue - proposedJobAllocation))} ${proposedJobAllocation < proposedContractValue ? "belum dialokasikan" : "melebihi nilai kontrak"}.`}</span>
              </div>
            </section>
            <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/40 p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="text-sm font-semibold">Tambahkan RO baru (opsional)</h3><p className="mt-1 text-xs text-muted-foreground">Tautkan RO baru ke Job yang sudah ada atau Job baru di atas. DPM pemilik Job mengonfirmasi sebelum RO dibuat setelah persetujuan akhir.</p></div>
                <Button type="button" size="sm" variant="outline" onClick={() => setNewRos((current) => [...current, newRoDraft()])}><Plus className="size-4" /> Tambah RO</Button>
              </div>
              {newRos.length === 0 ? <p className="rounded-lg border border-dashed bg-background px-3 py-2.5 text-xs text-muted-foreground">Belum ada RO baru dalam paket ini.</p> : <div className="space-y-3">
                {newRos.map((item, index) => {
                  const job = jobDrafts.find((candidate) => candidate.key === item.job_source_key);
                  const originalJob = job?.job_proyek_id ? project.job_list?.find((candidate) => candidate.id === job.job_proyek_id) : null;
                  const ownerId = job?.unit_pemilik_id ?? "";
                  const collaborators = projectUnits.filter((unit) => unit.id !== ownerId);
                  return <div key={item.key} className="space-y-3 rounded-lg border bg-background p-3">
                    <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Usulan RO {String(index + 1).padStart(2, "0")}</p><Button type="button" size="sm" variant="ghost" className="text-rose-700 hover:text-rose-800" onClick={() => setNewRos((current) => current.filter((row) => row.key !== item.key))}><Trash2 className="size-4" /> Hapus</Button></div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Job sumber *
                        <FilterCombobox options={revisionJobOptions} value={item.job_source_key} onValueChange={(value) => updateNewRo(item.key, { job_source_key: value, unit_kolaborasi_ids: [] })} label="Pilih Job" invalid={!item.job_source_key} />
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">MAK belanja *
                        {maksLoading ? (
                          <span className="flex h-10 items-center gap-2 rounded-lg border bg-background px-3 text-xs font-normal text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat daftar MAK belanja...</span>
                        ) : maksError ? (
                          <span className="flex h-10 items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-normal text-amber-900"><span>Daftar MAK belum dapat dimuat.</span><Button type="button" size="sm" variant="outline" onClick={reloadMaks}>Coba lagi</Button></span>
                        ) : makOptions.length ? (
                          <FilterCombobox options={makOptions} value={item.mak_id} onValueChange={(value) => updateNewRo(item.key, { mak_id: value })} label="Pilih MAK" invalid={!item.mak_id} />
                        ) : (
                          <span className="flex h-10 items-center rounded-lg border border-dashed bg-background px-3 text-xs font-normal text-muted-foreground">Belum ada MAK belanja aktif.</span>
                        )}
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Plafon RO yang diusulkan *
                        <MoneyInput value={item.plafon} onValueChange={(value) => updateNewRo(item.key, { plafon: value })} placeholder="0" aria-invalid={!item.plafon || Number(item.plafon) <= 0} />
                      </label>
                    </div>
                    <div className="rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">Job: <strong className="text-foreground">{job?.isNew ? `Job baru · ${job.nama_job || "Belum diberi nama"}` : `${originalJob?.nomor_job ?? "Job"} · ${job?.nama_job ?? ""}`}</strong> · DPM pemilik: <strong className="text-foreground">{projectUnits.find((unit) => unit.id === ownerId)?.nama_unit ?? "Pilih Job untuk melihat DPM pemilik"}</strong></div>
                    {ownerId && collaborators.length > 0 && <fieldset className="space-y-2">
                      <legend className="text-xs font-medium">Unit kolaborasi (opsional)</legend>
                      <div className="grid gap-2 sm:grid-cols-2">{collaborators.map((unit) => <label key={unit.id} className="flex min-w-0 items-start gap-2 rounded-md border px-2.5 py-2 text-xs">
                        <input type="checkbox" className="mt-0.5 accent-sky-700" checked={item.unit_kolaborasi_ids.includes(unit.id)} onChange={(event) => updateNewRo(item.key, { unit_kolaborasi_ids: event.target.checked ? [...item.unit_kolaborasi_ids, unit.id] : item.unit_kolaborasi_ids.filter((id) => id !== unit.id) })} />
                        <span className="min-w-0">{unit.nama_unit ?? unit.kode_unit ?? unit.id}</span>
                      </label>)}</div>
                    </fieldset>}
                  </div>;
                })}
              </div>}
            </section>
            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Perkiraan dampak keuangan proyek</h3><p className="mt-1 text-xs text-muted-foreground">Perkiraan ini memakai plafon RO aktif saat ini ditambah RO baru. Perubahan plafon RO terpilih dikonfirmasi DPM setelah paket dibuat.</p></div><span className="text-xs text-muted-foreground">Nilai kontrak diajukan {formatRupiah(proposedContractValue)}</span></div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Direct Cost aktif</p><p className="mt-1 font-semibold">{formatRupiah(activeDirectCost)}</p></div>
                <div className="rounded-lg border bg-background p-3"><p className="text-xs text-muted-foreground">Tambahan RO baru</p><p className="mt-1 font-semibold text-sky-800">{formatRupiah(newRoDirectCost)}</p></div>
                <div className={`rounded-lg border p-3 ${proposedMargin >= 0 ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"}`}><p className="text-xs text-muted-foreground">Estimasi margin proyek</p><p className={`mt-1 font-semibold ${proposedMargin >= 0 ? "text-emerald-800" : "text-rose-800"}`}>{formatRupiah(proposedMargin)}</p></div>
              </div>
              <div className="mt-3 rounded-lg border bg-background px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">Arus tagihan saat ini · tidak berubah oleh usulan pagu</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <div><p className="text-[11px] text-muted-foreground">Invoice diterbitkan</p><p className="text-sm font-semibold">{formatRupiah(projectCashSnapshot.invoiced)}</p></div>
                  <div><p className="text-[11px] text-muted-foreground">Penerimaan tercatat</p><p className="text-sm font-semibold text-emerald-800">{formatRupiah(projectCashSnapshot.received)}</p></div>
                  <div><p className="text-[11px] text-muted-foreground">Piutang berjalan</p><p className="text-sm font-semibold text-amber-800">{formatRupiah(projectCashSnapshot.receivable)}</p></div>
                </div>
              </div>
            </section>
            <section className="space-y-2 rounded-xl border p-3 sm:p-4">
              <label className="grid gap-1.5 text-sm font-medium">Perpanjang tanggal akhir kontrak (opsional)
                <input type="date" min={currentEndDate || undefined} value={contractEndDate} onChange={(event) => setContractEndDate(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal" />
              </label>
              <p className="text-xs text-muted-foreground">Tanggal akhir baru harus melewati tanggal kontrak saat ini. Perubahan berlaku bersama paket setelah persetujuan Pimpinan.</p>
            </section>
            <label className="grid gap-1.5 text-sm font-medium">Alasan revisi proyek *
              <textarea rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Jelaskan kebutuhan perubahan pagu, RO baru, atau perpanjangan kontrak" className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
            </label>
            <Alert><AlertDescription>RO lama tidak dihapus. RO yang belum memiliki transaksi, realisasi, atau reservasi aktif dapat diusulkan untuk dinonaktifkan dengan pagu Rp0. Pagu RO lain harus menutup realisasi dan reservasi; seluruh perubahan diterapkan setelah persetujuan akhir.</AlertDescription></Alert>
            {requestError && <Alert variant="destructive"><AlertDescription>{requestError}</AlertDescription></Alert>}
          </div>
          <DialogFooter className="shrink-0 border-t bg-background px-5 py-3"><Button variant="outline" disabled={requestMutation.isPending} onClick={() => setRequestOpen(false)}>Batal</Button><Button disabled={requestMutation.isPending} onClick={submitRequest}>{requestMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <FileClock className="size-4" />} Buat paket revisi</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !submitRoMutation.isPending) { setEditing(null); setDeactivateRo(false); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Kirim revisi RO</DialogTitle><DialogDescription>Hanya DPM pemilik RO ini yang dapat mengirim nilai usulan.</DialogDescription></DialogHeader>
          {editing && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="font-medium">{roTitle(editing.detail.ro)}</p><p className="mt-1 text-muted-foreground">Pagu saat ini: {formatRupiah(Number(editing.detail.plafon_sebelum))}</p></div>
            <label className="grid gap-1.5 text-sm font-medium">Pagu RO setelah revisi *<MoneyInput value={newCap} onValueChange={setNewCap} placeholder="0" disabled={deactivateRo} /></label>
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-sm">
              <input type="checkbox" checked={deactivateRo} onChange={(event) => { const checked = event.target.checked; setDeactivateRo(checked); setNewCap(checked ? "0" : String(editing.detail.plafon_sebelum)); }} className="mt-0.5 accent-rose-700" />
              <span><strong className="block text-rose-900">Usulkan menonaktifkan RO</strong><span className="mt-0.5 block text-xs text-rose-800">Hanya bisa diterapkan jika RO belum memiliki transaksi ledger, realisasi, atau reservasi aktif. Backend akan memeriksa syarat ini saat pengajuan dikirim.</span></span>
            </label>
            <Alert><AlertDescription>{deactivateRo ? "RO diusulkan menjadi nonaktif dengan pagu Rp0. Jika sudah ada transaksi atau dana terikat, sistem akan menolak perubahan." : "Pagu dapat diturunkan atau dinaikkan. Nilainya harus tetap menutup realisasi dan reservasi aktif."} Paket diteruskan ke pemeriksaan setelah semua DPM pemilik mengirim usulannya.</AlertDescription></Alert>
            {editError && <Alert variant="destructive"><AlertDescription>{editError}</AlertDescription></Alert>}
          </div>}
          <DialogFooter><Button variant="outline" disabled={submitRoMutation.isPending} onClick={() => { setEditing(null); setDeactivateRo(false); }}>Batal</Button><Button disabled={submitRoMutation.isPending} onClick={submitRoProposal}>{submitRoMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} {deactivateRo ? "Kirim usulan penonaktifan" : "Kirim nilai RO"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editingNew !== null} onOpenChange={(open) => { if (!open && !submitNewRoMutation.isPending) setEditingNew(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Konfirmasi usulan RO baru</DialogTitle><DialogDescription>Periksa Job, MAK, dan DPM pemilik. RO belum aktif dan baru dibuat setelah seluruh persetujuan paket selesai.</DialogDescription></DialogHeader>
          {editingNew && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="font-medium">{editingNew.detail.job_proyek?.nomor_job} · {editingNew.detail.job_proyek?.nama_job}</p><p className="mt-1 text-muted-foreground">{editingNew.detail.mak?.kode_mak} · {editingNew.detail.mak?.nama_mak}</p><p className="mt-1 text-xs text-muted-foreground">DPM pemilik: {editingNew.detail.unit_koordinator?.nama_unit}</p></div>
            <label className="grid gap-1.5 text-sm font-medium">Plafon RO baru *<MoneyInput value={newCap} onValueChange={setNewCap} placeholder="0" /></label>
            <Alert><AlertDescription>Pastikan pagu masih berada dalam sisa alokasi Job. Sistem memeriksa ulang keseimbangan Job dan proyek sebelum RO dibuat.</AlertDescription></Alert>
            {editError && <Alert variant="destructive"><AlertDescription>{editError}</AlertDescription></Alert>}
          </div>}
          <DialogFooter><Button variant="outline" disabled={submitNewRoMutation.isPending} onClick={() => setEditingNew(null)}>Batal</Button><Button disabled={submitNewRoMutation.isPending} onClick={submitNewRoProposal}>{submitNewRoMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Konfirmasi usulan</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editingJob !== null} onOpenChange={(open) => { if (!open && !submitJobMutation.isPending) setEditingJob(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Konfirmasi Job dan alokasinya</DialogTitle><DialogDescription>Periksa usulan Job milik DPM Anda. Perubahan baru diterapkan setelah seluruh paket disetujui.</DialogDescription></DialogHeader>
          {editingJob && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="font-medium">{editingJob.detail.is_baru ? "Job baru" : `Job ${editingJob.detail.job_proyek?.nomor_job ?? ""}`}</p><p className="mt-1 text-muted-foreground">DPM pemilik: {editingJob.detail.unit_pemilik?.nama_unit ?? "DPM tidak tersedia"}</p><p className="mt-1 text-muted-foreground">Alokasi sebelum: {editingJob.detail.is_baru ? "—" : formatRupiah(Number(editingJob.detail.nilai_alokasi_sebelum ?? 0))}</p></div>
            <label className="grid gap-1.5 text-sm font-medium">Nama Job *<input value={jobEditForm.nama_job} onChange={(event) => setJobEditForm((current) => ({ ...current, nama_job: event.target.value }))} maxLength={200} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal" /></label>
            <label className="grid gap-1.5 text-sm font-medium">Kategori Job *<FilterCombobox options={jobCategories.map((item) => ({ value: item.value, label: item.label }))} value={jobEditForm.kategori_job} onValueChange={(value) => setJobEditForm((current) => ({ ...current, kategori_job: value, ada_sampel: null, jenis_bukti_hasil: null }))} label="Pilih kategori" /></label>
            <JobWorkflowFields category={jobEditForm.kategori_job} sample={jobEditForm.ada_sampel} output={jobEditForm.jenis_bukti_hasil} onSampleChange={(value) => setJobEditForm((current) => ({ ...current, ada_sampel: value, jenis_bukti_hasil: inferJobOutput(current.kategori_job, value) }))} onOutputChange={(value) => setJobEditForm((current) => ({ ...current, jenis_bukti_hasil: value, ada_sampel: current.kategori_job === "SPECIAL_CASE" ? sampleForJobOutput(current.kategori_job, value) ?? null : current.ada_sampel }))} />
            <label className="grid gap-1.5 text-sm font-medium">Nilai alokasi Job *<MoneyInput value={jobEditForm.nilai_alokasi} onValueChange={(value) => setJobEditForm((current) => ({ ...current, nilai_alokasi: value }))} placeholder="0" /></label>
            <Alert><AlertDescription>Total plafon RO pada Job tidak boleh melebihi alokasi yang disetujui. Pembagian seluruh Job juga harus tetap sama dengan nilai kontrak.</AlertDescription></Alert>
            {editError && <Alert variant="destructive"><AlertDescription>{editError}</AlertDescription></Alert>}
          </div>}
          <DialogFooter><Button variant="outline" disabled={submitJobMutation.isPending} onClick={() => setEditingJob(null)}>Batal</Button><Button disabled={submitJobMutation.isPending} onClick={submitJobProposal}>{submitJobMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Konfirmasi Job</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewing !== null} onOpenChange={(open) => { if (!open && !reviewMutation.isPending) setReviewing(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Tinjau paket revisi proyek</DialogTitle><DialogDescription>Periksa alasan serta perubahan Job, RO, dan masa kontrak. Penolakan atau persetujuan berlaku untuk satu paket.</DialogDescription></DialogHeader>
          {reviewing && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3"><p className="text-sm font-semibold">Paket revisi #{reviewing.revision.nomor_revisi}</p><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{reviewing.revision.alasan}</p>
              {reviewing.revision.nilai_kontrak_diajukan != null && <div className="mt-3 grid gap-2 rounded-md border border-sky-200 bg-sky-50/70 p-3 text-sm sm:grid-cols-[1fr_auto_1fr] sm:items-center"><span><span className="block text-xs text-muted-foreground">Nilai kontrak saat ini</span><strong>{formatRupiah(Number(reviewing.revision.nilai_kontrak_sebelum ?? 0))}</strong></span><span className="text-center text-muted-foreground">→</span><span><span className="block text-xs text-muted-foreground">Nilai kontrak diajukan</span><strong className="text-sky-900">{formatRupiah(Number(reviewing.revision.nilai_kontrak_diajukan))}</strong></span></div>}
              <div className="mt-3 divide-y rounded-md border bg-background">{reviewing.revision.ro_revisi_list.map((detail) => <div key={detail.id} className="grid gap-1 p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><span className="min-w-0"><strong className="block">{roTitle(detail.ro)}</strong><span className="text-xs text-muted-foreground">{detail.ro.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}</span>{detail.nonaktifkan && <span className="mt-1 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-800">Diusulkan nonaktif</span>}</span><span className="font-medium">{formatRupiah(Number(detail.plafon_sebelum))} <span className="text-muted-foreground">→</span> {detail.nonaktifkan ? <span className="text-rose-800">Dinonaktifkan · Rp0</span> : formatRupiah(Number(detail.plafon_diajukan))}</span></div>)}</div>
              {reviewing.revision.job_revisi_list?.length ? <div className="mt-3 rounded-md border bg-background"><p className="border-b px-3 py-2 text-xs font-semibold">Job dan alokasi Job</p>{reviewing.revision.job_revisi_list.map((detail) => <div key={detail.id} className="grid gap-1 border-b p-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><span className="min-w-0"><strong className="block">{detail.is_baru ? "Job baru" : `Job ${detail.job_proyek?.nomor_job ?? ""}`} · {detail.nama_job_diajukan}</strong><span className="text-xs text-muted-foreground">{detail.unit_pemilik?.nama_unit ?? "DPM tidak tersedia"} · {jobCategories.find((item) => item.value === detail.kategori_job_diajukan)?.label ?? humanizeStatus(detail.kategori_job_diajukan)}</span></span><span className="font-medium">{detail.is_baru ? "—" : formatRupiah(Number(detail.nilai_alokasi_sebelum ?? 0))} <span className="text-muted-foreground">→</span> {formatRupiah(Number(detail.nilai_alokasi_diajukan))}</span></div>)}</div> : null}
              {reviewing.revision.ro_baru_list.length > 0 && <div className="mt-3 rounded-md border bg-background"><p className="border-b px-3 py-2 text-xs font-semibold">RO baru yang diusulkan</p>{reviewing.revision.ro_baru_list.map((detail) => <div key={detail.id} className="grid gap-1 border-b p-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><span className="min-w-0"><strong className="block">{detail.job_proyek?.nomor_job} · {detail.mak?.kode_mak} {detail.mak?.nama_mak}</strong><span className="text-xs text-muted-foreground">{detail.job_proyek?.nama_job} · {detail.unit_koordinator?.nama_unit}</span></span><span className="font-medium">{formatRupiah(Number(detail.plafon_diajukan))}</span></div>)}</div>}
              {reviewing.revision.berakhir_kontrak_diajukan && <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm"><strong>Perpanjangan kontrak: </strong>{reviewing.revision.berakhir_kontrak_sebelum ? formatDate(reviewing.revision.berakhir_kontrak_sebelum) : "—"} <span className="text-muted-foreground">→</span> {formatDate(reviewing.revision.berakhir_kontrak_diajukan)}</div>}
              {reviewing.revision.file_notulen && <div className="mt-3"><DocumentLinks documents={[{ label: "Notulen rapat revisi", path: reviewing.revision.file_notulen }]} columns={1} /></div>}
            </div>
            <section className="rounded-lg border border-sky-200 bg-sky-50/50 p-3">
              <h3 className="text-sm font-semibold">Dampak pagu dan posisi tagihan</h3>
              <p className="mt-1 text-xs text-muted-foreground">Direct Cost dihitung dari pagu RO setelah usulan. Penerimaan dan piutang adalah posisi tagihan saat ini; keduanya tidak berubah hanya karena revisi pagu.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-md border bg-background p-2.5"><p className="text-xs text-muted-foreground">Direct Cost setelah revisi</p><p className="mt-1 text-sm font-semibold">{formatRupiah(reviewDirectCost)}</p></div>
                <div className={`rounded-md border p-2.5 ${reviewMargin >= 0 ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}><p className="text-xs text-muted-foreground">Margin setelah revisi</p><p className={`mt-1 text-sm font-semibold ${reviewMargin >= 0 ? "text-emerald-800" : "text-rose-800"}`}>{formatRupiah(reviewMargin)}</p></div>
                <div className="rounded-md border bg-background p-2.5"><p className="text-xs text-muted-foreground">Penerimaan tercatat · piutang</p><p className="mt-1 text-sm font-semibold text-emerald-800">{formatRupiah(projectCashSnapshot.received)}</p><p className="text-xs text-amber-800">Piutang {formatRupiah(projectCashSnapshot.receivable)}</p></div>
              </div>
            </section>
            <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-semibold">Keputusan</legend>
              <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 ${approved ? "border-emerald-300 bg-emerald-50/70" : "hover:bg-muted/40"}`}><input type="radio" name="active-project-revision-decision" checked={approved} onChange={() => setApproved(true)} className="mt-0.5 accent-emerald-700" /><span><strong className="block text-sm">Setujui tahap ini</strong><span className="text-xs text-muted-foreground">Teruskan paket ke tahap berikutnya.</span></span></label>
              <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 ${!approved ? "border-rose-300 bg-rose-50/70" : "hover:bg-muted/40"}`}><input type="radio" name="active-project-revision-decision" checked={!approved} onChange={() => setApproved(false)} className="mt-0.5 accent-rose-700" /><span><strong className="block text-sm">Tolak paket revisi</strong><span className="text-xs text-muted-foreground">Semua pagu RO tetap.</span></span></label>
            </fieldset>
            <label className="grid gap-1.5 text-sm font-medium">Catatan pemeriksa{!approved && <span className="text-destructive"> · wajib saat menolak</span>}<textarea rows={3} maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder={approved ? "Catatan tambahan (opsional)" : "Tuliskan alasan penolakan"} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></label>
            {reviewError && <Alert variant="destructive"><AlertDescription>{reviewError}</AlertDescription></Alert>}
          </div>}
          <DialogFooter><Button variant="outline" disabled={reviewMutation.isPending} onClick={() => setReviewing(null)}>Batal</Button><Button disabled={reviewMutation.isPending} onClick={submitReview}>{reviewMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : approved ? <Check className="size-4" /> : <X className="size-4" />}{approved ? "Setujui & teruskan" : "Tolak paket"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={uploading !== null} onOpenChange={(open) => { if (!open && !minutesMutation.isPending) setUploading(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Unggah notulen revisi proyek</DialogTitle><DialogDescription>Notulen rapat menjadi dokumen pendukung untuk seluruh RO dalam paket ini.</DialogDescription></DialogHeader>
          {uploading && <div className="space-y-3"><div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="font-medium">Paket revisi proyek #{uploading.nomor_revisi}</p><p className="text-muted-foreground">{uploading.ro_revisi_list.length + uploading.ro_baru_list.length} RO terdampak{uploading.berakhir_kontrak_diajukan ? " · perpanjangan kontrak" : ""}</p></div><DocumentUploadField label="Notulen revisi (PDF/DOC)" accept=".pdf,.doc,.docx" value={minutesFile} onChange={setMinutesFile} /><p className="text-xs text-muted-foreground">Pastikan dokumen memuat keputusan rapat dan perubahan yang disepakati.</p>{minutesError && <Alert variant="destructive"><AlertDescription>{minutesError}</AlertDescription></Alert>}</div>}
          <DialogFooter><Button variant="outline" disabled={minutesMutation.isPending} onClick={() => setUploading(null)}>Batal</Button><Button disabled={!minutesFile || minutesMutation.isPending} onClick={submitMinutes}>{minutesMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} Unggah notulen</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
