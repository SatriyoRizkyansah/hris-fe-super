"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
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

function uploadedFileUrl(value: unknown, inline = false) {
  const normalized = String(value ?? "").replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  const url = `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
  return inline ? `${url}?inline=1` : url;
}

function statusLabel(value?: string | null) {
  return String(value ?? "").replaceAll("_", " ").toLocaleLowerCase("id-ID").replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase("id-ID")) || "Status belum tersedia";
}

export function JobReportViewer({ source, jobId, reportId }: { source: string; jobId: string; reportId: string }) {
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
  }));
  const analystAttachments = snapshotAttachments.length ? snapshotAttachments : tasks.flatMap((task) => {
    const files: Row[] = task.dokumen_hasil?.length
      ? task.dokumen_hasil
      : task.file_hasil ? [{ path: task.file_hasil, name: String(task.file_hasil).split("/").at(-1) }] : [];
    return files.map((file, index) => ({
      id: `${task.id}-${index}`, name: file.name || "Lampiran hasil Analis", path: file.path,
      task: task.nama_tugas, analyst: task.analis?.nama, result: task.hasil,
    }));
  });
  const backHref = `/dashboard/pengujian/job/${source.toLowerCase()}/${jobId}?stage=verifikasi&kembali=%2Fdashboard%2Fpengujian%2Fverifikasi${allocation?.id ? `&alokasi=${allocation.id}` : ""}`;


  if (jobQuery.isLoading) return <main className="mx-auto max-w-6xl p-6"><div className="rounded-2xl border bg-white p-8 text-sm text-muted-foreground">Memuat dokumen hasil…</div></main>;
  if (jobQuery.isError || !job) return <main className="mx-auto max-w-6xl space-y-4 p-6"><Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke Job</Link><div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">{apiErrorMessage(jobQuery.error, "Detail Job tidak dapat dimuat.")}</div></main>;
  if (!report) return <main className="mx-auto max-w-6xl space-y-4 p-6"><Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke Job</Link><div className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">Dokumen hasil ini tidak ditemukan pada Job tersebut.</div></main>;

  const expectedOutput = inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil ?? null;
  const reportType = report.jenis_laporan as JenisBuktiHasilJob;
  const mismatch = Boolean(expectedOutput && reportType && expectedOutput !== reportType);
  const isLhu = reportType === "LHU" && !mismatch;
  const outputLabel = jobOutputLabel(reportType);
  const heading = job.sumber === "PROYEK" ? job.nama_proyek : job.nama_pelanggan;
  const pdfUrl = uploadedFileUrl(report.file_path, true);

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke detail Job</Link>
      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">{outputLabel}</p><h1 className="mt-1 text-xl font-semibold text-slate-950">{report.nomor_laporan}</h1><p className="mt-1 text-sm text-muted-foreground">{allocation?.nomor_job ?? job.nomor_job} · {allocation?.nama_job ?? job.nama_job ?? "Job tanpa nama"}</p><p className="text-sm text-muted-foreground">{heading || job.parent_label || "Proyek / Order"} · {job.no_kontrak || job.referensi_kontrak || "Tanpa nomor kontrak"}</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-900">{statusLabel(report.status)}</span>{report.file_path && !mismatch && <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"><Download className="h-4 w-4" />Buka / unduh PDF</a>}<Button type="button" variant="outline" onClick={() => void jobQuery.refetch()} disabled={jobQuery.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${jobQuery.isFetching ? "animate-spin" : ""}`} />Muat ulang</Button></div>
        </div>
        <dl className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4"><div><dt className="text-xs text-muted-foreground">Pelanggan</dt><dd className="mt-1 text-sm font-medium">{job.nama_client || job.nama_pelanggan || "Belum dicatat"}</dd></div><div><dt className="text-xs text-muted-foreground">Tanggal laporan</dt><dd className="mt-1 text-sm font-medium">{dateLabel(report.tanggal_laporan)}</dd></div><div><dt className="text-xs text-muted-foreground">Disusun oleh</dt><dd className="mt-1 text-sm font-medium">{report.pengunggah?.nama || "Belum dicatat"}</dd></div>{isLhu && <div><dt className="text-xs text-muted-foreground">Koordinator tujuan</dt><dd className="mt-1 text-sm font-medium">{report.verifikator_koordinator?.nama || "Belum ditetapkan"}</dd></div>}</dl>
      </section>

      {mismatch ? (
        <section role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950"><h2 className="font-semibold">Jenis dokumen tidak sesuai dengan keluaran Job</h2><p className="mt-1 leading-6">Job ini mengharapkan <strong>{jobOutputLabel(expectedOutput)}</strong>, tetapi dokumen tersimpan sebagai <strong>{outputLabel}</strong>. Pratinjau disembunyikan agar dokumen dengan format yang salah tidak dianggap sebagai hasil final. Minta revisi pada dokumen lalu ajukan ulang sesuai keluaran Job.</p></section>
      ) : isLhu ? (
        <>
          <section className="overflow-hidden rounded-2xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-sky-800" /><h2 className="font-semibold">Pratinjau LHU</h2></div><p className="text-xs text-muted-foreground">PDF LHU disusun sistem; file hasil Analis dilampirkan setelah halaman laporan.</p></div>{report.file_path ? <iframe title={`LHU ${report.nomor_laporan}`} src={pdfUrl} className="h-[75vh] min-h-[560px] w-full bg-slate-100" /> : <div className="p-8 text-sm text-amber-900">File PDF LHU belum tersedia.</div>}</section>
          <section className="rounded-2xl border bg-white p-5 shadow-sm"><div className="mb-4"><h2 className="font-semibold text-slate-950">Lampiran hasil Analis</h2><p className="mt-1 text-sm text-muted-foreground">Dokumen asli yang dikirim pada tugas Analis.</p></div>{analystAttachments.length ? <div className="divide-y rounded-xl border">{analystAttachments.map((attachment) => <article key={attachment.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><span className="rounded-lg bg-slate-100 p-2 text-slate-700"><FileText className="h-4 w-4" /></span><div className="min-w-0"><p className="truncate text-sm font-medium">{attachment.name}</p><p className="mt-1 text-xs text-muted-foreground">{attachment.task || "Tugas Analis"} · {attachment.analyst || "Analis"}</p>{attachment.result && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{attachment.result}</p>}</div></div><a href={uploadedFileUrl(attachment.path)} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border px-3 py-2 text-sm font-medium text-primary hover:bg-slate-50">Buka lampiran</a></article>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Tidak ada lampiran hasil Analis. Ringkasan hasil tercantum pada PDF LHU.</p>}</section>
        </>
      ) : (
        <section className="overflow-hidden rounded-2xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-sky-800" /><h2 className="font-semibold">Dokumen {outputLabel} yang diunggah</h2></div><p className="text-xs text-muted-foreground">Dokumen asli ditampilkan tanpa dibuat ulang oleh sistem.</p></div>{report.file_path ? <iframe title={`${outputLabel} ${report.nomor_laporan}`} src={pdfUrl} className="h-[75vh] min-h-[560px] w-full bg-slate-100" /> : <div className="p-8 text-sm text-amber-900">File dokumen hasil belum tersedia.</div>}{report.catatan_pengaju && <p className="border-t px-5 py-4 text-sm leading-6 text-slate-700"><strong>Catatan pengajuan:</strong> {report.catatan_pengaju}</p>}</section>
      )}
    </main>
  );
}
