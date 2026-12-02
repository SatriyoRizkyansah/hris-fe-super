"use client";

import { useEffect, useMemo, useState } from "react";
import { FilePlus2, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal } from "@/components/modal/Modal";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { bodyData, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type Props = { projectId: string };

function unwrap<T>(value: unknown): T | null {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object" && "data" in current; index += 1) current = current.data;
  return (current ?? null) as T | null;
}

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function currency(value: unknown, mataUang: string) {
  const amount = Number(value ?? 0);
  if (mataUang !== "USD") return formatRupiah(amount);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

const statusLabel: Record<string, string> = {
  DIAJUKAN: "Menunggu pemeriksaan Billing",
  PERLU_PERBAIKAN: "Perlu diperbaiki DPM",
  PROFORMA_TERBIT: "Proforma terbit",
  INVOICE_TERBIT: "Invoice resmi terbit",
  DIBATALKAN: "Dibatalkan",
};

export function ProjectInvoiceRequestSection({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [terminId, setTerminId] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const optionsQuery = use_query({
    tag: "invoiceRequest",
    method: "projectOptions",
    params: { projectId },
    enabled: Boolean(projectId),
    queryFn: ({ projectId: id }) => requestHrisApi(`/api/keuangan/pengajuan-invoice/proyek/${id}/options`),
  });
  const historyQuery = use_query({
    tag: "invoiceRequest",
    method: "projectList",
    params: { projectId },
    enabled: Boolean(projectId),
    queryFn: ({ projectId: id }) => requestHrisApi(`/api/keuangan/pengajuan-invoice?proyek_id=${encodeURIComponent(id)}&page=1&limit=50`),
  });
  const options = unwrap<Row>(optionsQuery.data) ?? {};
  const project = (options.proyek ?? {}) as Row;
  const terms = Array.isArray(options.termin_list) ? options.termin_list as Row[] : [];
  const jobs = Array.isArray(options.job_list) ? options.job_list as Row[] : [];
  const history = rowsOf(historyQuery.data);
  const mataUang = String(project.mata_uang ?? "IDR");
  const kurs = mataUang === "USD" ? Number(project.kurs_kontrak ?? 0) : 1;
  const eligibleTerms = terms.filter((term) => term.dapat_diajukan && Number(term.sisa_kuota_idr ?? 0) > 0);
  const selectedTerm = terms.find((term) => String(term.id) === terminId) ?? eligibleTerms[0];
  const totalAmount = useMemo(() => Object.values(amounts).reduce((sum, value) => sum + (Number(value) || 0), 0), [amounts]);
  const selectedJobs = jobs.filter((job) => Number(job.sisa_dapat_ditagihkan_idr ?? 0) > 0);
  const termRemainingValas = Number(selectedTerm?.sisa_kuota_idr ?? 0) / (kurs || 1);
  const exceedsJob = selectedJobs.some((job) => (Number(amounts[String(job.id)] ?? 0) || 0) > Number(job.sisa_dapat_ditagihkan_idr ?? 0) / (kurs || 1) + 0.001);
  const exceedsTerm = totalAmount > termRemainingValas + 0.001;

  useEffect(() => {
    if (!terminId && eligibleTerms.length) setTerminId(String(eligibleTerms[0].id));
  }, [eligibleTerms, terminId]);

  const submitMutation = use_mutation<unknown, Error, void>({
    tag: "invoiceRequest",
    method: "submit",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: "Pengajuan invoice Job berhasil dikirim ke Billing.",
    mutationFn: async () => {
      if (!selectedTerm) throw new Error("Pilih termin yang masih memiliki kuota.");
      if (exceedsJob || exceedsTerm) throw new Error("Nilai pengajuan melebihi sisa alokasi Job atau kuota termin.");
      const job_list = selectedJobs
        .map((job) => ({ job_proyek_id: String(job.id), nilai_netto: Number(amounts[String(job.id)] ?? 0) || 0 }))
        .filter((line) => line.nilai_netto > 0);
      if (!job_list.length) throw new Error("Isi nilai netto minimal untuk satu Job.");
      return requestHrisApi("/api/keuangan/pengajuan-invoice", {
        method: "POST",
        body: JSON.stringify({ proyek_id: projectId, termin_id: String(selectedTerm.id), job_list, catatan_pemohon: note.trim() || undefined }),
      });
    },
    onSuccess: () => {
      setOpen(false);
      setAmounts({});
      setNote("");
    },
  });

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-5 py-4">
        <div>
          <h2 className="font-semibold">Pengajuan invoice per Job</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ajukan tagihan untuk Job yang sudah selesai. Billing memeriksa data, menerbitkan proforma, lalu invoice resmi.</p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={optionsQuery.isLoading || optionsQuery.isError || !jobs.length || !eligibleTerms.length}>
          <FilePlus2 size={16} /> Ajukan invoice
        </Button>
      </div>
      {optionsQuery.isError ? (
        <EmptyData className="min-h-0 border-0 p-5 [&_.empty-pyramid]:hidden" label="Pilihan Job dan termin belum dapat dimuat." action={<Button size="sm" variant="outline" onClick={() => void optionsQuery.refetch()}>Coba lagi</Button>} />
      ) : historyQuery.isLoading ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Memuat riwayat pengajuan invoice…</p>
      ) : history.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Belum ada pengajuan invoice untuk proyek ini.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Tanggal / Proforma</th><th className="px-4 py-3">Job</th><th className="px-4 py-3">Termin</th><th className="px-4 py-3">Nilai netto</th><th className="px-4 py-3">Proses</th></tr></thead>
            <tbody className="divide-y">
              {history.map((request) => {
                const requestJobs = Array.isArray(request.job_list) ? request.job_list as Row[] : [];
                const names = requestJobs.map((line) => `${line.job?.nomor_job ?? "Job"} · ${line.job?.nama_job ?? ""}`).join(", ");
                const value = request.mata_uang === "USD" ? request.total_netto_valas : request.nilai_netto_idr;
                const invoice = request.invoice as Row | undefined;
                return <tr key={String(request.id)}><td className="px-4 py-3"><div>{new Date(String(request.created_at)).toLocaleDateString("id-ID")}</div><div className="text-xs text-muted-foreground">{String(request.nomor_proforma ?? invoice?.nomor_invoice ?? "Belum diterbitkan")}</div></td><td className="max-w-[360px] px-4 py-3"><span className="line-clamp-2">{names || "—"}</span></td><td className="px-4 py-3">Termin {String(request.termin?.nomor_termin ?? "—")}</td><td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">{currency(value, String(request.mata_uang ?? "IDR"))}</td><td className="px-4 py-3"><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{statusLabel[String(request.status)] ?? String(request.status)}</span>{request.catatan_billing && <div className="mt-1 max-w-56 text-xs text-amber-800">{String(request.catatan_billing)}</div>}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Ajukan invoice Job"
        description="Pilih termin dan isi nilai netto yang ditagihkan dari tiap Job. Nilai dibatasi oleh sisa alokasi Job dan kuota termin."
        size="xl"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Batal</Button><Button disabled={submitMutation.isPending || !selectedTerm || !totalAmount || exceedsJob || exceedsTerm} onClick={() => submitMutation.mutate()}>{submitMutation.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} Kirim ke Billing</Button></>}
      >
        <div className="rounded-lg border bg-muted/20 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Kontrak / klien</p><p className="mt-1 font-medium">{String(project.no_kontrak ?? "—")} · {String(project.nama_client ?? "Klien belum tercatat")}</p></div>
            <div><p className="text-xs text-muted-foreground">Mata uang kontrak</p><p className="mt-1 font-medium">{mataUang}{mataUang === "USD" ? ` · kurs kontrak ${formatRupiah(kurs)}/USD` : ""}</p></div>
          </div>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">Termin kontrak *
          <select className="h-10 rounded-md border border-input bg-background px-3 font-normal" value={String(selectedTerm?.id ?? "")} onChange={(event) => setTerminId(event.target.value)}>
            <option value="">Pilih termin</option>
            {terms.map((term) => <option key={String(term.id)} value={String(term.id)} disabled={!term.dapat_diajukan || Number(term.sisa_kuota_idr ?? 0) <= 0}>Termin {String(term.nomor_termin)} · sisa {formatRupiah(term.sisa_kuota_idr)}{!term.dapat_diajukan ? " · menunggu termin sebelumnya" : ""}</option>)}
          </select>
        </label>
        <div className="rounded-lg border">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b bg-muted/30 px-4 py-3">
            <div><h3 className="font-semibold">Alokasi invoice per Job</h3><p className="text-xs text-muted-foreground">Isi nominal netto per Job; Billing menerbitkan invoice berdasarkan rincian ini.</p></div>
            <div className="text-right text-xs text-muted-foreground">Sisa kuota termin <div className="font-semibold text-foreground">{currency(termRemainingValas, mataUang)}</div></div>
          </div>
          <div className="divide-y">
            {selectedJobs.map((job) => {
              const id = String(job.id);
              const max = Number(job.sisa_dapat_ditagihkan_idr ?? 0) / (kurs || 1);
              const amount = Number(amounts[id] ?? 0) || 0;
              const percent = max > 0 ? (amount / max) * 100 : 0;
              return <div key={id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)] sm:items-center">
                <div className="min-w-0"><p className="font-medium">{String(job.nomor_job)} · {String(job.nama_job ?? "Job")}</p><p className="mt-0.5 text-xs text-muted-foreground">{String(job.dpm?.nama_unit ?? "DPM belum tercatat")} · Sisa dapat ditagihkan {currency(max, mataUang)}</p><p className="mt-1 text-xs text-emerald-700">Alokasi {currency(Number(job.nilai_alokasi_idr ?? 0) / (kurs || 1), mataUang)} · Sudah diajukan {currency(Number(job.sudah_diajukan_idr ?? 0) / (kurs || 1), mataUang)}</p></div>
                <label className="grid gap-1 text-sm">Netto invoice dari Job ini
                  <Input type="number" min="0" max={max} step={mataUang === "USD" ? "0.01" : "1"} placeholder={mataUang === "USD" ? "0.00" : "0"} value={amounts[id] ?? ""} onChange={(event) => setAmounts((current) => ({ ...current, [id]: event.target.value }))} />
                  <span className={`text-xs ${amount > max ? "text-destructive" : "text-muted-foreground"}`}>{percent.toFixed(2)}% dari sisa yang dapat ditagihkan · Maks. {currency(max, mataUang)}{mataUang === "USD" ? ` (≈ ${formatRupiah(max * kurs)})` : ""}</span>
                </label>
              </div>;
            })}
            {!selectedJobs.length && <p className="p-4 text-sm text-muted-foreground">Semua Job belum memiliki sisa alokasi untuk ditagihkan.</p>}
          </div>
          <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 ${exceedsJob || exceedsTerm ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}>
            <span className="text-sm">Total netto pengajuan</span><div className="text-right"><strong className="tabular-nums">{currency(totalAmount, mataUang)}</strong><p className="text-xs">Setara {formatRupiah(totalAmount * (kurs || 1))}{exceedsTerm ? ` · melebihi sisa termin ${currency(termRemainingValas, mataUang)}` : ""}</p></div>
          </div>
        </div>
        {mataUang === "USD" && <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">Pengajuan menggunakan USD sesuai kontrak. Billing menetapkan kurs pajak dan tanggal kurs saat memeriksa proforma; nilai kurs tersebut disimpan sebagai snapshot invoice.</div>}
        <label className="grid gap-1 text-sm">Catatan untuk Billing<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan atau konteks tagihan (opsional)" /></label>
        {submitMutation.isError && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submitMutation.error.message}</p>}
      </Modal>
    </section>
  );
}
