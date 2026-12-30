"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, CircleDollarSign, FlaskConical, LoaderCircle, RotateCcw, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { use_query } from "@/lib/api/use_query";
import { requestHrisApi, apiErrorMessage } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";
import { calibrationFieldLabel, calibrationReferencesForTariff, type CalibrationField } from "@/lib/pengujian/calibration-mapping";

type Row = Record<string, any>;
type QuoteLine = { tarif_retail_id: string; metode_uji_id: string; analis_ids: string[]; kalibrasi_rentang_ukur: string[]; kalibrasi_peralatan_standar: string[]; kalibrasi_acuan_metode: string[]; tarif_disepakati: string; jumlah: string; catatan: string };
const blankLine = (): QuoteLine => ({ tarif_retail_id: "", metode_uji_id: "", analis_ids: [], kalibrasi_rentang_ukur: [], kalibrasi_peralatan_standar: [], kalibrasi_acuan_metode: [], tarif_disepakati: "", jumlah: "1", catatan: "" });

function calibrationOptionLabel(value: string) {
  return value.length > 84 ? `${value.slice(0, 81).trimEnd()}…` : value;
}

function CalibrationMultiSelect({ field, values, options, onChange }: { field: CalibrationField; values: string[]; options: string[]; onChange: (values: string[]) => void }) {
  const label = calibrationFieldLabel(field);
  return <div className="grid min-w-0 content-start gap-1.5 text-xs">
    <div className="flex items-center justify-between gap-2"><span className="font-medium">{label} *</span><span className="text-[10px] text-muted-foreground">{values.length} dipilih</span></div>
    <FilterCombobox
      options={options.map((value) => ({ value, label: calibrationOptionLabel(value) }))}
      value=""
      onValueChange={(value) => { if (!values.includes(value)) onChange([...values, value]); }}
      label={`Pilih ${label.toLocaleLowerCase("id-ID")}`}
      disabled={!options.length}
    />
    {values.length ? <div className="flex min-h-9 flex-wrap gap-1.5 rounded-lg border border-dashed bg-muted/20 p-2">{values.map((value) => <span key={value} title={value} className="inline-flex max-w-full items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px]"><span className="max-w-[18rem] truncate">{calibrationOptionLabel(value)}</span><button type="button" className="font-semibold text-muted-foreground hover:text-foreground" aria-label={`Hapus pilihan ${label.toLocaleLowerCase("id-ID")}: ${calibrationOptionLabel(value)}`} onClick={() => onChange(values.filter((current) => current !== value))}>×</button></span>)}</div> : <p className="rounded-lg border border-dashed px-2.5 py-2 text-[11px] text-muted-foreground">Belum dipilih.</p>}
    {!options.length && <p className="text-[11px] text-amber-800">Pemetaan JLTv2 untuk alat pada tarif ini belum tersedia.</p>}
  </div>;
}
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
    const sameUnit = Boolean(mapping.unit_kerja_id && tariff.unit_kerja_id && String(mapping.unit_kerja_id) === String(tariff.unit_kerja_id));
    if (mapping.tarif_retail_id && !exactTariff) return false;
    if (!mapping.tarif_retail_id && mapping.unit_kerja_id && tariff.unit_kerja_id && !sameUnit) return false;

    const mappingMethodId = String(mapping.metode_uji_id ?? "");
    if (mappingMethodId) return mappingMethodId === String(method.id);
    const mappingMethod = normalizeLookup(mapping.metode);
    if (mappingMethod) return [method.nama, method.deskripsi].some((value) => normalizeLookup(value) === mappingMethod);

    // Legacy tariff mappings may omit method detail; then only its default tariff method applies.
    return Boolean(tariff.metode_uji_id && String(tariff.metode_uji_id) === String(method.id));
  });
}

function methodsForTariff(mappings: Row[], tariff: Row | undefined, methods: Row[]) {
  if (!tariff) return [];
  const applicable = mappings.filter((mapping) => {
    if (mapping.tarif_retail_id) return String(mapping.tarif_retail_id) === String(tariff.id);
    return Boolean(mapping.unit_kerja_id && tariff.unit_kerja_id && String(mapping.unit_kerja_id) === String(tariff.unit_kerja_id));
  });
  const methodIds = new Set(applicable.map((mapping) => String(mapping.metode_uji_id ?? mapping.metode_uji?.id ?? "")).filter(Boolean));
  const methodNames = new Set(applicable.map((mapping) => normalizeLookup(mapping.metode ?? mapping.metode_uji?.deskripsi ?? mapping.metode_uji?.nama)).filter(Boolean));
  const mappingHasExplicitMethod = applicable.some((mapping) => mapping.metode_uji_id || mapping.metode_uji?.id || mapping.metode || mapping.metode_uji?.nama || mapping.metode_uji?.deskripsi);
  if (applicable.length > 0 && !mappingHasExplicitMethod && tariff.metode_uji_id) methodIds.add(String(tariff.metode_uji_id));
  // Pemtek chooses from the active method master at KJL time. Mapping is a
  // relevance hint, so mapped methods go first while the full list stays usable.
  return [...methods].sort((left, right) => {
    const isMapped = (method: Row) => methodIds.has(String(method.id)) || methodNames.has(normalizeLookup(method.nama)) || methodNames.has(normalizeLookup(method.deskripsi));
    return Number(isMapped(right)) - Number(isMapped(left)) || String(left.nama ?? "").localeCompare(String(right.nama ?? ""), "id");
  });
}

function mappingGroup(mapping: Row) {
  const label = String(mapping.kelompok?.nama || mapping.kelompok_layanan || mapping.unit_kerja?.nama_unit || "Kelompok belum ditetapkan");
  const key = String(mapping.kelompok?.id || mapping.kelompok_id || mapping.unit_kerja?.id || label);
  return { key, label };
}

function roleStatus(value: unknown) {
  return String(value ?? "—").replaceAll("_", " ");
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
    return existing.length ? existing.map((line: Row) => ({
      tarif_retail_id: String(line.tarif_retail_id ?? ""),
      metode_uji_id: String(line.metode_uji_id ?? ""),
      analis_ids: Array.isArray(line.analis_list) ? line.analis_list.map((entry: Row) => String(entry.analis_id ?? entry.analis?.id ?? "")).filter(Boolean) : [],
      kalibrasi_rentang_ukur: Array.isArray(line.kalibrasi_rentang_ukur) ? line.kalibrasi_rentang_ukur.map(String) : [],
      kalibrasi_peralatan_standar: Array.isArray(line.kalibrasi_peralatan_standar) ? line.kalibrasi_peralatan_standar.map(String) : [],
      kalibrasi_acuan_metode: Array.isArray(line.kalibrasi_acuan_metode) ? line.kalibrasi_acuan_metode.map(String) : [],
      tarif_disepakati: String(line.tarif ?? ""), jumlah: String(line.jumlah ?? 1), catatan: String(line.catatan ?? ""),
    })) : [blankLine()];
  });
  const [reviewNote, setReviewNote] = useState("");
  const [workName, setWorkName] = useState(String(job.nama_pekerjaan ?? ""));
  const [discountAmount, setDiscountAmount] = useState(String(job.diskon_nominal ?? "0"));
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
  const calibrationJob = job.kategori_job === "KALIBRASI";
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
    enabled: mode === "pemtek" && flow && canPemtek && !calibrationJob && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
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
    enabled: mode === "pemtek" && flow && canPemtek && (sampleBasedJob || calibrationJob) && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: async () => requestHrisApi("/api/pengujian/analis"),
  });
  const analysts = useMemo(() => rowsOf(analystsQuery.data), [analystsQuery.data]);
  const hasDummyTariffs = tariffs.some((tariff) => String(tariff.kode ?? "").startsWith("DUMMY-DEV-"));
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
  const calibrationPlanReady = !calibrationJob || (!analystsQuery.isLoading && lines.every((line) => line.kalibrasi_rentang_ukur.length > 0 && line.kalibrasi_peralatan_standar.length > 0 && line.kalibrasi_acuan_metode.length > 0 && line.analis_ids.length > 0));
  const technicalPlanReady = samplePlanReady && calibrationPlanReady;
  const testingGroups = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; services: string[]; analysts: string[] }>();
    for (const line of lines) {
      const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
      const method = methods.find((item) => String(item.id) === line.metode_uji_id);
      const matching = mappingsForQuoteLine(mappings, tariff, method);
      const groupRefs = matching.length ? [...new Map(matching.map((mapping) => {
        const group = mappingGroup(mapping);
        return [group.key, group] as const;
      })).values()] : [{ key: "unmapped", label: "Kelompok belum ditetapkan" }];
      for (const groupRef of groupRefs) {
        const group = groups.get(groupRef.key) ?? { key: groupRef.key, label: groupRef.label, services: [], analysts: [] };
        if (tariff && !group.services.includes(tariff.nama_layanan)) group.services.push(tariff.nama_layanan);
        const analystNames = analysts.filter((analyst) => line.analis_ids.includes(String(analyst.id))).map((analyst) => String(analyst.nama));
        group.analysts.push(...analystNames.filter((name) => !group.analysts.includes(name)));
        groups.set(groupRef.key, group);
      }
    }
    return [...groups.values()];
  }, [analysts, lines, mappings, methods, tariffs]);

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
    if (calibrationJob && lines.some((line) => !line.kalibrasi_rentang_ukur.length || !line.kalibrasi_peralatan_standar.length || !line.kalibrasi_acuan_metode.length || !line.analis_ids.length)) {
      setError("Untuk setiap layanan kalibrasi, pilih rentang ukur, peralatan standar, acuan metode kalibrasi, dan minimal satu pelaksana.");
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
      body: JSON.stringify({ rincian: lines.map((line) => ({ tarif_retail_id: line.tarif_retail_id, ...(!calibrationJob && line.metode_uji_id ? { metode_uji_id: line.metode_uji_id } : {}), ...(line.analis_ids.length ? { analis_ids: line.analis_ids } : {}), ...(calibrationJob ? { kalibrasi_rentang_ukur: line.kalibrasi_rentang_ukur, kalibrasi_peralatan_standar: line.kalibrasi_peralatan_standar, kalibrasi_acuan_metode: line.kalibrasi_acuan_metode } : {}), jumlah: Number(line.jumlah), ...(line.tarif_disepakati ? { tarif_disepakati: Number(line.tarif_disepakati) } : {}), catatan: line.catatan.trim() || undefined })) }),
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
        <div><h3 className="font-semibold">Rincian layanan yang ditawarkan</h3><p className="mt-1 text-xs text-muted-foreground">{calibrationJob ? "Layanan dan tarif ditetapkan PILT CS; rentang ukur, peralatan standar, acuan, dan pelaksana dilengkapi Pemtek." : "Layanan dan tarif ditetapkan PILT CS; metode dan kelompok pengujian dilengkapi Pemtek."}</p></div>
        <div className="divide-y rounded-lg border">
          {job.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="space-y-2 p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{line.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan} · Tarif {formatRupiah(line.tarif)}{line.parameter_uji ? ` · Analisa ${line.parameter_uji}` : ""}{line.metode_uji ? ` · Metode ${line.metode_uji}` : ""}</p></div><p className="font-semibold tabular-nums">{formatRupiah(line.subtotal)}</p></div>
            {calibrationJob && <div className="grid gap-2 rounded-lg border bg-sky-50/40 p-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <div><p className="font-semibold">Rentang ukur</p><p className="mt-1 text-muted-foreground">{Array.isArray(line.kalibrasi_rentang_ukur) && line.kalibrasi_rentang_ukur.length ? line.kalibrasi_rentang_ukur.join(", ") : "Belum ditetapkan"}</p></div>
              <div><p className="font-semibold">Peralatan standar</p><p className="mt-1 text-muted-foreground">{Array.isArray(line.kalibrasi_peralatan_standar) && line.kalibrasi_peralatan_standar.length ? line.kalibrasi_peralatan_standar.join(", ") : "Belum ditetapkan"}</p></div>
              <div><p className="font-semibold">Acuan metode kalibrasi</p><p className="mt-1 line-clamp-4 text-muted-foreground">{Array.isArray(line.kalibrasi_acuan_metode) && line.kalibrasi_acuan_metode.length ? line.kalibrasi_acuan_metode.join("; ") : "Belum ditetapkan"}</p></div>
              <div><p className="font-semibold">Pelaksana</p><p className="mt-1 text-muted-foreground">{Array.isArray(line.analis_list) && line.analis_list.length ? line.analis_list.map((entry: Row) => entry.analis?.nama ?? "Analis").join(", ") : "Belum ditetapkan"}</p></div>
            </div>}
          </div>)}
          <div className="flex flex-wrap justify-between gap-2 bg-muted/30 p-3 text-sm"><span>Nilai sebelum diskon</span><strong>{formatRupiah(quoteBeforeDiscount)}</strong></div>
          {money(job.diskon_nominal) > 0 && <div className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>Diskon Ketua Kelompok</span><strong>− {formatRupiah(job.diskon_nominal)}</strong></div>}
          <div className="flex flex-wrap justify-between gap-2 border-t p-3 text-sm"><span>Nilai jasa setelah diskon</span><strong>{formatRupiah(quoteNet)}</strong></div>
          <div className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>Uang muka bruto yang harus lunas (termasuk PPN {12}%)</span><strong>{formatRupiah(requiredGross)}</strong></div>
        </div>
      </section>}

      {mode === "detail" && canPilt && techStatus === "MENUNGGU_PILT_CS" && <section className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/30 p-4">
        <div><h3 className="font-semibold">Layanan dan tarif menunggu PILT Customer Service</h3><p className="mt-1 text-sm text-muted-foreground">PILT CS memilih layanan serta tarif terlebih dahulu. Setelah dikirim, Pemtek melengkapi metode dan kelompok pengujian.</p></div>
        <Link href="/dashboard/retail/susun-kjl"><Button><FlaskConical size={15} /> Buka antrean susun layanan</Button></Link>
      </section>}

      {mode === "detail" && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus) && <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
        <div><h3 className="font-semibold">Kebutuhan KJL menunggu Pemtek</h3><p className="mt-1 text-sm text-muted-foreground">PILT CS sudah menetapkan layanan dan tarif. Pemtek melengkapi metode uji, kelompok pengujian, dan pelaksana pada antrean khusus.</p></div>
        <Link href="/dashboard/retail/verifikasi-kebutuhan-kjl"><Button><FlaskConical size={15} /> Buka Verifikasi Kebutuhan KJL</Button></Link>
      </section>}

      {mode === "pemtek" && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus) && <section className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
        <div><h3 className="font-semibold">{calibrationJob ? "Lengkapi kebutuhan kalibrasi" : "Lengkapi metode dan kelompok pengujian"}</h3><p className="mt-1 text-sm text-muted-foreground">{calibrationJob ? "Setiap layanan kalibrasi memiliki pilihan rentang ukur, peralatan standar, acuan metode kalibrasi, dan pelaksana sendiri. Alat pelanggan dicatat saat penerimaan perconto; form ini tidak memakai pilihan Metode Uji umum." : "Layanan, jumlah, dan tarif sudah ditetapkan PILT CS. Pemtek memilih metode uji dari master aktif seperti pada alur JLTv2; metode yang tercatat pada Mapping Pengujian ditampilkan lebih dulu, lalu mapping membantu menunjukkan kelompok serta produk/sifat uji yang sesuai."}</p><p className="mt-1 text-xs text-muted-foreground">Pemtek melengkapi rencana teknis dan pelaksana. Nilai KJL tetap mengikuti input PILT CS.</p></div>
        {hasDummyTariffs && <Alert className="border-amber-300 bg-amber-50 text-amber-950"><AlertDescription>Daftar ini berisi tarif DUMMY-DEV untuk uji coba. Jangan kirim penawaran dummy untuk transaksi riil.</AlertDescription></Alert>}
        {tariffsQuery.isError ? <Alert variant="destructive"><AlertDescription>Master tarif belum dapat dimuat. Coba muat ulang atau periksa akses API.</AlertDescription></Alert> : tariffs.length === 0 ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Master tarif belum berisi data. Pemtek belum dapat mengirim penawaran sampai tarif dimuat{isSuperadmin ? <>. <Link className="font-semibold underline" href="/dashboard/katalog-analisis">Buka Katalog Analisis</Link></> : "."}</div> : <>
          <div className="space-y-3">{lines.map((line, index) => {
            const selectedTariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
            const selectedMethod = methods.find((item) => String(item.id) === line.metode_uji_id);
            const scopedMappings = mappingsForQuoteLine(mappings, selectedTariff, selectedMethod);
            const calibrationReferences = calibrationReferencesForTariff(selectedTariff);
            const selectedAnalysts = analysts.filter((analyst) => line.analis_ids.includes(String(analyst.id)));
            const priceMin = Number(selectedTariff?.harga_min ?? selectedTariff?.tarif ?? 0);
            const priceMax = Number(selectedTariff?.harga_max ?? selectedTariff?.tarif ?? 0);
            const hasPriceRange = Boolean(selectedTariff && priceMin !== priceMax);
            return <article key={index} className="space-y-3 rounded-xl border bg-background p-3 sm:p-4">
              <p className="text-sm font-semibold">{calibrationJob ? "Kelompok kalibrasi " + (index + 1) : "Layanan " + (index + 1)}</p>
              <div className="grid gap-1.5 text-xs font-medium">Tarif layanan *
                {selectedTariff ? <div className="rounded-lg border bg-muted/20 p-3"><p className="text-sm font-semibold">{selectedTariff.nama_layanan}</p><p className="mt-1 text-xs font-normal text-muted-foreground">{selectedTariff.kode} · {selectedTariff.path_layanan || selectedTariff.kategori || "Layanan"}</p><p className="mt-1 text-xs font-medium text-foreground">{formatRupiah(line.tarif_disepakati || selectedTariff?.tarif)} / {selectedTariff.satuan}</p></div> : <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Tarif layanan dari PILT CS tidak ditemukan pada master aktif.</p>}
              </div>
              {calibrationJob && <section className="space-y-3 rounded-lg border border-sky-200 bg-sky-50/40 p-3">
                <div><p className="text-sm font-semibold">Kebutuhan kalibrasi</p><p className="mt-1 text-xs text-muted-foreground">Pilih semua rentang, standar, dan acuan yang berlaku untuk tarif ini. {calibrationReferences.mapped ? `Referensi alat: ${calibrationReferences.alatTerkait.join(", ")}.` : "Tarif ini belum cocok dengan alat pada Mapping Kalibrasi JLTv2. Periksa jalur tarif atau lengkapi pemetaan sebelum dikirim."}</p></div>
                <div className="grid gap-3 xl:grid-cols-3">
                  <CalibrationMultiSelect field="rentang_ukur" values={line.kalibrasi_rentang_ukur} options={calibrationReferences.rentangUkur} onChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, kalibrasi_rentang_ukur: value } : item))} />
                  <CalibrationMultiSelect field="peralatan_standar" values={line.kalibrasi_peralatan_standar} options={calibrationReferences.peralatanStandar} onChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, kalibrasi_peralatan_standar: value } : item))} />
                  <CalibrationMultiSelect field="acuan_metode_kalibrasi" values={line.kalibrasi_acuan_metode} options={calibrationReferences.acuanMetode} onChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, kalibrasi_acuan_metode: value } : item))} />
                </div>
                <p className="text-[11px] text-muted-foreground">Alat pelanggan yang dikalibrasi diisi saat penerimaan perconto.</p>
              </section>}
              <div className={`grid min-w-0 gap-3 ${sampleBasedJob || calibrationJob ? "lg:grid-cols-2" : "md:grid-cols-[minmax(0,1fr)_minmax(13rem,1.2fr)]"}`}>
                {!calibrationJob && <label className="grid min-w-0 content-start gap-1 text-xs">Metode uji{sampleBasedJob ? " *" : ""}<FilterCombobox options={methodsForTariff(mappings, selectedTariff, methods).map((method) => ({ value: String(method.id), label: String(method.nama), badges: [method.deskripsi, method.satuan, method.tahun_periode].filter(Boolean).map(String) }))} value={line.metode_uji_id} onValueChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, metode_uji_id: value, analis_ids: [] } : item))} label={methodsQuery.isLoading ? "Memuat metode uji..." : selectedTariff ? "Pilih metode uji" : "Pilih tarif lebih dahulu"} disabled={!selectedTariff || methodsQuery.isLoading || methodsForTariff(mappings, selectedTariff, methods).length === 0} />{methodsQuery.isError && <span className="text-[11px] text-amber-700">Master metode belum dapat dimuat. Coba muat ulang halaman.</span>}{selectedTariff && !methodsQuery.isLoading && !methodsQuery.isError && methods.length === 0 && <span className="text-[11px] text-amber-700">Master metode aktif belum berisi data.</span>}{selectedTariff && !methodsQuery.isLoading && methods.length > 0 && <span className="text-[11px] text-muted-foreground">Pilih metode dari master aktif. Metode yang cocok dengan Mapping Pengujian diprioritaskan di daftar.</span>}</label>}
                {sampleBasedJob && <div className="grid min-w-0 content-start gap-1.5 text-xs">
                  <span>Kelompok dan produk / sifat uji</span>
                  <div className="rounded-lg border bg-muted/20 p-2.5 text-xs leading-relaxed text-muted-foreground">
                    {mappingsQuery.isLoading ? "Memuat Mapping Pengujian…" : !line.metode_uji_id ? "Pilih metode agar mapping produk dan sifat uji yang sesuai ditampilkan." : mappingsQuery.isError ? "Mapping Pengujian belum dapat dimuat." : scopedMappings.length ? <><span className="font-medium text-foreground">{scopedMappings.length} mapping tersedia.</span> Contoh: {scopedMappings.slice(0, 3).map((mapping) => `${mapping.bahan_produk} — ${mapping.nama_pengujian}`).join("; ")}{scopedMappings.length > 3 ? "; dan lainnya" : ""}. PILT memilih perconto yang benar saat penerimaan.</> : "Belum ada mapping produk/sifat uji untuk tarif dan metode ini."}
                  </div>
                  {scopedMappings.length > 0 && <p className="text-[11px] text-sky-800">Kelompok pengujian: {[...new Map(scopedMappings.map((mapping) => {
                    const group = mappingGroup(mapping);
                    return [group.key, group] as const;
                  })).values()].map((group) => group.label).join(" · ")}</p>}
                </div>}
                {(sampleBasedJob || calibrationJob) && <div className="grid min-w-0 content-start gap-1 text-xs">Pelaksana *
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
                  <label className="grid gap-1 text-xs">Jumlah dan satuan<Input className="w-full min-w-0" value={`${line.jumlah} ${selectedTariff?.satuan ?? ""}`} readOnly disabled /></label>
                  {hasPriceRange && <div className="grid gap-1 text-xs">Tarif disepakati<div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{formatRupiah(line.tarif_disepakati || selectedTariff?.tarif)}</div><span className="text-[11px] font-normal text-muted-foreground">Nilai ditetapkan PILT CS · rentang master {formatRupiah(priceMin)}–{formatRupiah(priceMax)}</span></div>}
                </div>
              </div>
              {line.catatan && <p className="text-xs text-muted-foreground">Catatan PILT CS: {line.catatan}</p>}
            </article>})}</div>
          {sampleBasedJob && <section className="space-y-2 rounded-lg border border-sky-200 bg-sky-50/40 p-3"><div><h4 className="text-sm font-semibold">Kelompok pengujian yang akan diteruskan</h4><p className="mt-0.5 text-xs text-muted-foreground">Kelompok mengikuti Mapping Pengujian untuk tarif dan metode yang dipilih.</p></div>{testingGroups.some((group) => group.label !== "Kelompok belum ditetapkan") ? <div className="grid gap-2 sm:grid-cols-2">{testingGroups.filter((group) => group.label !== "Kelompok belum ditetapkan").map((group) => <div key={group.key} className="rounded-md border bg-background p-3 text-xs"><p className="font-semibold">{group.label}</p><p className="mt-1 text-muted-foreground">{group.services.join(" · ") || "Belum ada layanan"}</p><p className="mt-1">Pelaksana: {group.analysts.join(", ") || "Belum dipilih"}</p></div>)}</div> : <p className="rounded-md border border-dashed bg-background p-3 text-xs text-amber-800">Kelompok belum dapat ditentukan. Periksa mapping untuk metode yang dipilih.</p>}</section>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><div className="text-xs text-muted-foreground">{calibrationJob ? `${lines.length} kelompok kalibrasi` : `${testingGroups.filter((group) => group.label !== "Kelompok belum ditetapkan").length} kelompok pengujian terpetakan`}</div><div className="text-right text-sm"><p className="text-muted-foreground">Nilai layanan dari PILT CS</p><p className="text-lg font-semibold">{formatRupiah(quoteTotal)}</p></div></div>
          <div className="flex justify-end"><Button disabled={busy || tariffsQuery.isLoading || quoteTotal <= 0 || quoteTotal >= 50_000_000 || !technicalPlanReady} onClick={submitQuote}>{busy ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={15} />} Kirim ke Ketua Kelompok</Button></div>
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
  </>;
}
