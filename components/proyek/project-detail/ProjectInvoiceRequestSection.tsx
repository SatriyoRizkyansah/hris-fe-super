"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, LoaderCircle, PencilLine, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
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
type Props = { projectId: string; onQuickActionChange?: (handler: (() => void) | null) => void };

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

function remainingJobAmountIdr(job: Row, terminId: string | undefined, usesJobTermAllocation: boolean, upfront: boolean) {
  if (usesJobTermAllocation && !upfront) {
    const allocation = (job.termin_alokasi_list as Row[] | undefined)?.find((item) => String(item.termin_id) === String(terminId));
    return Math.max(0, Number(allocation?.sisa_dapat_ditagihkan_idr ?? 0));
  }
  return Math.max(0, Number(job.sisa_dapat_ditagihkan_idr ?? 0));
}

function findExactJobCombination(items: Array<{ id: string; amount: number }>, target: number): string[] | null {
  if (!Number.isSafeInteger(target) || target <= 0) return null;
  type Node = { previous: Node | null; jobId: string };
  const sums = new Map<number, Node | null>([[0, null]]);
  const maxStates = 50_000;

  for (const item of items) {
    if (!Number.isSafeInteger(item.amount) || item.amount <= 0 || item.amount > target) continue;
    const previousSums = [...sums.entries()];
    for (const [sum, previous] of previousSums) {
      const next = sum + item.amount;
      if (next > target || sums.has(next)) continue;
      const node: Node = { previous, jobId: item.id };
      if (next === target) {
        const result = [node.jobId];
        let cursor = node.previous;
        while (cursor) {
          result.push(cursor.jobId);
          cursor = cursor.previous;
        }
        return result;
      }
      sums.set(next, node);
      if (sums.size >= maxStates) return null;
    }
  }
  return null;
}

function divideEvenlyWithinLimits(items: Array<{ id: string; limit: number }>, target: number): Map<string, number> | null {
  if (!Number.isSafeInteger(target) || target <= 0 || !items.length) return null;
  if (items.some((item) => !Number.isSafeInteger(item.limit) || item.limit <= 0)) return null;
  if (items.reduce((sum, item) => sum + item.limit, 0) < target || target < items.length) return null;

  const result = new Map<string, number>(items.map((item): [string, number] => [item.id, 0]));
  let remaining = target;
  let available = [...items];
  while (remaining > 0) {
    if (!available.length || remaining < available.length) return null;
    const base = Math.floor(remaining / available.length);
    const remainder = remaining % available.length;
    const shares = available.map((item, index) => ({ item, share: base + (index < remainder ? 1 : 0) }));
    const capped = shares.filter(({ item, share }) => share > item.limit - (result.get(item.id) ?? 0));
    if (capped.length) {
      const cappedIds = new Set(capped.map(({ item }) => item.id));
      for (const { item } of capped) {
        const amount = item.limit - (result.get(item.id) ?? 0);
        result.set(item.id, item.limit);
        remaining -= amount;
      }
      available = available.filter((item) => !cappedIds.has(item.id));
      continue;
    }
    for (const { item, share } of shares) result.set(item.id, (result.get(item.id) ?? 0) + share);
    remaining = 0;
  }
  return result;
}

export function ProjectInvoiceRequestSection({ projectId, onQuickActionChange }: Props) {
  const [open, setOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<Row | null>(null);
  const [terminId, setTerminId] = useState("");
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [allocationError, setAllocationError] = useState("");
  const [note, setNote] = useState("");
  const quickActionRef = useRef<() => void>(() => undefined);
  const triggerQuickAction = useCallback(() => quickActionRef.current(), []);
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
  const selectedTermId = String(selectedTerm?.id ?? "");
  const jobsAllocatedToSelectedTerm = usesJobTermAllocation && !upfront
    ? jobs.filter((job) => (job.termin_alokasi_list as Row[] | undefined)?.some((allocation) =>
      String(allocation.termin_id) === selectedTermId && Number(allocation.sisa_dapat_ditagihkan_idr ?? 0) > 0,
    ))
    : [];
  const eligibleJobs = useMemo(() => jobs.filter((job) => {
    return (upfront || hasFinalResult(job)) && remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, upfront) > 0;
  }), [jobs, upfront, usesJobTermAllocation, selectedTerm?.id]);
  const readyCapacityIdr = eligibleJobs.reduce((sum, job) => sum + remainingJobAmountIdr(job, selectedTermId, usesJobTermAllocation, upfront), 0);
  const blockedTermJobs = jobsAllocatedToSelectedTerm.filter((job) => !hasFinalResult(job));
  const waitingFinalResultJobs = !upfront && usesJobTermAllocation
    ? jobs.filter((job) => !hasFinalResult(job))
    : [];
  const canSubmitProforma = eligibleJobs.length > 0 && eligibleTerms.length > 0;
  const roundCurrency = (value: number) => mataUang === "USD" ? Math.round((value + Number.EPSILON) * 100) / 100 : Math.round(value);
  const selectedJobs = eligibleJobs.filter((job) => selectedJobIds.includes(String(job.id)));
  const selectedJobLimits = selectedJobs.map((job) => ({
    id: String(job.id),
    limit: remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, upfront),
  }));
  const splitAmounts = upfront ? null : divideEvenlyWithinLimits(selectedJobLimits, Number(selectedTerm?.sisa_kuota_idr ?? 0));
  const selectedJobAmounts = selectedJobs.map((job) => {
    const limit = remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, upfront);
    return { job, amountIdr: upfront ? limit : (splitAmounts?.get(String(job.id)) ?? 0), limit };
  });
  const selectedTotalIdr = selectedJobAmounts.reduce((sum, row) => sum + row.amountIdr, 0);
  const selectedTotalValas = roundCurrency(selectedJobAmounts.reduce((sum, row) => sum + roundCurrency(row.amountIdr / (kurs || 1)), 0));
  const termRemainingIdr = Number(selectedTerm?.sisa_kuota_idr ?? 0);
  const termRemainingValas = roundCurrency(termRemainingIdr / (kurs || 1));
  const termDifferenceIdr = termRemainingIdr - selectedTotalIdr;
  const termExhausted = selectedJobs.length > 0 && termDifferenceIdr === 0 && (upfront || splitAmounts !== null);

  useEffect(() => {
    if (!terminId && eligibleTerms.length) setTerminId(String(eligibleTerms[0].id));
  }, [eligibleTerms, terminId]);

  useEffect(() => {
    if (editingRequest) return;
    setSelectedJobIds((current) => current.filter((id) => eligibleJobs.some((job) => String(job.id) === id)));
  }, [eligibleJobs, editingRequest]);

  function toggleJobSelection(jobId: string) {
    setSelectedJobIds((current) => current.includes(jobId) ? current.filter((id) => id !== jobId) : [...current, jobId]);
    setAllocationError("");
  }

  function exhaustTermAutomatically() {
    if (upfront) {
      const combination = findExactJobCombination(
        eligibleJobs.map((job) => ({
          id: String(job.id),
          amount: remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, true),
        })),
        termRemainingIdr,
      );
      if (!combination) {
        setAllocationError("Nilai penuh Job yang tersedia belum sama dengan sisa tagihan di muka. Periksa kembali pembagian alokasi Job.");
        return;
      }
      setSelectedJobIds(combination);
      setAllocationError("");
      return;
    }

    const ids = selectedJobIds.filter((id) => eligibleJobs.some((job) => String(job.id) === id));
    const targetIds = ids.length ? ids : eligibleJobs.map((job) => String(job.id));
    const limits = eligibleJobs
      .filter((job) => targetIds.includes(String(job.id)))
      .map((job) => ({ id: String(job.id), limit: remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, false) }));
    if (!divideEvenlyWithinLimits(limits, termRemainingIdr)) {
      const capacity = limits.reduce((sum, item) => sum + item.limit, 0);
      setAllocationError(capacity < termRemainingIdr
        ? `Sisa alokasi Job terpilih (${formatRupiah(capacity)}) belum cukup untuk menghabiskan termin (${formatRupiah(termRemainingIdr)}). Pilih Job lain atau tambahkan Job.`
        : "Termin belum bisa dibagi rata ke Job terpilih tanpa melebihi alokasi Job. Pilih jumlah Job yang berbeda.");
      return;
    }
    setSelectedJobIds(targetIds);
    setAllocationError("");
  }

  const submitMutation = use_mutation<unknown, Error, { requestId: string | null }>({
    tag: "invoiceRequest",
    method: "submit-or-resubmit",
    invalidateKeys: [apiQueryKeys.resource("invoiceRequest"), apiQueryKeys.resource("keuanganInvoiceDanSettlement")],
    successMessage: (_data, variables) => variables.requestId
      ? "Perbaikan pengajuan berhasil dikirim ulang untuk validasi berjenjang."
      : "Pengajuan dikirim ke Penguji. Setelah semua validator menyetujui, sistem otomatis mengesahkan draft Billing sebagai proforma.",
    mutationFn: async ({ requestId }) => {
      if (!selectedTerm) throw new Error("Pilih termin yang masih memiliki kuota.");
      if (!selectedJobs.length) throw new Error("Pilih Job yang dialokasikan untuk termin ini.");
      if (!termExhausted) throw new Error("Pilih Job hingga total alokasinya menghabiskan seluruh sisa termin.");
      const job_list = selectedJobs.map((job) => ({ job_proyek_id: String(job.id) }));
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
      setSelectedJobIds([]);
      setAllocationError("");
      setNote("");
    },
  });

  function openNewRequest() {
    setEditingRequest(null);
    setTerminId(String(eligibleTerms[0]?.id ?? ""));
    setSelectedJobIds([]);
    setAllocationError("");
    setNote("");
    setOpen(true);
  }

  function openCorrection(request: Row) {
    const requestJobs = Array.isArray(request.job_list) ? request.job_list as Row[] : [];
    setEditingRequest(request);
    setTerminId(String(request.termin_id ?? request.termin?.id ?? ""));
    setSelectedJobIds(requestJobs.map((line) => String(line.job_proyek_id ?? line.job?.id ?? "")).filter(Boolean));
    setAllocationError("");
    setNote(String(request.catatan_pemohon ?? ""));
    setOpen(true);
  }

  quickActionRef.current = openNewRequest;

  useEffect(() => {
    const canOpen = !optionsQuery.isLoading && !optionsQuery.isError && canSubmitProforma;
    onQuickActionChange?.(canOpen ? triggerQuickAction : null);
    return () => onQuickActionChange?.(null);
  }, [canSubmitProforma, onQuickActionChange, optionsQuery.isError, optionsQuery.isLoading, triggerQuickAction]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
      <details className="group/invoice-requests">
        <summary className="flex list-none cursor-pointer flex-col gap-3 bg-muted/30 px-4 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground transition-transform group-open/invoice-requests:rotate-180"><ChevronDown size={17} /></span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">Pengajuan proforma ke Billing <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">{history.length} pengajuan</span></span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{upfront ? "Ajukan tagihan penuh setelah proyek disetujui; pembayaran lunas membuka pekerjaan teknis." : "Ajukan Job yang siap ditagihkan dan pantau proses validasi proforma."}</span>
            </span>
          </span>
          <span className="ml-12 text-xs text-muted-foreground sm:ml-0">{upfront ? "Pembayaran di muka" : "Tagihan per termin"}</span>
        </summary>
        <div className="border-t">
      {!optionsQuery.isLoading && !optionsQuery.isError && <div className="px-5 pt-4">
        {canSubmitProforma ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
            {eligibleJobs.length} Job memiliki alokasi pada termin ini. Pengajuan hanya bisa dikirim setelah total Job terpilih menghabiskan termin tepat.
          </p>
        ) : waitingFinalResultJobs.length > 0 ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
            Tombol pengajuan aktif setelah dokumen hasil Job berstatus final verified oleh Koordinator. Job yang masih menunggu verifikasi: {waitingFinalResultJobs.map((job) => String(job.nomor_job)).join(", ")}.
          </p>
        ) : eligibleTerms.length === 0 ? (
          <p className="rounded-lg border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">Belum ada sisa kuota termin yang dapat diajukan ke Billing.</p>
        ) : jobs.length === 0 ? (
          <p className="rounded-lg border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">Belum ada Job pada proyek ini.</p>
        ) : (
          <p className="rounded-lg border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">Belum ada Job dengan sisa alokasi yang dapat diajukan.</p>
        )}
      </div>}
      {optionsQuery.isError ? (
        <EmptyData className="min-h-0 border-0 p-5 [&_.empty-pyramid]:hidden" label="Pilihan Job dan termin belum dapat dimuat." action={<Button size="sm" variant="outline" onClick={() => void optionsQuery.refetch()}>Coba lagi</Button>} />
      ) : historyQuery.isLoading ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Memuat riwayat pengajuan invoice…</p>
      ) : history.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted-foreground">Belum ada pengajuan invoice untuk proyek ini.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Tanggal / Proforma</th><th className="px-4 py-3">Job</th><th className="px-4 py-3">Termin</th><th className="px-4 py-3">Nilai netto</th><th className="px-4 py-3">Proses</th><th className="px-4 py-3">Aksi</th></tr></thead>
            <tbody className="divide-y">
              {history.map((request) => {
                const requestJobs = Array.isArray(request.job_list) ? request.job_list as Row[] : [];
                const names = requestJobs.map((line) => `${line.job?.nomor_job ?? "Job"} · ${line.job?.nama_job ?? ""}`).join(", ");
                const value = request.mata_uang === "USD" ? request.total_netto_valas : request.nilai_netto_idr;
                const invoice = request.invoice as Row | undefined;
                return (
                  <tr key={String(request.id)}>
                    <td className="px-4 py-3">
                      <div>{new Date(String(request.created_at)).toLocaleDateString("id-ID")}</div>
                      <div className="text-xs text-muted-foreground">{String(request.nomor_proforma ?? invoice?.nomor_invoice ?? "Belum diterbitkan")}</div>
                    </td>
                    <td className="max-w-[360px] px-4 py-3"><span className="line-clamp-2">{names || "—"}</span></td>
                    <td className="px-4 py-3">Termin {String(request.termin?.nomor_termin ?? "—")}</td>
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
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
        </div>
      </details>

      <Modal
        open={open}
        onClose={() => { setOpen(false); setEditingRequest(null); }}
        title={editingRequest ? "Perbaiki pengajuan tagihan" : "Ajukan tagihan untuk validasi"}
        description={editingRequest ? "Perbarui pilihan Job sesuai catatan Billing. Nilai dibagi rata dan harus menghabiskan seluruh sisa termin sebelum pengajuan dikirim ulang." : "Pilih Job yang siap ditagihkan. Sistem membagi sisa termin rata ke Job terpilih dan hanya mengirim pengajuan jika termin habis tepat."}
        size="xl"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => { setOpen(false); setEditingRequest(null); }}>Batal</Button><Button disabled={submitMutation.isPending || !selectedTerm || !selectedJobs.length || !termExhausted} onClick={() => submitMutation.mutate({ requestId: editingRequest ? String(editingRequest.id) : null })}>{submitMutation.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} {editingRequest ? "Kirim ulang untuk validasi" : "Kirim untuk validasi"}</Button></>}
      >
        {upfront && <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">Nilai kontrak proyek sampai Rp50.000.000: setiap Job ditagih 100% di muka. Tagihan harus lunas sebelum Analis atau Laboratorium memulai pekerjaan teknis.</div>}
        <div className="rounded-lg border bg-muted/20 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Kontrak / klien</p><p className="mt-1 font-medium">{String(project.no_kontrak ?? "—")} · {String(project.nama_client ?? "Klien belum tercatat")}</p></div>
            <div><p className="text-xs text-muted-foreground">Mata uang kontrak</p><p className="mt-1 font-medium">{mataUang}{mataUang === "USD" ? ` · kurs kontrak ${formatRupiah(kurs)}/USD` : ""}</p></div>
          </div>
        </div>
        {editingRequest?.catatan_billing && <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"><p className="font-semibold">Catatan perbaikan dari Billing</p><p className="mt-1 whitespace-pre-wrap">{String(editingRequest.catatan_billing)}</p></div>}
        {editingRequest && !selectedTerm && <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">Termin pada pengajuan ini tidak tersedia. Hubungi Billing sebelum mengirim ulang.</p>}
        <label className="grid gap-1.5 text-sm font-medium">{upfront ? "Tagihan kontrak" : "Termin kontrak *"}
          <select className="h-10 rounded-md border border-input bg-background px-3 font-normal disabled:bg-muted disabled:text-muted-foreground" value={String(selectedTerm?.id ?? "")} onChange={(event) => { setTerminId(event.target.value); setSelectedJobIds([]); setAllocationError(""); }} disabled={Boolean(editingRequest) || upfront}>
            <option value="">Pilih termin</option>
            {terms.map((term) => <option key={String(term.id)} value={String(term.id)} disabled={!term.dapat_diajukan || Number(term.sisa_kuota_idr ?? 0) <= 0}>Termin {String(term.nomor_termin)} · sisa {formatRupiah(term.sisa_kuota_idr)}{!term.dapat_diajukan && !usesJobTermAllocation ? " · menunggu termin sebelumnya" : ""}</option>)}
          </select>
        </label>
        <div className="rounded-lg border">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b bg-muted/30 px-4 py-3">
            <div><h3 className="font-semibold">Job yang ditagihkan</h3><p className="text-xs text-muted-foreground">Pilih satu atau beberapa Job. Nilai termin dibagi rata dan tidak dapat melebihi sisa alokasi tiap Job.</p></div>
            <div className="text-right text-xs text-muted-foreground">Sisa kuota termin <div className="font-semibold text-foreground">{currency(termRemainingValas, mataUang)}</div></div>
          </div>
          <div className="space-y-4 p-4">
            {usesJobTermAllocation && !upfront && selectedTerm && jobsAllocatedToSelectedTerm.length === 0 && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                Termin {String(selectedTerm.nomor_termin)} belum memiliki alokasi Job. Tagihan termin ini belum bisa diajukan sampai Job dipetakan pada alokasi Job/termin proyek.
              </p>
            )}
            {usesJobTermAllocation && !upfront && blockedTermJobs.length > 0 && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                Termin {String(selectedTerm?.nomor_termin)} masih memuat Job yang belum final verified: {blockedTermJobs.map((job) => {
                  const allocation = (job.termin_alokasi_list as Row[] | undefined)?.find((item) => String(item.termin_id) === selectedTermId);
                  return `${String(job.nomor_job)} (${formatRupiah(allocation?.sisa_dapat_ditagihkan_idr ?? 0)})`;
                }).join(", ")}. Kapasitas Job yang sudah siap {formatRupiah(readyCapacityIdr)} dari sisa termin {formatRupiah(termRemainingIdr)}. Tunggu hasilnya final verified agar seluruh termin bisa diajukan.
              </p>
            )}
            {usesJobTermAllocation && !upfront && jobsAllocatedToSelectedTerm.length > 0 && blockedTermJobs.length === 0 && readyCapacityIdr < termRemainingIdr && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                Alokasi Job yang siap ({formatRupiah(readyCapacityIdr)}) belum cukup untuk menghabiskan sisa termin ({formatRupiah(termRemainingIdr)}). Periksa kembali pemetaan nilai Job ke termin.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Sistem membagi sisa termin rata ke Job terpilih; seluruh nilai termin harus terpakai.</p>
              <Button type="button" size="sm" variant="outline" onClick={exhaustTermAutomatically} disabled={!eligibleJobs.length || termRemainingIdr <= 0}>
                <CheckCircle2 size={14} /> {upfront ? "Pilih Job untuk lunasi penuh" : "Bagi rata & habiskan termin"}
              </Button>
            </div>
            {eligibleJobs.length ? (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {eligibleJobs.map((job) => {
                  const id = String(job.id);
                  const amountIdr = selectedJobAmounts.find((row) => String(row.job.id) === id)?.amountIdr ?? 0;
                  const limitIdr = remainingJobAmountIdr(job, String(selectedTerm?.id ?? ""), usesJobTermAllocation, upfront);
                  const checked = selectedJobIds.includes(id);
                  return (
                    <label key={id} className={`flex cursor-pointer flex-wrap items-center gap-3 rounded-lg border p-3 transition-colors ${checked ? "border-primary/50 bg-primary/5" : "hover:bg-muted/30"}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleJobSelection(id)} className="size-4 shrink-0 accent-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{String(job.nomor_job)} · {String(job.nama_job ?? "Nama Job belum diisi")}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">DPM pemilik: {String(job.dpm?.nama_unit ?? "Belum tercatat")}{usesJobTermAllocation && !upfront ? ` · ${jobOutputLabel(job.jenis_bukti_hasil)} final verified` : ""}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-[11px] text-muted-foreground">{upfront ? "Tagihan penuh Job" : "Porsi tagihan otomatis"}</span>
                        <strong className="text-sm tabular-nums">{!checked && !upfront ? "Pilih Job untuk hitung" : splitAmounts === null && !upfront ? "Belum dapat dihitung" : currency(amountIdr / (kurs || 1), mataUang)}</strong>
                        {!upfront && amountIdr > 0 && amountIdr < limitIdr && <span className="block text-[11px] text-muted-foreground">Sisa alokasi Job {currency(limitIdr / (kurs || 1), mataUang)}</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{editingRequest ? "Job pada pengajuan ini belum tersedia atau tidak lagi memiliki alokasi untuk termin ini." : upfront ? "Belum ada Job dengan sisa alokasi untuk tagihan di muka." : "Belum ada Job final verified dengan sisa alokasi pada termin ini."}</p>}
            <div className={`rounded-lg border px-4 py-3 ${termExhausted ? "border-emerald-200 bg-emerald-50 text-emerald-950" : termDifferenceIdr < 0 ? "border-rose-200 bg-rose-50 text-rose-900" : "border-amber-200 bg-amber-50 text-amber-950"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{termExhausted ? (upfront ? "Tagihan di muka terpenuhi" : "Termin habis tepat") : "Nilai pengajuan harus menghabiskan termin"}</p>
                  <p className="mt-1 text-xs">{selectedJobs.length} Job dipilih · total otomatis {currency(selectedTotalValas, mataUang)}</p>
                  {!upfront && selectedJobs.length > 0 && !splitAmounts && <p className="mt-1 text-xs">Nilai belum dapat dibagi rata sesuai sisa alokasi Job.</p>}
                </div>
                <div className="text-right text-sm">
                  <p>Sisa termin: <strong className="tabular-nums">{currency(Math.max(0, termDifferenceIdr) / (kurs || 1), mataUang)}</strong></p>
                  {termDifferenceIdr < 0 && <p className="text-xs">Pilihan Job melebihi sisa termin sebesar {currency(Math.abs(termDifferenceIdr) / (kurs || 1), mataUang)}.</p>}
                  {mataUang === "USD" && <p className="text-xs">Setara {formatRupiah(selectedTotalIdr)} berdasarkan kurs kontrak.</p>}
                </div>
              </div>
            </div>
            {allocationError && <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{allocationError}</p>}
          </div>
          <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 ${termExhausted ? "bg-emerald-50 text-emerald-950" : "bg-muted/20 text-muted-foreground"}`}>
            <span className="text-sm">Nilai netto proforma · Termin {String(selectedTerm?.nomor_termin ?? "—")}</span><div className="text-right"><strong className="tabular-nums">{currency(selectedTotalValas, mataUang)}</strong><p className="text-xs">Syarat ajukan: sama persis dengan sisa termin {currency(termRemainingValas, mataUang)}</p></div>
          </div>
        </div>
        {mataUang === "USD" && <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">Pengajuan menggunakan USD sesuai kontrak. Billing menetapkan kurs pajak dan tanggal kurs saat memeriksa proforma; nilai kurs tersebut disimpan sebagai snapshot invoice.</div>}
        <label className="grid gap-1 text-sm">Catatan untuk Billing<textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan atau konteks tagihan (opsional)" /></label>
        {submitMutation.isError && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submitMutation.error.message}</p>}
      </Modal>
    </section>
  );
}
