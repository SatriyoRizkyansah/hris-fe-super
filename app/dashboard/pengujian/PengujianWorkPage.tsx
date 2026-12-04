"use client";

import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Beaker,
  Check,
  ClipboardCheck,
  FileClock,
  FileText,
  FlaskConical,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import {
  apiErrorMessage,
  requestHrisApi,
  uploadHrisFile,
} from "@/lib/hris/api";
import { useCurrentUser } from "@/lib/api/hooks";

type View =
  | "dashboard"
  | "sampel"
  | "pembagian"
  | "analis"
  | "laboratorium"
  | "verifikasi"
  | "detail";
type AnyRow = Record<string, any>;
type Job = {
  id: string;
  sumber: "PROYEK" | "RETAIL";
  nomor_job: string;
  nama_job?: string | null;
  nama_proyek?: string | null;
  nama_pelanggan?: string | null;
  no_kontrak?: string | null;
  unit?: { nama_unit?: string; kode_unit?: string } | null;
  ada_sampel: boolean | null;
  jenis_bukti_hasil: "LHU" | "LHS" | null;
  status_pelaksanaan: string;
  proses?: AnyRow | null;
  laporan_terakhir?: AnyRow | null;
};

const navItems: { view: View; label: string; href: string; roles: string[] }[] =
  [
    {
      view: "dashboard",
      label: "Ringkasan",
      href: "/dashboard/pengujian",
      roles: [
        "superadmin",
        "pilt",
        "pju_admin",
        "laboratorium",
        "analis",
        "ketua_kelompok",
        "koordinator",
        "pimpinan",
      ],
    },
    {
      view: "sampel",
      label: "Penerimaan Sampel",
      href: "/dashboard/pengujian/sampel",
      roles: ["superadmin", "pilt"],
    },
    {
      view: "pembagian",
      label: "Pembagian Job",
      href: "/dashboard/pengujian/pembagian",
      roles: ["superadmin", "pju_admin", "laboratorium"],
    },
    {
      view: "analis",
      label: "Tugas Analis",
      href: "/dashboard/pengujian/tugas-analis",
      roles: ["superadmin", "analis"],
    },
    {
      view: "laboratorium",
      label: "Pemeriksaan Laboratorium",
      href: "/dashboard/pengujian/laboratorium",
      roles: ["superadmin", "laboratorium"],
    },
    {
      view: "verifikasi",
      label: "Verifikasi LHU / LHS",
      href: "/dashboard/pengujian/verifikasi",
      roles: ["superadmin", "ketua_kelompok", "koordinator", "pimpinan"],
    },
  ];

function rowsOf(value: unknown): AnyRow[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function dateToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function dateLabel(value: unknown) {
  if (!value) return "Belum tercatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? "Belum tercatat"
    : date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function statusLabel(value: unknown) {
  return String(value ?? "BELUM DIPROSES")
    .replaceAll("_", " ")
    .toLocaleLowerCase("id-ID")
    .replace(/(^|\s)\S/g, (letter) => letter.toLocaleUpperCase("id-ID"));
}

function sampleReceived(job: Job) {
  return Boolean(
    job.proses?.tanggal_sampel_diterima ||
    job.proses?.status === "MENUNGGU_PEMBAGIAN" ||
    job.proses?.tugas?.length,
  );
}

function reportFinal(job: Job) {
  return job.laporan_terakhir?.status === "FINAL_VERIFIED";
}

function reportStatus(job: Job) {
  return String(job.laporan_terakhir?.status ?? "BELUM_DIAJUKAN");
}

function isInTechnicalStage(job: Job) {
  return job.sumber === "PROYEK"
    ? job.status_pelaksanaan === "DALAM_PENGUJIAN"
    : ["PERMOHONAN_DITERIMA", "PERCONTO_DITERIMA", "PENGUJIAN"].includes(
        job.status_pelaksanaan,
      );
}

function jobDetailHref(job: Job) {
  return `/dashboard/pengujian/job/${job.sumber.toLocaleLowerCase("id-ID")}/${job.id}`;
}

function sourceLabel(job: Job) {
  return job.sumber === "PROYEK" ? "RO biasa" : "RO retail";
}

function jobTitle(job: Job) {
  return (
    job.nama_job || job.nama_pelanggan || job.nama_proyek || "Job tanpa nama"
  );
}

function uploadedFileUrl(path: unknown) {
  const normalized = String(path ?? "")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "")
    .replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

export default function PengujianWorkPage({
  view,
  source,
  jobId,
}: {
  view: View;
  source?: string;
  jobId?: string;
}) {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const jobsQuery = useQuery({
    queryKey: ["pengujian", "jobs"],
    queryFn: async () =>
      rowsOf(await requestHrisApi("/api/pengujian/jobs")) as Job[],
    staleTime: 20_000,
  });
  const analystsQuery = useQuery({
    queryKey: ["pengujian", "analis"],
    queryFn: async () => rowsOf(await requestHrisApi("/api/pengujian/analis")),
    enabled: view === "pembagian" || view === "laboratorium",
  });
  const jobs = jobsQuery.data ?? [];
  const visibleNav = navItems.filter((item) => item.roles.includes(role));
  const selectedJob = jobs.find(
    (job) =>
      job.id === jobId && job.sumber.toLowerCase() === source?.toLowerCase(),
  );
  const activeJobs = jobs.filter((job) => !reportFinal(job));
  const waitingSample = activeJobs.filter(
    (job) =>
      job.ada_sampel &&
      !sampleReceived(job) &&
      isInTechnicalStage(job) &&
      (!job.laporan_terakhir || job.laporan_terakhir.status === "PERLU_REVISI"),
  );
  const waitingDistribution = activeJobs.filter(
    (job) =>
      isInTechnicalStage(job) &&
      (!job.laporan_terakhir || job.laporan_terakhir.status === "PERLU_REVISI") &&
      (!job.ada_sampel || sampleReceived(job)) &&
      (!job.proses?.tugas?.length || job.proses?.status === "DALAM_PENGUJIAN"),
  );
  const stageByRole: Record<string, string[]> = {
    ketua_kelompok: ["MENUNGGU_KETUA_KELOMPOK"],
    koordinator: ["MENUNGGU_L1"],
    pimpinan: ["MENUNGGU_L2"],
    superadmin: ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"],
  };
  const waitingVerification = jobs.filter((job) =>
    (stageByRole[role] ?? []).includes(reportStatus(job)),
  );
  const readyReport = activeJobs.filter(
    (job) =>
      job.proses?.status === "SIAP_PENERBITAN_LAPORAN" &&
      ["BELUM_DIAJUKAN", "PERLU_REVISI"].includes(reportStatus(job)),
  );

  const filteredJobs = useMemo(() => {
    if (view === "sampel") return waitingSample;
    if (view === "pembagian") return waitingDistribution;
    if (view === "analis")
      return jobs.filter((job) =>
        (job.proses?.tugas ?? []).some((task: AnyRow) =>
          [
            "DITUGASKAN",
            "DALAM_ANALISIS",
            "PERLU_PERBAIKAN",
            "MENUNGGU_PEMERIKSAAN_LAB",
          ].includes(task.status),
        ),
      );
    if (view === "laboratorium")
      return jobs.filter(
        (job) =>
          (job.proses?.tugas ?? []).some(
            (task: AnyRow) => task.status === "MENUNGGU_PEMERIKSAAN_LAB",
          ) || readyReport.includes(job),
      );
    if (view === "verifikasi") return waitingVerification;
    if (view === "detail") return selectedJob ? [selectedJob] : [];
    return jobs;
  }, [
    view,
    jobs,
    waitingSample,
    waitingDistribution,
    waitingVerification,
    readyReport,
    selectedJob,
  ]);

  async function execute(
    key: string,
    action: () => Promise<unknown>,
    message: string,
  ) {
    setBusy(key);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: "success", text: message });
      await queryClient.invalidateQueries({ queryKey: ["pengujian"] });
    } catch (error) {
      setFeedback({ type: "error", text: apiErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  const heading: Record<
    View,
    { title: string; description: string; icon: any }
  > = {
    dashboard: {
      title: "Alur Pengujian Job",
      description:
        "Pantau pekerjaan teknis RO biasa dan RO retail dari penerimaan sampel hingga LHU/LHS terverifikasi.",
      icon: Activity,
    },
    sampel: {
      title: "Penerimaan Sampel",
      description:
        "PILT mencatat tanda terima dan detail sampel sebelum pekerjaan dibagikan kepada Laboratorium.",
      icon: PackageCheck,
    },
    pembagian: {
      title: "Pembagian Job ke Analis",
      description:
        "PJU Admin atau Laboratorium menetapkan parameter kerja, jumlah sampel, metode, dan Analis penanggung jawab.",
      icon: UsersRound,
    },
    analis: {
      title: "Tugas Saya sebagai Analis",
      description:
        "Lihat tugas yang dibagikan kepada akun Anda dan kirim hasil analisis kepada Laboratorium.",
      icon: Beaker,
    },
    laboratorium: {
      title: "Pemeriksaan Laboratorium",
      description:
        "Periksa hasil Analis. Setelah semua tugas disetujui, Laboratorium menyusun LHU/LHS untuk alur verifikasi.",
      icon: FlaskConical,
    },
    verifikasi: {
      title: "Verifikasi LHU / LHS",
      description:
        "Proses laporan sesuai tahap: checkpoint Ketua Kelompok, review Koordinator, lalu persetujuan final Pimpinan.",
      icon: ShieldCheck,
    },
    detail: {
      title: selectedJob
        ? `${selectedJob.nomor_job} · ${jobTitle(selectedJob)}`
        : "Detail Job Pengujian",
      description:
        "Ringkasan alur teknis, penugasan, hasil analisis, dan laporan akhir Job.",
      icon: FileText,
    },
  };
  const HeaderIcon = heading[view].icon;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
      <header className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-sm md:flex-row md:items-start md:justify-between">
        <div className="flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <HeaderIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-primary">
              Pusat Operasional · RO biasa & RO retail
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {heading[view].title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              {heading[view].description}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={() =>
            void queryClient.invalidateQueries({ queryKey: ["pengujian"] })
          }
          disabled={jobsQuery.isFetching}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${jobsQuery.isFetching ? "animate-spin" : ""}`}
          />{" "}
          Muat ulang
        </Button>
      </header>

      <nav
        aria-label="Halaman Pengujian"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {visibleNav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${item.view === view ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {feedback && (
        <Alert variant={feedback.type === "error" ? "destructive" : "default"}>
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      )}
      {jobsQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {apiErrorMessage(
              jobsQuery.error,
              "Antrean pengujian gagal dimuat.",
            )}
          </AlertDescription>
        </Alert>
      )}
      {jobsQuery.isLoading && (
        <Card>
          <CardContent className="p-8 text-sm text-muted-foreground">
            Memuat antrean Job Proyek dan Retail…
          </CardContent>
        </Card>
      )}

      {view === "dashboard" && (
        <DashboardSummary jobs={jobs} loading={jobsQuery.isLoading} role={role} />
      )}

      {view !== "dashboard" && view !== "detail" && (
        <section className="space-y-3">
          {view === "laboratorium" && (
            <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
              Pemeriksaan tugas Analis berbeda dari verifikasi laporan:
              Laboratorium memeriksa hasil teknis terlebih dahulu. LHU/LHS yang
              disusun sesudahnya baru masuk checkpoint dan approval.
            </p>
          )}
          {filteredJobs.length === 0 && !jobsQuery.isLoading && (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="font-medium">Tidak ada Job dalam antrean ini</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Job akan muncul saat persyaratan tahap ini terpenuhi.
                </p>
              </CardContent>
            </Card>
          )}
          {filteredJobs.map((job) => (
            <JobCard
              key={`${job.sumber}-${job.id}`}
              job={job}
              view={view}
              currentUserId={user.data?.id ?? ""}
              currentUserRole={role}
              analysts={analystsQuery.data ?? []}
              analystsLoading={analystsQuery.isLoading}
              busy={busy}
              execute={execute}
            />
          ))}
        </section>
      )}

      {view === "detail" &&
        (selectedJob ? (
          <JobDetail job={selectedJob} />
        ) : !jobsQuery.isLoading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="font-medium">
                Job tidak ditemukan pada antrean Anda
              </p>
              <Link
                className="mt-3 inline-flex items-center text-sm text-primary"
                href="/dashboard/pengujian"
              >
                Kembali ke ringkasan <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        ) : null)}
    </main>
  );
}

function DashboardSummary({
  jobs,
  loading,
  role,
}: {
  jobs: Job[];
  loading: boolean;
  role: string;
}) {
  const active = jobs.filter((job) => !reportFinal(job));
  const cards = [
    {
      title: "Menunggu sampel",
      value: active.filter((job) => job.ada_sampel && !sampleReceived(job))
        .length,
      href: "/dashboard/pengujian/sampel",
      roles: ["superadmin", "pilt"],
      icon: PackageCheck,
    },
    {
      title: "Menunggu pembagian",
      value: active.filter(
        (job) =>
          (!job.ada_sampel || sampleReceived(job)) &&
          !job.proses?.tugas?.length,
      ).length,
      href: "/dashboard/pengujian/pembagian",
      roles: ["superadmin", "pju_admin", "laboratorium"],
      icon: UsersRound,
    },
    {
      title: "Diperiksa Laboratorium",
      value: active.reduce(
        (n, job) =>
          n +
          (job.proses?.tugas ?? []).filter(
            (task: AnyRow) => task.status === "MENUNGGU_PEMERIKSAAN_LAB",
          ).length,
        0,
      ),
      href: "/dashboard/pengujian/laboratorium",
      roles: ["superadmin", "laboratorium"],
      icon: FlaskConical,
    },
    {
      title: "Menunggu verifikasi laporan",
      value: jobs.filter((job) =>
        ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"].includes(
          reportStatus(job),
        ),
      ).length,
      href: "/dashboard/pengujian/verifikasi",
      roles: ["superadmin", "ketua_kelompok", "koordinator", "pimpinan"],
      icon: ShieldCheck,
    },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.filter((card) => card.roles.includes(role)).map(({ title, value, href, icon: Icon }) => (
          <Link
            href={href}
            key={title}
            className="group rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{title}</span>
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-4 text-3xl font-semibold">
              {loading ? "—" : value}
            </p>
            <p className="mt-2 text-xs text-primary group-hover:underline">
              Buka antrean <ArrowRight className="ml-1 inline h-3 w-3" />
            </p>
          </Link>
        ))}
      </div>
      <section className="rounded-2xl border bg-card p-6 shadow-sm">
        <h2 className="font-semibold">Satu alur untuk dua jenis layanan</h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
          RO biasa dan RO retail masuk antrean teknis yang sama. Job dengan
          sampel menjalani penerimaan sampel, lalu pembagian dan analisis. Job
          tanpa sampel melewati intake sampel. Keduanya menghasilkan LHU (dengan
          sampel) atau LHS (tanpa sampel), kemudian melewati checkpoint Ketua
          Kelompok, review Koordinator, dan persetujuan final Pimpinan.
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-5">
          {[
            ["01", "PILT", "Penerimaan sampel bila ada"],
            ["02", "PJU / Laboratorium", "Pembagian tugas ke Analis"],
            ["03", "Analis", "Analisis dan kirim hasil"],
            ["04", "Laboratorium", "Pemeriksaan dan susun LHU/LHS"],
            ["05", "KK → Koordinator → Pimpinan", "Verifikasi hingga final"],
          ].map(([number, title, detail]) => (
            <div key={number} className="rounded-xl border bg-muted/20 p-4">
              <span className="text-xs font-semibold text-primary">
                {number}
              </span>
              <p className="mt-2 text-sm font-semibold">{title}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function JobCard({
  job,
  view,
  currentUserId,
  currentUserRole,
  analysts,
  analystsLoading,
  busy,
  execute,
}: {
  job: Job;
  view: View;
  currentUserId: string;
  currentUserRole: string;
  analysts: AnyRow[];
  analystsLoading: boolean;
  busy: string;
  execute: (
    key: string,
    action: () => Promise<unknown>,
    message: string,
  ) => Promise<void>;
}) {
  const [receiptNo, setReceiptNo] = useState(
    job.proses?.nomor_tanda_terima ?? "",
  );
  const [receiptDate, setReceiptDate] = useState(
    job.proses?.tanggal_sampel_diterima
      ? String(job.proses.tanggal_sampel_diterima).slice(0, 10)
      : dateToday(),
  );
  const [sampleDetail, setSampleDetail] = useState(
    job.proses?.detail_sampel ?? "",
  );
  const [taskName, setTaskName] = useState(
    job.nama_job || job.nama_pelanggan || "",
  );
  const [parameter, setParameter] = useState("");
  const [method, setMethod] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("SAMPEL");
  const [analisId, setAnalisId] = useState("");
  const [reportNumber, setReportNumber] = useState("");
  const [reportDate, setReportDate] = useState(dateToday());
  const [reportFile, setReportFile] = useState<File | null>(null);
  const tasks: AnyRow[] = job.proses?.tugas ?? [];
  const latest = job.laporan_terakhir;

  async function acceptSample(event: FormEvent) {
    event.preventDefault();
    await execute(
      `sampel:${job.id}`,
      () =>
        requestHrisApi(
          `/api/pengujian/jobs/${job.sumber}/${job.id}/terima-sampel`,
          {
            method: "POST",
            body: JSON.stringify({
              nomor_tanda_terima: receiptNo,
              tanggal_sampel_diterima: receiptDate,
              detail_sampel: sampleDetail,
            }),
          },
        ),
      "Penerimaan sampel tercatat.",
    );
  }

  async function assignTask(event: FormEvent) {
    event.preventDefault();
    await execute(
      `bagi:${job.id}`,
      () =>
        requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/tugas`, {
          method: "POST",
          body: JSON.stringify({
            nama_tugas: taskName,
            parameter_uji: parameter,
            metode_uji: method,
            jumlah: Number(quantity),
            satuan: unit,
            analis_id: analisId,
          }),
        }),
      "Tugas berhasil dibagikan kepada Analis.",
    );
    setParameter("");
    setMethod("");
    setQuantity("1");
  }

  async function submitReport(event: FormEvent) {
    event.preventDefault();
    if (!reportFile) return;
    const path =
      job.sumber === "PROYEK"
        ? `/api/proyek/jobs/${job.id}/bukti-hasil`
        : `/api/retail/jobs/${job.id}/bukti-hasil`;
    await execute(
      `laporan:${job.id}`,
      () =>
        uploadHrisFile(path, reportFile, {
          nomor_laporan: reportNumber,
          tanggal_laporan: reportDate,
        }),
      `Draf ${job.jenis_bukti_hasil} diajukan ke Ketua Kelompok.`,
    );
  }

  const showReceiptForm = view === "sampel";
  const showAssignmentForm = view === "pembagian";
  const showAnalystTasks = view === "analis";
  const showLabTasks = view === "laboratorium";
  const showReportForm =
    view === "laboratorium" &&
    job.proses?.status === "SIAP_PENERBITAN_LAPORAN" &&
    ["BELUM_DIAJUKAN", "PERLU_REVISI"].includes(reportStatus(job));
  const showVerification = view === "verifikasi";

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">
              {job.nomor_job} · {jobTitle(job)}
            </h2>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
              {sourceLabel(job)}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {job.jenis_bukti_hasil ?? "Jenis bukti belum ditentukan"}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {job.nama_proyek ? `${job.nama_proyek} · ` : ""}
            {job.unit?.nama_unit ?? "Unit belum tercatat"}
            {job.no_kontrak ? ` · Kontrak ${job.no_kontrak}` : ""}
          </p>
        </div>
        <Link
          href={jobDetailHref(job)}
          className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Detail Job <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Info label="Tahap Job" value={statusLabel(job.status_pelaksanaan)} />
        <Info
          label="Penerimaan sampel"
          value={
            job.ada_sampel == null
              ? "Jalur sampel belum ditentukan"
              : job.ada_sampel
                ? sampleReceived(job)
                  ? `Diterima · ${dateLabel(job.proses?.tanggal_sampel_diterima)}`
                  : "Belum diterima"
                : "Tidak memakai sampel"
          }
        />
        <Info
          label="Penugasan Analis"
          value={`${tasks.length} tugas · ${tasks.filter((task) => task.status === "DISETUJUI_LAB").length} disetujui`}
        />
        <Info
          label="Laporan terakhir"
          value={
            latest
              ? `${latest.jenis_laporan} v${latest.versi} · ${statusLabel(latest.status)}`
              : "Belum diajukan"
          }
        />
      </div>

      {showReceiptForm && (
        <form
          onSubmit={acceptSample}
          className="mt-5 grid gap-3 rounded-xl border bg-muted/20 p-4 md:grid-cols-3"
        >
          <label className="grid gap-1 text-sm">
            Nomor tanda terima *
            <input
              required
              maxLength={100}
              value={receiptNo}
              onChange={(event) => setReceiptNo(event.target.value)}
              className="h-10 rounded-md border bg-background px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Tanggal diterima *
            <input
              required
              type="date"
              value={receiptDate}
              onChange={(event) => setReceiptDate(event.target.value)}
              className="h-10 rounded-md border bg-background px-3"
            />
          </label>
          <label className="grid gap-1 text-sm md:col-span-3">
            Detail/kondisi sampel
            <textarea
              value={sampleDetail}
              onChange={(event) => setSampleDetail(event.target.value)}
              rows={2}
              className="rounded-md border bg-background px-3 py-2"
            />
          </label>
          <div className="md:col-span-3">
            <Button type="submit" disabled={busy === `sampel:${job.id}`}>
              <PackageCheck className="mr-2 h-4 w-4" />
              Catat sampel diterima
            </Button>
          </div>
        </form>
      )}

      {showAssignmentForm && (
        <div className="mt-5 space-y-4">
          {job.ada_sampel == null ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Pilihan penggunaan sampel belum ditentukan. Lengkapi data Job
              terlebih dahulu agar jalur LHU atau LHS dapat dipastikan.
            </p>
          ) : job.ada_sampel && !sampleReceived(job) ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Pembagian belum dapat dilakukan. PILT perlu mencatat penerimaan
              sampel terlebih dahulu.
            </p>
          ) : (
            <form
              onSubmit={assignTask}
              className="grid gap-3 rounded-xl border bg-muted/20 p-4 md:grid-cols-2 xl:grid-cols-3"
            >
              <label className="grid gap-1 text-sm">
                Nama pekerjaan *
                <input
                  required
                  maxLength={200}
                  value={taskName}
                  onChange={(event) => setTaskName(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Analis *
                <select
                  required
                  value={analisId}
                  onChange={(event) => setAnalisId(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                >
                  <option value="">
                    {analystsLoading ? "Memuat Analis…" : "Pilih Analis"}
                  </option>
                  {analysts.map((analis) => (
                    <option key={analis.id} value={analis.id}>
                      {analis.nama}
                      {analis.unit_kerja?.nama_unit
                        ? ` · ${analis.unit_kerja.nama_unit}`
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Parameter uji
                <input
                  value={parameter}
                  onChange={(event) => setParameter(event.target.value)}
                  maxLength={300}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Metode uji
                <input
                  value={method}
                  onChange={(event) => setMethod(event.target.value)}
                  maxLength={200}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Jumlah *
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Satuan
                <input
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  maxLength={40}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <div className="md:col-span-2 xl:col-span-3">
                <Button
                  type="submit"
                  disabled={!analisId || busy === `bagi:${job.id}`}
                >
                  <UsersRound className="mr-2 h-4 w-4" />
                  Bagikan tugas
                </Button>
              </div>
            </form>
          )}
          <TaskList tasks={tasks} />
        </div>
      )}

      {showAnalystTasks && (
        <div className="mt-5 space-y-3">
          {tasks
            .filter((task) => task.status !== "DISETUJUI_LAB")
            .map((task) => (
              <AnalystTask
                key={task.id}
                task={task}
                busy={busy}
                execute={execute}
              />
            ))}
          {tasks.length === 0 && (
            <p className="rounded-lg bg-muted/30 p-4 text-sm text-muted-foreground">
              Belum ada tugas yang dibagikan kepada Anda.
            </p>
          )}
        </div>
      )}

      {showLabTasks && (
        <div className="mt-5 space-y-4">
          {tasks
            .filter((task) => task.status === "MENUNGGU_PEMERIKSAAN_LAB")
            .map((task) => (
              <LabTaskReview
                key={task.id}
                task={task}
                busy={busy}
                execute={execute}
              />
            ))}
          {showReportForm && (
            <form
              onSubmit={submitReport}
              className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 md:grid-cols-3"
            >
              <div className="md:col-span-3">
                <h3 className="font-semibold">
                  Semua tugas disetujui · Susun {job.jenis_bukti_hasil}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Laporan ini akan masuk checkpoint Ketua Kelompok, review
                  Koordinator, dan persetujuan final Pimpinan.
                </p>
              </div>
              <label className="grid gap-1 text-sm">
                Nomor {job.jenis_bukti_hasil} *
                <input
                  required
                  value={reportNumber}
                  onChange={(event) => setReportNumber(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Tanggal laporan *
                <input
                  required
                  type="date"
                  value={reportDate}
                  onChange={(event) => setReportDate(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                File PDF *
                <input
                  required
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) =>
                    setReportFile(event.target.files?.[0] ?? null)
                  }
                  className="h-10 rounded-md border bg-background px-2 py-1.5"
                />
              </label>
              <div className="md:col-span-3">
                <Button
                  type="submit"
                  disabled={!reportFile || busy === `laporan:${job.id}`}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Ajukan {job.jenis_bukti_hasil}
                </Button>
              </div>
            </form>
          )}
          {tasks.length > 0 && <TaskList tasks={tasks} />}
        </div>
      )}

      {showVerification && latest && (
        <ReportReview
          evidence={latest}
          job={job}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
          busy={busy}
          execute={execute}
        />
      )}
      {view === "detail" && <JobDetail job={job} />}
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/30 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function TaskList({ tasks }: { tasks: AnyRow[] }) {
  if (!tasks.length)
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada tugas Analis yang dibagikan.
      </p>
    );
  return (
    <div className="divide-y rounded-xl border">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="grid gap-2 p-3 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-center"
        >
          <div>
            <p className="text-sm font-medium">{task.nama_tugas}</p>
            <p className="text-xs text-muted-foreground">
              {task.parameter_uji || "Parameter belum diisi"}
              {task.metode_uji ? ` · ${task.metode_uji}` : ""}
            </p>
          </div>
          <p className="text-sm">
            {task.analis?.nama ?? "Analis tidak diketahui"}
          </p>
          <p className="text-sm text-muted-foreground">
            {task.jumlah} {task.satuan} · {statusLabel(task.status)}
          </p>
          {task.file_hasil && (
            <a
              className="text-xs text-primary underline"
              href={uploadedFileUrl(task.file_hasil)}
              target="_blank"
              rel="noreferrer"
            >
              Buka hasil
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function AnalystTask({
  task,
  busy,
  execute,
}: {
  task: AnyRow;
  busy: string;
  execute: (
    key: string,
    action: () => Promise<unknown>,
    message: string,
  ) => Promise<void>;
}) {
  const [result, setResult] = useState(task.hasil ?? "");
  const [file, setFile] = useState<File | null>(null);
  async function start() {
    await execute(
      `mulai:${task.id}`,
      () =>
        requestHrisApi(`/api/pengujian/tugas/${task.id}/mulai`, {
          method: "POST",
        }),
      "Tugas analisis dimulai.",
    );
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const path = `/api/pengujian/tugas/${task.id}/hasil`;
    await execute(
      `hasil:${task.id}`,
      () =>
        file
          ? uploadHrisFile(path, file, { hasil: result })
          : requestHrisApi(path, {
              method: "POST",
              body: JSON.stringify({ hasil: result }),
            }),
      "Hasil dikirim ke antrean pemeriksaan Laboratorium.",
    );
  }
  if (
    !["DITUGASKAN", "DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(task.status)
  )
    return (
      <div className="rounded-xl border bg-muted/20 p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <h3 className="font-medium">{task.nama_tugas}</h3>
          <span className="rounded-full bg-background px-3 py-1 text-xs">
            {statusLabel(task.status)}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Hasil sudah dikirim. Menunggu pemeriksaan Laboratorium.
        </p>
        {task.hasil && (
          <p className="mt-3 whitespace-pre-wrap rounded-lg bg-background p-3 text-sm">
            {task.hasil}
          </p>
        )}
      </div>
    );
  return (
    <form onSubmit={submit} className="rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium">{task.nama_tugas}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {task.parameter_uji || "Parameter tidak dicantumkan"}
            {task.metode_uji ? ` · ${task.metode_uji}` : ""} · {task.jumlah}{" "}
            {task.satuan}
          </p>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs">
          {statusLabel(task.status)}
        </span>
      </div>
      {task.catatan_pemeriksa && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Catatan Laboratorium: {task.catatan_pemeriksa}
        </p>
      )}
      {task.status === "DITUGASKAN" && (
        <p className="mt-3 text-sm text-muted-foreground">
          Mulai analisis terlebih dahulu sebelum mengirim hasil.
        </p>
      )}
      {["DITUGASKAN", "PERLU_PERBAIKAN"].includes(task.status) && (
        <Button
          type="button"
          className="mt-3"
          variant="outline"
          disabled={busy === `mulai:${task.id}`}
          onClick={() => void start()}
        >
          <Beaker className="mr-2 h-4 w-4" />
          {task.status === "PERLU_PERBAIKAN"
            ? "Mulai ulang analisis"
            : "Mulai analisis"}
        </Button>
      )}
      <label className="mt-4 grid gap-1 text-sm">
        Catatan hasil / ringkasan analisis *
        <textarea
          required
          minLength={2}
          maxLength={10000}
          value={result}
          onChange={(event) => setResult(event.target.value)}
          rows={3}
          className="rounded-md border bg-background px-3 py-2"
        />
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="grid flex-1 gap-1 text-sm">
          Lampiran hasil (PDF, Excel, Word, atau gambar)
          <input
            type="file"
            accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="h-10 rounded-md border bg-background px-2 py-1.5"
          />
        </label>
        <Button
          type="submit"
          disabled={busy === `hasil:${task.id}` || task.status === "DITUGASKAN"}
        >
          <FileText className="mr-2 h-4 w-4" />
          Kirim hasil
        </Button>
      </div>
    </form>
  );
}

function LabTaskReview({
  task,
  busy,
  execute,
}: {
  task: AnyRow;
  busy: string;
  execute: (
    key: string,
    action: () => Promise<unknown>,
    message: string,
  ) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  async function review(decision: "SETUJU" | "PERLU_PERBAIKAN") {
    await execute(
      `review:${task.id}`,
      () =>
        requestHrisApi(`/api/pengujian/tugas/${task.id}/verifikasi`, {
          method: "POST",
          body: JSON.stringify({ keputusan: decision, catatan: note }),
        }),
      decision === "SETUJU"
        ? "Hasil tugas disetujui."
        : "Hasil tugas dikembalikan kepada Analis.",
    );
  }
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <h3 className="font-medium">
            {task.nama_tugas} · {task.analis?.nama}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {task.parameter_uji || "Parameter uji"} ·{" "}
            {task.metode_uji || "Metode belum dicantumkan"}
          </p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs">
          Menunggu pemeriksaan
        </span>
      </div>
      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm">
        {task.hasil || "Analis belum menambahkan ringkasan hasil."}
      </p>
      {task.file_hasil && (
        <a
          className="mt-2 inline-flex text-sm text-primary underline"
          href={uploadedFileUrl(task.file_hasil)}
          target="_blank"
          rel="noreferrer"
        >
          Buka lampiran hasil
        </a>
      )}
      <label className="mt-3 grid gap-1 text-sm">
        Catatan pemeriksaan
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          className="rounded-md border bg-background px-3 py-2"
          placeholder="Wajib diisi jika dikembalikan."
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={busy === `review:${task.id}`}
          onClick={() => void review("SETUJU")}
        >
          <Check className="mr-2 h-4 w-4" />
          Setujui hasil
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!note.trim() || busy === `review:${task.id}`}
          onClick={() => void review("PERLU_PERBAIKAN")}
        >
          Kembalikan untuk perbaikan
        </Button>
      </div>
    </div>
  );
}

function ReportReview({
  evidence,
  job,
  currentUserId,
  currentUserRole,
  busy,
  execute,
}: {
  evidence: AnyRow;
  job: Job;
  currentUserId: string;
  currentUserRole: string;
  busy: string;
  execute: (
    key: string,
    action: () => Promise<unknown>,
    message: string,
  ) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const isUploader =
    evidence.diunggah_oleh_id === currentUserId &&
    currentUserRole !== "superadmin";
  const stage =
    evidence.status === "MENUNGGU_KETUA_KELOMPOK"
      ? "checkpoint Ketua Kelompok"
      : evidence.status === "MENUNGGU_L1"
        ? "review Koordinator"
        : "persetujuan final Pimpinan";
  async function review(decision: "SETUJU" | "PERLU_REVISI") {
    const path =
      job.sumber === "PROYEK"
        ? `/api/proyek/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`
        : `/api/retail/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`;
    await execute(
      `verifikasi:${evidence.id}`,
      () =>
        requestHrisApi(path, {
          method: "POST",
          body: JSON.stringify({ keputusan: decision, catatan: note }),
        }),
      decision === "SETUJU"
        ? `Laporan diteruskan dari ${stage}.`
        : "Laporan dikembalikan untuk revisi.",
    );
  }
  return (
    <section className="mt-5 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            {evidence.jenis_laporan} {evidence.nomor_laporan} · v
            {evidence.versi}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Antrean: {stage} · diunggah {dateLabel(evidence.diunggah_pada)} oleh{" "}
            {evidence.pengunggah?.nama ?? "Laboratorium"}
          </p>
        </div>
        <a
          className="rounded-lg border bg-white px-3 py-2 text-sm text-primary hover:underline"
          href={uploadedFileUrl(evidence.file_path)}
          target="_blank"
          rel="noreferrer"
        >
          Buka PDF
        </a>
      </div>
      <label className="mt-4 grid gap-1 text-sm">
        Catatan reviewer
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          placeholder="Wajib diisi jika laporan perlu revisi."
          className="rounded-md border bg-background px-3 py-2"
        />
      </label>
      {isUploader ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Anda mengunggah laporan ini. Gunakan akun reviewer lain untuk
          melanjutkan verifikasi.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={busy === `verifikasi:${evidence.id}`}
            onClick={() => void review("SETUJU")}
          >
            <Check className="mr-2 h-4 w-4" />
            Setujui · lanjutkan
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!note.trim() || busy === `verifikasi:${evidence.id}`}
            onClick={() => void review("PERLU_REVISI")}
          >
            Minta revisi
          </Button>
        </div>
      )}
    </section>
  );
}

function JobDetail({ job }: { job: Job }) {
  const tasks: AnyRow[] = job.proses?.tugas ?? [];
  return (
    <section className="mt-5 space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Info label="Sumber Job" value={sourceLabel(job)} />
        <Info
          label="Jalur hasil"
          value={
            job.ada_sampel == null
              ? "Belum ditentukan"
              : job.ada_sampel
                ? "Dengan sampel · LHU"
                : "Tanpa sampel · LHS"
          }
        />
        <Info
          label="Tahap proses teknis"
          value={statusLabel(job.proses?.status ?? job.status_pelaksanaan)}
        />
      </div>
      {job.proses && (
        <div className="rounded-xl border p-4">
          <h3 className="font-semibold">Penerimaan sampel</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {job.ada_sampel
              ? `${job.proses.nomor_tanda_terima ?? "Nomor belum tersedia"} · ${dateLabel(job.proses.tanggal_sampel_diterima)}`
              : "Job tidak menggunakan sampel; tidak melewati antrean PILT."}
          </p>
          {job.proses.detail_sampel && (
            <p className="mt-2 text-sm">{job.proses.detail_sampel}</p>
          )}
        </div>
      )}
      <div className="rounded-xl border p-4">
        <h3 className="font-semibold">Tugas dan hasil Analis</h3>
        {tasks.length ? (
          <TaskList tasks={tasks} />
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Belum ada tugas yang tercatat.
          </p>
        )}
      </div>
      <div className="rounded-xl border p-4">
        <h3 className="font-semibold">LHU / LHS dan verifikasi</h3>
        {job.laporan_terakhir ? (
          <>
            <p className="mt-2 text-sm">
              {job.laporan_terakhir.jenis_laporan}{" "}
              {job.laporan_terakhir.nomor_laporan} · versi{" "}
              {job.laporan_terakhir.versi} ·{" "}
              {statusLabel(job.laporan_terakhir.status)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tanggal laporan {dateLabel(job.laporan_terakhir.tanggal_laporan)}{" "}
              · pengunggah {job.laporan_terakhir.pengunggah?.nama ?? "—"}
            </p>
            <div className="mt-3 space-y-2">
              {(job.laporan_terakhir.review_list ?? []).map(
                (review: AnyRow) => (
                  <div
                    key={review.tahap}
                    className="rounded-lg bg-muted/30 p-3 text-sm"
                  >
                    <span className="font-medium">
                      {statusLabel(review.tahap)} ·{" "}
                      {statusLabel(review.keputusan)}
                    </span>
                    <span className="ml-2 text-muted-foreground">
                      {review.reviewer?.nama} ·{" "}
                      {dateLabel(review.direview_pada)}
                    </span>
                    {review.catatan && (
                      <p className="mt-1 text-muted-foreground">
                        {review.catatan}
                      </p>
                    )}
                  </div>
                ),
              )}
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Belum ada LHU/LHS diajukan.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
          href="/dashboard/pengujian"
        >
          Kembali ke Pengujian
        </Link>
      </div>
    </section>
  );
}
