"use client";

import { useState } from "react";
import { Check, ChevronDown, CircleHelp, FileUp, LoaderCircle, RotateCcw } from "lucide-react";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/modal/Modal";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatDate } from "@/lib/hris/format";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";
import type { ProjectDetail } from "./types";

type Job = NonNullable<ProjectDetail["job_list"]>[number];
type Evidence = NonNullable<Job["bukti_hasil_list"]>[number];
type ReviewStage = "CHECKPOINT" | "L1" | "L2";

const statusLabel: Record<Evidence["status"], string> = {
  MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
  MENUNGGU_L1: "Menunggu review teknis L1",
  MENUNGGU_L2: "Menunggu persetujuan Pimpinan L2",
  FINAL_VERIFIED: "Final verified",
  PERLU_REVISI: "Dikembalikan untuk revisi",
};

const statusTone = (status: Evidence["status"]) =>
  status === "FINAL_VERIFIED" ? "ok" : status === "PERLU_REVISI" ? "danger" : "warn";

const stageLabel: Record<ReviewStage, string> = {
  CHECKPOINT: "Ketua Kelompok",
  L1: "Koordinator · L1",
  L2: "Pimpinan · L2",
};

export function ProjectJobEvidenceSection({
  project,
  onChanged,
}: {
  project: ProjectDetail;
  onChanged: () => Promise<void>;
}) {
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [reportDates, setReportDates] = useState<Record<string, string>>({});
  const [uploadNotes, setUploadNotes] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [workingJob, setWorkingJob] = useState<string | null>(null);
  const [submissionJobId, setSubmissionJobId] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (!project.pakai_alokasi_job_termin) return null;
  const jobs = project.job_list ?? [];
  if (!jobs.length) return null;
  const jobsWithDocuments = jobs.filter((job) => (job.bukti_hasil_list ?? []).length > 0).length;
  const jobsFinalVerified = jobs.filter((job) => job.bukti_hasil_list?.[0]?.status === "FINAL_VERIFIED").length;
  const submissionJob = jobs.find((job) => job.id === submissionJobId) ?? null;
  const submissionBusy = Boolean(submissionJob && workingJob === submissionJob.id);
  const isProjectApproved = project.status_proyek === "DISETUJUI_PIMPINAN";
  const isProjectClosed = project.status_proyek === "SELESAI";

  function openSubmission(job: Job) {
    setError("");
    setSubmissionJobId(job.id);
  }

  function closeSubmission() {
    if (submissionBusy) return;
    setSubmissionJobId(null);
    setError("");
  }

  async function upload(job: Job) {
    const file = files[job.id];
    const tanggal = reportDates[job.id];
    if (!file || !tanggal) {
      setError(`Lengkapi file dan tanggal ${jobOutputLabel(job.jenis_bukti_hasil)} untuk Job ${job.nomor_job}.`);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran dokumen hasil maksimal 10 MB.");
      return;
    }
    setWorkingJob(job.id);
    setError("");
    try {
      await uploadHrisFile(
        `/api/proyek/jobs/${job.id}/bukti-hasil`,
        file,
        {
          tanggal_laporan: tanggal,
          ...(uploadNotes[job.id]?.trim() ? { catatan_pengaju: uploadNotes[job.id].trim() } : {}),
        },
      );
      setFiles((current) => ({ ...current, [job.id]: null }));
      setReportDates((current) => ({ ...current, [job.id]: "" }));
      setUploadNotes((current) => ({ ...current, [job.id]: "" }));
      setSubmissionJobId(null);
      await onChanged();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Laporan hasil gagal diajukan."));
    } finally {
      setWorkingJob(null);
    }
  }

  async function review(job: Job, evidenceId: string, stage: ReviewStage, decision: "SETUJU" | "PERLU_REVISI") {
    const note = reviewNotes[job.id]?.trim() ?? "";
    if (decision === "PERLU_REVISI" && !note) {
      setError(`Catatan revisi wajib diisi untuk Job ${job.nomor_job}.`);
      return;
    }
    setWorkingJob(job.id);
    setError("");
    try {
      await requestHrisApi(`/api/proyek/jobs/${job.id}/bukti-hasil/${evidenceId}/verifikasi`, {
        method: "POST",
        body: JSON.stringify({ keputusan: decision, catatan: note || undefined }),
      });
      setReviewNotes((current) => ({ ...current, [job.id]: "" }));
      await onChanged();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Review laporan hasil gagal disimpan."));
    } finally {
      setWorkingJob(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <details className="group/job-evidence">
        <summary className="flex list-none cursor-pointer flex-col gap-3 bg-muted/30 px-4 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground transition-transform group-open/job-evidence:rotate-180"><ChevronDown size={17} /></span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">Penyelesaian teknis Job <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">{jobs.length} Job</span></span>
              <span className="mt-0.5 block text-xs text-muted-foreground">Pantau dokumen hasil, verifikasi teknis, dan kesiapan Job untuk ditagihkan</span>
            </span>
          </span>
          <span className="ml-12 flex items-center gap-2 sm:ml-0">
            <span className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground">Dokumen {jobsWithDocuments}/{jobs.length}</span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">Final {jobsFinalVerified}/{jobs.length}</span>
          </span>
        </summary>
        <div className="border-t p-4 sm:p-5">
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
            LHU diverifikasi Ketua Kelompok lalu Koordinator. Keluaran lain diverifikasi Koordinator. Setelah final verified, Job dapat diajukan ke Billing untuk proforma.
          </p>
          <div className="space-y-4">
        {error && !submissionJob && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
        {!isProjectApproved && !isProjectClosed && (
          <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm">
            <CircleHelp className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Menunggu persetujuan proyek</p>
              <p className="mt-1 text-muted-foreground">Pengajuan laporan Job dibuka setelah proyek disetujui Pimpinan. Persetujuan laporan L2 merupakan keputusan teknis terpisah.</p>
            </div>
          </div>
        )}
        {jobs.map((job) => {
          const expected = job.jenis_bukti_hasil ?? null;
          const evidence = job.bukti_hasil_list ?? [];
          const latest = evidence[0];
          const busy = workingJob === job.id;
          const documents = evidence.map((item) => ({
            label: `${item.jenis_laporan} ${item.nomor_laporan} · v${item.versi} · ${statusLabel[item.status]}`,
            path: item.file_path,
          }));
          const reviewStage = latest?.status === "MENUNGGU_KETUA_KELOMPOK"
            ? "CHECKPOINT"
            : latest?.status === "MENUNGGU_L1"
              ? "L1"
              : latest?.status === "MENUNGGU_L2"
                ? "L2"
                : null;
          const canReview = Boolean(
            latest && (
              (reviewStage === "CHECKPOINT" && job.can_checkpoint_bukti_hasil) ||
              (reviewStage === "L1" && job.can_review_l1_bukti_hasil) ||
              (reviewStage === "L2" && job.can_review_l2_bukti_hasil)
            ),
          );

          return (
            <article key={job.id} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">Job {job.nomor_job}{job.nama_job ? ` · ${job.nama_job}` : ""}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {job.unit_pemilik?.nama_unit ?? "DPM belum tersedia"} · Bukti wajib: {expected ? jobOutputLabel(expected) : "keluaran belum ditetapkan"}
                    {job.status_pelaksanaan ? ` · Status teknis: ${job.status_pelaksanaan.replaceAll("_", " ").toLocaleLowerCase("id-ID")}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {latest ? <StatusBadge status={statusTone(latest.status)}>{statusLabel[latest.status]}</StatusBadge> : <StatusBadge>Bukti belum diajukan</StatusBadge>}
                  {isProjectApproved && !isProjectClosed && job.can_upload_bukti_hasil && expected && (
                    <Button type="button" size="sm" onClick={() => openSubmission(job)}>
                      <FileUp className="size-4" /> Ajukan selesai Job
                    </Button>
                  )}
                </div>
              </div>

              {latest && <div className="rounded-lg bg-muted/30 px-3 py-2 text-sm">
                <p className="font-medium">{latest.jenis_laporan} {latest.nomor_laporan} · tanggal {formatDate(latest.tanggal_laporan)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Versi {latest.versi} diajukan {formatDate(latest.diunggah_pada)} oleh {latest.diunggah_oleh?.nama ?? "pengguna"}</p>
                {latest.catatan_pengaju && <p className="mt-2 text-muted-foreground">Catatan pengaju: {latest.catatan_pengaju}</p>}
              </div>}

              {latest?.review_list?.length ? <div className="space-y-2 rounded-lg border border-border/70 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Riwayat review versi ini</p>
                {latest.review_list.map((review, index) => <div key={`${review.tahap}-${index}`} className="flex flex-wrap justify-between gap-2 text-xs">
                  <span>{stageLabel[review.tahap]} · {review.keputusan === "SETUJU" ? "disetujui" : "perlu revisi"} oleh {review.reviewer?.nama ?? review.role_reviewer}</span>
                  <span className="text-muted-foreground">{formatDate(review.direview_pada)}{review.catatan ? ` · ${review.catatan}` : ""}</span>
                </div>)}
              </div> : null}

              {documents.length > 0 && <DocumentLinks documents={documents} columns={2} />}

              {latest?.status === "FINAL_VERIFIED" && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Dokumen hasil sudah final verified. Job siap diproses pada pengajuan proforma di bawah.</p>}

              {canReview && latest && reviewStage && (
                <div className="grid gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="text-sm font-medium">Tugas review: {stageLabel[reviewStage]}</p>
                  <label className="grid gap-1 text-xs font-medium">
                    Catatan review / revisi
                    <textarea value={reviewNotes[job.id] ?? ""} onChange={(event) => setReviewNotes((current) => ({ ...current, [job.id]: event.target.value }))} maxLength={1000} rows={2} className="rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Wajib diisi jika meminta revisi" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" disabled={busy} onClick={() => void review(job, latest.id, reviewStage, "SETUJU")}>
                      {busy ? <LoaderCircle className="animate-spin" /> : <Check />}
                      {reviewStage === "L2" ? "Setujui final dan buka invoice" : "Setujui dan teruskan"}
                    </Button>
                    <Button type="button" variant="outline" disabled={busy || !reviewNotes[job.id]?.trim()} onClick={() => void review(job, latest.id, reviewStage, "PERLU_REVISI")}>
                      {busy ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
                      Minta revisi
                    </Button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
          </div>
        </div>
      </details>
      <Modal
        open={Boolean(submissionJob)}
        onClose={closeSubmission}
        title="Ajukan penyelesaian Job"
        description={submissionJob ? `Unggah ${jobOutputLabel(submissionJob.jenis_bukti_hasil)} untuk Job ${submissionJob.nomor_job}. Setelah diverifikasi, Job dapat diajukan ke Billing untuk proforma.` : undefined}
        size="lg"
        bodyClassName="space-y-4"
        footer={<>
          <Button type="button" variant="outline" disabled={submissionBusy} onClick={closeSubmission}>Batal</Button>
          <Button type="button" disabled={!submissionJob || !files[submissionJob.id] || !reportDates[submissionJob.id] || submissionBusy} onClick={() => submissionJob && void upload(submissionJob)}>
            {submissionBusy ? <LoaderCircle className="size-4 animate-spin" /> : <FileUp className="size-4" />}
            {submissionBusy ? "Mengirim..." : submissionJob?.jenis_bukti_hasil === "LHU" ? "Ajukan ke Ketua Kelompok" : "Ajukan ke Koordinator"}
          </Button>
        </>}
      >
        {submissionJob && <>
          <div className="rounded-xl border bg-muted/20 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Job yang diselesaikan</p>
            <p className="mt-1 font-semibold">{submissionJob.nomor_job}{submissionJob.nama_job ? ` · ${submissionJob.nama_job}` : ""}</p>
            <p className="mt-1 text-sm text-muted-foreground">{submissionJob.unit_pemilik?.nama_unit ?? "DPM belum tersedia"} · Keluaran wajib: {jobOutputLabel(submissionJob.jenis_bukti_hasil)}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">Tanggal laporan *
              <input type="date" value={reportDates[submissionJob.id] ?? ""} onChange={(event) => setReportDates((current) => ({ ...current, [submissionJob.id]: event.target.value }))} className="h-10 rounded-lg border border-input bg-background px-3 font-normal" />
            </label>
            <div className="rounded-lg border bg-sky-50/70 px-3 py-2.5 text-sm text-sky-950">
              <p className="font-medium">Nomor dokumen dibuat otomatis</p>
              <p className="mt-1 text-xs leading-relaxed text-sky-800">Nomor mengikuti jenis keluaran, kode unit, dan nomor Job.</p>
            </div>
          </div>
          <DocumentUploadField
            label={`Unggah ${jobOutputLabel(submissionJob.jenis_bukti_hasil)} · PDF maksimal 10 MB`}
            accept=".pdf,application/pdf"
            value={files[submissionJob.id] ?? null}
            onChange={(file) => setFiles((current) => ({ ...current, [submissionJob.id]: file }))}
            disabled={submissionBusy}
            className="bg-background"
          />
          <label className="grid gap-1.5 text-sm font-medium">
            Catatan pengajuan <span className="font-normal text-muted-foreground">(opsional)</span>
            <textarea value={uploadNotes[submissionJob.id] ?? ""} onChange={(event) => setUploadNotes((current) => ({ ...current, [submissionJob.id]: event.target.value }))} maxLength={1000} rows={3} placeholder="Tambahkan keterangan jika diperlukan" className="min-h-20 resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
        </>}
      </Modal>
    </section>
  );
}
