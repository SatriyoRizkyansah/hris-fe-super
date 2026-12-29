"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SubmitLhsDraftButton } from "@/components/pengujian/SubmitLhsDraftButton";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { inferJobOutput, jobOutputLabel, type JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;

function dataOf<T>(value: unknown): T | null {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Object.prototype.hasOwnProperty.call(current, "data")) current = current.data;
    else return current as T;
  }
  return null;
}

function dateLabel(value?: string | null) {
  if (!value) return "Belum dicatat";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(date);
}

function dateTimeLabel(value?: string | null) {
  if (!value) return "Belum dicatat";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
}

function uploadedFileUrl(value: unknown, inline = false) {
  const normalized = String(value ?? "").replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  const url = `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
  return inline ? `${url}?inline=1` : url;
}

function statusLabel(value?: string | null) {
  return String(value ?? "").replaceAll("_", " ").toLocaleLowerCase("id-ID").replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase("id-ID")) || "Status belum tersedia";
}

export function JobReportViewer({ source, jobId, reportId, returnTo }: { source: string; jobId: string; reportId: string; returnTo?: string }) {
  const user = useCurrentUser();
  const sourceKey = source.toUpperCase();
  const jobQuery = useQuery({
    queryKey: ["pengujian", "job-report", sourceKey, jobId, reportId],
    queryFn: async () => dataOf<Row>(await requestHrisApi(`/api/pengujian/jobs/${sourceKey}/${jobId}`)),
  });
  const job = jobQuery.data;
  const reports: Row[] = job?.riwayat_laporan ?? (job?.laporan_terakhir ? [job.laporan_terakhir] : []);
  const report = reports.find((item) => item.id === reportId);
  const allocation = job?.retail_job_alokasi_list?.find((row: Row) => row.id === report?.retail_job_alokasi_id);
  const tasks: Row[] = (job?.proses?.tugas ?? []).filter((task: Row) =>
    sourceKey !== "RETAIL" || (task.retail_job_alokasi_id ?? null) === (report?.retail_job_alokasi_id ?? null));
  const reportResults: Row[] = report?.isi_laporan?.results ?? [];
  const attachments: Row[] = report?.isi_laporan?.attachments
    ?? reportResults.filter((row) => row.file?.path).map((row) => ({
      ...row.file, task: row.file.task || row.penetapan, analyst: row.file.analyst || row.analis, result: row.hasil,
    }));
  const snapshotAttachments = attachments.map((file, index) => ({
    id: `${reportId}-attachment-${index}`,
    name: file.name || String(file.path).split("/").at(-1) || "Lampiran hasil Analis",
    path: file.path, task: file.task, analyst: file.analyst, result: file.result,
    uploadedAt: file.diunggah_pada ?? tasks.find((task) => task.nama_tugas === file.task && task.analis?.nama === file.analyst)?.diselesaikan_pada,
  }));
  const analystAttachments = snapshotAttachments.length ? snapshotAttachments : tasks.flatMap((task) => {
    const files: Row[] = task.dokumen_hasil?.length
      ? task.dokumen_hasil
      : task.file_hasil ? [{ path: task.file_hasil, name: String(task.file_hasil).split("/").at(-1) }] : [];
    return files.map((file, index) => ({
      id: `${task.id}-${index}`, name: file.name || "Lampiran hasil Analis", path: file.path,
      task: task.nama_tugas, analyst: task.analis?.nama, result: task.hasil, uploadedAt: task.diselesaikan_pada,
    }));
  });
  const backHref = returnTo || `/dashboard/pengujian/laboratorium/laporan/lhu`;
  const backLabel = returnTo ? "Kembali ke daftar laporan" : "Kembali ke daftar LHU";


  if (jobQuery.isLoading) return <main className="mx-auto max-w-6xl p-6"><div className="rounded-2xl border bg-white p-8 text-sm text-muted-foreground">Memuat dokumen hasil…</div></main>;
  if (jobQuery.isError || !job) return <main className="mx-auto max-w-6xl space-y-4 p-6"><Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{backLabel}</Link><div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">{apiErrorMessage(jobQuery.error, "Detail Job tidak dapat dimuat.")}</div></main>;
  if (!report) return <main className="mx-auto max-w-6xl space-y-4 p-6"><Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{backLabel}</Link><div className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">Dokumen hasil ini tidak ditemukan pada Job tersebut.</div></main>;

  const expectedOutput = inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil ?? null;
  const reportType = report.jenis_laporan as JenisBuktiHasilJob;
  const mismatch = Boolean(expectedOutput && reportType && expectedOutput !== reportType);
  const isLhu = reportType === "LHU" && !mismatch;
  const outputLabel = jobOutputLabel(reportType);
  const heading = job.sumber === "PROYEK" ? job.nama_proyek : job.nama_pelanggan;
  const pdfUrl = uploadedFileUrl(report.file_path, true);
  const reportData: Row = report.isi_laporan ?? {};
  const reviews: Row[] = report.review_list ?? [];
  const reviewAt = (stage: string) => reviews.find((item) => item.tahap === stage);
  const reviewLabel = (review?: Row) => review?.keputusan === "SETUJU" ? "Disetujui" : review?.keputusan === "PERLU_REVISI" ? "Perlu revisi" : "Belum dimulai";
  const checkpointReview = reviewAt("CHECKPOINT");
  const coordinatorReview = reviewAt("L1");
  const finalReview = reviewAt("L2");
  const hasRetailGroupValidation = sourceKey === "RETAIL" && tasks.length > 0 && tasks.every((task) => ["DISETUJUI_KETUA", "DITARIK"].includes(String(task.status)));
  const checkpointRelevant = Boolean(checkpointReview) || report.status === "MENUNGGU_KETUA_KELOMPOK" || hasRetailGroupValidation;
  const checkpointStatus = checkpointReview
    ? reviewLabel(checkpointReview)
    : report.status === "MENUNGGU_KETUA_KELOMPOK" ? "Menunggu" : hasRetailGroupValidation ? "Disetujui" : ["MENUNGGU_L1", "MENUNGGU_L2", "FINAL_VERIFIED"].includes(report.status) ? "Disetujui" : "Belum dimulai";
  const coordinatorStatus = coordinatorReview
    ? reviewLabel(coordinatorReview)
    : report.status === "MENUNGGU_L1" ? "Menunggu" : ["MENUNGGU_L2", "FINAL_VERIFIED"].includes(report.status) ? "Disetujui" : "Belum dimulai";
  const finalStatus = finalReview
    ? finalReview.keputusan === "SETUJU" ? "Terverifikasi" : "Perlu revisi"
    : report.status === "MENUNGGU_L2" ? "Menunggu" : report.status === "FINAL_VERIFIED" ? "Terverifikasi" : "Belum dimulai";
  const customerName = reportData.pelanggan || job.nama_client || job.nama_pelanggan || heading;
  const testRows: Row[] = reportData.results ?? reportResults;
  const reportTitle = isLhu ? "Detail Laporan Hasil Uji" : `Detail ${outputLabel}`;
  const jobNumber = allocation?.nomor_job ?? reportData.nomor_job ?? job.nomor_job ?? "Belum dicatat";
  const orderNumber = reportData.nomor_order ?? job.nomor_order_pilt ?? job.nomor_surat_permohonan;
  const contractNumber = reportData.nomor_kontrak ?? job.no_kontrak ?? job.referensi_kontrak;
  const unitName = reportData.satuan_kerja ?? allocation?.unit_kerja?.nama_unit ?? job.unit?.nama_unit ?? "Belum dicatat";
  const groupName = reportData.kelompok ?? job.program_code ?? job.kelompok ?? "Belum dicatat";
  const finalApproved = report.status === "FINAL_VERIFIED";
  const finalReviewStatus = finalStatus === "Terverifikasi" ? "Terverifikasi" : finalStatus;

  return (
    <main className="hris-page mx-auto w-full max-w-7xl space-y-5 px-4 py-6 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />{backLabel}</Link>
        <div className="flex flex-wrap gap-2">
          {report.jenis_laporan === "LHS" && report.status === "DRAFT" && ["superadmin", "ketua_kelompok"].includes(String(user.data?.role ?? "").toLowerCase()) && <SubmitLhsDraftButton source={sourceKey} jobId={jobId} report={report as any} />}
          {report.file_path && !mismatch && <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"><FileText className="h-4 w-4" />Lihat Laporan</a>}
          <Button type="button" variant="outline" onClick={() => void jobQuery.refetch()} disabled={jobQuery.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${jobQuery.isFetching ? "animate-spin" : ""}`} />Muat ulang</Button>
        </div>
      </div>

      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0"><p className="text-sm font-medium text-indigo-700">{reportTitle}</p><h1 className="mt-1 break-words text-xl font-semibold tracking-tight text-slate-950 md:text-2xl">{report.nomor_laporan}</h1><p className="mt-2 text-sm text-muted-foreground">{allocation?.nama_job ?? reportData.nama_pekerjaan ?? job.nama_job ?? "Job tanpa nama"} · {customerName}</p></div>
          <span className="inline-flex w-fit rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-900">{statusLabel(report.status)}</span>
        </div>
        {mismatch && <div role="alert" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-semibold">Jenis dokumen tidak sesuai dengan keluaran Job</p><p className="mt-1 leading-6">Job ini mengharapkan {jobOutputLabel(expectedOutput)}, tetapi dokumen tersimpan sebagai {outputLabel}.</p></div>}
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Verifikasi laporan</h2><p className="mt-1 text-sm text-muted-foreground">Status pemeriksaan dan penanggung jawab tiap tahap.</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${finalApproved ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{finalApproved ? "Verifikasi selesai" : "Proses verifikasi"}</span></div>
        <ol className={`mt-4 grid gap-3 ${checkpointRelevant ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {checkpointRelevant && <VerificationStep title="Validasi Ketua Kelompok" status={checkpointStatus} reviewer={checkpointReview?.reviewer?.nama} date={checkpointReview?.direview_pada} />}
          <VerificationStep title="Verifikasi Koordinator" status={coordinatorStatus} reviewer={coordinatorReview?.reviewer?.nama ?? report.verifikator_koordinator?.nama} date={coordinatorReview?.direview_pada} />
          <VerificationStep title="Verifikasi final" status={finalReviewStatus} reviewer={finalReview?.reviewer?.nama ?? (finalApproved ? reportData.diverifikasi_oleh : undefined)} date={finalReview?.direview_pada} />
        </ol>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
          <h2 className="text-lg font-semibold">Informasi pekerjaan</h2>
          <dl className="mt-4 grid gap-x-5 sm:grid-cols-2"><DetailField label="Nomor kontrak" value={contractNumber} /><DetailField label="Nomor order" value={orderNumber} /><DetailField label="Nomor pekerjaan" value={jobNumber} /><DetailField label="Satuan kerja" value={unitName} /><DetailField label="Kelompok" value={groupName} /><DetailField label="Tanggal terbit" value={dateLabel(report.tanggal_laporan ?? reportData.tanggal_laporan)} /><DetailField label="Disiapkan oleh" value={reportData.disiapkan_oleh ?? report.pengunggah?.nama} /><DetailField label="Disahkan oleh" value={reportData.diverifikasi_oleh ?? report.verifikator_koordinator?.nama ?? "Belum disahkan"} /></dl>
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
          <h2 className="text-lg font-semibold">Informasi pelanggan</h2>
          <dl className="mt-4 grid gap-x-5 sm:grid-cols-2"><DetailField label="Nama" value={customerName} /><DetailField label="Alamat" value={reportData.alamat_pelanggan ?? job.alamat_pelanggan} /><DetailField label="Telepon" value={reportData.telepon_pelanggan ?? job.client?.telepon} /><DetailField label="Nomor surat permohonan" value={reportData.nomor_surat ?? job.nomor_surat_permohonan} /></dl>
        </section>
      </div>

      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="mb-4"><h2 className="text-lg font-semibold">Rincian pengujian</h2><p className="mt-1 text-sm text-muted-foreground">Penetapan dan metode uji yang tercatat pada laporan ini.</p></div>
        {testRows.length ? <div className="overflow-x-auto rounded-xl border"><table className="w-full min-w-[760px] border-collapse text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600"><tr><th className="px-4 py-3 font-semibold">Nomor perconto</th><th className="px-4 py-3 font-semibold">Penetapan</th><th className="px-4 py-3 font-semibold">Metode</th><th className="px-4 py-3 font-semibold">Tanggal analisis</th><th className="px-4 py-3 font-semibold">Satuan</th></tr></thead><tbody className="divide-y">{testRows.map((row, index) => <tr key={`${row.perconto_id ?? row.nomor_perconto ?? index}`} className="align-top"><td className="px-4 py-3 font-medium">{row.nomor_perconto ?? row.nomor ?? "—"}</td><td className="px-4 py-3">{row.penetapan ?? row.parameter ?? "—"}</td><td className="max-w-xl whitespace-normal px-4 py-3 text-slate-700">{row.metode ?? "—"}</td><td className="px-4 py-3">{dateLabel(row.tanggal_analisis)}</td><td className="px-4 py-3">{row.satuan || "—"}</td></tr>)}</tbody></table></div> : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Rincian pengujian belum tercatat pada snapshot laporan ini.</p>}
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-lg font-semibold">Dokumen hasil Analis</h2><p className="mt-1 text-sm text-muted-foreground">Dokumen yang diunggah pada distribusi pekerjaan ini.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{analystAttachments.length} dokumen</span></div>
        {analystAttachments.length ? <div className="divide-y overflow-hidden rounded-xl border">{analystAttachments.map((attachment) => <article key={attachment.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><FileText className="h-4 w-4" /></span><div className="min-w-0"><p className="break-all text-sm font-semibold">{attachment.name}</p><p className="mt-1 text-xs text-muted-foreground">{attachment.task || "Tugas Analis"} · {attachment.analyst || "Analis"}</p><p className="mt-1 text-xs text-muted-foreground">Diunggah {dateTimeLabel(attachment.uploadedAt ?? report.diunggah_pada)}</p>{attachment.result && <p className="mt-2 text-xs leading-5 text-slate-600">{attachment.result}</p>}</div></div><div className="flex shrink-0 gap-2"><a href={uploadedFileUrl(attachment.path, true)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-slate-50"><FileText className="h-4 w-4" />Lihat</a><a href={uploadedFileUrl(attachment.path)} download={attachment.name} className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-slate-50"><Download className="h-4 w-4" />Unduh</a></div></article>)}</div> : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Belum ada dokumen hasil Analis yang dilampirkan.</p>}
        {report.catatan_pengaju && <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700"><strong>Catatan pengajuan:</strong> {report.catatan_pengaju}</p>}
      </section>
    </main>
  );
}

function DetailField({ label, value }: { label: string; value?: unknown }) {
  const text = value == null || value === "" ? "—" : String(value);
  return <div className="border-b py-3 last:border-b-0"><dt className="text-xs font-medium text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-slate-900">{text}</dd></div>;
}

function VerificationStep({ title, status, reviewer, date }: { title: string; status: string; reviewer?: string | null; date?: string | null }) {
  const approved = status === "Disetujui" || status === "Terverifikasi";
  const pending = status === "Menunggu";
  const tone = approved ? "border-emerald-200 bg-emerald-50/60" : pending ? "border-amber-200 bg-amber-50/60" : "border-slate-200 bg-slate-50";
  const badge = approved ? "bg-emerald-100 text-emerald-800" : pending ? "bg-amber-100 text-amber-900" : "bg-slate-200 text-slate-700";
  return <li className={`rounded-xl border p-4 ${tone}`}><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{title}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge}`}>{status}</span></div><p className="mt-2 text-xs text-slate-600">{reviewer || (pending ? "Menunggu penanggung jawab" : "Belum ada pemeriksaan")}{date ? ` · ${dateLabel(date)}` : ""}</p></li>;
}
