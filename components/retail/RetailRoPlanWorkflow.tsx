"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Check, ChevronRight, CircleDollarSign, Clock3, LoaderCircle, Plus, Save, Send, Trash2, Undo2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/modal/Modal";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { inferJobOutput, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type RoDraft = { mak_id: string; nilai_rencana: string };
type WorkSelection = { retail_job_item_id: string; perconto_id: string };
type DpmDraft = { unit_kerja_id: string; nama_job: string; program: string; tanggal_mulai: string; tanggal_selesai: string; nilai_alokasi: string; work_items: WorkSelection[]; ro_list: RoDraft[] };

const emptyRo = (): RoDraft => ({ mak_id: "", nilai_rencana: "" });
const emptyDpm = (unit_kerja_id = ""): DpmDraft => ({ unit_kerja_id, nama_job: "", program: "BU", tanggal_mulai: "", tanggal_selesai: "", nilai_alokasi: "", work_items: [], ro_list: [] });
const statusNames: Record<string, string> = {
  LEGACY: "Pembagian Job belum dimulai",
  BELUM_DIALOKASIKAN: "Menunggu pembagian analisis ke Job",
  DRAFT: "DPM menyusun RO masing-masing",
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
      setRoDrafts(Object.fromEntries(allocations.map((allocation) => [String(allocation.id), (Array.isArray(allocation.ro_list) ? allocation.ro_list as Row[] : []).map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") })).concat((allocation.ro_list?.length ?? 0) ? [] : [emptyRo()])])));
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
  const totalCost = useMemo(() => Object.values(roDrafts).flat().reduce((sum, ro) => sum + (Number(ro.nilai_rencana) || 0), 0), [roDrafts]);
  const status = String(plan.status_rencana_ro ?? "LEGACY");
  const distributionEditable = editor && plan.can_edit_distribution === true && ["BELUM_DIALOKASIKAN", "DRAFT", "PERLU_PERBAIKAN"].includes(status);
  const hasSavedDistribution = Array.isArray(plan.alokasi_dpm_list) && plan.alokasi_dpm_list.length > 0;
  const allDpmsSubmitted = plan.semua_dpm_sudah_kirim === true;
  const canSubmitPlan = plan.can_submit_plan === true && allDpmsSubmitted;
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
      if (patch.unit_kerja_id && patch.unit_kerja_id !== item.unit_kerja_id) {
        const mayManage = dpms.find((unit) => String(unit.id) === patch.unit_kerja_id)?.can_manage_ro === true;
        next.ro_list = mayManage ? [emptyRo()] : [];
      }
      return next;
    }));
  }
  function updateDraftRo(dpmIndex: number, roIndex: number, patch: Partial<RoDraft>) {
    setDraft((current) => current.map((item, index) => {
      if (index !== dpmIndex) return item;
      const currentRos = item.ro_list.length ? item.ro_list : [emptyRo()];
      return { ...item, ro_list: currentRos.map((ro, rowIndex) => rowIndex === roIndex ? { ...ro, ...patch } : ro) };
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
      if (item.ro_list.some((ro) => !ro.mak_id || !(Number(ro.nilai_rencana) > 0))) { setError(`Lengkapi MAK dan pagu RO untuk Job ${item.nama_job}.`); return; }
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
    const roList = roDrafts[allocationId] ?? [];
    if (!roList.length || roList.some((ro) => !ro.mak_id || !(Number(ro.nilai_rencana) > 0))) { setError("Pilih MAK dan isi pagu untuk setiap RO Job."); return; }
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
    } catch (cause) { setError(apiErrorMessage(cause, "Paket Job dan RO belum dapat diajukan ke validasi.")); }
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
  const submittedAllocationCount = allocations.filter((allocation) => Boolean(allocation.ro_diajukan_pada)).length;
  const jobOutput = inferJobOutput(plan.kategori_job, plan.ada_sampel) ?? plan.jenis_bukti_hasil ?? null;

  return <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-slate-50/80 px-5 py-4 sm:px-6">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Alokasi Job &amp; RO · Retail / KJL</p><h2 className="mt-1 font-semibold">Pembagian pekerjaan dan rencana anggaran</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Setelah KJL disetujui Ketua Kelompok dan kontrak dicatat, nilai kontrak dibagi habis ke Job. Setiap DPM pemilik Job mengisi MAK dan pagu RO, lalu pengajuannya masuk ke antrean validasi Proyek &amp; RO.</p><p className="mt-2 text-sm"><span className="font-medium">Luaran teknis KJL:</span> <span className="text-muted-foreground">{jobOutputLabel(jobOutput)}. Semua Job DPM pada KJL ini tetap melalui verifikasi hasil sebelum ditagihkan.</span></p></div>
      <div className="flex flex-wrap items-center gap-2">
        {canOpenUnifiedValidation && !validationMode && showQueueLink && <Link href="/dashboard/proyek/validasi-ro?sumber=RETAIL" className="inline-flex h-9 items-center rounded-lg border bg-background px-3 text-xs font-medium text-sky-800 transition-colors hover:bg-sky-50">Buka antrean validasi RO</Link>}
        <StatusBadge status={status === "DISETUJUI" ? "ok" : status.startsWith("MENUNGGU") || status === "DRAFT" ? "warn" : status === "DITOLAK" ? "danger" : "neutral"}>{statusNames[status] ?? statusNames.LEGACY}</StatusBadge>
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

        <nav aria-label="Langkah pembagian Job dan RO" className="grid gap-2 rounded-xl border bg-slate-50/70 p-2 md:grid-cols-3">
          <a href="#retail-job-distribution" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${allocations.length ? "bg-emerald-100 text-emerald-800" : "bg-sky-100 text-sky-800"}`}>{allocations.length ? <Check size={15} /> : "1"}</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">Bagi dan simpan Job</span><span className="mt-0.5 block text-xs text-muted-foreground">Tetapkan analisis, nilai, dan DPM.</span></span>
          </a>
          <a href="#retail-job-ro" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${allocations.length ? "bg-sky-100 text-sky-800" : "bg-muted text-muted-foreground"}`}>2</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">DPM mengisi RO/MAK</span><span className="mt-0.5 block text-xs text-muted-foreground">DPM mengisi RO untuk Job bagiannya.</span></span>
          </a>
          <a href="#retail-job-validation" className="flex min-w-0 items-start gap-3 rounded-lg bg-background p-3 transition-colors hover:bg-sky-50/60">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${stageIndex >= 0 ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground"}`}>3</span>
            <span className="min-w-0"><span className="block text-sm font-semibold">Pengaju kirim paket untuk validasi</span><span className="mt-0.5 block text-xs text-muted-foreground">Setelah semua DPM mengirim bagian RO masing-masing.</span></span>
          </a>
        </nav>

        <ol id="retail-job-validation" className="scroll-mt-24 grid gap-2 sm:grid-cols-3">
          {stages.map((stage, index) => {
            const reviewer = plan[stage.reviewer] as Row | null; const date = plan[stage.date]; const done = completedStageIndex > index; const active = completedStageIndex === index;
            return <li key={stage.key} className={`rounded-xl border p-3 ${done ? "border-emerald-200 bg-emerald-50/50" : active ? "border-sky-300 bg-sky-50/70 ring-1 ring-sky-100" : "bg-muted/10"}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">{done ? <Check size={16} className="text-emerald-700" /> : active ? <Clock3 size={16} className="text-sky-700" /> : <span className="size-4 rounded-full border" />}{stage.label}</div>
              <p className="mt-2 text-xs text-muted-foreground">{reviewer?.nama ? `Diperiksa oleh ${reviewer.nama}${date ? ` · ${new Date(String(date)).toLocaleDateString("id-ID")}` : ""}` : done ? "Disetujui" : active ? "Menunggu pemeriksaan role ini" : "Belum dimulai"}</p>
            </li>;
          })}
        </ol>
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
          {!distributionEditable && <p className="text-xs text-muted-foreground">Pembagian Job dikunci setelah DPM mulai menyusun RO agar susunan dan nilai Job tetap konsisten.</p>}
        </div>}

        {distributionEditable && !hasSavedDistribution && <section className="flex flex-col gap-4 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50/80 to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800"><BriefcaseBusiness size={18} /></span><div><h3 className="font-semibold">Siapkan pembagian Job dan RO</h3><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Bagi seluruh nilai kontrak ke Job, tetapkan DPM pelaksana, dan petakan setiap analisis KJL. Formulir menggunakan pola alokasi Proyek &amp; RO.</p><p className="mt-2 text-xs text-muted-foreground">Prasyarat: KJL telah disetujui Ketua Kelompok dan kontrak Retail sudah tercatat.</p></div></div>
          <Button type="button" className="shrink-0" onClick={() => { setError(""); setDistributionEditing(true); }}><Plus size={15} /> Mulai alokasi Job</Button>
        </section>}

        <Modal
          open={distributionEditable && distributionEditing}
          onClose={cancelDistributionEdit}
          title="Isi alokasi Job dan RO"
          description="Nomor Job dibuat otomatis. Bagikan nilai kontrak, tetapkan DPM dan analisis KJL, lalu isi MAK/RO untuk Job yang menjadi kewenangan Anda."
          size="xl"
          bodyClassName="space-y-4"
          footer={<>
            {!distributionReady && <p className="mr-auto min-w-0 flex-1 basis-full text-xs font-medium text-amber-800 sm:basis-auto">{!currentKjlStatus || currentKjlStatus !== "DISETUJUI" ? "Menunggu persetujuan Ketua Kelompok atas KJL." : !contractRecorded ? "Catat kontrak Retail sebelum membagi nilai ke Job." : !valueComplete ? `Nilai seluruh Job harus sama dengan nilai kontrak ${rupiah(totalJob)}.` : !analysesComplete ? `Petakan setiap analisis KJL ke satu Job (${assignedCount}/${lines.length} terpetakan).` : "Lengkapi nama Job, DPM, nilai alokasi, dan periode dengan benar."}</p>}
            <Button type="button" variant="outline" disabled={busyKey === "distribution"} onClick={cancelDistributionEdit}>Batal</Button>
            <Button type="button" disabled={busyKey === "distribution" || !distributionReady || currentKjlStatus !== "DISETUJUI" || !contractRecorded} onClick={() => void saveDistribution()}>{busyKey === "distribution" ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} {hasSavedDistribution ? "Simpan perubahan" : "Simpan draft Job & RO"}</Button>
          </>}
        >
        {distributionEditable && distributionEditing && <div id="retail-job-distribution-editor" className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4"><h3 className="font-semibold">Pembagian analisis dan nilai pekerjaan</h3><p className="mt-1 text-sm text-muted-foreground">Setiap rincian KJL ditempatkan pada satu Job. Nilai semua Job harus menghabiskan nilai kontrak. Perconto induk tetap dicatat satu kali; kaitkan sampel yang sudah diterima bila tersedia.</p></div>
          {currentKjlStatus !== "DISETUJUI" && <Alert><AlertDescription>KJL harus disetujui Ketua Kelompok sebelum pembagian Job dapat dibuat.</AlertDescription></Alert>}
          {currentKjlStatus === "DISETUJUI" && !contractRecorded && <Alert><AlertDescription>Catat kontrak Retail lebih dahulu. Setelah itu nilai kontrak dapat dibagi ke beberapa Job.</AlertDescription></Alert>}
          {currentKjlStatus === "DISETUJUI" && contractRecorded && <>
            {draft.map((item, index) => {
              const selectedIds = new Set(item.work_items.map((line) => line.retail_job_item_id));
              const takenElsewhere = new Set(draft.flatMap((other, otherIndex) => otherIndex === index ? [] : other.work_items.map((line) => line.retail_job_item_id)));
              return <div key={`job-${index}`} className="min-w-0 space-y-4 rounded-xl border bg-background p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"><div><h4 className="font-semibold">Job {String(index + 1).padStart(2, "0")}</h4><p className="mt-0.5 text-xs text-muted-foreground">Nomor Job dibuat otomatis setelah alokasi disimpan.</p></div><Button type="button" size="sm" variant="ghost" disabled={draft.length === 1} onClick={() => setDraft((current) => current.filter((_, rowIndex) => rowIndex !== index))}><Trash2 size={14} /> Hapus Job</Button></div>
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!item.unit_kerja_id ? "text-rose-800" : undefined}>DPM pelaksana *</span><FilterCombobox options={dpms.map((unit) => ({ value: String(unit.id), label: String(unit.nama_unit ?? "Unit kerja"), badges: [String(unit.kode_dpm ?? unit.kode_unit ?? "DPM")] }))} value={item.unit_kerja_id} onValueChange={(value) => updateDpm(index, { unit_kerja_id: value })} label={dpms.length ? "Pilih DPM pelaksana" : "DPM belum tersedia"} invalid={!item.unit_kerja_id} disabled={!dpms.length} /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!(Number(item.nilai_alokasi) > 0) ? "text-rose-800" : undefined}>Alokasi nilai pekerjaan *</span><MoneyInput className="w-full min-w-0" value={item.nilai_alokasi} onValueChange={(value) => updateDpm(index, { nilai_alokasi: value })} placeholder="0" /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!item.nama_job.trim() ? "text-rose-800" : undefined}>Nama Job *</span><Input maxLength={200} value={item.nama_job} onChange={(event) => updateDpm(index, { nama_job: event.target.value })} placeholder="Nama pekerjaan" /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Program</span><Input value={item.program || "BU"} readOnly className="bg-muted/30 text-muted-foreground" /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Tanggal mulai</span><Input type="date" value={item.tanggal_mulai} onChange={(event) => updateDpm(index, { tanggal_mulai: event.target.value })} /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Tanggal selesai</span><Input type="date" value={item.tanggal_selesai} onChange={(event) => updateDpm(index, { tanggal_selesai: event.target.value })} /></label>
                </div>
                <div className="min-w-0 space-y-2.5 rounded-lg border bg-background p-3 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Analisis/pengujian KJL</p><span className="text-xs text-muted-foreground">{selectedIds.size} dipilih · {lines.length} total</span></div>
                  {lines.length ? <div className="divide-y rounded-lg border">{lines.map((line) => {
                    const id = String(line.id); const selected = selectedIds.has(id); const disabled = takenElsewhere.has(id);
                    const selection = item.work_items.find((entry) => entry.retail_job_item_id === id);
                    return <div key={id} className={`grid min-w-0 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:items-center ${disabled ? "bg-slate-50 opacity-60" : ""}`}>
                      <label className="flex min-w-0 items-start gap-2 text-sm"><input type="checkbox" className="mt-1 shrink-0" checked={selected} disabled={disabled} onChange={(event) => updateWorkItem(index, id, event.target.checked)} /><span className="min-w-0 break-words"><span className="block font-medium">{line.nama_layanan}</span><span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{[line.parameter_uji, line.metode_uji, `${line.jumlah ?? 1} ${line.satuan ?? "sampel"}`, line.id_sampel ? `ID sampel: ${line.id_sampel}` : "Sampel belum ditentukan"].filter(Boolean).join(" · ")}</span>{disabled && <span className="mt-1 block text-xs text-sky-700">Sudah dialokasikan ke Job lain</span>}</span></label>
                      {selected && <label className="grid min-w-0 gap-1.5 text-xs text-muted-foreground">Perconto diterima untuk analisis ini<FilterCombobox options={[{ value: "", label: "Belum dipetakan / belum diterima" }, ...samples.map((sample) => ({ value: String(sample.id), label: `${sample.nomor_perconto} · ${sample.sifat_perconto}`, badges: [`${sample.jumlah} ${sample.satuan}`] }))]} value={selection?.perconto_id ?? ""} onValueChange={(value) => updateItemSample(index, id, value)} label="Pilih perconto" /></label>}
                    </div>;
                  })}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">KJL ini belum memiliki rincian analisis/pengujian untuk dibagi.</p>}
                </div>
                {dpms.find((unit) => String(unit.id) === item.unit_kerja_id)?.can_manage_ro === true ? <div className="min-w-0 space-y-3 rounded-lg border border-sky-200 bg-sky-50/40 p-3 sm:p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><p className="text-sm font-semibold">Rencana RO/MAK untuk Job ini</p><p className="mt-1 text-xs text-muted-foreground">Isi RO sekarang seperti pada form Proyek. Pagu RO tidak boleh melebihi nilai Job; sisa alokasi menjadi margin.</p></div>
                    <Button type="button" size="sm" variant="outline" onClick={() => updateDpm(index, { ro_list: [...(item.ro_list.length ? item.ro_list : [emptyRo()]), emptyRo()] })}><Plus size={14} /> Tambah RO</Button>
                  </div>
                  {(item.ro_list.length ? item.ro_list : [emptyRo()]).map((ro, roIndex) => <div key={`draft-ro-${index}-${roIndex}`} className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)_auto] sm:items-end">
                    <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!ro.mak_id ? "text-rose-800" : undefined}>MAK *</span><FilterCombobox options={maks.map((mak) => ({ value: String(mak.id), label: String(mak.nama_mak ?? "MAK"), badges: [String(mak.kode_mak ?? "")] }))} value={ro.mak_id} onValueChange={(value) => updateDraftRo(index, roIndex, { mak_id: value })} label={maks.length ? "Pilih MAK" : "MAK belum tersedia"} invalid={!ro.mak_id} disabled={!maks.length} /></label>
                    <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!(Number(ro.nilai_rencana) > 0) ? "text-rose-800" : undefined}>Pagu RO *</span><MoneyInput className="w-full min-w-0" value={ro.nilai_rencana} onValueChange={(value) => updateDraftRo(index, roIndex, { nilai_rencana: value })} placeholder="0" /></label>
                    <Button type="button" className="justify-self-end sm:mb-0.5" size="icon" variant="ghost" aria-label="Hapus baris RO" disabled={(item.ro_list.length || 1) <= 1} onClick={() => updateDpm(index, { ro_list: item.ro_list.filter((_, rowIndex) => rowIndex !== roIndex) })}><Trash2 size={15} /></Button>
                  </div>)}
                  <div className="grid gap-2 rounded-lg border bg-background p-3 sm:grid-cols-3">
                    <div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-semibold tabular-nums">{rupiah(item.nilai_alokasi)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Total pagu RO</p><p className="mt-1 text-sm font-semibold tabular-nums">{rupiah(item.ro_list.reduce((sum, line) => sum + (Number(line.nilai_rencana) || 0), 0))}</p></div>
                    <div><p className="text-xs text-muted-foreground">Margin indikatif</p><p className="mt-1 text-sm font-semibold tabular-nums">{rupiah(Number(item.nilai_alokasi || 0) - item.ro_list.reduce((sum, line) => sum + (Number(line.nilai_rencana) || 0), 0))}</p></div>
                  </div>
                  {Number(item.nilai_alokasi) > 0 && item.ro_list.length > 0 && ((Number(item.nilai_alokasi) - item.ro_list.reduce((sum, line) => sum + (Number(line.nilai_rencana) || 0), 0)) / Number(item.nilai_alokasi)) * 100 < 60 && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Margin indikatif di bawah 60%. Ini hanya peringatan dan tidak menghalangi penyimpanan.</p>}
                </div> : <div className="rounded-lg border border-dashed bg-muted/20 px-3 py-3 text-xs text-muted-foreground">DPM pemilik Job ini akan mengisi MAK dan pagu RO setelah pembagian Job disimpan. Anda tetap dapat menyimpan draft pembagian sekarang.</div>}
              </div>;
            })}
            <Button type="button" variant="outline" disabled={draft.length >= 30} onClick={() => setDraft((current) => [...current, emptyDpm(String(plan.unit_pelaksana_id ?? ""))])}><Plus size={15} /> Tambah Job</Button>
            <div className={`grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2 xl:grid-cols-4 ${valueComplete && analysesComplete ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/70"}`}>
              <div><p className="text-xs text-muted-foreground">Nilai kontrak</p><p className="mt-1 font-semibold tabular-nums">{rupiah(totalJob)}</p></div>
              <div><p className="text-xs text-muted-foreground">Nilai Job dibagi</p><p className="mt-1 font-semibold tabular-nums">{rupiah(allocated)}</p></div>
              <div><p className="text-xs text-muted-foreground">Sisa nilai kontrak</p><p className={`mt-1 font-semibold tabular-nums ${totalJob - allocated < 0 ? "text-rose-700" : totalJob - allocated === 0 ? "text-emerald-700" : "text-amber-800"}`}>{rupiah(totalJob - allocated)}</p></div>
              <div><p className="text-xs text-muted-foreground">Analisis dialokasikan</p><p className="mt-1 font-semibold">{assignedCount}/{lines.length}</p></div>
            </div>
            <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">RO milik DPM yang sedang mengisi dapat dicatat langsung di kartu Job ini. Untuk Job milik DPM lain, pemiliknya mengisi RO setelah pembagian disimpan. Paket masuk antrean <span className="font-medium text-foreground">Proyek &amp; RO → Validasi RO</span> setelah semua bagian RO dikirim.</div>
          </>}
        </div>}
        </Modal>

        <div id="retail-job-ro" className="scroll-mt-24 space-y-4 rounded-xl border p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Langkah 2</p><h3 className="mt-1 font-semibold">RO/MAK diisi oleh DPM pemilik Job</h3><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Setiap DPM mengisi dan mengirim bagian RO/MAK untuk Job yang ditugaskan. Kiriman DPM masih menjadi draft paket; pengaju order mengirim seluruh paket ke antrean validasi setelah semua DPM selesai.</p></div>
            {allocations.length > 0 && <StatusBadge status={submittedAllocationCount === allocations.length ? "ok" : "warn"}>{submittedAllocationCount}/{allocations.length} DPM mengirim RO</StatusBadge>}
          </div>
          {allocations.length === 0 ? <Alert><AlertDescription>RO belum bisa diisi karena pembagian Job belum disimpan. Selesaikan langkah 1 terlebih dahulu; setelah Job dan DPM tersimpan, kartu isian RO tiap DPM akan muncul di sini.</AlertDescription></Alert> : <>
          {allocations.map((allocation) => {
            const allocationId = String(allocation.id); const linesForJob: Row[] = Array.isArray(allocation.rincian_layanan) ? allocation.rincian_layanan as Row[] : [];
            const roList: Row[] = Array.isArray(allocation.ro_list) ? allocation.ro_list as Row[] : [];
            const localRos = roDrafts[allocationId] ?? (roList.length ? roList.map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") })) : [emptyRo()]);
            const canEditRo = allocation.can_manage_ro === true && dpmRoEditable && status !== "LEGACY";
            const submitted = Boolean(allocation.ro_diajukan_pada);
            const isRoEditing = roEditing[allocationId] ?? roList.length === 0;
            const showRoEditor = canEditRo && isRoEditing;
            const allocationValue = Number(allocation.nilai_alokasi ?? 0);
            const localRoTotal = localRos.reduce((sum, ro) => sum + Number(ro.nilai_rencana || 0), 0);
            const totalAllocationRo = roList.reduce((sum, ro) => sum + Number(ro.nilai_rencana ?? 0), 0);
            const currentRoTotal = showRoEditor ? localRoTotal : totalAllocationRo;
            const marginPercent = allocationValue > 0 ? ((allocationValue - currentRoTotal) / allocationValue) * 100 : null;
            return <div key={allocationId} className="min-w-0 space-y-3 rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{allocation.nomor_job} · {allocation.program ?? "BU"}</p><h4 className="font-semibold">{allocation.nama_job}</h4><p className="mt-1 text-sm text-muted-foreground">{allocation.unit_kerja?.kode_dpm ?? allocation.unit_kerja?.kode_unit} · {allocation.unit_kerja?.nama_unit} · Nilai pekerjaan {rupiah(allocation.nilai_alokasi)}</p></div><StatusBadge status={submitted ? "ok" : roList.length ? "warn" : "neutral"}>{submitted ? `RO dikirim${allocation.ro_diajukan_oleh?.nama ? ` · ${allocation.ro_diajukan_oleh.nama}` : ""}` : roList.length ? "Draft RO DPM" : "RO belum diisi"}</StatusBadge></div>
              <div className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-xs font-semibold text-slate-700">Lingkup yang ditugaskan</p>{linesForJob.length ? <ul className="mt-1 space-y-1 text-sm">{linesForJob.map((line) => <li key={String(line.id)}>{line.nama_layanan}{line.parameter_uji ? ` · ${line.parameter_uji}` : ""}{line.perconto ? ` · Perconto ${line.perconto.nomor_perconto}` : line.id_sampel ? ` · ID sampel ${line.id_sampel}` : " · Perconto belum dipetakan"}</li>)}</ul> : <p className="mt-1 text-sm text-muted-foreground">Belum ada analisis/pengujian yang ditugaskan.</p>}</div>
              {showRoEditor ? <div className="space-y-3 rounded-lg border border-sky-100 bg-sky-50/30 p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Rencana RO untuk Job ini</p><p className="mt-0.5 text-xs text-muted-foreground">Pilih MAK dan isi pagu untuk setiap RO, seperti pengisian RO pada Proyek.</p></div><div className="flex gap-2">{roList.length > 0 && <Button type="button" size="sm" variant="outline" onClick={() => { setRoDrafts((current) => ({ ...current, [allocationId]: roList.map((ro) => ({ mak_id: String(ro.mak_id ?? ""), nilai_rencana: String(ro.nilai_rencana ?? "") })) })); setRoEditing((current) => ({ ...current, [allocationId]: false })); }}>Batal</Button>}<Button type="button" size="sm" variant="outline" onClick={() => setRoDrafts((current) => ({ ...current, [allocationId]: [...localRos, emptyRo()] }))}><Plus size={14} /> Tambah RO</Button></div></div>
                {localRos.map((ro, index) => <div key={`${allocationId}-ro-${index}`} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)_auto]">
                  <label className="grid min-w-0 gap-1.5 text-sm"><span className={!ro.mak_id ? "text-rose-800" : undefined}>MAK *</span><FilterCombobox options={maks.map((mak) => ({ value: String(mak.id), label: String(mak.nama_mak ?? "MAK"), badges: [String(mak.kode_mak ?? "")] }))} value={ro.mak_id} onValueChange={(value) => updateRo(allocationId, index, { mak_id: value })} label={maks.length ? "Pilih MAK" : "MAK belum tersedia"} invalid={!ro.mak_id} disabled={!maks.length} /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm"><span className={!(Number(ro.nilai_rencana) > 0) ? "text-rose-800" : undefined}>Pagu RO *</span><MoneyInput className="w-full min-w-0" value={ro.nilai_rencana} onValueChange={(value) => updateRo(allocationId, index, { nilai_rencana: value })} placeholder="0" /></label>
                  <Button type="button" className="self-end" size="icon" variant="ghost" disabled={localRos.length === 1} aria-label="Hapus MAK" onClick={() => setRoDrafts((current) => ({ ...current, [allocationId]: localRos.filter((_, rowIndex) => rowIndex !== index) }))}><Trash2 size={15} /></Button>
                </div>)}
                <div className="grid gap-2 rounded-lg border bg-background p-3 sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(allocationValue)}</p></div><div><p className="text-xs text-muted-foreground">Total pagu RO</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(localRoTotal)}</p></div><div><p className="text-xs text-muted-foreground">Sisa margin indikatif</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(allocationValue - localRoTotal)}</p></div></div>
                {marginPercent !== null && marginPercent < 60 && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Margin indikatif {marginPercent.toFixed(1)}% dari nilai Job, di bawah 60%. Ini hanya peringatan; RO tetap dapat disimpan atau dikirim.</div>}
                <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Total pagu RO tidak boleh melebihi nilai alokasi Job. Selisihnya menjadi margin indikatif.</p><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={busyKey === allocationId} onClick={() => void saveDpmRo(allocation, false)}>{busyKey === allocationId ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />} Simpan draft</Button><Button type="button" size="sm" disabled={busyKey === allocationId || submitted} onClick={() => void saveDpmRo(allocation, true)}>{busyKey === allocationId ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />} Simpan &amp; kirim ke pengaju</Button></div></div>
              </div> : <div className="space-y-2">
                {canEditRo && roList.length > 0 && <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold">RO/MAK tersimpan</p><p className="mt-0.5 text-xs text-muted-foreground">{submitted ? "Bagian ini sudah dikirim ke pengaju. Masih dapat diubah sebelum paket lengkap diajukan ke validasi." : "Draft RO dapat diubah sebelum dikirim ke pengaju."}</p></div><Button type="button" size="sm" variant="outline" onClick={() => { setError(""); setRoEditing((current) => ({ ...current, [allocationId]: true })); }}><Save size={14} /> Ubah RO/MAK</Button></div>}
                {roList.length ? <div className="divide-y rounded-lg border">{roList.map((ro) => <div key={String(ro.id)} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"><span>{ro.kode_ro} · {ro.mak?.kode_mak} {ro.mak?.nama_mak}</span><span className="font-medium tabular-nums">Pagu {rupiah(ro.nilai_rencana)}</span>{status === "DISETUJUI" && ro.status_ro === "AKTIF" && <Button size="sm" variant="outline" render={<Link href={`/dashboard/pengajuan-belanja?buat=1&ro_id=${encodeURIComponent(String(ro.id))}`} />}><CircleDollarSign size={14} /> Ajukan belanja</Button>}</div>)}</div> : <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">DPM ini belum mengisi RO.</p>}
                {roList.length > 0 && <div className="grid gap-2 rounded-lg border bg-slate-50/70 p-3 sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(allocationValue)}</p></div><div><p className="text-xs text-muted-foreground">Total pagu RO tersimpan</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(totalAllocationRo)}</p></div><div><p className="text-xs text-muted-foreground">Margin indikatif</p><p className="mt-1 text-sm font-medium tabular-nums">{rupiah(allocationValue - totalAllocationRo)}</p></div></div>}
                {!showRoEditor && marginPercent !== null && marginPercent < 60 && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Margin indikatif {marginPercent.toFixed(1)}% dari nilai Job, di bawah 60%. Ini hanya peringatan.</div>}
                {submitted && <p className="text-xs text-emerald-800">Dikirim {new Date(String(allocation.ro_diajukan_pada)).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.</p>}
                {!canEditRo && !submitted && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted-foreground">RO diisi oleh DPM pemilik Job ini: <strong>{allocation.unit_kerja?.kode_dpm ?? allocation.unit_kerja?.kode_unit} · {allocation.unit_kerja?.nama_unit}</strong>. Gunakan akun DPM tersebut untuk mengisi RO/MAK.</p>}
              </div>}
            </div>;
          })}
          </>}
          {allocations.length > 0 && ["DRAFT", "PERLU_PERBAIKAN"].includes(status) && <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${allDpmsSubmitted ? "border-emerald-200 bg-emerald-50/60" : "border-amber-200 bg-amber-50/70"}`}>
            <div className="min-w-0">
              <p className="font-semibold">{allDpmsSubmitted ? "Semua DPM sudah mengirim RO" : "Menunggu isian RO dari DPM"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{allDpmsSubmitted ? canSubmitPlan ? "Periksa ringkasan Job dan RO. Pengaju order dapat mengirim seluruh paket ke validasi Proyek & RO." : "Bagian seluruh DPM sudah lengkap. Paket menunggu pengaju order untuk dikirim ke validasi Proyek & RO." : `${submittedAllocationCount} dari ${allocations.length} DPM sudah mengirim bagian RO. Pengajuan validasi belum dimulai.`}</p>
            </div>
            {canSubmitPlan && <Button type="button" disabled={busyKey === "submit-plan"} onClick={() => void submitPlan()}>{busyKey === "submit-plan" ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />} Ajukan paket Job &amp; RO ke validasi</Button>}
          </div>}
        </div>

        {canValidate && <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <div><p className="text-sm font-semibold">Validasi oleh {activeRoleLabel}</p><p className="mt-1 text-xs text-muted-foreground">Periksa pembagian analisis/pengujian, DPM, nilai Job, MAK, pagu RO, dan pemetaan perconto. Persetujuan Pimpinan mengaktifkan seluruh RO.</p></div>
          <label className="grid gap-1 text-sm">Catatan pemeriksaan{noteRequired ? " · wajib untuk mengembalikan" : " · opsional jika disetujui"}<textarea className="min-h-20 rounded-md border bg-background px-3 py-2 text-sm" maxLength={1000} value={reviewNote} onChange={(event) => { setReviewNote(event.target.value); setNoteRequired(false); }} placeholder="Catatan atau alasan meminta perbaikan" /></label>
          <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busyKey === "review"} onClick={() => void review(false)}><Undo2 size={15} /> Kembalikan ke DPM</Button><Button type="button" disabled={busyKey === "review"} onClick={() => void review(true)}>{busyKey === "review" ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />} Setujui rencana RO</Button></div>
        </div>}

        {status === "DRAFT" && !allDpmsSubmitted && <Alert><AlertDescription>Setiap DPM mengisi dan mengirim RO untuk Job miliknya. Setelah semua bagian terkirim, pengaju order perlu menekan tombol <strong>Ajukan paket Job &amp; RO ke validasi</strong>. Validasi berjenjang belum dimulai sebelum langkah tersebut.</AlertDescription></Alert>}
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
