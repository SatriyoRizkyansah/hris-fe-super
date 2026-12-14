"use client";

import { useState } from "react";
import { Check, LoaderCircle, RotateCcw } from "lucide-react";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { jobOutputLabel, type JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type Stage = "CHECKPOINT" | "L1" | "L2";
const stageTitle: Record<Stage, string> = {
  CHECKPOINT: "Checkpoint Ketua Kelompok",
  L1: "Review teknis Koordinator · L1",
  L2: "Persetujuan Pimpinan · L2",
};
const reportStatus: Record<string, string> = {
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

export function RetailJobEvidenceWorkflow({ job, onChanged }: { job: Row; onChanged: () => Promise<unknown> }) {
  const [file, setFile] = useState<File | null>(null);
  const [number, setNumber] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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

  async function submitReport() {
    const externalNumber = number.trim() || (latest?.status === "PERLU_REVISI" ? String(latest.nomor_laporan ?? "") : "");
    if (!expected || !file || (expected !== "LHU" && !externalNumber) || !date) {
      setError(`Pastikan keluaran hasil telah ditetapkan, lalu lengkapi file${expected === "LHU" ? "" : ` dan nomor/ID ${expectedLabel}`} serta tanggalnya.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await uploadHrisFile(`/api/retail/jobs/${job.id}/bukti-hasil`, file, {
        ...(expected !== "LHU" && externalNumber ? { nomor_laporan: externalNumber } : {}),
        tanggal_laporan: date,
        ...(note.trim() ? { catatan_pengaju: note.trim() } : {}),
      });
      setFile(null);
      setNumber("");
      setDate("");
      setNote("");
      await onChanged();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Laporan hasil gagal diajukan."));
    } finally {
      setBusy(false);
    }
  }

  async function review(decision: "SETUJU" | "PERLU_REVISI") {
    if (decision === "PERLU_REVISI" && !reviewNote.trim()) {
      setError("Catatan wajib diisi saat meminta revisi.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${job.id}/bukti-hasil/${latest.id}/verifikasi`, {
        method: "POST",
        body: JSON.stringify({ keputusan: decision, catatan: reviewNote.trim() || undefined }),
      });
      setReviewNote("");
      await onChanged();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Review laporan hasil gagal disimpan."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="border-b bg-muted/30 px-5 py-4 sm:px-6">
        <h2 className="font-semibold">Alur bukti hasil · {expectedLabel}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{expected === "LHU" ? "LHU diajukan untuk checkpoint Ketua Kelompok, lalu ditinjau Koordinator." : "Laporan/dokumen hasil diajukan langsung ke Koordinator untuk verifikasi."} Persetujuan Pimpinan (L2) saat ini tidak diwajibkan; dokumen berstatus final verified membuka antrean Billing.</p>
      </div>
      <div className="space-y-4 p-4 sm:p-5">
        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
        {latest ? (
          <article className="space-y-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{latest.jenis_laporan} {latest.nomor_laporan} · v{latest.versi}</p>
                <p className="mt-1 text-xs text-muted-foreground">Tanggal laporan {displayDate(latest.tanggal_laporan)} · diajukan {displayDate(latest.diunggah_pada)} oleh {latest.pengunggah?.nama ?? "—"}</p>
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
        ) : <p className="rounded-lg border border-dashed px-4 py-5 text-sm text-muted-foreground">Belum ada {expectedLabel}. Job baru dapat ditagihkan setelah laporan melewati semua tahap verifikasi.</p>}

        {job.can_upload_bukti_hasil && expected ? <div className="grid gap-3 rounded-xl bg-muted/20 p-3 sm:grid-cols-2 sm:p-4">
          {expected === "LHU" ? <div className="rounded-lg border bg-background p-3 text-sm sm:col-span-2"><p className="font-medium">Nomor LHU dibuat otomatis</p><p className="mt-1 text-xs text-muted-foreground">Sistem menetapkan nomor saat LHU disimpan.</p></div> : <label className="grid gap-1.5 text-sm font-medium">Nomor / ID dokumen eksternal *
            <input className="h-10 rounded-md border border-input bg-background px-3 font-normal" maxLength={100} value={number || (latest?.status === "PERLU_REVISI" ? String(latest.nomor_laporan ?? "") : "")} onChange={(event) => setNumber(event.target.value)} />
            {expected === "SERTIFIKAT_KALIBRASI" && <span className="text-xs font-normal text-muted-foreground">Isi nomor yang tercetak pada sertifikat dari luar aplikasi.</span>}
          </label>}
          <label className="grid gap-1.5 text-sm font-medium">Tanggal {expected === "SERTIFIKAT_KALIBRASI" ? "terbit" : "laporan"} *
            <input className="h-10 rounded-md border border-input bg-background px-3 font-normal" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <DocumentUploadField label={`Unggah ${expectedLabel} dari luar aplikasi · PDF maksimal 10 MB`} accept=".pdf,application/pdf" value={file} onChange={setFile} onUpload={() => void submitReport()} actionLabel={expected === "LHU" ? "Ajukan ke Ketua Kelompok" : "Ajukan ke Koordinator"} pendingLabel="Mengirim..." pending={busy} disabled={busy} className="border-0 bg-transparent p-0 shadow-none sm:col-span-2" />
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Catatan penyusun <span className="font-normal text-muted-foreground">(opsional)</span>
            <textarea className="min-h-16 rounded-md border border-input bg-background px-3 py-2 text-sm font-normal" maxLength={1000} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
        </div> : job.can_upload_bukti_hasil ? <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Keluaran hasil belum ditetapkan. Tetapkan keluaran Job terlebih dahulu sebelum mengunggah bukti.</p> : null}

        {canReview && latest && stage && <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-semibold">{stageTitle[stage]}</p>
          <label className="grid gap-1.5 text-sm font-medium">Catatan review / revisi
            <textarea className="min-h-16 rounded-md border border-input bg-background px-3 py-2 text-sm font-normal" maxLength={1000} rows={2} placeholder="Wajib diisi jika meminta revisi" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => void review("SETUJU")}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Check />}{stage === "L2" ? "Setujui final dan buka invoice" : "Setujui dan teruskan"}
            </Button>
            <Button type="button" variant="outline" disabled={busy || !reviewNote.trim()} onClick={() => void review("PERLU_REVISI")}>
              {busy ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}Minta revisi
            </Button>
          </div>
        </div>}
      </div>
    </section>
  );
}
