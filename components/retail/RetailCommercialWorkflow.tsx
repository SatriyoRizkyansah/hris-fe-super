"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, LoaderCircle, Plus, RotateCcw, Save, Send, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { use_query } from "@/lib/api/use_query";
import { requestHrisApi, uploadHrisFile, apiErrorMessage } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type QuoteLine = { tarif_retail_id: string; metode_uji_id: string; tarif_disepakati: string; jumlah: string; catatan: string };
const blankLine = (): QuoteLine => ({ tarif_retail_id: "", metode_uji_id: "", tarif_disepakati: "", jumlah: "1", catatan: "" });
const today = () => {
  const value = new Date();
  return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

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

export function RetailCommercialWorkflow({ job, role, onChanged }: { job: Row; role: string; onChanged: () => Promise<unknown> }) {
  const [lines, setLines] = useState<QuoteLine[]>(() => {
    const existing = Array.isArray(job.rincian_layanan) ? job.rincian_layanan : [];
    return existing.length ? existing.map((line: Row) => ({ tarif_retail_id: String(line.tarif_retail_id ?? ""), metode_uji_id: String(line.metode_uji_id ?? ""), tarif_disepakati: String(line.tarif ?? ""), jumlah: String(line.jumlah ?? 1), catatan: String(line.catatan ?? "") })) : [blankLine()];
  });
  const [reviewNote, setReviewNote] = useState("");
  const [advanceDate, setAdvanceDate] = useState(today());
  const [advanceMethod, setAdvanceMethod] = useState<"TRANSFER" | "EDC">("TRANSFER");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceReference, setAdvanceReference] = useState("");
  const [advanceFile, setAdvanceFile] = useState<File | null>(null);
  const [contractRef, setContractRef] = useState(String(job.referensi_kontrak ?? ""));
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [requestFile, setRequestFile] = useState<File | null>(null);
  const [refundTarget, setRefundTarget] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const flow = job.mengikuti_flow_jlt === true;
  const isSuperadmin = role === "superadmin";
  const canPemtek = isSuperadmin || role === "pilt_pemtek";
  const canKetua = isSuperadmin || role === "ketua_kelompok";
  const canKasir = isSuperadmin || role === "pilt_kasir";
  const canPilt = isSuperadmin || role === "pilt";
  const canRefundVerify = isSuperadmin || role === "keu_bendahara_pendapatan";
  const techStatus = String(job.status_validasi_teknis ?? "LEGACY");
  const paymentStatus = String(job.status_pembayaran_dimuka ?? "TIDAK_BERLAKU");
  const payments: Row[] = Array.isArray(job.pembayaran_dimuka) ? job.pembayaran_dimuka : [];
  const activePayments = payments.filter((payment) => payment.status === "TERCATAT");
  const receivedGross = activePayments.reduce((sum, payment) => sum + money(payment.nominal_bruto), 0);
  const quoteNet = money(job.nilai_layanan);
  const taxDpp = quoteNet > 0 ? Math.round((quoteNet * 11) / 12) : 0;
  const taxPpn = quoteNet > 0 ? Math.round((taxDpp * 12) / 100) : 0;
  const requiredGross = quoteNet + taxPpn;
  const outstandingGross = Math.max(0, requiredGross - receivedGross);
  const tariffsQuery = use_query({
    tag: "retail",
    method: "retailTariffsForQuote",
    params: { id: job.id },
    enabled: flow && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: async () => requestHrisApi("/api/retail/tarif"),
  });
  const tariffs = useMemo(() => rowsOf(tariffsQuery.data), [tariffsQuery.data]);
  const methodsQuery = use_query({
    tag: "master-pengujian",
    method: "activeMethodsForRetailQuote",
    params: {},
    enabled: flow && canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus),
    queryFn: loadActiveMethods,
  });
  const methods = useMemo(() => rowsOf(methodsQuery.data), [methodsQuery.data]);
  const methodOptions = useMemo(() => [
    { value: "", label: "Ikuti metode pada tarif / belum ditentukan" },
    ...methods.map((method) => ({
      value: String(method.id),
      label: `${method.nama}${method.deskripsi ? ` · ${method.deskripsi}` : ""}${method.satuan ? ` · ${method.satuan}` : ""}${method.tahun_periode ? ` · ${method.tahun_periode}` : ""}`,
    })),
  ], [methods]);
  const hasDummyTariffs = tariffs.some((tariff) => String(tariff.kode ?? "").startsWith("DUMMY-DEV-"));
  const tariffOptions = useMemo(() => tariffs.map((tariff) => ({
    value: String(tariff.id),
    label: `${tariff.kode} · ${tariff.nama_layanan}`,
    badges: [`${Number(tariff.harga_min ?? tariff.tarif) !== Number(tariff.harga_max ?? tariff.tarif) ? `${formatRupiah(tariff.harga_min ?? tariff.tarif)}–${formatRupiah(tariff.harga_max ?? tariff.tarif)}` : formatRupiah(tariff.tarif)}/${tariff.satuan}`],
  })), [tariffs]);
  const quoteTotal = lines.reduce((sum, line) => {
    const tariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
    const quantity = Number(line.jumlah);
    const unitPrice = Number(line.tarif_disepakati || tariff?.tarif || 0);
    return sum + (tariff && Number.isSafeInteger(quantity) && quantity > 0 && Number.isSafeInteger(unitPrice) ? unitPrice * quantity : 0);
  }, 0);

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
    await run(() => requestHrisApi(`/api/retail/jobs/${job.id}/penawaran-teknis`, {
      method: "POST",
      body: JSON.stringify({ rincian: lines.map((line) => ({ tarif_retail_id: line.tarif_retail_id, ...(line.metode_uji_id ? { metode_uji_id: line.metode_uji_id } : {}), jumlah: Number(line.jumlah), ...(line.tarif_disepakati ? { tarif_disepakati: Number(line.tarif_disepakati) } : {}), catatan: line.catatan.trim() || undefined })) }),
    }));
  }

  async function decide(decision: "DISETUJUI" | "PERLU_PERBAIKAN" | "DITOLAK" | "SUBKONTRAK") {
    if (decision !== "DISETUJUI" && !reviewNote.trim()) {
      setError("Isi catatan untuk meminta revisi, menolak, atau menetapkan subkontrak.");
      return;
    }
    const saved = await run(() => requestHrisApi(`/api/retail/jobs/${job.id}/validasi-teknis`, {
      method: "POST", body: JSON.stringify({ keputusan: decision, catatan: reviewNote.trim() || undefined }),
    }));
    if (saved) setReviewNote("");
  }

  async function collectAdvance() {
    if (!advanceFile || !advanceDate || !advanceAmount || Number(advanceAmount) <= 0) {
      setError("Tanggal, nominal bruto, dan bukti transfer/EDC wajib diisi.");
      return;
    }
    const saved = await run(() => uploadHrisFile(`/api/retail/jobs/${job.id}/pembayaran-dimuka`, advanceFile, {
      tanggal: advanceDate,
      metode: advanceMethod,
      nominal_bruto: String(Number(advanceAmount)),
      ...(advanceReference.trim() ? { referensi: advanceReference.trim() } : {}),
    }));
    if (saved) { setAdvanceAmount(""); setAdvanceReference(""); setAdvanceFile(null); }
  }

  async function saveContractReference() {
    await run(() => requestHrisApi(`/api/retail/jobs/${job.id}`, { method: "PATCH", body: JSON.stringify({ referensi_kontrak: contractRef.trim() || undefined }) }));
  }

  async function uploadDocument(kind: "KONTRAK" | "PERMOHONAN") {
    const file = kind === "KONTRAK" ? contractFile : requestFile;
    if (!file) return;
    const saved = await run(() => uploadHrisFile(`/api/retail/jobs/${job.id}/documents/${kind}`, file));
    if (saved) { if (kind === "KONTRAK") setContractFile(null); else setRequestFile(null); }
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

  return <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
    <div className="border-b bg-sky-50/60 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Alur Retail baru · nilai jasa &lt; Rp50 juta</p><h2 className="mt-1 text-lg font-semibold">Validasi teknis dan pembayaran dimuka</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Invoice akhir menautkan penerimaan uang muka yang sudah masuk kas, tanpa mencatat penerimaan kas kedua.</p></div>
        <div className="flex flex-wrap gap-2"><StatusBadge status={techStatus === "DISETUJUI" || techStatus === "SUBKONTRAK" ? "ok" : techStatus === "DITOLAK" ? "danger" : "warn"}>Teknis: {roleStatus(techStatus)}</StatusBadge><StatusBadge status={paymentStatus === "LUNAS" ? "ok" : paymentStatus.startsWith("REFUND") ? "danger" : "warn"}>Uang muka: {roleStatus(paymentStatus)}</StatusBadge></div>
      </div>
    </div>

    <div className="space-y-5 p-5 sm:p-6">
      {job.rincian_layanan?.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Rincian layanan yang ditawarkan</h3><p className="mt-1 text-xs text-muted-foreground">Tarif dan subtotal disalin dari master saat Pemtek mengirim penawaran.</p></div>
        <div className="divide-y rounded-lg border">
          {job.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"><div><p className="font-medium">{line.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{line.jumlah} {line.satuan} · Tarif {formatRupiah(line.tarif)}{line.parameter_uji ? ` · Analisa ${line.parameter_uji}` : ""}{line.metode_uji ? ` · Metode ${line.metode_uji}` : ""}</p></div><p className="font-semibold tabular-nums">{formatRupiah(line.subtotal)}</p></div>)}
          <div className="flex flex-wrap justify-between gap-2 bg-muted/30 p-3 text-sm"><span>Nilai jasa sebelum pajak</span><strong>{formatRupiah(quoteNet)}</strong></div>
          <div className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>Uang muka bruto yang harus lunas (termasuk PPN {12}%)</span><strong>{formatRupiah(requiredGross)}</strong></div>
        </div>
      </section>}

      {canPemtek && ["MENUNGGU_PEMTEK", "PERLU_PERBAIKAN"].includes(techStatus) && <section className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/30 p-4">
        <div><h3 className="font-semibold">Susun penawaran teknis</h3><p className="mt-1 text-sm text-muted-foreground">Pilih tarif dan analisa/metode uji dari referensi aktif bila sudah diketahui. Total dihitung dari tarif × jumlah, dan harus kurang dari Rp50 juta sebelum pajak.</p><p className="mt-1 text-xs text-muted-foreground">{job.ada_sampel ? "Nomor perconto dibuat saat PILT mencatat sampel; metode pada penawaran menjadi acuan awal pelaksanaan." : "Untuk layanan tanpa sampel, pilih tarif dengan satuan layanan seperti Paket."}</p></div>
        {hasDummyTariffs && <Alert className="border-amber-300 bg-amber-50 text-amber-950"><AlertDescription>Daftar ini berisi tarif DUMMY-DEV untuk uji coba. Jangan kirim penawaran dummy untuk transaksi riil.</AlertDescription></Alert>}
        {tariffsQuery.isError ? <Alert variant="destructive"><AlertDescription>Master tarif belum dapat dimuat. Coba muat ulang atau periksa akses API.</AlertDescription></Alert> : tariffs.length === 0 ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Master tarif belum berisi data. Pemtek belum dapat mengirim penawaran sampai tarif resmi dimuat{isSuperadmin ? <>. <Link className="font-semibold underline" href="/dashboard/retail/tarif">Buka master tarif</Link></> : "."}</div> : <>
          <div className="space-y-3">{lines.map((line, index) => {
            const selectedTariff = tariffs.find((item) => String(item.id) === line.tarif_retail_id);
            const priceMin = Number(selectedTariff?.harga_min ?? selectedTariff?.tarif ?? 0);
            const priceMax = Number(selectedTariff?.harga_max ?? selectedTariff?.tarif ?? 0);
            const hasPriceRange = Boolean(selectedTariff && priceMin !== priceMax);
            return <div key={index} className="grid min-w-0 gap-3 rounded-lg border bg-background p-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(13rem,1fr)_7rem_8rem_auto]">
            <label className="grid min-w-0 gap-1 text-xs">Tarif layanan *<FilterCombobox options={[{ value: "", label: "Pilih tarif layanan" }, ...tariffOptions]} value={line.tarif_retail_id} onValueChange={(value) => {
              const tariff = tariffs.find((item) => String(item.id) === value);
              setLines((current) => current.map((item, row) => row === index ? { ...item, tarif_retail_id: value, metode_uji_id: String(tariff?.metode_uji_id ?? ""), tarif_disepakati: tariff ? String(tariff.tarif ?? "") : "" } : item));
            }} label="Tarif layanan" />{selectedTariff && <span className="text-[11px] text-muted-foreground">{selectedTariff.path_layanan || selectedTariff.kategori || ""}{hasPriceRange ? ` · Rentang ${formatRupiah(priceMin)}–${formatRupiah(priceMax)} per ${selectedTariff.satuan}` : ` · ${formatRupiah(selectedTariff.tarif)} per ${selectedTariff.satuan}`}</span>}</label>
            <label className="grid min-w-0 gap-1 text-xs">Analisa / metode uji<FilterCombobox options={methodOptions} value={line.metode_uji_id} onValueChange={(value) => setLines((current) => current.map((item, row) => row === index ? { ...item, metode_uji_id: value } : item))} label="Analisa / metode uji" />{methodsQuery.isError && <span className="text-[11px] text-amber-700">Master metode belum dapat dimuat.</span>}</label>
            <label className="grid min-w-0 gap-1 text-xs">Jumlah *<Input className="w-full min-w-0" type="number" min="1" step="1" value={line.jumlah} onChange={(event) => setLines((current) => current.map((item, row) => row === index ? { ...item, jumlah: event.target.value } : item))} /></label>
            {hasPriceRange && <label className="grid min-w-0 gap-1 text-xs">Tarif disepakati *<Input className="w-full min-w-0" inputMode="numeric" value={line.tarif_disepakati} onChange={(event) => setLines((current) => current.map((item, row) => row === index ? { ...item, tarif_disepakati: event.target.value.replace(/\D/g, "") } : item))} placeholder={`${priceMin}–${priceMax}`} /><span className="text-[11px] text-muted-foreground">Harus dalam rentang master</span></label>}
            <Button type="button" variant="ghost" size="icon" className="self-end" aria-label="Hapus rincian tarif" disabled={lines.length <= 1} onClick={() => setLines((current) => current.filter((_, row) => row !== index))}><Trash2 size={16} /></Button>
            <label className="grid min-w-0 gap-1 text-xs sm:col-span-full">Catatan layanan<textarea className="min-h-14 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" value={line.catatan} onChange={(event) => setLines((current) => current.map((item, row) => row === index ? { ...item, catatan: event.target.value } : item))} /></label>
          </div>})}</div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, blankLine()])}><Plus size={14} /> Tambah rincian</Button><div className="text-right text-sm"><p className="text-muted-foreground">Total sebelum pajak</p><p className="text-lg font-semibold">{formatRupiah(quoteTotal)}</p></div></div>
          <div className="flex justify-end"><Button disabled={busy || tariffsQuery.isLoading || quoteTotal <= 0 || quoteTotal >= 50_000_000} onClick={submitQuote}>{busy ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={15} />} Kirim ke Ketua Kelompok</Button></div>
        </>}
      </section>}

      {canKetua && techStatus === "MENUNGGU_KETUA_KELOMPOK" && <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/30 p-4">
        <div><h3 className="font-semibold">Tinjau penawaran</h3><p className="mt-1 text-sm text-muted-foreground">Pastikan layanan, tarif, DPM tujuan, dan jalur hasil sudah sesuai sebelum pembayaran dimuka.</p></div>
        <textarea className="min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Catatan untuk revisi, penolakan, atau subkontrak" />
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => void decide("PERLU_PERBAIKAN")}><RotateCcw size={15} /> Minta perbaikan</Button><Button variant="outline" disabled={busy} onClick={() => void decide("DITOLAK")}>Tolak</Button><Button variant="outline" disabled={busy} onClick={() => void decide("SUBKONTRAK")}>Tandai subkontrak</Button><Button disabled={busy} onClick={() => void decide("DISETUJUI")}><Check size={15} /> Setujui penawaran</Button></div>
      </section>}

      {Array.isArray(job.validasi_teknis) && job.validasi_teknis.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Riwayat validasi teknis</h3><p className="mt-1 text-sm text-muted-foreground">Catatan keputusan Ketua Kelompok tersimpan sebagai histori order.</p></div>
        <ol className="space-y-2">
          {job.validasi_teknis.map((review: Row) => <li key={review.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-muted/30 p-3 text-sm">
            <div><p className="font-medium">{roleStatus(review.keputusan)}</p>{review.catatan && <p className="mt-1 text-muted-foreground">{review.catatan}</p>}</div>
            <p className="text-xs text-muted-foreground">{review.reviewer?.nama ?? "Reviewer"} · {new Date(String(review.created_at)).toLocaleString("id-ID")}</p>
          </li>)}
        </ol>
      </section>}

      {canPilt && ["DISETUJUI", "SUBKONTRAK"].includes(techStatus) && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Referensi kontrak dan dokumen order</h3><p className="mt-1 text-sm text-muted-foreground">Lengkapi nomor referensi setelah penawaran disetujui. Dokumen disimpan sebagai riwayat order.</p></div>
        <div className="flex flex-wrap gap-2"><Input className="max-w-xl" value={contractRef} onChange={(event) => setContractRef(event.target.value)} placeholder="Nomor referensi / kontrak" /><Button variant="outline" disabled={busy} onClick={() => void saveContractReference()}><Save size={15} /> Simpan referensi</Button></div>
        <DocumentUploadField label="Dokumen kontrak" accept=".pdf,.jpg,.jpeg,.png" value={contractFile} onChange={setContractFile} onUpload={() => void uploadDocument("KONTRAK")} pending={busy} actionLabel="Simpan dokumen" />
      </section>}

      {canPilt && <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Dokumen permohonan</h3><p className="mt-1 text-sm text-muted-foreground">Lampirkan surat permohonan klien pada order ini.</p></div>
        <DocumentUploadField label="Surat permohonan" accept=".pdf,.jpg,.jpeg,.png" value={requestFile} onChange={setRequestFile} onUpload={() => void uploadDocument("PERMOHONAN")} pending={busy} actionLabel="Simpan dokumen" />
      </section>}

      {canKasir && ["DISETUJUI", "SUBKONTRAK"].includes(techStatus) && paymentStatus !== "LUNAS" && !["REFUND_DIAJUKAN", "REFUND_SELESAI"].includes(paymentStatus) && <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/30 p-4">
        <div><h3 className="font-semibold">Catat pembayaran dimuka</h3><p className="mt-1 text-sm text-muted-foreground">Penerimaan dapat dicicil. Pekerjaan teknis terbuka setelah total bruto lunas.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-xs">Tanggal diterima<Input type="date" value={advanceDate} onChange={(event) => setAdvanceDate(event.target.value)} /></label>
          <label className="grid gap-1 text-xs">Cara bayar<select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={advanceMethod} onChange={(event) => setAdvanceMethod(event.target.value as "TRANSFER" | "EDC")}><option value="TRANSFER">Transfer bank</option><option value="EDC">EDC</option></select></label>
          <label className="grid gap-1 text-xs">Nominal bruto<Input inputMode="numeric" value={advanceAmount} onChange={(event) => setAdvanceAmount(event.target.value.replace(/\D/g, ""))} placeholder="Nominal termasuk PPN" /></label>
          <label className="grid gap-1 text-xs">Referensi transfer / struk<Input value={advanceReference} onChange={(event) => setAdvanceReference(event.target.value)} /></label>
        </div>
        <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-background px-3 py-2 text-sm"><span>{formatRupiah(receivedGross)} diterima · sisa uang muka {formatRupiah(outstandingGross)}</span><strong>Total harus lunas sebelum mulai teknis</strong></div>
        <DocumentUploadField label="Bukti transfer / struk EDC *" accept=".pdf,.jpg,.jpeg,.png" value={advanceFile} onChange={setAdvanceFile} onUpload={() => void collectAdvance()} pending={busy} actionLabel="Catat penerimaan" pendingLabel="Mencatat..." />
      </section>}

      <section className="space-y-3 rounded-xl border p-4">
        <div><h3 className="font-semibold">Riwayat uang muka</h3><p className="mt-1 text-sm text-muted-foreground">Nomor kwitansi dibuat otomatis. Nilai masuk kas dicatat sekali saat diterima.</p></div>
        {payments.length ? <div className="divide-y rounded-lg border">{payments.map((payment) => <div key={payment.id} className="space-y-2 p-3">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{payment.nomor_kwitansi} · {payment.metode === "EDC" ? "EDC" : "Transfer bank"}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(String(payment.tanggal)).toLocaleDateString("id-ID")} · dicatat {payment.pencatat?.nama ?? "—"}{payment.referensi ? ` · ${payment.referensi}` : ""}</p></div><div className="text-right"><p className="font-semibold">{formatRupiah(payment.nominal_bruto)}</p><p className="text-xs text-muted-foreground">Jasa {formatRupiah(payment.nominal_netto)} · PPN {formatRupiah(payment.ppn)}</p></div><StatusBadge status={payment.status === "TERCATAT" ? "ok" : payment.status === "REFUND_DIAJUKAN" ? "warn" : "neutral"}>{roleStatus(payment.status)}</StatusBadge></div>
          {payment.path_bukti && <a className="text-xs font-medium text-primary underline" href={`${(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "")}/api/uploaded/${String(payment.path_bukti).replace(/^\/+|^uploads\//g, "")}`} target="_blank" rel="noreferrer">Lihat bukti</a>}
          {payment.status === "TERCATAT" && canKasir && !payment.invoice_id && <div className="flex flex-wrap items-end gap-2"><Button size="sm" variant="outline" onClick={() => { setRefundTarget(refundTarget === payment.id ? null : String(payment.id)); setError(""); }}>Ajukan refund</Button>{refundTarget === payment.id && <><Input className="max-w-md" value={refundReason} onChange={(event) => setRefundReason(event.target.value)} placeholder="Alasan refund" /><Button size="sm" disabled={busy} onClick={() => void requestRefund(String(payment.id))}>Kirim permohonan</Button></>}</div>}
          {payment.status === "REFUND_DIAJUKAN" && canRefundVerify && <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-amber-50 p-2 text-sm"><span>Menunggu validasi Bendahara Penerimaan · {payment.alasan_refund}</span><Button size="sm" disabled={busy} onClick={() => void verifyRefund(String(payment.id))}>Validasi refund</Button></div>}
        </div>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Belum ada pembayaran dimuka yang dicatat.</p>}
      </section>

      {paymentStatus === "LUNAS" && <Alert><AlertDescription>Uang muka telah lunas. PJU dapat memulai pekerjaan teknis. Setelah LHU/LHS final, Billing menerbitkan invoice yang langsung direkonsiliasi dengan penerimaan ini.</AlertDescription></Alert>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </div>
  </section>;
}
