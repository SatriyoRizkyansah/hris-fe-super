"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { RetailOrderIntakeModal } from "@/components/retail/RetailOrderIntakeModal";
import { RetailRoValidationDecisionModal, type RoValidationDecision, type RoValidationTarget } from "@/components/retail/RetailRoValidationDecisionModal";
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
type UnifiedOrderRow = {
  id: string;
  source: "PROYEK" | "RETAIL";
  nomor_order: string;
  nomor_job: string;
  nomor_kontrak: string;
  kontrak_id: string;
  nama: string;
  klien: string;
  tahun: string;
  unit: string;
  unit_id: string;
  status: string;
  service_status: string;
  jobs_count: number;
  ro_count: number;
  nilai: number;
  raw: ProyekItemDto | Record<string, any>;
};
const DRAFTS_STORAGE_KEY = "lemigas:proyek:drafts:v1";
const PROJECT_STATUS_FILTERS = [
  { label: "Menunggu alokasi Job/RO DPM", value: "MENUNGGU_ALOKASI_DPM" },
  { label: "Menunggu verifikasi RO Teknis", value: "MENUNGGU_VALIDASI_LAYANAN" },
  { label: "Menunggu notulen", value: "MENUNGGU_NOTULEN" },
  { label: "Menunggu validasi Bagian Umum", value: "MENUNGGU_VALIDASI_UMUM" },
  { label: "Menunggu persetujuan Pimpinan", value: "MENUNGGU_VALIDASI_PIMPINAN" },
  { label: "Perlu revisi Verifikator RO Teknis", value: "PERLU_REVISI_LAYANAN" },
  { label: "Perlu revisi Bagian Umum", value: "PERLU_REVISI_UMUM" },
  { label: "Perlu revisi Pimpinan", value: "PERLU_REVISI_PIMPINAN" },
  { label: "Berjalan · Disetujui Pimpinan", value: "DISETUJUI_PIMPINAN" },
  { label: "Selesai", value: "SELESAI" },
  { label: "Ditolak Verifikator RO Teknis", value: "DITOLAK_LAYANAN" },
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
  nilai_kontrak: "",
  total_direct_cost: "",
  total_margin: "",
});
const blankRo = (): RoDraft => ({
  key: createClientId(),
  mak_id: "",
  plafon: 0,
  plafonText: "",
  detailMode: "later",
  no_kontrak: "",
  pj: "",
});
const blankJob = (unitId = ""): JobDraft => ({ key: createClientId(), unit_pemilik_id: unitId, nama_job: "", kategori_job: "", ada_sampel: null, jenis_bukti_hasil: null, ros: [blankRo()] });
const blankTermin = (persentase = ""): TerminDraft => ({ key: createClientId(), nomor_termin: 1, persentase: Number(persentase) || 0, persentaseText: persentase });

function restoreJobDrafts(draft: ProjectLocalDraft, defaultUnitId: string): JobDraft[] {
  if (draft.jobs?.length) {
    return draft.jobs.map((job) => ({
      ...job,
      key: job.key || createClientId(),
      nama_job: job.nama_job ?? "",
      kategori_job: job.kategori_job ?? "",
      unit_pemilik_id: job.unit_pemilik_id ?? (job.ros?.[0] as (RoDraft & { id_unit_koordinator?: string }) | undefined)?.id_unit_koordinator ?? defaultUnitId,
      ada_sampel: typeof job.ada_sampel === "boolean" ? job.ada_sampel : null,
      jenis_bukti_hasil: job.jenis_bukti_hasil ?? null,
      ros: job.ros.map((row) => ({ ...blankRo(), ...row, key: row.key || createClientId() })),
    }));
  }

  const grouped = new Map<string, JobDraft>();
  (draft.ros ?? []).forEach((legacyRow, index) => {
    const nomorJob = legacyRow.nomor_job?.trim() ?? "";
    const groupKey = nomorJob || `__legacy_blank_${index}`;
    const { nomor_job: _legacyNumber, ...roFields } = legacyRow;
    const existing = grouped.get(groupKey);
    const row = { ...blankRo(), ...roFields, key: legacyRow.key || createClientId() };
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
  const [sourceFilter, setSourceFilter] = useState("__all");
  const [open, setOpen] = useState(false);
  const [retailIntakeOpen, setRetailIntakeOpen] = useState(false);
  const [orderNotice, setOrderNotice] = useState("");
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
  const autoOpenInitiationHandled = useRef(false);
  const initialSourceFilterHandled = useRef(false);
  const [localDrafts, setLocalDrafts] = useState<ProjectLocalDraft[]>([]);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [validationProject, setValidationProject] = useState<ProyekItemDto | null>(null);
  const [validationApproved, setValidationApproved] = useState(true);
  const [validationRevision, setValidationRevision] = useState(false);
  const [validationNote, setValidationNote] = useState("");
  const [validationError, setValidationError] = useState("");
  const [retailValidationTarget, setRetailValidationTarget] = useState<RoValidationTarget | null>(null);
  const [retailValidationSaving, setRetailValidationSaving] = useState(false);
  const [retailValidationError, setRetailValidationError] = useState("");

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

  useEffect(() => {
    if (!mounted || initialSourceFilterHandled.current || typeof window === "undefined") return;
    initialSourceFilterHandled.current = true;
    if (new URLSearchParams(window.location.search).get("jenis") === "RETAIL") setSourceFilter("RETAIL");
  }, [mounted]);

  const list = use_query({
    tag: "masterProyek",
    method: "list",
    params: { list: "unified-orders" },
    queryFn: async () => {
      setBrowserToken();
      return browserApi.masterProyek.proyekGetDataControllerGetData({
        page: 1,
        limit: 500,
      });
    },
  });
  const projects = envelopeRows<ProyekItemDto>(list.data);
  const retailOrdersQuery = use_query({
    tag: "retail",
    method: "unifiedRetailOrders",
    params: { limit: 500 },
    enabled: currentUser.data?.canViewRetail === true,
    queryFn: async () => {
      setBrowserToken();
      return requestHrisApi("/api/retail/jobs?limit=500&page=1", { method: "GET" });
    },
  });
  const retailOrders = responseRows<Record<string, any> & { id: string }>(retailOrdersQuery.data);
  const unifiedOrders = useMemo<UnifiedOrderRow[]>(() => {
    const projectRows: UnifiedOrderRow[] = projects.map((project) => {
      const units = project.unit_terlibat ?? [];
      const firstUnit = units[0];
      return {
        id: project.id,
        source: "PROYEK",
        nomor_order: String((project as ProyekItemDto & { nomor_order_pilt?: string | null }).nomor_order_pilt ?? ""),
        nomor_job: "",
        nomor_kontrak: String(project.no_kontrak ?? ""),
        kontrak_id: String((project as ProyekItemDto & { kontrak?: { id?: string } }).kontrak?.id ?? ""),
        nama: project.nama_proyek || "Order Proyek",
        klien: String(project.nama_client ?? "—"),
        tahun: String(project.tahun_fiscal ?? ""),
        unit: units.map((unit) => unit.nama_unit).filter(Boolean).join(", ") || String(project.nama_unit_pengaju ?? "—"),
        unit_id: firstUnit?.id ?? "",
        status: String(project.status_proyek),
        service_status: "",
        jobs_count: Number(project.job_list?.length ?? 0),
        ro_count: Number(project.jumlah_ro ?? 0),
        nilai: Number(project.nilai_kontrak ?? 0),
        raw: project,
      };
    });
    const retailRows: UnifiedOrderRow[] = retailOrders.map((order) => ({
      id: String(order.id),
      source: "RETAIL",
      nomor_order: String(order.nomor_order_pilt ?? ""),
      nomor_job: String(order.nomor_job ?? ""),
      nomor_kontrak: String(order.kontrak?.nomor_kontrak ?? ""),
      kontrak_id: String(order.kontrak?.id ?? ""),
      nama: String(order.nama_pekerjaan ?? order.nama_layanan ?? "Permohonan Retail / KJL"),
      klien: String(order.client?.nama ?? order.nama_pelanggan ?? "—"),
      tahun: String(order.tahun_fiscal ?? ""),
      unit: String(order.unit_pelaksana?.nama_unit ?? "—"),
      unit_id: String(order.unit_pelaksana_id ?? ""),
      status: String(order.status_rencana_ro && order.status_rencana_ro !== "LEGACY" ? order.status_rencana_ro : order.status_validasi_teknis ?? order.status ?? "BELUM_DITETAPKAN"),
      service_status: String(order.status_validasi_teknis ?? ""),
      jobs_count: Number(order.alokasi_dpm_list?.length ?? 0),
      ro_count: Number((order.alokasi_dpm_list ?? []).reduce((total: number, allocation: Record<string, any>) => total + Number(allocation.ro_list?.length ?? 0), 0)),
      nilai: Number(order.nilai_layanan ?? order.nilai_kontrak ?? 0),
      raw: order,
    }));
    return [...projectRows, ...retailRows].sort((a, b) => {
      const date = (row: UnifiedOrderRow) => new Date(String((row.raw as any).created_at ?? 0)).getTime();
      return date(b) - date(a);
    });
  }, [projects, retailOrders]);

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
    enabled: !["pilt", "pilt_cs", "pilt_manager_operasional"].includes(activeRole),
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
  const canCreate = mounted && (activeRole === "superadmin" || ["pilt", "pilt_cs", "pilt_manager_operasional"].includes(activeRole) || (["koordinator", "subkoor"].includes(activeRole) && activeUnitCode === piltUnitCode));
  const canCreateRetail = mounted && ["superadmin", "pilt_cs", "pilt_manager_operasional"].includes(activeRole);
  useEffect(() => {
    if (!canCreate || autoOpenInitiationHandled.current || typeof window === "undefined") return;
    const initiation = new URLSearchParams(window.location.search).get("inisiasi");
    if (initiation !== "proyek" && initiation !== "retail") return;
    autoOpenInitiationHandled.current = true;
    window.history.replaceState({}, "", "/dashboard/proyek");
    if (initiation === "retail") {
      if (canCreateRetail) setRetailIntakeOpen(true);
      else setOrderNotice("Pembuatan permohonan Retail/KJL hanya tersedia untuk Superadmin dan operator PILT.");
      return;
    }
    openNewApplication();
  }, [canCreate, canCreateRetail, openNewApplication]);
  const isServiceValidator = ["superadmin", "ro_verifikator_teknis"].includes(identity.role ?? "");
  const isUmumValidator = ["superadmin", "kepala_bagian_umum"].includes(identity.role ?? "");
  const isPimpinanValidator = identity.role === "superadmin" || identity.role === "pimpinan";
  const canAccessActiveRoRevision = ["superadmin", "koordinator", "subkoor", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(identity.role ?? "");
  const makComboboxOptions = makOptions.map((option) => ({ value: option.id, label: [option.kode_mak, option.nama_mak, option.tipe_akun ? `(${option.tipe_akun})` : ""].filter(Boolean).join(" — ") }));
  const makNameById = Object.fromEntries(makOptions.map((option) => [option.id, String(option.nama_mak ?? "")]));
  const unitComboboxOptions = unitOptions.map((option) => ({ value: option.id, label: [option.kode_unit, option.nama_unit].filter(Boolean).join(" — ") }));
  const projectUnitIds = [...new Set([unitPengusulId, ...unitKolaborasiIds].filter(Boolean))];
  const projectUnitComboboxOptions = unitComboboxOptions.filter((option) => projectUnitIds.includes(option.value));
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
      const stageLabel = variables.stage === "layanan" ? "Verifikator RO Teknis" : variables.stage === "umum" ? "Bagian Umum" : "Pimpinan";
      if (variables.revision) return `Permintaan revisi proyek berhasil dikirim ke ${stageLabel}.`;
      return variables.approved ? `Proyek berhasil disetujui pada tahap ${stageLabel}.` : `Pengajuan proyek berhasil ditolak pada tahap ${stageLabel}.`;
    },
    invalidateKeys: [["api", "masterProyek"]],
  });

  function showProjectQueue(status: string) {
    setSearch("");
    setKoordinator("__all");
    setStatusProyek(status);
    window.requestAnimationFrame(() => document.getElementById("project-list")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const allWorkflowActions: ProjectWorkflowAction[] = [
    {
      label: canCreate ? "Buat order baru" : "Lihat daftar proyek",
      onClick: () => {
        if (!canCreate) return showProjectQueue("__all");
        router.push("/dashboard/proyek/inisiasi");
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
  const allocationsValid =
    jobs.length > 0 &&
    jobs.every(
      (job) =>
        job.nama_job.trim() &&
        job.kategori_job &&
        jobWorkflowIsComplete(job.kategori_job, job.ada_sampel, job.jenis_bukti_hasil) &&
        Boolean(job.unit_pemilik_id) &&
        projectUnitIds.some((unitId) => normalizeUnitId(unitId) === normalizeUnitId(job.unit_pemilik_id)) &&
        job.nomor_job &&
        (job.id || job.nomor_job_reservasi_id) &&
        job.ros.length > 0 &&
        job.ros.every(
          (row) =>
            row.mak_id &&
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
              row.detailMode === "detail" ||
              Boolean(job.unit_pemilik_id && normalizeUnitId(job.unit_pemilik_id) !== normalizeUnitId(unitPengusulId)),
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
        ros: job.ros.map((row) => row.key === key ? { ...row, [field]: value } : row),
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
    setJobs((currentJobs) => currentJobs.map((job) => (job.key === jobKey ? { ...job, ros: [...job.ros, blankRo()] } : job)));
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
      currentJobs.map((job) => job.unit_pemilik_id === unitId ? { ...job, unit_pemilik_id: unitPengusulId } : job),
    );
  }
  function changeLeadUnit(unitId: string) {
    const previousLeadId = unitPengusulId;
    setUnitPengusulId(unitId);
    setUnitKolaborasiIds((ids) => {
      const next = ids.filter((id) => id !== unitId);
      if (previousLeadId && previousLeadId !== unitId && jobs.some((job) => job.unit_pemilik_id === previousLeadId) && !next.includes(previousLeadId)) next.push(previousLeadId);
      return next;
    });
    setJobs((currentJobs) => currentJobs.map((job) => job.unit_pemilik_id ? job : { ...job, unit_pemilik_id: unitId }));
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

  async function submitRetailRoValidation(decision: RoValidationDecision, note: string) {
    if (!retailValidationTarget || retailValidationSaving) return;
    const stagePath = retailValidationTarget.status === "MENUNGGU_VALIDASI_LAYANAN" ? "validasi-layanan"
      : retailValidationTarget.status === "MENUNGGU_VALIDASI_UMUM" ? "validasi-umum"
      : retailValidationTarget.status === "MENUNGGU_VALIDASI_PIMPINAN" ? "validasi-pimpinan" : "";
    if (!stagePath) return;
    setRetailValidationSaving(true);
    setRetailValidationError("");
    try {
      setBrowserToken();
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(String(retailValidationTarget.id))}/rencana-ro/${stagePath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disetujui: decision === "SETUJUI", minta_revisi: decision === "REVISI", catatan: note || undefined }),
      });
      setRetailValidationTarget(null);
      await retailOrdersQuery.refetch();
    } catch (error) {
      setRetailValidationError(apiErrorMessage(error, "Validasi RO Retail belum berhasil disimpan."));
    } finally {
      setRetailValidationSaving(false);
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
      if (project?.id && !["pilt", "pilt_cs", "pilt_manager_operasional"].includes(activeRole)) router.push(`/dashboard/proyek/${project.id}`);
      else {
        setStatusProyek("__all");
        await Promise.all([list.refetch(), retailOrdersQuery.refetch()]);
      }
    } catch (error) {
      setFormError(apiErrorMessage(error, "Gagal mengajukan proyek."));
    }
  }

  const years = [...new Set([...unifiedOrders.map((row) => row.tahun).filter(Boolean), String(currentYear)])].sort((a, b) => Number(b) - Number(a));
  const unifiedUnitOptions = [...new Set(unifiedOrders.map((row) => row.unit).filter((value) => value && value !== "—"))].sort((a, b) => a.localeCompare(b, "id" )).map((value) => ({ label: value, value }));
  const unifiedStatusOptions = [...new Set([...PROJECT_STATUS_FILTERS.map((item) => item.value), ...unifiedOrders.map((row) => row.status).filter(Boolean)])]
    .map((value) => ({ value, label: PROJECT_STATUS_FILTERS.find((item) => item.value === value)?.label ?? humanizeStatus(value) }));
  const tableRows = unifiedOrders.map((row) => ({ ...row, koordinator: row.unit, status_proyek: row.status }));
  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Proyek &amp; RO</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Satu daftar untuk order Retail/KJL dan Proyek. Keduanya memakai nomor order, ruang kerja Job &amp; RO, serta antrean validasi yang sama; Retail tetap melalui proses KJL dan tidak memerlukan notulen.</p>
        </div>
        {canCreate && (
          <Button render={<Link href="/dashboard/proyek/inisiasi" />}><Plus size={16} /> Buat order baru</Button>
        )}
      </header>
      <ProjectWorkflowDiagram actions={workflowActions} />
      {orderNotice && <Alert><AlertDescription>{orderNotice}</AlertDescription></Alert>}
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
        <CardContent className="space-y-4 pt-4">
          {list.isError ? (
            <EmptyData
              label="Daftar order Proyek belum dapat dimuat."
              action={<Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()}>Coba lagi</Button>}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 px-4 py-3">
                <div>
                  <h2 className="font-semibold">Semua order</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Retail memakai KJL; Proyek memakai proses notulen. Setelah pembagian Job, keduanya masuk ke antrean validasi RO bersama.</p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border bg-background px-3 py-1.5">Total {unifiedOrders.length}</span>
                  <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-cyan-900">Retail {unifiedOrders.filter((row) => row.source === "RETAIL").length}</span>
                  <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-violet-900">Proyek {unifiedOrders.filter((row) => row.source === "PROYEK").length}</span>
                </div>
              </div>
              {retailOrdersQuery.isError && currentUser.data?.canViewRetail === true && (
                <Alert variant="destructive"><AlertDescription>Order Retail belum dapat dimuat. Daftar Proyek tetap tersedia; muat ulang untuk mencoba lagi.</AlertDescription></Alert>
              )}
              <DataTable
                columns={[
                  {
                    key: "nomor_order",
                    header: "NOMOR ORDER",
                    className: "min-w-[12rem]",
                    render: (row: typeof tableRows[number]) => (
                      <div className="space-y-1">
                        <p className="font-semibold tabular-nums">{row.nomor_order || "Nomor order lama"}</p>
                        <p className="text-xs text-muted-foreground">{row.source === "PROYEK" ? (row.nomor_kontrak || "Kontrak belum dicatat") : (row.nomor_job || "Nomor Job belum dicatat")}</p>
                      </div>
                    ),
                  },
                  {
                    key: "source",
                    header: "JENIS",
                    className: "w-28 whitespace-nowrap",
                    render: (row: typeof tableRows[number]) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${row.source === "RETAIL" ? "bg-cyan-50 text-cyan-800" : "bg-violet-50 text-violet-800"}`}>{row.source === "RETAIL" ? "Retail / KJL" : "Proyek"}</span>,
                  },
                  {
                    key: "nama",
                    header: "ORDER / KLIEN",
                    className: "min-w-[16rem]",
                    render: (row: typeof tableRows[number]) => <div><p className="font-medium">{row.nama}</p><p className="mt-1 text-sm text-muted-foreground">{row.klien}</p><p className="mt-1 text-xs text-muted-foreground">{row.koordinator}</p><p className="mt-1 text-xs text-muted-foreground">{row.jobs_count} Job · {row.ro_count} RO</p></div>,
                  },
                  {
                    key: "nilai",
                    header: "NILAI",
                    className: "min-w-[10rem] whitespace-nowrap text-right tabular-nums",
                    render: (row: typeof tableRows[number]) => <span>{row.nilai > 0 ? formatRupiah(row.nilai) : "Belum ditetapkan"}</span>,
                  },
                  {
                    key: "tahun",
                    header: "TAHUN",
                    className: "w-20 whitespace-nowrap text-center tabular-nums",
                    render: (row: typeof tableRows[number]) => row.tahun || "—",
                  },
                  {
                    key: "status_proyek",
                    header: "STATUS / TAHAP",
                    className: "min-w-[13rem]",
                    render: (row: typeof tableRows[number]) => (
                      <div className="space-y-1.5">
                        <StatusBadge status={row.source === "PROYEK" ? projectStatusTone(row.status as ProyekItemDto["status_proyek"]) : "neutral"}>{row.source === "PROYEK" ? projectStatusLabel(row.status as ProyekItemDto["status_proyek"]) : humanizeStatus(row.status)}</StatusBadge>
                        {row.source === "RETAIL" && row.service_status && <p className="text-xs text-muted-foreground">Status KJL · {humanizeStatus(row.service_status)}</p>}
                        {row.source === "RETAIL" && <p className="text-[11px] text-cyan-800">KJL Retail · tanpa tahap notulen</p>}
                      </div>
                    ),
                  },
                  {
                    key: "aksi",
                    header: "AKSI",
                    className: "min-w-[12rem] whitespace-nowrap text-right",
                    render: (row: typeof tableRows[number]) => {
                      if (row.source === "RETAIL") {
                        const retailStatus = String((row.raw as Record<string, any>).status_rencana_ro ?? row.status);
                        const canValidateRetail = (isServiceValidator && retailStatus === "MENUNGGU_VALIDASI_LAYANAN")
                          || (isUmumValidator && retailStatus === "MENUNGGU_VALIDASI_UMUM")
                          || (isPimpinanValidator && retailStatus === "MENUNGGU_VALIDASI_PIMPINAN");
                        return (
                          <div className="flex justify-end gap-1">
                            {canValidateRetail ? <Button size="sm" variant="outline" onClick={() => { setRetailValidationTarget({ id: row.id, name: row.nama, reference: row.nomor_order || row.nomor_job, status: retailStatus }); setRetailValidationError(""); }}> <Check size={15} /> Validasi</Button> : null}
                            <Button size="sm" variant="outline" render={<Link href={`/dashboard/proyek/${encodeURIComponent(row.id)}`} />}>Detail Proyek &amp; RO</Button>
                          </div>
                        );
                      }
                      const project = row.raw as ProyekItemDto;
                      const rowStatus = String(project.status_proyek);
                      const canValidateLayanan = isServiceValidator && rowStatus === "MENUNGGU_VALIDASI_LAYANAN";
                      const canValidateUmum = isUmumValidator && rowStatus === "MENUNGGU_VALIDASI_UMUM";
                      const canValidatePimpinan = isPimpinanValidator && rowStatus === "MENUNGGU_VALIDASI_PIMPINAN";
                      const canUploadMinutes = isServiceValidator && rowStatus === "MENUNGGU_NOTULEN";
                      return (
                        <div className="flex justify-end gap-1">
                          {canUploadMinutes && <Button size="sm" variant="outline" render={<Link href={`/dashboard/proyek/${project.id}`} />}><Upload size={15} /> Notulen</Button>}
                          {(canValidateLayanan || canValidateUmum || canValidatePimpinan) && (
                            <Button size="sm" variant="outline" onClick={() => { setValidationProject(project); setValidationApproved(true); setValidationRevision(false); setValidationNote(""); setValidationError(""); }}><Check size={15} /> Validasi</Button>
                          )}
                          {!("pilt,pilt_cs,pilt_manager_operasional".split(",").includes(activeRole)) && <>
                            <ProjectFinalReportButton compact project={project} />
                            <Button variant="ghost" size="sm" render={<Link href={`/dashboard/proyek/${project.id}`} />}><Eye size={15} /> Detail</Button>
                          </>}
                        </div>
                      );
                    },
                  },
                ]}
                rows={tableRows}
                rowKey={(row) => `${row.source}:${row.id}`}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Cari nomor order, Job, kontrak, klien, atau unit..."
                rowsPerPageOptions={[10, 25, 50]}
                filters={[
                  { field: "source", label: "Jenis order", options: [{ value: "PROYEK", label: "Proyek" }, { value: "RETAIL", label: "Retail / KJL" }] },
                  { field: "tahun", label: "Tahun Fiscal", options: years.map((value) => ({ label: value, value })) },
                  { field: "koordinator", label: "DPM / Unit", options: unifiedUnitOptions },
                  { field: "status_proyek", label: "Tahap", options: unifiedStatusOptions },
                ]}
                filterValues={{ source: sourceFilter, tahun, koordinator, status_proyek: statusProyek }}
                onFilterChange={(field, value) => {
                  if (field === "source") setSourceFilter(value);
                  if (field === "tahun") setTahun(value);
                  if (field === "koordinator") setKoordinator(value);
                  if (field === "status_proyek") setStatusProyek(value);
                }}
                emptyMessage={list.isLoading || (currentUser.data?.canViewRetail && retailOrdersQuery.isLoading) ? "Memuat order..." : "Belum ada order Proyek atau Retail."}
              />
            </>
          )}
        </CardContent>
      </Card>
      <RetailOrderIntakeModal
        open={retailIntakeOpen}
        onOpenChange={setRetailIntakeOpen}
        onCreated={() => { void Promise.all([list.refetch(), retailOrdersQuery.refetch()]); }}
      />
      <RetailRoValidationDecisionModal
        open={Boolean(retailValidationTarget)}
        onClose={() => { if (!retailValidationSaving) setRetailValidationTarget(null); }}
        target={retailValidationTarget}
        saving={retailValidationSaving}
        error={retailValidationError}
        onSubmit={(decision, note) => void submitRetailRoValidation(decision, note)}
      />
      <Modal
        open={Boolean(validationProject)}
        onClose={() => {
          if (!validation.isPending) setValidationProject(null);
        }}
        title={
          String(validationProject?.status_proyek) === "MENUNGGU_VALIDASI_LAYANAN"
            ? "Verifikasi RO Teknis"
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
        projectUnitComboboxOptions={projectUnitComboboxOptions}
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
