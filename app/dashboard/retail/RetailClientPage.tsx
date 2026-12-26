"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CircleDollarSign,
  ClipboardList,
  Eye,
  FlaskConical,
  FileUp,
  FileText,
  Info,
  LoaderCircle,
  PackageCheck,
  Plus,
  Printer,
  RotateCw,
  Settings2,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { WorkflowDiagram, type WorkflowAction, type WorkflowStage } from "@/components/common/WorkflowDiagram";
import { ProjectClientField, type ProjectClient } from "@/components/proyek/ProjectClientField";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { JobWorkflowFields } from "@/components/pengujian/JobWorkflowFields";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobCategoryLabel, jobNeedsSampleAnswer, jobOutputLabel, jobSampleRequirementLabel, jobWorkflowIsComplete, sampleForJobOutput, kategoriJobOptions } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type OrderForm = {
  unit_pelaksana_id: string;
  client_id: string;
  kategori_job: string;
  ada_sampel: boolean | null;
  jenis_bukti_hasil: string | null;
  tanggal_permohonan: string;
  detail_perconto: string;
};

const retailWorkflowStages: WorkflowStage[] = [
  { title: "Catat permohonan", owner: "PILT Customer Service", icon: PackageCheck, color: "sky", summary: "Catat klien, DPM tujuan, jenis pekerjaan, dan kebutuhan sampel bila berlaku.", result: "MENUNGGU_PILT_CS", next: "PILT CS menyusun layanan dan tarif." },
  { title: "Susun layanan dan tarif", owner: "PILT Customer Service", icon: FileText, color: "violet", summary: "Pilih layanan dari katalog, isi jumlah dan tarif. Sistem menghitung total otomatis.", result: "MENUNGGU_PEMTEK", next: "Setelah dikirim, order masuk ke Pemtek untuk rincian teknis." },
  { title: "Lengkapi kelompok pengujian", owner: "PILT Pemtek", icon: FlaskConical, color: "violet", summary: "Pilih metode yang terhubung dengan tarif serta tetapkan kelompok pengujian dan pelaksana.", result: "MENUNGGU_KETUA_KELOMPOK", next: "Mapping menentukan metode, kelompok, dan pilihan produk/sifat uji." },
  { title: "Validasi KJL dan diskon", owner: "Ketua Kelompok", icon: FileUp, color: "indigo", summary: "Tetapkan nama pekerjaan, diskon, lalu setujui atau kembalikan KJL.", result: "DISETUJUI", next: "Setelah disetujui, PILT Customer Service membuat kontrak." },
  { title: "Buat kontrak", owner: "PILT Customer Service", icon: FileText, color: "violet", summary: "Buat dan cetak kontrak dari KJL yang sudah disetujui.", result: "KONTRAK TERCATAT", next: "DPM menyusun pembagian Job dan RO/MAK." },
  { title: "Bagi kontrak menjadi Job dan susun RO", owner: "DPM → Verifikator RO Teknis → Kepala Bagian Umum → Pimpinan", icon: ClipboardList, color: "indigo", summary: "DPM membagi habis nilai kontrak menjadi beberapa Job, menetapkan DPM pelaksana untuk tiap Job, lalu menyusun RO/MAK. Validasi berjenjang mengaktifkan RO untuk pengajuan belanja lewat SLIP.", result: "RO DISETUJUI", next: "Kasir PILT mencatat uang muka lunas sebelum pekerjaan teknis dimulai." },
  { title: "Pembayaran di muka", owner: "Kasir PILT", icon: CircleDollarSign, color: "amber", summary: "Skema otomatis untuk nilai di bawah Rp50 juta. Catat penerimaan satu atau beberapa kali sampai lunas sebelum pekerjaan teknis dimulai; tanpa termin.", result: "LUNAS", next: "Penerimaan masuk kas saat diterima; invoice akhir merekonsiliasi uang muka." },
  { title: "Pekerjaan dan dokumen hasil", owner: "PJU · Laboratorium · Analis · Ketua Kelompok · Koordinator", icon: FileUp, color: "sky", summary: "Pekerjaan mengikuti kategori dan keluaran hasil pada Job. Tugas Analis dan perpindahan sampel hanya dipakai untuk keluaran LHU.", result: "SIAP_DITAGIH", next: "LHU melalui pemeriksaan tugas Analis; keluaran lain langsung ke Koordinator." },
  { title: "Invoice akhir dan serah hasil", owner: "Billing · PILT", icon: Printer, color: "emerald", summary: "Invoice dibuat setelah laporan final, menggunakan uang muka yang sudah diterima.", result: "SELESAI", next: "Invoice tidak membuat transaksi kas kedua." },
];
const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const blankOrder = (): OrderForm => ({
  unit_pelaksana_id: "",
  client_id: "",
  kategori_job: "",
  ada_sampel: null,
  jenis_bukti_hasil: null,
  tanggal_permohonan: today(),
  detail_perconto: "",
});
function listRows(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function payload(value: unknown): Row {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object" && current.data && typeof current.data === "object"; index += 1) {
    current = current.data;
  }
  return current && typeof current === "object" ? current : {};
}

function displayDate(value: unknown) {
  if (!value) return "—";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("id-ID");
}

function billingStatus(job: Row): { value: string; label: string; tone: "ok" | "warn" | "danger" | "neutral" } {
  const status = String(job.invoice?.status ?? "");
  if (status === "LUNAS") return { value: "LUNAS", label: "Lunas", tone: "ok" };
  if (status === "DITERBITKAN" || status === "SEBAGIAN_DIBAYAR") return { value: "DITERBITKAN", label: status === "SEBAGIAN_DIBAYAR" ? "Dibayar sebagian" : "Ditagihkan", tone: "warn" };
  if (status === "DIBATALKAN") return { value: "DIBATALKAN", label: "Dibatalkan", tone: "danger" };
  return { value: "DRAFT", label: "Belum ditagihkan", tone: "neutral" };
}

function technicalStatusLabel(value: unknown) {
  const labels: Record<string, string> = {
    LEGACY: "Alur lama",
    MENUNGGU_PILT_CS: "Menunggu input layanan PILT CS",
    MENUNGGU_PEMTEK: "Menunggu Pemtek",
    MENUNGGU_KETUA_KELOMPOK: "Menunggu Ketua Kelompok",
    PERLU_PERBAIKAN: "Perlu perbaikan",
    DISETUJUI: "Penawaran disetujui",
    DITOLAK: "Penawaran ditolak",
    SUBKONTRAK: "Subkontrak",
  };
  const status = String(value ?? "LEGACY");
  return labels[status] ?? status.replaceAll("_", " ");
}

function advanceStatusLabel(value: unknown) {
  const labels: Record<string, string> = {
    TIDAK_BERLAKU: "Alur lama",
    BELUM_DIBAYAR: "Belum dibayar",
    SEBAGIAN: "Dibayar sebagian",
    LUNAS: "Lunas",
    REFUND_DIAJUKAN: "Refund menunggu validasi",
    REFUND_SEBAGIAN: "Refund sebagian",
    REFUND_SELESAI: "Refund selesai",
  };
  const status = String(value ?? "TIDAK_BERLAKU");
  return labels[status] ?? status.replaceAll("_", " ");
}

function serviceStatus(job: Row) {
  const status = String(job.status ?? "");
  const labels: Record<string, string> = {
    PERMOHONAN_DITERIMA: "Permohonan diterima",
    PERCONTO_DITERIMA: "Perconto diterima",
    PENGUJIAN: "Dalam pengujian",
    LHU_TERBIT: "LHU terbit",
    SIAP_DITAGIH: "Siap ditagih",
    INVOICE_DITERBITKAN: "Invoice diterbitkan",
    LUNAS: "Lunas",
    SELESAI: "Selesai",
    DIBATALKAN: "Dibatalkan",
  };
  return labels[status] ?? (status.replaceAll("_", " ") || "—");
}

export default function RetailClientPage() {
  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("__all");
  const [billingFilter, setBillingFilter] = useState("__all");
  const [technicalFilter, setTechnicalFilter] = useState("__all");
  const [advanceFilter, setAdvanceFilter] = useState("__all");
  const [unitFilter, setUnitFilter] = useState("__all");
  const [fiscalYearFilter, setFiscalYearFilter] = useState("__all");
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderReservation, setOrderReservation] = useState<{ id: string; nomor_order: string } | null>(null);
  const [orderReservationLoading, setOrderReservationLoading] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderForm>(blankOrder);
  const [error, setError] = useState("");
  const initiationQueryHandled = useRef(false);

  const user = useCurrentUser();
  const canViewRetail = user.data?.canViewRetail === true;
  const canCreateOrder = user.data?.canManageRetail === true;
  const canManageTariffs = user.data?.role?.toLowerCase() === "superadmin";
  const role = user.data?.role?.toLowerCase() ?? "";
  const canSubmitKjlServices = role === "superadmin" || role === "pilt_cs";
  const canPrepareKjlTechnical = role === "superadmin" || role === "pilt_pemtek";
  const canOpenRoPlan = ["superadmin", "koordinator", "subkoor", "pilt_cs", "pju_admin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(role);
  const invalidate = [apiQueryKeys.resource("retail")];

  const unitsQuery = use_query({
    tag: "retail",
    method: "retailUnits",
    params: {},
    enabled: canViewRetail,
    queryFn: async () => requestHrisApi("/api/retail/units"),
  });
  const units = useMemo(() => listRows(unitsQuery.data), [unitsQuery.data]);
  const unitOptions = useMemo(() => units.map((unit) => ({
    value: String(unit.id),
    label: [unit.kode_dpm, unit.nama_unit].filter(Boolean).join(" · "),
  })), [units]);
  const jobsQuery = use_query({
    tag: "retail",
    method: "retailJobs",
    params: { search, serviceFilter, billingFilter, technicalFilter, advanceFilter, unitFilter, fiscalYearFilter },
    enabled: canViewRetail,
    queryFn: async ({ search: query, serviceFilter: serviceStatus, billingFilter: invoiceStatus, technicalFilter: technicalStatus, advanceFilter: advanceStatus, unitFilter: unitId, fiscalYearFilter: year }) => {
      const params = new URLSearchParams({ limit: "100", page: "1" });
      if (query) params.set("query", query);
      if (serviceStatus !== "__all") params.set("status", serviceStatus);
      if (invoiceStatus !== "__all") params.set("status_invoice", invoiceStatus);
      if (technicalStatus !== "__all") params.set("status_validasi_teknis", technicalStatus);
      if (advanceStatus !== "__all") params.set("status_pembayaran_dimuka", advanceStatus);
      if (unitId !== "__all") params.set("unit_pelaksana_id", unitId);
      if (year !== "__all") params.set("tahun_fiscal", year);
      return requestHrisApi(`/api/retail/jobs?${params.toString()}`);
    },
  });
  const jobs = useMemo(() => listRows(jobsQuery.data).sort((a, b) => {
    const priority = (row: Row) => ["SELESAI", "DIBATALKAN"].includes(String(row.status)) ? 2 : 0;
    return priority(a) - priority(b) || new Date(String(b.created_at ?? 0)).getTime() - new Date(String(a.created_at ?? 0)).getTime();
  }), [jobsQuery.data]);
  const serviceFilterOptions = [
    { value: "PERMOHONAN_DITERIMA", label: "Permohonan diterima" },
    { value: "PERCONTO_DITERIMA", label: "Perconto diterima" },
    { value: "PENGUJIAN", label: "Dalam pengujian" },
    { value: "LHU_TERBIT", label: "LHU terbit" },
    { value: "SIAP_DITAGIH", label: "Siap ditagih" },
    { value: "INVOICE_DITERBITKAN", label: "Invoice diterbitkan" },
    { value: "LUNAS", label: "Lunas" },
    { value: "SELESAI", label: "Selesai" },
    { value: "DIBATALKAN", label: "Dibatalkan" },
  ];
  const billingFilterOptions = [
    { value: "DRAFT", label: "Belum ditagihkan" },
    { value: "DITERBITKAN", label: "Ditagihkan / dibayar sebagian" },
    { value: "LUNAS", label: "Lunas" },
    { value: "DIBATALKAN", label: "Invoice dibatalkan" },
  ];
  const technicalFilterOptions = [
    { value: "LEGACY", label: "Order lama" },
    { value: "MENUNGGU_PILT_CS", label: "Menunggu input layanan PILT CS" },
    { value: "MENUNGGU_PEMTEK", label: "Menunggu Pemtek" },
    { value: "MENUNGGU_KETUA_KELOMPOK", label: "Menunggu Ketua Kelompok" },
    { value: "PERLU_PERBAIKAN", label: "Perlu perbaikan" },
    { value: "DISETUJUI", label: "Disetujui" },
    { value: "DITOLAK", label: "Ditolak" },
    { value: "SUBKONTRAK", label: "Subkontrak" },
  ];
  const advanceFilterOptions = [
    { value: "TIDAK_BERLAKU", label: "Tidak berlaku (order lama)" },
    { value: "BELUM_DIBAYAR", label: "Belum dibayar" },
    { value: "SEBAGIAN", label: "Dibayar sebagian" },
    { value: "LUNAS", label: "Lunas" },
    { value: "REFUND_DIAJUKAN", label: "Refund menunggu validasi" },
    { value: "REFUND_SEBAGIAN", label: "Refund sebagian" },
    { value: "REFUND_SELESAI", label: "Refund selesai" },
  ];
  const fiscalYearOptions = useMemo(() => {
    const years = new Set(jobs.map((job) => Number(job.tahun_fiscal)).filter((year) => year > 0));
    years.add(new Date().getFullYear());
    if (fiscalYearFilter !== "__all") years.add(Number(fiscalYearFilter));
    return [...years].sort((a, b) => b - a).map((year) => ({ value: String(year), label: `TA ${year}` }));
  }, [jobs, fiscalYearFilter]);

  const summaryQuery = use_query({
    tag: "retail",
    method: "retailSummary",
    params: {},
    enabled: canViewRetail,
    queryFn: async () => payload(await requestHrisApi("/api/retail/summary")),
  });
  const summary = (summaryQuery.data as Row | undefined) ?? {};

  function showRetailQueue(serviceStatus = "__all", invoiceStatus = "__all") {
    setSearch("");
    setServiceFilter(serviceStatus);
    setBillingFilter(invoiceStatus);
    setTechnicalFilter("__all");
    setAdvanceFilter("__all");
    setUnitFilter("__all");
    setFiscalYearFilter("__all");
    window.requestAnimationFrame(() => document.getElementById("retail-order-list")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function openOrderForm() {
    setOrderForm(blankOrder());
    setOrderOpen(true);
    setError("");
    setOrderReservation(null);
    setOrderReservationLoading(true);
    try {
      const response = await requestHrisApi("/api/proyek/order-number/reserve", { method: "POST" });
      const reservation = payload(response) as { id?: string; nomor_order?: string };
      if (!reservation.id || !reservation.nomor_order) throw new Error("Nomor order belum diterima dari server.");
      setOrderReservation({ id: reservation.id, nomor_order: reservation.nomor_order });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Nomor order belum dapat disiapkan. Tutup form lalu coba lagi."));
    } finally {
      setOrderReservationLoading(false);
    }
  }
  useEffect(() => {
    if (user.isLoading || !canCreateOrder || initiationQueryHandled.current || typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("inisiasi") !== "retail") return;
    initiationQueryHandled.current = true;
    window.history.replaceState({}, "", "/dashboard/retail");
    void openOrderForm();
  }, [user.isLoading, canCreateOrder, openOrderForm]);
  const workflowActions: WorkflowAction[] = [
    {
      label: canCreateOrder ? "Buat order baru" : "Lihat permohonan",
      onClick: () => {
        if (!canCreateOrder) return showRetailQueue();
        window.location.assign("/dashboard/proyek?buat=order");
      },
    },
    ...(canSubmitKjlServices ? [{ label: "Susun layanan & tarif KJL", onClick: () => window.location.assign("/dashboard/retail/susun-kjl") }] : []),
    ...(canPrepareKjlTechnical ? [{ label: "Verifikasi teknis Pemtek", onClick: () => window.location.assign("/dashboard/retail/verifikasi-kebutuhan-kjl") }] : []),
    { label: "Lihat permohonan diproses", onClick: () => showRetailQueue("PENGUJIAN") },
    ...(canOpenRoPlan ? [{ label: "Pembagian Job Retail", onClick: () => window.location.assign("/dashboard/retail/pembagian-pekerjaan") }] : []),
    { label: "Lihat siap ditagih", onClick: () => showRetailQueue("SIAP_DITAGIH") },
    { label: "Lihat tagihan", onClick: () => showRetailQueue("INVOICE_DITERBITKAN", "DITERBITKAN") },
    { label: "Lihat tagihan lunas", onClick: () => showRetailQueue("__all", "LUNAS") },
  ];

  const createOrderMutation = use_mutation<unknown, Error, OrderForm>({
    tag: "retail",
    method: "createRetailOrder",
    invalidateKeys: invalidate,
    mutationFn: async (form) => requestHrisApi("/api/retail/jobs", {
      method: "POST",
      body: JSON.stringify({ ...form, nomor_order_reservasi_id: orderReservation?.id, client_id: String(form.client_id), unit_pelaksana_id: String(form.unit_pelaksana_id) }),
    }),
    onSuccess: () => {
      setOrderOpen(false);
      setOrderForm(blankOrder());
      setOrderReservation(null);
      setError("");
    },
    onError: (cause) => setError(apiErrorMessage(cause)),
  });

  async function saveOrder() {
    if (!orderReservation?.id) {
      setError("Nomor order belum siap. Tutup form lalu coba lagi.");
      return;
    }
    if (!orderForm.unit_pelaksana_id || !orderForm.client_id || !orderForm.tanggal_permohonan) {
      setError("DPM tujuan, klien dari Master Client, dan tanggal permohonan wajib dipilih.");
      return;
    }
    if (!orderForm.kategori_job) {
      setError("Jenis pekerjaan wajib dipilih.");
      return;
    }
    if (!jobWorkflowIsComplete(orderForm.kategori_job, orderForm.ada_sampel, orderForm.jenis_bukti_hasil)) {
      setError(orderForm.kategori_job === "SPECIAL_CASE" ? "Pilih keluaran untuk Special Case." : "Jawab apakah Job menggunakan sampel.");
      return;
    }
    try {
      setError("");
      await createOrderMutation.mutateAsync(orderForm);
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }
  const orderColumns = [
    {
      key: "job",
      header: "JOB / KLIEN",
      className: "min-w-[15rem]",
      render: (row: Row) => {
        const reportType = inferJobOutput(row.kategori_job, row.ada_sampel) ?? row.jenis_bukti_hasil;
        const latest = Array.isArray(row.bukti_hasil_list) ? row.bukti_hasil_list[0] : null;
        return <div><p className="text-xs font-medium text-sky-800">Order · {row.nomor_order_pilt ?? "Nomor lama"}</p><p className="mt-0.5 font-semibold">{row.nomor_job}</p><p className="mt-1 text-sm">{row.nama_pelanggan}</p><p className="mt-0.5 text-xs text-muted-foreground">{jobOutputLabel(reportType)} · {latest?.nomor_laporan || "Belum diajukan"}{latest?.status ? ` · ${String(latest.status).replaceAll("_", " ").toLocaleLowerCase("id-ID")}` : ""}</p></div>;
      },
    },
    { key: "date", header: "TANGGAL ORDER", className: "min-w-[8rem] whitespace-nowrap", render: (row: Row) => displayDate(row.tanggal_permohonan ?? row.created_at) },
    {
      key: "kategori_job",
      header: "JENIS KAJIAN / LAYANAN",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><span className="inline-flex max-w-full rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">{jobCategoryLabel(row.kategori_job)}</span>{jobSampleRequirementLabel(row.kategori_job, row.ada_sampel) && <p className="mt-1.5 text-xs text-muted-foreground">Sampel: {jobSampleRequirementLabel(row.kategori_job, row.ada_sampel)}</p>}</div>,
    },
    { key: "amount", header: "PENAWARAN / UANG MUKA", className: "min-w-[14rem]", render: (row: Row) => {
      const paid = (Array.isArray(row.pembayaran_dimuka) ? row.pembayaran_dimuka : []).filter((payment: Row) => payment.status === "TERCATAT").reduce((sum: number, payment: Row) => sum + Number(payment.nominal_bruto ?? 0), 0);
      return <div><p className="font-semibold tabular-nums">{Number(row.nilai_layanan ?? 0) ? formatRupiah(row.nilai_layanan) : "Tarif belum ditetapkan"}</p><p className="mt-1 text-xs text-muted-foreground">Order: {serviceStatus(row)}</p><p className="mt-0.5 text-xs text-muted-foreground">Teknis: {technicalStatusLabel(row.status_validasi_teknis)}</p><p className="mt-0.5 text-xs text-muted-foreground">Uang muka: {advanceStatusLabel(row.status_pembayaran_dimuka)}{row.mengikuti_flow_jlt && paid > 0 ? ` · ${formatRupiah(paid)} bruto diterima` : ""}</p></div>;
    } },
    {
      key: "actions",
      header: "AKSI",
      className: "min-w-[8rem]",
      render: (row: Row) => <Button size="sm" variant="outline" render={<Link href={`/dashboard/retail/${row.id}`} />}><Eye size={14} /> Lihat detail</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canViewRetail) return <Alert variant="destructive" className="m-6"><AlertDescription>Akses Proyek Retail hanya tersedia untuk Superadmin, role Keuangan, Koordinator Umum, dan operator retail yang ditetapkan.</AlertDescription></Alert>;

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div>
        <h1 className="text-2xl font-bold">Permohonan &amp; KJL</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Catat permohonan dan proses KJL di sini. Setelah KJL disetujui dan kontrak dicatat, pembagian Job Retail dikelola dari halaman khususnya; daftar RO proyek tersedia di menu RO.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canSubmitKjlServices && <Button variant="outline" render={<Link href="/dashboard/retail/susun-kjl" />}><FileText size={16} /> Susun layanan &amp; tarif</Button>}
        {canPrepareKjlTechnical && <Button variant="outline" render={<Link href="/dashboard/retail/verifikasi-kebutuhan-kjl" />}><FlaskConical size={16} /> Verifikasi Pemtek</Button>}
        {canOpenRoPlan && <Link href="/dashboard/retail/pembagian-pekerjaan"><Button variant="outline"><ClipboardList size={16} /> Pembagian Job Retail</Button></Link>}
        {canManageTariffs && <Button variant="outline" render={<Link href="/dashboard/katalog-analisis" />}><Settings2 size={16} /> Katalog & Tarif</Button>}
        {canCreateOrder && <Button render={<Link href="/dashboard/proyek?buat=order" />}><Plus size={16} /> Buat order baru</Button>}
      </div>
    </header>

    <WorkflowDiagram
      title="Alur Layanan Retail"
      description="Pilih tahap untuk melihat status dan penanggung jawab, atau gunakan tombol untuk membuka order yang perlu diproses."
      stages={retailWorkflowStages}
      actions={workflowActions}
      footerNote="Pekerjaan teknis baru dimulai setelah uang muka lunas. Kasir PILT mencatat penerimaan satu kali; invoice akhir merekonsiliasi uang muka tanpa membuat transaksi kas kedua."
    />

    <div className="grid gap-3 sm:grid-cols-3">
      {[
        { label: "Tagihan terbit", value: summary.tagihan_terbit, icon: FileText, accent: "bg-sky-50 text-sky-700" },
        { label: "Penerimaan tercatat", value: summary.penerimaan_lunas, icon: CircleDollarSign, accent: "bg-emerald-50 text-emerald-700" },
        { label: "Piutang berjalan", value: summary.piutang, icon: CircleDollarSign, accent: "bg-amber-50 text-amber-700" },
      ].map(({ label, value, icon: Icon, accent }) => <Card key={label}><CardContent className="flex min-h-[108px] items-center justify-between gap-4 !p-5 sm:!p-6"><div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-2 break-words text-xl font-semibold tracking-tight tabular-nums">{formatRupiah(Number(value ?? 0))}</p></div><span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${accent}`}><Icon size={19} /></span></CardContent></Card>)}
    </div>

    <Card id="retail-order-list" className="scroll-mt-6">
      <CardContent className="!space-y-4 !p-5 sm:!p-6">
        <div><h2 className="font-semibold">Daftar Order Layanan Retail</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Buka detail untuk melihat kategori pekerjaan, keluaran hasil, progres teknis, invoice, dan riwayat.</p></div>
        {jobsQuery.isError ? <EmptyData label="Daftar order retail belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void jobsQuery.refetch()}>Coba lagi</Button>} /> : <DataTable
          rows={jobs}
          rowKey={(row, index) => String(row.id ?? index)}
          remoteSearch
          searchValue={search}
          searchPlaceholder="Cari nomor Job, dokumen hasil, atau nama klien..."
          onSearchChange={setSearch}
          filters={[
            { field: "status", label: "Progres layanan", options: serviceFilterOptions },
            { field: "status_invoice", label: "Status tagihan", options: billingFilterOptions },
            { field: "status_validasi_teknis", label: "Validasi teknis", options: technicalFilterOptions },
            { field: "status_pembayaran_dimuka", label: "Uang muka", options: advanceFilterOptions },
            { field: "unit_pelaksana_id", label: "Unit pelaksana", options: unitOptions },
            { field: "tahun_fiscal", label: "Tahun fiskal", options: fiscalYearOptions },
          ]}
          filterValues={{ status: serviceFilter, status_invoice: billingFilter, status_validasi_teknis: technicalFilter, status_pembayaran_dimuka: advanceFilter, unit_pelaksana_id: unitFilter, tahun_fiscal: fiscalYearFilter }}
          onFilterChange={(field, value) => {
            if (field === "status") setServiceFilter(value);
            if (field === "status_invoice") setBillingFilter(value);
            if (field === "status_validasi_teknis") setTechnicalFilter(value);
            if (field === "status_pembayaran_dimuka") setAdvanceFilter(value);
            if (field === "unit_pelaksana_id") setUnitFilter(value);
            if (field === "tahun_fiscal") setFiscalYearFilter(value);
          }}
          emptyMessage={jobsQuery.isLoading ? "Memuat order retail..." : "Belum ada order layanan retail."}
          columns={orderColumns}
        />}
      </CardContent>
    </Card>

    <Modal
      open={orderOpen}
      onClose={() => { setOrderOpen(false); setError(""); setOrderReservation(null); }}
      title="Inisiasi Permohonan & KJL"
      description="Nomor order dibuat otomatis. PILT mencatat data klien dan permohonan; PILT CS memilih layanan dan tarif sebelum Pemtek melengkapi rencana teknis."
      size="lg"
      bodyClassName="space-y-4"
      footer={<><Button variant="outline" onClick={() => setOrderOpen(false)}>Batal</Button><Button disabled={createOrderMutation.isPending || orderReservationLoading || !orderReservation || unitsQuery.isError || !units.length || !orderForm.unit_pelaksana_id || !orderForm.client_id || !jobWorkflowIsComplete(orderForm.kategori_job, orderForm.ada_sampel, orderForm.jenis_bukti_hasil)} onClick={saveOrder}>{createOrderMutation.isPending || orderReservationLoading ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={15} />} Catat permohonan</Button></>}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
        <span className="text-sky-950">Nomor order otomatis</span>
        <strong className="tabular-nums text-sky-900">{orderReservationLoading ? "Menyiapkan…" : orderReservation?.nomor_order ?? "Belum tersedia"}</strong>
      </div>
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold">Data permohonan</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Tentukan unit pelaksana, klien, dan jenis pekerjaan untuk memulai order.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div className="grid min-w-0 content-start gap-1.5 text-sm font-medium">
            <span>DPM tujuan *</span>
            <FilterCombobox
              options={[{ value: "", label: unitsQuery.isLoading ? "Memuat DPM…" : "Pilih DPM pelaksana" }, ...unitOptions]}
              value={orderForm.unit_pelaksana_id}
              onValueChange={(value) => setOrderForm((current) => ({ ...current, unit_pelaksana_id: value }))}
              label="DPM tujuan"
              invalid={Boolean(unitsQuery.isError)}
            />
            {unitsQuery.isError ? (
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-normal text-amber-900">
                <span className="min-w-0">{apiErrorMessage(unitsQuery.error, "Daftar DPM belum dapat dimuat.")}</span>
                <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 bg-white" onClick={() => void unitsQuery.refetch()}><RotateCw size={13} /> Muat ulang</Button>
              </div>
            ) : !unitsQuery.isLoading && !unitOptions.length ? (
              <p className="text-xs font-normal text-muted-foreground">Belum ada DPM aktif yang dapat dipilih.</p>
            ) : null}
          </div>
          <div className="min-w-0"><ProjectClientField
            clientId={orderForm.client_id}
            name=""
            label="Klien dari Master Client"
            required
            onSelect={(client: ProjectClient | null) => setOrderForm((current) => ({ ...current, client_id: client?.id ?? "" }))}
          /></div>
          <label className="grid min-w-0 content-start gap-1.5 text-sm">Jenis pekerjaan *<FilterCombobox options={[{ value: "", label: "Pilih jenis pekerjaan" }, ...kategoriJobOptions]} value={orderForm.kategori_job} onValueChange={(value) => setOrderForm((current) => {
            const sampleApplies = jobNeedsSampleAnswer(value);
            const sample = sampleApplies && value === current.kategori_job ? current.ada_sampel : null;
            return { ...current, kategori_job: value, ada_sampel: sample, jenis_bukti_hasil: inferJobOutput(value, sample) };
          })} label="Pilih jenis pekerjaan" /></label>
          <label className="grid min-w-0 content-start gap-1.5 text-sm">Tanggal permohonan *<Input className="w-full min-w-0" type="date" value={orderForm.tanggal_permohonan} onChange={(event) => setOrderForm((current) => ({ ...current, tanggal_permohonan: event.target.value }))} /></label>
          {orderForm.kategori_job && <div className="min-w-0 sm:col-span-2"><JobWorkflowFields
            category={orderForm.kategori_job}
            sample={orderForm.ada_sampel}
            output={orderForm.jenis_bukti_hasil}
            onSampleChange={(value) => setOrderForm((current) => ({ ...current, ada_sampel: value, jenis_bukti_hasil: inferJobOutput(current.kategori_job, value) }))}
            onOutputChange={(value) => setOrderForm((current) => ({ ...current, jenis_bukti_hasil: value, ada_sampel: current.kategori_job === "SPECIAL_CASE" ? sampleForJobOutput(current.kategori_job, value) ?? null : current.ada_sampel }))}
          /></div>}
          <label className="grid min-w-0 gap-1.5 text-sm sm:col-span-2">Keterangan permohonan / perconto<textarea className="min-h-24 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={2000} value={orderForm.detail_perconto} onChange={(event) => setOrderForm((current) => ({ ...current, detail_perconto: event.target.value }))} placeholder="Ruang lingkup awal, keterangan sampel, atau catatan permohonan" /></label>
        </div>
      </section>
      {orderForm.ada_sampel === true && <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-relaxed text-sky-950"><span className="font-semibold">Penerimaan perconto.</span> Perconto dapat dicatat setelah order dibuat melalui tahap Penerimaan Sampel.</div>}
      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
        <Info size={18} className="mt-0.5 shrink-0 text-amber-700" />
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">Tarif dan nilai belum ditetapkan di tahap ini</p>
          <p className="leading-relaxed text-amber-900">PILT CS memilih layanan dan tarif, Pemtek melengkapi metode serta kelompok pengujian, lalu Ketua Kelompok menetapkan nama pekerjaan dan diskon. PILT Customer Service mencatat kontrak, kemudian Kasir PILT mencatat pembayaran di muka.</p>
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </Modal>

  </section>;
}
