"use client";

import { useState } from "react";
import { ArrowRight, FileText, RefreshCw, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type PageData = { page?: number; limit?: number; total?: number; total_pages?: number; total_datas?: number };

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let depth = 0; depth < 6 && current && typeof current === "object"; depth += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function displayDate(value: unknown) {
  if (!value) return "—";
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("id-ID");
}

function requestStatus(row: Row) {
  return String(row.invoice?.status ?? row.status ?? "DIAJUKAN");
}

function statusLabel(value: string) {
  const labels: Record<string, string> = {
    DIAJUKAN: "Menunggu Billing",
    PERLU_PERBAIKAN: "Perlu perbaikan",
    PROFORMA_TERBIT: "Proforma terbit",
    INVOICE_TERBIT: "Invoice terbit",
    DITERBITKAN: "Menunggu pembayaran",
    SEBAGIAN_DIBAYAR: "Dibayar sebagian",
    MENUNGGU_VERIFIKASI_OPERASIONAL: "Menunggu verifikasi PJU Admin",
    LUNAS: "Lunas",
    DIBATALKAN: "Dibatalkan",
  };
  return labels[value] ?? value.replaceAll("_", " ");
}

function statusTone(value: string): "ok" | "warn" | "danger" | "neutral" {
  if (["LUNAS", "INVOICE_TERBIT"].includes(value)) return "ok";
  if (["DIAJUKAN", "PROFORMA_TERBIT", "DITERBITKAN", "SEBAGIAN_DIBAYAR", "MENUNGGU_VERIFIKASI_OPERASIONAL"].includes(value)) return "warn";
  if (["PERLU_PERBAIKAN", "DIBATALKAN"].includes(value)) return "danger";
  return "neutral";
}

export function RentalInvoiceRequestBillingQueue({ onOpenInvoiceList }: { onOpenInvoiceList: () => void }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("__all");
  const [error, setError] = useState("");
  const [detailTarget, setDetailTarget] = useState<Row | null>(null);
  const [proformaTarget, setProformaTarget] = useState<Row | null>(null);
  const [issueTarget, setIssueTarget] = useState<Row | null>(null);
  const [taxRate, setTaxRate] = useState("12");
  const [billingNote, setBillingNote] = useState("");
  const [tanggalTerbit, setTanggalTerbit] = useState(today());
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState("");

  const queueQuery = use_query({
    tag: "penyewaan",
    method: "finance-invoice-queue",
    params: { query: search || undefined, status: status === "__all" ? undefined : status, page, limit: 10 },
    queryFn: (params) => {
      const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])).toString();
      return requestHrisApi(`/api/penyewaan/pengajuan-invoice?${query}`);
    },
  });
  const rows = rowsOf(queueQuery.data);
  const meta = (queueQuery.data as any)?.pagination as PageData | undefined;
  const total = Number(meta?.total_datas ?? meta?.total ?? rows.length);
  const totalPages = Math.max(1, Number(meta?.total_pages ?? Math.ceil(total / 10)));

  const proformaMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "penyewaan",
    method: "finance-prepare-rental-proforma",
    invalidateKeys: [apiQueryKeys.resource("penyewaan"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: "Draft proforma penyewaan disiapkan dan dikirim ke validasi berjenjang.",
    mutationFn: ({ id }) => requestHrisApi(`/api/penyewaan/pengajuan-invoice/${id}/draft-proforma`, {
      method: "POST",
      body: JSON.stringify({ tarif_ppn: Number(taxRate), catatan_billing: billingNote.trim() || undefined }),
    }),
    onSuccess: () => { setProformaTarget(null); setBillingNote(""); setError(""); },
    onError: (cause) => setError(apiErrorMessage(cause, "Draft proforma penyewaan gagal disiapkan.")),
  });

  const issueMutation = use_mutation<unknown, Error, { id: string }>({
    tag: "keuanganInvoiceDanSettlement",
    method: "finance-issue-rental-invoice",
    invalidateKeys: [apiQueryKeys.resource("penyewaan"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: "Invoice penyewaan diterbitkan. Pantau pembayaran dan verifikasinya dari Daftar Invoice.",
    mutationFn: ({ id }) => requestHrisApi(`/api/penyewaan/pengajuan-invoice/${id}/terbitkan`, {
      method: "POST",
      body: JSON.stringify({ tanggal_terbit: tanggalTerbit, tanggal_jatuh_tempo: tanggalJatuhTempo || undefined }),
    }),
    onSuccess: () => { setIssueTarget(null); setError(""); },
    onError: (cause) => setError(apiErrorMessage(cause, "Invoice penyewaan gagal diterbitkan.")),
  });

  const columns = [
    {
      key: "kontrak",
      header: "KONTRAK / PELANGGAN",
      className: "min-w-56",
      render: (row: Row) => <div className="min-w-52"><p className="font-medium">{row.kontrak?.nama_kontrak ?? "Kontrak penyewaan"}</p><p className="mt-1 text-xs text-muted-foreground">{row.kontrak?.id_kontrak ?? row.kontrak?.nomor_kontrak ?? "—"} · {row.kontrak?.nama_pelanggan_snapshot ?? "Pelanggan belum tercatat"}</p></div>,
    },
    {
      key: "termin",
      header: "TAGIHAN",
      className: "min-w-36",
      render: (row: Row) => <div className="whitespace-nowrap">Termin {row.termin?.nomor_termin ?? "—"}<p className="mt-1 text-xs text-muted-foreground">Jatuh tempo {displayDate(row.invoice?.tanggal_jatuh_tempo ?? row.termin?.jatuh_tempo)}</p></div>,
    },
    {
      key: "nilai",
      header: "NILAI NETTO",
      className: "min-w-36",
      render: (row: Row) => <div className="whitespace-nowrap font-semibold tabular-nums">{formatRupiah(Number(row.nilai_netto_idr ?? 0))}{row.bruto_idr != null && <p className="mt-1 text-xs font-normal text-muted-foreground">Bruto {formatRupiah(Number(row.bruto_idr))}</p>}</div>,
    },
    {
      key: "proforma",
      header: "PROFORMA / INVOICE",
      className: "min-w-44",
      render: (row: Row) => <div className="text-sm"><p>{row.nomor_proforma ?? "Draft belum disiapkan"}</p><p className="mt-1 text-xs text-muted-foreground">{row.invoice?.nomor_invoice ?? "Invoice belum terbit"}</p></div>,
    },
    {
      key: "status",
      header: "STATUS",
      className: "min-w-44",
      render: (row: Row) => {
        const currentStatus = requestStatus(row);
        const pendingStage = row.proforma_checkpoint_list?.find((item: Row) => item.status === "MENUNGGU");
        return <div className="space-y-1.5"><StatusBadge status={statusTone(currentStatus)}>{statusLabel(currentStatus)}</StatusBadge>{pendingStage && <p className="max-w-48 text-xs text-muted-foreground">Menunggu {pendingStage.label_tahap ?? "validasi"}</p>}</div>;
      },
    },
    {
      key: "aksi",
      header: "AKSI",
      className: "min-w-48",
      render: (row: Row) => {
        const currentStatus = requestStatus(row);
        const pendingCustomer = currentStatus === "PROFORMA_TERBIT" && row.proforma_customer_approved !== true;
        const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(row.status_faktur_pajak));
        const pendingReview = row.proforma_draft_ready === true && row.proforma_review_ready !== true;
        return <div className="flex min-w-44 flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setDetailTarget(row)}>Detail</Button>
          {!row.invoice && currentStatus === "DIAJUKAN" && row.proforma_draft_ready !== true && <Button size="sm" disabled={proformaMutation.isPending} onClick={() => { setProformaTarget(row); setTaxRate("12"); setBillingNote(""); setError(""); }}><FileText size={14} /> Siapkan draft</Button>}
          {!row.invoice && pendingReview && <span className="self-center text-xs text-amber-700">Menunggu validasi</span>}
          {!row.invoice && pendingCustomer && <span className="self-center text-xs text-amber-700">Menunggu konfirmasi PJU Admin</span>}
          {!row.invoice && currentStatus === "PROFORMA_TERBIT" && row.proforma_customer_approved === true && !taxReady && <a className="self-center text-xs font-medium text-amber-800 underline" href="/dashboard/faktur-pajak">Catat Faktur Pajak</a>}
          {!row.invoice && currentStatus === "PROFORMA_TERBIT" && row.proforma_customer_approved === true && taxReady && <Button size="sm" disabled={issueMutation.isPending} onClick={() => { setIssueTarget(row); setTanggalTerbit(today()); setTanggalJatuhTempo(""); setError(""); }}><FileText size={14} /> Terbitkan invoice</Button>}
          {row.invoice && <Button size="sm" variant="outline" onClick={onOpenInvoiceList}><ArrowRight size={14} /> Invoice & Penerimaan</Button>}
        </div>;
      },
    },
  ];

  return <div className="space-y-4">
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <Card>
      <CardContent className="space-y-4 px-4 pb-5 pt-5 sm:px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-3xl"><h2 className="font-semibold">Pengajuan tagihan penyewaan</h2><p className="mt-1 text-sm text-muted-foreground">Billing menyiapkan draft di sini. Validasi proforma, pencatatan pajak, invoice resmi, dan penerimaan tetap terhubung ke alur Pendapatan & Penagihan.</p></div>
          <Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()} disabled={queueQuery.isLoading}><RefreshCw size={14} className={queueQuery.isLoading ? "animate-spin" : ""} /> Muat ulang</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(16rem,1fr)_12rem]">
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari kontrak, nomor, atau pelanggan" /></div>
          <select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status tagihan">
            <option value="__all">Semua status</option><option value="DIAJUKAN">Menunggu Billing</option><option value="PERLU_PERBAIKAN">Perlu perbaikan</option><option value="PROFORMA_TERBIT">Proforma terbit</option><option value="INVOICE_TERBIT">Invoice terbit</option><option value="DITERBITKAN">Menunggu pembayaran</option><option value="SEBAGIAN_DIBAYAR">Dibayar sebagian</option><option value="MENUNGGU_VERIFIKASI_OPERASIONAL">Menunggu verifikasi operasional</option><option value="LUNAS">Lunas</option>
          </select>
        </div>
        {queueQuery.isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Memuat pengajuan penyewaan…</p> : queueQuery.isError ? <EmptyData label="Pengajuan penyewaan belum dapat dimuat." action={<Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()}>Coba lagi</Button>} /> : <>
          <DataTable hideSearch hidePagination tableClassName="table-fixed" rows={rows} rowKey={(row) => String(row.id)} columns={columns} emptyMessage="Belum ada pengajuan tagihan penyewaan." />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
            <span>{total ? `Menampilkan ${(page - 1) * 10 + 1}–${Math.min(page * 10, total)} dari ${total} pengajuan` : "Belum ada pengajuan"}</span>
            <div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Sebelumnya</Button><span>{page} / {totalPages}</span><Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Berikutnya</Button></div>
          </div>
        </>}
      </CardContent>
    </Card>

    <Modal open={Boolean(detailTarget)} onClose={() => setDetailTarget(null)} title="Rincian tagihan penyewaan" description={detailTarget ? `${detailTarget.kontrak?.id_kontrak ?? "Kontrak"} · ${detailTarget.kontrak?.nama_kontrak ?? "Penyewaan"}` : undefined} size="lg" bodyClassName="space-y-4" footer={<Button variant="outline" onClick={() => setDetailTarget(null)}>Tutup</Button>}>
      {detailTarget && <>
        <ModalSection title="Identitas kontrak" description="Ringkasan sumber pendapatan untuk penagihan.">
          <ModalDetailGrid>
            <ModalDetailItem label="Pelanggan" value={detailTarget.kontrak?.nama_pelanggan_snapshot} />
            <ModalDetailItem label="Nomor kontrak" value={detailTarget.kontrak?.nomor_kontrak} />
            <ModalDetailItem label="Layanan" value={detailTarget.kontrak?.nama_layanan_snapshot} />
            <ModalDetailItem label="Unit host" value={detailTarget.kontrak?.unit_host?.nama_unit ?? "—"} />
            <ModalDetailItem label="Masa sewa" value={`${displayDate(detailTarget.kontrak?.tanggal_mulai_kontrak)} – ${displayDate(detailTarget.kontrak?.tanggal_selesai_kontrak)}`} />
            <ModalDetailItem label="Termin" value={`Termin ${detailTarget.termin?.nomor_termin ?? "—"} · ${Number(detailTarget.termin?.persentase ?? 0)}%`} />
          </ModalDetailGrid>
        </ModalSection>
        <ModalSection title="Nilai dan pajak" description="Nilai netto adalah pendapatan; PPN ditampilkan terpisah dari netto.">
          <ModalDetailGrid>
            <ModalDetailItem label="Nilai netto" value={formatRupiah(Number(detailTarget.nilai_netto_idr ?? 0))} />
            <ModalDetailItem label="DPP" value={detailTarget.dpp_idr == null ? "Belum dihitung" : formatRupiah(Number(detailTarget.dpp_idr))} />
            <ModalDetailItem label="PPN" value={detailTarget.ppn_idr == null ? "Belum dihitung" : formatRupiah(Number(detailTarget.ppn_idr))} />
            <ModalDetailItem label="Total bruto" value={detailTarget.bruto_idr == null ? "Belum dihitung" : formatRupiah(Number(detailTarget.bruto_idr))} />
            <ModalDetailItem label="Status faktur pajak" value={String(detailTarget.status_faktur_pajak ?? "BELUM_DICATAT").replaceAll("_", " ")} />
            <ModalDetailItem label="Status tagihan" value={statusLabel(requestStatus(detailTarget))} />
          </ModalDetailGrid>
        </ModalSection>
        {detailTarget.invoice?.nomor_invoice && <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900"><AlertDescription>Invoice {detailTarget.invoice.nomor_invoice} sudah terbit. Pembayaran dan validasi lanjutannya tersedia pada tab Daftar Invoice.</AlertDescription></Alert>}
      </>}
    </Modal>

    <Modal open={Boolean(proformaTarget)} onClose={() => setProformaTarget(null)} title="Siapkan draft proforma penyewaan" description="Billing menghitung pajak pada draft. Draft yang sama akan disahkan sebagai proforma setelah validasi Subkoordinator Keuangan dan Kepala Bagian Umum/VIP." bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setProformaTarget(null)}>Batal</Button><Button disabled={proformaMutation.isPending} onClick={() => proformaTarget && proformaMutation.mutate({ id: String(proformaTarget.id) })}>{proformaMutation.isPending ? "Menyimpan…" : "Simpan draft & ajukan validasi"}</Button></>}>
      {error && proformaTarget && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {proformaTarget && <ModalSection title="Ringkasan tagihan" description={`${proformaTarget.kontrak?.nama_kontrak ?? "Kontrak sewa"} · Termin ${proformaTarget.termin?.nomor_termin ?? "—"}`}>
        <ModalDetailGrid><ModalDetailItem label="Pelanggan" value={proformaTarget.kontrak?.nama_pelanggan_snapshot} /><ModalDetailItem label="Nilai netto" value={formatRupiah(Number(proformaTarget.nilai_netto_idr ?? 0))} /></ModalDetailGrid>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium"><span>Tarif PPN (%)</span><Input type="number" min="0" max="100" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} disabled={Number(proformaTarget.kontrak?.nilai_kontrak ?? 0) <= 50_000_000} /><span className="text-xs font-normal text-muted-foreground">{Number(proformaTarget.kontrak?.nilai_kontrak ?? 0) <= 50_000_000 ? "Tarif uang muka yang sudah diterima digunakan untuk pencocokan invoice." : "Pastikan tarif mengikuti dasar perpajakan yang berlaku."}</span></label><label className="grid gap-1.5 text-sm font-medium"><span>Catatan Billing (opsional)</span><Input value={billingNote} onChange={(event) => setBillingNote(event.target.value)} placeholder="Catatan untuk pemeriksa" /></label></div>
      </ModalSection>}
    </Modal>

    <Modal open={Boolean(issueTarget)} onClose={() => setIssueTarget(null)} title="Terbitkan invoice penyewaan" description="Invoice resmi diterbitkan setelah proforma disetujui pelanggan dan status Faktur Pajak dicatat." bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setIssueTarget(null)}>Batal</Button><Button disabled={issueMutation.isPending} onClick={() => issueTarget && issueMutation.mutate({ id: String(issueTarget.id) })}>{issueMutation.isPending ? "Menerbitkan…" : "Terbitkan invoice"}</Button></>}>
      {error && issueTarget && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {issueTarget && <ModalSection title="Tanggal invoice" description={`${issueTarget.kontrak?.nama_kontrak ?? "Kontrak sewa"} · ${issueTarget.kontrak?.nama_pelanggan_snapshot ?? "Pelanggan"}`}>
        <ModalDetailGrid><ModalDetailItem label="Nilai netto" value={formatRupiah(Number(issueTarget.nilai_netto_idr ?? 0))} /><ModalDetailItem label="Bruto termasuk PPN" value={formatRupiah(Number(issueTarget.bruto_idr ?? 0))} /><ModalDetailItem label="Faktur Pajak" value={String(issueTarget.status_faktur_pajak ?? "BELUM_DICATAT").replaceAll("_", " ")} /><ModalDetailItem label="Konfirmasi pelanggan" value="Sudah dicatat PJU Admin" /></ModalDetailGrid>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium"><span>Tanggal terbit *</span><Input type="date" value={tanggalTerbit} onChange={(event) => setTanggalTerbit(event.target.value)} /></label><label className="grid gap-1.5 text-sm font-medium"><span>Jatuh tempo</span><Input type="date" value={tanggalJatuhTempo} onChange={(event) => setTanggalJatuhTempo(event.target.value)} /></label></div>
        {Number(issueTarget.kontrak?.nilai_kontrak ?? 0) <= 50_000_000 && <Alert className="mt-4 border-sky-200 bg-sky-50 text-sky-950"><AlertDescription>Uang muka penuh akan dicocokkan otomatis ke invoice. Setelah terbit, invoice masuk antrean verifikasi PJU Admin lalu Manager Operasional PILT.</AlertDescription></Alert>}
      </ModalSection>}
    </Modal>
  </div>;
}
