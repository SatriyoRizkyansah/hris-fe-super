"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, CircleAlert, ClipboardCheck, Eye, LoaderCircle, RefreshCw, RotateCcw, ShieldCheck, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { jobCategoryLabel, jobSampleRequirementLabel } from "@/lib/pengujian/job-workflow";
import { kjlAnalystTasks, kjlLineGroup, kjlLineMappings, kjlLineMethod, kjlReadiness } from "@/components/retail/kjl-readiness";

type Row = Record<string, any>;

function calibrationValues(value: unknown) {
  return Array.isArray(value) && value.length ? value.map(String).join(", ") : "Belum ditetapkan";
}
type Decision = "DISETUJUI" | "PERLU_PERBAIKAN" | "DITOLAK" | "SUBKONTRAK";

function dataRows(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function paginationOf(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (current.pagination) return current.pagination as { total_datas?: number; total_pages?: number };
    current = current.data;
  }
  return { total_datas: 0, total_pages: 1 };
}

function amount(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function displayDate(value: unknown) {
  if (!value) return "Belum dicatat";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "Belum dicatat" : parsed.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

function decisionLabel(value: unknown) {
  const labels: Record<string, string> = {
    MENUNGGU_KETUA_KELOMPOK: "Menunggu validasi Ketua Kelompok",
    MENUNGGU_PEMTEK: "Menunggu Pemtek",
    LEGACY: "Data lama",
    DISETUJUI: "Disetujui",
    PERLU_PERBAIKAN: "Perlu perbaikan",
    DITOLAK: "Ditolak",
    SUBKONTRAK: "Subkontrak",
  };
  return labels[String(value)] ?? String(value ?? "—").replaceAll("_", " ");
}

function decisionTone(value: unknown): "ok" | "warn" | "danger" | "neutral" {
  if (value === "DISETUJUI") return "ok";
  if (value === "PERLU_PERBAIKAN") return "warn";
  if (value === "DITOLAK") return "danger";
  if (value === "SUBKONTRAK") return "neutral";
  return "warn";
}

export default function RetailKjlValidationPage() {
  const userQuery = useCurrentUser();
  const role = String(userQuery.data?.role ?? "").toLocaleLowerCase("id-ID");
  const canReview = role === "superadmin" || role === "ketua_kelompok";
  const [search, setSearch] = useState("");
  const [validationStatus, setValidationStatus] = useState("BELUM_DIVALIDASI");
  const deferredSearch = useDeferredValue(search.trim());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detail, setDetail] = useState<Row | null>(null);
  const [validationTarget, setValidationTarget] = useState<Row | null>(null);
  const [workName, setWorkName] = useState("");
  const [discount, setDiscount] = useState("0");
  const [note, setNote] = useState("");
  const [validationError, setValidationError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const queueQuery = use_query({
    tag: "retail",
    method: "ketuaKjlValidationQueue",
    params: { page, limit: pageSize, query: deferredSearch, status_validasi_kjl: validationStatus },
    enabled: canReview,
    queryFn: async ({ page: currentPage, limit, query, status_validasi_kjl }) => {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(limit) });
      if (query) params.set("query", query);
      params.set("status_validasi_kjl", String(status_validasi_kjl));
      return requestHrisApi(`/api/retail/antrean-validasi-kjl?${params.toString()}`);
    },
  });

  const rows = useMemo(() => dataRows(queueQuery.data), [queueQuery.data]);
  const pagination = paginationOf(queueQuery.data);
  const total = Number(pagination.total_datas ?? rows.length);
  const totalPages = Math.max(1, Number(pagination.total_pages ?? 1));
  const isPendingFilter = validationStatus === "BELUM_DIVALIDASI";
  const beforeDiscount = amount(validationTarget?.nilai_sebelum_diskon || validationTarget?.nilai_layanan);
  const discountAmount = amount(discount);
  const afterDiscount = Math.max(0, beforeDiscount - discountAmount);
  const validationReadiness = validationTarget ? kjlReadiness(validationTarget) : null;
  const approvalReady = Boolean(validationTarget && validationReadiness?.ready && workName.trim() && Number.isSafeInteger(discountAmount) && discountAmount >= 0 && discountAmount < beforeDiscount && afterDiscount > 0 && afterDiscount < 50_000_000);

  function openValidation(row: Row) {
    setValidationTarget(row);
    setWorkName(String(row.nama_pekerjaan ?? ""));
    setDiscount(String(row.diskon_nominal ?? 0));
    setNote("");
    setValidationError("");
  }

  async function decide(decision: Decision) {
    if (!validationTarget) return;
    if (decision === "DISETUJUI" && !approvalReady) {
      setValidationError(validationReadiness?.missing.length
        ? `Lengkapi kesiapan KJL terlebih dahulu: ${validationReadiness.missing.join(" ")}`
        : "Lengkapi nama pekerjaan dan pastikan nilai setelah diskon lebih dari Rp0 serta di bawah Rp50 juta.");
      return;
    }
    if (decision !== "DISETUJUI" && !note.trim()) {
      setValidationError("Catatan wajib diisi untuk meminta perbaikan, menolak, atau menetapkan subkontrak.");
      return;
    }
    setSaving(true);
    setValidationError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${validationTarget.id}/validasi-teknis`, {
        method: "POST",
        body: JSON.stringify({
          keputusan: decision,
          ...(note.trim() ? { catatan: note.trim() } : {}),
          ...(decision === "DISETUJUI" ? { nama_pekerjaan: workName.trim(), diskon_nominal: discountAmount } : {}),
        }),
      });
      setValidationTarget(null);
      setSuccessMessage(`${decisionLabel(decision)} · ${validationTarget.nomor_order_pilt ?? validationTarget.nomor_job} berhasil dicatat.`);
      await queueQuery.refetch();
    } catch (error) {
      setValidationError(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: "nomor_job",
      header: "KJL / Tanggal",
      className: "min-w-[10rem]",
      render: (row: Row) => <div><p className="font-semibold">{row.nomor_order_pilt ?? row.nomor_job}</p><p className="mt-1 text-xs text-muted-foreground">Permohonan {displayDate(row.tanggal_permohonan)}</p></div>,
    },
    {
      key: "pelanggan",
      header: "Klien / Unit",
      className: "min-w-[12rem]",
      render: (row: Row) => <div><p className="font-medium">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.kode_unit ? `${row.unit_pelaksana.kode_unit} — ` : ""}{row.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p></div>,
    },
    {
      key: "kategori_job",
      header: "JENIS KAJIAN / LAYANAN",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><span className="inline-flex max-w-full rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">{jobCategoryLabel(row.kategori_job)}</span>{jobSampleRequirementLabel(row.kategori_job, row.ada_sampel) && <p className="mt-1.5 text-xs text-muted-foreground">Sampel: {jobSampleRequirementLabel(row.kategori_job, row.ada_sampel)}</p>}</div>,
    },
    {
      key: "rincian",
      header: "Rincian penawaran",
      className: "min-w-[14rem] max-w-[22rem]",
      render: (row: Row) => { const readiness = kjlReadiness(row); return <div><p className="line-clamp-2 font-medium">{row.rincian_layanan?.[0]?.nama_layanan ?? row.detail_perconto ?? "Belum ada rincian layanan"}</p><p className="mt-1 text-xs text-muted-foreground">{readiness.itemCount ? readiness.isCalibration ? `${readiness.itemCount} item · kebutuhan kalibrasi ${readiness.calibrationPlanCount}/${readiness.itemCount}` : `${readiness.itemCount} item · metode ${readiness.methodCount}/${readiness.itemCount}` : "Menunggu rincian Pemtek"}</p></div>; },
    },
    {
      key: "nilai_sebelum_diskon",
      header: "Nilai penawaran",
      className: "min-w-[10rem] text-right",
      render: (row: Row) => <div className="text-right"><p className="font-semibold tabular-nums">{formatRupiah(row.nilai_sebelum_diskon || row.nilai_layanan)}</p><p className="mt-1 text-xs text-muted-foreground">Sebelum diskon</p></div>,
    },
    {
      key: "status_validasi_teknis",
      header: "Status",
      className: "min-w-[12rem]",
      render: (row: Row) => <StatusBadge status={decisionTone(row.status_validasi_teknis)}>{decisionLabel(row.status_validasi_teknis)}</StatusBadge>,
    },
    {
      key: "kesiapan",
      header: "Kesiapan KJL",
      className: "min-w-[15rem] max-w-[20rem]",
      render: (row: Row) => { const readiness = kjlReadiness(row); const plannedAnalysts = [...new Set((row.rincian_layanan ?? []).flatMap((line: Row) => (line.analis_list ?? []).map((entry: Row) => entry.analis?.nama).filter(Boolean)))]; return <div><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge>{readiness.missing.length ? <p className="mt-1.5 text-xs leading-relaxed text-amber-800">{readiness.missing[0]}</p> : <p className="mt-1.5 text-xs text-muted-foreground">{readiness.isCalibration ? "Rentang ukur, peralatan standar, acuan kalibrasi, dan pelaksana lengkap." : "Metode, mapping, dan pelaksana rencana lengkap."}</p>}<p className="mt-1 text-xs text-muted-foreground">Pelaksana rencana: {plannedAnalysts.length ? plannedAnalysts.join(", ") : "belum ditetapkan"}</p></div>; },
    },
    {
      key: "aksi",
      header: "Aksi",
      className: "min-w-[13rem] text-right",
      render: (row: Row) => <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setDetail(row)}><Eye /> Detail</Button>{row.status_validasi_teknis === "MENUNGGU_KETUA_KELOMPOK" ? <Button size="sm" onClick={() => openValidation(row)}><ClipboardCheck /> Validasi</Button> : null}</div>,
    },
  ];

  return (
    <main className="space-y-6 pb-8">
      <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700"><ShieldCheck size={17} /> Operasional · Retail</div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">Validasi KJL</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Tinjau ruang lingkup dan nilai penawaran dari Pemtek. Setujui dengan nama pekerjaan dan diskon, atau kirim keputusan beserta catatan tanpa membuka detail Job satu per satu.</p>
          </div>
          <Button type="button" variant="outline" onClick={() => void queueQuery.refetch()} disabled={queueQuery.isFetching}>
            {queueQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang
          </Button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">{isPendingFilter ? "Belum divalidasi" : validationStatus === "SUDAH_DIVALIDASI" ? "Sudah divalidasi" : "KJL sesuai filter"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{queueQuery.isLoading ? "—" : total}</p><p className="mt-1 text-xs text-muted-foreground">KJL dalam hasil filter</p></div>
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Peran pemeriksa</p><p className="mt-1 text-base font-semibold">{role === "superadmin" ? "Superadmin" : "Ketua Kelompok"}</p><p className="mt-1 text-xs text-muted-foreground">Data Ketua dibatasi ke unit pada kelompok aktif</p></div>
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Setelah disetujui</p><p className="mt-1 text-base font-semibold">PILT mencatat kontrak</p><p className="mt-1 text-xs text-muted-foreground">Nilai yang disepakati menjadi dasar kontrak Retail</p></div>
        </div>
      </header>

      {!userQuery.isLoading && !canReview ? <Alert variant="destructive"><CircleAlert /><AlertDescription>Halaman ini hanya tersedia untuk Ketua Kelompok dan Superadmin.</AlertDescription></Alert> : null}
      {successMessage ? <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900"><Check /><AlertDescription className="flex items-center justify-between gap-3">{successMessage}<button type="button" className="rounded p-1 hover:bg-emerald-100" aria-label="Tutup pesan" onClick={() => setSuccessMessage("")}><X size={15} /></button></AlertDescription></Alert> : null}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div><CardTitle>Daftar validasi KJL</CardTitle><CardDescription className="mt-1">Pilih status untuk meninjau KJL yang menunggu pemeriksaan atau melihat keputusan yang sudah dicatat.</CardDescription></div>
        </CardHeader>
        <CardContent className="p-5">
          {userQuery.isLoading || (canReview && queueQuery.isLoading) ? <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean KJL…</div> : null}
          {canReview && queueQuery.isError ? <div className="space-y-2"><EmptyData label={apiErrorMessage(queueQuery.error, "Antrean KJL belum dapat dimuat.")} action={<Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()}>Coba lagi</Button>} /><p className="text-center text-xs text-muted-foreground">Jika keanggotaan Ketua atau unit kelompok belum dipetakan, minta administrator memperbarui data kelompok aktif.</p></div> : null}
          {canReview && !queueQuery.isLoading && !queueQuery.isError ? <DataTable
            rows={rows}
            rowKey={(row, index) => String(row.id ?? index)}
            columns={columns}
            remoteSearch
            searchValue={search}
            onSearchChange={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Cari nomor Job, klien, atau pekerjaan"
            filters={[{ field: "status_validasi_teknis", label: "Status validasi KJL", options: [
              { label: "Belum divalidasi · prioritas", value: "BELUM_DIVALIDASI" },
              { label: "Sudah divalidasi", value: "SUDAH_DIVALIDASI" },
            ] }]}
            filterValues={{ status_validasi_teknis: validationStatus === "SEMUA" ? "__all" : validationStatus }}
            onFilterChange={(_field, value) => { setValidationStatus(value === "__all" ? "SEMUA" : value); setPage(1); }}
            emptyMessage={isPendingFilter ? "Tidak ada KJL yang menunggu validasi. Antrean akan terisi saat Pemtek mengirim penawaran." : validationStatus === "SUDAH_DIVALIDASI" ? "Belum ada keputusan validasi KJL yang tercatat." : "Tidak ada KJL yang sesuai dengan filter."}
            tableClassName="min-w-[82rem]"
            pagination={{ page, pageSize, total, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
          /> : null}
        </CardContent>
      </Card>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Detail KJL · ${detail?.nomor_order_pilt ?? detail?.nomor_job ?? ""}`} description={detail ? `${detail.nama_pelanggan ?? detail.client?.nama ?? "Klien belum tercatat"}` : undefined} size="xl" contentClassName="!max-h-[94dvh]" bodyClassName="space-y-3 bg-muted/20" footer={<>
        {detail ? <Link href={`/dashboard/retail/${detail.id}`}><Button type="button" variant="outline"><ArrowUpRight size={15} /> Buka halaman Job</Button></Link> : null}
        <Button type="button" variant="outline" onClick={() => setDetail(null)}>Tutup</Button>
        {detail?.status_validasi_teknis === "MENUNGGU_KETUA_KELOMPOK" ? <Button type="button" onClick={() => { openValidation(detail); setDetail(null); }}><ClipboardCheck /> Validasi KJL</Button> : null}
      </>}>
        {detail ? <>
          <ModalSection title="Ringkasan permohonan" description="Identitas dasar yang digunakan untuk meninjau KJL." action={<StatusBadge status={decisionTone(detail.status_validasi_teknis)}>{decisionLabel(detail.status_validasi_teknis)}</StatusBadge>} className="bg-background">
            <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Nomor KJL", detail.nomor_order_pilt ?? detail.nomor_job],
                ["Tanggal permohonan", displayDate(detail.tanggal_permohonan)],
                ["Klien", detail.nama_pelanggan ?? detail.client?.nama],
                ["Unit pelaksana", `${detail.unit_pelaksana?.kode_unit ? `${detail.unit_pelaksana.kode_unit} · ` : ""}${detail.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}`],
                ["Jenis kajian / layanan", jobCategoryLabel(detail.kategori_job)],
                ["Kebutuhan sampel", jobSampleRequirementLabel(detail.kategori_job, detail.ada_sampel) ?? (detail.ada_sampel === true ? "Dengan sampel" : detail.ada_sampel === false ? "Tanpa sampel" : "Belum ditentukan")],
              ].map(([label, value]) => <div key={label} className="min-w-0 border-l-2 border-slate-200 pl-3"><dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value || "Belum tercatat"}</dd></div>)}
            </dl>
            {detail.detail_perconto ? <div className="mt-4 rounded-lg border border-sky-100 bg-sky-50/60 px-3 py-2.5"><p className="text-[11px] font-semibold uppercase tracking-wide text-sky-800">Keterangan kebutuhan</p><p className="mt-1 text-sm leading-relaxed">{detail.detail_perconto}</p></div> : null}
          </ModalSection>

          <ModalSection title="Rincian penawaran Pemtek" description={detail.kategori_job === "KALIBRASI" ? "Layanan, kebutuhan kalibrasi, pelaksana, dan nilai yang menjadi dasar keputusan Ketua Kelompok." : "Layanan, metode, pemetaan teknis, dan nilai yang akan menjadi dasar keputusan Ketua Kelompok."} action={Array.isArray(detail.rincian_layanan) ? <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{detail.rincian_layanan.length} layanan</span> : null} className="bg-background">
            {Array.isArray(detail.rincian_layanan) && detail.rincian_layanan.length ? <div className="overflow-hidden rounded-xl border bg-background">
              {detail.rincian_layanan.map((line: Row, index: number) => {
                const mappings = kjlLineMappings(line);
                const analysts = (line.analis_list ?? []).map((entry: Row) => entry.analis?.nama).filter(Boolean);
                const calibration = detail.kategori_job === "KALIBRASI";
                return <article key={line.id ?? index} className={`grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_13rem] ${index ? "border-t" : ""}`}>
                  <div className="min-w-0">
                    <div className="flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-50 text-xs font-semibold text-sky-800">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h3 className="font-semibold leading-snug">{line.nama_layanan || "Layanan tanpa nama"}</h3><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan || "unit"}{!calibration && (line.parameter_uji || line.tarif_master?.parameter_uji) ? ` · Analisis: ${line.parameter_uji || line.tarif_master.parameter_uji}` : ""}</p></div></div>
                    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{calibration ? "Kelompok layanan" : "Kelompok pengujian"}</dt><dd className="mt-1 break-words text-xs leading-relaxed">{kjlLineGroup(line) || "Belum dipetakan"}</dd></div>
                      {calibration ? <><div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Rentang ukur</dt><dd className="mt-1 break-words text-xs leading-relaxed">{calibrationValues(line.kalibrasi_rentang_ukur)}</dd></div><div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Peralatan standar</dt><dd className="mt-1 break-words text-xs leading-relaxed">{calibrationValues(line.kalibrasi_peralatan_standar)}</dd></div><div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Acuan metode kalibrasi</dt><dd className="mt-1 break-words text-xs leading-relaxed">{calibrationValues(line.kalibrasi_acuan_metode)}</dd></div></> : <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Metode uji</dt><dd className="mt-1 break-words text-xs leading-relaxed">{kjlLineMethod(line) || "Belum dicatat"}</dd></div>}
                    </dl>
                    {calibration ? null : <div className="mt-3 rounded-lg bg-muted/30 px-3 py-2.5"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Produk / sifat uji</p>{mappings.length ? <ul className="mt-1.5 space-y-1 text-xs leading-relaxed">{mappings.map((mapping: Row, mappingIndex: number) => <li key={mapping.id ?? `${mapping.bahan_produk}-${mappingIndex}`}><span className="font-medium">{mapping.bahan_produk || "Produk belum dicatat"}</span><span className="text-muted-foreground"> — {mapping.nama_pengujian || "Sifat uji belum dicatat"}</span></li>)}</ul> : <p className="mt-1 text-xs text-muted-foreground">Belum ada produk atau sifat uji yang terhubung ke metode ini.</p>}</div>}
                    <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Pelaksana rencana</span>{analysts.length ? analysts.map((name: string) => <span key={name} className="rounded-full border bg-background px-2.5 py-1 text-[11px]">{name}</span>) : <span className="text-xs text-muted-foreground">Belum ditetapkan</span>}</div>
                  </div>
                  <aside className="flex flex-row items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 sm:items-end lg:flex-col lg:justify-center lg:text-right">
                    <div><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Tarif per {line.satuan || "unit"}</p><p className="mt-1 text-sm font-medium tabular-nums">{formatRupiah(line.tarif)}</p></div>
                    <div className="lg:border-t lg:pt-2"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Subtotal</p><p className="mt-1 text-base font-semibold tabular-nums">{formatRupiah(line.subtotal)}</p></div>
                  </aside>
                </article>;
              })}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-slate-900 px-4 py-3 text-white sm:px-5"><span className="text-sm text-slate-300">Total penawaran sebelum diskon</span><strong className="text-lg tabular-nums">{formatRupiah(detail.nilai_sebelum_diskon || detail.nilai_layanan)}</strong></div>
            </div> : <p className="rounded-lg border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">Belum ada rincian tarif yang dikirim PILT CS.</p>}
          </ModalSection>

          {(() => { const readiness = kjlReadiness(detail); const tasks = kjlAnalystTasks(detail); return <>
            <ModalSection title="Kesiapan KJL" description="Ringkasan kelengkapan yang diperiksa sebelum keputusan Ketua Kelompok." action={<StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge>} className="bg-background">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(readiness.isCalibration
                  ? [["Rincian layanan", readiness.itemCount], ["Kebutuhan kalibrasi", `${readiness.calibrationPlanCount}/${readiness.itemCount}`], ["Pelaksana rencana", `${readiness.plannedAnalystCount}/${readiness.itemCount}`]]
                  : [["Rincian layanan", readiness.itemCount], ["Metode tercatat", `${readiness.methodCount}/${readiness.itemCount}`], ["Mapping tersedia", `${readiness.mappingCount}/${readiness.itemCount}`], ["Pelaksana rencana", `${readiness.plannedAnalystCount}/${readiness.itemCount}`]]
                ).map(([label, value]) => <div key={label} className="rounded-lg bg-muted/30 px-3 py-2"><p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>)}
              </div>
              {readiness.missing.length ? <ul className="mt-3 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-950">{readiness.missing.map((item) => <li key={item} className="flex gap-2"><CircleAlert size={15} className="mt-0.5 shrink-0" /><span>{item}</span></li>)}</ul> : <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">{readiness.isCalibration ? "Rentang ukur, peralatan standar, acuan metode kalibrasi, dan pelaksana rencana lengkap." : "Metode, mapping produk/sifat uji, dan pelaksana rencana lengkap untuk layanan yang memerlukan sampel."}</p>}
            </ModalSection>
            <ModalSection title="Pelaksanaan teknis" description="Tugas aktual analis akan tercatat setelah pembagian pekerjaan teknis." className="bg-background">
              {tasks.length ? <div className="overflow-hidden rounded-lg border"><div className="grid gap-2 bg-muted/30 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.7fr)_8rem]"><span>{detail.kategori_job === "KALIBRASI" ? "Tugas kalibrasi" : "Tugas / metode"}</span><span>Analis</span><span>Status</span></div>{tasks.map((task: Row) => <div key={task.id} className="grid gap-2 border-t px-3 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.7fr)_8rem]"><div><p className="font-medium">{task.nama_tugas || (detail.kategori_job === "KALIBRASI" ? "Pekerjaan kalibrasi" : "Tugas pengujian")}</p>{detail.kategori_job !== "KALIBRASI" && <p className="mt-1 text-xs text-muted-foreground">{task.metode_uji_master?.nama || task.metode_uji || "Metode belum dicatat"}</p>}</div><p>{task.analis?.nama ?? "Analis belum ditugaskan"}</p><StatusBadge status={task.status === "SELESAI" ? "ok" : "neutral"}>{String(task.status ?? "Belum dimulai").replaceAll("_", " ")}</StatusBadge></div>)}</div> : <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">Belum ada tugas teknis aktual. Pembagian analis dilakukan pada tahap pelaksanaan.</p>}
            </ModalSection>
          </>; })()}

          {Array.isArray(detail.validasi_teknis) && detail.validasi_teknis.length ? <ModalSection title="Riwayat keputusan" description="Keputusan sebelumnya tetap tersimpan bersama Job." className="bg-background">
            <ol className="relative space-y-3 border-l border-slate-200 pl-4">{detail.validasi_teknis.map((entry: Row) => <li key={entry.id} className="relative rounded-lg border bg-background p-3 before:absolute before:-left-[1.36rem] before:top-4 before:size-2 before:rounded-full before:bg-slate-400"><div className="flex flex-wrap items-start justify-between gap-3"><div><StatusBadge status={decisionTone(entry.keputusan)}>{decisionLabel(entry.keputusan)}</StatusBadge>{entry.catatan ? <p className="mt-2 text-sm leading-relaxed">{entry.catatan}</p> : null}{entry.nama_pekerjaan ? <p className="mt-1 text-xs text-muted-foreground">Nama pekerjaan: {entry.nama_pekerjaan}</p> : null}</div><p className="text-right text-xs text-muted-foreground">{entry.reviewer?.nama ?? "Pemeriksa"}<br />{displayDate(entry.created_at)}</p></div></li>)}</ol>
          </ModalSection> : null}
        </> : null}
      </Modal>

      <Modal open={Boolean(validationTarget)} onClose={() => { if (!saving) setValidationTarget(null); }} title={`Validasi KJL · ${validationTarget?.nomor_order_pilt ?? validationTarget?.nomor_job ?? ""}`} description="Catat keputusan atas penawaran Pemtek. Persetujuan menetapkan nama pekerjaan dan diskon final." size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" disabled={saving} onClick={() => void decide("PERLU_PERBAIKAN")}><RotateCcw /> Minta perbaikan</Button><Button variant="outline" disabled={saving} onClick={() => void decide("DITOLAK")}><X /> Tolak</Button><Button variant="outline" disabled={saving} onClick={() => void decide("SUBKONTRAK")}>Tandai subkontrak</Button><Button disabled={saving || !approvalReady} onClick={() => void decide("DISETUJUI")}>{saving ? <LoaderCircle className="animate-spin" /> : <Check />} Setujui KJL</Button></>}>
        {validationTarget ? <div className="space-y-4">
          <Alert className="border-sky-200 bg-sky-50 text-sky-950"><ClipboardCheck /><AlertDescription>Jika disetujui, nilai setelah diskon menjadi dasar kontrak Retail. PILT Customer Service mencatat kontrak pada tahap berikutnya.</AlertDescription></Alert>
          <ModalSection title="Ringkasan penawaran">
            <ModalDetailGrid>
              <ModalDetailItem label="Klien" value={validationTarget.nama_pelanggan ?? validationTarget.client?.nama} />
              <ModalDetailItem label="Unit pelaksana" value={validationTarget.unit_pelaksana?.nama_unit} />
              <ModalDetailItem label="Nilai sebelum diskon" value={formatRupiah(beforeDiscount)} />
              <ModalDetailItem label="Tanggal permohonan" value={displayDate(validationTarget.tanggal_permohonan)} />
            </ModalDetailGrid>
            {validationTarget.rincian_layanan?.length ? <div className="divide-y rounded-lg border">{validationTarget.rincian_layanan.map((line: Row, index: number) => {
              const calibration = validationTarget.kategori_job === "KALIBRASI";
              const mappings = kjlLineMappings(line);
              return <div key={line.id ?? index} className="space-y-1.5 p-3 text-sm">
                <div className="flex flex-wrap justify-between gap-3"><span className="min-w-0"><strong>{line.nama_layanan}</strong><span className="block text-xs text-muted-foreground">{line.jumlah} {line.satuan}{kjlLineGroup(line) ? ` · ${kjlLineGroup(line)}` : ""}{calibration ? "" : ` · Metode: ${kjlLineMethod(line) || "Belum dicatat"}`}</span></span><span className="shrink-0 font-medium tabular-nums">{formatRupiah(line.subtotal)}</span></div>
                {calibration ? <div className="grid gap-2 rounded-lg bg-muted/30 px-3 py-2.5 text-xs sm:grid-cols-3"><p><span className="block font-medium text-muted-foreground">Rentang ukur</span><span className="mt-1 block">{calibrationValues(line.kalibrasi_rentang_ukur)}</span></p><p><span className="block font-medium text-muted-foreground">Peralatan standar</span><span className="mt-1 block">{calibrationValues(line.kalibrasi_peralatan_standar)}</span></p><p><span className="block font-medium text-muted-foreground">Acuan metode kalibrasi</span><span className="mt-1 block">{calibrationValues(line.kalibrasi_acuan_metode)}</span></p></div> : <p><span className="text-xs text-muted-foreground">Produk / sifat uji dari Mapping Pengujian: </span>{mappings.length ? mappings.map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ") : "Belum tersedia"}</p>}
                <p><span className="text-xs text-muted-foreground">Pelaksana rencana: </span>{line.analis_list?.length ? line.analis_list.map((entry: Row) => entry.analis?.nama).filter(Boolean).join(", ") : "Belum ditetapkan"}</p>
              </div>;
            })}</div> : null}
          </ModalSection>
          {(() => { const readiness = kjlReadiness(validationTarget); return <Alert className={readiness.ready ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-amber-200 bg-amber-50 text-amber-950"}><CircleAlert /><AlertDescription><strong>{readiness.ready ? "Spesifikasi siap ditinjau." : "Kelengkapan KJL perlu diperiksa."}</strong>{readiness.missing.length ? <ul className="mt-1 list-inside list-disc">{readiness.missing.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-1">{readiness.isCalibration ? "Kebutuhan kalibrasi dan pelaksana sudah lengkap." : "Rencana metode, produk/sifat uji, dan analis sudah lengkap."}</p>}</AlertDescription></Alert>; })()}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">Nama pekerjaan yang disepakati *<Input value={workName} onChange={(event) => setWorkName(event.target.value)} maxLength={200} placeholder="Nama pada kontrak / KJL" /></label>
            <label className="grid gap-1.5 text-sm font-medium">Diskon nominal<MoneyInput value={discount} onValueChange={setDiscount} placeholder="Rp0" /><span className="text-xs font-normal text-muted-foreground">Masukkan 0 jika tidak ada diskon.</span></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-4 py-3 text-sm"><span>Nilai setelah diskon</span><strong className="text-base tabular-nums">{formatRupiah(afterDiscount)}</strong></div>
          {afterDiscount >= 50_000_000 ? <p className="text-xs text-amber-700">Nilai Retail setelah diskon harus di bawah Rp50 juta sebelum pajak.</p> : null}
          <label className="grid gap-1.5 text-sm font-medium">Catatan keputusan{<span className="font-normal text-muted-foreground"> · wajib untuk perbaikan, penolakan, atau subkontrak</span>}<textarea className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} placeholder="Jelaskan bagian yang perlu diperbaiki atau alasan keputusan" /></label>
          {validationError ? <Alert variant="destructive"><CircleAlert /><AlertDescription>{validationError}</AlertDescription></Alert> : null}
          <p className="text-xs text-muted-foreground">Keputusan akan tersimpan pada riwayat Job. Anda dapat membuka detail Job untuk melihat konteks lengkap kapan saja.</p>
        </div> : null}
      </Modal>
    </main>
  );
}
