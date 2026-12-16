"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Beaker,
  BriefcaseBusiness,
  Eye,
  FileText,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { apiErrorMessage, requestHrisApi, type ApiEnvelope } from "@/lib/hris/api";
import { useCurrentUser } from "@/lib/api/hooks";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Job = {
  id: string;
  sumber: "PROYEK" | "RETAIL";
  nomor_job: string;
  nama_job?: string | null;
  tahun_fiscal?: number | null;
  parent_id?: string | null;
  parent_nama?: string | null;
  retail_job_id?: string | null;
  nomor_kjl?: string | null;
  nomor_order_pilt?: string | null;
  client?: string | null;
  kontrak?: {
    id?: string;
    id_kontrak?: string;
    jenis_kontrak?: string;
    nama_kontrak?: string;
    nomor_kontrak?: string | null;
    nilai_kontrak_idr?: number | string | null;
    mata_uang?: string;
  } | null;
  nilai_alokasi?: number | string | null;
  unit?: { id?: string; kode_unit?: string | null; nama_unit?: string } | null;
  ro_list?: Array<{
    id: string;
    kode_ro: string;
    tahun_fiscal: number;
    plafon: number | string;
    status: string;
    mak?: { kode_mak: string; nama_mak: string } | null;
  }>;
  rincian_layanan?: Array<{ id: string; nama_layanan: string; parameter_uji?: string | null; jumlah?: number | null; subtotal?: number | string | null }>;
  kategori_job?: string | null;
  jenis_bukti_hasil?: string | null;
  status_teknis?: string | null;
  status_validasi_teknis?: string | null;
  status_pembayaran_dimuka?: string | null;
  revisi_list?: Array<{ id: string; nomor_revisi: number; status: string; nama_job_diajukan?: string }>;
  tagihan?: {
    status?: string;
    proforma?: string | null;
    invoice_list?: Array<{ id: string; nomor_invoice: string; status: string; nilai_job?: number }>;
    pengajuan_list?: Array<{ status: string; nomor_proforma?: string | null }>;
  };
  updated_at?: string;
};

type PageResponse = ApiEnvelope<Job[]> & {
  pagination?: { page: number; limit: number; total_datas: number; total_pages: number };
};

const money = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));

const niceStatus = (value?: string | null) => {
  if (!value) return "Belum dimulai";
  const labels: Record<string, string> = {
    BELUM_DIMULAI: "Belum dimulai",
    DALAM_PENGUJIAN: "Dalam pengujian",
    PENGUJIAN: "Dalam pengujian",
    PERMOHONAN_DITERIMA: "Permohonan diterima",
    PERCONTO_DITERIMA: "Perconto diterima",
    SELESAI_TEKNIS: "Selesai teknis",
    SIAP_DITAGIH: "Siap ditagihkan",
    DIAJUKAN: "Diajukan",
    MENUNGGU_VALIDASI: "Menunggu validasi",
    MENUNGGU_PEMERIKSAAN: "Menunggu pemeriksaan",
    MENUNGGU_PEMERIKSAAN_KEUANGAN: "Menunggu pemeriksaan keuangan",
    MENUNGGU_PERSETUJUAN: "Menunggu persetujuan",
    DRAFT: "Draft",
    DITERBITKAN: "Diterbitkan",
    SEBAGIAN_DIBAYAR: "Dibayar sebagian",
    LUNAS: "Lunas",
    DIBATALKAN: "Dibatalkan",
    BELUM_DIAJUKAN: "Belum diajukan",
    FINAL_VERIFIED: "Terverifikasi final",
    MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
    MENUNGGU_L1: "Menunggu Koordinator",
    MENUNGGU_L2: "Menunggu Pimpinan",
    PERLU_REVISI: "Perlu perbaikan",
  };
  return labels[value] ?? value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
};

function StatusPill({ value, tone = "neutral" }: { value?: string | null; tone?: "neutral" | "blue" | "green" | "amber" }) {
  const palette = {
    neutral: "border-slate-200 bg-slate-50 text-slate-700",
    blue: "border-sky-200 bg-sky-50 text-sky-800",
    green: "border-emerald-200 bg-emerald-50 text-emerald-800",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
  };
  return <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-medium ${palette[tone]}`}>{niceStatus(value)}</span>;
}

function JobRow({ job, canOpenProject, canOpenRetail, canManageRetail, onDetails }: { job: Job; canOpenProject: boolean; canOpenRetail: boolean; canManageRetail: boolean; onDetails: (job: Job) => void }) {
  const contractName = job.kontrak?.nomor_kontrak || job.kontrak?.id_kontrak || job.kontrak?.nama_kontrak;
  const sourceLabel = job.sumber === "PROYEK" ? "Proyek" : "Retail";
  const sourceStyle = job.sumber === "PROYEK" ? "bg-violet-50 text-violet-800" : "bg-cyan-50 text-cyan-800";

  return (
    <TableRow className="align-top transition-colors hover:bg-muted/50">
      <TableCell className="min-w-[220px] px-4 py-4">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${job.sumber === "PROYEK" ? "bg-violet-100 text-violet-700" : "bg-cyan-100 text-cyan-700"}`}>
            {job.sumber === "PROYEK" ? <BriefcaseBusiness className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <button type="button" onClick={() => onDetails(job)} className="text-left font-semibold text-slate-900 hover:text-primary hover:underline">{job.nomor_job}</button>
            <p className="mt-1 max-w-[260px] truncate text-sm text-slate-600" title={job.nama_job ?? "Nama Job belum diisi"}>{job.nama_job || "Nama Job belum diisi"}</p>
            <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${sourceStyle}`}>{sourceLabel} · {job.tahun_fiscal ?? "-"}</span>
          </div>
        </div>
      </TableCell>
      <TableCell className="min-w-[210px] px-4 py-4">
        <p className="font-medium text-slate-800">{job.sumber === "PROYEK" ? job.parent_nama || "Proyek belum dicatat" : job.client || "Klien belum dicatat"}</p>
        {job.sumber === "PROYEK" && <p className="mt-1 text-xs text-slate-500">Klien: {job.client || "Belum dicatat"}</p>}
        {job.sumber === "RETAIL" && <p className="mt-1 text-xs text-slate-500">Permohonan &amp; KJL · {job.nomor_kjl || job.retail_job_id || "KJL belum tercatat"}</p>}
        {job.nomor_order_pilt && <p className="mt-1 text-xs text-slate-500">Order PILT · {job.nomor_order_pilt}</p>}
        <p className="mt-2 text-xs text-slate-600">{contractName ? `Kontrak · ${contractName}` : "Belum ada kontrak tertaut"}</p>
      </TableCell>
      <TableCell className="min-w-[190px] px-4 py-4">
        {job.ro_list?.length ? <div className="space-y-2">
          {job.ro_list.slice(0, 2).map((ro) => <div key={ro.id}>
            <p className="text-sm font-medium text-slate-800">{ro.kode_ro}</p>
            <p className="mt-0.5 text-xs text-slate-500">{ro.mak?.kode_mak ?? "MAK belum dipetakan"}{ro.mak?.nama_mak ? ` · ${ro.mak.nama_mak}` : ""}</p>
          </div>)}
          {job.ro_list.length > 2 && <p className="text-xs text-slate-500">+{job.ro_list.length - 2} RO lainnya</p>}
        </div> : <span className="text-sm text-slate-400">Belum tertaut ke RO</span>}
      </TableCell>
      <TableCell className="min-w-[180px] px-4 py-4">
        <p className="font-medium text-slate-800">{job.unit?.nama_unit || "Unit belum ditentukan"}</p>
        <p className="mt-1 text-xs text-slate-500">{job.unit?.kode_unit || ""}</p>
      </TableCell>
      <TableCell className="min-w-[185px] px-4 py-4">
        <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">Job</p>
        <StatusPill value={job.status_teknis} tone={job.status_teknis === "SELESAI_TEKNIS" ? "green" : "blue"} />
        <p className="mb-1 mt-3 text-[11px] font-medium uppercase tracking-wide text-slate-500">Tagihan</p>
        <StatusPill value={job.tagihan?.status} tone={job.tagihan?.status === "LUNAS" ? "green" : "amber"} />
      </TableCell>
      <TableCell className="min-w-[175px] px-4 py-4 text-right">
        <p className="text-sm font-semibold text-slate-900">{money(job.nilai_alokasi)}</p>
        <p className="mt-1 text-xs text-slate-500">{job.sumber === "PROYEK" ? "Alokasi Job" : "Nilai layanan"}</p>
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button size="sm" onClick={() => onDetails(job)} className="gap-1.5"><Eye className="h-3.5 w-3.5" /> Detail</Button>
          {job.sumber === "PROYEK" && canOpenProject && job.parent_id && <Link href={`/dashboard/proyek/${job.parent_id}`} className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">Buka proyek</Link>}
          {job.sumber === "RETAIL" && canOpenRetail && <Link href={`/dashboard/retail/${job.retail_job_id || job.parent_id || job.id}`} className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">Buka permohonan</Link>}
          {job.sumber === "RETAIL" && canManageRetail && job.kontrak?.id && <Link href={`/dashboard/retail/pembagian-pekerjaan/${encodeURIComponent(job.kontrak.id)}`} className="inline-flex h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-3 text-xs font-medium text-sky-800 hover:bg-sky-100">Kelola Job &amp; RO</Link>}
        </div>
      </TableCell>
    </TableRow>
  );
}

function JobOverview({ job }: { job: Job }) {
  const contractName = job.kontrak?.nama_kontrak || job.kontrak?.nomor_kontrak || job.kontrak?.id_kontrak;
  const latestRevision = job.revisi_list?.at(-1);
  return (
    <>
      <div className="border-b border-slate-200 px-6 py-5 pr-14">
        <DialogHeader>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${job.sumber === "PROYEK" ? "bg-violet-100 text-violet-800" : "bg-cyan-100 text-cyan-800"}`}>{job.sumber === "PROYEK" ? "Job Proyek" : "Job Retail"}</span>
            {job.tahun_fiscal && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">Tahun {job.tahun_fiscal}</span>}
          </div>
          <DialogTitle className="text-xl">{job.nomor_job} · {job.nama_job || "Nama Job belum diisi"}</DialogTitle>
          <DialogDescription>Ringkasan keterkaitan Job dengan proyek atau klien, kontrak, RO, revisi, dan penagihan.</DialogDescription>
        </DialogHeader>
      </div>
      <div className="space-y-5 p-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Nilai Job</p><p className="mt-1 font-semibold text-slate-900">{money(job.nilai_alokasi)}</p><p className="mt-1 text-xs text-slate-500">{job.sumber === "PROYEK" ? "Alokasi Job" : "Nilai layanan"}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">{job.sumber === "PROYEK" ? "Unit pemilik Job" : "Unit pelaksana"}</p><p className="mt-1 font-semibold text-slate-900">{job.unit?.nama_unit || "Belum ditentukan"}</p><p className="mt-1 text-xs text-slate-500">{job.unit?.kode_unit || ""}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Kategori Job</p><p className="mt-1 font-semibold text-slate-900">{job.kategori_job || "Belum ditentukan"}</p><p className="mt-1 text-xs text-slate-500">Luaran wajib: {jobOutputLabel(job.jenis_bukti_hasil)}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Status Job</p><div className="mt-2"><StatusPill value={job.status_teknis} tone={job.status_teknis === "SELESAI_TEKNIS" ? "green" : "blue"} /></div></div>
        </div>

        <section className="rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div><h3 className="font-semibold text-slate-900">{job.sumber === "PROYEK" ? "Proyek, klien, dan kontrak" : "Permohonan, KJL, klien, dan kontrak"}</h3><p className="mt-1 text-sm text-slate-500">Informasi sumber yang menaungi Job ini.</p></div>
            {job.nomor_order_pilt && <span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">Order PILT · {job.nomor_order_pilt}</span>}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <DetailValue label={job.sumber === "PROYEK" ? "Nama proyek" : "Nama pekerjaan"} value={job.sumber === "PROYEK" ? job.parent_nama || "Belum dicatat" : job.nama_job || "Belum dicatat"} />
            <DetailValue label="Klien" value={job.client || "Belum dicatat"} />
            {job.sumber === "RETAIL" && <DetailValue label="Nomor KJL / permohonan" value={job.nomor_kjl || "Belum tercatat"} />}
            {job.sumber === "PROYEK" && <DetailValue label="Nomor order PILT" value={job.nomor_order_pilt || "Belum tercatat"} />}
            <DetailValue label="Nama kontrak" value={contractName || "Belum ada kontrak tertaut"} />
            <DetailValue label="Nomor kontrak" value={job.kontrak?.nomor_kontrak || "Belum dicatat"} />
            <DetailValue label="Jenis kontrak" value={job.kontrak?.jenis_kontrak || "Belum dicatat"} />
            <DetailValue label="Nilai kontrak" value={job.kontrak ? money(job.kontrak.nilai_kontrak_idr) : "Belum dicatat"} />
          </div>
        </section>

        {job.sumber === "RETAIL" && <section className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4"><div><h3 className="font-semibold text-slate-900">Lingkup analisis / pengujian KJL</h3><p className="mt-1 text-sm text-slate-500">Rincian yang ditugaskan ke Job dan DPM ini.</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{job.rincian_layanan?.length ?? 0} rincian</span></div>
          {job.rincian_layanan?.length ? <div className="mt-4 divide-y rounded-lg border border-slate-200">{job.rincian_layanan.map((item) => <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"><div><p className="font-medium text-slate-900">{item.nama_layanan}</p>{item.parameter_uji && <p className="mt-1 text-sm text-slate-500">{item.parameter_uji}</p>}</div><div className="text-right text-sm"><p className="font-medium">{item.jumlah ?? 0} sampel</p><p className="mt-1 text-xs text-slate-500">{money(item.subtotal)}</p></div></div>)}</div> : <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-500">Rincian KJL belum ditautkan ke Job ini.</p>}
        </section>}

        <section className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div><h3 className="font-semibold text-slate-900">RO yang terkait</h3><p className="mt-1 text-sm text-slate-500">Setiap RO menampilkan MAK dan plafon yang ditautkan ke Job.</p></div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{job.ro_list?.length ?? 0} RO</span>
          </div>
          {job.ro_list?.length ? <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {job.ro_list.map((ro) => <article key={ro.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="font-semibold text-slate-900">{ro.kode_ro}</h4><p className="mt-1 text-xs text-slate-500">Tahun fiskal {ro.tahun_fiscal}</p></div><StatusPill value={ro.status} tone={ro.status === "AKTIF" ? "green" : "neutral"} /></div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2"><DetailValue label="MAK" value={ro.mak ? `${ro.mak.kode_mak} · ${ro.mak.nama_mak}` : "Belum dipetakan"} /><DetailValue label="Plafon RO" value={money(ro.plafon)} /></div>
            </article>)}
          </div> : <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-500">Belum ada RO yang tertaut ke Job ini.</p>}
        </section>

        <section className="rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900">Status penagihan</h3>
          <p className="mt-1 text-sm text-slate-500">Proforma dan invoice yang terhubung ke Job ini.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2"><span className="text-sm font-medium text-slate-700">Status</span><StatusPill value={job.tagihan?.status} tone={job.tagihan?.status === "LUNAS" ? "green" : "amber"} /></div>
          {job.tagihan?.proforma && <p className="mt-3 text-sm text-slate-600">Proforma · <span className="font-medium text-slate-900">{job.tagihan.proforma}</span></p>}
          {job.tagihan?.invoice_list?.length ? <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {job.tagihan.invoice_list.map((invoice) => <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm"><span className="font-medium text-slate-800">{invoice.nomor_invoice}</span><span className="text-slate-500">{money(invoice.nilai_job)} · {niceStatus(invoice.status)}</span></div>)}
          </div> : <p className="mt-3 text-sm text-slate-500">Belum ada invoice tertaut.</p>}
        </section>

        <div className="rounded-lg bg-sky-50 px-4 py-3 text-sm leading-5 text-sky-900">Halaman ini merangkum hubungan Job dengan Proyek, kontrak, RO/MAK, revisi, dan tagihan. Pelaksanaan teknis Job dikelola terpisah melalui menu Pengujian.</div>

        <section className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Riwayat revisi Job</h3><p className="mt-1 text-sm text-slate-500">Paket revisi yang mencakup Job ini.</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{job.revisi_list?.length ?? 0}</span></div>
          {job.revisi_list?.length ? <div className="mt-4 space-y-2">
            {job.revisi_list.map((revision) => <div key={revision.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"><div><p className="font-medium text-slate-900">Revisi {revision.nomor_revisi}</p>{revision.nama_job_diajukan && <p className="mt-1 text-sm text-slate-500">Nama yang diajukan · {revision.nama_job_diajukan}</p>}</div><StatusPill value={revision.status} tone={revision.status === "DITERAPKAN" ? "green" : "amber"} /></div>)}
          </div> : <p className="mt-4 text-sm text-slate-500">Belum ada revisi Job yang tercatat.</p>}
          {latestRevision && <p className="mt-3 text-xs text-slate-500">Revisi terakhir yang terkait adalah revisi {latestRevision.nomor_revisi}.</p>}
        </section>
      </div>
    </>
  );
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-900">{value}</p></div>;
}

export default function JobsWorkspacePage() {
  const currentUser = useCurrentUser();
  const role = String(currentUser.data?.role ?? "").toLowerCase();
  const projectRoles = ["superadmin", "pilt_cs", "pilt_manager_operasional", "koordinator", "subkoor", "keu_penguji", "keu_billing", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan", "laboratorium", "ketua_kelompok"];
  const retailRoles = ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "keu_penguji", "keu_billing", "keu_bendahara_pengeluaran", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "ro_verifikator_teknis", "pimpinan", "spi"];
  const retailManagementRoles = ["superadmin", "koordinator", "subkoor", "pilt_cs", "pju_admin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"];
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("SEMUA");
  const [sourceReady, setSourceReady] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  useEffect(() => {
    const requestedSource = new URLSearchParams(window.location.search).get("sumber")?.toUpperCase();
    if (requestedSource === "PROYEK" || requestedSource === "RETAIL") setSource(requestedSource);
    setSourceReady(true);
  }, []);
  const jobsQuery = useQuery({
    queryKey: ["jobs-workspace", search, source, page],
    enabled: sourceReady,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (search.trim()) params.set("query", search.trim());
      if (source !== "SEMUA") params.set("sumber", source);
      return requestHrisApi<PageResponse>(`/api/pengujian/workspace-jobs?${params.toString()}`);
    },
    placeholderData: (previous) => previous,
  });
  const jobs = jobsQuery.data?.data ?? [];
  const pagination = jobsQuery.data?.pagination ?? { page, limit: 25, total_datas: 0, total_pages: 1 };
  return (
    <main className="mx-auto w-full max-w-[1720px] space-y-6 px-4 py-6 md:px-7">
      <header className="flex flex-col gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Operasional <span className="px-1 text-slate-300">/</span> Proyek &amp; RO</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Job &amp; RO</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Satu daftar untuk Job Proyek dan Job hasil pembagian KJL Retail. Buka detail untuk melihat RO, atau lanjutkan pengelolaan RO dari sumbernya.</p>
        </div>
        <Button variant="outline" onClick={() => jobsQuery.refetch()} disabled={jobsQuery.isFetching} className="gap-2 self-start sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${jobsQuery.isFetching ? "animate-spin" : ""}`} /> Muat ulang
        </Button>
      </header>

      <Card>
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>Daftar Job</CardTitle>
          <CardDescription className="mt-1">Job Proyek dan Retail dalam satu daftar. Gunakan filter sumber dan pencarian untuk menemukan Job, lalu buka detail keterkaitannya.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
        <div className="flex flex-col gap-3 border-b bg-muted/20 px-5 py-4 md:flex-row md:items-center md:px-6">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Cari nomor/nama Job, proyek, klien, order, kontrak, atau unit"
              className="h-10 w-full pl-10"
              aria-label="Cari Job"
            />
          </label>
          <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground">
            <span className="sr-only">Sumber Job</span><FileText className="h-4 w-4" aria-hidden="true" />
            <select value={source} onChange={(event) => { setSource(event.target.value); setPage(1); }} className="min-w-[130px] bg-transparent text-sm text-foreground outline-none">
              <option value="SEMUA">Semua sumber</option><option value="PROYEK">Job Proyek</option><option value="RETAIL">Job Retail</option>
            </select>
          </label>
        </div>

        {jobsQuery.isPending ? <div className="grid min-h-64 place-items-center px-5 py-12 text-sm text-slate-500"><div className="flex items-center gap-3"><RefreshCw className="h-5 w-5 animate-spin text-primary" /> Memuat daftar Job dan hubungan datanya…</div></div>
          : jobsQuery.isError ? <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">{apiErrorMessage(jobsQuery.error, "Daftar Job tidak dapat dimuat.")}</div>
          : jobs.length === 0 ? <div className="grid min-h-64 place-items-center px-5 py-12 text-center">
            <div><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Beaker className="h-6 w-6" /></span><h3 className="mt-4 font-semibold text-slate-900">Job tidak ditemukan</h3><p className="mt-1 max-w-md text-sm text-slate-500">Coba ubah kata pencarian atau pilih sumber Job yang lain.</p></div>
          </div>
          : <>
            <Table className="min-w-[1260px] text-left text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[220px]">Job</TableHead>
                    <TableHead className="min-w-[210px]">Sumber / klien / kontrak</TableHead>
                    <TableHead className="min-w-[190px]">RO dan MAK</TableHead>
                    <TableHead className="min-w-[180px]">Unit pelaksana</TableHead>
                    <TableHead className="min-w-[185px]">Status Job / tagihan</TableHead>
                    <TableHead className="min-w-[175px] text-right">Nilai dan tautan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => <JobRow key={`${job.sumber}:${job.id}`} job={job} canOpenProject={projectRoles.includes(role)} canOpenRetail={retailRoles.includes(role)} canManageRetail={retailManagementRoles.includes(role)} onDetails={setSelectedJob} />)}
                </TableBody>
              </Table>
            <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
              <p className="text-sm text-slate-500">Menampilkan {jobs.length ? ((pagination.page - 1) * pagination.limit) + 1 : 0}–{Math.min(pagination.page * pagination.limit, pagination.total_datas)} dari {pagination.total_datas} Job</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={pagination.page <= 1 || jobsQuery.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))} className="gap-1"><ArrowLeft className="h-4 w-4" /> Sebelumnya</Button>
                <span className="min-w-20 text-center text-xs text-slate-500">Halaman {pagination.page} / {Math.max(1, pagination.total_pages)}</span>
                <Button variant="outline" size="sm" disabled={pagination.page >= pagination.total_pages || jobsQuery.isFetching} onClick={() => setPage((value) => value + 1)} className="gap-1">Berikutnya <ArrowRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </>}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedJob)} onOpenChange={(open) => { if (!open) setSelectedJob(null); }}>
        <DialogContent className="max-h-[92vh] max-w-5xl gap-0 overflow-y-auto p-0" showCloseButton>
          {selectedJob && <JobOverview job={selectedJob} />}
        </DialogContent>
      </Dialog>
    </main>
  );
}
