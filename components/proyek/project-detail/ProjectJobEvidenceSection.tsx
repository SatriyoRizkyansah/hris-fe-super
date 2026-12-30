"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/hris/format";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";
import type { ProjectDetail } from "./types";
import { projectKjlStatusLabels } from "@/components/proyek/ProjectKjlQueue";

type Job = NonNullable<ProjectDetail["job_list"]>[number];
type Evidence = NonNullable<Job["bukti_hasil_list"]>[number];
type ReviewStage = "CHECKPOINT" | "L1" | "L2";

const statusLabel: Record<string, string> = {
  DRAFT: "Draft tersimpan",
  MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
  MENUNGGU_L1: "Menunggu review teknis L1",
  MENUNGGU_L2: "Menunggu persetujuan Pimpinan L2",
  FINAL_VERIFIED: "Final verified",
  PERLU_REVISI: "Dikembalikan untuk revisi",
};

const stageLabel: Record<ReviewStage, string> = {
  CHECKPOINT: "Ketua Kelompok",
  L1: "Koordinator · L1",
  L2: "Pimpinan · L2",
};

function reportRegistryPath(output: string | null) {
  if (output === "LHU") return "/dashboard/pengujian/laboratorium/laporan/lhu";
  if (output === "SERTIFIKAT_KALIBRASI") return "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi";
  return "/dashboard/pengujian/laboratorium/laporan/lhs";
}

const statusTone = (status: string) =>
  status === "FINAL_VERIFIED" ? "ok" : status === "PERLU_REVISI" ? "danger" : "warn";

export function ProjectJobEvidenceSection({ project }: { project: ProjectDetail; onChanged: () => Promise<void> }) {
  if (!project.pakai_alokasi_job_termin) return null;
  const jobs = project.job_list ?? [];
  if (!jobs.length) return null;
  const jobsWithDocuments = jobs.filter((job) => (job.bukti_hasil_list ?? []).length > 0).length;
  const jobsFinalVerified = jobs.filter((job) => job.bukti_hasil_list?.[0]?.status === "FINAL_VERIFIED").length;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <details className="group/job-evidence">
        <summary className="flex list-none cursor-pointer flex-col gap-3 bg-muted/30 px-4 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground transition-transform group-open/job-evidence:rotate-180"><ChevronDown size={17} /></span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">Penyelesaian teknis Job <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">{jobs.length} Job</span></span>
              <span className="mt-0.5 block text-xs text-muted-foreground">Pantau dokumen hasil dan status verifikasi setiap Job</span>
            </span>
          </span>
          <span className="ml-12 flex items-center gap-2 sm:ml-0">
            <span className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground">Dokumen {jobsWithDocuments}/{jobs.length}</span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">Final {jobsFinalVerified}/{jobs.length}</span>
          </span>
        </summary>
        <div className="space-y-4 border-t p-4 sm:p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">Pembuatan draft dan verifikasi laporan dilakukan dari halaman laporan hasil. LHU muncul setelah semua tugas Analis disetujui Laboratorium dan Ketua Kelompok.</p>
          {jobs.map((job) => {
            const expected = job.jenis_bukti_hasil ?? null;
            const latest: Evidence | undefined = job.bukti_hasil_list?.[0];
            const stage: ReviewStage | null = latest?.status === "MENUNGGU_KETUA_KELOMPOK"
              ? "CHECKPOINT"
              : latest?.status === "MENUNGGU_L1"
                ? "L1"
                : latest?.status === "MENUNGGU_L2"
                  ? "L2"
                  : null;
            const canReview = Boolean(
              (stage === "CHECKPOINT" && job.can_checkpoint_bukti_hasil) ||
              (stage === "L1" && job.can_review_l1_bukti_hasil) ||
              (stage === "L2" && job.can_review_l2_bukti_hasil),
            );
            const canOpenRegistry = Boolean(expected && (job.can_upload_bukti_hasil || canReview || latest?.status === "DRAFT" || latest?.status === "PERLU_REVISI"));
            const documents = (job.bukti_hasil_list ?? []).map((evidence) => ({
              label: `${evidence.jenis_laporan} ${evidence.nomor_laporan} · v${evidence.versi} · ${statusLabel[evidence.status] ?? evidence.status}`,
              path: evidence.file_path,
            }));

            return (
              <article key={job.id} className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">Job {job.nomor_job}{job.nama_job ? ` · ${job.nama_job}` : ""}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {job.unit_pemilik?.nama_unit ?? "DPM belum tersedia"} · Keluaran wajib: {expected ? jobOutputLabel(expected) : "keluaran belum ditetapkan"}
                      {job.status_pelaksanaan ? ` · Status teknis: ${job.status_pelaksanaan.replaceAll("_", " ").toLocaleLowerCase("id-ID")}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {latest ? <StatusBadge status={statusTone(latest.status)}>{statusLabel[latest.status] ?? latest.status}</StatusBadge> : <StatusBadge>Bukti belum diajukan</StatusBadge>}
                    {canOpenRegistry && <Button type="button" size="sm" variant="outline" render={<Link href={reportRegistryPath(expected)} />}>
                      {canReview ? "Buka verifikasi" : latest?.status === "DRAFT" ? "Lanjutkan draft" : "Buka laporan hasil"}<ArrowRight className="size-4" />
                    </Button>}
                  </div>
                </div>
                {(job.kjl_status || Boolean(job.kjl_layanan?.length)) && <div className="space-y-2 rounded-lg border border-sky-200 bg-sky-50/40 p-3">
                  <p className="text-sm font-semibold">KJL / {job.nomor_job}</p>
                  <p className="text-sm">{projectKjlStatusLabels[job.kjl_status ?? ""] ?? "Rincian layanan tercatat"}</p>
                  {job.kjl_catatan && <p className="text-xs text-amber-800">Catatan: {job.kjl_catatan}</p>}
                  {Boolean(job.kjl_layanan?.length) && <ul className="space-y-1 text-sm">{job.kjl_layanan!.map((line, index) => <li key={index}>{line.nama_layanan || "Layanan"} / {line.jumlah}</li>)}</ul>}
                  {job.kjl_status === "DISETUJUI" ? <p className="text-xs text-muted-foreground">Lanjut ke proses teknis setelah persetujuan proyek dan syarat pembayaran terpenuhi.</p> : <p className="text-xs text-muted-foreground">PILT menyusun layanan dan metode melalui menu KJL. PJU Admin memantau progres dari halaman ini.</p>}
                </div>}
                {latest && <div className="rounded-lg bg-muted/30 px-3 py-2 text-sm">
                  <p className="font-medium">{latest.jenis_laporan} {latest.nomor_laporan} · tanggal {formatDate(latest.tanggal_laporan)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Versi {latest.versi} diperbarui {formatDate(latest.diunggah_pada)} oleh {latest.diunggah_oleh?.nama ?? "pengguna"}</p>
                  {latest.catatan_pengaju && <p className="mt-2 text-muted-foreground">Catatan penyusun: {latest.catatan_pengaju}</p>}
                </div>}
                {latest?.review_list?.length ? <div className="space-y-2 rounded-lg border border-border/70 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Riwayat review versi ini</p>
                  {latest.review_list.map((review, index) => <div key={`${review.tahap}-${index}`} className="flex flex-wrap justify-between gap-2 text-xs">
                    <span>{stageLabel[review.tahap as ReviewStage] ?? review.tahap} · {review.keputusan === "SETUJU" ? "disetujui" : "perlu revisi"} oleh {review.reviewer?.nama ?? review.role_reviewer}</span>
                    <span className="text-muted-foreground">{formatDate(review.direview_pada)}{review.catatan ? ` · ${review.catatan}` : ""}</span>
                  </div>)}
                </div> : null}
                {documents.length > 0 && <DocumentLinks documents={documents} columns={2} />}
                {latest?.status === "FINAL_VERIFIED" && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Dokumen hasil sudah final verified. Job siap diproses pada pengajuan proforma.</p>}
              </article>
            );
          })}
        </div>
      </details>
    </section>
  );
}
