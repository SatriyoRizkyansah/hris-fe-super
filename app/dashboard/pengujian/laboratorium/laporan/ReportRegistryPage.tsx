"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, FileCheck2, FilePlus2, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table";
import PengujianWorkPage from "../../PengujianWorkPage";
import { SubmitLhsDraftButton } from "@/components/pengujian/SubmitLhsDraftButton";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { useCurrentUser } from "@/lib/api/hooks";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type ReportPageKind = "sertifikat" | "lhu" | "lhs" | "penyerahan";
type CreateKind = "sertifikat" | "lhu" | "lhs";
type Candidate = { job: Row; stage: "laporan"; title: string; description: string; scope?: string | null };
type ReportItem = { job: Row; evidence: Row };
type CertificateItem = { job: Row; certificate: Row; sample?: Row };
type ReviewTarget = { job: Row; evidence: Row; kind: "report" | "certificate" };

const reportPages: Array<{ id: ReportPageKind; label: string; description: string }> = [
  { id: "sertifikat", label: "Sertifikat Kalibrasi", description: "Sertifikat alat pelanggan, status penerbitan, dan riwayat versinya." },
  { id: "lhu", label: "Laporan Hasil Uji", description: "LHU yang sudah diajukan untuk verifikasi atau sudah terbit." },
  { id: "lhs", label: "Laporan Hasil Studi", description: "LHS dan dokumen hasil pekerjaan yang sudah dibuat." },
  { id: "penyerahan", label: "Penyerahan Dokumen", description: "Bukti dokumen hasil yang diserahkan kepada pelanggan Retail." },
];

function responseRows(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function totalPages(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    const pages = Number(current.pagination?.total_pages);
    if (Number.isFinite(pages) && pages > 0) return pages;
    current = current.data;
  }
  return 1;
}

async function fetchAllPages(path: string, params: Record<string, string>) {
  const limit = "100";
  const first = await requestHrisApi(`${path}?${new URLSearchParams({ ...params, page: "1", limit })}`);
  const pages = totalPages(first);
  const rows = responseRows(first);
  if (pages <= 1) return rows;
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, index) =>
    requestHrisApi(`${path}?${new URLSearchParams({ ...params, page: String(index + 2), limit })}`),
  ));
  return [...rows, ...rest.flatMap(responseRows)];
}

function outputOf(job: Row) {
  return String(job.jenis_bukti_hasil ?? inferJobOutput(job.kategori_job, job.ada_sampel) ?? "");
}

function dateText(value: unknown) {
  if (!value) return "Belum tercatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum tercatat" : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function statusText(value: unknown) {
  const status = String(value ?? "BELUM_DIAJUKAN");
  const labels: Record<string, string> = {
    FINAL_VERIFIED: "Terbit",
    BELUM_DIAJUKAN: "Belum diajukan",
    DRAFT: "Draf",
    PERLU_REVISI: "Perlu revisi",
    MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
    MENUNGGU_L1: "Menunggu Koordinator",
    MENUNGGU_L2: "Menunggu Kepala Balai",
    DISETUJUI: "Disetujui",
  };
  return labels[status] ?? status.replaceAll("_", " ").toLocaleLowerCase("id-ID").replace(/(^|\s)\S/g, (character) => character.toLocaleUpperCase("id-ID"));
}

function statusClass(value: unknown) {
  const status = String(value ?? "").toUpperCase();
  if (status === "FINAL_VERIFIED" || status === "DISETUJUI" || status === "SELESAI" || status.includes("DITERIMA")) return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (status.includes("REVISI") || status.includes("DITOLAK") || status.includes("DIBATALKAN")) return "border-rose-200 bg-rose-50 text-rose-800";
  if (status.includes("MENUNGGU") || status.includes("BELUM")) return "border-amber-200 bg-amber-50 text-amber-900";
  if (status === "DRAFT") return "border-slate-200 bg-slate-100 text-slate-700";
  return "border-sky-200 bg-sky-50 text-sky-800";
}

function StatusPill({ status, label }: { status: unknown; label?: string }) {
  return <span className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>{label ?? statusText(status)}</span>;
}

function titleOf(job: Row) {
  return String(job.nama_job ?? job.nama_pekerjaan ?? job.nama_proyek ?? job.nama_pelanggan ?? "Job tanpa nama");
}

function jobContext(job: Row) {
  const source = job.sumber === "RETAIL" ? "Retail" : "Proyek";
  const customer = job.nama_client ?? job.nama_pelanggan ?? job.nama_proyek;
  const unit = job.unit?.nama_unit ?? job.unit_pelaksana?.nama_unit;
  return [source, customer, unit].filter(Boolean).join(" · ");
}

function latestReport(job: Row): Row | null {
  if (job.laporan_terakhir) return job.laporan_terakhir;
  const reports: Row[] = job.riwayat_laporan ?? [];
  return [...reports].sort((left, right) => Number(right.versi ?? 0) - Number(left.versi ?? 0))[0] ?? null;
}

function latestCertificates(job: Row): CertificateItem[] {
  const latestBySample = new Map<string, Row>();
  for (const certificate of job.sertifikat_kalibrasi_list ?? []) {
    const sampleId = String(certificate.perconto_id ?? certificate.id);
    if (!latestBySample.has(sampleId)) latestBySample.set(sampleId, certificate);
  }
  return [...latestBySample.values()].map((certificate) => ({
    job,
    certificate,
    sample: (job.perconto_list ?? []).find((sample: Row) => String(sample.id) === String(certificate.perconto_id)),
  }));
}

function jobDetailHref(candidate: Candidate, returnTo: string) {
  const params = new URLSearchParams({ stage: candidate.stage, kembali: returnTo });
  if (candidate.scope) params.set("alokasi", candidate.scope);
  return `/dashboard/pengujian/job/${String(candidate.job.sumber).toLowerCase()}/${candidate.job.id}?${params.toString()}`;
}

function registryPath(kind: ReportPageKind) {
  const base = "/dashboard/pengujian/laboratorium/laporan";
  if (kind === "lhu") return `${base}/lhu`;
  if (kind === "sertifikat") return `${base}/sertifikat-kalibrasi`;
  if (kind === "lhs") return `${base}/lhs`;
  return `${base}/penyerahan`;
}

function canReviewReport(status: unknown, role: string) {
  const currentStatus = String(status ?? "");
  if (!["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1"].includes(currentStatus)) return false;
  return role === "superadmin"
    || (currentStatus === "MENUNGGU_KETUA_KELOMPOK" && role === "ketua_kelompok")
    || (currentStatus === "MENUNGGU_L1" && role === "koordinator");
}

function canReviewCertificate(status: unknown, role: string) {
  const currentStatus = String(status ?? "");
  if (!["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"].includes(currentStatus)) return false;
  return role === "superadmin"
    || (currentStatus === "MENUNGGU_KETUA_KELOMPOK" && role === "ketua_kelompok")
    || (currentStatus === "MENUNGGU_L1" && role === "koordinator")
    || (currentStatus === "MENUNGGU_L2" && role === "pimpinan");
}

function fileUrl(path: unknown) {
  const normalized = String(path ?? "").replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  if (!normalized) return "#";
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function todayDateValue() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function ReportRegistryPage({ kind }: { kind: ReportPageKind }) {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  // Query cache may already contain the user/data on client navigation.
  // Keep the first browser render identical to the server before showing actions.
  const role = hydrated ? String(user.data?.role ?? "").toLowerCase() : "";
  const [createKind, setCreateKind] = useState<CreateKind | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<{ candidate: Candidate; kind: CreateKind } | null>(null);
  const [candidateQuery, setCandidateQuery] = useState("");
  const [search, setSearch] = useState("");
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [issueDate, setIssueDate] = useState(todayDateValue);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const reportJobsQuery = useQuery({
    queryKey: ["pengujian", "hasil-dokumen", "registry"],
    queryFn: () => fetchAllPages("/api/pengujian/antrean", { tahap: "LAPORAN" }),
    enabled: kind !== "penyerahan",
    staleTime: 20_000,
    refetchOnMount: "always",
  });
  const retailJobsQuery = useQuery({
    queryKey: ["retail", "hasil-dokumen", "penyerahan"],
    queryFn: () => fetchAllPages("/api/retail/jobs", {}),
    enabled: kind === "penyerahan",
    staleTime: 20_000,
    refetchOnMount: "always",
  });

  const jobs: Row[] = hydrated ? reportJobsQuery.data ?? [] : [];
  const reports = useMemo<ReportItem[]>(() => {
    const unique = new Map<string, ReportItem>();
    for (const job of jobs) {
      const evidence = latestReport(job);
      if (!evidence) continue;
      const key = String(evidence.id ?? `${job.sumber}:${job.id}:${job.retail_scope_id ?? ""}:${evidence.jenis_laporan}`);
      if (!unique.has(key)) unique.set(key, { job, evidence });
    }
    return [...unique.values()].sort((left, right) => String(right.evidence.diunggah_pada ?? "").localeCompare(String(left.evidence.diunggah_pada ?? "")));
  }, [jobs]);

  const certificates = useMemo<CertificateItem[]>(() => {
    const unique = new Map<string, CertificateItem>();
    for (const job of jobs) {
      if (outputOf(job) !== "SERTIFIKAT_KALIBRASI") continue;
      for (const item of latestCertificates(job)) unique.set(`${job.sumber}:${job.id}:${item.certificate.perconto_id}`, item);
    }
    return [...unique.values()].sort((left, right) => String(right.certificate.nomor_sertifikat ?? "").localeCompare(String(left.certificate.nomor_sertifikat ?? "")));
  }, [jobs]);

  const reportCandidates = useMemo<Record<CreateKind, Candidate[]>>(() => {
    const lhu: Candidate[] = [];
    const lhs: Candidate[] = [];
    const sertifikat: Candidate[] = [];
    const unique = new Set<string>();
    for (const job of jobs) {
      const output = outputOf(job);
      const evidence = latestReport(job);
      const revising = evidence?.status === "PERLU_REVISI";
      const savedDraft = evidence?.status === "DRAFT";
      const scope = job.retail_scope_id ?? evidence?.retail_job_alokasi_id ?? null;
      const key = `${job.sumber}:${job.id}:${scope ?? ""}`;
      if (unique.has(key)) continue;
      unique.add(key);

      const activeTasks = (job.proses?.tugas ?? []).filter((task: Row) => task.status !== "DITARIK");
      const lhuReady = activeTasks.length > 0 && activeTasks.every((task: Row) => task.status === "DISETUJUI_KETUA");
      if (output === "LHU" && lhuReady && (savedDraft || revising || !evidence)) {
        const readiness = savedDraft ? "Draf tersimpan" : revising ? "Perlu revisi" : "Validasi Lab dan Ketua selesai";
        lhu.push({ job, stage: "laporan", title: `${job.nomor_job} · ${titleOf(job)}`, description: `${jobContext(job)} · ${readiness}`, scope });
      }
      if (["LHS", "LAPORAN_TENAGA_AHLI", "DOKUMEN_HASIL"].includes(output) && (savedDraft || revising || !evidence)) {
        const lhsReadiness = savedDraft ? "Draf tersimpan" : revising ? "Perlu revisi" : output !== "LHS" ? jobOutputLabel(output as any) : job.proses?.status === "SIAP_DISUSUN_LHS" ? "Pekerjaan teknis ditandai siap" : "Perlu konfirmasi kesiapan teknis Ketua Kelompok";
        lhs.push({ job, stage: "laporan", title: `${job.nomor_job} · ${titleOf(job)}`, description: `${jobContext(job)} · ${lhsReadiness}`, scope });
      }
      if (output === "SERTIFIKAT_KALIBRASI" && lhuReady) {
        const existing = new Map(latestCertificates(job).map((item) => [String(item.certificate.perconto_id), item.certificate]));
        const missing = (job.perconto_list ?? []).filter((sample: Row) => !existing.has(String(sample.id)) || existing.get(String(sample.id))?.status === "PERLU_REVISI");
        if (missing.length) sertifikat.push({ job, stage: "laporan", title: `${job.nomor_job} · ${titleOf(job)}`, description: `${jobContext(job)} · ${missing.length} alat siap dibuatkan sertifikat`, scope });
      }
    }
    return { lhu, lhs, sertifikat };
  }, [jobs]);

  const retailJobs: Row[] = hydrated ? retailJobsQuery.data ?? [] : [];
  const handoverRows = useMemo(() => retailJobs.flatMap((job) => {
    const expectedOutput = outputOf(job);
    if (!expectedOutput) return [];
    const latest = (job.bukti_hasil_list ?? []).find((report: Row) => report.jenis_laporan === expectedOutput);
    const legacyType = expectedOutput === "LHU" ? "BUKTI_SERAH_TERIMA_LHU" : expectedOutput === "LHS" ? "BUKTI_SERAH_TERIMA_LHS" : null;
    const document = (job.dokumen ?? []).find((item: Row) => item.jenis === "BUKTI_SERAH_TERIMA_HASIL" || (legacyType && item.jenis === legacyType));
    if (!document && latest?.status !== "FINAL_VERIFIED") return [];
    const state = document ? "TERSERAHKAN" : job.invoice?.status === "LUNAS" ? "SIAP_DISERAHKAN" : "MENUNGGU_INVOICE";
    return [{ job, document, latest, state }];
  }).sort((left, right) => String(right.document?.created_at ?? right.latest?.diunggah_pada ?? "").localeCompare(String(left.document?.created_at ?? left.latest?.diunggah_pada ?? ""))), [retailJobs]);

  const queryText = search.trim().toLocaleLowerCase("id-ID");
  const visibleReports = reports.filter(({ job, evidence }) => {
    const inTab = kind === "lhu" ? evidence.jenis_laporan === "LHU" : ["LHS", "LAPORAN_TENAGA_AHLI", "DOKUMEN_HASIL"].includes(String(evidence.jenis_laporan));
    return inTab && (!queryText || `${job.nomor_job} ${titleOf(job)} ${jobContext(job)} ${evidence.nomor_laporan}`.toLocaleLowerCase("id-ID").includes(queryText));
  });
  const visibleCertificates = certificates.filter(({ job, certificate, sample }) => !queryText || `${job.nomor_job} ${titleOf(job)} ${jobContext(job)} ${certificate.nomor_sertifikat} ${sample?.nomor_perconto} ${sample?.sifat_perconto}`.toLocaleLowerCase("id-ID").includes(queryText));
  const visibleHandovers = handoverRows.filter(({ job, document }) => !queryText || `${job.nomor_job} ${job.nomor_order_pilt} ${job.nama_pelanggan} ${job.nama_pekerjaan} ${document?.nama_penerima}`.toLocaleLowerCase("id-ID").includes(queryText));

  const createTitle = createKind === "lhu" ? "Buat LHU" : createKind === "sertifikat" ? "Buat Sertifikat Kalibrasi" : "Buat Laporan Hasil Studi";
  const candidates = createKind ? reportCandidates[createKind].filter((candidate) => !candidateQuery.trim() || `${candidate.title} ${candidate.description}`.toLocaleLowerCase("id-ID").includes(candidateQuery.trim().toLocaleLowerCase("id-ID"))) : [];
  const canCreateCurrent = kind === "lhu" || kind === "sertifikat"
    ? ["superadmin", "laboratorium"].includes(role)
    : ["superadmin", "ketua_kelompok"].includes(role);
  const createCount = kind === "lhu" ? reportCandidates.lhu.length : kind === "sertifikat" ? reportCandidates.sertifikat.length : reportCandidates.lhs.length;
  const createKindForPage: CreateKind = kind === "lhu" ? "lhu" : kind === "sertifikat" ? "sertifikat" : "lhs";
  const selectedPage = reportPages.find((page) => page.id === kind)!;

  function openReview(target: ReviewTarget) {
    setReviewTarget(target);
    setReviewNote("");
    setReviewError("");
    setIssueDate(target.kind === "certificate" && target.evidence.tanggal_terbit ? String(target.evidence.tanggal_terbit).slice(0, 10) : todayDateValue());
  }

  async function submitReview(decision: "SETUJU" | "PERLU_REVISI") {
    if (!reviewTarget || reviewBusy || (decision === "PERLU_REVISI" && !reviewNote.trim())) return;
    const { job, evidence } = reviewTarget;
    const isFinalCertificateReview = reviewTarget.kind === "certificate" && evidence.status === "MENUNGGU_L2";
    const path = reviewTarget.kind === "certificate"
      ? `/api/pengujian/jobs/${String(job.sumber)}/${job.id}/sertifikat-kalibrasi/${evidence.id}/verifikasi`
      : `/api/${job.sumber === "PROYEK" ? "proyek" : "retail"}/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`;

    setReviewBusy(true);
    setReviewError("");
    try {
      await requestHrisApi(path, {
        method: "POST",
        body: JSON.stringify({
          keputusan: decision,
          ...(reviewNote.trim() ? { catatan: reviewNote.trim() } : {}),
          ...(isFinalCertificateReview && decision === "SETUJU" ? { tanggal_terbit: issueDate } : {}),
        }),
      });
      setReviewTarget(null);
      setReviewNote("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pengujian", "hasil-dokumen", "registry"] }),
        queryClient.invalidateQueries({ queryKey: ["pengujian", "hasil-dokumen"] }),
        queryClient.invalidateQueries({ queryKey: ["retail", "hasil-dokumen"] }),
      ]);
    } catch (error) {
      setReviewError(apiErrorMessage(error, "Verifikasi gagal disimpan. Coba lagi."));
    } finally {
      setReviewBusy(false);
    }
  }

  return <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
    <header className="flex flex-col gap-4 rounded-2xl border bg-white p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between">
      <div className="flex gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><FileText className="size-6" /></div>
        <div><p className="text-sm font-medium text-indigo-700">Pusat Operasional · Hasil &amp; Dokumen</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Dokumen Hasil Pengujian</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Tinjau dokumen yang sudah dibuat, status verifikasinya, dan dokumen yang siap diserahkan. Pembuatan dimulai dengan memilih Job yang memenuhi prasyarat.</p></div>
      </div>
      <Button variant="outline" onClick={() => {
        void queryClient.invalidateQueries({ queryKey: ["pengujian", "hasil-dokumen"] });
        void queryClient.invalidateQueries({ queryKey: ["retail", "hasil-dokumen"] });
      }} disabled={reportJobsQuery.isFetching || retailJobsQuery.isFetching}>
        <RefreshCw className={`mr-2 size-4 ${reportJobsQuery.isFetching || retailJobsQuery.isFetching ? "animate-spin" : ""}`} /> Segarkan
      </Button>
    </header>

    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Daftar dokumen</p><h2 className="mt-1 text-xl font-semibold">{selectedPage.label}</h2><p className="mt-1 text-sm text-muted-foreground">{selectedPage.description}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nomor Job, pelanggan, atau dokumen" className="h-10 w-full sm:w-72" />
            {kind !== "penyerahan" && canCreateCurrent && <Button onClick={() => { setCreateKind(createKindForPage); setCandidateQuery(""); }}><FilePlus2 className="mr-2 size-4" />{kind === "lhu" ? "Buat LHU" : kind === "sertifikat" ? "Buat Sertifikat Kalibrasi" : "Buat Laporan Hasil Studi"}</Button>}
          </div>
        </div>

        {!hydrated || reportJobsQuery.isLoading ? <LoadingState label="Memuat daftar hasil dan dokumen…" /> : reportJobsQuery.isError ? <ErrorState message={apiErrorMessage(reportJobsQuery.error, "Daftar dokumen gagal dimuat.")} /> : null}

        {hydrated && !reportJobsQuery.isLoading && !reportJobsQuery.isError && kind === "sertifikat" && <>
          <RegistrySummary readyCount={reportCandidates.sertifikat.length} readyLabel="Job siap dibuatkan sertifikat" recordCount={visibleCertificates.length} recordLabel="sertifikat tercatat" />
          <DataTable<CertificateItem>
            rows={visibleCertificates}
            rowKey={(row) => `${row.job.id}:${row.certificate.perconto_id}`}
            hideSearch
            tableClassName="min-w-[68rem]"
            emptyMessage={reportCandidates.sertifikat.length ? "Job siap sertifikat tersedia. Pilih tombol Buat Sertifikat Kalibrasi." : "Belum ada sertifikat kalibrasi yang tercatat."}
            columns={[
              { key: "sertifikat", header: "Sertifikat", render: ({ certificate }) => <div><p className="font-semibold">{certificate.nomor_sertifikat || "Belum bernomor"}</p><p className="mt-1 text-xs text-muted-foreground">Versi {certificate.versi ?? 1}</p></div> },
              { key: "alat", header: "Alat", render: ({ sample, certificate }) => <div><p className="font-medium">{certificate.nama_alat || sample?.sifat_perconto || "Alat pelanggan"}</p><p className="mt-1 text-xs text-muted-foreground">{sample?.nomor_perconto || certificate.no_kode_alat || "Nomor alat belum tercatat"}</p></div> },
              { key: "job", header: "Job / pelanggan", render: ({ job }) => <div><p className="font-medium">{job.nomor_job} · {titleOf(job)}</p><p className="mt-1 text-xs text-muted-foreground">{jobContext(job)}</p></div> },
              { key: "status", header: "Status", render: ({ certificate }) => <StatusPill status={certificate.status} /> },
              { key: "aksi", header: "Aksi", className: "text-right", render: ({ job, certificate }) => <div className="flex flex-wrap justify-end gap-2">
                {certificate.file_path && <a className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted" href={fileUrl(certificate.file_path)} target="_blank" rel="noreferrer">Buka PDF</a>}
                {canReviewCertificate(certificate.status, role) ? <Button size="sm" onClick={() => openReview({ job, evidence: certificate, kind: "certificate" })}>Verifikasi <Check className="ml-2 size-4" /></Button> : <Link className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted" href={jobDetailHref({ job, stage: "laporan", title: titleOf(job), description: "" }, registryPath("sertifikat"))}>Buka Job <ArrowUpRight className="size-4" /></Link>}
              </div> },
            ]}
          />
        </>}

        {hydrated && !reportJobsQuery.isLoading && !reportJobsQuery.isError && (kind === "lhu" || kind === "lhs") && <>
          <RegistrySummary readyCount={kind === "lhu" ? reportCandidates.lhu.length : reportCandidates.lhs.length} readyLabel={kind === "lhu" ? "Job siap dibuatkan LHU" : "Job siap dibuatkan dokumen"} recordCount={visibleReports.length} recordLabel="dokumen sudah dibuat" />
          <DataTable<ReportItem>
            rows={visibleReports}
            rowKey={(row) => String(row.evidence.id)}
            hideSearch
            tableClassName="min-w-[72rem]"
            emptyMessage={createCount ? "Job siap disusun tersedia. Pilih Job melalui tombol buat di atas." : kind === "lhu" ? "Belum ada LHU yang dibuat." : "Belum ada laporan hasil studi yang dibuat."}
            columns={[
              { key: "nomor", header: "Nomor dokumen", render: ({ evidence }) => <div><p className="font-semibold">{evidence.nomor_laporan || "Belum bernomor"}</p><p className="mt-1 text-xs text-muted-foreground">Versi {evidence.versi ?? 1}</p></div> },
              { key: "job", header: "Job / pelanggan", render: ({ job }) => <div><p className="font-medium">{job.nomor_job} · {titleOf(job)}</p><p className="mt-1 text-xs text-muted-foreground">{jobContext(job)}</p></div> },
              { key: "pengajuan", header: "Pengajuan", render: ({ evidence }) => <div><p>{dateText(evidence.diunggah_pada ?? evidence.tanggal_laporan)}</p><p className="mt-1 text-xs text-muted-foreground">{evidence.pengunggah?.nama || "Pengaju belum tercatat"}</p></div> },
              { key: "status", header: "Status", render: ({ evidence }) => <StatusPill status={evidence.status} /> },
              { key: "aksi", header: "Aksi", className: "w-52 whitespace-nowrap text-right", render: ({ job, evidence }) => <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                {kind === "lhs" && evidence.status === "DRAFT" && canCreateCurrent && <SubmitLhsDraftButton source={job.sumber} jobId={job.id} report={evidence as any} />}
                {kind === "lhu" && evidence.status === "DRAFT" && canCreateCurrent && <Link className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90" href={jobDetailHref({ job, stage: "laporan", title: titleOf(job), description: "Lanjutkan pengajuan draft LHU", scope: evidence.retail_job_alokasi_id ?? job.retail_scope_id ?? null }, registryPath("lhu"))}>Ajukan LHU <ArrowUpRight className="size-3.5" /></Link>}
                <Link className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted" href={`/dashboard/pengujian/laporan/${String(job.sumber).toLowerCase()}/${job.id}/${evidence.id}?kembali=${encodeURIComponent(registryPath(kind))}`}>Detail <ArrowUpRight className="size-3.5" /></Link>
                {canReviewReport(evidence.status, role) && (role === "superadmin" || !user.data?.id || !evidence.diunggah_oleh_id || String(evidence.diunggah_oleh_id) !== String(user.data.id)) && <Button size="sm" className="h-8 gap-1.5 px-2.5 text-xs" onClick={() => openReview({ job, evidence, kind: "report" })}>Verifikasi <Check className="size-3.5" /></Button>}
              </div> },
            ]}
          />
        </>}

        {kind === "penyerahan" && <>
          {!hydrated || retailJobsQuery.isLoading ? <LoadingState label="Memuat penyerahan dokumen Retail…" /> : retailJobsQuery.isError ? <ErrorState message={apiErrorMessage(retailJobsQuery.error, "Daftar penyerahan dokumen gagal dimuat.")} /> : null}
          {hydrated && !retailJobsQuery.isLoading && !retailJobsQuery.isError && <>
            <RegistrySummary readyCount={handoverRows.filter(({ state }) => state === "SIAP_DISERAHKAN").length} readyLabel="Menunggu pencatatan serah terima" recordCount={visibleHandovers.length} recordLabel="dokumen dalam proses / tercatat" />
            <DataTable<{ job: Row; document: Row | undefined; latest: Row | undefined; state: string }>
              rows={visibleHandovers}
              rowKey={(row) => String(row.job.id)}
              hideSearch
              tableClassName="min-w-[68rem]"
              emptyMessage="Dokumen hasil Retail yang sudah final akan muncul di sini sampai bukti serah terimanya tercatat."
              columns={[
                { key: "order", header: "Order / Job", render: ({ job }) => <div><p className="font-semibold">{job.nomor_job || job.nomor_order_pilt}</p><p className="mt-1 text-xs text-muted-foreground">{titleOf(job)}</p></div> },
                { key: "pelanggan", header: "Pelanggan", render: ({ job }) => job.nama_pelanggan || job.client?.nama || "Belum tercatat" },
                { key: "keluaran", header: "Dokumen hasil", render: ({ job }) => jobOutputLabel(outputOf(job) as any) },
                { key: "status", header: "Status penyerahan", render: ({ state }) => <StatusPill status={state} label={state === "TERSERAHKAN" ? "Diserahkan" : state === "SIAP_DISERAHKAN" ? "Siap diserahkan" : "Menunggu invoice lunas"} /> },
                { key: "info", header: "Rincian", render: ({ job, document, latest }) => document ? `${document.nama_penerima || "Pelanggan"} · ${dateText(document.tanggal_serah_terima)}` : `Hasil ${latest?.nomor_laporan || "final"} · invoice ${job.invoice?.nomor_invoice || statusText(job.invoice?.status)}` },
                { key: "aksi", header: "Aksi", className: "text-right", render: ({ job, document }) => <div className="flex flex-wrap justify-end gap-2">{document?.path_file && <a className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted" href={fileUrl(document.path_file)} target="_blank" rel="noreferrer"><FileCheck2 className="size-4" />Bukti serah terima</a>}<Link className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted" href={`/dashboard/retail/${job.id}`}>Buka order <ArrowUpRight className="size-4" /></Link></div> },
              ]}
            />
          </>}
        </>}
      </CardContent>
    </Card>

    <Dialog open={Boolean(createKind)} onOpenChange={(open) => { if (!open) { setCreateKind(null); setCandidateQuery(""); } }}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0" showCloseButton>
        <DialogHeader className="border-b bg-indigo-50/70 px-5 py-4 pr-14 sm:px-6"><DialogTitle>{createTitle}</DialogTitle><DialogDescription>{createKind === "lhu" ? "Pilih Job setelah semua hasil tugas lolos pemeriksaan Laboratorium dan Ketua Kelompok. Draft disimpan dulu sebelum diajukan ke Koordinator." : createKind === "lhs" ? "Pilih Job untuk meninjau kesiapan pekerjaan teknis. Ketua Kelompok perlu menandainya siap sebelum form LHS dibuka." : "Pilih Job yang sudah memenuhi prasyarat untuk menyusun sertifikat kalibrasi."}</DialogDescription></DialogHeader>
        <div className="min-h-0 space-y-3 overflow-y-auto p-4 sm:p-6">
          <Input value={candidateQuery} onChange={(event) => setCandidateQuery(event.target.value)} placeholder="Cari nomor Job, pekerjaan, atau pelanggan" className="h-10" />
          {reportJobsQuery.isLoading ? <LoadingState label="Memuat Job yang siap…" /> : candidates.length ? candidates.map((candidate) => <div key={`${candidate.job.sumber}:${candidate.job.id}:${candidate.scope ?? ""}`} className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><h3 className="font-semibold">{candidate.title}</h3><p className="mt-1 text-sm text-muted-foreground">{candidate.description}</p></div>
            <Button type="button" className="shrink-0" onClick={() => {
              if (!createKind) return;
              setSelectedCandidate({ candidate, kind: createKind });
              setCreateKind(null);
            }}>Pilih Job <ArrowUpRight className="ml-2 size-4" /></Button>
          </div>) : <EmptyState title="Tidak ada Job yang siap" description={createKind === "lhu" ? "Job akan muncul setelah seluruh tugas aktif disetujui Laboratorium dan Ketua Kelompok." : "Job akan muncul setelah keluaran Job ditentukan dan pekerjaan teknis dimulai."} />}
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(reviewTarget)} onOpenChange={(open) => {
      if (!open && !reviewBusy) {
        setReviewTarget(null);
        setReviewNote("");
        setReviewError("");
      }
    }}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0" showCloseButton>
        {reviewTarget && (() => {
          const { job, evidence } = reviewTarget;
          const isCertificate = reviewTarget.kind === "certificate";
          const isFinalCertificateReview = isCertificate && evidence.status === "MENUNGGU_L2";
          const reviewTitle = isCertificate ? "Verifikasi sertifikat kalibrasi" : `Verifikasi ${evidence.jenis_laporan === "LHU" ? "LHU" : "laporan hasil"}`;
          const documentNumber = isCertificate ? evidence.nomor_sertifikat : evidence.nomor_laporan;
          const submittedAt = evidence.diunggah_pada ?? evidence.tanggal_laporan ?? evidence.created_at;
          const reviewStage = evidence.status === "MENUNGGU_KETUA_KELOMPOK"
            ? "Validasi Ketua Kelompok"
            : evidence.status === "MENUNGGU_L1"
              ? "Verifikasi Koordinator"
              : evidence.status === "MENUNGGU_L2" ? "Verifikasi final" : "Pemeriksaan";
          return <>
            <DialogHeader className="shrink-0 border-b bg-slate-50 px-5 py-5 pr-14 sm:px-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{reviewStage}</p>
              <DialogTitle className="mt-1 text-xl">{reviewTitle}</DialogTitle>
              <DialogDescription className="mt-1 break-words text-sm leading-relaxed">{documentNumber || "Dokumen belum bernomor"}</DialogDescription>
            </DialogHeader>
            <div className="min-h-0 min-w-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="rounded-xl border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Pelanggan</p><p className="mt-1 break-words font-semibold text-slate-950">{job.nama_pelanggan ?? job.nama_client ?? titleOf(job)}</p></div>
                  <StatusPill status={evidence.status} />
                </div>
                <dl className="mt-4 grid gap-4 border-t pt-4 text-sm sm:grid-cols-2">
                  <div className="min-w-0 sm:col-span-2"><dt className="text-xs text-muted-foreground">Pekerjaan</dt><dd className="mt-1 break-words font-medium">{titleOf(job)}</dd><dd className="mt-1 break-all text-xs text-muted-foreground">{job.nomor_job}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Tanggal pengajuan</dt><dd className="mt-1">{dateText(submittedAt)}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Diajukan oleh</dt><dd className="mt-1">{evidence.pengunggah?.nama || "Belum tercatat"}</dd></div>
                  {!isCertificate && <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Verifikator tujuan</dt><dd className="mt-1">{evidence.verifikator_koordinator?.nama || "Belum ditentukan"}</dd></div>}
                </dl>
                {isCertificate && <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">Alat: {evidence.nama_alat || "Belum dicantumkan"} · pemilik: {evidence.nama_pemilik || "Belum dicantumkan"}</p>}
              </div>
              {evidence.file_path && <a href={fileUrl(evidence.file_path)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border bg-white px-3 text-sm font-medium text-primary hover:bg-slate-50"><FileText className="size-4" />{isCertificate ? "Lihat sertifikat" : evidence.jenis_laporan === "LHU" ? "Lihat LHU" : "Lihat dokumen"}</a>}
              {isFinalCertificateReview && <label className="grid gap-1.5 text-sm font-medium">Tanggal terbit sertifikat *<Input required type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} className="h-10" /></label>}
              <label className="grid gap-2 text-sm font-medium">Catatan verifikasi<span className="text-xs font-normal text-muted-foreground">Wajib diisi jika meminta revisi.</span><textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} rows={4} className="min-h-28 w-full min-w-0 resize-y rounded-lg border bg-white px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" placeholder="Tuliskan catatan atau perbaikan yang diperlukan…" /></label>
              {reviewError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{reviewError}</p>}
            </div>
            <DialogFooter className="!m-0 w-full shrink-0 border-t bg-slate-50 px-5 py-4 sm:px-6">
              <Button type="button" variant="outline" disabled={reviewBusy || !reviewNote.trim()} onClick={() => void submitReview("PERLU_REVISI")}>Minta revisi</Button>
              <Button type="button" disabled={reviewBusy || (isFinalCertificateReview && !issueDate)} onClick={() => void submitReview("SETUJU")}><Check className="mr-2 size-4" />{reviewBusy ? "Menyimpan..." : isFinalCertificateReview ? "Verifikasi & terbitkan" : "Setujui"}</Button>
            </DialogFooter>
          </>;
        })()}
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(selectedCandidate)} onOpenChange={(open) => {
      if (!open) {
        setSelectedCandidate(null);
        void queryClient.invalidateQueries({ queryKey: ["pengujian", "hasil-dokumen"] });
      }
    }}>
      <DialogContent className="flex max-h-[94dvh] w-[calc(100vw-1rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0" showCloseButton>
        {selectedCandidate && <>
          <DialogHeader className="border-b bg-indigo-50/70 px-5 py-4 pr-14 sm:px-6">
            <DialogTitle>{selectedCandidate.kind === "lhu" ? "Ajukan LHU" : selectedCandidate.kind === "sertifikat" ? "Ajukan Sertifikat Kalibrasi" : "Ajukan Laporan Hasil Studi"}</DialogTitle>
            <DialogDescription>{selectedCandidate.candidate.title} · {selectedCandidate.candidate.description}</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto p-3 sm:p-5">
            <PengujianWorkPage
              view="detail"
              source={String(selectedCandidate.candidate.job.sumber)}
              jobId={String(selectedCandidate.candidate.job.id)}
              detailStage="laporan"
              returnTo={registryPath(selectedCandidate.kind)}
              allocationId={selectedCandidate.candidate.scope ?? undefined}
              embedded
              onClose={() => setSelectedCandidate(null)}
            />
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </main>;
}

function RegistrySummary({ readyCount, readyLabel, recordCount, recordLabel }: { readyCount: number; readyLabel: string; recordCount: number; recordLabel: string }) {
  return <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3"><p className="text-xs text-indigo-800">{readyLabel}</p><p className="mt-1 text-xl font-semibold text-indigo-950">{readyCount}</p></div><div className="rounded-xl border bg-slate-50/70 p-3"><p className="text-xs text-muted-foreground">{recordLabel}</p><p className="mt-1 text-xl font-semibold">{recordCount}</p></div></div>;
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="rounded-xl border border-dashed bg-slate-50/60 px-5 py-10 text-center"><FileText className="mx-auto size-8 text-slate-400" /><h3 className="mt-3 font-semibold">{title}</h3><p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">{description}</p></div>;
}

function LoadingState({ label }: { label: string }) {
  return <div className="flex items-center gap-2 rounded-xl border bg-slate-50 px-4 py-5 text-sm text-muted-foreground"><RefreshCw className="size-4 animate-spin" />{label}</div>;
}

function ErrorState({ message }: { message: string }) {
  return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{message}</div>;
}
