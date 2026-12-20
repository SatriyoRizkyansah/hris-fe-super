"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, CircleDollarSign, FlaskConical, FolderTree, LoaderCircle, Plus, RotateCcw, Search, Send, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { use_query } from "@/lib/api/use_query";
import { requestHrisApi, apiErrorMessage } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type QuoteLine = { tarif_retail_id: string; metode_uji_id: string; analis_ids: string[]; tarif_disepakati: string; jumlah: string; catatan: string };
type TariffNode = { label: string; path: string[]; children: Map<string, TariffNode>; tariffs: Row[] };
const blankLine = (): QuoteLine => ({ tarif_retail_id: "", metode_uji_id: "", analis_ids: [], tarif_disepakati: "", jumlah: "1", catatan: "" });
function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function totalPagesOf(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (current.pagination) return Number(current.pagination.total_pages ?? 1);
    current = current.data;
  }
  return 1;
}

function money(value: unknown) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount : 0;
}

function normalizeLookup(value: unknown) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

function mappingsForQuoteLine(mappings: Row[], tariff: Row | undefined, method: Row | undefined) {
  if (!tariff || !method) return [];
  return mappings.filter((mapping) => {
    const exactTariff = String(mapping.tarif_retail_id ?? "") === String(tariff.id);
    if (mapping.tarif_retail_id && !exactTariff) return false;
    if (mapping.unit_kerja_id && tariff.unit_kerja_id && String(mapping.unit_kerja_id) !== String(tariff.unit_kerja_id)) return false;

    const mappingMethodId = String(mapping.metode_uji_id ?? "");
    if (mappingMethodId) return mappingMethodId === String(method.id);
    const mappingMethod = normalizeLookup(mapping.metode);
    if (mappingMethod) return [method.nama, method.deskripsi].some((value) => normalizeLookup(value) === mappingMethod);

    // A mapping attached directly to this tariff is valid even if its legacy row has no method field.
    return exactTariff;
  });
}

function roleStatus(value: unknown) {
  return String(value ?? "—").replaceAll("_", " ");
}

function makeTariffTree(rows: Row[]): TariffNode[] {
  const roots = new Map<string, TariffNode>();
  for (const row of rows) {
    const parts = String(row.path_layanan || row.nama_layanan || "Layanan lainnya")
      .split(/\s*>\s*/).map((part) => part.trim()).filter(Boolean);
    const serviceName = String(row.nama_layanan || "Layanan tanpa nama").trim();
    if (parts[parts.length - 1] !== serviceName) parts.push(serviceName);
    let level = roots;
    const path: string[] = [];
    let current: TariffNode | undefined;
    for (const part of parts) {
      path.push(part);
      current = level.get(part);
      if (!current) {
        current = { label: part, path: [...path], children: new Map(), tariffs: [] };
        level.set(part, current);
      }
      level = current.children;
    }
    current?.tariffs.push(row);
  }
  return [...roots.values()].sort((a, b) => a.label.localeCompare(b.label, "id"));
}

function findTariffNode(roots: TariffNode[], path: string[]): TariffNode | null {
  let level = roots;
  let current: TariffNode | undefined;
  for (const part of path) {
    current = level.find((node) => node.label === part);
    if (!current) return null;
    level = [...current.children.values()];
  }
  return current ?? null;
}

function countTariffs(node: TariffNode): number {
  return node.tariffs.length + [...node.children.values()].reduce((sum, child) => sum + countTariffs(child), 0);
}

function tariffPriceLabel(tariff: Row) {
  const minimum = Number(tariff.harga_min ?? tariff.tarif ?? 0);
  const maximum = Number(tariff.harga_max ?? tariff.tarif ?? 0);
  const price = minimum !== maximum ? `${formatRupiah(minimum)}–${formatRupiah(maximum)}` : formatRupiah(tariff.tarif);
  return `${price}${tariff.satuan ? ` / ${tariff.satuan}` : ""}`;
}

async function loadActiveMethods() {
  const first = await requestHrisApi("/api/master-pengujian/referensi?jenis=METODE_UJI&status=AKTIF&page=1&limit=100");
  const totalPages = totalPagesOf(first);
  const remaining = await Promise.all(Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
    requestHrisApi(`/api/master-pengujian/referensi?jenis=METODE_UJI&status=AKTIF&page=${index + 2}&limit=100`),
  ));
  return [...rowsOf(first), ...remaining.flatMap(rowsOf)];
}

export function RetailCommercialWorkflow({ job, role, onChanged, mode = "detail" }: { job: Row; role: string; onChanged: () => Promise<unknown>; mode?: "detail" | "pemtek" }) {
  const [lines, setLines] = useState<QuoteLine[]>(() => {
    const existing = Array.isArray(job.rincian_layanan) ? job.rincian_layanan : [];
    return existing.length ? existing.map((line: Row) => ({ tarif_retail_id: String(line.tarif_retail_id ?? ""), metode_uji_id: String(line.metode_uji_id ?? ""), analis_ids: Array.isArray(line.analis_list) ? line.analis_list.map((entry: Row) => String(entry.analis_id ?? entry.analis?.id ?? "")).filter(Boolean) : [], tarif_disepakati: String(line.tarif ?? ""), jumlah: String(line.jumlah ?? 1), catatan: String(line.catatan ?? "") })) : [blankLine()];
  });
  const [reviewNote, setReviewNote] = useState("");
  const [workName, setWorkName] = useState(String(job.nama_pekerjaan ?? ""));
  const [discountAmount, setDiscountAmount] = useState(String(job.diskon_nominal ?? "0"));
  const [tariffPickerIndex, setTariffPickerIndex] = useState<number | null>(null);
  const [tariffSearch, setTariffSearch] = useState("");
  const [tariffPath, setTariffPath] = useState<string[]>([]);
  const [refundTarget, setRefundTarget] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const flow = job.mengikuti_flow_jlt === true;
  const isSuperadmin = role === "superadmin";
  const canPemtek = isSuperadmin || role === "pilt_pemtek";
  const canKetua = isSuperadmin || role === "ketua_kelompok";
  const canKasir = isSuperadmin || role === "pilt_kasir";
  const canPilt = isSuperadmin || role === "pilt_cs" || role === "pilt";
  const canRefundVerify = isSuperadmin || role === "keu_bendahara_pendapatan";
  const techStatus = String(job.status_validasi_teknis ?? "LEGACY");
  const paymentStatus = String(job.status_pembayaran_dimuka ?? "TIDAK_BERLAKU");
  const payments: Row[] = Array.isArray(job.pembayaran_dimuka) ? job.pembayaran_dimuka : [];
  const activePayments = payments.filter((payment) => payment.status === "TERCATAT");
  const receivedGross = activePayments.reduce((sum, payment) => sum + money(payment.nominal_bruto), 0);
  const quoteNet = money(job.nilai_layanan);
  const quoteBeforeDiscount = money(job.nilai_sebelum_diskon || job.nilai_layanan);
  const discountValue = Math.max(0, Number(discountAmount) || 0);
  const agreedValue = Math.max(0, quoteBeforeDiscount - discountValue);
  const contractSaved = Boolean(job.kontrak?.id);
  const taxDpp = quoteNet > 0 ? Math.round((quoteNet * 11) / 12) : 0;
  const taxPpn = quoteNet > 0 ? Math.round((taxDpp * 12) / 100) : 0;
  const requiredGross = quoteNet + taxPpn;
  const outstandingGross = Math.max(0, requiredGross - receivedGross);
  const tariffsQuery = use_query({
    tag: "retail",
    method: "retailTariffsForQuote",
    params: { id: job.id },
    enabled: mode === "pemtek" && flow && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: async () => requestHrisApi("/api/retail/tarif"),
  });
  const tariffs = useMemo(() => rowsOf(tariffsQuery.data), [tariffsQuery.data]);
  const methodsQuery = use_query({
    tag: "master-pengujian",
    method: "activeMethodsForRetailQuote",
    params: {},
    enabled: mode === "pemtek" && flow && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: loadActiveMethods,
  });
  const methods = useMemo(() => rowsOf(methodsQuery.data), [methodsQuery.data]);
  const sampleBasedJob = job.ada_sampel === true && job.kategori_job !== "KALIBRASI";
  const mappingsQuery = use_query({
    tag: "master-pengujian",
    method: "activeMappingsForRetailKjl",
    params: { id: job.id },
    enabled: mode === "pemtek" && flow && canPemtek && sampleBasedJob && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: async () => requestHrisApi("/api/master-pengujian/pilihan-perconto"),
  });
  const mappings = useMemo(() => rowsOf(mappingsQuery.data).filter((mapping) => mapping.status === "AKTIF"), [mappingsQuery.data]);
  const analystsQuery = use_query({
    tag: "pengujian",
    method: "activeAnalystsForRetailKjl",
    params: { id: job.id },
    enabled: mode === "pemtek" && flow && canPemtek && sampleBasedJob && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: async () => requestHrisApi("/api/pengujian/analis"),
  });
  const analysts = useMemo(() => rowsOf(analystsQuery.data), [analystsQuery.data]);
  const methodOptions = useMemo(() => [
    { value: "", label: "Ikuti metode pada tarif / belum ditentukan" },
    ...methods.map((method) => ({
      value: String(method.id),
      label: String(method.nama),
      badges: [method.deskripsi, method.satuan, method.tahun_periode].filter(Boolean).map(String),
    })),
  ], [methods]);
  const hasDummyTariffs = tariffs.some((tariff) => String(tariff.kode ?? "").startsWith("DUMMY-DEV-"));
  const tariffTree = useMemo(() => makeTariffTree(tariffs), [tariffs]);
  const selectedTariffNode = useMemo(() => findTariffNode(tariffTree, tariffPath), [tariffTree, tariffPath]);
  const matchingTariffs = useMemo(() => {
    const query = tariffSearch.trim().toLocaleLowerCase("id-ID");
    if (!query) return [];
    return tariffs.filter((tariff) => `${tariff.kode ?? ""} ${tariff.nama_layanan ?? ""} ${tariff.kategori ?? ""} ${tariff.path_layanan ?? ""}`.toLocaleLowerCase("id-ID").includes(query)).slice(0, 80);
  }, [tariffs, tariffSearch]);
  const tariffBrowseNodes = tariffSearch.trim() ? [] : selectedTariffNode ? [...selectedTariffNode.children.values()].sort((a, b) => a.label.localeCompare(b.label, "id")) : tariffTree;
  const tariffBrowseServices = tariffSearch.trim() ? [] : selectedTariffNode?.tariffs ?? [];
  const quoteTotal = lines.reduce((sum, line) => {
    const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
    const quantity = Number(line.jumlah);
    const unitPrice = Number(line.tarif_disepakati || tariff?.tarif || 0);
    return sum + (tariff && Number.isSafeInteger(quantity) && quantity > 0 && Number.isSafeInteger(unitPrice) ? unitPrice * quantity : 0);
  }, 0);
  const samplePlanReady = !sampleBasedJob || (!mappingsQuery.isLoading && !analystsQuery.isLoading && lines.every((line) => {
    const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
    const method = methods.find((item) => String(item.id) === line.metode_uji_id);
    return Boolean(tariff && method && line.analis_ids.length && mappingsForQuoteLine(mappings, tariff, method).length);
  }));

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setError("");
    try { await action(); await onChanged(); return true; }
    catch (cause) { setError(apiErrorMessage(cause)); return false; }
    finally { setBusy(false); }
  }

  async function submitQuote() {
    if (!lines.length || lines.some((line) => {
      const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
      const ranged = tariff && Number(tariff.harga_min ?? tariff.tarif) !== Number(tariff.harga_max ?? tariff.tarif);
      return !line.tarif_retail_id || !Number.isSafeInteger(Number(line.jumlah)) || Number(line.jumlah) < 1 || (ranged && !Number.isSafeInteger(Number(line.tarif_disepakati)));
    })) {
      setError("Pilih tarif dan jumlah untuk setiap rincian.");
      return;
    }
    if (sampleBasedJob && lines.some((line) => !line.metode_uji_id || !line.analis_ids.length)) {
      setError("Untuk setiap layanan yang memakai sampel, pilih metode uji dan minimal satu pelaksana.");
      return;
    }
    if (sampleBasedJob && lines.some((line) => {
      const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
      const method = methods.find((item) => String(item.id) === line.metode_uji_id);
      return !tariff || !method || mappingsForQuoteLine(mappings, tariff, method).length === 0;
    })) {
      setError("Mapping Pengujian belum memiliki produk/sifat uji yang cocok untuk setiap metode dan tarif yang dipilih.");
      return;
    }
    await run(() => requestHrisApi(`/api/retail/jobs/${job.id}/penawaran-teknis`, {
      method: "POST",
      body: JSON.stringify({ rincian: lines.map((line) => ({ tarif_retail_id: line.tarif_retail_id, ...(line.metode_uji_id ? { metode_uji_id: line.metode_uji_id } : {}), ...(line.analis_ids.length ? { analis_ids: line.analis_ids } : {}), jumlah: Number(line.jumlah), ...(line.tarif_disepakati ? { tarif_disepakati: Number(line.tarif_disepakati) } : {}), catatan: line.catatan.trim() || undefined })) }),
    }));
  }

  async function decide(decision: "DISETUJUI" | "PERLU_PERBAIKAN" | "DITOLAK" | "SUBKONTRAK") {
    if (decision !== "DISETUJUI" && !reviewNote.trim()) {
      setError("Isi catatan untuk meminta revisi, menolak, atau menetapkan subkontrak.");
      return;
    }
    const saved = await run(() => requestHrisApi(`/api/retail/jobs/${job.id}/validasi-teknis`, {
      method: "POST", body: JSON.stringify({ keputusan: decision, catatan: reviewNote.trim() || undefined, ...(decision === "DISETUJUI" ? { nama_pekerjaan: workName.trim(), diskon_nominal: Number(discountAmount || 0) } : {}) }),
    }));
    if (saved) setReviewNote("");
  }

  async function requestRefund(paymentId: string) {
    if (!refundReason.trim()) { setError("Alasan refund wajib diisi."); return; }
    const saved = await run(() => requestHrisApi(`/api/retail/pembayaran-dimuka/${paymentId}/refund`, { method: "POST", body: JSON.stringify({ alasan: refundReason.trim() }) }));
    if (saved) { setRefundTarget(null); setRefundReason(""); }
  }

  async function verifyRefund(paymentId: string) {
    await run(() => requestHrisApi(`/api/retail/pembayaran-dimuka/${paymentId}/refund/verifikasi`, { method: "POST", body: JSON.stringify({}) }));
  }

  function chooseTariff(tariff: Row) {
    if (tariffPickerIndex === null) return;
    setLines((current) => current.map((item, row) => row === tariffPickerIndex
      ? { ...item, tarif_retail_id: String(tariff.id), metode_uji_id: String(tariff.metode_uji_id ?? ""), analis_ids: [], tarif_disepakati: String(tariff.tarif ?? "") }
      : item));
    setTariffPickerIndex(null);
    setTariffSearch("");
    setTariffPath([]);
  }

  if (!flow) return null;

  return <>
  <section className={`overflow-hidden rounded-2xl border bg-background shadow-sm ${mode === "pemtek" ? "border-violet-200" : ""}`}>
    {mode === "detail" && <>
    <div className="border-b bg-sky-50/60 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Alur Retail baru · nilai jasa &lt; Rp50 juta</p><h2 className="mt-1 text-lg font-semibold">Validasi teknis dan pembayaran dimuka</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Invoice akhir menautkan penerimaan uang muka yang sudah masuk kas, tanpa mencatat penerimaan kas kedua.</p></div>
        <div className="flex flex-wrap gap-2"><StatusBadge status={techStatus === "DISETUJUI" || techStatus === "SUBKONTRAK" ? "ok" : techStatus === "DITOLAK" ? "danger" : "warn"}>Teknis: {roleStatus(techStatus)}</StatusBadge><StatusBadge status={paymentStatus === "LUNAS" ? "ok" : paymentStatus.startsWith("REFUND") ? "danger" : "warn"}>Uang muka: {roleStatus(paymentStatus)}</StatusBadge></div>
      </div>
    </div>
    </>}

    <div className="space-y-5 p-5 sm:p-6">
      {mode === "detail" && job.rincian_layanan?.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Rincian layanan yang ditawarkan</h3><p className="mt-1 text-xs text-muted-foreground">Tarif dan subtotal disalin dari master saat Pemtek mengirim penawaran.</p></div>
        <div className="divide-y rounded-lg border">
          {job.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"><div><p className="font-medium">{line.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan} · Tarif {formatRupiah(line.tarif)}{line.parameter_uji ? ` · Analisa ${line.parameter_uji}` : ""}{line.metode_uji ? ` · Metode ${line.metode_uji}` : ""}</p></div><p className="font-semibold tabular-nums">{formatRupiah(line.subtotal)}</p></div>)}
          <div className="flex flex-wrap justify-between gap-2 bg-muted/30 p-3 text-sm"><span>Nilai sebelum diskon</span><strong>{formatRupiah(quoteBeforeDiscount)}</strong></div>
          {money(job.diskon_nominal) > 0 && <div className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>Diskon Ketua Kelompok</span><strong>− {formatRupiah(job.diskon_nominal)}</strong></div>}
          <div className="flex flex-wrap justify-between gap-2 border-t p-3 text-sm"><span>Nilai jasa setelah diskon</span><strong>{formatRupiah(quoteNet)}</strong></div>
          <div className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>Uang muka bruto yang harus lunas (termasuk PPN {12}%)</span><strong>{formatRupiah(requiredGross)}</strong></div>
        </div>
      </section>}

      {mode === "detail" && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus) && <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
        <div><h3 className="font-semibold">Kebutuhan KJL menunggu Pemtek</h3><p className="mt-1 text-sm text-muted-foreground">Pengisian tarif, metode uji, mapping produk/sifat uji, dan rencana analis dipindahkan ke antrean khusus agar terpisah dari detail order.</p></div>
        <Link href="/dashboard/retail/verifikasi-kebutuhan-kjl"><Button><FlaskConical size={15} /> Buka Verifikasi Kebutuhan KJL</Button></Link>
      </section>}

      {mode === "pemtek" && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus) && <section className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
        <div><h3 className="font-semibold">Susun KJL dan rencana pengujian</h3><p className="mt-1 text-sm text-muted-foreground">Pilih tarif, metode uji, dan satu atau beberapa pelaksana. Produk serta sifat uji mengikuti Mapping Pengujian untuk metode tersebut dan akan dipilih saat perconto diterima.</p><p className="mt-1 text-xs text-muted-foreground">Total dihitung dari tarif × jumlah dan harus kurang dari Rp50 juta sebelum pajak. Untuk layanan tanpa sampel, metode dan analis tidak wajib diisi.</p></div>
        {hasDummyTariffs && <Alert className="border-amber-300 bg-amber-50 text-amber-950"><AlertDescription>Daftar ini berisi tarif DUMMY-DEV untuk uji coba. Jangan kirim penawaran dummy untuk transaksi riil.</AlertDescription></Alert>}
        {tariffsQuery.isError ? <Alert variant="destructive"><AlertDescription>Master tarif belum dapat dimuat. Coba muat ulang atau periksa akses API.</AlertDescription></Alert> : tariffs.length === 0 ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Master tarif belum berisi data. Pemtek belum dapat mengirim penawaran sampai tarif dimuat{isSuperadmin ? <>. <Link className="font-semibold underline" href="/dashboard/katalog-analisis">Buka Katalog Analisis</Link></> : "."}</div> : <>
          <div className="space-y-3">{lines.map((line, index) => {
            const selectedTariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
            const selectedMethod = methods.find((item) => String(item.id) === line.metode_uji_id);
            const scopedMappings = mappingsForQuoteLine(mappings, selectedTariff, selectedMethod);
            const selectedAnalysts = analysts.filter((analyst) => line.analis_ids.includes(String(analyst.id)));
            const priceMin = Number(selectedTariff?.harga_min ?? selectedTariff?.tarif ?? 0);
            const priceMax = Number(selectedTariff?.harga_max ?? selectedTariff?.tarif ?? 0);
            const hasPriceRange = Boolean(selectedTariff && priceMin !== priceMax);
            return <article key={index} className="space-y-3 rounded-xl border bg-background p-3 sm:p-4">
              <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold">Layanan {index + 1}</p><Button type="button" variant="ghost" size="icon" aria-label="Hapus rincian tarif" disabled={lines.length <= 1} onClick={() => setLines((current) => current.filter((_, row) => row !== index))}><Trash2 size={16} /></Button></div>
              <div className="grid gap-1.5 text-xs font-medium">Tarif layanan *
                {selectedTariff ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{selectedTariff.nama_layanan}</p><p className="mt-1 text-xs font-normal text-muted-foreground">{selectedTariff.kode} · {selectedTariff.path_layanan || selectedTariff.kategori || "Layanan"}</p><p className="mt-1 text-xs font-medium text-foreground">{tariffPriceLabel(selectedTariff)}</p></div>
                  <Button type="button" variant="outline" size="sm" onClick={() => { setTariffPickerIndex(index); setTariffSearch(""); setTariffPath([]); }}>Ganti layanan</Button>
                </div> : <Button type="button" variant="outline" className="h-auto min-h-11 justify-between py-2.5 text-left" onClick={() => { setTariffPickerIndex(index); setTariffSearch(""); setTariffPath([]); }}><span className="text-muted-foreground">Pilih dari katalog layanan</span><FolderTree size={16} /></Button>}
              </div>
              <div className={`grid min-w-0 gap-3 ${sampleBasedJob ? "lg:grid-cols-2" : "md:grid-cols-[minmax(0,1fr)_minmax(13rem,1.2fr)]"}`}>
                <label className="grid min-w-0 content-start gap-1 text-xs">Metode uji{sampleBasedJob ? " *" : ""}<FilterCombobox options={methodOptions} value={line.metode_uji_id} onValueChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, metode_uji_id: value, analis_ids: [] } : item))} label="Pilih metode uji" />{methodsQuery.isError && <span className="text-[11px] text-amber-700">Master metode belum dapat dimuat.</span>}</label>
                {sampleBasedJob && <div className="grid min-w-0 content-start gap-1.5 text-xs">
                  <span>Produk / sifat uji dari mapping</span>
                  <div className="rounded-lg border bg-muted/20 p-2.5 text-xs leading-relaxed text-muted-foreground">
                    {mappingsQuery.isLoading ? "Memuat Mapping Pengujian…" : !line.metode_uji_id ? "Pilih metode agar mapping produk dan sifat uji yang sesuai ditampilkan." : mappingsQuery.isError ? "Mapping Pengujian belum dapat dimuat." : scopedMappings.length ? <><span className="font-medium text-foreground">{scopedMappings.length} mapping tersedia.</span> Contoh: {scopedMappings.slice(0, 3).map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ")}{scopedMappings.length > 3 ? "; dan lainnya" : ""}. PILT memilih perconto yang benar saat penerimaan.</> : "Belum ada mapping produk/sifat uji untuk tarif dan metode ini."}
                  </div>
                </div>}
                {sampleBasedJob && <div className="grid min-w-0 content-start gap-1 text-xs">Pelaksana *
                  <FilterCombobox
                    options={analysts.map((analyst) => ({ value: String(analyst.id), label: String(analyst.nama), badges: [analyst.unit_kerja?.nama_unit].filter(Boolean).map(String) }))}
                    value=""
                    onValueChange={(value) => setLines((current) => current.map((item, row) => row === index && !item.analis_ids.includes(value) ? { ...item, analis_ids: [...item.analis_ids, value] } : item))}
                    label="Pilih analis pelaksana"
                    disabled={analystsQuery.isLoading || analysts.length === 0}
                  />
                  {selectedAnalysts.length ? <div className="flex flex-wrap gap-1.5">{selectedAnalysts.map((analyst) => <span key={analyst.id} className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-1 text-[11px]">{analyst.nama}<button type="button" className="font-semibold text-muted-foreground hover:text-foreground" aria-label={`Hapus ${analyst.nama}`} onClick={() => setLines((current) => current.map((item, row) => row === index ? { ...item, analis_ids: item.analis_ids.filter((id) => id !== String(analyst.id)) } : item))}>×</button></span>)}</div> : <span className="text-[11px] font-normal text-muted-foreground">Pilih satu atau beberapa analis yang direncanakan mengerjakan rincian ini.</span>}
                </div>}
                <div className={`grid gap-3 ${hasPriceRange ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
                  <label className="grid gap-1 text-xs">Jumlah *<Input className="w-full min-w-0" type="number" min="1" step="1" value={line.jumlah} onChange={(event) => setLines((current) => current.map((item, row) => row === index ? { ...item, jumlah: event.target.value } : item))} />{selectedTariff?.satuan && <span className="text-[11px] font-normal text-muted-foreground">Satuan: {selectedTariff.satuan}</span>}</label>
                  {hasPriceRange && <label className="grid gap-1 text-xs">Tarif disepakati *<MoneyInput className="w-full min-w-0" value={line.tarif_disepakati} onValueChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, tarif_disepakati: value } : item))} placeholder={`${priceMin}–${priceMax}`} /><span className="text-[11px] font-normal text-muted-foreground">Rentang master: {formatRupiah(priceMin)}–{formatRupiah(priceMax)}</span></label>}
                </div>
              </div>
              <label className="grid min-w-0 gap-1 text-xs">Catatan layanan<textarea className="min-h-16 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm font-normal" value={line.catatan} onChange={(event) => setLines((current) => current.map((item, row) => row === index ? { ...item, catatan: event.target.value } : item))} placeholder="Catatan khusus untuk rincian layanan (opsional)" /></label>
            </article>})}</div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, blankLine()])}><Plus size={14} /> Tambah rincian</Button><div className="text-right text-sm"><p className="text-muted-foreground">Total sebelum pajak</p><p className="text-lg font-semibold">{formatRupiah(quoteTotal)}</p></div></div>
          <div className="flex justify-end"><Button disabled={busy || tariffsQuery.isLoading || quoteTotal <= 0 || quoteTotal >= 50_000_000 || !samplePlanReady} onClick={submitQuote}>{busy ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={15} />} Kirim ke Ketua Kelompok</Button></div>
        </>}
      </section>}

      {mode === "detail" && canKetua && techStatus === "MENUNGGU_KETUA_KELOMPOK" && <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/30 p-4">
        <div><h3 className="font-semibold">Tinjau KJL dan tetapkan kesepakatan</h3><p className="mt-1 text-sm text-muted-foreground">Ketua Kelompok menetapkan nama pekerjaan dan diskon final. Nilai setelah diskon menjadi dasar kontrak dan uang muka.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm">Nama pekerjaan *<Input value={workName} onChange={(event) => setWorkName(event.target.value)} maxLength={200} placeholder="Nama pekerjaan pada KJL/kontrak" /></label>
          <label className="grid gap-1.5 text-sm">Diskon nominal<MoneyInput value={discountAmount} onValueChange={setDiscountAmount} placeholder="Rp0" /><span className="text-xs text-muted-foreground">Nilai penawaran: {formatRupiah(quoteBeforeDiscount)} · Setelah diskon: {formatRupiah(agreedValue)}</span></label>
        </div>
        <textarea className="min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Catatan untuk revisi, penolakan, atau subkontrak" />
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => void decide("PERLU_PERBAIKAN")}><RotateCcw size={15} /> Minta perbaikan</Button><Button variant="outline" disabled={busy} onClick={() => void decide("DITOLAK")}>Tolak</Button><Button variant="outline" disabled={busy} onClick={() => void decide("SUBKONTRAK")}>Tandai subkontrak</Button><Button disabled={busy || !workName.trim() || discountValue >= quoteBeforeDiscount} onClick={() => void decide("DISETUJUI")}><Check size={15} /> Setujui KJL</Button></div>
      </section>}

      {mode === "detail" && Array.isArray(job.validasi_teknis) && job.validasi_teknis.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Riwayat validasi teknis</h3><p className="mt-1 text-sm text-muted-foreground">Catatan keputusan Ketua Kelompok tersimpan sebagai histori order.</p></div>
        <ol className="space-y-2">
          {job.validasi_teknis.map((review: Row) => <li key={review.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-muted/30 p-3 text-sm">
            <div><p className="font-medium">{roleStatus(review.keputusan)}</p>{review.catatan && <p className="mt-1 text-muted-foreground">{review.catatan}</p>}</div>
            <p className="text-xs text-muted-foreground">{review.reviewer?.nama ?? "Reviewer"} · {new Date(String(review.created_at)).toLocaleString("id-ID")}</p>
          </li>)}
        </ol>
      </section>}

      {mode === "detail" && canPilt && ["DISETUJUI", "SUBKONTRAK"].includes(techStatus) && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
        <div><h3 className="font-semibold">Kontrak Retail · PILT Customer Service</h3><p className="mt-1 text-sm text-muted-foreground">{contractSaved ? "Kontrak sudah tercatat. Kasir PILT dapat melanjutkan pencatatan uang muka." : "Buat kontrak dari KJL yang disetujui. Karena nilainya di bawah Rp50 juta, uang muka wajib lunas sebelum pekerjaan teknis dimulai; tidak ada pilihan termin."}</p></div>
        <Link href={job.kontrak?.id ? `/dashboard/kontrak/${job.kontrak.id}` : "/dashboard/kontrak?sumber=RETAIL"}><Button variant={contractSaved ? "outline" : "default"}>{contractSaved ? "Buka detail kontrak" : "Buat kontrak Retail"}</Button></Link>
      </section>}

      {mode === "detail" && canKasir && ["DISETUJUI", "SUBKONTRAK"].includes(techStatus) && contractSaved && paymentStatus !== "LUNAS" && !["REFUND_DIAJUKAN", "REFUND_SELESAI"].includes(paymentStatus) && <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/30 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl"><h3 className="font-semibold">Pembayaran di muka perlu dicatat</h3><p className="mt-1 text-sm text-muted-foreground">Catat penerimaan, bukti transfer/EDC, dan riwayat kuitansi melalui halaman antrean Kasir PILT. Pembayaran boleh bertahap, tetapi bruto harus lunas sebelum pekerjaan teknis dimulai.</p></div>
          <Link href={`/dashboard/retail/pembayaran?job=${encodeURIComponent(String(job.nomor_job ?? ""))}`}>
            <Button><CircleDollarSign size={15} /> Buka pencatatan pembayaran</Button>
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background px-3 py-2 text-sm"><span>Sudah diterima <strong>{formatRupiah(receivedGross)}</strong> dari <strong>{formatRupiah(requiredGross)}</strong></span><strong>Sisa {formatRupiah(outstandingGross)}</strong></div>
      </section>}
      {mode === "detail" && canKasir && ["DISETUJUI", "SUBKONTRAK"].includes(techStatus) && !contractSaved && paymentStatus !== "LUNAS" && <Alert><AlertDescription>Menunggu PILT Customer Service membuat kontrak di menu Kontrak. Kasir PILT baru dapat mencatat pembayaran dimuka setelah kontrak tercatat.</AlertDescription></Alert>}

      {mode === "detail" && payments.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Riwayat uang muka</h3><p className="mt-1 text-sm text-muted-foreground">Nomor kwitansi dibuat otomatis. Nilai masuk kas dicatat sekali saat diterima.</p></div>
        <div className="divide-y rounded-lg border">{payments.map((payment) => <div key={payment.id} className="space-y-2 p-3">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{payment.nomor_kwitansi} · {payment.metode === "EDC" ? "EDC" : "Transfer bank"}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(String(payment.tanggal)).toLocaleDateString("id-ID")} · dicatat {payment.pencatat?.nama ?? "—"}{payment.referensi ? ` · ${payment.referensi}` : ""}</p></div><div className="text-right"><p className="font-semibold">{formatRupiah(payment.nominal_bruto)}</p><p className="text-xs text-muted-foreground">Jasa {formatRupiah(payment.nominal_netto)} · PPN {formatRupiah(payment.ppn)}</p></div><StatusBadge status={payment.status === "TERCATAT" ? "ok" : payment.status === "REFUND_DIAJUKAN" ? "warn" : "neutral"}>{roleStatus(payment.status)}</StatusBadge></div>
          {payment.path_bukti && <a className="text-xs font-medium text-primary underline" href={`${(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "")}/api/uploaded/${String(payment.path_bukti).replace(/^\/+|^uploads\//g, "")}`} target="_blank" rel="noreferrer">Lihat bukti</a>}
          {payment.status === "TERCATAT" && canKasir && !payment.invoice_id && <div className="flex flex-wrap items-end gap-2"><Button size="sm" variant="outline" onClick={() => { setRefundTarget(refundTarget === payment.id ? null : String(payment.id)); setError(""); }}>Ajukan refund</Button>{refundTarget === payment.id && <><Input className="max-w-md" value={refundReason} onChange={(event) => setRefundReason(event.target.value)} placeholder="Alasan refund" /><Button size="sm" disabled={busy} onClick={() => void requestRefund(String(payment.id))}>Kirim permohonan</Button></>}</div>}
          {payment.status === "REFUND_DIAJUKAN" && canRefundVerify && <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-amber-50 p-2 text-sm"><span>Menunggu validasi Bendahara Penerimaan · {payment.alasan_refund}</span><Button size="sm" disabled={busy} onClick={() => void verifyRefund(String(payment.id))}>Validasi refund</Button></div>}
        </div>)}</div>
      </section>}

      {mode === "detail" && paymentStatus === "LUNAS" && <Alert><AlertDescription>Uang muka telah lunas. PJU dapat memulai pekerjaan teknis. Setelah {jobOutputLabel(inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil)} final, Billing menerbitkan invoice yang direkonsiliasi dengan penerimaan ini.</AlertDescription></Alert>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </div>
  </section>
  <Modal
    open={tariffPickerIndex !== null}
    onClose={() => setTariffPickerIndex(null)}
    title="Pilih layanan dari katalog"
    description="Telusuri kelompok layanan secara bertahap atau cari dengan kode dan nama analisa. Setiap pilihan menampilkan satuan dan tarifnya."
    size="xl"
    bodyClassName="space-y-4"
  >
    <label className="grid gap-1.5 text-sm font-medium">Cari kode atau nama layanan
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={tariffSearch} onChange={(event) => setTariffSearch(event.target.value)} placeholder="Contoh: blending, viskositas, TRF-2026..." autoFocus /></div>
    </label>
    {tariffSearch.trim() ? (
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">{matchingTariffs.length ? `${matchingTariffs.length}${matchingTariffs.length === 80 ? "+" : ""} layanan ditemukan` : "Tidak ada layanan yang cocok."}</p>
        <div className="max-h-[52dvh] space-y-2 overflow-y-auto pr-1">
          {matchingTariffs.map((tariff) => <button key={tariff.id} type="button" onClick={() => chooseTariff(tariff)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border bg-background p-3 text-left transition hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{tariff.nama_layanan}</span><span className="mt-1 block text-xs text-muted-foreground">{tariff.kode} · {tariff.path_layanan || tariff.kategori || "Layanan"}</span></span><span className="shrink-0 text-right"><span className="block text-sm font-semibold tabular-nums">{tariffPriceLabel(tariff)}</span><span className="text-xs text-primary">Pilih layanan</span></span>
          </button>)}
        </div>
      </div>
    ) : (
      <>
        <nav aria-label="Lokasi katalog layanan" className="flex flex-wrap items-center gap-1 text-xs">
          <button type="button" className={`rounded-md px-2 py-1.5 ${tariffPath.length === 0 ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted"}`} onClick={() => setTariffPath([])}>Semua kelompok</button>
          {tariffPath.map((part, index) => <span key={`${part}-${index}`} className="flex items-center gap-1"><ChevronRight className="size-3 text-muted-foreground" /><button type="button" className={`max-w-48 truncate rounded-md px-2 py-1.5 ${index === tariffPath.length - 1 ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted"}`} onClick={() => setTariffPath(tariffPath.slice(0, index + 1))}>{part}</button></span>)}
        </nav>
        <div className="grid gap-4 md:grid-cols-[minmax(14rem,0.85fr)_minmax(0,1.45fr)]">
          <section className="min-w-0 rounded-xl border">
            <div className="border-b bg-muted/30 px-3 py-2.5"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kelompok layanan</h3></div>
            <div className="max-h-[48dvh] space-y-1 overflow-y-auto p-2">
              {tariffBrowseNodes.length ? tariffBrowseNodes.map((node) => <button key={node.path.join("/")} type="button" onClick={() => setTariffPath(node.path)} className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="flex min-w-0 items-center gap-2"><FolderTree className="size-4 shrink-0 text-primary" /><span className="truncate">{node.label}</span></span><span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">{countTariffs(node)}<ChevronRight className="size-3" /></span></button>) : <p className="px-3 py-4 text-sm text-muted-foreground">Tidak ada subkelompok layanan di bagian ini.</p>}
            </div>
          </section>
          <section className="min-w-0 rounded-xl border">
            <div className="border-b bg-muted/30 px-3 py-2.5"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Layanan yang bisa dipilih</h3></div>
            <div className="max-h-[48dvh] space-y-2 overflow-y-auto p-2">
              {tariffBrowseServices.length ? tariffBrowseServices.map((tariff) => <button key={tariff.id} type="button" onClick={() => chooseTariff(tariff)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3 text-left transition hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{tariff.nama_layanan}</span><span className="mt-1 block text-xs text-muted-foreground">{tariff.kode} · {tariff.satuan || "Satuan belum diisi"}</span></span><span className="shrink-0 text-right"><span className="block text-sm font-semibold tabular-nums">{tariffPriceLabel(tariff)}</span><span className="text-xs text-primary">Pilih</span></span></button>) : <div className="flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed p-5 text-center"><FolderTree className="size-5 text-muted-foreground" /><p className="mt-2 text-sm font-medium">Pilih kelompok layanan</p><p className="mt-1 text-xs text-muted-foreground">Daftar tarif akan muncul di sini setelah Anda membuka kelompok pada sisi kiri.</p></div>}
            </div>
          </section>
        </div>
      </>
    )}
  </Modal>
  </>;
}
