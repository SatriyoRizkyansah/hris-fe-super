"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, Eye, LoaderCircle, Plus, Trash2, FilePenLine, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/table/DataTable";
import { EmptyData } from "@/components/loading/EmptyData";
import { ProjectFinalReportButton } from "@/components/proyek/ProjectFinalReportButton";
import { ProjectApplicationModal } from "@/components/proyek/ProjectApplicationModal";
import { ProjectWorkflowDiagram, type ProjectWorkflowAction } from "@/components/proyek/ProjectWorkflowDiagram";
import { browserApi } from "@/lib/api/browser-client";
import { apiData, setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { useCurrentUser } from "@/lib/api/hooks";
import { bodyData, envelopeRows, unwrapEnvelope, apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatDate, formatRupiah, humanizeStatus, projectStatusLabel, projectStatusTone } from "@/lib/hris/format";
import { browserIdentity } from "@/lib/hris/identity";
import { createClientId } from "@/lib/utils/client-id";
import type { ProyekItemDto } from "@/lib/api/generated/api-generated";
import type { JobDraft, JobMetadataField, KategoriJob, ProjectForm, RoDraft, TerminDraft } from "@/components/proyek/project-form.types";
import { inferJobOutput, jobNeedsSampleAnswer, jobWorkflowIsComplete, sampleForJobOutput } from "@/lib/pengujian/job-workflow";

type LookupRow = { id: string; [key: string]: unknown };
type UnitOption = LookupRow & { kode_unit?: string; nama_unit?: string; status_aktif?: string };
type MakOption = LookupRow & { kode_mak?: string; nama_mak?: string; tipe_akun?: string; status_aktif?: string };
type LegacyRoDraft = RoDraft & { nomor_job?: string };
type ProjectLocalDraft = { id: string; savedAt: string; form: ProjectForm; jobs?: JobDraft[]; ros?: LegacyRoDraft[]; terms: TerminDraft[]; unitPengusulId?: string; unitKolaborasiIds?: string[]; orderReservation?: { id: string; nomor_order: string } };
const DRAFTS_STORAGE_KEY = "lemigas:proyek:drafts:v1";
const PROJECT_STATUS_FILTERS = [
  { label: "Menunggu alokasi Job/RO DPM", value: "MENUNGGU_ALOKASI_DPM" },
  { label: "Menunggu pemeriksaan Koordinator Layanan", value: "MENUNGGU_VALIDASI_LAYANAN" },
  { label: "Menunggu notulen", value: "MENUNGGU_NOTULEN" },
  { label: "Menunggu validasi Bagian Umum", value: "MENUNGGU_VALIDASI_UMUM" },
  { label: "Menunggu persetujuan Pimpinan", value: "MENUNGGU_VALIDASI_PIMPINAN" },
  { label: "Perlu revisi Koordinator Layanan", value: "PERLU_REVISI_LAYANAN" },
  { label: "Perlu revisi Bagian Umum", value: "PERLU_REVISI_UMUM" },
  { label: "Perlu revisi Pimpinan", value: "PERLU_REVISI_PIMPINAN" },
  { label: "Berjalan · Disetujui Pimpinan", value: "DISETUJUI_PIMPINAN" },
  { label: "Selesai", value: "SELESAI" },
  { label: "Ditolak Koordinator Layanan", value: "DITOLAK_LAYANAN" },
  { label: "Ditolak Bagian Umum", value: "DITOLAK_UMUM" },
  { label: "Ditolak Pimpinan", value: "DITOLAK_PIMPINAN" },
];
const currentYear = new Date().getFullYear();
const normalizeUnitId = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLocaleLowerCase("en-US");
const blankForm = (): ProjectForm => ({
  nama_proyek: "",
  tahun_fiscal: String(currentYear),
  mulai_kontrak: "",
  berakhir_kontrak: "",
  sumber_pendanaan: "BLU",
  nama_client: "",
  client_id: "",
  no_kontrak: "",
  no_kontrak_reservasi_id: "",
  pj_1: "",
  pj_2: "",
  nilai_kontrak: "",
  total_direct_cost: "",
  total_margin: "",
});
const blankRo = (unitId = ""): RoDraft => ({
  key: createClientId(),
  mak_id: "",
  id_unit_koordinator: unitId,
  plafon: 0,
  plafonText: "",
  detailMode: "later",
  no_kontrak: "",
  pj: "",
  unit_kolaborasi_ids: [],
});
const blankJob = (unitId = ""): JobDraft => ({ key: createClientId(), nama_job: "", kategori_job: "", ada_sampel: null, jenis_bukti_hasil: null, ros: [blankRo(unitId)] });
const blankTermin = (persentase = ""): TerminDraft => ({ key: createClientId(), nomor_termin: 1, persentase: Number(persentase) || 0, persentaseText: persentase });

function restoreJobDrafts(draft: ProjectLocalDraft, defaultUnitId: string): JobDraft[] {
  if (draft.jobs?.length) {
    return draft.jobs.map((job) => ({
      ...job,
      key: job.key || createClientId(),
      nama_job: job.nama_job ?? "",
      kategori_job: job.kategori_job ?? "",
      ada_sampel: typeof job.ada_sampel === "boolean" ? job.ada_sampel : null,
      jenis_bukti_hasil: job.jenis_bukti_hasil ?? null,
      ros: job.ros.map((row) => ({ ...blankRo(defaultUnitId), ...row, key: row.key || createClientId() })),
    }));
  }

  const grouped = new Map<string, JobDraft>();
  (draft.ros ?? []).forEach((legacyRow, index) => {
    const nomorJob = legacyRow.nomor_job?.trim() ?? "";
    const groupKey = nomorJob || `__legacy_blank_${index}`;
    const { nomor_job: _legacyNumber, ...roFields } = legacyRow;
    const existing = grouped.get(groupKey);
    const row = { ...blankRo(defaultUnitId), ...roFields, key: legacyRow.key || createClientId() };
    if (existing) existing.ros.push(row);
    else grouped.set(groupKey, { key: createClientId(), nama_job: "", kategori_job: "", ada_sampel: null, jenis_bukti_hasil: null, ros: [row] });
  });
  return grouped.size ? [...grouped.values()] : [blankJob(defaultUnitId)];
}

function responseRows<T extends LookupRow>(response: unknown): T[] {
  let value: unknown = response;
  for (let depth = 0; depth < 5 && value && typeof value === "object"; depth += 1) {
    if (Array.isArray(value)) return value as T[];
    const record = value as Record<string, unknown>;
    const rows = record.list ?? record.items ?? record.results;
    if (Array.isArray(rows)) return rows as T[];
    value = record.data;
  }
  return Array.isArray(value) ? (value as T[]) : [];
}

export default function ProyekClientPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [identity, setIdentity] = useState<ReturnType<typeof browserIdentity>>({ role: null, userId: "", unitKerjaId: "", token: "" });
  const currentUser = useCurrentUser({}, Boolean(identity.token));
  const activeRole = String(currentUser.data?.role ?? identity.role ?? "").toLocaleLowerCase("id-ID");
  const [search, setSearch] = useState("");
  const [tahun, setTahun] = useState("__all");
  const [koordinator, setKoordinator] = useState("__all");
  const [statusProyek, setStatusProyek] = useState("__all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProjectForm>(blankForm);
  const [jobs, setJobs] = useState<JobDraft[]>([blankJob()]);
  const [unitPengusulId, setUnitPengusulId] = useState("");
  const [unitKolaborasiIds, setUnitKolaborasiIds] = useState<string[]>([]);
  const [orderReservation, setOrderReservation] = useState<{ id: string; nomor_order: string } | null>(null);
  const [terms, setTerms] = useState<TerminDraft[]>([blankTermin("100")]);
  const [sk, setSk] = useState<File | null>(null);
  const [rab, setRab] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const jobNumberRequests = useRef(new Set<string>());
  const orderNumberRequest = useRef(false);
  const [localDrafts, setLocalDrafts] = useState<ProjectLocalDraft[]>([]);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [validationProject, setValidationProject] = useState<ProyekItemDto | null>(null);
  const [validationApproved, setValidationApproved] = useState(true);
  const [validationRevision, setValidationRevision] = useState(false);
  const [validationNote, setValidationNote] = useState("");
  const [validationError, setValidationError] = useState("");

  async function reserveJobNumber(jobKey: string) {
    if (jobNumberRequests.current.has(jobKey)) return;
    jobNumberRequests.current.add(jobKey);
    try {
      setBrowserToken();
      const response = await requestHrisApi("/api/proyek/job-number/reserve", { method: "POST" });
      const reservationResult = unwrapEnvelope<{ id: string; nomor_job: string }>(response);
      const reservation = (reservationResult.data ?? reservationResult) as { id?: string; nomor_job?: string };
      if (!reservation?.id || !reservation.nomor_job) throw new Error("Nomor Job tidak diterima dari server.");
      setJobs((current) => current.map((job) => (job.key === jobKey && !job.id ? { ...job, nomor_job: reservation.nomor_job, nomor_job_reservasi_id: reservation.id } : job)));
    } catch (error) {
      setFormError(apiErrorMessage(error, "Nomor Job belum dapat disiapkan. Tutup lalu buka kembali form untuk mencoba lagi."));
    } finally {
      jobNumberRequests.current.delete(jobKey);
    }
  }

  async function reserveOrderNumber() {
    if (orderNumberRequest.current) return;
    orderNumberRequest.current = true;
    setFormError("");
    try {
      setBrowserToken();
      const response = await requestHrisApi("/api/proyek/order-number/reserve", { method: "POST" });
      const reservation = bodyData<{ id: string; nomor_order: string }>(response);
      if (!reservation?.id || !reservation.nomor_order) throw new Error("Preview nomor order tidak diterima dari server.");
      setOrderReservation(reservation);
    } catch (error) {
      setFormError(apiErrorMessage(error, "Preview nomor order belum dapat disiapkan."));
    } finally {
      orderNumberRequest.current = false;
    }
  }

  useEffect(() => {
    setMounted(true);
    const activeIdentity = browserIdentity();
    setIdentity(activeIdentity);
    setUnitPengusulId("");
    try {
      const saved = localStorage.getItem(DRAFTS_STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      setLocalDrafts(Array.isArray(parsed) ? (parsed as ProjectLocalDraft[]) : []);
    } catch {
      setLocalDrafts([]);
    }
  }, []);

  const list = use_query({
    tag: "masterProyek",
    method: "list",
    params: { search, tahun, koordinator, statusProyek, page, pageSize },
    queryFn: async () => {
      setBrowserToken();
      return browserApi.masterProyek.proyekGetDataControllerGetData({
        query: search || undefined,
        tahun_fiscal: tahun === "__all" ? undefined : Number(tahun),
        id_unit_koordinator: koordinator === "__all" ? undefined : koordinator,
        status_proyek: statusProyek === "__all" ? undefined : (statusProyek as ProyekItemDto["status_proyek"]),
        page,
        limit: pageSize,
      });
    },
  });
  const projects = envelopeRows<ProyekItemDto>(list.data);
  const pagination = unwrapEnvelope<ProyekItemDto[]>(list.data).pagination;

  const units = use_query({
    tag: "masterUnitKerja",
    method: "list",
    params: { purpose: "project-collaborators" },
    queryFn: async () => {
      setBrowserToken();
      return requestHrisApi("/api/unit-kerja/kolaborator-proyek?limit=200", { method: "GET" });
    },
  });
  const makLookup = use_query({
    tag: "masterMak",
    method: "list",
    params: undefined,
    enabled: activeRole !== "pilt",
    queryFn: async () => {
      setBrowserToken();
      return apiData(browserApi.masterMak.masterMakFindAllControllerFindAll({ format: "json" }));
    },
  });
  const unitOptions = responseRows<UnitOption>(units.data).filter((row) => !row.status_aktif || row.status_aktif === "AKTIF");
  const makOptions = responseRows<MakOption>(makLookup.data).filter((row) =>
    (!row.status_aktif || row.status_aktif === "AKTIF") && row.tipe_akun === "BELANJA",
  );
  const currentUnit = unitOptions.find((unit) => unit.id === identity.unitKerjaId);
  const piltUnitCode = (process.env.NEXT_PUBLIC_PILT_UNIT_CODE ?? process.env.NEXT_PUBLIC_RETAIL_PILT_UNIT_CODE ?? "ORG-UMUM-HUKUM").trim().toLocaleUpperCase("id-ID");
  const activeUnitCode = String(currentUser.data?.unitKerjaKode ?? currentUnit?.kode_unit ?? "").trim().toLocaleUpperCase("id-ID");
  const canCreate = mounted && (activeRole === "superadmin" || activeRole === "pilt" || (["koordinator", "subkoor"].includes(activeRole) && activeUnitCode === piltUnitCode));
  const serviceUnitCode = (process.env.NEXT_PUBLIC_UNIT_KODE_LAYANAN ?? "").trim().toLocaleUpperCase("id-ID");
  const umumUnitCode = (process.env.NEXT_PUBLIC_UNIT_KODE_KABAG ?? "").trim().toLocaleUpperCase("id-ID");
  const isServiceValidator =
    identity.role === "superadmin" ||
    (identity.role === "koordinator" &&
      Boolean(serviceUnitCode) &&
      String(currentUnit?.kode_unit ?? "")
        .trim()
        .toLocaleUpperCase("id-ID") === serviceUnitCode);
  const isUmumValidator =
    identity.role === "superadmin" ||
    (identity.role === "koordinator" &&
      Boolean(umumUnitCode) &&
      String(currentUnit?.kode_unit ?? "")
        .trim()
        .toLocaleUpperCase("id-ID") === umumUnitCode);
  const isPimpinanValidator = identity.role === "superadmin" || identity.role === "pimpinan";
  const canAccessActiveRoRevision = ["superadmin", "koordinator", "subkoor", "pimpinan"].includes(identity.role ?? "");
  const makComboboxOptions = makOptions.map((option) => ({ value: option.id, label: [option.kode_mak, option.nama_mak, option.tipe_akun ? `(${option.tipe_akun})` : ""].filter(Boolean).join(" — ") }));
  const makNameById = Object.fromEntries(makOptions.map((option) => [option.id, String(option.nama_mak ?? "")]));
  const unitComboboxOptions = unitOptions.map((option) => ({ value: option.id, label: [option.kode_unit, option.nama_unit].filter(Boolean).join(" — ") }));
  const projectUnitIds = [...new Set([unitPengusulId, ...unitKolaborasiIds].filter(Boolean))];
  const roUnitComboboxOptions = unitComboboxOptions.filter((option) => projectUnitIds.includes(option.value));
  const availableCollaboratorOptions = unitComboboxOptions.filter((option) => option.value !== unitPengusulId && !unitKolaborasiIds.includes(option.value));

  const validation = use_mutation({
    tag: "masterProyek",
    method: "workflow",
    mutationFn: async ({ projectId, stage, approved, revision, note }: { projectId: string; stage: "layanan" | "umum" | "pimpinan"; approved: boolean; revision: boolean; note?: string }) => {
      setBrowserToken();
      return requestHrisApi(`/api/proyek/${projectId}/validasi-${stage}`, {
        method: "POST",
        body: JSON.stringify({ disetujui: approved, minta_revisi: revision, catatan: note }),
      });
    },
    successMessage: (_response, variables) => {
      const stageLabel = variables.stage === "layanan" ? "Koordinator Layanan" : variables.stage === "umum" ? "Bagian Umum" : "Pimpinan";
      if (variables.revision) return `Permintaan revisi proyek berhasil dikirim ke ${stageLabel}.`;
      return variables.approved ? `Proyek berhasil disetujui pada tahap ${stageLabel}.` : `Pengajuan proyek berhasil ditolak pada tahap ${stageLabel}.`;
    },
    invalidateKeys: [["api", "masterProyek"]],
  });

  function showProjectQueue(status: string) {
    setSearch("");
    setKoordinator("__all");
    setStatusProyek(status);
    setPage(1);
    window.requestAnimationFrame(() => document.getElementById("project-list")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const allWorkflowActions: ProjectWorkflowAction[] = [
    {
      label: canCreate ? "Inisiasi proyek PILT" : "Lihat daftar proyek",
      onClick: () => {
        if (!canCreate) return showProjectQueue("__all");
        openNewApplication();
      },
    },
    {
      label: ["koordinator", "subkoor"].includes(identity.role ?? "") ? "Isi alokasi DPM" : "Lihat alokasi DPM",
      onClick: () => showProjectQueue("MENUNGGU_ALOKASI_DPM"),
    },
    {
      label: isServiceValidator ? "Tinjau rencana" : "Lihat antrean",
      onClick: () => showProjectQueue("MENUNGGU_VALIDASI_LAYANAN"),
    },
    {
      label: isServiceValidator ? "Unggah notulen" : "Lihat antrean",
      onClick: () => showProjectQueue("MENUNGGU_NOTULEN"),
    },
    {
      label: isUmumValidator ? "Tinjau anggaran" : "Lihat antrean",
      onClick: () => showProjectQueue("MENUNGGU_VALIDASI_UMUM"),
    },
    {
      label: isPimpinanValidator ? "Tinjau persetujuan" : "Lihat antrean",
      onClick: () => showProjectQueue("MENUNGGU_VALIDASI_PIMPINAN"),
    },
    {
      label: "Lihat proyek berjalan",
      onClick: () => showProjectQueue("DISETUJUI_PIMPINAN"),
    },
    {
      label: canAccessActiveRoRevision ? "Buka antrean revisi RO" : "Lihat proyek berjalan",
      ...(canAccessActiveRoRevision
        ? { href: "/dashboard/proyek/revisi-ro" }
        : { onClick: () => showProjectQueue("DISETUJUI_PIMPINAN") }),
    },
    {
      label: "Buka proyek untuk unggah BAST",
      onClick: () => showProjectQueue("DISETUJUI_PIMPINAN"),
    },
  ];
  const workflowActions = activeRole === "pilt" ? allWorkflowActions.slice(0, 1) : allWorkflowActions;

  const create = use_mutation({
    tag: "masterProyek",
    method: "create",
    mutationFn: async (payload: Record<string, unknown>) => {
      setBrowserToken();
      return requestHrisApi("/api/proyek", { method: "POST", body: JSON.stringify(payload) });
    },
    successMessage: "Draft proyek berhasil dibuat oleh PILT dan menunggu data dari DPM.",
    invalidateKeys: [["api", "masterProyek"]],
  });

  const numeric = (key: "nilai_kontrak" | "total_direct_cost" | "total_margin") => Number(form[key]) || 0;
  const contractOk = numeric("nilai_kontrak") === numeric("total_direct_cost") + numeric("total_margin");
  const roRows = jobs.flatMap((job) => job.ros);
  const roTotal = roRows.reduce((total, row) => total + (Number(row.plafonText) || 0), 0);
  const termsTotal = terms.reduce((total, term) => total + (Number(term.persentaseText) || 0), 0);
  const assignedRoUnitIds = new Set(
    roRows
      .flatMap((row) => [row.id_unit_koordinator, ...(row.unit_kolaborasi_ids ?? [])])
      .map(normalizeUnitId)
      .filter(Boolean),
  );
  // Unit pengusul may coordinate the project without owning an RO; only project collaborators must be assigned to an RO.
  const unassignedCollaboratorIds = unitKolaborasiIds.filter((unitId) => !assignedRoUnitIds.has(normalizeUnitId(unitId)));
  const collaborationAssigned = unassignedCollaboratorIds.length === 0;
  const allocationsValid =
    jobs.length > 0 &&
    jobs.every(
      (job) =>
        job.nama_job.trim() &&
        job.kategori_job &&
        jobWorkflowIsComplete(job.kategori_job, job.ada_sampel, job.jenis_bukti_hasil) &&
        job.nomor_job &&
        (job.id || job.nomor_job_reservasi_id) &&
        job.ros.length > 0 &&
        job.ros.every(
          (row) =>
            row.mak_id &&
            projectUnitIds.some((unitId) => normalizeUnitId(unitId) === normalizeUnitId(row.id_unit_koordinator)) &&
            (row.unit_kolaborasi_ids ?? []).every((unitId) => projectUnitIds.some((projectUnitId) => normalizeUnitId(projectUnitId) === normalizeUnitId(unitId)) && normalizeUnitId(unitId) !== normalizeUnitId(row.id_unit_koordinator)) &&
            Number(row.plafonText) > 0 &&
            (row.detailMode === "later" || row.pj.trim()),
        ),
    );
  const contractDatesRequired = roRows.some((row) => row.detailMode === "detail");
  const contractDateRangeValid = (!form.mulai_kontrak && !form.berakhir_kontrak && !contractDatesRequired) || Boolean(form.mulai_kontrak && form.berakhir_kontrak && form.berakhir_kontrak >= form.mulai_kontrak);
  const valid = Boolean(form.client_id && form.nama_client.trim() && unitPengusulId && orderReservation?.id);

  function resetForm() {
    const initialJob = blankJob("");
    setForm(blankForm());
    setJobs([initialJob]);
    setUnitPengusulId("");
    setUnitKolaborasiIds([]);
    setOrderReservation(null);
    setTerms([blankTermin("100")]);
    setSk(null);
    setRab(null);
    setFormError("");
    setEditingDraftId(null);
    return initialJob;
  }
  function openNewApplication() {
    resetForm();
    setOpen(true);
    void reserveOrderNumber();
  }
  function persistDrafts(drafts: ProjectLocalDraft[]) {
    setLocalDrafts(drafts);
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
  }
  function hasDraftContent() {
    const projectFieldsChanged = Object.entries(form).some(([key, value]) => (key === "tahun_fiscal" ? value !== String(currentYear) : Boolean(value.trim())));
    const allocationChanged =
      jobs.length > 1 ||
      jobs.some(
        (job) =>
          Boolean(job.nama_job.trim() || job.kategori_job) ||
          job.ros.length > 1 ||
          job.ros.some((row) =>
            Boolean(
              row.mak_id ||
              row.plafonText.trim() ||
              row.pj.trim() ||
              row.no_kontrak.trim() ||
              row.unit_kolaborasi_ids?.length ||
              row.detailMode === "detail" ||
              normalizeUnitId(row.id_unit_koordinator) !== normalizeUnitId(unitPengusulId),
            ),
          ),
      );
    const termsChanged = terms.length > 1 || terms.some((term, index) => term.persentaseText !== (index === 0 ? "100" : ""));

    return projectFieldsChanged || allocationChanged || termsChanged || unitPengusulId !== identity.unitKerjaId || unitKolaborasiIds.length > 0 || Boolean(sk || rab);
  }
  function saveCurrentDraft() {
    if (!hasDraftContent()) return;
    const draft: ProjectLocalDraft = { id: editingDraftId ?? createClientId(), savedAt: new Date().toISOString(), form, jobs, terms, unitPengusulId, unitKolaborasiIds, orderReservation: orderReservation ?? undefined };
    persistDrafts([draft, ...localDrafts.filter((item) => item.id !== draft.id)]);
    setEditingDraftId(draft.id);
    setFormError("");
  }
  function closeApplicationModal() {
    saveCurrentDraft();
    setOpen(false);
    resetForm();
  }
  function saveDraft() {
    saveCurrentDraft();
    setOpen(false);
    resetForm();
  }
  function editDraft(draft: ProjectLocalDraft) {
    const savedForm = draft.form as ProjectForm & { mulai_sk?: string; berakhir_sk?: string };
    setForm({
      ...blankForm(),
      ...savedForm,
      mulai_kontrak: savedForm.mulai_kontrak || savedForm.mulai_sk || "",
      berakhir_kontrak: savedForm.berakhir_kontrak || savedForm.berakhir_sk || "",
    });
    const savedLeadId = draft.unitPengusulId ?? identity.unitKerjaId;
    setUnitPengusulId(savedLeadId);
    setUnitKolaborasiIds(draft.unitKolaborasiIds ?? []);
    setOrderReservation(draft.orderReservation ?? null);
    setJobs(restoreJobDrafts(draft, savedLeadId));
    setTerms(draft.terms);
    setEditingDraftId(draft.id);
    setFormError("");
    setSk(null);
    setRab(null);
    setOpen(true);
    if (!draft.orderReservation) void reserveOrderNumber();
  }
  function deleteDraft(id: string) {
    persistDrafts(localDrafts.filter((draft) => draft.id !== id));
    if (editingDraftId === id) resetForm();
  }
  function updateRo(key: string, field: keyof RoDraft, value: string) {
    setJobs((currentJobs) =>
      currentJobs.map((job) => ({
        ...job,
        ros: job.ros.map((row) =>
          row.key === key
            ? {
                ...row,
                [field]: value,
                ...(field === "id_unit_koordinator" ? { unit_kolaborasi_ids: (row.unit_kolaborasi_ids ?? []).filter((unitId) => unitId !== value) } : {}),
              }
            : row,
        ),
      })),
    );
  }
  function updateJob(key: string, field: JobMetadataField, value: string) {
    setJobs((currentJobs) => currentJobs.map((job) => {
      if (job.key !== key) return job;
      if (field === "kategori_job") {
        const category = value as KategoriJob;
        const asksSample = jobNeedsSampleAnswer(category);
        const sample = asksSample ? (job.kategori_job === category ? job.ada_sampel : null) : null;
        return { ...job, kategori_job: category, ada_sampel: sample, jenis_bukti_hasil: inferJobOutput(category, sample) };
      }
      if (field === "ada_sampel") {
        const sample = value === "" ? null : value === "true";
        return { ...job, ada_sampel: sample, jenis_bukti_hasil: inferJobOutput(job.kategori_job, sample) };
      }
      if (field === "jenis_bukti_hasil") {
        const output = (value || null) as JobDraft["jenis_bukti_hasil"];
        return { ...job, jenis_bukti_hasil: output, ada_sampel: job.kategori_job === "SPECIAL_CASE" ? sampleForJobOutput(job.kategori_job, output) ?? null : job.ada_sampel };
      }
      return { ...job, [field]: value };
    }));
  }
  function addJob() {
    setJobs((currentJobs) => [...currentJobs, blankJob(unitPengusulId)]);
  }
  function removeJob(key: string) {
    if (jobs.length <= 1) return;
    setJobs((currentJobs) => currentJobs.filter((job) => job.key !== key));
  }
  function addRo(jobKey: string) {
    setJobs((currentJobs) => currentJobs.map((job) => (job.key === jobKey ? { ...job, ros: [...job.ros, blankRo(unitPengusulId)] } : job)));
  }
  function removeRo(key: string) {
    setJobs((currentJobs) => currentJobs.map((job) => (job.ros.length > 1 ? { ...job, ros: job.ros.filter((row) => row.key !== key) } : job)));
  }
  function addCollaborator(unitId: string) {
    if (!unitId || unitId === unitPengusulId || unitKolaborasiIds.includes(unitId)) return;
    setUnitKolaborasiIds((ids) => [...ids, unitId]);
  }
  function removeCollaborator(unitId: string) {
    setUnitKolaborasiIds((ids) => ids.filter((id) => id !== unitId));
    setJobs((currentJobs) =>
      currentJobs.map((job) => ({
        ...job,
        ros: job.ros.map((row) => ({
          ...row,
          ...(row.id_unit_koordinator === unitId ? { id_unit_koordinator: unitPengusulId } : {}),
          unit_kolaborasi_ids: (row.unit_kolaborasi_ids ?? []).filter((id) => id !== unitId),
        })),
      })),
    );
  }
  function addRoCollaborator(roKey: string, unitId: string) {
    if (!unitId) return;
    setJobs((currentJobs) =>
      currentJobs.map((job) => ({
        ...job,
        ros: job.ros.map((row) => {
          if (row.key !== roKey || normalizeUnitId(row.id_unit_koordinator) === normalizeUnitId(unitId)) return row;
          const currentIds = row.unit_kolaborasi_ids ?? [];
          return currentIds.some((id) => normalizeUnitId(id) === normalizeUnitId(unitId)) ? row : { ...row, unit_kolaborasi_ids: [...currentIds, unitId] };
        }),
      })),
    );
  }
  function removeRoCollaborator(roKey: string, unitId: string) {
    setJobs((currentJobs) =>
      currentJobs.map((job) => ({
        ...job,
        ros: job.ros.map((row) => (row.key === roKey ? { ...row, unit_kolaborasi_ids: (row.unit_kolaborasi_ids ?? []).filter((id) => id !== unitId) } : row)),
      })),
    );
  }
  function changeLeadUnit(unitId: string) {
    const previousLeadId = unitPengusulId;
    setUnitPengusulId(unitId);
    setUnitKolaborasiIds((ids) => {
      const next = ids.filter((id) => id !== unitId);
      if (previousLeadId && previousLeadId !== unitId && roRows.some((row) => row.id_unit_koordinator === previousLeadId) && !next.includes(previousLeadId)) next.push(previousLeadId);
      return next;
    });
    setJobs((currentJobs) =>
      currentJobs.map((job) => ({
        ...job,
        ros: job.ros.map((row) => (!row.id_unit_koordinator ? { ...row, id_unit_koordinator: unitId } : row)),
      })),
    );
  }
  function updateTerm(key: string, value: string) {
    setTerms((rows) => rows.map((row) => (row.key === key ? { ...row, persentaseText: value } : row)));
  }
  function addTerm() {
    setTerms((rows) => [...rows, blankTermin()]);
  }

  async function submitValidation() {
    if (!validationProject) return;
    if ((!validationApproved || validationRevision) && !validationNote.trim()) {
      setValidationError("Catatan wajib diisi saat menolak atau meminta revisi.");
      return;
    }
    const validationStatus = String(validationProject.status_proyek);
    const stage = validationStatus === "MENUNGGU_VALIDASI_LAYANAN" ? "layanan" : validationStatus === "MENUNGGU_VALIDASI_UMUM" ? "umum" : "pimpinan";
    setValidationError("");
    try {
      await validation.mutateAsync({ projectId: validationProject.id, stage, approved: validationApproved, revision: validationRevision, note: validationNote.trim() || undefined });
      setValidationProject(null);
    } catch (error) {
      setValidationError(apiErrorMessage(error, "Validasi proyek gagal."));
    }
  }

  async function submit() {
    if (!valid || create.isPending) {
      setFormError(
        !form.client_id
            ? "Pilih atau tambahkan klien dari master klien."
            : !unitPengusulId
              ? "Pilih DPM utama proyek."
              : "Nomor order sedang disiapkan. Tunggu sebentar lalu coba lagi.",
      );
      return;
    }
    setFormError("");
    try {
      const payload: Record<string, unknown> = {
        client_id: form.client_id,
        nama_client: form.nama_client.trim(),
        unit_pengusul_id: normalizeUnitId(unitPengusulId),
        nomor_order_reservasi_id: orderReservation!.id,
      };
      const response = await create.mutateAsync(payload);
      const project = bodyData<ProyekItemDto>(response);

      const draftId = editingDraftId;
      if (draftId) {
        persistDrafts(localDrafts.filter((draft) => draft.id !== draftId));
      }
      setOpen(false);
      resetForm();
      if (project?.id && activeRole !== "pilt") router.push(`/dashboard/proyek/${project.id}`);
      else {
        setStatusProyek("__all");
        setPage(1);
        await list.refetch();
      }
    } catch (error) {
      setFormError(apiErrorMessage(error, "Gagal mengajukan proyek."));
    }
  }

  const years = Array.from({ length: 4 }, (_, index) => String(currentYear - index));
  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Proyek</h1>
          <p className="mt-1 text-sm text-muted-foreground">{activeRole === "pilt" ? "Catat order proyek dan serahkan kelengkapan proyek kepada DPM utama." : "Pengajuan proyek, RO awal, dan rencana termin."}</p>
        </div>
        {canCreate && (
          <Button onClick={openNewApplication}>
            <Plus size={16} /> Inisiasi Proyek PILT
          </Button>
        )}
      </header>
      <ProjectWorkflowDiagram actions={workflowActions} />
      {localDrafts.length > 0 && (
        <Card>
          <CardContent className="space-y-3">
            <div className="space-y-3 pt-4">
              <div>
                <h2 className="font-semibold">Draft Pengajuan Proyek ({localDrafts.length})</h2>
                <p className="mt-1 text-sm text-muted-foreground">Draft hanya tersimpan di browser ini. Berpindah browser, profil, atau perangkat membuat draft tidak tersedia.</p>
              </div>
              {localDrafts.map((draft) => (
                <div key={draft.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{draft.form.nama_proyek || draft.form.no_kontrak || "Draft tanpa nama"}</p>
                    <p className="text-xs text-muted-foreground">
                      Disimpan {new Date(draft.savedAt).toLocaleString("id-ID")} · {draft.form.no_kontrak || "Nomor kontrak belum tersedia"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => editDraft(draft)}>
                      Lanjutkan
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteDraft(draft.id)} aria-label="Hapus draft">
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      <Card id="project-list" className="scroll-mt-6">
        <CardContent className="pt-4">
          {list.isError ? (
            <EmptyData
              label="Daftar proyek belum dapat dimuat."
              action={
                <Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()}>
                  Coba lagi
                </Button>
              }
            />
          ) : (
            <DataTable
              columns={[
                {
                  key: "kode",
                  header: "No Kontrak",
                  className: "min-w-[15rem]",
                  render: (row: ProyekItemDto) => (
                    <div className="space-y-1">
                      {(row as ProyekItemDto & { nomor_order_pilt?: string | null }).nomor_order_pilt && (
                        <p className="text-xs text-muted-foreground">Nomor order · {(row as ProyekItemDto & { nomor_order_pilt?: string | null }).nomor_order_pilt}</p>
                      )}
                      <p className="font-medium">{row.no_kontrak ? String(row.no_kontrak) : "Kontrak menunggu DPM utama"}</p>
                      <p className="text-xs text-muted-foreground">{row.nama_proyek || "Nama proyek menunggu DPM utama"}</p>
                      {row.unit_terlibat?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.unit_terlibat.map((unit) => (
                            <span key={unit.id} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                              {unit.nama_unit}
                              {unit.peran === "PENGUSUL" ? " · Pengusul" : ""}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ),
                },
                { key: "tahun", header: "Tahun", className: "w-24 whitespace-nowrap text-center tabular-nums", render: (row: ProyekItemDto) => row.tahun_fiscal },
                {
                  key: "periode_kontrak",
                  header: "Periode kontrak",
                  className: "min-w-[13rem] whitespace-nowrap",
                  render: (row: ProyekItemDto) => {
                    const start = row.mulai_kontrak == null ? null : String(row.mulai_kontrak);
                    const end = row.berakhir_kontrak == null ? null : String(row.berakhir_kontrak);
                    const days = start && end ? Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000) + 1 : null;
                    return (
                      <div className="text-sm">
                        <span>
                          {formatDate(start)} – {formatDate(end)}
                        </span>
                        <p className="mt-1 text-xs text-muted-foreground">{days !== null && days > 0 ? `${days} hari kontrak` : "Periode kontrak belum diatur"}</p>
                      </div>
                    );
                  },
                },
                {
                  key: "pengaju",
                  header: "Pengaju",
                  className: "min-w-[12rem]",
                  render: (row: ProyekItemDto) => (
                    <div className="text-sm">
                      {String(row.nama_pengaju ?? "—")}
                      <p className="mt-1 text-xs text-muted-foreground">{String(row.nama_unit_pengaju ?? "—")}</p>
                    </div>
                  ),
                },
                { key: "kontrak", header: "Nilai Kontrak", className: "min-w-[10rem] whitespace-nowrap text-right tabular-nums", render: (row: ProyekItemDto) => <span>{formatRupiah(row.nilai_kontrak)}</span> },
                {
                  key: "ro",
                  header: "Pagu RO / Posisi Kas",
                  className: "min-w-[15rem] whitespace-nowrap text-right tabular-nums",
                  render: (row: ProyekItemDto) => {
                    const financial = row as ProyekItemDto & { total_saldo_ro?: number; total_sisa_hak_belanja_ro?: number };
                    const cashPosition = Number(financial.total_saldo_ro) || 0;
                    const remainingRight = Number(financial.total_sisa_hak_belanja_ro) || 0;
                    return (
                      <div className="space-y-1 text-sm">
                        <span className="block">Pagu RO {formatRupiah(row.total_plafon_ro)}</span>
                        <span className={`block text-xs ${cashPosition < 0 ? "text-rose-700" : "text-emerald-700"}`}>Posisi kas {formatRupiah(cashPosition)}</span>
                        <span className={`block text-xs ${remainingRight < 0 ? "text-rose-700" : "text-muted-foreground"}`}>
                          Sisa hak belanja {formatRupiah(remainingRight)} · {row.jumlah_ro ?? 0} RO
                        </span>
                      </div>
                    );
                  },
                },
                {
                  key: "status",
                  header: "Status",
                  className: "min-w-[14rem] whitespace-nowrap",
                  render: (row: ProyekItemDto) => {
                    const participants = (row as Omit<ProyekItemDto, "unit_terlibat"> & { unit_terlibat?: Array<{ id: string; alokasi_dikirim_pada?: string | null }> }).unit_terlibat ?? [];
                    const submitted = participants.filter((unit) => Boolean(unit.alokasi_dikirim_pada)).length;
                    return <div className="space-y-1.5">
                      <StatusBadge status={projectStatusTone(row.status_proyek)}>{projectStatusLabel(row.status_proyek)}</StatusBadge>
                      {String(row.status_proyek) === "MENUNGGU_ALOKASI_DPM" && <p className="text-xs text-muted-foreground">Alokasi DPM {submitted}/{participants.length} unit dikirim</p>}
                    </div>;
                  },
                },
                {
                  key: "aksi",
                  header: "Aksi",
                  className: "min-w-[14rem] whitespace-nowrap text-right",
                  render: (row: ProyekItemDto) => {
                    const rowStatus = String(row.status_proyek);
                    const canValidateLayanan = isServiceValidator && rowStatus === "MENUNGGU_VALIDASI_LAYANAN";
                    const canValidateUmum = isUmumValidator && rowStatus === "MENUNGGU_VALIDASI_UMUM";
                    const canValidatePimpinan = isPimpinanValidator && rowStatus === "MENUNGGU_VALIDASI_PIMPINAN";
                    const canUploadMinutes = isServiceValidator && rowStatus === "MENUNGGU_NOTULEN";
                    return (
                      <div className="flex justify-end gap-1">
                        {canUploadMinutes && (
                          <Button size="sm" variant="outline" render={<Link href={`/dashboard/proyek/${row.id}`} />}>
                            <Upload size={15} /> Notulen
                          </Button>
                        )}
                        {(canValidateLayanan || canValidateUmum || canValidatePimpinan) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setValidationProject(row);
                              setValidationApproved(true);
                              setValidationRevision(false);
                              setValidationNote("");
                              setValidationError("");
                            }}
                          >
                            <Check size={15} /> Validasi
                          </Button>
                        )}
                        {activeRole !== "pilt" && (
                          <>
                            <ProjectFinalReportButton compact project={row} />
                            <Button variant="ghost" size="sm" render={<Link href={`/dashboard/proyek/${row.id}`} />}>
                              <Eye size={15} /> Detail
                            </Button>
                          </>
                        )}
                      </div>
                    );
                  },
                },
              ]}
              rows={projects}
              rowKey={(row) => row.id}
              searchValue={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              remoteSearch
              rowsPerPageOptions={[10, 25, 50]}
              filters={[
                { field: "tahun", label: "Tahun Fiscal", options: years.map((value) => ({ label: value, value })) },
                { field: "koordinator", label: "Koordinator", options: unitComboboxOptions },
                { field: "status_proyek", label: "Status Proyek", options: PROJECT_STATUS_FILTERS },
              ]}
              filterValues={{ tahun, koordinator, status_proyek: statusProyek }}
              onFilterChange={(field, value) => {
                if (field === "tahun") setTahun(value);
                if (field === "koordinator") setKoordinator(value);
                if (field === "status_proyek") setStatusProyek(value);
                setPage(1);
              }}
              pagination={{
                page,
                pageSize,
                total: pagination?.total_datas ?? projects.length,
                totalPages: pagination?.total_pages,
                onPageChange: setPage,
                onPageSizeChange: (value) => {
                  setPageSize(value);
                  setPage(1);
                },
              }}
              emptyMessage={list.isLoading ? "Memuat proyek..." : "Belum ada proyek."}
            />
          )}
        </CardContent>
      </Card>
      <Modal
        open={Boolean(validationProject)}
        onClose={() => {
          if (!validation.isPending) setValidationProject(null);
        }}
        title={
          String(validationProject?.status_proyek) === "MENUNGGU_VALIDASI_LAYANAN"
            ? "Pemeriksaan Koordinator Layanan"
            : String(validationProject?.status_proyek) === "MENUNGGU_VALIDASI_UMUM"
              ? "Validasi Bagian Umum"
              : "Validasi Pengajuan Proyek"
        }
        size="sm"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" disabled={validation.isPending} onClick={() => setValidationProject(null)}>
              Batal
            </Button>
            <Button disabled={validation.isPending || ((!validationApproved || validationRevision) && !validationNote.trim())} variant={validationApproved ? "default" : "destructive"} onClick={submitValidation}>
              {validation.isPending && <LoaderCircle className="animate-spin" size={16} />}
              {validationApproved ? "Setujui dan Lanjutkan" : validationRevision ? "Minta Revisi" : "Tolak Pengajuan"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-lg bg-muted/40 p-3 text-sm">
            <p className="font-medium">{validationProject?.nama_proyek}</p>
            <p className="text-muted-foreground">
              {String(validationProject?.no_kontrak ?? "")} · {humanizeStatus(validationProject?.status_proyek)}
            </p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Keputusan validasi</legend>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${validationApproved && !validationRevision ? "border-primary bg-primary/5" : ""}`}>
              <input
                type="radio"
                name="project-validation-decision"
                checked={validationApproved}
                onChange={() => {
                  setValidationApproved(true);
                  setValidationRevision(false);
                  setValidationError("");
                }}
                className="mt-1 accent-primary"
              />
              <span>
                <span className="block text-sm font-medium">Setujui</span>
                <span className="block text-xs text-muted-foreground">Lanjutkan pengajuan ke proses berikutnya.</span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${validationRevision ? "border-amber-400 bg-amber-50" : ""}`}>
              <input
                type="radio"
                name="project-validation-decision"
                checked={validationRevision}
                onChange={() => {
                  setValidationApproved(false);
                  setValidationRevision(true);
                  setValidationError("");
                }}
                className="mt-1 accent-amber-600"
              />
              <span>
                <span className="block text-sm font-medium">Minta revisi</span>
                <span className="block text-xs text-muted-foreground">Kembalikan kepada pemilik untuk diperbaiki; riwayat versi tetap tersimpan.</span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${!validationApproved && !validationRevision ? "border-destructive bg-destructive/5" : ""}`}>
              <input
                type="radio"
                name="project-validation-decision"
                checked={!validationApproved && !validationRevision}
                onChange={() => {
                  setValidationApproved(false);
                  setValidationRevision(false);
                  setValidationError("");
                }}
                className="mt-1 accent-destructive"
              />
              <span>
                <span className="block text-sm font-medium">Tolak</span>
                <span className="block text-xs text-muted-foreground">Pengajuan dikembalikan dengan catatan.</span>
              </span>
            </label>
          </fieldset>
          <label className="grid gap-1.5 text-sm font-medium">
            Catatan {(!validationApproved || validationRevision) && <span className="text-destructive">(wajib)</span>}
            <textarea
              value={validationNote}
              onChange={(event) => setValidationNote(event.target.value)}
              rows={3}
              placeholder={validationApproved ? "Catatan tambahan (opsional)" : validationRevision ? "Tuliskan bagian yang perlu diperbaiki" : "Tuliskan alasan penolakan"}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
          {validationError && (
            <Alert variant="destructive">
              <AlertDescription>{validationError}</AlertDescription>
            </Alert>
          )}
        </div>
      </Modal>
      <ProjectApplicationModal
        open={open}
        closeModal={closeApplicationModal}
        piltInitiation
        nomorOrderPreview={orderReservation?.nomor_order}
        form={form}
        setForm={setForm}
        contractDatesRequired={contractDatesRequired}
        editingDraftId={editingDraftId}
        identity={identity}
        currentUnit={currentUnit}
        unitComboboxOptions={unitComboboxOptions}
        unitPengusulId={unitPengusulId}
        changeLeadUnit={changeLeadUnit}
        availableCollaboratorOptions={availableCollaboratorOptions}
        addCollaborator={addCollaborator}
        unitKolaborasiIds={unitKolaborasiIds}
        assignedRoUnitIds={assignedRoUnitIds}
        normalizeUnitId={normalizeUnitId}
        removeCollaborator={removeCollaborator}
        numeric={numeric}
        contractOk={contractOk}
        jobs={jobs}
        addJob={addJob}
        removeJob={removeJob}
        updateJob={updateJob}
        updateRo={updateRo}
        addRo={addRo}
        removeRo={removeRo}
        addRoCollaborator={addRoCollaborator}
        removeRoCollaborator={removeRoCollaborator}
        roUnitComboboxOptions={roUnitComboboxOptions}
        makComboboxOptions={makComboboxOptions}
        makNameById={makNameById}
        roTotal={roTotal}
        terms={terms}
        setTerms={setTerms}
        addTerm={addTerm}
        updateTerm={updateTerm}
        termsTotal={termsTotal}
        sk={sk}
        setSk={setSk}
        rab={rab}
        setRab={setRab}
        formError={formError}
        saveDraft={saveDraft}
        submit={submit}
        submitting={create.isPending}
      />
    </section>
  );
}
