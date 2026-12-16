"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CircleDollarSign, ClipboardList, Eye, LoaderCircle, RefreshCw, Search, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type PaymentMethod = "TRANSFER" | "EDC";
type PaymentFilter = "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";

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

function dateInputToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function displayDate(value: unknown) {
  if (!value) return "Belum dicatat";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "Belum dicatat" : parsed.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

function fileUrl(path: unknown) {
  const normalized = String(path ?? "").replace(/^\/+/, "").replace(/^api\//, "").replace(/^uploads\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function received(row: Row) {
  return amount(row.diterima_bruto);
}

function remaining(row: Row) {
  return amount(row.sisa_bruto);
}

export default function RetailAdvancePaymentPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const canRecord = role === "superadmin" || role === "pilt_kasir";
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("BELUM_DICATAT");
  const deferredSearch = useDeferredValue(search.trim());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detail, setDetail] = useState<Row | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Row | null>(null);
  const [paymentDate, setPaymentDate] = useState(dateInputToday());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TRANSFER");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentError, setPaymentError] = useState("");
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [requestedJobNumber, setRequestedJobNumber] = useState("");
  const [requestedJobMessage, setRequestedJobMessage] = useState("");

  useEffect(() => {
    const jobNumber = new URLSearchParams(window.location.search).get("job")?.trim();
    if (!jobNumber) return;
    setRequestedJobNumber(jobNumber);
    setSearch(jobNumber);
  }, []);

  const queueQuery = use_query({
    tag: "retail",
    method: "cashierAdvancePaymentQueue",
    params: { page, limit: pageSize, query: deferredSearch, filter_pencatatan_dimuka: paymentFilter },
    enabled: canRecord,
    queryFn: async ({ page: currentPage, limit, query }) => {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(limit) });
      if (query) params.set("query", query);
      params.set("filter_pencatatan_dimuka", paymentFilter);
      return requestHrisApi(`/api/retail/antrean-pembayaran-dimuka?${params.toString()}`);
    },
  });

  const rows = useMemo(() => dataRows(queueQuery.data), [queueQuery.data]);
  const pagination = paginationOf(queueQuery.data);
  const total = Number(pagination.total_datas ?? rows.length);
  const totalPages = Math.max(1, Number(pagination.total_pages ?? 1));
  const pageRemaining = rows.reduce((sum, row) => sum + remaining(row), 0);
  const selectedRemaining = paymentTarget ? remaining(paymentTarget) : 0;
  const enteredAmount = Number(paymentAmount || 0);
  const canSubmitPayment = Boolean(paymentTarget && paymentDate && paymentFile && Number.isSafeInteger(enteredAmount) && enteredAmount > 0 && enteredAmount <= selectedRemaining);

  const openPayment = useCallback((row: Row) => {
    setPaymentTarget(row);
    setPaymentDate(dateInputToday());
    setPaymentMethod("TRANSFER");
    setPaymentAmount(String(remaining(row)));
    setPaymentReference("");
    setPaymentFile(null);
    setPaymentError("");
  }, []);

  useEffect(() => {
    if (!requestedJobNumber || user.isLoading || !canRecord || queueQuery.isLoading || queueQuery.isFetching || queueQuery.isError) return;
    const target = rows.find((row) => String(row.nomor_job ?? "").toLocaleLowerCase("id-ID") === requestedJobNumber.toLocaleLowerCase("id-ID"));
    if (target) {
      openPayment(target);
      setRequestedJobMessage("");
    } else {
      setRequestedJobMessage(`Job ${requestedJobNumber} tidak ada di filter Belum dicatat. Pembayaran mungkin sudah tercatat/lunas, atau kontraknya belum siap.`);
    }
    setRequestedJobNumber("");
    const url = new URL(window.location.href);
    url.searchParams.delete("job");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, [requestedJobNumber, user.isLoading, canRecord, queueQuery.isLoading, queueQuery.isFetching, queueQuery.isError, rows, openPayment]);

  async function recordPayment() {
    if (!paymentTarget) return;
    if (!paymentDate || !Number.isSafeInteger(enteredAmount) || enteredAmount <= 0 || enteredAmount > selectedRemaining || !paymentFile) {
      setPaymentError("Isi tanggal, nominal yang tidak melebihi sisa pembayaran, dan bukti transfer/EDC.");
      return;
    }
    setSaving(true);
    setPaymentError("");
    try {
      await uploadHrisFile(`/api/retail/jobs/${paymentTarget.id}/pembayaran-dimuka`, paymentFile, {
        tanggal: paymentDate,
        metode: paymentMethod,
        nominal_bruto: String(enteredAmount),
        ...(paymentReference.trim() ? { referensi: paymentReference.trim() } : {}),
      });
      const jobNumber = String(paymentTarget.nomor_job ?? "Job Retail");
      setPaymentTarget(null);
      setSuccessMessage(`Penerimaan ${formatRupiah(enteredAmount)} untuk ${jobNumber} berhasil dicatat.`);
      await queueQuery.refetch();
    } catch (cause) {
      setPaymentError(apiErrorMessage(cause, "Penerimaan belum dapat dicatat."));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: "nomor_job",
      header: "JOB / KONTRAK",
      className: "min-w-[15rem]",
      render: (row: Row) => <div><p className="font-semibold">{row.nomor_job}</p><p className="mt-1 line-clamp-1 text-sm">{row.nama_pekerjaan ?? "Pekerjaan Retail"}</p><p className="mt-1 text-xs text-muted-foreground">ID arsip {row.kontrak?.id_kontrak ?? "—"} · {row.kontrak?.nomor_kontrak ?? "Nomor kontrak belum tercatat"}</p></div>,
    },
    {
      key: "client",
      header: "KLIEN / UNIT",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><p className="font-medium">{row.client?.nama ?? row.nama_pelanggan ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">Permohonan {displayDate(row.tanggal_permohonan)}</p></div>,
    },
    {
      key: "progres",
      header: "UANG MUKA BRUTO",
      className: "min-w-[14rem]",
      render: (row: Row) => <div><p className="font-semibold tabular-nums">{formatRupiah(received(row))} <span className="font-normal text-muted-foreground">/ {formatRupiah(row.target_bruto)}</span></p><p className="mt-1 text-xs text-amber-700">Sisa {formatRupiah(remaining(row))}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Math.max(0, row.target_bruto ? received(row) / amount(row.target_bruto) * 100 : 0))}%` }} /></div></div>,
    },
    {
      key: "status_pembayaran_dimuka",
      header: "STATUS",
      className: "min-w-[9rem]",
      render: (row: Row) => <StatusBadge status={row.status_pembayaran_dimuka === "LUNAS" ? "ok" : row.status_pembayaran_dimuka === "SEBAGIAN" ? "warn" : "neutral"}>{row.status_pembayaran_dimuka === "LUNAS" ? "Sudah lunas" : row.status_pembayaran_dimuka === "SEBAGIAN" ? "Sudah dicatat · sebagian" : "Belum dicatat"}</StatusBadge>,
    },
    {
      key: "aksi",
      header: "AKSI",
      className: "min-w-[14rem] text-right",
      render: (row: Row) => <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setDetail(row)}><Eye /> Detail</Button>{remaining(row) > 0 && !row.invoice ? <Button size="sm" onClick={() => openPayment(row)}><CircleDollarSign /> Catat pembayaran</Button> : null}</div>,
    },
  ];

  return <main className="space-y-6 pb-8">
    <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-700"><Wallet size={17} /> Operasional · Retail · Kasir PILT</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Pembayaran di Muka</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Catat uang yang benar-benar diterima untuk KJL yang sudah disetujui dan kontraknya tercatat. Pembayaran boleh dicatat beberapa kali; seluruh nilai bruto harus lunas sebelum pekerjaan teknis dimulai.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void queueQuery.refetch()} disabled={queueQuery.isFetching}>
          {queueQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang
        </Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Job sesuai filter</p><p className="mt-1 text-2xl font-semibold tabular-nums">{queueQuery.isLoading ? "—" : total}</p><p className="mt-1 text-xs text-muted-foreground">Disetujui dan kontrak tercatat</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Job di halaman ini</p><p className="mt-1 text-2xl font-semibold tabular-nums">{rows.length}</p><p className="mt-1 text-xs text-muted-foreground">Penerimaan dapat dicatat bertahap</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Sisa bruto di halaman ini</p><p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(pageRemaining)}</p><p className="mt-1 text-xs text-muted-foreground">Termasuk jasa dan PPN</p></div>
      </div>
    </header>

    {!user.isLoading && !canRecord ? <Alert variant="destructive"><AlertDescription>Halaman ini hanya tersedia untuk Kasir PILT dan Superadmin.</AlertDescription></Alert> : null}
    {successMessage ? <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900"><CheckCircle2 /><AlertDescription className="flex items-center justify-between gap-3">{successMessage}<button type="button" className="rounded p-1 hover:bg-emerald-100" aria-label="Tutup pesan" onClick={() => setSuccessMessage("")}>×</button></AlertDescription></Alert> : null}

    {requestedJobMessage ? <Alert><AlertDescription>{requestedJobMessage}</AlertDescription></Alert> : null}

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Daftar pembayaran di muka Retail</CardTitle><CardDescription className="mt-1">Lihat penerimaan yang sudah dicatat atau Job yang masih perlu dibayar. Defaultnya menampilkan yang belum dicatat.</CardDescription></div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <select className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" value={paymentFilter} onChange={(event) => { setPaymentFilter(event.target.value as PaymentFilter); setPage(1); }} aria-label="Filter status pencatatan pembayaran">
            <option value="BELUM_DICATAT">Belum dicatat</option>
            <option value="SUDAH_DICATAT">Sudah dicatat</option>
            <option value="SEMUA">Semua status</option>
          </select>
          <div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setRequestedJobMessage(""); setPage(1); }} placeholder="Cari nomor Job, klien, atau nomor kontrak" aria-label="Cari antrean pembayaran" /></div>
        </div>
      </CardHeader>
      <CardContent className="p-5">
        {user.isLoading || (canRecord && queueQuery.isLoading) ? <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean pembayaran…</div> : null}
        {canRecord && queueQuery.isError ? <EmptyData label={apiErrorMessage(queueQuery.error, "Antrean pembayaran belum dapat dimuat.")} action={<Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()}>Coba lagi</Button>} /> : null}
        {canRecord && !queueQuery.isLoading && !queueQuery.isError ? <DataTable
          rows={rows}
          rowKey={(row, index) => String(row.id ?? index)}
          columns={columns}
          remoteSearch
          searchValue={search}
          hideSearch
          emptyMessage={paymentFilter === "BELUM_DICATAT" ? "Tidak ada Job yang menunggu pencatatan pembayaran." : paymentFilter === "SUDAH_DICATAT" ? "Belum ada penerimaan uang muka yang tercatat." : "Tidak ada Job pembayaran di muka yang sesuai."}
          tableClassName="min-w-[72rem]"
          pagination={{ page, pageSize, total, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
        /> : null}
      </CardContent>
    </Card>

    <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Rincian pembayaran · ${detail?.nomor_job ?? ""}`} description="Periksa identitas Job dan kontrak, rincian nilai, serta seluruh penerimaan uang muka yang sudah dicatat." size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setDetail(null)}>Tutup</Button>{detail && remaining(detail) > 0 && !detail.invoice && <Button onClick={() => { const row = detail; setDetail(null); openPayment(row); }}><CircleDollarSign /> Catat pembayaran</Button>}</>}>
      {detail ? <>
        <ModalSection title="Job dan kontrak" description="Pembayaran masuk berdasarkan kontrak Retail ini; kuitansi diterbitkan otomatis oleh sistem.">
          <ModalDetailGrid>
            <ModalDetailItem label="Nomor Job" value={detail.nomor_job} />
            <ModalDetailItem label="Nama pekerjaan" value={detail.nama_pekerjaan ?? "Pekerjaan Retail"} />
            <ModalDetailItem label="Klien" value={detail.client?.nama ?? detail.nama_pelanggan} />
            <ModalDetailItem label="Unit pelaksana" value={detail.unit_pelaksana?.nama_unit} />
            <ModalDetailItem label="ID arsip kontrak" value={detail.kontrak?.id_kontrak} />
            <ModalDetailItem label="Nomor kontrak resmi" value={detail.kontrak?.nomor_kontrak} />
            <ModalDetailItem label="Tanggal kontrak" value={displayDate(detail.kontrak?.tanggal_kontrak)} />
            <ModalDetailItem label="Masa kontrak" value={`${displayDate(detail.kontrak?.tanggal_mulai)} – ${displayDate(detail.kontrak?.tanggal_selesai)}`} />
          </ModalDetailGrid>
          {detail.rincian_layanan?.length ? <div className="divide-y rounded-lg border">{detail.rincian_layanan.map((line: Row, index: number) => <div key={line.id ?? index} className="flex flex-wrap justify-between gap-3 p-3 text-sm"><span>{line.nama_layanan} · {line.jumlah} {line.satuan}</span><strong className="tabular-nums">{formatRupiah(line.subtotal)}</strong></div>)}</div> : null}
        </ModalSection>
        <ModalSection title="Ringkasan uang muka" description="Nominal yang dicatat adalah bruto termasuk PPN. Sistem membagi jasa dan PPN secara otomatis.">
          <ModalDetailGrid>
            <ModalDetailItem label="Nilai jasa" value={formatRupiah(detail.nilai_layanan)} />
            <ModalDetailItem label="DPP" value={formatRupiah(detail.target_dpp)} />
            <ModalDetailItem label="PPN" value={formatRupiah(detail.target_ppn)} />
            <ModalDetailItem label="Total bruto harus lunas" value={formatRupiah(detail.target_bruto)} />
            <ModalDetailItem label="Sudah diterima" value={formatRupiah(received(detail))} />
            <ModalDetailItem label="Sisa harus diterima" value={formatRupiah(remaining(detail))} />
          </ModalDetailGrid>
        </ModalSection>
        <ModalSection title="Riwayat penerimaan" description="Setiap transfer atau transaksi EDC disimpan sebagai penerimaan dan kuitansi tersendiri.">
          {detail.pembayaran_dimuka?.length ? <div className="divide-y rounded-lg border">{detail.pembayaran_dimuka.map((payment: Row) => <div key={payment.id} className="flex flex-wrap items-start justify-between gap-3 p-3 text-sm"><div><p className="font-medium">{payment.nomor_kwitansi} · {payment.metode === "EDC" ? "EDC" : "Transfer bank"}</p><p className="mt-1 text-xs text-muted-foreground">{displayDate(payment.tanggal)} · {payment.pencatat?.nama ?? "Kasir PILT"}{payment.referensi ? ` · ${payment.referensi}` : ""}</p>{payment.path_bukti && <a className="mt-1 inline-block text-xs font-medium text-primary underline" href={fileUrl(payment.path_bukti)} target="_blank" rel="noreferrer">Buka bukti</a>}</div><div className="text-right"><p className="font-semibold tabular-nums">Bruto {formatRupiah(payment.nominal_bruto)}</p><p className="mt-1 text-xs text-muted-foreground">Jasa {formatRupiah(payment.nominal_netto)} · PPN {formatRupiah(payment.ppn)}</p></div></div>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Belum ada penerimaan uang muka.</p>}
        </ModalSection>
        <Link href={`/dashboard/retail/${detail.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Buka detail Job <ArrowUpRight size={14} /></Link>
      </> : null}
    </Modal>

    <Modal open={Boolean(paymentTarget)} onClose={() => !saving && setPaymentTarget(null)} title={`Catat pembayaran · ${paymentTarget?.nomor_job ?? ""}`} description="Catat nominal yang benar-benar masuk dan unggah bukti. Pembayaran dapat dicatat beberapa kali, sampai total bruto lunas." size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" disabled={saving} onClick={() => setPaymentTarget(null)}>Batal</Button><Button disabled={saving || !canSubmitPayment} onClick={() => void recordPayment()}>{saving ? <LoaderCircle className="animate-spin" /> : <CircleDollarSign />} Konfirmasi penerimaan</Button></>}>
      {paymentTarget ? <div className="space-y-4">
        <ModalSection title="Sisa pembayaran Job" description={`${paymentTarget.client?.nama ?? paymentTarget.nama_pelanggan} · ${paymentTarget.kontrak?.nomor_kontrak ?? "Kontrak Retail"}`}>
          <ModalDetailGrid>
            <ModalDetailItem label="Total bruto kontrak" value={formatRupiah(paymentTarget.target_bruto)} />
            <ModalDetailItem label="Sudah diterima" value={formatRupiah(received(paymentTarget))} />
            <ModalDetailItem label="Sisa maksimal yang dapat dicatat" value={formatRupiah(selectedRemaining)} />
          </ModalDetailGrid>
          <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5 text-sm leading-relaxed text-sky-950">Nominal yang dimasukkan termasuk PPN. Nomor kuitansi dan pembukuan penerimaan dibuat otomatis setelah pencatatan berhasil.</div>
        </ModalSection>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">Tanggal diterima *<Input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label>
          <label className="grid gap-1.5 text-sm font-medium">Cara bayar *<select className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}><option value="TRANSFER">Transfer bank</option><option value="EDC">EDC</option></select></label>
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Nominal diterima (bruto) *<MoneyInput value={paymentAmount} onValueChange={setPaymentAmount} placeholder="Nominal termasuk PPN" /><span className="text-xs font-normal text-muted-foreground">Maksimal {formatRupiah(selectedRemaining)}. Sisa boleh dilunasi pada pencatatan penerimaan berikutnya.</span></label>
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Referensi transfer / struk EDC<Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} maxLength={150} placeholder="Nomor referensi bank atau struk (opsional)" /></label>
        </div>
        <DocumentUploadField label="Bukti transfer / struk EDC *" accept=".pdf,.jpg,.jpeg,.png" value={paymentFile} onChange={setPaymentFile} />
        {enteredAmount > selectedRemaining ? <Alert variant="destructive"><AlertDescription>Nominal yang dimasukkan melebihi sisa pembayaran {formatRupiah(selectedRemaining)}.</AlertDescription></Alert> : null}
        {paymentError ? <Alert variant="destructive"><AlertDescription>{paymentError}</AlertDescription></Alert> : null}
      </div> : null}
    </Modal>
  </main>;
}
