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
import { kjlAnalystTasks, kjlLineGroup, kjlLineMappings, kjlLineMethod, kjlReadiness } from "@/components/retail/kjl-readiness";

type Row = Record<string, any>;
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
      setSuccessMessage(`${decisionLabel(decision)} · ${validationTarget.nomor_job} berhasil dicatat.`);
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
      header: "Job / Tanggal",
      className: "min-w-[10rem]",
      render: (row: Row) => <div><p className="font-semibold">{row.nomor_job}</p><p className="mt-1 text-xs text-muted-foreground">Permohonan {displayDate(row.tanggal_permohonan)}</p></div>,
    },
    {
      key: "pelanggan",
      header: "Klien / Unit",
      className: "min-w-[12rem]",
      render: (row: Row) => <div><p className="font-medium">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.kode_unit ? `${row.unit_pelaksana.kode_unit} — ` : ""}{row.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p></div>,
    },
    {
      key: "rincian",
      header: "Rincian penawaran",
      className: "min-w-[14rem] max-w-[22rem]",
      render: (row: Row) => { const readiness = kjlReadiness(row); return <div><p className="line-clamp-2 font-medium">{row.rincian_layanan?.[0]?.nama_layanan ?? row.detail_perconto ?? "Belum ada rincian layanan"}</p><p className="mt-1 text-xs text-muted-foreground">{readiness.itemCount ? `${readiness.itemCount} item · metode ${readiness.methodCount}/${readiness.itemCount}` : "Menunggu rincian Pemtek"}{row.kategori_job ? ` · ${String(row.kategori_job).replaceAll("_", " ")}` : ""}</p></div>; },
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
      render: (row: Row) => { const readiness = kjlReadiness(row); const plannedAnalysts = [...new Set((row.rincian_layanan ?? []).flatMap((line: Row) => (line.analis_list ?? []).map((entry: Row) => entry.analis?.nama).filter(Boolean)))]; return <div><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge>{readiness.missing.length ? <p className="mt-1.5 text-xs leading-relaxed text-amber-800">{readiness.missing[0]}</p> : <p className="mt-1.5 text-xs text-muted-foreground">Metode, mapping, dan pelaksana rencana lengkap.</p>}<p className="mt-1 text-xs text-muted-foreground">Pelaksana rencana: {plannedAnalysts.length ? plannedAnalysts.join(", ") : "belum ditetapkan"}</p></div>; },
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

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Detail KJL · ${detail?.nomor_job ?? ""}`} description="Periksa klien, unit pelaksana, rincian tarif, dan riwayat sebelum menentukan keputusan." size="lg" bodyClassName="space-y-4">
        {detail ? <>
          <ModalSection title="Identitas Job" description="Informasi permohonan dan unit yang mengajukan layanan.">
            <ModalDetailGrid>
              <ModalDetailItem label="Nomor Job" value={detail.nomor_job} />
              <ModalDetailItem label="Tanggal permohonan" value={displayDate(detail.tanggal_permohonan)} />
              <ModalDetailItem label="Klien" value={detail.nama_pelanggan ?? detail.client?.nama} />
              <ModalDetailItem label="Unit pelaksana" value={`${detail.unit_pelaksana?.kode_unit ?? ""} ${detail.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}`} />
              <ModalDetailItem label="Jenis pekerjaan" value={String(detail.kategori_job ?? "Belum ditentukan").replaceAll("_", " ")} />
              <ModalDetailItem label="Kebutuhan sampel" value={detail.ada_sampel === true ? "Dengan sampel" : detail.ada_sampel === false ? "Tanpa sampel" : "Belum ditentukan"} />
            </ModalDetailGrid>
            {detail.detail_perconto ? <p className="rounded-lg bg-muted/30 p-3 text-sm leading-relaxed">{detail.detail_perconto}</p> : null}
          </ModalSection>
          <ModalSection title="Rincian penawaran Pemtek" description="Nilai ini ditinjau sebelum kontrak dicatat. Diskon hanya disimpan saat KJL disetujui.">
            {Array.isArray(detail.rincian_layanan) && detail.rincian_layanan.length ? <div className="divide-y rounded-lg border">
              {detail.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="flex flex-wrap items-start justify-between gap-3 p-3">
                <div className="min-w-0"><p className="font-medium">{line.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan}{line.parameter_uji || line.tarif_master?.parameter_uji ? ` · Analisis: ${line.parameter_uji || line.tarif_master.parameter_uji}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">Kelompok/unit: {kjlLineGroup(line) || "Belum dipetakan"} · Metode: {kjlLineMethod(line) || "Belum dicatat"}</p>{kjlLineMappings(line).some((mapping) => mapping.bahan_produk) ? <p className="mt-1 text-xs text-muted-foreground">Bahan: {kjlLineMappings(line).filter((mapping) => mapping.bahan_produk).map((mapping) => mapping.bahan_produk).join("; ")}</p> : null}</div>
                <div className="text-right text-sm"><p>{formatRupiah(line.tarif)} / unit</p><p className="mt-1 font-semibold tabular-nums">Subtotal {formatRupiah(line.subtotal)}</p></div>
              </div>)}
              <div className="flex justify-between gap-3 bg-muted/30 p-3 text-sm"><span>Total sebelum diskon</span><strong className="tabular-nums">{formatRupiah(detail.nilai_sebelum_diskon || detail.nilai_layanan)}</strong></div>
            </div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Belum ada rincian tarif yang dikirim Pemtek.</p>}
          </ModalSection>
          <ModalSection title="Kesiapan spesifikasi dan rencana analis" description="Pemtek memilih metode dan satu atau beberapa analis di KJL. Produk/sifat uji yang tersedia mengikuti Mapping Pengujian; tugas aktual tetap dicatat saat pembagian kerja teknis.">
            {(() => { const readiness = kjlReadiness(detail); const tasks = kjlAnalystTasks(detail); return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3"><span className="font-medium">Kesiapan KJL</span><StatusBadge status={readiness.ready ? "ok" : "warn"}>{readiness.ready ? "Siap ditinjau" : "Perlu data"}</StatusBadge></div>{readiness.missing.length ? <ul className="list-inside list-disc space-y-1 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm text-amber-900">{readiness.missing.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-sm text-emerald-900">Metode, mapping produk/sifat uji, dan pelaksana rencana lengkap pada rincian yang memerlukan sampel.</p>}<div className="divide-y rounded-lg border">{(detail.rincian_layanan ?? []).map((line: Row) => <div key={line.id} className="space-y-1.5 p-3 text-sm"><p className="font-medium">{line.nama_layanan}</p><p className="text-xs text-muted-foreground">Metode: {kjlLineMethod(line) || "Belum dicatat"}</p><p><span className="text-xs text-muted-foreground">Produk / sifat uji dari Mapping Pengujian: </span>{kjlLineMappings(line).length ? kjlLineMappings(line).map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ") : "Belum tersedia"}</p><p><span className="text-xs text-muted-foreground">Pelaksana rencana: </span>{line.analis_list?.length ? line.analis_list.map((entry: Row) => entry.analis?.nama).filter(Boolean).join(", ") : "Belum ditetapkan"}</p></div>)}</div>{tasks.length ? <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tugas teknis aktual</p><div className="divide-y rounded-lg border">{tasks.map((task: Row) => <div key={task.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span><strong>{task.nama_tugas}</strong><span className="block text-xs text-muted-foreground">Metode: {task.metode_uji_master?.nama || task.metode_uji || "Belum dicatat"} · Status: {String(task.status ?? "-").replaceAll("_", " ")}</span></span><span className="text-right">{task.analis?.nama ?? "Analis belum ditugaskan"}</span></div>)}</div></div> : <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Tugas aktual analis akan terlihat setelah pembagian pekerjaan teknis.</p>}</div>; })()}
          </ModalSection>
          {Array.isArray(detail.validasi_teknis) && detail.validasi_teknis.length ? <ModalSection title="Riwayat keputusan" description="Keputusan sebelumnya tetap tersimpan bersama Job.">
            <ol className="space-y-2">{detail.validasi_teknis.map((entry: Row) => <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-muted/30 p-3"><div><StatusBadge status={decisionTone(entry.keputusan)}>{decisionLabel(entry.keputusan)}</StatusBadge>{entry.catatan ? <p className="mt-2 text-sm">{entry.catatan}</p> : null}{entry.nama_pekerjaan ? <p className="mt-1 text-xs text-muted-foreground">Nama pekerjaan: {entry.nama_pekerjaan}</p> : null}</div><p className="text-right text-xs text-muted-foreground">{entry.reviewer?.nama ?? "Pemeriksa"}<br />{displayDate(entry.created_at)}</p></li>)}</ol>
          </ModalSection> : null}
          <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/dashboard/retail/${detail.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Buka halaman Job <ArrowUpRight size={14} /></Link>{detail.status_validasi_teknis === "MENUNGGU_KETUA_KELOMPOK" ? <Button onClick={() => { openValidation(detail); setDetail(null); }}><ClipboardCheck /> Validasi KJL</Button> : null}</div>
        </> : null}
      </Modal>

      <Modal open={Boolean(validationTarget)} onClose={() => { if (!saving) setValidationTarget(null); }} title={`Validasi KJL · ${validationTarget?.nomor_job ?? ""}`} description="Catat keputusan atas penawaran Pemtek. Persetujuan menetapkan nama pekerjaan dan diskon final." size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" disabled={saving} onClick={() => void decide("PERLU_PERBAIKAN")}><RotateCcw /> Minta perbaikan</Button><Button variant="outline" disabled={saving} onClick={() => void decide("DITOLAK")}><X /> Tolak</Button><Button variant="outline" disabled={saving} onClick={() => void decide("SUBKONTRAK")}>Tandai subkontrak</Button><Button disabled={saving || !approvalReady} onClick={() => void decide("DISETUJUI")}>{saving ? <LoaderCircle className="animate-spin" /> : <Check />} Setujui KJL</Button></>}>
        {validationTarget ? <div className="space-y-4">
          <Alert className="border-sky-200 bg-sky-50 text-sky-950"><ClipboardCheck /><AlertDescription>Jika disetujui, nilai setelah diskon menjadi dasar kontrak Retail. PILT Customer Service mencatat kontrak pada tahap berikutnya.</AlertDescription></Alert>
          <ModalSection title="Ringkasan penawaran">
            <ModalDetailGrid>
              <ModalDetailItem label="Klien" value={validationTarget.nama_pelanggan ?? validationTarget.client?.nama} />
              <ModalDetailItem label="Unit pelaksana" value={validationTarget.unit_pelaksana?.nama_unit} />
              <ModalDetailItem label="Nilai sebelum diskon" value={formatRupiah(beforeDiscount)} />
              <ModalDetailItem label="Tanggal permohonan" value={displayDate(validationTarget.tanggal_permohonan)} />
            </ModalDetailGrid>
            {validationTarget.rincian_layanan?.length ? <div className="divide-y rounded-lg border">{validationTarget.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="space-y-1.5 p-3 text-sm"><div className="flex flex-wrap justify-between gap-3"><span className="min-w-0"><strong>{line.nama_layanan}</strong><span className="block text-xs text-muted-foreground">{line.jumlah} {line.satuan} · {kjlLineGroup(line) || "Kelompok belum dipetakan"} · Metode: {kjlLineMethod(line) || "Belum dicatat"}</span></span><span className="shrink-0 font-medium tabular-nums">{formatRupiah(line.subtotal)}</span></div><p><span className="text-xs text-muted-foreground">Produk / sifat uji dari Mapping Pengujian: </span>{kjlLineMappings(line).length ? kjlLineMappings(line).map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ") : "Belum tersedia"}</p><p><span className="text-xs text-muted-foreground">Pelaksana rencana: </span>{line.analis_list?.length ? line.analis_list.map((entry: Row) => entry.analis?.nama).filter(Boolean).join(", ") : "Belum ditetapkan"}</p></div>)}</div> : null}
          </ModalSection>
          {(() => { const readiness = kjlReadiness(validationTarget); return <Alert className={readiness.ready ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-amber-200 bg-amber-50 text-amber-950"}><CircleAlert /><AlertDescription><strong>{readiness.ready ? "Spesifikasi siap ditinjau." : "Kelengkapan KJL perlu diperiksa."}</strong>{readiness.missing.length ? <ul className="mt-1 list-inside list-disc">{readiness.missing.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-1">Rencana metode, produk/sifat uji, dan analis sudah lengkap.</p>}</AlertDescription></Alert>; })()}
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
