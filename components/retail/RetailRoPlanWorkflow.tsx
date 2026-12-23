"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Check, ChevronRight, CircleDollarSign, Clock3, LoaderCircle, Plus, Save, Send, Undo2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/modal/Modal";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";
import { JobRoSplitEditor } from "@/components/proyek/project-detail/JobRoSplitEditor";

type Row = Record<string, any>;
type RoDraft = { mak_id: string; nilai_rencana: string };
type WorkSelection = { retail_job_item_id: string; perconto_id: string };
type DpmDraft = { unit_kerja_id: string; nama_job: string; program: string; tanggal_mulai: string; tanggal_selesai: string; nilai_alokasi: string; work_items: WorkSelection[]; ro_list: RoDraft[] };

const emptyRo = (): RoDraft => ({ mak_id: "", nilai_rencana: "" });
const emptyDpm = (unit_kerja_id = ""): DpmDraft => ({ unit_kerja_id, nama_job: "", program: "BU", tanggal_mulai: "", tanggal_selesai: "", nilai_alokasi: "", work_items: [], ro_list: [] });
const statusNames: Record<string, string> = {
  LEGACY: "Pembagian Job belum dimulai",
  BELUM_DIALOKASIKAN: "Menunggu pembagian analisis ke Job",
  DRAFT: "Job dibagi · RO opsional",
  MENUNGGU_VALIDASI_LAYANAN: "Menunggu Verifikator RO Teknis",
  MENUNGGU_VALIDASI_UMUM: "Menunggu Kepala Bagian Umum",
  MENUNGGU_VALIDASI_PIMPINAN: "Menunggu Pimpinan",
  PERLU_PERBAIKAN: "Perlu perbaikan DPM",
  DISETUJUI: "RO disetujui · siap untuk belanja",
  DITOLAK: "Rencana ditolak",
};
const stages = [
  { key: "MENUNGGU_VALIDASI_LAYANAN", label: "Verifikator RO Teknis", reviewer: "validator_ro_layanan", date: "rencana_ro_layanan_pada" },
  { key: "MENUNGGU_VALIDASI_UMUM", label: "Kepala Bagian Umum", reviewer: "validator_ro_umum", date: "rencana_ro_umum_pada" },
  { key: "MENUNGGU_VALIDASI_PIMPINAN", label: "Pimpinan", reviewer: "validator_ro_pimpinan", date: "rencana_ro_pimpinan_pada" },
];

function unwrap(value: unknown): any {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (current.data && typeof current.data === "object") current = current.data;
    else break;
  }
  return current ?? {};
}
function rows(value: unknown): Row[] {
  const current = unwrap(value);
  if (Array.isArray(current)) return current;
  if (Array.isArray(current.list)) return current.list;
  return [];
}
function allocationsForPlan(plan: Row): Row[] {
  return Array.isArray(plan.alokasi_dpm_list) ? plan.alokasi_dpm_list as Row[] : [];
}
function rupiah(value: string | number) { return formatRupiah(Number(value) || 0); }
function isoDate(value: unknown) { return value ? String(value).slice(0, 10) : ""; }

function draftFrom(plan: Row, job: Row): DpmDraft[] {
  const lines = Array.isArray(plan.rincian_layanan) ? plan.rincian_layanan as Row[] : [];
  const samples = Array.isArray(plan.perconto_list) ? plan.perconto_list as Row[] : [];
  const sampleIdFor = (line: Row) => String(line.perconto_id ?? line.perconto?.id ?? samples.find((sample) => String(sample.nomor_perconto) === String(line.id_sampel ?? ""))?.id ?? "");
  const allocations = Array.isArray(plan.alokasi_dpm_list) ? plan.alokasi_dpm_list as Row[] : [];
  if (allocations.length) return allocations.map((allocation) => ({
    unit_kerja_id: String(allocation.unit_kerja_id ?? ""),
    nama_job: String(allocation.nama_job ?? ""),
    program: String(allocation.program ?? "BU"),
    tanggal_mulai: isoDate(allocation.tanggal_mulai),
    tanggal_selesai: isoDate(allocation.tanggal_selesai),
    nilai_alokasi: String(allocation.nilai_alokasi ?? ""),
    work_items: (Array.isArray(allocation.rincian_layanan) ? allocation.rincian_layanan as Row[] : []).map((line) => ({ retail_job_item_id: String(line.id), perconto_id: sampleIdFor(line) })),
    ro_list: (Array.isArray(allocation.ro_list) ? allocation.ro_list as Row[] : []).map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") })),
  }));
  const owner = String(job.unit_pelaksana_id ?? "");
  return [{ ...emptyDpm(owner), nama_job: String(job.nama_pekerjaan ?? "Pekerjaan Retail"), nilai_alokasi: String(plan.nilai_kontrak ?? plan.nilai_job ?? ""), work_items: lines.map((line) => ({ retail_job_item_id: String(line.id), perconto_id: sampleIdFor(line) })) }];
}

export function RetailRoPlanWorkflow({ jobId, jobStatus, contractId, role, onChanged, validationMode = false, showQueueLink = true }: { jobId: string; jobStatus: string; contractId?: string; role: string; onChanged: () => void; validationMode?: boolean; showQueueLink?: boolean }) {
  const [plan, setPlan] = useState<Row>({});
  const [draft, setDraft] = useState<DpmDraft[]>([]);
  const [roDrafts, setRoDrafts] = useState<Record<string, RoDraft[]>>({});
  const [distributionEditing, setDistributionEditing] = useState(false);
  const [roEditing, setRoEditing] = useState<Record<string, boolean>>({});
  const [dpms, setDpms] = useState<Row[]>([]);
  const [maks, setMaks] = useState<Row[]>([]);
  const [busyKey, setBusyKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [noteRequired, setNoteRequired] = useState(false);
  const editor = ["superadmin", "koordinator", "subkoor"].includes(role);
  const currentKjlStatus = String(plan.status_kjl ?? jobStatus);
  const contractRecorded = Boolean(plan.kontrak?.id ?? contractId);

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro`);
      const data = unwrap(response);
      const nextPlan = data.job ?? {};
      setPlan(nextPlan);
      setDraft(draftFrom(nextPlan, nextPlan));
      const allocations = Array.isArray(nextPlan.alokasi_dpm_list) ? nextPlan.alokasi_dpm_list as Row[] : [];
      setRoDrafts(Object.fromEntries(allocations.map((allocation) => [String(allocation.id), (Array.isArray(allocation.ro_list) ? allocation.ro_list as Row[] : []).map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") }))])));
      setDistributionEditing(false);
      setRoEditing(Object.fromEntries(allocations.map((allocation) => [
        String(allocation.id),
        !(Array.isArray(allocation.ro_list) && allocation.ro_list.length > 0) || nextPlan.status_rencana_ro === "PERLU_PERBAIKAN",
      ])));
      if (["superadmin", "koordinator", "subkoor"].includes(role) && nextPlan.status_kjl === "DISETUJUI" && nextPlan.kontrak?.id) {
        const makResponse = await requestHrisApi("/api/master-mak");
        if (nextPlan.can_edit_distribution === true) {
          const dpmResponse = await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/dpm-options`);
          setDpms(rows(dpmResponse));
        } else {
          setDpms([]);
        }
        setMaks(rows(makResponse).filter((item) => !item.status_aktif || item.status_aktif === "AKTIF"));
      }
    } catch (cause) { setError(apiErrorMessage(cause, "Pembagian Job dan RO belum dapat dimuat.")); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); /* load once for the selected Job */ }, [jobId]);

  const totalJob = Number(plan.nilai_kontrak ?? plan.kontrak?.nilai_kontrak_idr ?? plan.nilai_job ?? 0);
  const allocated = useMemo(() => draft.reduce((sum, item) => sum + (Number(item.nilai_alokasi) || 0), 0), [draft]);
  const status = String(plan.status_rencana_ro ?? "LEGACY");
  const totalRoCount = allocationsForPlan(plan).reduce((sum, allocation) => sum + (Array.isArray(allocation.ro_list) ? allocation.ro_list.length : 0), 0);
  const jobSplitComplete = Boolean(plan.pembagian_job_selesai_pada);
  const distributionEditable = editor && plan.can_edit_distribution === true && ["BELUM_DIALOKASIKAN", "DRAFT", "PERLU_PERBAIKAN"].includes(status);
  const hasSavedDistribution = Array.isArray(plan.alokasi_dpm_list) && plan.alokasi_dpm_list.length > 0;
  const allDpmsSubmitted = plan.semua_dpm_sudah_kirim === true;
  const canSubmitPlan = plan.can_submit_plan === true && allDpmsSubmitted && totalRoCount > 0;
  const dpmRoEditable = ["BELUM_DIALOKASIKAN", "DRAFT", "PERLU_PERBAIKAN"].includes(status);
  const stageIndex = stages.findIndex((stage) => stage.key === status);
  const requiredRole = stageIndex === 0 ? "ro_verifikator_teknis" : stageIndex === 1 ? "kepala_bagian_umum" : stageIndex === 2 ? "pimpinan" : "";
  const canValidate = validationMode && (status === "MENUNGGU_VALIDASI_LAYANAN" && ["superadmin", "ro_verifikator_teknis"].includes(role)
    || status === "MENUNGGU_VALIDASI_UMUM" && ["superadmin", "kepala_bagian_umum"].includes(role)
    || status === "MENUNGGU_VALIDASI_PIMPINAN" && ["superadmin", "pimpinan"].includes(role));
  const canOpenUnifiedValidation = ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(role);
  const stagePath = stageIndex === 0 ? "validasi-layanan" : stageIndex === 1 ? "validasi-umum" : "validasi-pimpinan";
  const completedStageIndex = status === "DISETUJUI" ? 3 : stageIndex;
  const lines: Row[] = Array.isArray(plan.rincian_layanan) ? plan.rincian_layanan as Row[] : [];
  const samples: Row[] = Array.isArray(plan.perconto_list) ? plan.perconto_list as Row[] : [];
  const assignedIds = draft.flatMap((item) => item.work_items.map((line) => line.retail_job_item_id));
  const assignedCount = new Set(assignedIds).size;
  const analysesComplete = assignedCount === lines.length && assignedIds.length === lines.length;
  const valueComplete = allocated === totalJob;
  const distributionReady = draft.length > 0
    && valueComplete
    && analysesComplete
    && draft.every((item) => item.nama_job.trim() && item.unit_kerja_id && Number(item.nilai_alokasi) > 0)
    && !draft.some((item) => item.tanggal_mulai && item.tanggal_selesai && item.tanggal_mulai > item.tanggal_selesai);

  function updateDpm(index: number, patch: Partial<DpmDraft>) {
    setDraft((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const next = { ...item, ...patch };
      if (patch.unit_kerja_id && patch.unit_kerja_id !== item.unit_kerja_id) next.ro_list = [];
      return next;
    }));
  }
  function updateDraftRo(dpmIndex: number, roIndex: number, patch: Partial<RoDraft>) {
    setDraft((current) => current.map((item, index) => {
      if (index !== dpmIndex) return item;
      return { ...item, ro_list: item.ro_list.map((ro, rowIndex) => rowIndex === roIndex ? { ...ro, ...patch } : ro) };
    }));
  }
  function updateWorkItem(dpmIndex: number, itemId: string, checked: boolean) {
    setDraft((current) => current.map((item, index) => {
      if (index !== dpmIndex) return item;
      const found = item.work_items.find((line) => line.retail_job_item_id === itemId);
      return { ...item, work_items: checked
        ? found ? item.work_items : [...item.work_items, { retail_job_item_id: itemId, perconto_id: "" }]
        : item.work_items.filter((line) => line.retail_job_item_id !== itemId) };
    }));
  }
  function updateItemSample(dpmIndex: number, itemId: string, percontoId: string) {
    setDraft((current) => current.map((item, index) => index !== dpmIndex ? item : ({ ...item, work_items: item.work_items.map((line) => line.retail_job_item_id === itemId ? { ...line, perconto_id: percontoId } : line) })));
  }
  function updateRo(allocationId: string, roIndex: number, patch: Partial<RoDraft>) {
    setRoDrafts((current) => ({ ...current, [allocationId]: (current[allocationId] ?? [emptyRo()]).map((ro, index) => index === roIndex ? { ...ro, ...patch } : ro) }));
  }
  function distributionPayload() {
    return { alokasi_dpm: draft.map((item) => ({
      unit_kerja_id: item.unit_kerja_id,
      nama_job: item.nama_job.trim(),
      program: item.program,
      tanggal_mulai: item.tanggal_mulai || undefined,
      tanggal_selesai: item.tanggal_selesai || undefined,
      nilai_alokasi: Number(item.nilai_alokasi),
      retail_job_item_ids: item.work_items.map((line) => line.retail_job_item_id),
      sample_mapping: item.work_items.filter((line) => line.perconto_id).map((line) => ({ retail_job_item_id: line.retail_job_item_id, perconto_id: line.perconto_id })),
      ...(item.ro_list.length ? { ro_list: item.ro_list.map((ro) => ({ mak_id: ro.mak_id, nilai_rencana: Number(ro.nilai_rencana) })) } : {}),
    })) };
  }
  async function saveDistribution() {
    if (!draft.length || draft.some((item) => !item.nama_job.trim() || !item.unit_kerja_id || !Number(item.nilai_alokasi))) { setError("Lengkapi nama Job, DPM, dan nilai alokasi pekerjaan."); return; }
    if (draft.some((item) => item.tanggal_mulai && item.tanggal_selesai && item.tanggal_mulai > item.tanggal_selesai)) { setError("Tanggal selesai setiap Job harus sama atau setelah tanggal mulai."); return; }
    if (!valueComplete) { setError(`Jumlah alokasi semua Job harus tepat sama dengan nilai kontrak ${rupiah(totalJob)}.`); return; }
    if (assignedIds.length !== assignedCount) { setError("Ada analisis/pengujian yang dipilih lebih dari sekali. Tetapkan setiap rincian ke satu Job saja."); return; }
    for (const item of draft) {
      if (!item.ro_list.length) continue;
      if (item.ro_list.some((ro) => !ro.mak_id || !(Number(ro.nilai_rencana) > 0))) { setError(`Lengkapi MAK dan pagu RO untuk Job ${item.nama_job}, atau hapus RO jika belum diperlukan.`); return; }
      if (item.ro_list.reduce((sum, ro) => sum + Number(ro.nilai_rencana), 0) > Number(item.nilai_alokasi)) { setError(`Total pagu RO untuk Job ${item.nama_job} tidak boleh melebihi nilai alokasi Job.`); return; }
    }
    setBusyKey("distribution"); setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(distributionPayload()) });
      setDistributionEditing(false);
      await load(); onChanged();
    } catch (cause) { setError(apiErrorMessage(cause, "Pembagian analisis ke Job gagal disimpan.")); }
    finally { setBusyKey(""); }
  }
  async function saveDpmRo(allocation: Row, send: boolean) {
    const allocationId = String(allocation.id);
    const roList = (roDrafts[allocationId] ?? []).filter((ro) => ro.mak_id || Number(ro.nilai_rencana) > 0);
    if (roList.some((ro) => !ro.mak_id || !(Number(ro.nilai_rencana) > 0))) { setError("Lengkapi MAK dan pagu pada setiap RO, atau hapus baris RO jika belum diperlukan."); return; }
    if (!send && !roList.length) { setError("Belum ada RO untuk disimpan. Job dapat berjalan tanpa RO."); return; }
    const allocationValue = Number(allocation.nilai_alokasi ?? 0);
    const roValue = roList.reduce((sum, ro) => sum + Number(ro.nilai_rencana || 0), 0);
    if (roValue > allocationValue) { setError(`Total pagu RO ${rupiah(roValue)} melebihi alokasi Job ${rupiah(allocationValue)}.`); return; }
    setBusyKey(allocationId); setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/alokasi/${encodeURIComponent(allocationId)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ro_list: roList.map((ro) => ({ mak_id: ro.mak_id, nilai_rencana: Number(ro.nilai_rencana) })) }) });
      if (send) await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/alokasi/${encodeURIComponent(allocationId)}/kirim`, { method: "POST" });
      await load(); onChanged();
    } catch (cause) { setError(apiErrorMessage(cause, "RO/MAK Job gagal disimpan.")); }
    finally { setBusyKey(""); }
  }
  async function submitPlan() {
    setBusyKey("submit-plan"); setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/kirim`, { method: "POST" });
      await load(); onChanged();
    } catch (cause) { setError(apiErrorMessage(cause, "Pembagian Job atau pengajuan RO belum dapat diselesaikan.")); }
    finally { setBusyKey(""); }
  }
  async function startLegacyPlan() {
    setBusyKey("start"); setError("");
    try { await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/mulai`, { method: "POST" }); await load(); onChanged(); }
    catch (cause) { setError(apiErrorMessage(cause, "Pembagian Job belum dapat dimulai.")); }
    finally { setBusyKey(""); }
  }
  async function review(approved: boolean) {
    if (!approved && !reviewNote.trim()) { setNoteRequired(true); return; }
    setBusyKey("review"); setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(jobId)}/rencana-ro/${stagePath}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ disetujui: approved, catatan: reviewNote.trim() || undefined }) });
      setReviewNote(""); setNoteRequired(false); await load(); onChanged();
    } catch (cause) { setError(apiErrorMessage(cause, "Validasi rencana RO gagal disimpan.")); }
    finally { setBusyKey(""); }
  }

  function cancelDistributionEdit() {
    if (busyKey === "distribution") return;
    if (hasSavedDistribution) setDraft(draftFrom(plan, plan));
    setDistributionEditing(false);
    setError("");
  }

  const allocations: Row[] = Array.isArray(plan.alokasi_dpm_list) ? plan.alokasi_dpm_list as Row[] : [];
  const activeRoleLabel = requiredRole === "ro_verifikator_teknis" ? "Verifikator RO Teknis" : requiredRole === "kepala_bagian_umum" ? "Kepala Bagian Umum" : requiredRole === "pimpinan" ? "Pimpinan" : "";
  const costByAlloc = allocations.reduce((sum, allocation) => sum + (allocation.ro_list as Row[]).reduce((roSum, ro) => roSum + Number(ro.nilai_rencana ?? 0), 0), 0);
  const submittedAllocationCount = allocations.filter((allocation) => (allocation.ro_list as Row[]).length > 0 && Boolean(allocation.ro_diajukan_pada)).length;
  const jobOutput = inferJobOutput(plan.kategori_job, plan.ada_sampel) ?? plan.jenis_bukti_hasil ?? null;

  return <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-slate-50/80 px-5 py-4 sm:px-6">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Pembagian Job Retail</p><h2 className="mt-1 font-semibold">Bagi pekerjaan ke DPM</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">KJL menentukan lingkup setiap Job. Bagi analisis dan nilai kontrak ke DPM pemiliknya. Pembagian Job tidak masuk antrean persetujuan; RO/MAK dapat dibuat terpisah bila diperlukan dan validasinya hanya untuk RO.</p><p className="mt-2 text-sm"><span className="font-medium">Ketentuan order ini:</span> <span className="text-muted-foreground">{jobOutputLabel(jobOutput)}. Analisis KJL dipetakan ke Job; tidak memakai notulen atau termin. RO opsional.</span></p></div>
      <div className="flex flex-wrap items-center gap-2">
        {canOpenUnifiedValidation && !validationMode && showQueueLink && <Link href="/dashboard/proyek/validasi-ro?sumber=RETAIL" className="inline-flex h-9 items-center rounded-lg border bg-background px-3 text-xs font-medium text-sky-800 transition-colors hover:bg-sky-50">Buka antrean validasi RO</Link>}
        <StatusBadge status={status === "DISETUJUI" || (jobSplitComplete && totalRoCount === 0) ? "ok" : status.startsWith("MENUNGGU") || status === "DRAFT" ? "warn" : status === "DITOLAK" ? "danger" : "neutral"}>{jobSplitComplete && totalRoCount === 0 ? "Pembagian Job selesai · RO opsional" : statusNames[status] ?? statusNames.LEGACY}</StatusBadge>
      </div>
    </div>
    <div className="space-y-5 p-5 sm:p-6">
      {loading ? <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><LoaderCircle size={16} className="animate-spin" /> Memuat pembagian Job...</div> : <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Nilai kontrak Retail</p><p className="mt-1 font-semibold tabular-nums">{rupiah(totalJob)}</p></div>
          <div className="rounded-xl border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Nilai pekerjaan teralokasi</p><p className="mt-1 font-semibold tabular-nums">{rupiah(allocated || plan.total_alokasi_job || 0)}</p></div>
          <div className="rounded-xl border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">Pagu RO yang disusun DPM</p><p className="mt-1 font-semibold tabular-nums">{rupiah(plan.total_biaya_ro ?? costByAlloc)}</p></div>
          <div className="rounded-xl border bg-emerald-50/70 p-3"><p className="text-xs text-emerald-800">Margin indikatif</p><p className="mt-1 font-semibold tabular-nums text-emerald-900">{rupiah(plan.margin_indikatif ?? (Number(plan.total_alokasi_job ?? allocated) - Number(plan.total_biaya_ro ?? costByAlloc)))}</p></div>
        </div>

        <nav aria-label="Langkah pembagian Job dan RO" className={`grid gap-2 rounded-xl border bg-slate-50/70 p-2 ${totalRoCount > 0 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <a href="#retail-job-distribution" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${allocations.length ? "bg-emerald-100 text-emerald-800" : "bg-sky-100 text-sky-800"}`}>{allocations.length ? <Check size={15} /> : "1"}</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">Bagi dan simpan Job</span><span className="mt-0.5 block text-xs text-muted-foreground">Tetapkan analisis, nilai, dan DPM.</span></span>
          </a>
          <a href="#retail-job-ro" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${allocations.length ? "bg-sky-100 text-sky-800" : "bg-muted text-muted-foreground"}`}>2</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">RO/MAK opsional</span><span className="mt-0.5 block text-xs text-muted-foreground">Hanya jika dana perlu direncanakan melalui RO.</span></span>
          </a>
          {totalRoCount > 0 && <a href="#retail-job-validation" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${stageIndex >= 0 ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground"}`}>3</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">Validasi RO</span><span className="mt-0.5 block text-xs text-muted-foreground">Pemeriksaan hanya untuk RO yang sudah dibuat.</span></span>
          </a>}
        </nav>

        {totalRoCount > 0 && <ol id="retail-job-validation" className="scroll-mt-24 grid gap-2 sm:grid-cols-3">
          {stages.map((stage, index) => {
            const reviewer = plan[stage.reviewer] as Row | null; const date = plan[stage.date]; const done = completedStageIndex > index; const active = completedStageIndex === index;
            return <li key={stage.key} className={`rounded-xl border p-3 ${done ? "border-emerald-200 bg-emerald-50/50" : active ? "border-sky-300 bg-sky-50/70 ring-1 ring-sky-100" : "bg-muted/10"}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">{done ? <Check size={16} className="text-emerald-700" /> : active ? <Clock3 size={16} className="text-sky-700" /> : <span className="size-4 rounded-full border" />}{stage.label}</div>
              <p className="mt-2 text-xs text-muted-foreground">{reviewer?.nama ? `Diperiksa oleh ${reviewer.nama}${date ? ` · ${new Date(String(date)).toLocaleDateString("id-ID")}` : ""}` : done ? "Disetujui" : active ? "Menunggu pemeriksaan role ini" : "Belum dimulai"}</p>
            </li>;
          })}
        </ol>}
        {plan.catatan_rencana_ro && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Catatan pemeriksaan: {String(plan.catatan_rencana_ro)}</p>}

        {hasSavedDistribution && <div id="retail-job-distribution" className="scroll-mt-24 space-y-4 rounded-xl border p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h3 className="font-semibold">Pembagian Job tersimpan</h3><p className="mt-1 text-sm text-muted-foreground">Rincian pekerjaan, pemilik DPM, analisis KJL, dan nilai alokasi yang sudah ditetapkan.</p></div>
            {distributionEditable && <Button type="button" size="sm" variant="outline" onClick={() => { setError(""); setDistributionEditing(true); }}><Save size={14} /> Ubah alokasi Job</Button>}
          </div>
          <div className="divide-y overflow-hidden rounded-lg border">
            {allocationsForPlan(plan).map((allocation, index) => {
              const assignedLines: Row[] = Array.isArray(allocation.rincian_layanan) ? allocation.rincian_layanan as Row[] : [];
              return <article key={String(allocation.id ?? index)} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(9rem,0.75fr)_minmax(9rem,0.65fr)] sm:items-start sm:p-4">
                <div className="min-w-0"><p className="text-sm font-semibold">{allocation.nomor_job ?? `Job ${index + 1}`} · {allocation.nama_job || "Nama Job belum diisi"}</p><p className="mt-1 text-xs text-muted-foreground">{allocation.unit_kerja?.kode_dpm ?? allocation.unit_kerja?.kode_unit} · {allocation.unit_kerja?.nama_unit ?? "DPM belum ditentukan"}</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{assignedLines.map((line) => <li key={String(line.id)} className="break-words">{line.nama_layanan}{line.parameter_uji ? ` · ${line.parameter_uji}` : ""}{line.perconto?.nomor_perconto ? ` · Perconto ${line.perconto.nomor_perconto}` : line.id_sampel ? ` · Sampel ${line.id_sampel}` : ""}</li>)}</ul>
                </div>
                <div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-semibold tabular-nums">{rupiah(allocation.nilai_alokasi)}</p></div>
                <div><p className="text-xs text-muted-foreground">Periode</p><p className="mt-1 text-sm">{allocation.tanggal_mulai ? new Date(String(allocation.tanggal_mulai)).toLocaleDateString("id-ID") : "Belum ditentukan"} – {allocation.tanggal_selesai ? new Date(String(allocation.tanggal_selesai)).toLocaleDateString("id-ID") : "Belum ditentukan"}</p></div>
              </article>;
            })}
          </div>
          {!distributionEditable && <p className="text-xs text-muted-foreground">Pembagian Job dikunci setelah diselesaikan. Jika perlu mengubah alokasi KJL atau DPM, lakukan revisi Job; rencana RO dapat dikelola terpisah.</p>}
        </div>}

        {distributionEditable && !hasSavedDistribution && <section className="flex flex-col gap-4 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50/80 to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800"><BriefcaseBusiness size={18} /></span><div><h3 className="font-semibold">Siapkan Job per DPM</h3><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Bagi seluruh nilai kontrak ke Job, tetapkan DPM pemilik, lalu petakan setiap analisis KJL ke Job yang mengerjakannya. RO/MAK tidak wajib dan bisa diajukan kemudian saat pekerjaan berjalan.</p><p className="mt-2 text-xs text-muted-foreground">Prasyarat: KJL disetujui Ketua Kelompok dan kontrak Retail sudah tercatat.</p></div></div>
          <Button type="button" className="shrink-0" onClick={() => { setError(""); setDistributionEditing(true); }}><Plus size={15} /> Mulai alokasi Job</Button>
        </section>}

        <Modal
          open={distributionEditable && distributionEditing}
          onClose={cancelDistributionEdit}
          title="Bagi Job dan lingkup KJL"
          description="Nomor Job dibuat otomatis. Bagi nilai kontrak dan lingkup KJL ke DPM. RO/MAK boleh disiapkan sekarang atau diajukan kemudian saat diperlukan."
          size="xl"
          bodyClassName="space-y-4"
          footer={<>
            {!distributionReady && <p className="mr-auto min-w-0 flex-1 basis-full text-xs font-medium text-amber-800 sm:basis-auto">{!currentKjlStatus || currentKjlStatus !== "DISETUJUI" ? "Menunggu persetujuan Ketua Kelompok atas KJL." : !contractRecorded ? "Catat kontrak Retail sebelum membagi nilai ke Job." : !valueComplete ? `Nilai seluruh Job harus sama dengan nilai kontrak ${rupiah(totalJob)}.` : !analysesComplete ? `Petakan setiap analisis KJL ke satu Job (${assignedCount}/${lines.length} terpetakan).` : "Lengkapi nama Job, DPM, nilai alokasi, dan periode dengan benar."}</p>}
            <Button type="button" variant="outline" disabled={busyKey === "distribution"} onClick={cancelDistributionEdit}>Batal</Button>
            <Button type="button" disabled={busyKey === "distribution" || !distributionReady || currentKjlStatus !== "DISETUJUI" || !contractRecorded} onClick={() => void saveDistribution()}>{busyKey === "distribution" ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} {hasSavedDistribution ? "Simpan perubahan Job" : "Simpan pembagian Job"}</Button>
          </>}
        >
        {distributionEditable && distributionEditing && <div id="retail-job-distribution-editor" className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4"><h3 className="font-semibold">Pembagian analisis dan nilai pekerjaan</h3><p className="mt-1 text-sm text-muted-foreground">Buat Job, tetapkan DPM, lalu tempatkan setiap rincian KJL pada Job yang mengerjakannya. Nilai seluruh Job harus sama dengan nilai kontrak. RO/MAK opsional: pilih tambah RO pada Job jika sudah perlu disusun sekarang; jika tidak, DPM bisa mengajukannya kemudian saat pekerjaan berjalan.</p></div>
          {currentKjlStatus !== "DISETUJUI" && <Alert><AlertDescription>KJL harus disetujui Ketua Kelompok sebelum pembagian Job dapat dibuat.</AlertDescription></Alert>}
          {currentKjlStatus === "DISETUJUI" && !contractRecorded && <Alert><AlertDescription>Catat kontrak Retail lebih dahulu. Setelah itu nilai kontrak dapat dibagi ke beberapa Job.</AlertDescription></Alert>}
          {currentKjlStatus === "DISETUJUI" && contractRecorded && <>
            {draft.map((item, index) => {
              const selectedIds = new Set(item.work_items.map((line) => line.retail_job_item_id));
              const takenElsewhere = new Set(draft.flatMap((other, otherIndex) => otherIndex === index ? [] : other.work_items.map((line) => line.retail_job_item_id)));
              const selectedDpm = dpms.find((unit) => String(unit.id) === item.unit_kerja_id);
              const canManageRo = selectedDpm?.can_manage_ro === true;
              const otherJobValue = allocated - (Number(item.nilai_alokasi) || 0);
              const availableForJob = totalJob - otherJobValue;
              const roLines = item.ro_list.map((ro, roIndex) => ({ key: String(roIndex), mak_id: ro.mak_id, value: ro.nilai_rencana }));
              const directCost = item.ro_list.reduce((sum, line) => sum + (Number(line.nilai_rencana) || 0), 0);
              const marginRatio = Number(item.nilai_alokasi) > 0 ? ((Number(item.nilai_alokasi) - directCost) / Number(item.nilai_alokasi)) * 100 : null;
              return <JobRoSplitEditor
                key={"retail-job-" + index}
                title={"Job " + String(index + 1).padStart(2, "0")}
                ownerId={item.unit_kerja_id}
                ownerOptions={dpms.map((unit) => ({ value: String(unit.id), label: String(unit.nama_unit ?? "Unit kerja") + (unit.kode_dpm || unit.kode_unit ? " · " + (unit.kode_dpm ?? unit.kode_unit) : "") }))}
                ownerEditable
                onOwnerChange={(value) => updateDpm(index, { unit_kerja_id: value })}
                ownerHelp="DPM menjadi pemilik Job ini. Pengajuan RO/MAK dapat dilakukan terpisah jika dibutuhkan."
                jobValue={item.nilai_alokasi}
                jobValueInvalid={!(Number(item.nilai_alokasi) > 0) || Number(item.nilai_alokasi) > availableForJob}
                jobValueEditable
                onJobValueChange={(value) => updateDpm(index, { nilai_alokasi: value })}
                jobValueHelp={"Maksimum " + rupiah(Math.max(0, availableForJob)) + ". Seluruh Job harus menghabiskan nilai kontrak."}
                jobName={item.nama_job}
                jobNameEditable
                onJobNameChange={(value) => updateDpm(index, { nama_job: value })}
                makOptions={[]}
                lines={roLines}
                linesEditable={canManageRo}
                showRoSection={item.ro_list.length > 0}
                allowRemoveLastRo
                amountLabel="Pagu RO"
                onLineChange={(key, field, value) => field === "mak_id" ? updateDraftRo(index, Number(key), { mak_id: value }) : updateDraftRo(index, Number(key), { nilai_rencana: value })}
                onAddLine={() => updateDpm(index, { ro_list: [...item.ro_list, emptyRo()] })}
                onRemoveLine={(key) => updateDpm(index, { ro_list: item.ro_list.filter((_, rowIndex) => rowIndex !== Number(key)) })}
                addRoLabel="Tambah RO split"
                canRemoveJob={draft.length > 1}
                onRemoveJob={() => setDraft((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                costLabel="Total pagu RO"
                marginLabel="Margin indikatif"
                showSummary={item.ro_list.some((ro) => ro.mak_id || Number(ro.nilai_rencana) > 0)}
                footer={item.ro_list.length && marginRatio !== null && marginRatio < 60 ? <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Margin indikatif di bawah 60%. Ini hanya peringatan dan tidak menghalangi penyimpanan.</p> : null}
              >
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Program</span><Input value={item.program || "BU"} readOnly className="bg-muted/30 text-muted-foreground" /></label>
                  <div className="grid gap-3 sm:grid-cols-2"><label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Tanggal mulai</span><Input type="date" value={item.tanggal_mulai} onChange={(event) => updateDpm(index, { tanggal_mulai: event.target.value })} /></label><label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Tanggal selesai</span><Input type="date" value={item.tanggal_selesai} onChange={(event) => updateDpm(index, { tanggal_selesai: event.target.value })} /></label></div>
                </div>
                <div className="min-w-0 space-y-2.5 rounded-lg border bg-background p-3 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Analisis/pengujian KJL</p><span className="text-xs text-muted-foreground">{selectedIds.size} dipilih · {lines.length} total</span></div>
                  {lines.length ? <div className="divide-y rounded-lg border">{lines.map((line) => {
                    const id = String(line.id); const selected = selectedIds.has(id); const disabled = takenElsewhere.has(id);
                    const selection = item.work_items.find((entry) => entry.retail_job_item_id === id);
                    return <div key={id} className={"grid min-w-0 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:items-center " + (disabled ? "bg-slate-50 opacity-60" : "")}>
                      <label className="flex min-w-0 items-start gap-2 text-sm"><input type="checkbox" className="mt-1 shrink-0" checked={selected} disabled={disabled} onChange={(event) => updateWorkItem(index, id, event.target.checked)} /><span className="min-w-0 break-words"><span className="block font-medium">{line.nama_layanan}</span><span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{[line.parameter_uji, line.metode_uji, (line.jumlah ?? 1) + " " + (line.satuan ?? "sampel"), line.id_sampel ? "ID sampel: " + line.id_sampel : "Sampel belum ditentukan"].filter(Boolean).join(" · ")}</span>{disabled && <span className="mt-1 block text-xs text-sky-700">Sudah dialokasikan ke Job lain</span>}</span></label>
                      {selected && <label className="grid min-w-0 gap-1.5 text-xs text-muted-foreground">Perconto diterima untuk analisis ini<FilterCombobox options={[{ value: "", label: "Belum dipetakan / belum diterima" }, ...samples.map((sample) => ({ value: String(sample.id), label: sample.nomor_perconto + " · " + sample.sifat_perconto, badges: [sample.jumlah + " " + sample.satuan] }))]} value={selection?.perconto_id ?? ""} onValueChange={(value) => updateItemSample(index, id, value)} label="Pilih perconto" /></label>}
                    </div>;
                  })}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">KJL ini belum memiliki rincian analisis/pengujian untuk dibagi.</p>}
                </div>
                {canManageRo && item.ro_list.length === 0 ? <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/10 px-3 py-3"><p className="text-sm text-muted-foreground">RO tidak wajib. Tambahkan sekarang hanya jika pagu dan MAK sudah akan diajukan.</p><Button type="button" size="sm" variant="outline" onClick={() => updateDpm(index, { ro_list: [emptyRo()] })}><Plus size={14} /> Tambah RO/MAK (opsional)</Button></div> : null}
              </JobRoSplitEditor>;
            })}
            <Button type="button" variant="outline" disabled={draft.length >= 30} onClick={() => setDraft((current) => [...current, emptyDpm(String(plan.unit_pelaksana_id ?? ""))])}><Plus size={15} /> Tambah Job</Button>
            <div className={`grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2 xl:grid-cols-4 ${valueComplete && analysesComplete ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/70"}`}>
              <div><p className="text-xs text-muted-foreground">Nilai kontrak</p><p className="mt-1 font-semibold tabular-nums">{rupiah(totalJob)}</p></div>
              <div><p className="text-xs text-muted-foreground">Nilai Job dibagi</p><p className="mt-1 font-semibold tabular-nums">{rupiah(allocated)}</p></div>
              <div><p className="text-xs text-muted-foreground">Sisa nilai kontrak</p><p className={`mt-1 font-semibold tabular-nums ${totalJob - allocated < 0 ? "text-rose-700" : totalJob - allocated === 0 ? "text-emerald-700" : "text-amber-800"}`}>{rupiah(totalJob - allocated)}</p></div>
              <div><p className="text-xs text-muted-foreground">Analisis dialokasikan</p><p className="mt-1 font-semibold">{assignedCount}/{lines.length}</p></div>
            </div>
            <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">Job dan lingkup KJL langsung tersimpan setelah form ini dikirim. RO/MAK dapat dikosongkan. Saat Job berjalan, DPM dapat menyusun RO dari bagian Rencana RO; hanya RO yang diajukan yang masuk antrean <span className="font-medium text-foreground">Proyek &amp; RO → Validasi RO</span>.</div>
          </>}
        </div>}
        </Modal>

        <div id="retail-job-ro" className="scroll-mt-24 space-y-4 rounded-xl border p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Langkah 2 · opsional</p><h3 className="mt-1 font-semibold">Rencana RO/MAK per Job</h3><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Pembagian Job selesai tanpa menunggu RO. DPM dapat menambahkan RO untuk Job miliknya kapan diperlukan; jika ada RO, hanya rencana RO yang dikirim ke jalur validasi.</p></div>
            {totalRoCount > 0 && <StatusBadge status={allDpmsSubmitted ? "ok" : "warn"}>{submittedAllocationCount} DPM sudah mengajukan RO</StatusBadge>}
          </div>
          {allocations.length === 0 ? <Alert><AlertDescription>RO belum bisa diisi karena pembagian Job belum disimpan. Selesaikan langkah 1 terlebih dahulu; setelah Job dan DPM tersimpan, kartu isian RO tiap DPM akan muncul di sini.</AlertDescription></Alert> : <>
          {allocations.map((allocation) => {
            const allocationId = String(allocation.id); const linesForJob: Row[] = Array.isArray(allocation.rincian_layanan) ? allocation.rincian_layanan as Row[] : [];
            const roList: Row[] = Array.isArray(allocation.ro_list) ? allocation.ro_list as Row[] : [];
            const localRos = roDrafts[allocationId] ?? roList.map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") }));
            const canEditRo = allocation.can_manage_ro === true && dpmRoEditable && status !== "LEGACY";
            const submitted = Boolean(allocation.ro_diajukan_pada);
            const isRoEditing = roEditing[allocationId] ?? roList.length === 0;
            const showRoEditor = canEditRo && isRoEditing;
            const hasRoDraftInput = localRos.some((ro) => ro.mak_id || Number(ro.nilai_rencana) > 0);
            const roDraftChanged = localRos.length !== roList.length || localRos.some((ro, index) => ro.mak_id !== String(roList[index]?.mak_id ?? "") || Number(ro.nilai_rencana || 0) !== Number(roList[index]?.nilai_rencana ?? 0));
            const canConfirmAllocation = hasRoDraftInput && (!submitted || roDraftChanged);
            const allocationValue = Number(allocation.nilai_alokasi ?? 0);
            const ownerLabel = [allocation.unit_kerja?.kode_dpm ?? allocation.unit_kerja?.kode_unit, allocation.unit_kerja?.nama_unit].filter(Boolean).join(" · ");
            const displayedRos = showRoEditor ? localRos : roList.map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") }));
            const lines = displayedRos.map((ro, index) => ({ key: String(index), mak_id: ro.mak_id, value: ro.nilai_rencana }));
            const roTotal = displayedRos.reduce((sum, ro) => sum + Number(ro.nilai_rencana || 0), 0);
            const marginPercent = allocationValue > 0 ? ((allocationValue - roTotal) / allocationValue) * 100 : null;
            return <JobRoSplitEditor
              key={allocationId}
              title={allocation.nama_job || "Job tanpa nama"}
              number={allocation.nomor_job}
              ownerId={String(allocation.unit_kerja_id ?? "")}
              ownerLabel={ownerLabel || "DPM belum ditentukan"}
              ownerOptions={[]}
              ownerEditable={false}
              ownerHelp="RO diisi oleh DPM pemilik Job ini."
              jobValue={allocationValue}
              jobValueEditable={false}
              jobName={String(allocation.nama_job ?? "")}
              jobNameLabel="Nama Job"
              jobNameRequired={false}
              jobNameEditable={false}
              jobNameHelp={allocation.program ? "Program " + allocation.program : undefined}
              makOptions={maks.map((mak) => ({ value: String(mak.id), label: [mak.kode_mak, mak.nama_mak].filter(Boolean).join(" · ") }))}
              lines={lines}
              linesEditable={showRoEditor}
              allowRemoveLastRo
              addRoLabel="Tambah RO"
              amountLabel="Pagu RO"
              onLineChange={(key, field, value) => field === "mak_id" ? updateRo(allocationId, Number(key), { mak_id: value }) : updateRo(allocationId, Number(key), { nilai_rencana: value })}
              onAddLine={() => setRoDrafts((current) => ({ ...current, [allocationId]: [...localRos, emptyRo()] }))}
              onRemoveLine={(key) => setRoDrafts((current) => ({ ...current, [allocationId]: localRos.filter((_, rowIndex) => rowIndex !== Number(key)) }))}
              headerAccessory={<StatusBadge status={submitted ? "ok" : roList.length ? "warn" : "neutral"}>{submitted && roList.length ? "RO diajukan" : roList.length ? "Draft RO DPM" : "RO opsional"}</StatusBadge>}
              showSummary={(showRoEditor && hasRoDraftInput) || roList.length > 0}
              costLabel={showRoEditor ? "Total pagu RO" : "Total pagu RO tersimpan"}
              marginLabel="Sisa margin indikatif"
              footer={showRoEditor ? <div className="space-y-3">
                {marginPercent !== null && marginPercent < 60 && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Margin indikatif {marginPercent.toFixed(1)}% dari nilai Job, di bawah 60%. Ini hanya peringatan; RO tetap dapat disimpan atau dikirim.</div>}
                <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Pagu RO tidak boleh melebihi nilai alokasi Job. Pembagian Job sudah tersimpan. Ajukan RO untuk validasi hanya jika diperlukan.</p><div className="flex flex-wrap gap-2">{roList.length > 0 && <Button type="button" size="sm" variant="outline" disabled={busyKey === allocationId} onClick={() => { setRoDrafts((current) => ({ ...current, [allocationId]: roList.map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") })) })); setRoEditing((current) => ({ ...current, [allocationId]: false })); }}>Batal</Button>}{(roList.length > 0 || hasRoDraftInput) && <Button type="button" size="sm" variant="outline" disabled={busyKey === allocationId} onClick={() => void saveDpmRo(allocation, false)}>{busyKey === allocationId ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />} Simpan RO</Button>}{hasRoDraftInput && <Button type="button" size="sm" disabled={busyKey === allocationId || !canConfirmAllocation} onClick={() => void saveDpmRo(allocation, true)}>{busyKey === allocationId ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />} {submitted && !roDraftChanged ? "RO sudah diajukan" : "Simpan & ajukan RO"}</Button>}</div></div>
              </div> : <div className="space-y-2">
                {canEditRo && roList.length > 0 && <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{submitted ? "Bagian ini sudah dikirim; masih dapat diubah sebelum paket diajukan untuk validasi." : "Draft RO dapat diubah sebelum dikirim ke pengaju."}</p><Button type="button" size="sm" variant="outline" onClick={() => { setError(""); setRoEditing((current) => ({ ...current, [allocationId]: true })); }}><Save size={14} /> Ubah RO/MAK</Button></div>}
                {!canEditRo && !submitted && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted-foreground">RO diisi oleh DPM pemilik Job ini. Gunakan akun DPM tersebut untuk mengisi RO/MAK.</p>}
                {submitted && roList.length > 0 && <p className="text-xs text-emerald-800">RO diajukan {new Date(String(allocation.ro_diajukan_pada)).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.</p>}
                {status === "DISETUJUI" && roList.filter((ro) => ro.status_ro === "AKTIF").map((ro) => <Button key={String(ro.id)} size="sm" variant="outline" render={<Link href={"/dashboard/pbj?buat=1&ro_id=" + encodeURIComponent(String(ro.id))} />}><CircleDollarSign size={14} /> Catat kebutuhan PBJ · {ro.kode_ro}</Button>)}
              </div>}
            >
              <div className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-xs font-semibold text-slate-700">Lingkup yang ditugaskan</p>{linesForJob.length ? <ul className="mt-1 space-y-1 text-sm">{linesForJob.map((line) => <li key={String(line.id)}>{line.nama_layanan}{line.parameter_uji ? " · " + line.parameter_uji : ""}{line.perconto ? " · Perconto " + line.perconto.nomor_perconto : line.id_sampel ? " · ID sampel " + line.id_sampel : " · Perconto belum dipetakan"}</li>)}</ul> : <p className="mt-1 text-sm text-muted-foreground">Belum ada analisis/pengujian yang ditugaskan.</p>}</div>
            </JobRoSplitEditor>;
          })}
          </>}
          {totalRoCount > 0 && ["DRAFT", "PERLU_PERBAIKAN"].includes(status) && <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${allDpmsSubmitted ? "border-emerald-200 bg-emerald-50/60" : "border-amber-200 bg-amber-50/70"}`}>
            <div className="min-w-0">
              <p className="font-semibold">{allDpmsSubmitted ? totalRoCount === 0 ? jobSplitComplete ? "Pembagian Job selesai" : "Job siap diselesaikan" : "Pembagian Job selesai · RO siap divalidasi" : "Menunggu pengajuan RO dari DPM"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{allDpmsSubmitted ? totalRoCount === 0 ? "Semua lingkup KJL sudah dibagikan ke DPM. Tidak ada tahap persetujuan Job dan RO tidak wajib; RO dapat dibuat kemudian jika diperlukan." : "Job sudah dibagi. Tombol ini mengirim rencana RO saja ke antrean validasi." : "Pembagian Job sudah tersimpan. Hanya DPM yang membuat RO perlu mengajukan rencana RO untuk validasi."}</p>
            </div>
            {canSubmitPlan && <Button type="button" disabled={busyKey === "submit-plan"} onClick={() => void submitPlan()}>{busyKey === "submit-plan" ? <LoaderCircle size={15} className="animate-spin" /> : canSubmitPlan ? <Send size={15} /> : <Check size={15} />} {canSubmitPlan ? "Kirim RO untuk validasi" : "Selesaikan pembagian Job"}</Button>}
          </div>}
        </div>

        {canValidate && <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <div><p className="text-sm font-semibold">Validasi oleh {activeRoleLabel}</p><p className="mt-1 text-xs text-muted-foreground">Periksa pembagian analisis/pengujian, DPM, nilai Job, MAK, pagu RO, dan pemetaan perconto. Persetujuan Pimpinan mengaktifkan seluruh RO.</p></div>
          <label className="grid gap-1 text-sm">Catatan pemeriksaan{noteRequired ? " · wajib untuk mengembalikan" : " · opsional jika disetujui"}<textarea className="min-h-20 rounded-md border bg-background px-3 py-2 text-sm" maxLength={1000} value={reviewNote} onChange={(event) => { setReviewNote(event.target.value); setNoteRequired(false); }} placeholder="Catatan atau alasan meminta perbaikan" /></label>
          <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busyKey === "review"} onClick={() => void review(false)}><Undo2 size={15} /> Kembalikan ke DPM</Button><Button type="button" disabled={busyKey === "review"} onClick={() => void review(true)}>{busyKey === "review" ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />} Setujui rencana RO</Button></div>
        </div>}


        {status === "DRAFT" && jobSplitComplete && totalRoCount === 0 && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Pembagian Job selesai. Setiap DPM dan lingkup KJL sudah tercatat; pekerjaan dapat lanjut ke pelaksanaan sesuai ketentuan pembayaran di muka.</p>}
        {status === "DISETUJUI" && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Validasi selesai. RO aktif dan belanja Job dapat diajukan melalui alur SLIP.</p>}
        {status === "LEGACY" && <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div><p className="font-semibold text-amber-950">Pembagian analisis, Job, dan RO belum dimulai</p><p className="mt-1 text-sm text-amber-900">Pembagian tersedia setelah KJL disetujui dan kontrak dicatat. Job lama yang sudah mempunyai RO, belanja, atau invoice tidak dipindah otomatis agar histori anggaran tetap utuh.</p></div>
          {plan.legacy_plan_block_reason ? <p className="rounded-lg bg-white/70 px-3 py-2 text-sm text-amber-950">{String(plan.legacy_plan_block_reason)}</p> : null}
          {editor && plan.can_start_rencana_ro === true && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-amber-900">Nilai kontrak akan dibagi ke beberapa Job. Setiap DPM menyusun RO setelah pembagian disimpan.</p><Button type="button" disabled={busyKey === "start"} onClick={() => void startLegacyPlan()}>{busyKey === "start" ? <LoaderCircle size={15} className="animate-spin" /> : <CircleDollarSign size={15} />} Mulai pembagian Job</Button></div>}
        </div>}
      </>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="flex justify-end"><Button type="button" size="sm" variant="ghost" disabled={loading || Boolean(busyKey)} onClick={() => void load()}><ChevronRight size={14} className="rotate-90" /> Muat ulang</Button></div>
    </div>
  </section>;
}
