"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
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
import { DataTable } from "@/components/table";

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
  const [pageSize, setPageSize] = useState(25);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  useEffect(() => {
    const requestedSource = new URLSearchParams(window.location.search).get("sumber")?.toUpperCase();
    if (requestedSource === "PROYEK" || requestedSource === "RETAIL") setSource(requestedSource);
    setSourceReady(true);
  }, []);
  const jobsQuery = useQuery({
    queryKey: ["jobs-workspace", search, source, page, pageSize],
    enabled: sourceReady,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search.trim()) params.set("query", search.trim());
      if (source !== "SEMUA") params.set("sumber", source);
      return requestHrisApi<PageResponse>(`/api/pengujian/workspace-jobs?${params.toString()}`);
    },
    placeholderData: (previous) => previous,
  });
  const jobs = jobsQuery.data?.data ?? [];
  const pagination = jobsQuery.data?.pagination ?? { page, limit: pageSize, total_datas: 0, total_pages: 1 };
  const columns = [
    {
      key: "nomor_job",
      header: "JOB",
      className: "min-w-[13rem] px-4 py-3",
      render: (job: Job) => <div className="flex min-w-0 items-start gap-3">
        <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${job.sumber === "PROYEK" ? "bg-violet-100 text-violet-700" : "bg-cyan-100 text-cyan-700"}`}>
          {job.sumber === "PROYEK" ? <BriefcaseBusiness className="size-4" /> : <ShoppingBag className="size-4" />}
        </span>
        <div className="min-w-0">
          <button type="button" onClick={() => setSelectedJob(job)} className="text-left font-semibold text-foreground hover:text-primary hover:underline">{job.nomor_job}</button>
          <p className="mt-0.5 max-w-[15rem] truncate text-sm text-muted-foreground" title={job.nama_job ?? "Nama Job belum diisi"}>{job.nama_job || "Nama Job belum diisi"}</p>
          <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${job.sumber === "PROYEK" ? "bg-violet-50 text-violet-800" : "bg-cyan-50 text-cyan-800"}`}>{job.sumber === "PROYEK" ? "Proyek" : "Retail"} · {job.tahun_fiscal ?? "-"}</span>
        </div>
      </div>,
    },
    {
      key: "sumber_kontrak",
      header: "PROYEK / KLIEN / KONTRAK",
      className: "min-w-[15rem] px-4 py-3",
      render: (job: Job) => {
        const contractName = job.kontrak?.nomor_kontrak || job.kontrak?.id_kontrak || job.kontrak?.nama_kontrak;
        return <div className="min-w-0">
          <p className="max-w-[17rem] truncate font-medium text-foreground" title={job.sumber === "PROYEK" ? job.parent_nama ?? "" : job.client ?? ""}>{job.sumber === "PROYEK" ? job.parent_nama || "Proyek belum dicatat" : job.client || "Klien belum dicatat"}</p>
          {job.sumber === "PROYEK" && <p className="mt-0.5 truncate text-xs text-muted-foreground">Klien · {job.client || "Belum dicatat"}</p>}
          {job.sumber === "RETAIL" && <p className="mt-0.5 truncate text-xs text-muted-foreground">KJL · {job.nomor_kjl || job.retail_job_id || "Belum tercatat"}</p>}
          <p className="mt-1 truncate text-xs text-muted-foreground" title={contractName ?? "Kontrak belum tertaut"}>Kontrak · {contractName || "Belum tertaut"}</p>
          {job.nomor_order_pilt && <p className="mt-0.5 truncate text-xs text-muted-foreground">Order PILT · {job.nomor_order_pilt}</p>}
        </div>;
      },
    },
    {
      key: "ro_list",
      header: "RO / MAK",
      className: "min-w-[11rem] px-4 py-3",
      render: (job: Job) => job.ro_list?.length ? <div className="space-y-1.5">
        {job.ro_list.slice(0, 2).map((ro) => <div key={ro.id} className="min-w-0">
          <p className="font-medium text-foreground">{ro.kode_ro}</p>
          <p className="max-w-[11rem] truncate text-xs text-muted-foreground" title={ro.mak?.nama_mak ?? "MAK belum dipetakan"}>{ro.mak?.kode_mak ?? "MAK belum dipetakan"}{ro.mak?.nama_mak ? ` · ${ro.mak.nama_mak}` : ""}</p>
        </div>)}
        {job.ro_list.length > 2 && <p className="text-xs text-muted-foreground">+{job.ro_list.length - 2} RO lainnya</p>}
      </div> : <span className="text-sm text-muted-foreground">Belum tertaut ke RO</span>,
    },
    {
      key: "unit",
      header: "UNIT PELAKSANA",
      className: "min-w-[11rem] px-4 py-3",
      render: (job: Job) => <div className="min-w-0"><p className="max-w-[12rem] font-medium text-foreground">{job.unit?.nama_unit || "Unit belum ditentukan"}</p><p className="mt-0.5 text-xs text-muted-foreground">{job.unit?.kode_unit || "Kode unit belum ada"}</p></div>,
    },
    {
      key: "status_teknis",
      header: "STATUS",
      className: "min-w-[12rem] px-4 py-3",
      render: (job: Job) => <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5"><span className="w-12 text-[11px] text-muted-foreground">Job</span><StatusPill value={job.status_teknis} tone={job.status_teknis === "SELESAI_TEKNIS" ? "green" : "blue"} /></div>
        <div className="flex flex-wrap items-center gap-1.5"><span className="w-12 text-[11px] text-muted-foreground">Tagihan</span><StatusPill value={job.tagihan?.status ?? "BELUM_DIAJUKAN"} tone={job.tagihan?.status === "LUNAS" ? "green" : "amber"} /></div>
      </div>,
    },
    {
      key: "nilai_alokasi",
      header: "NILAI / AKSI",
      className: "min-w-[13rem] px-4 py-3 text-right",
      render: (job: Job) => <div>
        <p className="font-semibold tabular-nums text-foreground">{money(job.nilai_alokasi)}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{job.sumber === "PROYEK" ? "Alokasi Job" : "Nilai layanan"}</p>
        <div className="mt-2 flex justify-end gap-1">
          <Button type="button" variant="outline" size="icon-sm" title="Lihat detail Job" aria-label="Lihat detail Job" onClick={() => setSelectedJob(job)}><Eye /></Button>
          {job.sumber === "PROYEK" && projectRoles.includes(role) && job.parent_id && <Link href={`/dashboard/proyek/${job.parent_id}`} className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground" title="Buka proyek" aria-label="Buka proyek"><ArrowUpRight className="size-4" /></Link>}
          {job.sumber === "RETAIL" && retailRoles.includes(role) && <Link href={`/dashboard/retail/${job.retail_job_id || job.parent_id || job.id}`} className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground" title="Buka permohonan Retail" aria-label="Buka permohonan Retail"><ArrowUpRight className="size-4" /></Link>}
          {job.sumber === "RETAIL" && retailManagementRoles.includes(role) && (job.retail_job_id || job.parent_id || job.id) && <Link href={`/dashboard/proyek/${encodeURIComponent(job.retail_job_id || job.parent_id || job.id)}`} className="inline-flex size-8 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100" title="Buka detail Proyek & RO" aria-label="Buka detail Proyek & RO"><BriefcaseBusiness className="size-4" /></Link>}
        </div>
      </div>,
    },
  ];
  return (
    <main className="mx-auto w-full max-w-[1720px] space-y-6 px-4 py-6 md:px-7">
      <header className="flex flex-col gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Operasional <span className="px-1 text-slate-300">/</span> Proyek &amp; RO</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Job &amp; RO</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Pantau RO/MAK, unit pelaksana, progres teknis, dan tagihan dari Job Proyek maupun Retail.</p>
        </div>
        <Button variant="outline" onClick={() => jobsQuery.refetch()} disabled={jobsQuery.isFetching} className="gap-2 self-start sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${jobsQuery.isFetching ? "animate-spin" : ""}`} /> Muat ulang
        </Button>
      </header>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
          <div className="min-w-[15rem] flex-1">
            <CardTitle className="text-lg">Daftar Job</CardTitle>
            <CardDescription className="mt-1">Cari nomor Job, proyek, klien, atau kontrak. Gunakan filter sumber untuk mempersempit daftar.</CardDescription>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative w-full sm:w-[22rem]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari nomor Job, proyek, klien, atau kontrak" className="h-10 pl-9" aria-label="Cari Job" />
            </label>
            <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground">
              <span className="sr-only">Sumber Job</span><FileText className="size-4" aria-hidden="true" />
              <select value={source} onChange={(event) => { setSource(event.target.value); setPage(1); }} className="min-w-[130px] bg-transparent text-sm text-foreground outline-none">
                <option value="SEMUA">Semua sumber</option><option value="PROYEK">Job Proyek</option><option value="RETAIL">Job Retail</option>
              </select>
            </label>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {jobsQuery.isPending ? <div role="status" className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground"><RefreshCw className="size-4 animate-spin text-primary" /> Memuat daftar Job…</div>
            : jobsQuery.isError ? <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-4 text-sm text-destructive">{apiErrorMessage(jobsQuery.error, "Daftar Job tidak dapat dimuat.")}</div>
            : <DataTable<Job>
              rows={jobs}
              rowKey={(job) => `${job.sumber}:${job.id}`}
              columns={columns}
              remoteSearch
              searchValue={search}
              hideSearch
              emptyMessage="Job tidak ditemukan. Coba ubah pencarian atau pilih sumber yang lain."
              tableClassName="min-w-[74rem]"
              pagination={{ page, pageSize, total: pagination.total_datas, totalPages: pagination.total_pages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
            />}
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
