"use client";

import { useMemo, useState } from "react";
import { FileCheck2, FileText, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;

function unwrap(value: unknown): Row {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object" && current.data && typeof current.data === "object"; index += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

const labels: Record<string, string> = {
  DIAJUKAN: "Menunggu validasi proforma",
  PERLU_PERBAIKAN: "Perlu perbaikan PJU Admin",
  PROFORMA_TERBIT: "Proforma diterbitkan · menunggu invoice akhir",
  INVOICE_TERBIT: "Invoice akhir terbit · uang muka direkonsiliasi",
  DIBATALKAN: "Pengajuan dibatalkan",
};

export function RetailInvoiceRequestWorkflow({ job, role, onChanged }: { job: Row; role: string; onChanged: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const isJlt = job.mengikuti_flow_jlt === true;
  const requests = useMemo(() => Array.isArray(job.pengajuan_invoice_list) ? job.pengajuan_invoice_list as Row[] : [], [job.pengajuan_invoice_list]);
  const latest = requests[0] ?? null;
  const canSubmit = ["superadmin", "pju_admin"].includes(role);
  const mayRequest = isJlt && canSubmit && job.status === "SIAP_DITAGIH" && !job.invoice && (!latest || ["PERLU_PERBAIKAN", "DIBATALKAN"].includes(String(latest.status)));
  const isResubmit = latest?.status === "PERLU_PERBAIKAN";

  const mutation = use_mutation<unknown, Error, void>({
    tag: "invoiceRequest",
    method: "submitRetailProformaRequest",
    invalidateKeys: [apiQueryKeys.resource("retail"), apiQueryKeys.resource("invoiceRequest")],
    successMessage: isResubmit ? "Perbaikan pengajuan proforma dikirim untuk validasi." : "Pengajuan proforma Retail dikirim untuk validasi berjenjang.",
    mutationFn: async () => requestHrisApi(
      isResubmit
        ? `/api/keuangan/pengajuan-invoice-retail/${encodeURIComponent(String(latest.id))}/kirim-ulang`
        : `/api/keuangan/pengajuan-invoice-retail/job/${encodeURIComponent(String(job.id))}`,
      { method: "POST", body: JSON.stringify({ catatan_pemohon: note.trim() || undefined }) },
    ),
    onSuccess: async () => {
      setOpen(false);
      setNote("");
      setError("");
      await onChanged();
    },
    onError: (cause) => setError(apiErrorMessage(cause)),
  });

  if (!isJlt) return null;

  const status = String(latest?.status ?? "");
  const statusTone = status === "INVOICE_TERBIT" ? "ok" : status === "PERLU_PERBAIKAN" ? "danger" : status ? "warn" : "neutral";
  const advances = Array.isArray(job.pembayaran_dimuka) ? job.pembayaran_dimuka.filter((row: Row) => row.status === "TERCATAT") : [];
  const paidGross = advances.reduce((sum: number, row: Row) => sum + Number(row.nominal_bruto ?? 0), 0);

  return (
    <>
      <section className="rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-semibold"><FileText size={17} /> Pengajuan proforma dan invoice akhir</div>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Setelah {jobOutputLabel(inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil)} final, PJU Admin mengajukan tagihan untuk validasi berjenjang. Billing menyiapkan draft pajak; persetujuan terakhir otomatis mengesahkan draft yang sama sebagai proforma.</p>
          </div>
          {status && <StatusBadge status={statusTone}>{labels[status] ?? status.replaceAll("_", " ")}</StatusBadge>}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Hasil teknis</p><p className="mt-1 text-sm font-medium">{jobOutputLabel(inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil)} · {job.bukti_hasil_list?.[0]?.status === "FINAL_VERIFIED" ? "Final verified" : "Belum final"}</p></div>
          <div className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Pembayaran dimuka tercatat</p><p className="mt-1 text-sm font-medium tabular-nums">{formatRupiah(paidGross)}</p></div>
          <div className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Nilai layanan (netto)</p><p className="mt-1 text-sm font-medium tabular-nums">{formatRupiah(job.nilai_layanan)}</p></div>
        </div>

        {latest?.catatan_billing && status === "PERLU_PERBAIKAN" && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"><p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Catatan Billing</p><p className="mt-1 whitespace-pre-wrap">{latest.catatan_billing}</p></div>}
        {latest?.nomor_proforma && <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">Proforma {latest.nomor_proforma}</span><span className="tabular-nums">Total {formatRupiah(latest.bruto_idr)}</span></div><p className="mt-1 text-xs text-sky-800">Pembayaran dimuka akan dicocokkan oleh Billing sebelum invoice akhir diterbitkan.</p></div>}
        {latest?.invoice?.nomor_invoice && <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">Invoice akhir <span className="font-semibold">{latest.invoice.nomor_invoice}</span> sudah terbit. Tahap berikutnya PILT mencatat serah terima laporan kepada pelanggan.</div>}
        {!latest && job.status !== "SIAP_DITAGIH" && <p className="mt-3 text-sm text-muted-foreground">Pengajuan terbuka setelah dokumen hasil Job final dan pembayaran dimuka lunas.</p>}

        {mayRequest && <div className="mt-4 flex justify-end"><Button onClick={() => { setNote(""); setError(""); setOpen(true); }}><FileCheck2 size={15} /> {isResubmit ? "Kirim ulang untuk validasi" : "Ajukan untuk validasi"}</Button></div>}
        {latest && status === "DIAJUKAN" && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Pengajuan sedang divalidasi berurutan oleh Penguji, Subkoordinator Keuangan, dan Kepala Bagian Umum. Setelah disetujui, sistem otomatis mengesahkan draft Billing sebagai proforma.</p>}
      </section>

      <Modal
        open={open}
        onClose={() => !mutation.isPending && setOpen(false)}
        title={isResubmit ? "Kirim ulang pengajuan tagihan" : "Ajukan tagihan untuk validasi"}
        description="PJU Admin mengajukan nilai layanan setelah hasil final. Penguji, Subkoordinator Keuangan, dan Kepala Bagian Umum memvalidasi; persetujuan terakhir mengesahkan draft pajak Billing sebagai proforma."
        size="md"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setOpen(false)} disabled={mutation.isPending}>Batal</Button><Button disabled={mutation.isPending} onClick={() => { setError(""); mutation.mutate(undefined); }}>{mutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : isResubmit ? <RotateCcw size={15} /> : <FileCheck2 size={15} />}{isResubmit ? "Kirim ulang untuk validasi" : "Ajukan untuk validasi"}</Button></>}
      >
        <div className="rounded-lg border bg-muted/20 p-3 text-sm"><p className="text-muted-foreground">KJL {job.nomor_order_pilt ?? job.nomor_job} · {job.nama_pelanggan}</p><p className="mt-1 font-semibold">Nilai netto {formatRupiah(job.nilai_layanan)}</p><p className="mt-1 text-xs text-muted-foreground">Uang muka tercatat {formatRupiah(paidGross)} (bruto).</p></div>
        <label className="grid gap-1.5 text-sm">Catatan untuk Billing (opsional)<textarea className="min-h-24 rounded-md border border-input bg-background px-3 py-2" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan ruang lingkup atau kelengkapan penagihan" /></label>
        {(error || mutation.isError) && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error || apiErrorMessage(mutation.error)}</p>}
      </Modal>
    </>
  );
}
