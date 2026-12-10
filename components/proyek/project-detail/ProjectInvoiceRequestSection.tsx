"use client";

import { useEffect, useMemo, useState } from "react";
import { FilePlus2, LoaderCircle, PencilLine, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal } from "@/components/modal/Modal";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { InvoiceWorkflowBadge } from "@/components/invoice/InvoiceWorkflowStatus";
import { jobOutputLabel } from "@/lib/pengujian/job-workflow";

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

export function ProjectInvoiceRequestSection({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<Row | null>(null);
  const [terminId, setTerminId] = useState("");
  const [jobId, setJobId] = useState("");
  const [amount, setAmount] = useState("");
  const [amountPercent, setAmountPercent] = useState("");
  const [amountMode, setAmountMode] = useState<"AMOUNT" | "PERCENT">("AMOUNT");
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
  const usesJobTermAllocation = Boolean(project.pakai_alokasi_job_termin);
  const upfront = Boolean(project.wajib_bayar_dimuka);
  const hasFinalResult = (job: Row) => {
    if (upfront || !usesJobTermAllocation) return true;
    const expected = job.jenis_bukti_hasil ?? null;
    return Boolean(expected && job.bukti_hasil_status === "FINAL_VERIFIED" && job.bukti_hasil_jenis_terakhir === expected && job.status_pelaksanaan === "SELESAI_TEKNIS");
  };
  const eligibleTerms = terms.filter((term) => term.dapat_diajukan
    && Number(term.sisa_kuota_idr ?? 0) > 0
    && (!usesJobTermAllocation || jobs.some((job) => hasFinalResult(job) && (job.termin_alokasi_list as Row[] | undefined)?.some((allocation) =>
      String(allocation.termin_id) === String(term.id) && Number(allocation.sisa_dapat_ditagihkan_idr ?? 0) > 0,
    ))));
  const correctionTermId = editingRequest
    ? String(editingRequest.termin_id ?? editingRequest.termin?.id ?? "")
    : "";
  const selectedTerm = editingRequest
    ? terms.find((term) => String(term.id) === correctionTermId)
    : terms.find((term) => String(term.id) === terminId) ?? eligibleTerms[0];
  const eligibleJobs = useMemo(() => jobs.filter((job) => {
    if (usesJobTermAllocation) {
      const allocation = (job.termin_alokasi_list as Row[] | undefined)?.find((item) => String(item.termin_id) === String(selectedTerm?.id));
      return hasFinalResult(job) && Number(allocation?.sisa_dapat_ditagihkan_idr ?? 0) > 0;
    }
    return Number(job.sisa_dapat_ditagihkan_idr ?? 0) > 0;
  }), [jobs, upfront, usesJobTermAllocation, selectedTerm?.id]);
  const selectedJob = eligibleJobs.find((job) => String(job.id) === jobId) ?? (editingRequest ? undefined : eligibleJobs[0]);
  const termRemainingValas = Number(selectedTerm?.sisa_kuota_idr ?? 0) / (kurs || 1);
  const jobRemainingValas = Number(selectedJob?.sisa_dapat_ditagihkan_idr ?? 0) / (kurs || 1);
  const jobAllocationValas = Number(selectedJob?.nilai_alokasi_idr ?? 0) / (kurs || 1);
  const selectedJobTermAllocation = (selectedJob?.termin_alokasi_list as Row[] | undefined)?.find((item) => String(item.termin_id) === String(selectedTerm?.id));
  const jobTermRemainingValas = selectedJobTermAllocation
    ? Number(selectedJobTermAllocation.sisa_dapat_ditagihkan_idr ?? 0) / (kurs || 1)
    : Number.POSITIVE_INFINITY;
  const roundCurrency = (value: number) => mataUang === "USD" ? Math.round((value + Number.EPSILON) * 100) / 100 : Math.round(value);
  const totalAmount = upfront
    ? roundCurrency(jobRemainingValas)
    : roundCurrency(amountMode === "PERCENT"
      ? jobAllocationValas * (Number(amountPercent) || 0) / 100
      : Number(amount) || 0);
  const amountAsJobPercent = jobAllocationValas > 0 ? totalAmount / jobAllocationValas * 100 : 0;
  const maxAmount = Math.min(jobRemainingValas, termRemainingValas, jobTermRemainingValas);
  const maxPercent = jobAllocationValas > 0 ? Math.min(100, maxAmount / jobAllocationValas * 100) : 0;
  const exceedsJob = totalAmount > jobRemainingValas + 0.001;
  const exceedsTerm = totalAmount > termRemainingValas + 0.001;
  const exceedsJobTerm = usesJobTermAllocation && totalAmount > jobTermRemainingValas + 0.001;
  const exceedsAnyLimit = exceedsJob || exceedsTerm || exceedsJobTerm;

  function changeAmountMode(nextMode: "AMOUNT" | "PERCENT") {
    if (nextMode === amountMode) return;
    if (nextMode === "PERCENT") {
      setAmountPercent(jobAllocationValas > 0 ? String(Number(((Number(amount) || 0) / jobAllocationValas * 100).toFixed(2))) : "");
    } else {
      setAmount(String(totalAmount || ""));
    }
    setAmountMode(nextMode);
  }

  useEffect(() => {
    if (!terminId && eligibleTerms.length) setTerminId(String(eligibleTerms[0].id));
  }, [eligibleTerms, terminId]);

  useEffect(() => {
    if (editingRequest) return;
    if (!eligibleJobs.length) {
      if (jobId) setJobId("");
      return;
    }
    if (!eligibleJobs.some((job) => String(job.id) === jobId)) setJobId(String(eligibleJobs[0].id));
  }, [eligibleJobs, jobId, editingRequest]);

  const submitMutation = use_mutation<unknown, Error, { requestId: string | null }>({
    tag: "invoiceRequest",
    method: "submit-or-resubmit",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: (_data, variables) => variables.requestId
      ? "Perbaikan pengajuan invoice berhasil dikirim ulang ke Billing."
      : "Pengajuan invoice Job berhasil dikirim ke Billing.",
    mutationFn: async ({ requestId }) => {
      if (!selectedTerm) throw new Error("Pilih termin yang masih memiliki kuota.");
      if (!selectedJob) throw new Error("Pilih Job yang masih memiliki alokasi untuk ditagihkan.");
      if (exceedsJob || exceedsTerm || exceedsJobTerm) throw new Error("Nilai pengajuan melebihi sisa alokasi Job, porsi Job pada termin, atau kuota termin.");
      if (totalAmount <= 0) throw new Error("Isi nilai netto invoice lebih dari nol.");
      const job_list = [{ job_proyek_id: String(selectedJob.id), nilai_netto: totalAmount }];
      return requestHrisApi(requestId
        ? `/api/keuangan/pengajuan-invoice/${encodeURIComponent(requestId)}/kirim-ulang`
        : "/api/keuangan/pengajuan-invoice", {
        method: requestId ? "PUT" : "POST",
        body: JSON.stringify({ proyek_id: projectId, termin_id: String(selectedTerm.id), job_list, catatan_pemohon: note.trim() || undefined }),
      });
    },
    onSuccess: () => {
      setOpen(false);
      setEditingRequest(null);
      setAmount("");
      setAmountPercent("");
      setJobId("");
      setNote("");
    },
  });

  function openNewRequest() {
    setEditingRequest(null);
    setTerminId(String(eligibleTerms[0]?.id ?? ""));
    setJobId("");
    setAmount("");
    setAmountPercent("");
    setAmountMode("AMOUNT");
    setNote("");
    setOpen(true);
  }

  function openCorrection(request: Row) {
    const line = Array.isArray(request.job_list) ? request.job_list[0] as Row | undefined : undefined;
    const requestAmount = Number(line?.nilai_netto_valas ?? (mataUang === "USD"
      ? request.total_netto_valas
      : request.nilai_netto_idr));
    const jobId = String(line?.job_proyek_id ?? line?.job?.id ?? "");
    const job = jobs.find((item) => String(item.id) === jobId);
    const allocation = Number(job?.nilai_alokasi_idr ?? 0) / (kurs || 1);
    setEditingRequest(request);
    setTerminId(String(request.termin_id ?? request.termin?.id ?? ""));
    setJobId(jobId);
    setAmount(String(requestAmount || ""));
    setAmountPercent(allocation > 0 ? String(Number((requestAmount / allocation * 100).toFixed(2))) : "");
    setAmountMode("AMOUNT");
    setNote(String(request.catatan_pemohon ?? ""));
    setOpen(true);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-5 py-4">
        <div>
          <h2 className="font-semibold">Pengajuan invoice per Job</h2>
          <p className="mt-1 text-sm text-muted-foreground">{upfront ? "Tagihan penuh diajukan setelah proyek disetujui. Seluruh invoice harus lunas sebelum pekerjaan teknis dimulai." : "Ajukan tagihan untuk Job yang sudah selesai. Billing memeriksa data, menerbitkan proforma, lalu invoice resmi."}</p>
        </div>
        <Button onClick={openNewRequest} disabled={optionsQuery.isLoading || optionsQuery.isError || !jobs.length || !eligibleTerms.length}>
          <FilePlus2 size={16} /> Ajukan invoice
        </Button>
      </div>
      {optionsQuery.isError ? (
        <EmptyData className="min-h-0 border-0 p-5 [&_.empty-pyramid]:hidden" label="Pilihan Job dan termin belum dapat dimuat." action={<Button size="sm" variant="outline" onClick={() => void optionsQuery.refetch()}>Coba lagi</Button>} />
      ) : historyQuery.isLoading ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Memuat riwayat pengajuan invoiceâ€¦</p>
      ) : history.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Belum ada pengajuan invoice untuk proyek ini.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Tanggal / Proforma</th><th className="px-4 py-3">Job</th><th className="px-4 py-3">Termin</th><th className="px-4 py-3">Nilai netto</th><th className="px-4 py-3">Proses</th><th className="px-4 py-3">Aksi</th></tr></thead>
            <tbody className="divide-y">
              {history.map((request) => {
                const requestJobs = Array.isArray(request.job_list) ? request.job_list as Row[] : [];
                const names = requestJobs.map((line) => `${line.job?.nomor_job ?? "Job"} Â· ${line.job?.nama_job ?? ""}`).join(", ");
                const value = request.mata_uang === "USD" ? request.total_netto_valas : request.nilai_netto_idr;
                const invoice = request.invoice as Row | undefined;
                return (
                  <tr key={String(request.id)}>
                    <td className="px-4 py-3">
                      <div>{new Date(String(request.created_at)).toLocaleDateString("id-ID")}</div>
                      <div className="text-xs text-muted-foreground">{String(request.nomor_proforma ?? invoice?.nomor_invoice ?? "Belum diterbitkan")}</div>
                    </td>
                    <td className="max-w-[360px] px-4 py-3"><span className="line-clamp-2">{names || "â€”"}</span></td>
                    <td className="px-4 py-3">Termin {String(request.termin?.nomor_termin ?? "â€”")}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">{currency(value, String(request.mata_uang ?? "IDR"))}</td>
                    <td className="px-4 py-3">
                      <InvoiceWorkflowBadge status={String(request.status)} />
                      {request.catatan_billing && <div className="mt-1 max-w-56 text-xs text-amber-800">Catatan Billing: {String(request.catatan_billing)}</div>}
                    </td>
                    <td className="px-4 py-3">
                      {request.status === "PERLU_PERBAIKAN" ? (
                        <Button size="sm" variant="outline" onClick={() => openCorrection(request)}>
                          <PencilLine size={14} /> Perbaiki & ajukan ulang
                        </Button>
                      ) : <span className="text-xs text-muted-foreground">â€”</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => { setOpen(false); setEditingRequest(null); }}
        title={editingRequest ? "Perbaiki pengajuan invoice Job" : "Ajukan invoice Job"}
        description={editingRequest ? "Perbarui data sesuai catatan Billing, lalu kirim ulang pengajuan ini untuk diperiksa kembali." : "Satu pengajuan ditujukan untuk satu Job. Ajukan sebagian atau seluruh sisa alokasi; Billing akan memeriksa dan menerbitkan proforma."}
        size="xl"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => { setOpen(false); setEditingRequest(null); }}>Batal</Button><Button disabled={submitMutation.isPending || !selectedTerm || !selectedJob || !totalAmount || exceedsAnyLimit} onClick={() => submitMutation.mutate({ requestId: editingRequest ? String(editingRequest.id) : null })}>{submitMutation.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} {editingRequest ? "Kirim ulang ke Billing" : "Kirim ke Billing"}</Button></>}
      >
        {upfront && <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">Nilai kontrak proyek sampai Rp50.000.000: setiap Job ditagih 100% di muka. Tagihan harus lunas sebelum Analis atau Laboratorium memulai pekerjaan teknis.</div>}
        <div className="rounded-lg border bg-muted/20 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Kontrak / klien</p><p className="mt-1 font-medium">{String(project.no_kontrak ?? "â€”")} Â· {String(project.nama_client ?? "Klien belum tercatat")}</p></div>
            <div><p className="text-xs text-muted-foreground">Mata uang kontrak</p><p className="mt-1 font-medium">{mataUang}{mataUang === "USD" ? ` Â· kurs kontrak ${formatRupiah(kurs)}/USD` : ""}</p></div>
          </div>
        </div>
        {editingRequest?.catatan_billing && <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"><p className="font-semibold">Catatan perbaikan dari Billing</p><p className="mt-1 whitespace-pre-wrap">{String(editingRequest.catatan_billing)}</p></div>}
        {editingRequest && !selectedTerm && <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">Termin pada pengajuan ini tidak tersedia. Hubungi Billing sebelum mengirim ulang.</p>}
        <label className="grid gap-1.5 text-sm font-medium">{upfront ? "Tagihan kontrak" : "Termin kontrak *"}
          <select className="h-10 rounded-md border border-input bg-background px-3 font-normal disabled:bg-muted disabled:text-muted-foreground" value={String(selectedTerm?.id ?? "")} onChange={(event) => setTerminId(event.target.value)} disabled={Boolean(editingRequest) || upfront}>
            <option value="">Pilih termin</option>
            {terms.map((term) => <option key={String(term.id)} value={String(term.id)} disabled={!term.dapat_diajukan || Number(term.sisa_kuota_idr ?? 0) <= 0}>Termin {String(term.nomor_termin)} Â· sisa {formatRupiah(term.sisa_kuota_idr)}{!term.dapat_diajukan && !usesJobTermAllocation ? " Â· menunggu termin sebelumnya" : ""}</option>)}
          </select>
        </label>
        <div className="rounded-lg border">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b bg-muted/30 px-4 py-3">
            <div><h3 className="font-semibold">Job yang ditagihkan</h3><p className="text-xs text-muted-foreground">Satu invoice hanya mengurangi alokasi satu Job.</p></div>
            <div className="text-right text-xs text-muted-foreground">Sisa kuota termin <div className="font-semibold text-foreground">{currency(termRemainingValas, mataUang)}</div></div>
          </div>
          <div className="space-y-4 p-4">
            {usesJobTermAllocation && !upfront && jobs.some((job) => !hasFinalResult(job)) && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Job tanpa LHU/LHS final verified belum dapat dipilih. Penyusun laporan mengajukan bukti, lalu Ketua Kelompok, Koordinator L1, dan Pimpinan L2 menyelesaikan tahap verifikasinya.
              </p>
            )}
            <label className="grid gap-1.5 text-sm font-medium">Pilih Job *
              <select className="h-10 rounded-md border border-input bg-background px-3 font-normal" value={String(selectedJob?.id ?? "")} onChange={(event) => { setJobId(event.target.value); setAmount(""); setAmountPercent(""); }} disabled={!eligibleJobs.length}>
                <option value="">Pilih Job yang akan ditagihkan</option>
                  {eligibleJobs.map((job) => {
                    const termAllocation = (job.termin_alokasi_list as Row[] | undefined)?.find((item) => String(item.termin_id) === String(selectedTerm?.id));
                    const remaining = usesJobTermAllocation ? Number(termAllocation?.sisa_dapat_ditagihkan_idr ?? 0) : Number(job.sisa_dapat_ditagihkan_idr ?? 0);
                    const jobName = String(job.nama_job ?? "").trim() || "Nama Job belum diisi";
                    return <option key={String(job.id)} value={String(job.id)}>{String(job.nomor_job)} · {jobName} · sisa {currency(remaining / (kurs || 1), mataUang)}</option>;
                  })}
              </select>
            </label>
            {selectedJob ? (
              <div className="grid gap-4 rounded-md bg-muted/20 p-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="font-medium">{String(selectedJob.nomor_job)} - {String(selectedJob.nama_job ?? "Job")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">DPM pemilik: {String(selectedJob.dpm?.nama_unit ?? "Belum tercatat")}</p>
                  {upfront ? <p className="mt-1 text-xs text-sky-800">Nilai penuh Job ditagih di muka. Bukti hasil disiapkan setelah invoice lunas.</p> : usesJobTermAllocation && <p className="mt-1 text-xs text-emerald-700">{jobOutputLabel(selectedJob.jenis_bukti_hasil)} final verified · Job memenuhi gerbang bukti hasil.</p>}
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    <div><dt className="text-muted-foreground">Nilai alokasi Job</dt><dd className="mt-0.5 font-medium">{currency(jobAllocationValas, mataUang)}</dd></div>
                    <div><dt className="text-muted-foreground">Sudah terbit</dt><dd className="mt-0.5 font-medium">{currency(Number(selectedJob.sudah_diajukan_idr ?? 0) / (kurs || 1), mataUang)}</dd></div>
                    <div><dt className="text-muted-foreground">Menunggu Billing</dt><dd className="mt-0.5 font-medium">{currency(Number(selectedJob.menunggu_billing_idr ?? 0) / (kurs || 1), mataUang)}</dd></div>
                    <div><dt className="text-muted-foreground">Sisa dapat ditagihkan</dt><dd className="mt-0.5 font-semibold text-emerald-700">{currency(jobRemainingValas, mataUang)}</dd></div>
                    {usesJobTermAllocation && <div><dt className="text-muted-foreground">Sisa Job pada Termin {String(selectedTerm?.nomor_termin ?? "")}</dt><dd className="mt-0.5 font-semibold text-sky-700">{currency(jobTermRemainingValas, mataUang)}</dd></div>}
                  </dl>
                </div>
                <div className="grid content-start gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{upfront ? "Nilai tagihan di muka" : "Porsi tagihan dari Job *"}</p>
                    {!upfront && <div className="inline-flex rounded-md border bg-background p-0.5" role="group" aria-label="Cara menentukan porsi invoice">
                      <button type="button" aria-pressed={amountMode === "AMOUNT"} onClick={() => changeAmountMode("AMOUNT")} className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${amountMode === "AMOUNT" ? "bg-slate-900 text-white" : "text-muted-foreground hover:text-foreground"}`}>
                        Nominal
                      </button>
                      <button type="button" aria-pressed={amountMode === "PERCENT"} onClick={() => changeAmountMode("PERCENT")} className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${amountMode === "PERCENT" ? "bg-slate-900 text-white" : "text-muted-foreground hover:text-foreground"}`}>
                        Persentase
                      </button>
                    </div>}
                  </div>
                  {upfront ? (
                    <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-950">Tagih penuh: {currency(jobRemainingValas, mataUang)}</div>
                  ) : amountMode === "AMOUNT" ? (
                    mataUang === "IDR" ? (
                      <MoneyInput aria-label="Nilai netto invoice Job" aria-invalid={exceedsAnyLimit} value={amount} onValueChange={setAmount} placeholder="0" />
                    ) : (
                      <span className="flex h-9 min-w-0 items-center rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring/40">
                        <span className="mr-2 shrink-0 text-sm text-muted-foreground">USD</span>
                        <Input aria-label="Nilai netto invoice Job" aria-invalid={exceedsAnyLimit} type="number" min="0" max={maxAmount} step="0.01" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-full border-0 px-0 shadow-none focus-visible:ring-0" placeholder="0.00" />
                      </span>
                    )
                  ) : (
                    <span className="flex h-9 min-w-0 items-center rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring/40">
                      <Input aria-label="Persentase nilai alokasi Job" aria-invalid={exceedsAnyLimit} type="number" min="0" max={maxPercent} step="0.01" inputMode="decimal" value={amountPercent} onChange={(event) => setAmountPercent(event.target.value)} className="h-full border-0 px-0 shadow-none focus-visible:ring-0" placeholder="0" />
                      <span className="ml-2 shrink-0 text-sm text-muted-foreground">%</span>
                    </span>
                  )}
                  <div className={`rounded-md border px-3 py-2 ${exceedsAnyLimit ? "border-rose-200 bg-rose-50 text-rose-800" : "bg-background text-muted-foreground"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                      <span>{amountMode === "PERCENT" ? `${Number(amountPercent || 0).toFixed(2)}% dari nilai alokasi Job` : `${amountAsJobPercent.toFixed(2)}% dari nilai alokasi Job`}</span>
                      <span>Alokasi Job {currency(jobAllocationValas, mataUang)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-xs">Nilai netto yang diajukan</span>
                      <strong className="text-sm tabular-nums text-foreground">{currency(totalAmount, mataUang)}</strong>
                    </div>
                    <p className={`mt-1 text-xs ${exceedsAnyLimit ? "text-rose-700" : ""}`}>
                      Maksimal {currency(maxAmount, mataUang)} berdasarkan sisa Job dan kuota termin.
                      {exceedsJob ? " Porsi melebihi sisa alokasi Job." : exceedsTerm ? " Porsi melebihi sisa kuota termin." : ""}
                      {exceedsJobTerm ? ` Porsi melebihi sisa alokasi Job pada Termin ${String(selectedTerm?.nomor_termin ?? "")}.` : ""}
                    </p>
                  </div>
                </div>
              </div>
            ) : <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{editingRequest ? "Job pada pengajuan ini tidak tersedia untuk akun Anda atau sudah tidak memiliki sisa alokasi." : "Belum ada Job dengan sisa alokasi yang dapat ditagihkan oleh DPM ini."}</p>}
          </div>
          <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 ${exceedsAnyLimit ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}>
            <span className="text-sm">Nilai netto pengajuan untuk 1 Job</span><div className="text-right"><strong className="tabular-nums">{currency(totalAmount, mataUang)}</strong><p className="text-xs">{amountAsJobPercent.toFixed(2)}% dari alokasi Job Â· Setara {formatRupiah(totalAmount * (kurs || 1))}{exceedsJob ? ` Â· melebihi sisa Job ${currency(jobRemainingValas, mataUang)}` : exceedsTerm ? ` Â· melebihi sisa termin ${currency(termRemainingValas, mataUang)}` : ""}</p></div>
          </div>
        </div>
        {mataUang === "USD" && <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">Pengajuan menggunakan USD sesuai kontrak. Billing menetapkan kurs pajak dan tanggal kurs saat memeriksa proforma; nilai kurs tersebut disimpan sebagai snapshot invoice.</div>}
        <label className="grid gap-1 text-sm">Catatan untuk Billing<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan atau konteks tagihan (opsional)" /></label>
        {submitMutation.isError && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submitMutation.error.message}</p>}
      </Modal>
    </section>
  );
}
