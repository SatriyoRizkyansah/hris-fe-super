"use client";

import { useState } from "react";
import { Check, CircleHelp, LoaderCircle, RotateCcw } from "lucide-react";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatDate } from "@/lib/hris/format";
import type { ProjectDetail } from "./types";

type Job = NonNullable<ProjectDetail["job_list"]>[number];
type EvidenceStatus = NonNullable<Job["bukti_hasil_list"]>[number]["status"];

const statusLabel: Record<EvidenceStatus, string> = {
  MENUNGGU_VERIFIKASI: "Menunggu verifikasi",
  FINAL_VERIFIED: "Final verified",
  PERLU_REVISI: "Perlu revisi",
};

const statusTone = (status: EvidenceStatus) =>
  status === "FINAL_VERIFIED" ? "ok" : status === "PERLU_REVISI" ? "danger" : "warn";

export function ProjectJobEvidenceSection({
  project,
  onChanged,
}: {
  project: ProjectDetail;
  onChanged: () => Promise<void>;
}) {
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [uploadNotes, setUploadNotes] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [workingJob, setWorkingJob] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (!project.pakai_alokasi_job_termin) return null;
  const jobs = project.job_list ?? [];
  if (!jobs.length) return null;
  const isProjectApproved = project.status_proyek === "DISETUJUI_PIMPINAN";
  const isProjectClosed = project.status_proyek === "SELESAI";

  if (!isProjectApproved && !isProjectClosed) {
    return (
      <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
        <div className="border-b bg-muted/40 px-5 py-4">
          <h2 className="font-semibold">Bukti hasil Job sebelum invoice</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Form bukti hasil tersedia setelah proyek disetujui Pimpinan.
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm">
            <CircleHelp className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Menunggu persetujuan Pimpinan</p>
              <p className="mt-1 text-muted-foreground">
                Setelah proyek disetujui, DPM pemilik Job dapat mengunggah LHU/LHS untuk diverifikasi sebelum invoice diajukan.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  async function upload(job: Job) {
    const file = files[job.id];
    if (!file) {
      setError(`Pilih file ${job.ada_sampel ? "LHU" : "LHS"} untuk Job ${job.nomor_job}.`);
      return;
    }
    setWorkingJob(job.id);
    setError("");
    try {
      await uploadHrisFile(
        `/api/proyek/jobs/${job.id}/bukti-hasil`,
        file,
        uploadNotes[job.id]?.trim() ? { catatan_pengaju: uploadNotes[job.id].trim() } : {},
      );
      setFiles((current) => ({ ...current, [job.id]: null }));
      setUploadNotes((current) => ({ ...current, [job.id]: "" }));
      await onChanged();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Bukti hasil gagal diunggah."));
    } finally {
      setWorkingJob(null);
    }
  }

  async function review(job: Job, evidenceId: string, decision: "FINAL_VERIFIED" | "PERLU_REVISI") {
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
      setError(apiErrorMessage(cause, "Verifikasi bukti hasil gagal disimpan."));
    } finally {
      setWorkingJob(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <div className="border-b bg-muted/40 px-5 py-4">
        <h2 className="font-semibold">Bukti hasil Job sebelum invoice</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          DPM pemilik mengunggah PDF LHU/LHS. Koordinator DPM lain memverifikasi; hanya versi final yang membuka pengajuan invoice.
        </p>
      </div>
      <div className="space-y-4 p-5">
        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
        {jobs.map((job) => {
          const expected = job.ada_sampel == null ? null : job.ada_sampel ? "LHU" : "LHS";
          const evidence = job.bukti_hasil_list ?? [];
          const latest = evidence[0];
          const busy = workingJob === job.id;
          const documents = evidence.map((item) => ({
            label: `${item.jenis_laporan} v${item.versi} · ${statusLabel[item.status]}`,
            path: item.file_path,
          }));
          return (
            <article key={job.id} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">Job {job.nomor_job}{job.nama_job ? ` · ${job.nama_job}` : ""}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {job.unit_pemilik?.nama_unit ?? "DPM belum tersedia"} · Bukti wajib: {expected ?? "belum ditentukan"}
                  </p>
                </div>
              {latest ? <StatusBadge status={statusTone(latest.status)}>{latest.status === "FINAL_VERIFIED" ? "Siap ditagihkan" : statusLabel[latest.status]}</StatusBadge> : <StatusBadge>Bukti belum diajukan</StatusBadge>}
              </div>

              {latest?.catatan_verifikator && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Catatan verifikator: {latest.catatan_verifikator}</p>
              )}
              {latest && <p className="text-xs text-muted-foreground">
                Versi {latest.versi} diunggah {formatDate(latest.diunggah_pada)} oleh {latest.diunggah_oleh?.nama ?? "pengguna"}
                {latest.diverifikasi_oleh?.nama ? ` · diperiksa ${latest.diverifikasi_oleh.nama}` : ""}
              </p>}
              {documents.length > 0 && <DocumentLinks documents={documents} columns={2} />}

              {isProjectApproved && job.can_upload_bukti_hasil && (
                <div className="grid items-end gap-3 rounded-xl bg-muted/20 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)]">
                  <DocumentUploadField
                    label={`Unggah ${expected ?? "LHU/LHS"} · PDF maksimal 10 MB`}
                    accept=".pdf,application/pdf"
                    value={files[job.id] ?? null}
                    onChange={(file) => setFiles((current) => ({ ...current, [job.id]: file }))}
                    onUpload={() => void upload(job)}
                    actionLabel="Ajukan verifikasi"
                    pendingLabel="Mengirim..."
                    pending={busy}
                    disabled={busy}
                    className="border-0 bg-transparent p-0 shadow-none"
                  />
                  <label className="grid gap-1.5 text-sm font-medium">
                    Catatan pengajuan <span className="font-normal text-muted-foreground">(opsional)</span>
                    <textarea
                      value={uploadNotes[job.id] ?? ""}
                      onChange={(event) => setUploadNotes((current) => ({ ...current, [job.id]: event.target.value }))}
                      maxLength={1000}
                      rows={2}
                      placeholder="Tambahkan keterangan jika diperlukan"
                      className="min-h-16 resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                </div>
              )}

              {isProjectApproved && job.can_verify_bukti_hasil && latest?.status === "MENUNGGU_VERIFIKASI" && (
                <div className="grid gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <label className="grid gap-1 text-xs font-medium">
                    Catatan verifikasi / revisi
                    <textarea
                      value={reviewNotes[job.id] ?? ""}
                      onChange={(event) => setReviewNotes((current) => ({ ...current, [job.id]: event.target.value }))}
                      maxLength={1000}
                      rows={2}
                      className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                      placeholder="Wajib diisi jika meminta revisi"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" disabled={busy} onClick={() => void review(job, latest.id, "FINAL_VERIFIED")}>
                      {busy ? <LoaderCircle className="animate-spin" /> : <Check />}
                      Tandai final verified
                    </Button>
                    <Button type="button" variant="outline" disabled={busy || !reviewNotes[job.id]?.trim()} onClick={() => void review(job, latest.id, "PERLU_REVISI")}>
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
    </section>
  );
}
