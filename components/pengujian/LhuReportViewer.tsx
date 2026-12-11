"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";

type Row = Record<string, any>;

function dataOf<T>(value: unknown): T | null {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Object.prototype.hasOwnProperty.call(current, "data")) {
      current = current.data;
      continue;
    }
    return current as T;
  }
  return null;
}

function dateLabel(value?: string | null) {
  if (!value) return "Belum dicatat";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(date);
}

function uploadedFileUrl(value: unknown) {
  const normalized = String(value ?? "").replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function statusLabel(value?: string | null) {
  return String(value ?? "").replaceAll("_", " ").toLocaleLowerCase("id-ID").replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase("id-ID")) || "Status belum tersedia";
}

export function LhuReportViewer({ source, jobId, reportId }: { source: string; jobId: string; reportId: string }) {
  const sourceKey = source.toUpperCase();
  const jobQuery = useQuery({
    queryKey: ["pengujian", "lhu-report", sourceKey, jobId, reportId],
    queryFn: async () => dataOf<Row>(await requestHrisApi(`/api/pengujian/jobs/${sourceKey}/${jobId}`)),
  });
  const job = jobQuery.data;
  const reports: Row[] = job?.riwayat_laporan ?? (job?.laporan_terakhir ? [job.laporan_terakhir] : []);
  const report = reports.find((item) => item.id === reportId);
  const tasks: Row[] = job?.proses?.tugas ?? [];
  const reportResults: Row[] = report?.isi_laporan?.results ?? [];
  const snapshotAttachments = reportResults
    .filter((result) => result.file?.path)
    .map((result, index) => ({
      id: `${reportId}-attachment-${index}`,
      name: result.file.name || String(result.file.path).split(/[\\/]/).pop() || "Lampiran hasil Analis",
      path: result.file.path,
      task: result.file.task || result.penetapan,
      analyst: result.file.analyst || result.analis,
      result: result.hasil,
    }));
  const analystAttachments = snapshotAttachments.length
    ? snapshotAttachments
    : tasks.filter((task) => task.file_hasil).map((task) => ({
        id: task.id,
        name: String(task.file_hasil).split(/[\\/]/).pop() || "Lampiran hasil Analis",
        path: task.file_hasil,
        task: task.nama_tugas,
        analyst: task.analis?.nama,
        result: task.hasil,
      }));
  const backHref = `/dashboard/pengujian/job/${source.toLowerCase()}/${jobId}?stage=verifikasi&kembali=%2Fdashboard%2Fpengujian%2Fverifikasi`;

  if (jobQuery.isLoading) {
    return <main className="mx-auto max-w-6xl p-6"><div className="rounded-2xl border bg-white p-8 text-sm text-muted-foreground">Memuat laporan LHU…</div></main>;
  }
  if (jobQuery.isError || !job) {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-6">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke Job</Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">{apiErrorMessage(jobQuery.error, "Detail Job tidak dapat dimuat.")}</div>
      </main>
    );
  }
  if (!report || report.jenis_laporan !== "LHU") {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-6">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke Job</Link>
        <div className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">Laporan LHU ini tidak ditemukan pada Job tersebut.</div>
      </main>
    );
  }

  const heading = job.sumber === "PROYEK" ? job.nama_proyek : job.nama_pelanggan;
  const pdfUrl = uploadedFileUrl(report.file_path);

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke detail Job</Link>

      <section className="rounded-2xl border bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Laporan hasil uji laboratorium</p>
            <h1 className="mt-1 text-xl font-semibold text-slate-950">{report.nomor_laporan}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{job.nomor_job} · {job.nama_job || "Job tanpa nama"}</p>
            <p className="text-sm text-muted-foreground">{heading || job.parent_label || "Proyek / Order"} · {job.no_kontrak || job.referensi_kontrak || "Tanpa nomor kontrak"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-900">{statusLabel(report.status)}</span>
            {report.file_path && <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"><Download className="h-4 w-4" />Buka / unduh PDF</a>}
            <Button type="button" variant="outline" onClick={() => void jobQuery.refetch()} disabled={jobQuery.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${jobQuery.isFetching ? "animate-spin" : ""}`} />Muat ulang</Button>
          </div>
        </div>
        <dl className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs text-muted-foreground">Pelanggan</dt><dd className="mt-1 text-sm font-medium">{job.nama_client || job.nama_pelanggan || "Belum dicatat"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Tanggal laporan</dt><dd className="mt-1 text-sm font-medium">{dateLabel(report.tanggal_laporan)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Disusun oleh</dt><dd className="mt-1 text-sm font-medium">{report.pengunggah?.nama || "Laboratorium"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Koordinator tujuan</dt><dd className="mt-1 text-sm font-medium">{report.verifikator_koordinator?.nama || "Belum ditetapkan"}</dd></div>
        </dl>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-sky-800" /><h2 className="font-semibold">Pratinjau LHU</h2></div>
          <p className="text-xs text-muted-foreground">PDF laporan utama; lampiran hasil Analis tercantum setelah halaman laporan.</p>
        </div>
        {report.file_path ? (
          <iframe title={`Laporan ${report.nomor_laporan}`} src={pdfUrl} className="h-[75vh] min-h-[560px] w-full bg-slate-100" />
        ) : (
          <div className="p-8 text-sm text-amber-900">File PDF laporan ini belum tersedia.</div>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-950">Lampiran hasil Analis</h2>
          <p className="mt-1 text-sm text-muted-foreground">Dokumen asli yang dikirim pada tugas Analis. File PDF dan gambar juga disatukan setelah isi utama LHU; dokumen Office tetap tersedia di sini untuk dibuka atau diunduh.</p>
        </div>
        {analystAttachments.length ? (
          <div className="divide-y rounded-xl border">
            {analystAttachments.map((attachment) => (
              <article key={attachment.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="rounded-lg bg-slate-100 p-2 text-slate-700"><FileText className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{attachment.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{attachment.task || "Tugas Analis"} · {attachment.analyst || "Analis"}</p>
                    {attachment.result && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{attachment.result}</p>}
                  </div>
                </div>
                <a href={uploadedFileUrl(attachment.path)} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border px-3 py-2 text-sm font-medium text-primary hover:bg-slate-50">Buka lampiran</a>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Tidak ada file hasil yang diunggah Analis. Ringkasan hasil tetap tercantum pada PDF LHU.</p>
        )}
      </section>
    </main>
  );
}
