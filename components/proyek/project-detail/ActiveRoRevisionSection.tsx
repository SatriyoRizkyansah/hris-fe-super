"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock3, FileClock, LoaderCircle, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiErrorMessage, type ApiEnvelope, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatDate, formatRupiah, humanizeStatus } from "@/lib/hris/format";
import type { ActiveRoRevisionDetailRow, ActiveRoRevisionNewRoRow, ActiveRoRevisionRow, ProjectDetail } from "./types";

type ReviewStage = "layanan" | "umum" | "pimpinan";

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
type AccountOption = { id: string; nama_bank?: string; nama_rekening?: string; nomor_rekening?: string };
type NewRoDraft = { key: string; job_proyek_id: string; mak_id: string; rekening_id: string; plafon: string; unit_kolaborasi_ids: string[] };

const newRoDraft = (): NewRoDraft => ({ key: `${Date.now()}-${Math.random()}`, job_proyek_id: "", mak_id: "", rekening_id: "", plafon: "", unit_kolaborasi_ids: [] });

function roTitle(ro: { mak?: { kode_mak?: string; nama_mak?: string } | null; kode_ro?: string; nama_ro?: string }) {
  return [ro.mak?.kode_mak, ro.mak?.nama_mak ?? ro.nama_ro ?? ro.kode_ro].filter(Boolean).join(" · ");
}

export function ActiveRoRevisionSection({ project, isLayanan, isUmum, isPimpinan, isDpm, isSuperAdmin, units, maks, accounts, onChanged }: {
  project: ProjectDetail;
  isLayanan: boolean;
  isUmum: boolean;
  isPimpinan: boolean;
  isDpm: boolean;
  isSuperAdmin: boolean;
  units: UnitOption[];
  maks: MakOption[];
  accounts: AccountOption[];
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
  const jobOptions = (project.job_list ?? []).filter((job) => job.unit_pemilik_id).map((job) => ({
    value: job.id,
    label: `${job.nomor_job} · ${job.nama_job ?? "Job tanpa nama"}`,
    badges: [job.unit_pemilik?.nama_unit ?? "DPM pemilik Job"],
  }));
  const makOptions = maks.map((mak) => ({ value: mak.id, label: [mak.kode_mak, mak.nama_mak].filter(Boolean).join(" · ") }));
  const accountOptions = accounts.map((account) => ({ value: account.id, label: [account.nama_bank, account.nama_rekening, account.nomor_rekening].filter(Boolean).join(" · ") }));
  const currentEndDate = String(project.berakhir_kontrak ?? "").slice(0, 10);

  function updateNewRo(key: string, changes: Partial<NewRoDraft>) {
    setNewRos((current) => current.map((item) => item.key === key ? { ...item, ...changes } : item));
  }

  const [requestOpen, setRequestOpen] = useState(false);
  const [selectedRoIds, setSelectedRoIds] = useState<string[]>([]);
  const [newRos, setNewRos] = useState<NewRoDraft[]>([]);
  const [contractEndDate, setContractEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [requestError, setRequestError] = useState("");
  const [editing, setEditing] = useState<{ revision: ActiveRoRevisionRow; detail: ActiveRoRevisionDetailRow } | null>(null);
  const [editingNew, setEditingNew] = useState<{ revision: ActiveRoRevisionRow; detail: ActiveRoRevisionNewRoRow } | null>(null);
  const [newCap, setNewCap] = useState("");
  const [editError, setEditError] = useState("");
  const [reviewing, setReviewing] = useState<{ revision: ActiveRoRevisionRow; stage: ReviewStage } | null>(null);
  const [approved, setApproved] = useState(true);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [uploading, setUploading] = useState<ActiveRoRevisionRow | null>(null);
  const [minutesFile, setMinutesFile] = useState<File | null>(null);
  const [minutesError, setMinutesError] = useState("");

  const requestMutation = use_mutation<ApiEnvelope<unknown>, Error, { roIds: string[]; newRos: NewRoDraft[]; contractEndDate: string; alasan: string }>({
    tag: "masterProyek",
    method: "active-ro-revision-create",
    mutationFn: async ({ roIds, newRos, contractEndDate, alasan }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif`, {
        method: "POST",
        body: JSON.stringify({
          ro_ids: roIds,
          ro_baru: newRos.map((item) => ({
            job_proyek_id: item.job_proyek_id,
            unit_koordinator_id: project.job_list?.find((job) => job.id === item.job_proyek_id)?.unit_pemilik_id,
            mak_id: item.mak_id,
            rekening_id: item.rekening_id || undefined,
            plafon_diajukan: Number(item.plafon),
            unit_kolaborasi_ids: item.unit_kolaborasi_ids,
          })),
          berakhir_kontrak_baru: contractEndDate || undefined,
          alasan,
        }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setRequestOpen(false);
      setSelectedRoIds([]);
      setNewRos([]);
      setContractEndDate("");
      setReason("");
      await onChanged();
    },
  });

  const submitRoMutation = use_mutation<ApiEnvelope<unknown>, Error, { revision: ActiveRoRevisionRow; detail: ActiveRoRevisionDetailRow; plafon: number }>({
    tag: "masterProyek",
    method: "active-ro-revision-submit-dpm",
    mutationFn: async ({ revision, detail, plafon }) => {
      setBrowserToken();
      return requestHrisApi<ApiEnvelope<unknown>>(`/api/proyek/${project.id}/revisi-ro-aktif/${revision.id}/ro/${detail.ro_id}`, {
        method: "PATCH",
        body: JSON.stringify({ plafon_baru: plafon }),
      });
    },
    successMessage: (response) => response.message,
    onSuccess: async () => {
      setEditing(null);
      setNewCap("");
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
    const validNewRos = newRos.filter((item) => item.job_proyek_id && item.mak_id && Number(item.plafon) > 0);
    if (newRos.some((item) => !item.job_proyek_id || !item.mak_id || !Number.isSafeInteger(Number(item.plafon)) || Number(item.plafon) <= 0)) {
      setRequestError("Lengkapi Job, MAK, dan plafon untuk setiap RO baru atau hapus baris yang belum diisi.");
      return;
    }
    if (!selectedRoIds.length && !validNewRos.length && !contractEndDate) {
      setRequestError("Pilih RO yang diubah, tambahkan RO baru, atau isi tanggal akhir kontrak baru.");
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
    void requestMutation.mutateAsync({ roIds: selectedRoIds, newRos: validNewRos, contractEndDate, alasan: reason.trim() }).catch((error) => {
      setRequestError(apiErrorMessage(error, "Paket revisi belum dapat dibuat."));
    });
  }

  function submitRoProposal() {
    if (!editing) return;
    const amount = Number(newCap);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setEditError("Masukkan pagu RO baru lebih dari Rp0.");
      return;
    }
    setEditError("");
    void submitRoMutation.mutateAsync({ revision: editing.revision, detail: editing.detail, plafon: amount }).catch((error) => {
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

  function openReview(revision: ActiveRoRevisionRow, stage: ReviewStage) {
    setReviewing({ revision, stage });
    setApproved(true);
    setReviewNote("");
    setReviewError("");
  }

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
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-background shadow-sm">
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
          const stage = revision.status === "MENUNGGU_VALIDASI_LAYANAN" ? "layanan" : revision.status === "MENUNGGU_VALIDASI_UMUM" ? "umum" : "pimpinan";
          const canReview = isSuperAdmin || (isLayanan && revision.status === "MENUNGGU_VALIDASI_LAYANAN") || (isUmum && revision.status === "MENUNGGU_VALIDASI_UMUM") || (isPimpinan && revision.status === "MENUNGGU_VALIDASI_PIMPINAN");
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
                  <p className="mt-1 text-xs text-muted-foreground">Diajukan {formatDate(revision.diajukan_pada)} · {details.length + newDetails.length} RO terdampak{revision.berakhir_kontrak_diajukan ? " · perpanjangan kontrak" : ""}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{revision.alasan}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {canReview && <Button size="sm" onClick={() => openReview(revision, stage)}><Check className="size-4" /> Tinjau paket</Button>}
                  {canUpload && <Button size="sm" variant="outline" onClick={() => { setUploading(revision); setMinutesFile(null); setMinutesError(""); }}><Upload className="size-4" /> Unggah notulen</Button>}
                  {PENDING.has(revision.status) && !canReview && !canUpload && <span className="inline-flex items-center gap-1.5 self-center text-xs text-muted-foreground"><Clock3 className="size-3.5" /> Menunggu tahap berikutnya</span>}
                </div>
              </header>

              <div className="divide-y">
                {details.map((detail) => {
                  const ownerCanSubmit = (isSuperAdmin || (isDpm && detail.ro.can_revise_active)) && revision.status === "MENUNGGU_ALOKASI_DPM" && !detail.diajukan_pada;
                  return (
                    <div key={detail.id} className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{roTitle(detail.ro)}</p><span className="text-xs text-muted-foreground">Revisi RO {detail.nomor_revisi_ro}</span></div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{detail.ro.job_proyek?.nomor_job ? `Job ${detail.ro.job_proyek.nomor_job} · ` : ""}{detail.ro.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}</p>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                          <span><span className="text-muted-foreground">Pagu saat ini: </span><strong>{formatRupiah(Number(detail.plafon_sebelum))}</strong></span>
                          <span><span className="text-muted-foreground">Pagu usulan: </span><strong className={detail.diajukan_pada ? "text-sky-800" : "text-muted-foreground"}>{formatRupiah(Number(detail.plafon_diajukan))}</strong></span>
                          {detail.diajukan_pada && <span className="text-xs text-emerald-700">Dikirim {formatDate(detail.diajukan_pada)}</span>}
                        </div>
                        <Link href={`/dashboard/ro/${detail.ro.id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline">Buka detail RO <ArrowUpRight className="size-3" /></Link>
                      </div>
                      {ownerCanSubmit ? (
                        <Button size="sm" variant="outline" onClick={() => { setEditing({ revision, detail }); setNewCap(String(detail.plafon_diajukan)); setEditError(""); }}><ArrowRight className="size-4" /> Isi & kirim revisi</Button>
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
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Ajukan revisi proyek berjalan</DialogTitle><DialogDescription>Gabungkan perubahan pagu RO, usulan RO baru, dan perpanjangan kontrak dalam satu paket. DPM terkait mengonfirmasi sebelum paket diperiksa.</DialogDescription></DialogHeader>
          <div className="space-y-4">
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
            <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/40 p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="text-sm font-semibold">Tambahkan RO baru (opsional)</h3><p className="mt-1 text-xs text-muted-foreground">RO baru diusulkan pada Job yang sudah ada. Pemilik Job mengonfirmasi sebelum RO dibuat setelah persetujuan akhir.</p></div>
                <Button type="button" size="sm" variant="outline" onClick={() => setNewRos((current) => [...current, newRoDraft()])}><Plus className="size-4" /> Tambah RO</Button>
              </div>
              {newRos.length === 0 ? <p className="rounded-lg border border-dashed bg-background px-3 py-2.5 text-xs text-muted-foreground">Belum ada RO baru dalam paket ini.</p> : <div className="space-y-3">
                {newRos.map((item, index) => {
                  const job = project.job_list?.find((candidate) => candidate.id === item.job_proyek_id);
                  const ownerId = job?.unit_pemilik_id ?? "";
                  const collaborators = projectUnits.filter((unit) => unit.id !== ownerId);
                  return <div key={item.key} className="space-y-3 rounded-lg border bg-background p-3">
                    <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Usulan RO {String(index + 1).padStart(2, "0")}</p><Button type="button" size="sm" variant="ghost" className="text-rose-700 hover:text-rose-800" onClick={() => setNewRos((current) => current.filter((row) => row.key !== item.key))}><Trash2 className="size-4" /> Hapus</Button></div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Job sumber *
                        <FilterCombobox options={jobOptions} value={item.job_proyek_id} onValueChange={(value) => updateNewRo(item.key, { job_proyek_id: value, unit_kolaborasi_ids: [] })} label="Pilih Job" invalid={!item.job_proyek_id} />
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">MAK belanja *
                        <FilterCombobox options={makOptions} value={item.mak_id} onValueChange={(value) => updateNewRo(item.key, { mak_id: value })} label="Pilih MAK" invalid={!item.mak_id} />
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Rekening tujuan
                        <FilterCombobox options={accountOptions} value={item.rekening_id} onValueChange={(value) => updateNewRo(item.key, { rekening_id: value })} label="Pilih rekening (opsional)" />
                      </label>
                      <label className="grid min-w-0 gap-1.5 text-xs font-medium">Plafon RO yang diusulkan *
                        <MoneyInput value={item.plafon} onValueChange={(value) => updateNewRo(item.key, { plafon: value })} placeholder="0" aria-invalid={!item.plafon || Number(item.plafon) <= 0} />
                      </label>
                    </div>
                    <div className="rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">Pemilik RO: <strong className="text-foreground">{job?.unit_pemilik?.nama_unit ?? "Pilih Job untuk melihat DPM pemilik"}</strong></div>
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
            <section className="space-y-2 rounded-xl border p-3 sm:p-4">
              <label className="grid gap-1.5 text-sm font-medium">Perpanjang tanggal akhir kontrak (opsional)
                <input type="date" min={currentEndDate || undefined} value={contractEndDate} onChange={(event) => setContractEndDate(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal" />
              </label>
              <p className="text-xs text-muted-foreground">Tanggal akhir baru harus melewati tanggal kontrak saat ini. Perubahan berlaku bersama paket setelah persetujuan Pimpinan.</p>
            </section>
            <label className="grid gap-1.5 text-sm font-medium">Alasan revisi proyek *
              <textarea rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Jelaskan kebutuhan perubahan pagu, RO baru, atau perpanjangan kontrak" className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
            </label>
            <Alert><AlertDescription>RO lama tidak dapat dihapus. Pagu tidak boleh turun di bawah realisasi atau reservasi, dan total Direct Cost tiap Job/proyek harus tetap seimbang. Semua perubahan baru berlaku setelah persetujuan akhir.</AlertDescription></Alert>
            {requestError && <Alert variant="destructive"><AlertDescription>{requestError}</AlertDescription></Alert>}
          </div>
          <DialogFooter><Button variant="outline" disabled={requestMutation.isPending} onClick={() => setRequestOpen(false)}>Batal</Button><Button disabled={requestMutation.isPending} onClick={submitRequest}>{requestMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <FileClock className="size-4" />} Buat paket revisi</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !submitRoMutation.isPending) setEditing(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Kirim revisi RO</DialogTitle><DialogDescription>Hanya DPM pemilik RO ini yang dapat mengirim nilai usulan.</DialogDescription></DialogHeader>
          {editing && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="font-medium">{roTitle(editing.detail.ro)}</p><p className="mt-1 text-muted-foreground">Pagu saat ini: {formatRupiah(Number(editing.detail.plafon_sebelum))}</p></div>
            <label className="grid gap-1.5 text-sm font-medium">Pagu RO setelah revisi *<MoneyInput value={newCap} onValueChange={setNewCap} placeholder="0" /></label>
            <Alert><AlertDescription>Nilai harus tetap menutup realisasi dan reservasi aktif. Paket baru diteruskan ke pemeriksaan setelah semua DPM pemilik mengirim usulannya.</AlertDescription></Alert>
            {editError && <Alert variant="destructive"><AlertDescription>{editError}</AlertDescription></Alert>}
          </div>}
          <DialogFooter><Button variant="outline" disabled={submitRoMutation.isPending} onClick={() => setEditing(null)}>Batal</Button><Button disabled={submitRoMutation.isPending} onClick={submitRoProposal}>{submitRoMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Kirim nilai RO</Button></DialogFooter>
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

      <Dialog open={reviewing !== null} onOpenChange={(open) => { if (!open && !reviewMutation.isPending) setReviewing(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Tinjau paket revisi proyek</DialogTitle><DialogDescription>Periksa alasan dan seluruh perubahan RO. Penolakan atau persetujuan berlaku untuk satu paket.</DialogDescription></DialogHeader>
          {reviewing && <div className="space-y-4">
            <div className="rounded-lg border bg-muted/20 p-3"><p className="text-sm font-semibold">Paket revisi #{reviewing.revision.nomor_revisi}</p><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{reviewing.revision.alasan}</p>
              <div className="mt-3 divide-y rounded-md border bg-background">{reviewing.revision.ro_revisi_list.map((detail) => <div key={detail.id} className="grid gap-1 p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><span className="min-w-0"><strong className="block">{roTitle(detail.ro)}</strong><span className="text-xs text-muted-foreground">{detail.ro.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}</span></span><span className="font-medium">{formatRupiah(Number(detail.plafon_sebelum))} <span className="text-muted-foreground">→</span> {formatRupiah(Number(detail.plafon_diajukan))}</span></div>)}</div>
              {reviewing.revision.ro_baru_list.length > 0 && <div className="mt-3 rounded-md border bg-background"><p className="border-b px-3 py-2 text-xs font-semibold">RO baru yang diusulkan</p>{reviewing.revision.ro_baru_list.map((detail) => <div key={detail.id} className="grid gap-1 border-b p-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><span className="min-w-0"><strong className="block">{detail.job_proyek?.nomor_job} · {detail.mak?.kode_mak} {detail.mak?.nama_mak}</strong><span className="text-xs text-muted-foreground">{detail.job_proyek?.nama_job} · {detail.unit_koordinator?.nama_unit}</span></span><span className="font-medium">{formatRupiah(Number(detail.plafon_diajukan))}</span></div>)}</div>}
              {reviewing.revision.berakhir_kontrak_diajukan && <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm"><strong>Perpanjangan kontrak: </strong>{reviewing.revision.berakhir_kontrak_sebelum ? formatDate(reviewing.revision.berakhir_kontrak_sebelum) : "—"} <span className="text-muted-foreground">→</span> {formatDate(reviewing.revision.berakhir_kontrak_diajukan)}</div>}
              {reviewing.revision.file_notulen && <div className="mt-3"><DocumentLinks documents={[{ label: "Notulen rapat revisi", path: reviewing.revision.file_notulen }]} columns={1} /></div>}
            </div>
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
