"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Eye, FileCheck2, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table";
import { Modal } from "@/components/modal/Modal";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { InvoiceWorkflowBadge, InvoiceWorkflowProgress } from "@/components/invoice/InvoiceWorkflowStatus";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type Action = "correction" | "proforma" | "issue";
type TaxInvoiceChoice = "TERBIT" | "TIDAK_DIPERLUKAN";
const today = () => new Date().toISOString().slice(0, 10);

function uploadedDocumentUrl(path: string, inline = false) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  const url = `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
  return inline ? `${url}?inline=1` : url;
}

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function unwrap(value: unknown): Row {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object" && "data" in current; depth += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

function amount(value: unknown, currency: string) {
  if (currency !== "USD") return formatRupiah(value);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value ?? 0));
}

function dateLabel(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function DetailField({ label, value, wide = false }: { label: string; value: unknown; wide?: boolean }) {
  const text = String(value ?? "").trim();
  return <div className={wide ? "sm:col-span-2" : ""}>
    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
    <dd className={`mt-1 break-words text-sm ${text ? "text-foreground" : "text-amber-800"}`}>{text || "Belum tercatat"}</dd>
  </div>;
}

export function InvoiceRequestBillingQueue({ initialRequestId = "" }: { initialRequestId?: string }) {
  const [selectedId, setSelectedId] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [taxRate, setTaxRate] = useState("12");
  const [taxFx, setTaxFx] = useState("");
  const [taxFxDate, setTaxFxDate] = useState(today());
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [nsfp, setNsfp] = useState("");
  const [taxInvoiceChoice, setTaxInvoiceChoice] = useState<TaxInvoiceChoice>("TERBIT");
  const [taxInvoiceFile, setTaxInvoiceFile] = useState<File | null>(null);
  const [taxInvoiceReason, setTaxInvoiceReason] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialRequestId) setSelectedId(initialRequestId);
  }, [initialRequestId]);

  const listQuery = use_query({
    tag: "invoiceRequest",
    method: "billingQueue",
    params: {},
    queryFn: () => requestHrisApi("/api/keuangan/pengajuan-invoice?page=1&limit=100"),
  });
  const detailQuery = use_query({
    tag: "invoiceRequest",
    method: "billingDetail",
    params: { id: selectedId },
    enabled: Boolean(selectedId),
    queryFn: ({ id }) => requestHrisApi(`/api/keuangan/pengajuan-invoice/${encodeURIComponent(id)}`),
  });
  const rows = useMemo(() => rowsOf(listQuery.data), [listQuery.data]);
  const detail = unwrap(detailQuery.data);
  const currency = String(detail.mata_uang ?? "IDR");
  const jobs = Array.isArray(detail.job_list) ? detail.job_list as Row[] : [];
  const project = (detail.proyek ?? {}) as Row;
  const client = (project.client ?? {}) as Row;
  const contract = (project.kontrak ?? {}) as Row;
  const clientName = contract.nama_pelanggan_snapshot ?? client.nama ?? project.nama_client;
  const billingAddress = contract.alamat_snapshot ?? client.alamat_penagihan;
  const clientRegisteredAddress = client.alamat_npwp ?? client.alamat;
  const clientNpwp = contract.npwp_snapshot ?? client.npwp;
  const billingContact = contract.bagian_penagihan ?? client.contact_person;
  const supportDocuments = [
    { label: "Kontrak bertanda tangan", path: contract.file_kontrak },
    { label: "Notulen persetujuan", path: project.file_notulen },
    { label: "Berita Acara Serah Terima (BAST)", path: project.file_bast },
    { label: "Rencana Anggaran Biaya (RAB)", path: project.file_rab },
  ].filter((item) => Boolean(item.path));

  const mutation = use_mutation<unknown, Error, { action: Action; id: string }>( {
    tag: "invoiceRequest",
    method: "billingAction",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: (_data, { action: current }) => current === "correction" ? "Catatan perbaikan dikirim ke DPM." : current === "proforma" ? "Proforma berhasil diterbitkan." : "Invoice resmi berhasil diterbitkan.",
    mutationFn: async ({ action: current, id }) => {
      if (current === "correction") {
        if (!note.trim()) throw new Error("Catatan perbaikan wajib diisi.");
        return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/perbaikan`, { method: "POST", body: JSON.stringify({ catatan_billing: note.trim() }) });
      }
      if (current === "proforma") {
        const body: Row = { tarif_ppn: Number(taxRate), catatan_billing: note.trim() || undefined };
        if (currency === "USD") {
          if (!Number(taxFx) || Number(taxFx) <= 0 || !taxFxDate) throw new Error("Kurs pajak dan tanggal kurs wajib diisi untuk kontrak USD.");
          body.kurs_pajak = Number(taxFx);
          body.tanggal_kurs_pajak = taxFxDate;
        }
        return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/proforma`, { method: "POST", body: JSON.stringify(body) });
      }
      if (!issueDate) throw new Error("Tanggal terbit invoice wajib diisi.");
      const form = new FormData();
      form.append("tanggal_terbit", issueDate);
      if (dueDate) form.append("tanggal_jatuh_tempo", dueDate);
      form.append("status_faktur_pajak", taxInvoiceChoice);
      if (taxInvoiceChoice === "TERBIT") {
        if (!/^\d{17}$/.test(nsfp.trim())) throw new Error("NSFP wajib terdiri dari 17 digit angka.");
        if (!taxInvoiceFile) throw new Error("PDF Faktur Pajak wajib dilampirkan.");
        form.append("nsfp", nsfp.trim());
        form.append("file", taxInvoiceFile);
      } else {
        if (!taxInvoiceReason.trim()) throw new Error("Alasan Faktur Pajak tidak diperlukan wajib diisi.");
        form.append("alasan_faktur_tidak_diperlukan", taxInvoiceReason.trim());
      }
      return requestHrisApi(`/api/keuangan/pengajuan-invoice/${id}/terbitkan`, { method: "POST", body: form });
    },
    onSuccess: () => { setAction(null); setNote(""); setFormError(""); void detailQuery.refetch(); },
  });

  const openAction = (next: Action) => {
    setAction(next);
    setFormError("");
    setNote("");
    setTaxRate(String(detail.tarif_ppn ?? 12));
    setTaxFx(String(detail.kurs_pajak_snapshot ?? ""));
    setTaxFxDate(String(detail.tanggal_kurs_pajak ?? today()).slice(0, 10));
    setIssueDate(today());
    setDueDate("");
    setNsfp("");
    setTaxInvoiceChoice("TERBIT");
    setTaxInvoiceFile(null);
    setTaxInvoiceReason("");
  };

  const startMutation = () => {
    if (!selectedId || !action) return;
    setFormError("");
    mutation.mutate({ id: selectedId, action }, { onError: (error) => setFormError(error.message) });
  };

  const columns = [
    { key: "proyek", header: "Proyek / Kontrak", render: (row: Row) => <span className="font-medium">{row.proyek?.nama_proyek ?? row.proyek?.no_kontrak ?? "Proyek"}</span> },
    { key: "jobs", header: "Job", render: (row: Row) => <span>{(row.job_list ?? []).map((line: Row) => line.job?.nomor_job).filter(Boolean).join(", ") || "—"}</span> },
    { key: "total", header: "Netto", render: (row: Row) => <span className="whitespace-nowrap font-medium tabular-nums">{amount(row.total_netto_valas ?? row.nilai_netto_idr, String(row.mata_uang ?? "IDR"))}</span> },
    { key: "status", header: "Status", render: (row: Row) => <InvoiceWorkflowBadge status={String(row.status)} /> },
    { key: "aksi", header: "Aksi", render: (row: Row) => <Button size="sm" variant="outline" onClick={() => setSelectedId(String(row.id))}><Eye size={14} /> Tinjau</Button> },
  ];

  return (
    <>
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">Antrean pengajuan invoice Job</h2><p className="mt-1 text-sm text-muted-foreground">Pengajuan DPM masuk ke pemeriksaan Billing. Billing mencocokkan data dan menyiapkan draft proforma sebelum menerbitkan proforma, invoice, dan faktur resmi.</p></div>
          <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()} disabled={listQuery.isFetching}><RotateCcw size={14} className={listQuery.isFetching ? "animate-spin" : ""} /> Muat ulang</Button>
        </div>
        {listQuery.isError ? <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">Antrean Billing belum dapat dimuat. <button className="ml-2 underline" onClick={() => void listQuery.refetch()}>Coba lagi</button></div> : listQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat antrean…</p> : <DataTable rows={rows} rowKey={(row: Row) => String(row.id)} columns={columns} searchPlaceholder="Cari proyek, nomor kontrak, proforma, atau Job…" />}
      </section>

      <Modal
        open={Boolean(selectedId)}
        onClose={() => { if (!mutation.isPending) { setSelectedId(""); setAction(null); } }}
        title="Tinjau pengajuan invoice Job"
        description="Pastikan identitas kontrak, Job, termin, mata uang, dan nilai tagihan sesuai sebelum menerbitkan dokumen."
        size="xl"
        bodyClassName="space-y-4"
        footer={<>
          {!detailQuery.isLoading && !detailQuery.isError && detail.status === "DIAJUKAN" && <>
            <Button variant="outline" onClick={() => openAction("correction")} disabled={mutation.isPending}><RotateCcw size={15} /> Minta perbaikan</Button>
            <Button onClick={() => openAction("proforma")} disabled={mutation.isPending}><FileCheck2 size={15} /> Terbitkan proforma</Button>
          </>}
          {!detailQuery.isLoading && !detailQuery.isError && detail.status === "PROFORMA_TERBIT" && <Button onClick={() => openAction("issue")} disabled={mutation.isPending}><FileText size={15} /> Terbitkan invoice resmi</Button>}
          <Button variant="outline" onClick={() => { setSelectedId(""); setAction(null); }} disabled={mutation.isPending}>Tutup</Button>
        </>}
      >
        {detailQuery.isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Memuat detail pengajuan…</p> : detailQuery.isError ? <p className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">Detail pengajuan tidak dapat dimuat.</p> : <>
          <section className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b pb-3">
              <div><h3 className="font-semibold">Identitas proyek dan tagihan</h3><p className="mt-0.5 text-xs text-muted-foreground">Cocokkan order PILT, kontrak, klien, dan termin sebelum menerbitkan dokumen.</p></div>
              <InvoiceWorkflowBadge status={String(detail.status)} />
            </div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Nama proyek" value={project.nama_proyek} />
              <DetailField label="Nomor order PILT" value={project.nomor_order_pilt} />
              <DetailField label="Tahun proyek" value={project.tahun_fiscal} />
              <DetailField label="Nama klien" value={clientName} />
              <DetailField label="Nomor kontrak" value={contract.nomor_kontrak} />
              <DetailField label="Nama kontrak" value={contract.nama_kontrak} />
              <DetailField label="Termin yang ditagihkan" value={detail.termin?.nomor_termin ? `Termin ${detail.termin.nomor_termin} · ${detail.termin.persentase ?? 0}%` : null} />
              <DetailField label="Nilai termin (IDR)" value={detail.termin?.nilai_termin != null ? formatRupiah(detail.termin.nilai_termin) : null} />
              <DetailField label="Mata uang kontrak" value={currency === "USD" ? `USD · kurs kontrak ${formatRupiah(contract.kurs_kontrak)}/USD` : "Rupiah (IDR)"} />
              <DetailField label="Diajukan oleh" value={detail.pengaju?.nama} />
              <DetailField label="Tanggal pengajuan" value={dateLabel(detail.created_at)} />
            </dl>
          </section>

          <section className="rounded-xl border bg-card p-4">
            <div className="mb-3 border-b pb-3"><h3 className="font-semibold">Identitas penagihan klien</h3><p className="mt-0.5 text-xs text-muted-foreground">Data ini menjadi acuan penerima invoice dan faktur pajak.</p></div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Nama pada kontrak" value={clientName} />
              <DetailField label="NPWP" value={clientNpwp} />
              <DetailField label="Bagian / kontak penagihan" value={billingContact} />
              <DetailField label="Alamat penagihan" value={billingAddress} wide />
              <DetailField label="Alamat NPWP / terdaftar" value={clientRegisteredAddress} wide />
              <DetailField label="Telepon klien" value={client.telepon} />
            </dl>
            {(!billingAddress || !clientNpwp) && <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Sebagian data penagihan belum tercatat di kontrak atau Master Client. Lengkapi atau konfirmasikan kepada DPM sebelum invoice resmi diterbitkan.</p>}
          </section>

          <section className="rounded-xl border bg-card p-4">
            <div className="mb-3 border-b pb-3"><h3 className="font-semibold">Kontrak dan dokumen pendukung</h3><p className="mt-0.5 text-xs text-muted-foreground">Periksa nilai dan masa berlaku kontrak serta dokumen dasar penagihan.</p></div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Jenis kontrak" value={contract.jenis_kontrak} />
              <DetailField label="Nilai kontrak" value={contract.nilai_kontrak_idr != null ? amount(contract.nilai_kontrak_valas ?? contract.nilai_kontrak_idr, currency) : null} />
              <DetailField label="Tanggal kontrak" value={dateLabel(contract.tanggal_kontrak)} />
              <DetailField label="Masa berlaku" value={contract.tanggal_mulai || contract.tanggal_selesai ? `${dateLabel(contract.tanggal_mulai)} – ${dateLabel(contract.tanggal_selesai)}` : null} />
              <DetailField label="Kontrak induk / payung" value={contract.kontrak_induk?.nomor_kontrak ? `${contract.kontrak_induk.nomor_kontrak} · ${contract.kontrak_induk.nama_kontrak}` : "Tidak ada"} />
            </dl>
            <div className="mt-4 border-t pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lampiran proyek</p>
              {supportDocuments.length ? <div className="flex flex-wrap gap-2">{supportDocuments.map((document) => <a key={document.label} href={uploadedDocumentUrl(String(document.path))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium text-primary hover:bg-muted/50"><FileText size={15} />{document.label}<ArrowUpRight size={14} /></a>)}</div> : <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">Belum ada file kontrak, BAST, atau RAB yang dilampirkan pada proyek.</p>}
            </div>
          </section>

          <InvoiceWorkflowProgress status={String(detail.status)} invoiceStatus={String(detail.invoice?.status ?? "")} />
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b bg-muted/20 px-4 py-3"><h3 className="font-semibold">Job dan laporan hasil</h3><p className="mt-0.5 text-xs text-muted-foreground">Periksa ruang lingkup dan dokumen hasil yang mendukung tagihan setiap Job.</p></div>
            <div className="divide-y">
              {jobs.map((line) => {
                const job = (line.job ?? {}) as Row;
                const reports = Array.isArray(job.bukti_hasil_list) ? job.bukti_hasil_list as Row[] : [];
                const report = reports[0];
                const latestReview = Array.isArray(report?.review_list) ? report.review_list[0] as Row | undefined : undefined;
                const ros = Array.isArray(job.ro_list) ? job.ro_list as Row[] : [];
                return <article key={String(line.id)} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <div className="min-w-0">
                    <p className="font-medium">{job.nomor_job ?? "Job"} · {job.nama_job ?? "Nama Job belum diisi"}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">DPM pemilik: {job.unit_pemilik?.nama_unit ?? "Belum ditetapkan"}{ros.length ? ` · RO ${ros.map((ro) => ro.kode_ro).filter(Boolean).join(", ")}` : ""}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Kategori pekerjaan: {String(job.kategori_job ?? "Belum ditetapkan").replaceAll("_", " ")} · Keluaran: {jobOutputLabel(job.jenis_bukti_hasil)}</p>
                    <div className="mt-3 rounded-lg border bg-muted/20 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Laporan / dokumen hasil</p>
                          {report ? <><p className="mt-1 text-sm font-medium">{report.jenis_laporan} · {report.nomor_laporan}</p><p className="mt-0.5 text-xs text-muted-foreground">Versi {report.versi} · tanggal {dateLabel(report.tanggal_laporan)} · status {String(report.status ?? "Belum diketahui").replaceAll("_", " ")}</p><p className="mt-0.5 text-xs text-muted-foreground">Diunggah oleh {report.pengunggah?.nama ?? "Belum tercatat"}{latestReview ? ` · Pemeriksaan terakhir: ${String(latestReview.keputusan ?? "").replaceAll("_", " ")} oleh ${latestReview.reviewer?.nama ?? "Belum tercatat"}` : ""}</p></> : <p className="mt-1 text-sm text-amber-800">Belum ada laporan hasil yang terhubung ke Job ini.</p>}
                        </div>
                        {report?.status === "FINAL_VERIFIED" && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">Final verified</span>}
                      </div>
                      {report?.file_path && <a href={uploadedDocumentUrl(String(report.file_path), true)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">{report.jenis_laporan === "LHU" ? "Buka PDF LHU" : "Buka dokumen hasil"}<ArrowUpRight size={14} /></a>}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-4 py-3 text-left lg:min-w-44 lg:text-right"><p className="text-xs text-muted-foreground">Nilai netto Job</p><p className="mt-1 font-semibold tabular-nums">{amount(line.nilai_netto_valas ?? line.nilai_netto_idr, currency)}</p></div>
                </article>;
              })}
            </div>
            <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-3 text-sm"><span className="font-semibold">Total netto pengajuan</span><span className="font-semibold tabular-nums">{amount(detail.total_netto_valas ?? detail.nilai_netto_idr, currency)}</span></div>
          </section>
          {(detail.catatan_pemohon || detail.catatan_billing) && <div className="grid gap-2 sm:grid-cols-2">
            {detail.catatan_pemohon && <div className="rounded-md border bg-muted/20 px-3 py-2.5 text-sm"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Catatan DPM</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_pemohon}</p></div>}
            {detail.catatan_billing && <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950"><p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Catatan Billing</p><p className="mt-1 whitespace-pre-wrap">{detail.catatan_billing}</p></div>}
          </div>}
          {detail.status === "PROFORMA_TERBIT" && <section className="rounded-lg border border-sky-200 bg-sky-50 p-3 sm:p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 font-semibold text-sky-950"><FileText size={16} /> Proforma</div><span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-sky-900">{detail.nomor_proforma}</span></div><dl className="mt-3 grid gap-2 sm:grid-cols-3"><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">DPP</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.dpp_valas ?? detail.dpp_idr, currency)}</dd></div><div className="rounded-md bg-white/70 px-3 py-2"><dt className="text-xs text-sky-800">PPN</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.ppn_valas ?? detail.ppn_idr, currency)}</dd></div><div className="rounded-md bg-white/90 px-3 py-2"><dt className="text-xs text-sky-800">Total tagihan</dt><dd className="mt-0.5 font-semibold text-sky-950">{amount(detail.bruto_valas ?? detail.bruto_idr, currency)}</dd></div></dl>{currency === "USD" && <p className="mt-2 text-xs text-sky-800">Kurs pajak {detail.kurs_pajak_snapshot} pada {String(detail.tanggal_kurs_pajak ?? "").slice(0, 10)}. Snapshot ini dipakai pada invoice resmi.</p>}</section>}
          {detail.status === "INVOICE_TERBIT" && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"><div className="flex items-center gap-2 font-medium"><Check size={16} /> Invoice {detail.invoice?.nomor_invoice ?? "resmi sudah diterbitkan"}</div><div className="mt-3 grid gap-2 border-t border-emerald-200 pt-3 sm:grid-cols-2"><div><p className="text-xs text-emerald-800">Status Faktur Pajak</p><p className="mt-0.5 font-medium">{detail.invoice?.status_faktur_pajak === "TERBIT" ? "Terbit" : detail.invoice?.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? "Tidak diperlukan" : "Belum dicatat"}</p></div>{detail.invoice?.nsfp && <div><p className="text-xs text-emerald-800">NSFP</p><p className="mt-0.5 font-medium tabular-nums">{detail.invoice.nsfp}</p></div>}{detail.invoice?.file_faktur_pajak && <a href={uploadedDocumentUrl(String(detail.invoice.file_faktur_pajak))} target="_blank" rel="noreferrer" className="font-medium text-emerald-800 underline underline-offset-2">Lihat PDF Faktur Pajak</a>}{detail.invoice?.alasan_faktur_tidak_diperlukan && <div className="sm:col-span-2"><p className="text-xs text-emerald-800">Alasan</p><p className="mt-0.5 whitespace-pre-wrap">{detail.invoice.alasan_faktur_tidak_diperlukan}</p></div>}</div></div>}
        </>}
      </Modal>

      <Modal open={Boolean(action)} onClose={() => !mutation.isPending && setAction(null)} title={action === "correction" ? "Minta perbaikan pengajuan" : action === "proforma" ? "Terbitkan proforma" : "Terbitkan invoice resmi"} description={action === "correction" ? "Tuliskan hal yang perlu diperbaiki oleh DPM." : action === "proforma" ? "Tinjau penghitungan pajak. Untuk kontrak USD, isi kurs pajak dan tanggal kurs yang menjadi dasar dokumen." : "Lengkapi tanggal terbit dan data faktur sebelum menerbitkan invoice resmi."} size="md" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setAction(null)}>Batal</Button><Button disabled={mutation.isPending} onClick={startMutation}>{mutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : action === "correction" ? <RotateCcw size={15} /> : <FileCheck2 size={15} />} {action === "correction" ? "Kirim catatan" : action === "proforma" ? "Terbitkan proforma" : "Terbitkan invoice"}</Button></>}>
        {action === "correction" && <label className="grid gap-1.5 text-sm">Catatan perbaikan *<textarea className="min-h-28 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Jelaskan data yang harus diperbaiki oleh DPM" /></label>}
        {action === "proforma" && <>
          <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm">Tarif PPN (%)<Input type="number" min="0" max="100" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label>{currency === "USD" && <label className="grid gap-1.5 text-sm">Kurs pajak (IDR/USD) *<Input type="number" min="0" step="0.00000001" value={taxFx} onChange={(event) => setTaxFx(event.target.value)} placeholder="Contoh: 15800" /></label>}</div>
          {currency === "USD" && <label className="grid gap-1.5 text-sm">Tanggal kurs pajak *<Input type="date" value={taxFxDate} onChange={(event) => setTaxFxDate(event.target.value)} /></label>}
          <label className="grid gap-1.5 text-sm">Catatan Billing<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan internal/untuk DPM (opsional)" /></label>
        </>}
        {action === "issue" && <>
          <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm">Tanggal terbit *<Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label><label className="grid gap-1.5 text-sm">Jatuh tempo<Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label></div>
          <fieldset className="space-y-2"><legend className="mb-2 text-sm font-medium">Status Faktur Pajak *</legend>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${taxInvoiceChoice === "TERBIT" ? "border-primary bg-primary/5" : "border-border"}`}><input type="radio" name="status-faktur-pajak" value="TERBIT" checked={taxInvoiceChoice === "TERBIT"} onChange={() => { setTaxInvoiceChoice("TERBIT"); setTaxInvoiceReason(""); }} className="mt-1" /><span><span className="block text-sm font-medium">Faktur Pajak diterbitkan</span><span className="mt-0.5 block text-xs text-muted-foreground">Masukkan NSFP dan arsipkan PDF Faktur Pajak bersama invoice.</span></span></label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${taxInvoiceChoice === "TIDAK_DIPERLUKAN" ? "border-amber-300 bg-amber-50" : "border-border"}`}><input type="radio" name="status-faktur-pajak" value="TIDAK_DIPERLUKAN" checked={taxInvoiceChoice === "TIDAK_DIPERLUKAN"} onChange={() => { setTaxInvoiceChoice("TIDAK_DIPERLUKAN"); setNsfp(""); setTaxInvoiceFile(null); }} className="mt-1" /><span><span className="block text-sm font-medium">Faktur Pajak tidak diperlukan</span><span className="mt-0.5 block text-xs text-muted-foreground">Pilih hanya jika memang ada dasar pengecualian; alasannya dicatat.</span></span></label>
          </fieldset>
          {taxInvoiceChoice === "TERBIT" ? <>
            <label className="grid gap-1.5 text-sm">NSFP *<Input inputMode="numeric" maxLength={17} value={nsfp} onChange={(event) => setNsfp(event.target.value.replace(/\D/g, ""))} placeholder="17 digit angka" /><span className="text-xs text-muted-foreground">Nomor Seri Faktur Pajak, 17 digit.</span></label>
            <DocumentUploadField label="Faktur Pajak (PDF) *" accept=".pdf" value={taxInvoiceFile} onChange={setTaxInvoiceFile} />
          </> : <label className="grid gap-1.5 text-sm">Alasan tidak menerbitkan Faktur Pajak *<textarea className="min-h-24 rounded-md border border-input bg-background px-3 py-2" maxLength={500} value={taxInvoiceReason} onChange={(event) => setTaxInvoiceReason(event.target.value)} placeholder="Tuliskan alasan dan dasar pengecualian" /></label>}
        </>}
        {(formError || mutation.isError) && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{formError || mutation.error?.message || "Aksi gagal."}</p>}
      </Modal>
    </>
  );
}
