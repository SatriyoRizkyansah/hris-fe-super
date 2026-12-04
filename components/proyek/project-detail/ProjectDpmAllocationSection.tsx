"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Clock3, LoaderCircle, Plus, Save, Send, Trash2 } from "lucide-react";
import { Modal } from "@/components/modal/Modal";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { apiErrorMessage, bodyData, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatDate, formatRupiah } from "@/lib/hris/format";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { createClientId } from "@/lib/utils/client-id";
import type { ProjectDetail } from "./types";

type Option = { value: string; label: string };
type Lookup = {
  id: string;
  kode_unit?: string;
  nama_unit?: string;
  kode_mak?: string;
  nama_mak?: string;
  tipe_akun?: string;
  nama_bank?: string;
  nama_rekening?: string;
  nomor_rekening?: string;
};
type AllocationRo = { key: string; mak_id: string; plafon: string; rekening_id: string; unit_penanggung_jawab_id: string; unit_kolaborasi_ids: string[] };
type AllocationJob = { key: string; job_proyek_id: string; nomor_job?: string; nomor_job_reservasi_id?: string; unit_pemilik_id: string; nilai_alokasi: string; termin_alokasi: Record<string, string>; ada_sampel: boolean | null; nama_job: string; kategori_job: string; ros: AllocationRo[] };
type ProjectInfoForm = {
  nama_proyek: string;
  no_kontrak: string;
  no_kontrak_reservasi_id: string;
  mulai_kontrak: string;
  berakhir_kontrak: string;
  pj_1: string;
  pj_2: string;
  mata_uang_kontrak: "IDR" | "USD";
  nilai_kontrak: string;
  kurs_kontrak: string;
  termin_list: Array<{ key: string; persentase: string }>;
};
type AllocationDraftSnapshot = {
  versi: 1;
  unitId: string;
  disimpan_pada: string;
  addedCollaboratorIds: string[];
  projectInfo?: ProjectInfoForm;
  jobs: AllocationJob[];
};
type AllocationDraftStore = Record<string, AllocationDraftSnapshot>;

function allocationDraftStorageKey(projectId: string, userId: string) {
  return `lemigas:proyek:alokasi-dpm-local:v1:${userId}:${projectId}`;
}

function readAllocationDrafts(projectId: string, userId: string): AllocationDraftStore {
  try {
    const value = localStorage.getItem(allocationDraftStorageKey(projectId, userId));
    const parsed: unknown = value ? JSON.parse(value) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as AllocationDraftStore
      : {};
  } catch {
    return {};
  }
}
const categories = [
  ["LABORATORIUM", "Laboratorium"], ["STUDI", "Studi"], ["KAJIAN", "Kajian"],
  ["DOMINAN_LAB", "Dominan Lab"], ["DOMINAN_STUDI", "Dominan Studi"],
] as const;
const categoryOptions: Option[] = categories.map(([value, label]) => ({ value, label }));

function newRo(ownerUnitId = ""): AllocationRo {
  return { key: createClientId(), mak_id: "", plafon: "", rekening_id: "", unit_penanggung_jawab_id: ownerUnitId, unit_kolaborasi_ids: [] };
}

function newJob(ownerUnitId = "", terms: Array<{ key: string }> = []): AllocationJob {
  return { key: createClientId(), job_proyek_id: "", unit_pemilik_id: ownerUnitId, nilai_alokasi: "", termin_alokasi: Object.fromEntries(terms.map((term) => [term.key, ""])), ada_sampel: null, nama_job: "", kategori_job: "", ros: [newRo(ownerUnitId)] };
}

function projectInfoFrom(project: ProjectDetail): ProjectInfoForm {
  const existingTerms = project.termin_list ?? [];
  const mataUang = project.mata_uang_kontrak === "USD" ? "USD" : "IDR";
  return {
    nama_proyek: String(project.nama_proyek ?? ""),
    no_kontrak: String(project.no_kontrak ?? ""),
    no_kontrak_reservasi_id: "",
    mulai_kontrak: String(project.mulai_kontrak ?? "").slice(0, 10),
    berakhir_kontrak: String(project.berakhir_kontrak ?? "").slice(0, 10),
    pj_1: String(project.pj_1 ?? ""),
    pj_2: String(project.pj_2 ?? ""),
    mata_uang_kontrak: mataUang,
    nilai_kontrak: mataUang === "USD"
      ? (project.nilai_kontrak_valas == null ? "" : String(project.nilai_kontrak_valas))
      : (project.nilai_kontrak ? String(project.nilai_kontrak) : ""),
    kurs_kontrak: project.kurs_kontrak == null ? "" : String(project.kurs_kontrak),
    termin_list: existingTerms.length
      ? existingTerms.map((term) => ({ key: createClientId(), persentase: String(term.persentase) }))
      : [{ key: createClientId(), persentase: "100" }],
  };
}

function normalizeProjectInfoDraft(value: unknown, project: ProjectDetail): ProjectInfoForm {
  const base = projectInfoFrom(project);
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;

  const draft = value as Partial<ProjectInfoForm>;
  const stringValue = (candidate: unknown, fallback: string) =>
    typeof candidate === "string" ? candidate : fallback;
  const terms = Array.isArray(draft.termin_list)
    ? draft.termin_list
        .filter((term): term is { key: string; persentase: string } => Boolean(term && typeof term === "object"))
        .map((term) => ({
          key: typeof term.key === "string" && term.key ? term.key : createClientId(),
          persentase: typeof term.persentase === "string" ? term.persentase : "",
        }))
    : base.termin_list;

  return {
    ...base,
    nama_proyek: stringValue(draft.nama_proyek, base.nama_proyek),
    no_kontrak: stringValue(draft.no_kontrak, base.no_kontrak),
    no_kontrak_reservasi_id: stringValue(draft.no_kontrak_reservasi_id, base.no_kontrak_reservasi_id),
    mulai_kontrak: stringValue(draft.mulai_kontrak, base.mulai_kontrak),
    berakhir_kontrak: stringValue(draft.berakhir_kontrak, base.berakhir_kontrak),
    pj_1: stringValue(draft.pj_1, base.pj_1),
    pj_2: stringValue(draft.pj_2, base.pj_2),
    mata_uang_kontrak: draft.mata_uang_kontrak === "USD" ? "USD" : "IDR",
    nilai_kontrak: stringValue(draft.nilai_kontrak, base.nilai_kontrak),
    kurs_kontrak: stringValue(draft.kurs_kontrak, base.kurs_kontrak),
    termin_list: terms.length ? terms : base.termin_list,
  };
}

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function ProjectDpmAllocationSection({
  project,
  identity,
  unitAkunProyekId,
  units,
  unitsLoading,
  unitsError,
  reloadUnits,
  maks,
  maksLoading,
  maksError,
  reloadMaks,
  accounts,
  onChanged,
}: {
  project: ProjectDetail;
  identity: { role: string | null; userId: string; unitKerjaId: string };
  unitAkunProyekId: string;
  units: Lookup[];
  unitsLoading: boolean;
  unitsError: boolean;
  reloadUnits: () => void;
  maks: Lookup[];
  maksLoading: boolean;
  maksError: boolean;
  reloadMaks: () => void;
  accounts: Lookup[];
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [targetUnitId, setTargetUnitId] = useState("");
  const [addedCollaboratorIds, setAddedCollaboratorIds] = useState<string[]>([]);
  const [jobs, setJobs] = useState<AllocationJob[]>([]);
  const [projectInfo, setProjectInfo] = useState<ProjectInfoForm>(() => projectInfoFrom(project));
  const [localAllocationDrafts, setLocalAllocationDrafts] = useState<AllocationDraftStore>({});
  const [closePromptOpen, setClosePromptOpen] = useState(false);
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [rabFile, setRabFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const reservationRequests = useRef(new Set<string>());
  const contractReservation = useRef<{ id: string; number: string } | null>(null);
  const participants = project.unit_terlibat ?? [];

  useEffect(() => {
    setLocalAllocationDrafts(readAllocationDrafts(project.id, identity.userId));
  }, [project.id, identity.userId]);
  const isAdmin = identity.role === "superadmin";
  const isSubmitter = isAdmin || identity.userId === String(project.diajukan_oleh_id ?? "");
  const currentParticipant = participants.find((unit) => unit.id === (unitAkunProyekId || identity.unitKerjaId));
  const mayEdit = isAdmin || (["koordinator", "subkoor"].includes(identity.role ?? "") && Boolean(currentParticipant));
  const selectedUnit = participants.find((unit) => unit.id === targetUnitId);
  const isLeadUnit = selectedUnit?.peran?.toUpperCase() === "PENGUSUL";
  const selectedUnitLabel = selectedUnit ? [selectedUnit.kode_unit, selectedUnit.nama_unit].filter(Boolean).join(" — ") : "Unit belum tersedia";
  const participantIds = new Set([...participants.map((unit) => unit.id), ...addedCollaboratorIds]);
  const participantsAsOptions: Option[] = [
    ...participants.map((unit) => ({ value: unit.id, label: [unit.kode_unit, unit.nama_unit].filter(Boolean).join(" — ") })),
    ...units.filter((unit) => addedCollaboratorIds.includes(unit.id) && !participants.some((participant) => participant.id === unit.id)).map((unit) => ({ value: unit.id, label: [unit.kode_unit, unit.nama_unit].filter(Boolean).join(" — ") })),
  ];
  const availableProjectCollaborators = units
    .filter((unit) => !participantIds.has(unit.id) && unit.id !== targetUnitId)
    .map((unit) => ({ value: unit.id, label: [unit.kode_unit, unit.nama_unit].filter(Boolean).join(" — ") }));
  const makOptions: Option[] = maks.map((row) => ({
    value: row.id,
    label: [row.kode_mak, row.nama_mak, row.tipe_akun === "BELANJA" ? "Belanja" : undefined].filter(Boolean).join(" — "),
  }));
  const accountOptions: Option[] = accounts.map((row) => ({ value: row.id, label: [row.nama_bank, row.nama_rekening, row.nomor_rekening ? `(${row.nomor_rekening})` : ""].filter(Boolean).join(" — ") }));
  const existingJobs = project.job_list ?? [];
  const jobTotals = (project.ro_list ?? []).reduce((sum, ro) => sum + Number(ro.plafon ?? 0), 0);
  const allSubmitted = participants.length > 0 && participants.every((unit) => Boolean(unit.alokasi_dikirim_pada));
  const currentUnitTotal = jobs.reduce((sum, job) => sum + job.ros.reduce((jobSum, ro) => jobSum + (Number(ro.plafon) || 0), 0), 0);
  const otherUnitsTotal = (project.ro_list ?? []).filter((ro) => ro.id_unit_koordinator !== targetUnitId).reduce((sum, ro) => sum + Number(ro.plafon ?? 0), 0);
  const plannedDirectCost = targetUnitId ? otherUnitsTotal + currentUnitTotal : jobTotals;
  const contractAmount = Number(projectInfo.nilai_kontrak) || 0;
  const contractRate = projectInfo.mata_uang_kontrak === "USD" ? Number(projectInfo.kurs_kontrak) || 0 : 1;
  const contractValue = projectInfo.mata_uang_kontrak === "USD"
    ? Math.round(contractAmount * contractRate)
    : contractAmount;
  const totalJobAllocation = isLeadUnit
    ? jobs.reduce((sum, job) => sum + (Number(job.nilai_alokasi) || 0), 0)
    : existingJobs.reduce((sum, job) => sum + Number(job.nilai_alokasi ?? 0), 0);
  const remainingContractAllocation = contractValue - totalJobAllocation;
  let calculatedTermAmount = 0;
  const termTargets = projectInfo.termin_list.map((term, index) => {
    const value = index === projectInfo.termin_list.length - 1
      ? contractValue - calculatedTermAmount
      : Math.round((contractValue * (Number(term.persentase) || 0)) / 100);
    calculatedTermAmount += value;
    return { ...term, nomor_termin: index + 1, nilai_termin: value };
  });
  const allocatedPerTerm = new Map(termTargets.map((term) => [term.key, jobs.reduce((sum, job) => sum + (Number(job.termin_alokasi?.[term.key]) || 0), 0)]));
  const jobTermAllocationsValid = jobs.every((job) =>
    termTargets.reduce((sum, term) => sum + (Number(job.termin_alokasi?.[term.key]) || 0), 0) === (Number(job.nilai_alokasi) || 0),
  ) && termTargets.every((term) => (allocatedPerTerm.get(term.key) ?? 0) === term.nilai_termin);
  const directCostValue = plannedDirectCost;
  const totalMargin = contractValue - directCostValue;
  const marginOfProjectPercent = contractValue > 0
    ? (totalMargin / contractValue) * 100
    : null;
  const directCostOfProjectPercent = contractValue > 0
    ? (plannedDirectCost / contractValue) * 100
    : null;
  const directCostBarWidth = Math.min(100, Math.max(0, directCostOfProjectPercent ?? 0));
  const marginBarWidth = Math.min(100 - directCostBarWidth, Math.max(0, marginOfProjectPercent ?? 0));
  const persistedContractValue = Number(project.nilai_kontrak ?? 0);
  const persistedDirectCost = Number(project.total_direct_cost ?? 0);
  const persistedMargin = Number(project.total_margin ?? 0);
  const persistedTermsTotal = (project.termin_list ?? []).reduce((sum, term) => sum + Number(term.persentase ?? 0), 0);
  const persistedJobAllocation = existingJobs.reduce((sum, job) => sum + Number(job.nilai_alokasi ?? 0), 0);
  const persistedProjectInfoReady = Boolean(project.nama_proyek?.trim() && project.no_kontrak && persistedContractValue > 0 && persistedTermsTotal === 100);
  const savedTotalsMatch = persistedContractValue > 0
    && persistedDirectCost === jobTotals
    && persistedContractValue === persistedJobAllocation
    && persistedContractValue === persistedDirectCost + persistedMargin;
  const termsTotal = projectInfo.termin_list.reduce((sum, term) => sum + (Number(term.persentase) || 0), 0);
  const termsComplete = projectInfo.termin_list.every((term) => term.persentase.trim() !== "" && Number(term.persentase) > 0);
  const termsValid = termsComplete && termsTotal === 100;
  const termsDifference = Math.abs(100 - termsTotal);
  const projectInfoValid = Boolean(projectInfo.nama_proyek.trim() && projectInfo.no_kontrak && (project.no_kontrak || projectInfo.no_kontrak_reservasi_id) && contractAmount > 0 && (projectInfo.mata_uang_kontrak !== "USD" || contractRate > 0) && contractValue > 0 && termsValid && (Boolean(projectInfo.mulai_kontrak) === Boolean(projectInfo.berakhir_kontrak)) && (!projectInfo.mulai_kontrak || projectInfo.berakhir_kontrak >= projectInfo.mulai_kontrak));
  const allocationFieldsValid = Boolean(targetUnitId)
    && jobs.length > 0
    && jobs.every((job) => {
      const ownerIsParticipant = participantIds.has(job.unit_pemilik_id);
      const isOwnedHere = job.unit_pemilik_id === targetUnitId;
      const jobIdentityValid = Boolean(job.job_proyek_id || job.nomor_job_reservasi_id)
        && (!isLeadUnit || (ownerIsParticipant && Number(job.nilai_alokasi) > 0));
      const detailsValid = !isOwnedHere || (Boolean(job.nama_job.trim() && job.kategori_job) && job.ros.length > 0 && (!(isLeadUnit || project.pakai_alokasi_job_termin) || job.ada_sampel !== null));
      return jobIdentityValid
        && detailsValid
        && (!isOwnedHere || job.ros.every((ro) => Boolean(ro.mak_id) && Number(ro.plafon) > 0 && participantIds.has(ro.unit_penanggung_jawab_id)));
    })
    && addedCollaboratorIds.every((unitId) => jobs.some((job) => job.unit_pemilik_id === unitId))
    && (!isLeadUnit || (projectInfoValid && totalJobAllocation === contractValue && jobTermAllocationsValid && participantsAsOptions.every((option) => jobs.some((job) => job.unit_pemilik_id === option.value))));
  const allocationValidationIssues = (() => {
    const issues: string[] = [];
    if (!targetUnitId) issues.push("Pilih unit DPM yang akan mengisi alokasi.");
    if (jobs.length === 0) issues.push("Tambahkan atau tetapkan minimal satu Job untuk unit ini.");

    jobs.forEach((job, index) => {
      const jobLabel = `Job ${String(index + 1).padStart(2, "0")}`;
      const ownerIsParticipant = participantIds.has(job.unit_pemilik_id);
      const isOwnedHere = job.unit_pemilik_id === targetUnitId;
      if (!job.job_proyek_id && !job.nomor_job_reservasi_id) issues.push(`${jobLabel}: nomor Job masih disiapkan oleh server.`);
      if (!job.unit_pemilik_id) issues.push(`${jobLabel}: pilih DPM pemilik.`);
      else if (!ownerIsParticipant) issues.push(`${jobLabel}: DPM pemilik belum ditambahkan sebagai unit terlibat.`);
      if (isLeadUnit && ownerIsParticipant && Number(job.nilai_alokasi) <= 0) issues.push(`${jobLabel}: isi nilai alokasi Job lebih dari Rp 0.`);
      if (isOwnedHere) {
        if (!job.nama_job.trim()) issues.push(`${jobLabel}: isi nama Job.`);
        if (!job.kategori_job) issues.push(`${jobLabel}: pilih kategori Job.`);
        if ((isLeadUnit || project.pakai_alokasi_job_termin) && job.ada_sampel === null) issues.push(`${jobLabel}: pilih jalur pekerjaan dengan atau tanpa sampel agar jenis laporan LHU/LHS dapat ditentukan.`);
        if (job.ros.length === 0) issues.push(`${jobLabel}: tambahkan minimal satu alokasi RO.`);
      }
      if (isOwnedHere) {
        job.ros.forEach((ro, roIndex) => {
          const roLabel = `${jobLabel}, RO ${String(roIndex + 1).padStart(2, "0")}`;
          if (!ro.mak_id) issues.push(`${roLabel}: pilih MAK.`);
          if (Number(ro.plafon) <= 0) issues.push(`${roLabel}: isi plafon lebih dari Rp 0.`);
          if (!participantIds.has(ro.unit_penanggung_jawab_id)) issues.push(`${roLabel}: pilih DPM penanggung jawab dari unit yang terlibat.`);
        });
      }
    });

    addedCollaboratorIds.forEach((unitId) => {
      if (!jobs.some((job) => job.unit_pemilik_id === unitId)) {
        const unitLabel = participantsAsOptions.find((option) => option.value === unitId)?.label ?? "DPM kolaborator";
        issues.push(`${unitLabel}: tetapkan sebagai pemilik minimal satu Job.`);
      }
    });

    if (isLeadUnit) {
      if (!projectInfo.nama_proyek.trim()) issues.push("Isi nama proyek.");
      if (!projectInfo.no_kontrak) issues.push("Nomor kontrak otomatis belum berhasil disiapkan.");
      if (!project.no_kontrak && projectInfo.no_kontrak && !projectInfo.no_kontrak_reservasi_id) issues.push("Nomor kontrak belum terhubung ke reservasi server. Muat ulang form alokasi untuk menyiapkannya kembali.");
      if (contractValue <= 0) issues.push("Isi nilai kontrak lebih dari Rp 0.");
      if (projectInfo.mata_uang_kontrak === "USD" && contractRate <= 0) issues.push("Isi kurs kontrak USD yang lebih besar dari 0.");
      if (!termsComplete) issues.push("Lengkapi persentase pada setiap termin.");
      else if (termsTotal !== 100) issues.push(`Jumlah rencana termin harus tepat 100% (saat ini ${termsTotal}%).`);
      if (Boolean(projectInfo.mulai_kontrak) !== Boolean(projectInfo.berakhir_kontrak)) issues.push("Isi kedua tanggal kontrak atau kosongkan keduanya.");
      else if (projectInfo.mulai_kontrak && projectInfo.berakhir_kontrak < projectInfo.mulai_kontrak) issues.push("Tanggal berakhir kontrak tidak boleh sebelum tanggal mulai.");
      if (contractValue > 0 && totalJobAllocation !== contractValue) issues.push(`Total nilai alokasi Job harus sama dengan nilai kontrak (alokasi ${formatRupiah(totalJobAllocation)} dari ${formatRupiah(contractValue)}).`);
      jobs.forEach((job, jobIndex) => {
        const jobTermTotal = termTargets.reduce((sum, term) => sum + (Number(job.termin_alokasi?.[term.key]) || 0), 0);
        if (jobTermTotal !== (Number(job.nilai_alokasi) || 0)) {
          issues.push(`Job ${job.nomor_job || String(jobIndex + 1)}: total alokasi ke termin harus sama dengan nilai Job (${formatRupiah(jobTermTotal)} dari ${formatRupiah(Number(job.nilai_alokasi) || 0)}).`);
        }
      });
      termTargets.forEach((term) => {
        const allocated = allocatedPerTerm.get(term.key) ?? 0;
        if (allocated !== term.nilai_termin) {
          issues.push(`Termin ${term.nomor_termin}: total alokasi dari semua Job harus sama dengan nilai termin (${formatRupiah(allocated)} dari ${formatRupiah(term.nilai_termin)}).`);
        }
      });
      participantsAsOptions.forEach((option) => {
        if (!jobs.some((job) => job.unit_pemilik_id === option.value)) issues.push(`${option.label}: tetapkan sebagai pemilik minimal satu Job.`);
      });
    }
    return [...new Set(issues)];
  })();
  const readyToSubmit = allSubmitted && persistedProjectInfoReady && savedTotalsMatch;
  const pendingUnits = participants.filter((unit) => !unit.alokasi_dikirim_pada);
  async function reserveJobNumber(key: string) {
    if (reservationRequests.current.has(key)) return;
    reservationRequests.current.add(key);
    try {
      setBrowserToken();
      const response = await requestHrisApi<{ data?: { id: string; nomor_job: string } }>("/api/proyek/job-number/reserve", { method: "POST" });
      const reservation = bodyData<{ id: string; nomor_job: string }>(response);
      if (!reservation?.id || !reservation.nomor_job) throw new Error("Nomor Job tidak diterima dari server.");
      setJobs((current) => current.map((job) => job.key === key && !job.job_proyek_id ? { ...job, nomor_job: reservation.nomor_job, nomor_job_reservasi_id: reservation.id } : job));
    } catch (cause) {
      setError(apiErrorMessage(cause, "Nomor Job belum dapat disiapkan."));
    } finally {
      reservationRequests.current.delete(key);
    }
  }

  async function reserveProjectContractNumber() {
    if (contractReservation.current) return contractReservation.current;
    setBrowserToken();
    const response = await requestHrisApi<{ data?: { id: string; no_kontrak: string } }>(`/api/proyek/${project.id}/contract-number/reserve`, { method: "POST" });
    const reservation = bodyData<{ id: string; no_kontrak: string }>(response);
    if (!reservation?.id || !reservation.no_kontrak) throw new Error("Nomor kontrak tidak diterima dari server.");
    contractReservation.current = { id: reservation.id, number: reservation.no_kontrak };
    setProjectInfo((current) => ({ ...current, no_kontrak: reservation.no_kontrak, no_kontrak_reservasi_id: reservation.id }));
    return contractReservation.current;
  }

  function loadUnitAllocation(unitId: string) {
    setTargetUnitId(unitId);
    setAddedCollaboratorIds([]);
    const participant = participants.find((unit) => unit.id === unitId);
    const nextProjectInfo = projectInfoFrom(project);
    if (participant?.peran?.toUpperCase() === "PENGUSUL" && !project.no_kontrak && contractReservation.current) {
      nextProjectInfo.no_kontrak = contractReservation.current.number;
      nextProjectInfo.no_kontrak_reservasi_id = contractReservation.current.id;
    }
    const isLead = participant?.peran?.toUpperCase() === "PENGUSUL";
    const rows: AllocationJob[] = existingJobs.flatMap((job) => {
      const ownedRos = (job.ro_list ?? []).filter((ro) => ro.id_unit_koordinator === unitId);
      const legacyOwners = [...new Set((job.ro_list ?? []).map((ro) => ro.id_unit_koordinator))];
      const ownerId = job.unit_pemilik_id ?? (legacyOwners.length === 1 ? legacyOwners[0] : "");
      if (isLead ? false : ownerId !== unitId) return [];
      return [{
        key: createClientId(),
        job_proyek_id: job.id,
        nomor_job: job.nomor_job,
        unit_pemilik_id: ownerId,
        nilai_alokasi: job.nilai_alokasi == null ? "" : String(job.nilai_alokasi),
        ada_sampel: typeof job.ada_sampel === "boolean" ? job.ada_sampel : null,
        nama_job: job.nama_job ?? "",
        kategori_job: job.kategori_job ?? "",
        termin_alokasi: Object.fromEntries(nextProjectInfo.termin_list.map((term, index) => {
          const allocation = (job.termin_alokasi_list ?? []).find((item) => Number(item.nomor_termin) === index + 1);
          return [term.key, allocation ? String(allocation.nilai_alokasi) : ""];
        })),
        ros: ownedRos.map((ro) => ({
          key: createClientId(),
          mak_id: ro.mak_id ?? "",
          plafon: String(ro.plafon ?? ""),
          rekening_id: ro.rekening_id ?? "",
          unit_penanggung_jawab_id: ro.unit_penanggung_jawab_id && participantIds.has(ro.unit_penanggung_jawab_id)
            ? ro.unit_penanggung_jawab_id
            : unitId,
          unit_kolaborasi_ids: ro.unit_kolaborasi_ids ?? [],
        })),
      }];
    });
    const initialJobs = rows.length ? rows : (isLead ? [newJob(unitId, nextProjectInfo.termin_list)] : []);
    const candidateDraft = readAllocationDrafts(project.id, identity.userId)[unitId];
    const localDraft = candidateDraft?.unitId === unitId ? candidateDraft : undefined;
    const draftJobs = Array.isArray(localDraft?.jobs) ? localDraft.jobs : null;
    let resolvedProjectInfo = nextProjectInfo;
    if (localDraft) {
      setAddedCollaboratorIds(Array.isArray(localDraft.addedCollaboratorIds) ? localDraft.addedCollaboratorIds : []);
      if (localDraft.projectInfo) {
        const savedProjectInfo = normalizeProjectInfoDraft(localDraft.projectInfo, project);
        resolvedProjectInfo = savedProjectInfo;
        contractReservation.current = savedProjectInfo.no_kontrak_reservasi_id && savedProjectInfo.no_kontrak
          ? { id: savedProjectInfo.no_kontrak_reservasi_id, number: savedProjectInfo.no_kontrak }
          : null;
      }
    }
    const nextJobs = (draftJobs ?? initialJobs).map((job) => ({
      ...job,
      ada_sampel: typeof job.ada_sampel === "boolean" ? job.ada_sampel : rows.find((row) => row.job_proyek_id === job.job_proyek_id)?.ada_sampel ?? null,
      termin_alokasi: Object.fromEntries(resolvedProjectInfo.termin_list.map((term, index) => [
        term.key,
        job.termin_alokasi?.[term.key] ?? (draftJobs ? "" : rows.find((row) => row.job_proyek_id === job.job_proyek_id)?.termin_alokasi[term.key] ?? ""),
      ])),
    }));
    setProjectInfo(resolvedProjectInfo);
    setJobs(nextJobs);
    setError("");
    for (const job of nextJobs) if (!job.job_proyek_id && !job.nomor_job_reservasi_id) void reserveJobNumber(job.key);
    if (participant?.peran?.toUpperCase() === "PENGUSUL" && !project.no_kontrak && !contractReservation.current) {
      void reserveProjectContractNumber().catch((cause) => setError(apiErrorMessage(cause, "Nomor kontrak belum dapat disiapkan.")));
    }
  }

  function requestCloseAllocation() {
    if (allocationSavePending) return;
    setClosePromptOpen(true);
  }

  function saveLocalAllocationDraftAndClose() {
    if (!targetUnitId) {
      setError("Pilih unit DPM sebelum menyimpan draft lokal.");
      return;
    }
    const snapshot: AllocationDraftSnapshot = {
      versi: 1,
      unitId: targetUnitId,
      disimpan_pada: new Date().toISOString(),
      addedCollaboratorIds,
      ...(isLeadUnit ? { projectInfo } : {}),
      jobs,
    };
    try {
      const nextDrafts = { ...readAllocationDrafts(project.id, identity.userId), [targetUnitId]: snapshot };
      localStorage.setItem(allocationDraftStorageKey(project.id, identity.userId), JSON.stringify(nextDrafts));
      setLocalAllocationDrafts(nextDrafts);
      setClosePromptOpen(false);
      setOpen(false);
    } catch {
      setError("Draft lokal tidak dapat disimpan. Periksa ruang penyimpanan browser.");
      setClosePromptOpen(false);
    }
  }

  function discardLocalAllocationDraftAndClose() {
    const nextDrafts = readAllocationDrafts(project.id, identity.userId);
    if (targetUnitId) delete nextDrafts[targetUnitId];
    try {
      localStorage.setItem(allocationDraftStorageKey(project.id, identity.userId), JSON.stringify(nextDrafts));
    } catch {
      // Closing and discarding the unsaved form should still work if storage is unavailable.
    }
    setLocalAllocationDrafts(nextDrafts);
    setClosePromptOpen(false);
    setOpen(false);
  }

  function clearLocalAllocationDraft(unitId: string) {
    const nextDrafts = readAllocationDrafts(project.id, identity.userId);
    if (!nextDrafts[unitId]) return;
    delete nextDrafts[unitId];
    try {
      localStorage.setItem(allocationDraftStorageKey(project.id, identity.userId), JSON.stringify(nextDrafts));
    } catch {
      // In-memory state still clears for this session.
    }
    setLocalAllocationDrafts(nextDrafts);
  }

  useEffect(() => {
    if (!open || !targetUnitId) return;
    for (const job of jobs) if (!job.job_proyek_id && !job.nomor_job_reservasi_id) void reserveJobNumber(job.key);
  }, [open, targetUnitId, jobs]);

  const saveAllocation = use_mutation({
    tag: "masterProyek",
    method: "saveDpmAllocation",
    mutationFn: async () => {
      setBrowserToken();
      const job_list = jobs.map((job) => ({
        ...(job.job_proyek_id ? { job_proyek_id: job.job_proyek_id } : { nomor_job_reservasi_id: job.nomor_job_reservasi_id }),
        ...(isLeadUnit ? { unit_pemilik_id: job.unit_pemilik_id, nilai_alokasi: Number(job.nilai_alokasi) } : {}),
        ...(isLeadUnit ? { termin_alokasi_list: projectInfo.termin_list.map((term, index) => ({ nomor_termin: index + 1, nilai_alokasi: Number(job.termin_alokasi?.[term.key] || 0) })) } : {}),
        ...(job.unit_pemilik_id === targetUnitId ? { nama_job: job.nama_job.trim(), kategori_job: job.kategori_job, ...(job.ada_sampel !== null ? { ada_sampel: job.ada_sampel } : {}) } : {}),
        ro_list: job.unit_pemilik_id === targetUnitId ? job.ros.map((ro) => ({
          mak_id: ro.mak_id,
          id_unit_koordinator: targetUnitId,
          plafon: Number(ro.plafon),
          ...(ro.rekening_id ? { rekening_id: ro.rekening_id } : {}),
          unit_penanggung_jawab_id: ro.unit_penanggung_jawab_id,
          unit_kolaborasi_ids: ro.unit_kolaborasi_ids,
        })) : [],
      }));
      const informasi_proyek = isLeadUnit ? {
        nama_proyek: projectInfo.nama_proyek.trim(),
        ...(projectInfo.no_kontrak_reservasi_id ? { no_kontrak_reservasi_id: projectInfo.no_kontrak_reservasi_id } : {}),
        mulai_kontrak: projectInfo.mulai_kontrak || undefined,
        berakhir_kontrak: projectInfo.berakhir_kontrak || undefined,
        pj_1: projectInfo.pj_1.trim() || undefined,
        pj_2: projectInfo.pj_2.trim() || undefined,
        mata_uang_kontrak: projectInfo.mata_uang_kontrak,
        nilai_kontrak: contractValue,
        ...(projectInfo.mata_uang_kontrak === "USD" ? {
          nilai_kontrak_valas: contractAmount,
          kurs_kontrak: contractRate,
        } : {}),
        termin_list: projectInfo.termin_list.map((term, index) => ({ nomor_termin: index + 1, persentase: Number(term.persentase) })),
      } : undefined;
      return requestHrisApi(`/api/proyek/${project.id}/alokasi-unit`, { method: "PUT", body: JSON.stringify({ ...(isAdmin ? { unit_kerja_id: targetUnitId } : {}), ...(informasi_proyek ? { informasi_proyek, unit_kolaborasi_ids: addedCollaboratorIds } : {}), job_list }) });
    },
    successMessage: "Alokasi Job dan RO unit berhasil dikirim.",
    invalidateKeys: [["api", "masterProyek"]],
    onSuccess: async () => {
      clearLocalAllocationDraft(targetUnitId);
      if (isLeadUnit) contractReservation.current = null;
      await onChanged();
      setOpen(false);
    },
  });

  const submitFinal = use_mutation({
    tag: "masterProyek",
    method: "submitAfterDpmAllocations",
    mutationFn: async () => {
      setBrowserToken();
      return requestHrisApi(`/api/proyek/${project.id}/kirim-validasi`, {
        method: "POST",
      });
    },
    successMessage: "Proyek dikirim ke pemeriksaan Koordinator Layanan.",
    invalidateKeys: [["api", "masterProyek"]],
    onSuccess: onChanged,
  });

  const uploadContract = use_mutation({
    tag: "masterProyek",
    method: "uploadContractDocument",
    mutationFn: async () => {
      if (!contractFile) throw new Error("Pilih dokumen kontrak proyek terlebih dahulu.");
      setBrowserToken();
      return uploadHrisFile(`/api/proyek/${project.id}/sk`, contractFile);
    },
    successMessage: "Kontrak proyek berhasil diunggah.",
    invalidateKeys: [["api", "masterProyek"]],
    onSuccess: async () => { setContractFile(null); await onChanged(); },
  });

  const uploadRab = use_mutation({
    tag: "masterProyek",
    method: "uploadRabDocument",
    mutationFn: async () => {
      if (!rabFile) throw new Error("Pilih dokumen RAB proyek terlebih dahulu.");
      setBrowserToken();
      return uploadHrisFile(`/api/proyek/${project.id}/rab`, rabFile);
    },
    successMessage: "RAB proyek berhasil diunggah.",
    invalidateKeys: [["api", "masterProyek"]],
    onSuccess: async () => { setRabFile(null); await onChanged(); },
  });

  const allocationSavePending = saveAllocation.isPending || uploadContract.isPending || uploadRab.isPending;
  const visibleValidationIssues = uploadContract.isPending || uploadRab.isPending
    ? [...allocationValidationIssues, "Tunggu unggahan dokumen proyek selesai."]
    : allocationValidationIssues;

  function updateJob(key: string, field: "unit_pemilik_id" | "nilai_alokasi" | "nama_job" | "kategori_job", value: string) {
    setJobs((current) => current.map((job) => job.key === key ? { ...job, [field]: value } : job));
  }

  function updateJobSample(key: string, value: string) {
    setJobs((current) => current.map((job) => job.key === key
      ? { ...job, ada_sampel: value === "" ? null : value === "true" }
      : job));
  }

  function changeJobOwner(key: string, unitId: string) {
    setJobs((current) => current.map((job) => job.key !== key ? job : {
      ...job,
      unit_pemilik_id: unitId,
      ros: job.ros.map((ro) => ({ ...ro, unit_penanggung_jawab_id: unitId })),
    }));
  }

  function updateRo(jobKey: string, roKey: string, field: keyof AllocationRo, value: string) {
    setJobs((current) => current.map((job) => job.key === jobKey ? { ...job, ros: job.ros.map((ro) => ro.key === roKey ? { ...ro, [field]: value } : ro) } : job));
  }

  function addJob() {
    const job = newJob(targetUnitId, projectInfo.termin_list);
    setJobs((current) => [...current, job]);
    void reserveJobNumber(job.key);
  }

  function updateJobTermAllocation(jobKey: string, termKey: string, value: string) {
    setJobs((current) => current.map((job) => job.key === jobKey
      ? { ...job, termin_alokasi: { ...job.termin_alokasi, [termKey]: value } }
      : job));
  }

  function addTerm() {
    const term = { key: createClientId(), persentase: "" };
    setProjectInfo((current) => ({ ...current, termin_list: [...current.termin_list, term] }));
    setJobs((current) => current.map((job) => ({ ...job, termin_alokasi: { ...job.termin_alokasi, [term.key]: "" } })));
  }

  function removeTerm(termKey: string) {
    const remainingTerms = projectInfo.termin_list.filter((term) => term.key !== termKey);
    setProjectInfo((current) => ({ ...current, termin_list: remainingTerms }));
    setJobs((current) => current.map((job) => ({
      ...job,
      // Termin dinomori ulang oleh form. Reset nominal agar porsi tidak berpindah tanpa disadari.
      termin_alokasi: Object.fromEntries(remainingTerms.map((term) => [term.key, ""])),
    })));
  }

  function addRo(jobKey: string) {
    setJobs((current) => current.map((job) => job.key === jobKey ? { ...job, ros: [...job.ros, newRo(job.unit_pemilik_id)] } : job));
  }

  function addRoCollaborator(jobKey: string, roKey: string, unitId: string) {
    if (!unitId) return;
    setJobs((current) => current.map((job) => job.key !== jobKey ? job : {
      ...job,
      ros: job.ros.map((ro) => ro.key !== roKey || ro.unit_kolaborasi_ids.includes(unitId) ? ro : { ...ro, unit_kolaborasi_ids: [...ro.unit_kolaborasi_ids, unitId] }),
    }));
  }

  function removeRoCollaborator(jobKey: string, roKey: string, unitId: string) {
    setJobs((current) => current.map((job) => job.key !== jobKey ? job : {
      ...job,
      ros: job.ros.map((ro) => ro.key !== roKey ? ro : {
        ...ro,
        unit_kolaborasi_ids: ro.unit_kolaborasi_ids.filter((id) => id !== unitId),
      }),
    }));
  }

  function addProjectCollaborator(unitId: string) {
    if (!unitId || participantIds.has(unitId)) return;
    setAddedCollaboratorIds((current) => current.includes(unitId) ? current : [...current, unitId]);
  }

  function removeProjectCollaborator(unitId: string) {
    setAddedCollaboratorIds((current) => current.filter((id) => id !== unitId));
    setJobs((current) => current.map((job) => ({
      ...job,
      ros: job.ros.map((ro) => ({
        ...ro,
        unit_kolaborasi_ids: ro.unit_kolaborasi_ids.filter((id) => id !== unitId),
        unit_penanggung_jawab_id: ro.unit_penanggung_jawab_id === unitId ? targetUnitId : ro.unit_penanggung_jawab_id,
      })),
    })));
  }

  function submitAllocation() {
    setError("");
    if (!targetUnitId || !jobs.length) return setError("Pilih unit DPM dan tambahkan minimal satu Job.");
    if (jobs.some((job) => job.unit_pemilik_id === targetUnitId && (!job.ros.length || job.ros.some((ro) => !ro.mak_id || Number(ro.plafon) <= 0)))) return setError("Setiap RO pada Job DPM ini harus memiliki MAK dan plafon lebih dari nol.");
    if (jobs.some((job) => job.unit_pemilik_id === targetUnitId && job.ros.some((ro) => !participantIds.has(ro.unit_penanggung_jawab_id)))) return setError("Pilih DPM penanggung jawab RO dari unit yang terlibat dalam proyek.");
    if (jobs.some((job) => !job.job_proyek_id && !job.nomor_job_reservasi_id)) return setError("Tunggu sampai nomor Job otomatis selesai disiapkan.");
    if (jobs.some((job) => !job.unit_pemilik_id || !participantIds.has(job.unit_pemilik_id))) return setError("Pilih DPM pemilik untuk setiap Job.");
    if (jobs.some((job) => job.unit_pemilik_id === targetUnitId && (!job.nama_job.trim() || !job.kategori_job || !job.ros.length))) return setError("Lengkapi nama, kategori, dan minimal satu RO untuk setiap Job milik unit ini.");
    if (isLeadUnit && jobs.some((job) => Number(job.nilai_alokasi) <= 0)) return setError("Isi alokasi nilai kontrak untuk setiap Job.");
    if (isLeadUnit && totalJobAllocation !== contractValue) return setError("Jumlah alokasi seluruh Job harus sama dengan nilai kontrak.");
    if (isLeadUnit && !jobTermAllocationsValid) return setError("Lengkapi alokasi nominal Job pada setiap termin hingga total per Job dan total per termin seimbang.");
    if (isLeadUnit && participantsAsOptions.some((option) => !jobs.some((job) => job.unit_pemilik_id === option.value))) return setError("Setiap DPM yang terlibat harus ditetapkan sebagai pemilik minimal satu Job.");
    if (isLeadUnit && !projectInfoValid) return setError("Lengkapi informasi proyek, kontrak, nilai, dan rencana termin 100%.");
    if (uploadContract.isPending || uploadRab.isPending) return setError("Tunggu unggahan dokumen selesai sebelum menyimpan alokasi.");
    void saveAllocation.mutateAsync().catch((cause) => setError(apiErrorMessage(cause, "Alokasi unit gagal disimpan.")));
  }

  if (project.status_proyek !== "MENUNGGU_ALOKASI_DPM") return null;

  return (
    <section className="space-y-4 rounded-xl border bg-background p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Alokasi Job dan RO per unit DPM</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">DPM utama membagi nilai kontrak per Job dan menetapkan pemiliknya. Setiap DPM mengisi rincian Job serta RO/MAK bagiannya.</p>
        </div>
        <StatusBadge status="warn">Draft menunggu alokasi</StatusBadge>
      </div>

      <div className="grid gap-2">
        {participants.map((unit) => {
          const submitted = Boolean(unit.alokasi_dikirim_pada);
          const unitJobs = existingJobs.filter((job) => job.unit_pemilik_id === unit.id || job.unit_pemilik?.id === unit.id);
          const unitRoCount = unitJobs.reduce((total, job) => total + (job.ro_list?.length ?? 0), 0);
          const localDraft = localAllocationDrafts[unit.id];
          const localDraftRoCount = localDraft?.jobs.reduce((total, job) => total + job.ros.length, 0) ?? 0;
          // The backend resolves Subkoordinator accounts to their parent DPM.
          const isCurrentUnit = (unitAkunProyekId || identity.unitKerjaId) === unit.id;
          return (
            <article key={unit.id} className="space-y-3 rounded-lg border p-3 sm:px-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium" title={[unit.kode_unit, unit.nama_unit].filter(Boolean).join(" — ")}>{unit.nama_unit}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{unit.kode_unit} · {unit.peran === "PENGUSUL" ? "DPM utama" : "DPM terlibat"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-xs ${submitted ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{submitted ? "Terkirim" : "Menunggu"}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {submitted && <p className="text-xs text-muted-foreground">Dikirim {formatDate(unit.alokasi_dikirim_pada)}</p>}
                  {(isAdmin || (mayEdit && isCurrentUnit)) && (
                    <Button type="button" variant={localDraft ? "default" : "outline"} size="sm" onClick={() => { loadUnitAllocation(unit.id); setOpen(true); }}>
                      {localDraft ? <><Save size={14} /> Lanjutkan draft</> : submitted ? "Perbarui alokasi" : "Isi alokasi Job/RO"}
                    </Button>
                  )}
                </div>
              </div>

              {localDraft && <div className="rounded-md border border-amber-200 bg-amber-50/50 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Clock3 size={14} className="shrink-0 text-amber-700" />
                    <p className="text-xs font-semibold text-amber-950">Draft lokal tersimpan di browser ini</p>
                    <span className="text-xs text-muted-foreground">{formatDate(localDraft.disimpan_pada)} · {localDraft.jobs.length} Job · {localDraftRoCount} RO</span>
                  </div>
                  {(isAdmin || (mayEdit && isCurrentUnit)) && <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground" onClick={() => clearLocalAllocationDraft(unit.id)}>Hapus draft</Button>}
                </div>
                {localDraft.jobs.length > 0 && <div className="mt-2 divide-y border-t border-amber-200/70">
                  {localDraft.jobs.map((job, index) => <div key={job.key} className="grid gap-1 py-2 text-xs sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{job.nomor_job || `Job ${String(index + 1).padStart(2, "0")}`} · {job.nama_job || "Nama Job belum diisi"}</p>
                      <p className="truncate text-muted-foreground">{job.ros.length ? job.ros.map((ro) => maks.find((mak) => mak.id === ro.mak_id)?.nama_mak || (ro.mak_id ? "MAK terpilih" : "MAK belum dipilih")).join(", ") : "Belum ada rincian RO"}</p>
                    </div>
                    <p className="truncate text-muted-foreground">{job.ros.map((ro) => formatRupiah(Number(ro.plafon) || 0)).join(" + ") || "Plafon belum diisi"}</p>
                    {isLeadUnit && <p className="font-semibold tabular-nums sm:text-right">Alokasi {formatRupiah(Number(job.nilai_alokasi) || 0)}</p>}
                  </div>)}
                </div>}
              </div>}

              {unitJobs.length > 0 ? (
                <details open className="group overflow-hidden rounded-lg border bg-muted/10">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-muted/30 [&::-webkit-details-marker]:hidden">
                    <span className="font-medium">Rincian Job dan RO</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {unitJobs.length} Job · {unitRoCount} RO
                      <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
                    </span>
                  </summary>
                  <div className="space-y-3 border-t p-3">
                    {unitJobs.map((job) => {
                      const jobRos = job.ro_list?.length ? job.ro_list : (project.ro_list ?? []).filter((ro) => ro.job_proyek_id === job.id || ro.nomor_job === job.nomor_job);
                      const directCost = jobRos.reduce((sum, ro) => sum + Number(ro.plafon ?? 0), 0);
                      const allocation = Number(job.nilai_alokasi ?? job.ringkasan_keuangan?.nilai_alokasi ?? 0);
                      const margin = Number(job.ringkasan_keuangan?.margin ?? allocation - directCost);
                      const marginPercent = allocation > 0
                        ? Number(job.ringkasan_keuangan?.persentase_margin ?? (margin / allocation) * 100)
                        : null;

                      return (
                        <section key={job.id} className="overflow-hidden rounded-md border bg-background">
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b px-3 py-2.5">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold">{job.nomor_job}</p>
                              <p className="mt-0.5 text-sm text-muted-foreground">{job.nama_job || "Nama Job belum diisi"}</p>
                            </div>
                            {job.kategori_job && <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">{categories.find(([value]) => value === job.kategori_job)?.[1] ?? job.kategori_job}</span>}
                          </div>

                          <dl className="grid gap-2 border-b bg-muted/10 px-3 py-2 sm:grid-cols-3">
                            <div><dt className="text-xs text-muted-foreground">Nilai alokasi Job</dt><dd className="mt-0.5 text-sm font-medium">{formatRupiah(allocation)}</dd></div>
                            <div><dt className="text-xs text-muted-foreground">Total plafon RO</dt><dd className="mt-0.5 text-sm font-medium">{formatRupiah(directCost)}</dd></div>
                            <div><dt className="text-xs text-muted-foreground">Margin Job</dt><dd className={`mt-0.5 text-sm font-medium ${margin < 0 ? "text-destructive" : "text-emerald-700"}`}>{formatRupiah(margin)} <span className="font-normal text-muted-foreground">({marginPercent === null ? "belum dihitung" : `${marginPercent.toFixed(2)}%`})</span></dd></div>
                          </dl>

                          {jobRos.length > 0 ? (
                            <div className="divide-y">
                              {jobRos.map((ro) => {
                                const mak = ro.mak ?? maks.find((row) => row.id === ro.mak_id);
                                const makLabel = [mak?.kode_mak, mak?.nama_mak].filter(Boolean).join(" - ") || "MAK belum tersedia";
                                const responsibleUnit = participants.find((participant) => participant.id === ro.unit_penanggung_jawab_id);
                                const collaborators = (ro.unit_kolaborasi_ids ?? []).map((id) => participants.find((participant) => participant.id === id)?.nama_unit).filter(Boolean);
                                return (
                                  <div key={ro.id} className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                                    <div className="min-w-0">
                                      <p className="truncate font-medium">{makLabel}</p>
                                      <p className="text-xs text-muted-foreground">{responsibleUnit?.nama_unit ? `DPM penanggung jawab: ${responsibleUnit.nama_unit}` : ro.pj ? `Penanggung jawab: ${ro.pj}` : "Penanggung jawab belum diisi"}{collaborators.length > 0 ? ` | Kolaborasi: ${collaborators.join(", ")}` : ""}</p>
                                    </div>
                                    <p className="font-medium tabular-nums sm:text-right">{formatRupiah(Number(ro.plafon ?? 0))}</p>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="px-3 py-3 text-sm text-muted-foreground">Belum ada rincian RO pada Job ini.</p>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </details>
              ) : submitted ? (
                <p className="rounded-md bg-muted/20 px-3 py-2 text-xs text-muted-foreground">Alokasi sudah dikirim, tetapi rincian Job dan RO belum tersedia pada data proyek.</p>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/30 px-3 py-2 text-sm">
        <p className="text-muted-foreground">Direct Cost dari seluruh plafon RO: <strong className="text-foreground">{formatRupiah(jobTotals)}</strong>.</p>
        {isSubmitter && (
          <Button type="button" size="sm" disabled={!readyToSubmit || submitFinal.isPending} onClick={() => void submitFinal.mutateAsync().catch(() => undefined)}>
            {submitFinal.isPending ? <LoaderCircle className="animate-spin" size={15} /> : <Send size={15} />}
            Kirim ke pemeriksaan
          </Button>
        )}
      </div>
      {isSubmitter && !allSubmitted && <p className="text-xs text-amber-800">Menunggu alokasi dari {pendingUnits.length} unit DPM.</p>}
      {allSubmitted && !persistedProjectInfoReady && <p className="text-xs text-amber-800">DPM utama perlu melengkapi informasi kontrak, pembagian nilai per Job, dan rencana termin.</p>}
      {allSubmitted && !savedTotalsMatch && <p className="text-xs text-destructive">Periksa total alokasi nilai Job dan Direct Cost yang dihitung dari seluruh plafon RO.</p>}

      <Modal
        open={open}
        onClose={requestCloseAllocation}
        title="Isi alokasi Job dan RO"
        description="Nomor Job dibuat oleh sistem. RO yang memakai Job yang sama akan tercatat sebagai split alokasi."
        size="xl"
        bodyClassName="space-y-4"
        footer={<>
          {!allocationFieldsValid && <p className="mr-auto min-w-0 flex-1 basis-full text-xs font-medium text-rose-800 sm:basis-auto">Belum bisa disimpan: {visibleValidationIssues[0] ?? "Periksa data wajib yang ditandai."}</p>}
          {allocationFieldsValid && (uploadContract.isPending || uploadRab.isPending) && <p className="mr-auto min-w-0 flex-1 basis-full text-xs font-medium text-rose-800 sm:basis-auto">Tunggu unggahan dokumen proyek selesai.</p>}
          <Button type="button" variant="outline" disabled={allocationSavePending} onClick={requestCloseAllocation}>Batal</Button>
          <Button type="button" disabled={!allocationFieldsValid || allocationSavePending} onClick={submitAllocation}>{saveAllocation.isPending && <LoaderCircle className="animate-spin" size={15} />} {isLeadUnit ? "Simpan data proyek & alokasi" : "Kirim alokasi unit"}</Button>
        </>}
      >
        <section className="space-y-4 rounded-lg border p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Unit DPM dalam proyek</h3>
              <p className="mt-1 text-xs text-muted-foreground">Pilih unit yang sedang mengisi alokasi, lalu tambahkan unit kolaborator bila diperlukan.</p>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{participantsAsOptions.length} unit</span>
          </div>

          <div className={`grid gap-3 ${isLeadUnit ? "sm:grid-cols-2" : ""}`}>
            <div className="min-w-0 space-y-1.5 rounded-md bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">Unit DPM yang sedang diisi</p>
              {isAdmin ? <FilterCombobox options={participantsAsOptions} value={targetUnitId} onValueChange={loadUnitAllocation} label="Pilih unit DPM" invalid={!targetUnitId} /> : <p className="truncate text-sm font-medium">{selectedUnitLabel}</p>}
              <p className="text-xs text-muted-foreground">RO baru pada formulir ini otomatis dimiliki unit tersebut.</p>
            </div>

            {isLeadUnit && <div className="min-w-0 space-y-1.5 rounded-md bg-muted/30 p-3">
              <label className="grid gap-1.5 text-xs font-medium">
                <span>Tambah DPM kolaborator</span>
                {unitsLoading ? (
                  <span className="flex h-10 items-center gap-2 rounded-lg border bg-background px-3 font-normal text-muted-foreground"><LoaderCircle size={14} className="animate-spin" /> Memuat daftar DPM…</span>
                ) : unitsError ? (
                  <span className="flex h-10 items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 font-normal text-amber-900"><span>Daftar DPM belum dapat dimuat.</span><Button type="button" size="sm" variant="outline" onClick={reloadUnits}>Coba lagi</Button></span>
                ) : units.length === 0 ? (
                  <span className="flex h-10 items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 font-normal text-amber-900"><span>Belum ada unit DPM yang tersedia.</span><Button type="button" size="sm" variant="outline" onClick={reloadUnits}>Muat ulang</Button></span>
                ) : availableProjectCollaborators.length > 0 ? (
                  <FilterCombobox options={availableProjectCollaborators} value="" onValueChange={addProjectCollaborator} label="Pilih DPM untuk ditambahkan" />
                ) : (
                  <span className="flex h-10 items-center rounded-lg border border-dashed bg-background px-3 font-normal text-muted-foreground">Semua DPM yang tersedia sudah terlibat.</span>
                )}
              </label>
              <p className="text-xs text-muted-foreground">Setiap unit kolaborator perlu ditetapkan sebagai pemilik minimal satu Job.</p>
            </div>}
          </div>

          {isLeadUnit && <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">Daftar unit terlibat</p>
              <span className="text-xs text-muted-foreground">{participantsAsOptions.length} unit</span>
            </div>
            {participantsAsOptions.length ? <div className="grid gap-2 sm:grid-cols-2">
              {participantsAsOptions.map((option) => {
                const isPending = addedCollaboratorIds.includes(option.value);
                const participant = participants.find((unit) => unit.id === option.value);
                const isSubmitter = participant?.peran?.toUpperCase() === "PENGUSUL";
                return <div key={option.value} className="flex min-w-0 items-center justify-between gap-2 rounded-md border bg-background px-3 py-2">
                  <span className="min-w-0 truncate text-xs font-medium">{option.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${isSubmitter ? "bg-slate-100 text-slate-700" : isPending ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                      {isSubmitter ? "Pengusul" : isPending ? "Baru" : "Kolaborator"}
                    </span>
                    {isPending && <Button type="button" variant="ghost" size="sm" aria-label={`Hapus ${option.label}`} title={`Hapus ${option.label}`} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => removeProjectCollaborator(option.value)}><Trash2 size={13} /></Button>}
                  </span>
                </div>;
              })}
            </div> : <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Belum ada unit terlibat.</p>}
          </div>}
        </section>

        {!allocationFieldsValid && <div role="status" aria-live="polite" className="space-y-2 rounded-lg border border-rose-300 bg-rose-50/80 p-3 text-rose-950">
          <p className="text-sm font-semibold">Data belum bisa disimpan. Periksa bagian berikut:</p>
          <ul className="grid gap-1 pl-5 text-xs leading-relaxed sm:grid-cols-2">
            {allocationValidationIssues.slice(0, 8).map((issue) => <li key={issue} className="list-disc">{issue}</li>)}
          </ul>
          {allocationValidationIssues.length > 8 && <p className="text-xs font-medium">Masih ada {allocationValidationIssues.length - 8} hal lain yang perlu dilengkapi.</p>}
        </div>}

        {isLeadUnit && <section className="space-y-4 rounded-lg border p-4">
          <div>
            <h3 className="text-sm font-semibold">Informasi proyek dan kontrak</h3>
            <p className="mt-1 text-xs text-muted-foreground">DPM utama melengkapi identitas proyek, kontrak, nilai, dan termin.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2"><span className={!projectInfo.nama_proyek.trim() ? "text-rose-800" : undefined}>Nama proyek *</span><Input aria-invalid={!projectInfo.nama_proyek.trim()} value={projectInfo.nama_proyek} onChange={(event) => setProjectInfo((current) => ({ ...current, nama_proyek: event.target.value }))} /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span className={!projectInfo.no_kontrak || (!project.no_kontrak && !projectInfo.no_kontrak_reservasi_id) ? "text-rose-800" : undefined}>Nomor kontrak *</span><Input aria-invalid={!projectInfo.no_kontrak || (!project.no_kontrak && !projectInfo.no_kontrak_reservasi_id)} value={projectInfo.no_kontrak} readOnly className="bg-muted/30 font-mono" placeholder="Menyiapkan nomor kontrak..." /></label>
            <p className="self-end pb-2 text-xs text-muted-foreground">Nomor dibuat otomatis untuk DPM utama.</p>
            <label className="grid gap-1.5 text-sm font-medium"><span className={(Boolean(projectInfo.mulai_kontrak) !== Boolean(projectInfo.berakhir_kontrak)) || Boolean(projectInfo.mulai_kontrak && projectInfo.berakhir_kontrak < projectInfo.mulai_kontrak) ? "text-rose-800" : undefined}>Mulai kontrak</span><Input type="date" aria-invalid={(Boolean(projectInfo.mulai_kontrak) !== Boolean(projectInfo.berakhir_kontrak)) || Boolean(projectInfo.mulai_kontrak && projectInfo.berakhir_kontrak < projectInfo.mulai_kontrak)} value={projectInfo.mulai_kontrak} onChange={(event) => setProjectInfo((current) => ({ ...current, mulai_kontrak: event.target.value }))} /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span className={(Boolean(projectInfo.mulai_kontrak) !== Boolean(projectInfo.berakhir_kontrak)) || Boolean(projectInfo.mulai_kontrak && projectInfo.berakhir_kontrak < projectInfo.mulai_kontrak) ? "text-rose-800" : undefined}>Berakhir kontrak</span><Input type="date" aria-invalid={(Boolean(projectInfo.mulai_kontrak) !== Boolean(projectInfo.berakhir_kontrak)) || Boolean(projectInfo.mulai_kontrak && projectInfo.berakhir_kontrak < projectInfo.mulai_kontrak)} value={projectInfo.berakhir_kontrak} onChange={(event) => setProjectInfo((current) => ({ ...current, berakhir_kontrak: event.target.value }))} /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>PJ 1</span><Input value={projectInfo.pj_1} onChange={(event) => setProjectInfo((current) => ({ ...current, pj_1: event.target.value }))} /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>PJ 2</span><Input value={projectInfo.pj_2} onChange={(event) => setProjectInfo((current) => ({ ...current, pj_2: event.target.value }))} /></label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              <span>Mata uang kontrak *</span>
              <FilterCombobox
                options={[{ value: "IDR", label: "Rupiah (IDR)" }, { value: "USD", label: "Dolar Amerika (USD)" }]}
                value={projectInfo.mata_uang_kontrak}
                onValueChange={(value) => {
                  if (value !== "IDR" && value !== "USD") return;
                  setProjectInfo((current) => ({ ...current, mata_uang_kontrak: value, nilai_kontrak: "" }));
                }}
                label="Pilih mata uang kontrak"
              />
            </label>
            {projectInfo.mata_uang_kontrak === "USD" ? <>
              <label className="grid gap-1.5 text-sm font-medium">
                <span className={contractAmount <= 0 ? "text-rose-800" : undefined}>Nilai kontrak (USD) *</span>
                <div className="flex h-10 items-center rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
                  <span className="mr-2 text-muted-foreground">$</span>
                  <Input aria-invalid={contractAmount <= 0} type="number" min="0" step="0.01" inputMode="decimal" className="h-full border-0 px-0 shadow-none focus-visible:ring-0" value={projectInfo.nilai_kontrak} onChange={(event) => setProjectInfo((current) => ({ ...current, nilai_kontrak: event.target.value }))} placeholder="0.00" />
                </div>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                <span className={contractRate <= 0 ? "text-rose-800" : undefined}>Kurs kontrak (IDR per USD) *</span>
                <Input aria-invalid={contractRate <= 0} type="number" min="0" step="0.00000001" inputMode="decimal" value={projectInfo.kurs_kontrak} onChange={(event) => setProjectInfo((current) => ({ ...current, kurs_kontrak: event.target.value }))} placeholder="Contoh: 15800" />
              </label>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Nilai setara untuk pembagian Job dan RO: <strong className="text-foreground">{formatRupiah(contractValue)}</strong>
                {contractAmount > 0 && contractRate > 0 ? <span> ({formatUsd(contractAmount)} × kurs {contractRate.toLocaleString("id-ID")})</span> : null}.
                Kurs ini disimpan sebagai kurs kontrak; kurs pajak dan kurs saat penerimaan dicatat pada tahap invoice.
              </p>
            </> : <label className="grid gap-1.5 text-sm font-medium">
              <span className={contractValue <= 0 ? "text-rose-800" : undefined}>Nilai kontrak (IDR) *</span>
              <MoneyInput aria-invalid={contractValue <= 0} value={projectInfo.nilai_kontrak} onValueChange={(value) => setProjectInfo((current) => ({ ...current, nilai_kontrak: value }))} />
            </label>}
          </div>
          <div className={`space-y-2 rounded-md border p-3 transition-colors ${termsValid ? "border-emerald-200 bg-emerald-50/40" : "border-rose-300 bg-rose-50/70 ring-1 ring-rose-200"}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`text-sm font-medium ${termsValid ? "text-foreground" : "text-rose-800"}`}>Rencana termin *</p>
                <p className="text-xs text-muted-foreground">Persentase semua termin harus berjumlah tepat 100%.</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addTerm}><Plus size={13} /> Tambah</Button>
            </div>
            {projectInfo.termin_list.map((term, index) => (
              <div key={term.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                <label className="grid gap-1 text-sm">
                  <span className={`text-xs ${termsValid ? "text-muted-foreground" : "font-medium text-rose-800"}`}>Termin {String(index + 1).padStart(2, "0")} (%)</span>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={term.persentase}
                    aria-invalid={!termsValid}
                    className={!termsValid ? "border-rose-300 focus-visible:ring-rose-300" : undefined}
                    onChange={(event) => setProjectInfo((current) => ({ ...current, termin_list: current.termin_list.map((item) => item.key === term.key ? { ...item, persentase: event.target.value } : item) }))}
                  />
                </label>
                {projectInfo.termin_list.length > 1 && <Button type="button" size="sm" variant="ghost" aria-label="Hapus termin" onClick={() => removeTerm(term.key)}><Trash2 size={14} /></Button>}
              </div>
            ))}
            <div className={`rounded-md px-2.5 py-2 text-xs ${termsValid ? "bg-emerald-100/70 text-emerald-800" : "bg-rose-100 text-rose-800"}`} role="status" aria-live="polite">
              {termsValid
                ? <>Total termin: <strong>{termsTotal}% / 100%</strong> dari nilai kontrak {formatRupiah(contractValue)}.</>
                : !termsComplete
                  ? <>Lengkapi persentase setiap termin. Total saat ini <strong>{termsTotal}% / 100%</strong>.</>
                  : <>Total termin saat ini <strong>{termsTotal}% / 100%</strong>. {termsTotal < 100 ? "Tambahkan" : "Kurangi"} <strong>{termsDifference.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%</strong> agar rencana termin seimbang.</>}
            </div>
          </div>
        </section>}

        <section className="relative isolate space-y-4 overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/80 via-background to-emerald-50/60 p-4 shadow-sm sm:p-5">
          <div className="pointer-events-none absolute -right-12 -top-16 -z-10 size-48 rounded-full bg-sky-100/70 blur-3xl" />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-800">Ringkasan anggaran</p>
              <h3 className="mt-1 text-base font-semibold">Nilai proyek</h3>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">Nilai kontrak dibagi ke Job. Direct Cost saat ini dihitung dari plafon RO yang sudah diisi dan dapat berubah saat DPM lain melengkapi alokasinya; margin adalah nilai kontrak dikurangi Direct Cost saat ini.</p>
            </div>
            <span className="rounded-full border border-sky-200 bg-white/80 px-3 py-1 text-[11px] font-medium text-sky-900">Kontrak = Direct Cost + Margin</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="min-w-0 rounded-lg border border-slate-200 border-t-2 border-t-slate-500 bg-white/90 p-3.5 shadow-sm sm:p-4">
              <p className="text-xs font-medium text-muted-foreground">Nilai kontrak</p>
              <p className="mt-2 break-words text-xl font-bold tracking-tight tabular-nums text-slate-950 sm:text-2xl">{formatRupiah(contractValue)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{projectInfo.mata_uang_kontrak === "USD" && contractAmount > 0 ? `${formatUsd(contractAmount)} × kurs ${contractRate.toLocaleString("id-ID")}` : "Nilai dasar pembagian proyek"}</p>
            </div>
            <div className="min-w-0 rounded-lg border border-sky-200 border-t-2 border-t-sky-600 bg-sky-50/80 p-3.5 shadow-sm sm:p-4">
              <p className="text-xs font-medium text-sky-900">Direct Cost saat ini</p>
              <p className="mt-2 break-words text-xl font-bold tracking-tight tabular-nums text-sky-950 sm:text-2xl">{formatRupiah(plannedDirectCost)}</p>
              <p className="mt-1 text-[11px] text-sky-800">{directCostOfProjectPercent === null ? "Persentase tersedia setelah nilai kontrak diisi" : `${directCostOfProjectPercent.toFixed(2)}% dari nilai kontrak`}</p>
            </div>
            <div className={`min-w-0 rounded-lg border border-t-2 bg-white/90 p-3.5 shadow-sm sm:p-4 ${totalMargin < 0 ? "border-rose-200 border-t-rose-600" : "border-emerald-200 border-t-emerald-600"}`}>
              <p className={`text-xs font-medium ${totalMargin < 0 ? "text-rose-900" : "text-emerald-900"}`}>Margin proyek</p>
              <p className={`mt-2 break-words text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${totalMargin < 0 ? "text-rose-700" : "text-emerald-700"}`}>{formatRupiah(totalMargin)}</p>
              <p className={`mt-1 text-[11px] ${totalMargin < 0 ? "text-rose-800" : "text-emerald-800"}`}>{marginOfProjectPercent === null ? "Persentase tersedia setelah nilai kontrak diisi" : `${marginOfProjectPercent.toFixed(2)}% dari nilai kontrak`}</p>
            </div>
          </div>

          <div className="rounded-lg border border-white/80 bg-white/75 px-3.5 py-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-700">Komposisi nilai kontrak</span>
              <span className="text-muted-foreground">100% nilai proyek</span>
            </div>
            <div className="flex h-3.5 overflow-hidden rounded-full bg-slate-200" role="img" aria-label={`Komposisi: Direct Cost ${directCostOfProjectPercent === null ? 0 : directCostOfProjectPercent.toFixed(2)} persen, margin ${marginOfProjectPercent === null ? 0 : marginOfProjectPercent.toFixed(2)} persen`}>
              <div className="h-full bg-sky-600 transition-[width]" style={{ width: `${directCostBarWidth}%` }} />
              <div className="h-full bg-emerald-500 transition-[width]" style={{ width: `${marginBarWidth}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-sky-600" />Direct Cost</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-500" />Margin</span>
            </div>
          </div>
          {isLeadUnit && <div className={`space-y-3 rounded-lg border p-3 ${remainingContractAllocation === 0 && contractValue > 0 ? "border-emerald-200 bg-emerald-50/50" : remainingContractAllocation < 0 ? "border-rose-200 bg-rose-50/60" : "border-amber-200 bg-amber-50/60"}`}>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-background/80 px-3 py-2">
                <p className="text-xs text-muted-foreground">Plafon kontrak</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(contractValue)}</p>
              </div>
              <div className="rounded-md bg-background/80 px-3 py-2">
                <p className="text-xs text-muted-foreground">Sudah dibagikan ke Job</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(totalJobAllocation)}</p>
              </div>
              <div className="rounded-md bg-background/80 px-3 py-2">
                <p className="text-xs text-muted-foreground">{remainingContractAllocation < 0 ? "Kelebihan alokasi" : "Sisa plafon kontrak"}</p>
                <p className={`mt-1 text-sm font-semibold tabular-nums ${remainingContractAllocation < 0 ? "text-rose-700" : remainingContractAllocation === 0 ? "text-emerald-700" : "text-amber-800"}`}>
                  {formatRupiah(Math.abs(remainingContractAllocation))}
                </p>
              </div>
            </div>
            <p className={`text-xs ${remainingContractAllocation < 0 ? "text-rose-800" : remainingContractAllocation === 0 ? "text-emerald-800" : "text-amber-900"}`}>
              {contractValue <= 0
                ? "Isi plafon kontrak terlebih dahulu."
                : remainingContractAllocation < 0
                  ? "Total alokasi Job melebihi plafon kontrak. Kurangi alokasi Job sebesar nilai kelebihan."
                  : remainingContractAllocation === 0
                    ? "Seluruh plafon kontrak sudah dibagikan ke Job."
                    : "Nilai ini adalah plafon kontrak yang belum dibagikan. Gunakan sebagai acuan saat mengisi Nilai alokasi Job."}
            </p>
          </div>}
          {totalMargin < 0 && <p className="text-xs text-amber-800">Direct Cost saat ini lebih besar dari alokasi nilai proyek. Kondisi ini tetap dapat dikirim untuk ditinjau pada tahap validasi.</p>}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-sm font-semibold">Job dan alokasi RO</h3><p className="text-xs text-muted-foreground">Setiap Job memiliki satu DPM pemilik dan dapat memuat beberapa RO.</p></div>
          {isLeadUnit && <Button type="button" size="sm" variant="outline" onClick={addJob}><Plus size={14} /> Tambah Job</Button>}
        </div>

        {jobs.map((job, index) => {
          const selectedExisting = existingJobs.find((item) => item.id === job.job_proyek_id);
          const jobOwnedHere = job.unit_pemilik_id === targetUnitId;
          const savedDirectCost = (selectedExisting?.ro_list ?? []).reduce((sum, ro) => sum + Number(ro.plafon ?? 0), 0);
          const jobDirectCost = jobOwnedHere
            ? job.ros.reduce((sum, ro) => sum + (Number(ro.plafon) || 0), 0)
            : savedDirectCost;
          const jobAllocation = Number(job.nilai_alokasi) || 0;
          const otherJobsAllocation = totalJobAllocation - jobAllocation;
          const availableForThisJob = Math.max(0, contractValue - otherJobsAllocation);
          const remainingAfterThisJob = contractValue - otherJobsAllocation - jobAllocation;
          const jobMargin = jobAllocation - jobDirectCost;
          const jobMarginPercent = jobAllocation > 0 ? (jobMargin / jobAllocation) * 100 : null;
          const owner = participantsAsOptions.find((option) => option.value === job.unit_pemilik_id);
          const ownerHasSavedRos = Boolean(selectedExisting?.ro_list?.length);
          return (
            <article key={job.key} className="space-y-3 rounded-lg border p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold">Job {String(index + 1).padStart(2, "0")}</h4>
                  <p className={`mt-0.5 break-all font-mono text-xs ${!job.job_proyek_id && !job.nomor_job_reservasi_id ? "font-medium text-rose-800" : "text-muted-foreground"}`}>{selectedExisting?.nomor_job ?? job.nomor_job ?? "Menyiapkan nomor Job…"}</p>
                </div>
                {isLeadUnit && !job.job_proyek_id && jobs.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setJobs((current) => current.filter((item) => item.key !== job.key))}><Trash2 size={14} /> Hapus Job</Button>}
              </div>

              {isLeadUnit && <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                  <span className={!job.unit_pemilik_id || !participantIds.has(job.unit_pemilik_id) ? "text-rose-800" : undefined}>DPM pemilik Job *</span>
                  {ownerHasSavedRos
                    ? <div className="flex min-h-9 items-center rounded-md border bg-muted/30 px-3 text-sm font-normal">{owner?.label ?? "DPM tidak ditemukan"}</div>
                    : <FilterCombobox options={participantsAsOptions} value={job.unit_pemilik_id} onValueChange={(value) => changeJobOwner(job.key, value)} label="Pilih DPM pemilik" invalid={!job.unit_pemilik_id || !participantIds.has(job.unit_pemilik_id)} />}
                  {ownerHasSavedRos && <span className="text-xs text-muted-foreground">Pemilik dikunci karena Job ini sudah memiliki alokasi RO.</span>}
                </label>
                <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                  <span className={jobAllocation <= 0 || jobAllocation > availableForThisJob ? "text-rose-800" : undefined}>Nilai alokasi Job *</span>
                  <MoneyInput aria-label="Nilai alokasi Job" aria-invalid={jobAllocation <= 0 || jobAllocation > availableForThisJob} value={job.nilai_alokasi} onValueChange={(value) => updateJob(job.key, "nilai_alokasi", value)} />
                  <span className="text-xs font-normal text-muted-foreground">Maksimum untuk Job ini: {formatRupiah(availableForThisJob)} (plafon kontrak dikurangi alokasi Job lain).</span>
                  {jobAllocation > availableForThisJob
                    ? <span className="text-xs font-normal text-rose-700">Nilai Job melebihi sisa plafon sebesar {formatRupiah(jobAllocation - availableForThisJob)}.</span>
                    : <span className="text-xs font-normal text-muted-foreground">Sisa plafon kontrak setelah Job ini: {formatRupiah(Math.max(0, remainingAfterThisJob))}.</span>}
                </label>
              </div>}

              {!isLeadUnit && <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0"><p className="text-xs text-muted-foreground">DPM pemilik Job</p><p className="mt-1 truncate text-sm font-medium">{owner?.label ?? selectedExisting?.unit_pemilik?.nama_unit ?? "DPM belum ditentukan"}</p></div>
                <div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(jobAllocation)}</p></div>
              </div>}

              {jobOwnedHere ? <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!job.nama_job.trim() ? "text-rose-800" : undefined}>Nama Job *</span><Input aria-invalid={!job.nama_job.trim()} value={job.nama_job} onChange={(event) => updateJob(job.key, "nama_job", event.target.value)} /></label>
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!job.kategori_job ? "text-rose-800" : undefined}>Kategori Job *</span><FilterCombobox options={categoryOptions} value={job.kategori_job} onValueChange={(value) => updateJob(job.key, "kategori_job", value)} label="Pilih kategori" invalid={!job.kategori_job} /></label>
                  {(isLeadUnit || project.pakai_alokasi_job_termin) && <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={job.ada_sampel === null ? "text-rose-800" : undefined}>Jalur sampel *</span><select className="h-9 rounded-md border border-input bg-background px-3 font-normal" aria-invalid={job.ada_sampel === null} value={job.ada_sampel === null ? "" : String(job.ada_sampel)} onChange={(event) => updateJobSample(job.key, event.target.value)}><option value="">Pilih jalur kerja</option><option value="true">Dengan sampel → LHU</option><option value="false">Tanpa sampel → LHS</option></select><span className="text-xs text-muted-foreground">JLT menentukan jenis laporan dari jalur sampel pekerjaan.</span></label>}
                </div>
                {job.ros.map((ro, roIndex) => {
                const collaborators = participantsAsOptions.filter((option, optionIndex, options) =>
                  option.value !== targetUnitId &&
                  !ro.unit_kolaborasi_ids.includes(option.value) &&
                  options.findIndex((candidate) => candidate.value === option.value) === optionIndex,
                );
                return <div key={ro.key} className="space-y-3 rounded-md bg-muted/20 p-3">
                  <div className="flex items-center justify-between"><p className="text-sm font-medium">Alokasi RO {String(roIndex + 1).padStart(2, "0")}</p>{job.ros.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setJobs((current) => current.map((item) => item.key === job.key ? { ...item, ros: item.ros.filter((row) => row.key !== ro.key) } : item))}><Trash2 size={13} /> Hapus RO</Button>}</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm font-medium">
                      <span className={!ro.mak_id ? "text-rose-800" : undefined}>MAK *</span>
                      {maksLoading ? (
                        <span className="flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-xs font-normal text-muted-foreground"><LoaderCircle size={14} className="animate-spin" /> Memuat daftar MAK...</span>
                      ) : maksError ? (
                        <span className="flex h-9 items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 text-xs font-normal text-amber-900"><span>Daftar MAK belum dapat dimuat.</span><Button type="button" size="sm" variant="outline" onClick={reloadMaks}>Coba lagi</Button></span>
                      ) : makOptions.length ? (
                        <FilterCombobox options={makOptions} value={ro.mak_id} onValueChange={(value) => updateRo(job.key, ro.key, "mak_id", value)} label="Pilih MAK" invalid={!ro.mak_id} />
                      ) : (
                        <span className="flex h-9 items-center rounded-md border border-dashed bg-background px-3 text-xs font-normal text-muted-foreground">Belum ada data MAK aktif.</span>
                      )}
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium"><span className={Number(ro.plafon) <= 0 ? "text-rose-800" : undefined}>Plafon RO *</span><MoneyInput aria-label="Plafon RO" aria-invalid={Number(ro.plafon) <= 0} value={ro.plafon} onValueChange={(value) => updateRo(job.key, ro.key, "plafon", value)} /></label>
                    <label className="grid gap-1.5 text-sm font-medium"><span>Rekening tujuan</span><FilterCombobox options={accountOptions} value={ro.rekening_id} onValueChange={(value) => updateRo(job.key, ro.key, "rekening_id", value)} label="Pilih rekening (opsional)" /></label>
                    <label className="grid gap-1.5 text-sm font-medium"><span className={!participantIds.has(ro.unit_penanggung_jawab_id) ? "text-rose-800" : undefined}>DPM penanggung jawab RO *</span><FilterCombobox options={participantsAsOptions} value={ro.unit_penanggung_jawab_id} onValueChange={(value) => updateRo(job.key, ro.key, "unit_penanggung_jawab_id", value)} label="Pilih DPM penanggung jawab" invalid={!participantIds.has(ro.unit_penanggung_jawab_id)} /></label>
                    <div className="grid gap-1.5 text-sm font-medium">
                      <span>Unit kolaborasi RO</span>
                      <FilterCombobox
                        options={collaborators}
                        value=""
                        onValueChange={(value) => addRoCollaborator(job.key, ro.key, value)}
                        label="Pilih DPM yang sudah ditambahkan"
                      />
                      <p className="text-xs text-muted-foreground">Hanya DPM yang sudah terlibat di proyek yang dapat dipilih.</p>
                      {ro.unit_kolaborasi_ids.length > 0 && <div className="flex flex-wrap gap-1.5">
                        {ro.unit_kolaborasi_ids.map((id) => {
                          const label = participantsAsOptions.find((option) => option.value === id)?.label ?? units.find((unit) => unit.id === id)?.nama_unit ?? id;
                          return <span key={id} className="inline-flex max-w-full items-center gap-1 rounded-full border bg-background px-2 py-1 text-xs text-muted-foreground">
                            <span className="max-w-[min(24rem,65vw)] truncate">{label}</span>
                            <Button type="button" variant="ghost" size="sm" aria-label={`Hapus unit kolaborasi ${label}`} title={`Hapus ${label}`} className="h-5 w-5 shrink-0 p-0 text-muted-foreground hover:text-destructive" onClick={() => removeRoCollaborator(job.key, ro.key, id)}>
                              <Trash2 size={12} />
                            </Button>
                          </span>;
                        })}
                      </div>}
                    </div>
                  </div>
                </div>;
                })}
                <div className="grid gap-2 rounded-md border bg-muted/20 p-3 sm:grid-cols-3">
                  <div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(jobAllocation)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Direct Cost</p><p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(jobDirectCost)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Margin Job</p><p className={`mt-1 text-sm font-semibold tabular-nums ${jobMargin < 0 ? "text-destructive" : "text-emerald-700"}`}>{formatRupiah(jobMargin)}</p><p className="mt-0.5 text-xs text-muted-foreground">{jobMarginPercent === null ? "Persentase tersedia setelah alokasi Job diisi" : `${jobMarginPercent.toFixed(2)}% dari nilai alokasi Job`}</p></div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => addRo(job.key)}><Plus size={14} /> Tambah RO</Button>
              </> : <div className="rounded-md border border-dashed bg-muted/20 px-3 py-3 text-sm text-muted-foreground">
                Job ini ditugaskan kepada <span className="font-medium text-foreground">{owner?.label ?? "DPM terpilih"}</span>. DPM pemilik akan mengisi nama Job, kategori, dan rincian RO/MAK pada alokasinya.
              </div>}
            </article>
          );
        })}

        {isLeadUnit && termTargets.length > 0 && <section className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/30 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Pembagian tagihan Job per termin</h3>
              <p className="mt-1 max-w-3xl text-xs text-muted-foreground">Isi nominal pada perpotongan Job dan termin. Setiap baris harus sama dengan nilai Job; setiap kolom harus memenuhi target termin. Tombol “Isi sisa” mengisi nilai terbesar yang masih muat di kedua batas tersebut.</p>
            </div>
            <span className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              {jobs.filter((job) => Number(job.nilai_alokasi) > 0 && termTargets.reduce((sum, term) => sum + (Number(job.termin_alokasi?.[term.key]) || 0), 0) === Number(job.nilai_alokasi)).length}/{jobs.length} Job seimbang · {termTargets.filter((term) => (allocatedPerTerm.get(term.key) ?? 0) === term.nilai_termin).length}/{termTargets.length} termin terpenuhi
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border bg-background">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="sticky left-0 z-10 min-w-52 bg-muted/40 px-3 py-3 font-semibold">Job</th>
                  <th className="min-w-36 px-3 py-3 text-right font-semibold">Nilai Job</th>
                  {termTargets.map((term) => <th key={term.key} className="min-w-48 px-3 py-3 font-semibold">
                    <span className="block">Termin {String(term.nomor_termin).padStart(2, "0")}</span>
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Target {formatRupiah(term.nilai_termin)}</span>
                  </th>)}
                  <th className="min-w-40 px-3 py-3 font-semibold">Total Job</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {jobs.map((job, index) => {
                  const jobAllocation = Number(job.nilai_alokasi) || 0;
                  const rowTotal = termTargets.reduce((sum, term) => sum + (Number(job.termin_alokasi?.[term.key]) || 0), 0);
                  const rowDifference = jobAllocation - rowTotal;
                  const rowBalanced = jobAllocation > 0 && rowDifference === 0;
                  const selectedExisting = existingJobs.find((item) => item.id === job.job_proyek_id);
                  const ownerLabel = participantsAsOptions.find((option) => option.value === job.unit_pemilik_id)?.label ?? selectedExisting?.unit_pemilik?.nama_unit ?? "DPM belum ditentukan";
                  return <tr key={job.key} className="align-top">
                    <th scope="row" className="sticky left-0 z-[1] bg-background px-3 py-3 text-left font-medium">
                      <span className="block">{job.nomor_job ?? `Job ${String(index + 1).padStart(2, "0")}`}</span>
                      <span className="mt-0.5 block max-w-52 truncate text-xs font-normal text-foreground">Nama: {job.nama_job?.trim() || "Belum diisi"}</span>
                      <span className="mt-0.5 block max-w-52 truncate text-xs font-normal text-muted-foreground">DPM: {ownerLabel}</span>
                    </th>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">{formatRupiah(jobAllocation)}</td>
                    {termTargets.map((term) => {
                      const value = Number(job.termin_alokasi?.[term.key]) || 0;
                      const rowWithoutCell = rowTotal - value;
                      const columnTotal = allocatedPerTerm.get(term.key) ?? 0;
                      const columnWithoutJob = columnTotal - value;
                      const cellCapacity = Math.max(0, Math.min(jobAllocation - rowWithoutCell, term.nilai_termin - columnWithoutJob));
                      const exceedsCellCapacity = value > cellCapacity;
                      const canFillRemainder = cellCapacity > value;
                      return <td key={term.key} className="px-3 py-2.5">
                        <MoneyInput
                          aria-label={`Alokasi ${job.nomor_job ?? `Job ${index + 1}`} pada Termin ${term.nomor_termin}`}
                          aria-invalid={exceedsCellCapacity}
                          value={job.termin_alokasi?.[term.key] ?? ""}
                          onValueChange={(nextValue) => updateJobTermAllocation(job.key, term.key, nextValue)}
                        />
                        {canFillRemainder && <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="mt-1 h-6 px-1.5 text-[11px] text-primary"
                          title={`Isi sampai ${formatRupiah(cellCapacity)} berdasarkan sisa Job dan termin`}
                          onClick={() => updateJobTermAllocation(job.key, term.key, String(cellCapacity))}
                        >Isi sisa {formatRupiah(cellCapacity)}</Button>}
                        {exceedsCellCapacity && <span className="mt-1 block text-[11px] text-rose-700">Melebihi kapasitas sel</span>}
                      </td>;
                    })}
                    <td className="px-3 py-3">
                      <span className={`block text-xs font-semibold ${rowBalanced ? "text-emerald-700" : rowDifference < 0 ? "text-rose-700" : "text-amber-700"}`}>
                        {jobAllocation <= 0 ? "Isi nilai Job" : rowBalanced ? "Seimbang" : rowDifference < 0 ? `Lebih ${formatRupiah(Math.abs(rowDifference))}` : `Sisa ${formatRupiah(rowDifference)}`}
                      </span>
                      <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">{formatRupiah(rowTotal)} / {formatRupiah(jobAllocation)}</span>
                    </td>
                  </tr>;
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 bg-muted/20">
                  <th scope="row" className="sticky left-0 z-[1] bg-muted/20 px-3 py-3 text-left font-semibold">Total per termin</th>
                  <td className="px-3 py-3 text-right text-xs text-muted-foreground">Target kontrak {formatRupiah(contractValue)}</td>
                  {termTargets.map((term) => {
                    const total = allocatedPerTerm.get(term.key) ?? 0;
                    const difference = term.nilai_termin - total;
                    const balanced = difference === 0;
                    return <td key={term.key} className="px-3 py-3">
                      <span className={`block text-xs font-semibold ${balanced ? "text-emerald-700" : difference < 0 ? "text-rose-700" : "text-amber-700"}`}>
                        {balanced ? "Target terpenuhi" : difference < 0 ? `Lebih ${formatRupiah(Math.abs(difference))}` : `Belum teralokasi ${formatRupiah(difference)}`}
                      </span>
                      <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">{formatRupiah(total)} / {formatRupiah(term.nilai_termin)}</span>
                    </td>;
                  })}
                  <td className="px-3 py-3 text-xs font-semibold tabular-nums">{formatRupiah(termTargets.reduce((sum, term) => sum + (allocatedPerTerm.get(term.key) ?? 0), 0))} / {formatRupiah(contractValue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {termTargets.some((term) => (allocatedPerTerm.get(term.key) ?? 0) !== term.nilai_termin) && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Alokasi Job per baris bisa sudah penuh tetapi pembagian antar-termin masih perlu diselaraskan. Kurangi nilai pada termin yang berlebih, lalu isi sisa ke Job/termin yang masih kurang. Nilai dan DPM pemilik Job tidak berubah.
          </p>}
        </section>}

        {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

        <section className="space-y-3 rounded-lg border p-4">
          <div>
            <h3 className="text-sm font-semibold">Dokumen proyek</h3>
            <p className="mt-1 text-xs text-muted-foreground">Dokumen ini berlaku untuk seluruh DPM. Hanya DPM utama yang dapat mengunggah atau memperbaruinya.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <DocumentUploadField label="Kontrak Proyek (PDF)" accept=".pdf" value={contractFile} onChange={setContractFile} currentFile={typeof project.file_sk === "string" ? project.file_sk : null} onUpload={isLeadUnit ? () => void uploadContract.mutateAsync().catch((cause) => setError(apiErrorMessage(cause, "Kontrak proyek gagal diunggah."))) : undefined} pending={uploadContract.isPending} disabled={!isLeadUnit || saveAllocation.isPending} />
            <DocumentUploadField label="RAB Proyek" accept=".pdf,.xls,.xlsx" value={rabFile} onChange={setRabFile} currentFile={typeof project.file_rab === "string" ? project.file_rab : null} onUpload={isLeadUnit ? () => void uploadRab.mutateAsync().catch((cause) => setError(apiErrorMessage(cause, "RAB proyek gagal diunggah."))) : undefined} pending={uploadRab.isPending} disabled={!isLeadUnit || saveAllocation.isPending} />
          </div>
        </section>
      </Modal>

      <AlertDialog open={closePromptOpen} onOpenChange={setClosePromptOpen}>
        <AlertDialogContent className="max-w-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Simpan alokasi sebagai draft lokal?</AlertDialogTitle>
            <AlertDialogDescription>
              Isi form disimpan hanya di browser ini dan tidak dikirim ke server. Draft dapat dilanjutkan dari detail proyek.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="bg-background sm:flex-wrap">
            <AlertDialogCancel type="button" className="w-full whitespace-nowrap sm:w-auto">Lanjut mengisi</AlertDialogCancel>
            <AlertDialogAction type="button" variant="outline" className="w-full whitespace-nowrap sm:w-auto" onClick={discardLocalAllocationDraftAndClose}>Buang perubahan</AlertDialogAction>
            <AlertDialogAction type="button" className="w-full whitespace-nowrap sm:w-auto" onClick={saveLocalAllocationDraftAndClose}><Save size={14} /> Simpan draft lokal</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
