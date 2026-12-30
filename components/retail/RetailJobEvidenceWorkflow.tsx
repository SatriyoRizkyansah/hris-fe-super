"use client";

import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { jobOutputLabel, type JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type Stage = "CHECKPOINT" | "L1" | "L2";
const stageTitle: Record<Stage, string> = {
  CHECKPOINT: "Checkpoint Ketua Kelompok",
  L1: "Review teknis Koordinator · L1",
  L2: "Persetujuan Pimpinan · L2",
};
const reportStatus: Record<string, string> = {
  DRAFT: "Draft",
  MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
  MENUNGGU_L1: "Menunggu review Koordinator L1",
  MENUNGGU_L2: "Menunggu persetujuan Pimpinan L2",
  FINAL_VERIFIED: "Final verified",
  PERLU_REVISI: "Perlu revisi penyusun",
};

function displayDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function reportRegistryPath(output: string) {
  if (output === "LHU") return "/dashboard/pengujian/laboratorium/laporan/lhu";
  if (output === "SERTIFIKAT_KALIBRASI") return "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi";
  return "/dashboard/pengujian/laboratorium/laporan/lhs";
}

export function RetailJobEvidenceWorkflow({ job }: { job: Row; onChanged: () => Promise<unknown> }) {
  const evidenceRows: Row[] = Array.isArray(job.bukti_hasil_list) ? job.bukti_hasil_list : [];
  const latest = evidenceRows[0];
  const expected = String(job.jenis_bukti_hasil ?? "") as JenisBuktiHasilJob | "";
  const expectedLabel = jobOutputLabel(expected || null);
  const stage: Stage | null = latest?.status === "MENUNGGU_KETUA_KELOMPOK"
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
  const registryHref = reportRegistryPath(expected);

  return (
    <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="border-b bg-muted/30 px-5 py-4 sm:px-6">
        <h2 className="font-semibold">Alur bukti hasil · {expectedLabel}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Draft, pengajuan, dan verifikasi laporan dikelola dari daftar laporan hasil agar prasyarat teknis dan statusnya terlihat dalam satu alur.</p>
      </div>
      <div className="space-y-4 p-4 sm:p-5">
        {latest ? (
          <article className="space-y-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{latest.jenis_laporan} {latest.nomor_laporan} · v{latest.versi}</p>
                <p className="mt-1 text-xs text-muted-foreground">Tanggal laporan {displayDate(latest.tanggal_laporan)} · diperbarui {displayDate(latest.diunggah_pada)} oleh {latest.pengunggah?.nama ?? "—"}</p>
              </div>
              <StatusBadge status={latest.status === "FINAL_VERIFIED" ? "ok" : latest.status === "PERLU_REVISI" ? "danger" : "warn"}>{reportStatus[latest.status] ?? latest.status}</StatusBadge>
            </div>
            {latest.catatan_pengaju && <p className="rounded-md bg-muted/50 px-3 py-2 text-sm">Catatan penyusun: {latest.catatan_pengaju}</p>}
            <DocumentLinks documents={evidenceRows.map((row) => ({ label: `${row.jenis_laporan} ${row.nomor_laporan} · v${row.versi} · ${reportStatus[row.status] ?? row.status}`, path: row.file_path }))} columns={2} />
            {Array.isArray(latest.review_list) && latest.review_list.length > 0 && <div className="space-y-2 rounded-lg border p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Riwayat review</p>
              {latest.review_list.map((review: Row, index: number) => <div key={`${review.tahap}-${index}`} className="flex flex-wrap justify-between gap-2 text-xs">
                <span>{stageTitle[review.tahap as Stage] ?? review.tahap} · {review.keputusan === "SETUJU" ? "disetujui" : "perlu revisi"} · {review.reviewer?.nama ?? review.role_reviewer}</span>
                <span className="text-muted-foreground">{displayDate(review.direview_pada)}{review.catatan ? ` · ${review.catatan}` : ""}</span>
              </div>)}
            </div>}
          </article>
        ) : <p className="rounded-lg border border-dashed px-4 py-5 text-sm text-muted-foreground">Belum ada {expectedLabel}. Job baru dapat ditagihkan setelah laporan melewati tahap verifikasi.</p>}

        {expected && (job.can_upload_bukti_hasil || canReview || latest?.status === "DRAFT" || latest?.status === "PERLU_REVISI") && <div className="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3"><span className="mt-0.5 rounded-lg bg-white p-2 text-sky-800"><FileText className="size-4" /></span><div><p className="font-semibold text-sky-950">{canReview ? `Menunggu ${stage ? stageTitle[stage] : "verifikasi"}` : latest?.status === "DRAFT" ? "Draft laporan tersimpan" : latest?.status === "PERLU_REVISI" ? "Laporan perlu diperbaiki" : "Siap menyusun dokumen hasil"}</p><p className="mt-1 text-sm text-sky-900">{expected === "LHU" ? "LHU hanya dapat dibuat setelah hasil tugas disetujui Laboratorium dan Ketua Kelompok." : expected === "LHS" ? "Ketua Kelompok menandai pekerjaan teknis siap sebelum form LHS dibuka." : "Pilih Job dan lanjutkan penyusunan dari halaman laporan hasil."}</p></div></div>
          <Button type="button" variant="outline" className="shrink-0 bg-white" render={<Link href={registryHref} />}>
            Buka halaman laporan <ArrowRight className="size-4" />
          </Button>
        </div>}
      </div>
    </section>
  );
}
