"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Download, ExternalLink, FileImage, FileText, LoaderCircle, Pencil, Plus, Printer, RefreshCw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { MoneyInput } from "@/components/ui/money-input";
import { RetailContractPrint } from "@/components/retail/RetailContractPrint";
import { formatRupiah } from "@/lib/hris/format";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { useCurrentUser } from "@/lib/api/hooks";

type Row = Record<string, any>;
type ContractForm = {
  retail_job_id: string;
  jenis_kontrak: string;
  nama_kontrak: string;
  bagian_penagihan: string;
  nomor_kontrak: string;
  tanggal_kontrak: string;
  mulai_kontrak: string;
  berakhir_kontrak: string;
  mata_uang_kontrak: "IDR" | "USD";
  kurs_kontrak: string;
  kontrak_induk_id: string;
};
type ProjectContractForm = {
  nama_proyek: string;
  jenis_kontrak: string;
  kontrak_induk_id: string;
  tanggal_kontrak: string;
  mulai_kontrak: string;
  berakhir_kontrak: string;
  mata_uang_kontrak: "IDR" | "USD";
  nilai_kontrak: string;
  kurs_kontrak: string;
  termin_list: Array<{ persentase: string }>;
};

const CONTRACT_TYPES = [
  { value: "KONTRAK", label: "Kontrak" },
  { value: "SO", label: "Service Order (SO)" },
  { value: "WO", label: "Work Order (WO)" },
  { value: "PO", label: "Purchase Order (PO)" },
  { value: "LAIN_LAIN", label: "Lain-lain" },
];
const CURRENCIES = [
  { value: "IDR", label: "Rupiah (IDR)" },
  { value: "USD", label: "Dolar Amerika (USD)" },
];

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function unwrapData(value: unknown): any {
  let current: any = value;
  for (let depth = 0; depth < 5 && current && typeof current === "object" && "data" in current; depth += 1) {
    current = current.data;
  }
  return current;
}

function unwrapRows(value: unknown): Row[] {
  const data = unwrapData(value);
  return Array.isArray(data) ? data : [];
}

function unwrapContractList(value: unknown) {
  const raw: any = value;
  const envelope = raw && typeof raw === "object" ? raw : {};
  return {
    rows: Array.isArray(envelope.data) ? envelope.data as Row[] : unwrapRows(value),
    pagination: envelope.pagination ?? envelope.data?.pagination ?? {},
  };
}

function dateInput(value: unknown) {
  return value ? String(value).slice(0, 10) : "";
}

function dateLabel(value: unknown) {
  const text = dateInput(value);
  if (!text) return "Belum ditetapkan";
  const date = new Date(`${text}T12:00:00`);
  return Number.isNaN(date.getTime()) ? text : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function money(value: unknown, currency: "IDR" | "USD") {
  const number = Number(value ?? 0);
  return new Intl.NumberFormat(currency === "IDR" ? "id-ID" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  }).format(Number.isFinite(number) ? number : 0);
}

function documentUrl(path: unknown) {
  const normalized = String(path ?? "").replace(/^\/+/, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized.replace(/^uploads\//, "")}`}`;
}

function freshForm(job?: Row, contract?: Row): ContractForm {
  const base = today();
  return {
    retail_job_id: String(job?.id ?? contract?.retail_job_id ?? ""),
    jenis_kontrak: String(contract?.jenis_kontrak ?? "KONTRAK"),
    nama_kontrak: String(contract?.nama_kontrak ?? job?.nama_pekerjaan ?? ""),
    bagian_penagihan: String(contract?.bagian_penagihan ?? ""),
    nomor_kontrak: String(contract?.nomor_kontrak ?? ""),
    tanggal_kontrak: dateInput(contract?.tanggal_kontrak) || base,
    mulai_kontrak: dateInput(contract?.tanggal_mulai) || base,
    berakhir_kontrak: dateInput(contract?.tanggal_selesai),
    mata_uang_kontrak: contract?.mata_uang === "USD" ? "USD" : "IDR",
    kurs_kontrak: contract?.mata_uang === "USD" ? String(contract?.kurs_kontrak ?? "") : "",
    kontrak_induk_id: String(contract?.kontrak_induk_id ?? ""),
  };
}

function freshProjectContractForm(project?: Row): ProjectContractForm {
  const contract = project?.kontrak ?? {};
  const currency = contract.mata_uang === "USD" ? "USD" : "IDR";
  const terms = Array.isArray(contract.termin_list) ? contract.termin_list : [];
  return {
    nama_proyek: String(project?.nama_proyek || contract.nama_kontrak || ""),
    jenis_kontrak: String(contract.jenis_kontrak || "KONTRAK"),
    kontrak_induk_id: String(contract.kontrak_induk_id || ""),
    tanggal_kontrak: dateInput(contract.tanggal_kontrak) || today(),
    mulai_kontrak: dateInput(contract.tanggal_mulai),
    berakhir_kontrak: dateInput(contract.tanggal_selesai),
    mata_uang_kontrak: currency,
    nilai_kontrak: currency === "USD"
      ? String(contract.nilai_kontrak_valas ?? "")
      : String(contract.nilai_kontrak_idr ?? ""),
    kurs_kontrak: currency === "USD" ? String(contract.kurs_kontrak ?? "") : "",
    termin_list: terms.length
      ? terms.map((term: Row) => ({ persentase: String(term.persentase ?? "") }))
      : [{ persentase: "100" }],
  };
}

function contractBody(form: ContractForm, idReservationId?: string, numberReservationId?: string) {
  return {
    ...(form.retail_job_id ? { retail_job_id: form.retail_job_id } : {}),
    ...(idReservationId ? { id_kontrak_reservasi_id: idReservationId } : {}),
    ...(numberReservationId ? { no_kontrak_reservasi_id: numberReservationId } : {}),
    jenis_kontrak: form.jenis_kontrak,
    nama_kontrak: form.nama_kontrak.trim(),
    bagian_penagihan: form.bagian_penagihan.trim() || null,
    nomor_kontrak: form.nomor_kontrak.trim(),
    tanggal_kontrak: form.tanggal_kontrak,
    mulai_kontrak: form.mulai_kontrak,
    berakhir_kontrak: form.berakhir_kontrak,
    mata_uang_kontrak: form.mata_uang_kontrak,
    ...(form.mata_uang_kontrak === "USD" ? { kurs_kontrak: Number(form.kurs_kontrak) } : {}),
    kontrak_induk_id: form.kontrak_induk_id || null,
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>{label}</span>{children}</label>;
}

function RetailContractFields({
  job,
  form,
  onChange,
  references,
  referenceLoading,
  internalIdPreview,
  internalIdLoading = false,
  autoNumberPreview,
  autoNumberLoading = false,
  disabled = false,
}: {
  job: Row;
  form: ContractForm;
  onChange: (next: ContractForm) => void;
  references: Row[];
  referenceLoading: boolean;
  internalIdPreview?: string;
  internalIdLoading?: boolean;
  autoNumberPreview?: string;
  autoNumberLoading?: boolean;
  disabled?: boolean;
}) {
  const currency = form.mata_uang_kontrak;
  const valueIdr = Number(job?.nilai_layanan ?? 0);
  const rate = Number(form.kurs_kontrak || 0);
  const valueUsd = currency === "USD" && rate > 0 ? Math.round((valueIdr / rate) * 100) / 100 : 0;
  const referenceOptions = useMemo(() => [
    { value: "", label: "Tanpa kontrak induk" },
    ...references.map((item) => ({ value: String(item.id), label: `${item.id_kontrak} · ${item.nama_kontrak} · ${item.nomor_kontrak}` })),
  ], [references]);

  return <div className="space-y-5">
    <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm leading-relaxed text-sky-950">
      <strong>Skema pembayaran di muka ditetapkan otomatis.</strong> Nilai KJL Retail harus di bawah Rp50.000.000. Setelah kontrak tercatat, Kasir PILT mencatat penerimaan sampai lunas sebelum pekerjaan teknis dimulai. Kontrak Retail tidak menyediakan pilihan termin.
    </div>
    <ModalSection title="Identitas kontrak" description="Kontrak ini mengacu pada KJL Retail yang telah disetujui Ketua Kelompok.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Jenis kontrak *"><FilterCombobox options={CONTRACT_TYPES} value={form.jenis_kontrak} onValueChange={(value) => onChange({ ...form, jenis_kontrak: value })} label="Pilih jenis kontrak" disabled={disabled} /></Field>
        <Field label="Nama kontrak *"><Input maxLength={200} value={form.nama_kontrak} onChange={(event) => onChange({ ...form, nama_kontrak: event.target.value })} placeholder="Contoh: Pengujian minyak mentah" disabled={disabled} /></Field>
        {internalIdPreview !== undefined && <div className="space-y-1.5"><Field label="ID kontrak sistem"><Input readOnly value={internalIdLoading ? "Menyiapkan ID kontrak…" : internalIdPreview} className="bg-muted/30 font-mono" placeholder="Tampil setelah KJL dipilih" /></Field><p className="text-xs text-muted-foreground">ID arsip ini dibuat otomatis dan akan sama dengan yang tersimpan.</p></div>}
        <div className="space-y-1.5"><Field label={autoNumberPreview !== undefined ? "Nomor kontrak *" : "Nomor kontrak resmi pada dokumen *"}><Input maxLength={150} readOnly={autoNumberPreview !== undefined} value={autoNumberPreview !== undefined ? (autoNumberLoading ? "Menyiapkan nomor kontrak…" : autoNumberPreview) : form.nomor_kontrak} onChange={(event) => onChange({ ...form, nomor_kontrak: event.target.value })} placeholder={autoNumberPreview !== undefined ? "Dibuat otomatis oleh sistem" : "Salin nomor dari kontrak, SO, WO, atau PO"} disabled={disabled || autoNumberPreview !== undefined} className={autoNumberPreview !== undefined ? "bg-muted/30 font-mono" : undefined} /></Field>{autoNumberPreview !== undefined && <p className="text-xs text-muted-foreground">Nomor ini memakai urutan bersama dengan kontrak Proyek dan terkunci saat kontrak disimpan.</p>}</div>
        <Field label="Bagian penagihan"><Input maxLength={200} value={form.bagian_penagihan} onChange={(event) => onChange({ ...form, bagian_penagihan: event.target.value })} placeholder="Nama pihak atau bagian yang menerima tagihan" disabled={disabled} /></Field>
        <Field label="Kontrak induk / payung"><FilterCombobox options={referenceOptions} value={form.kontrak_induk_id} onValueChange={(value) => onChange({ ...form, kontrak_induk_id: value })} label={referenceLoading ? "Memuat kontrak klien" : "Pilih kontrak induk"} disabled={disabled || referenceLoading || !references.length} /></Field>
      </div>
    </ModalSection>

    <ModalSection title="Masa dan nilai kontrak" description="Nilai diambil dari KJL setelah diskon. Jika memakai USD, sistem menyimpan nilai IDR dan nilai USD berdasarkan kurs yang dicatat.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal kontrak *"><Input type="date" value={form.tanggal_kontrak} onChange={(event) => onChange({ ...form, tanggal_kontrak: event.target.value })} disabled={disabled} /></Field>
        <Field label="Mulai kontrak *"><Input type="date" value={form.mulai_kontrak} onChange={(event) => onChange({ ...form, mulai_kontrak: event.target.value })} disabled={disabled} /></Field>
        <Field label="Selesai kontrak *"><Input type="date" value={form.berakhir_kontrak} onChange={(event) => onChange({ ...form, berakhir_kontrak: event.target.value })} disabled={disabled} /></Field>
        <Field label="Mata uang kontrak *"><FilterCombobox options={CURRENCIES} value={form.mata_uang_kontrak} onValueChange={(value) => { if (value === "IDR" || value === "USD") onChange({ ...form, mata_uang_kontrak: value, kurs_kontrak: value === "IDR" ? "" : form.kurs_kontrak }); }} label="Pilih mata uang" disabled={disabled} /></Field>
        {currency === "USD" && <Field label="Kurs kontrak (IDR per USD) *"><Input inputMode="decimal" value={form.kurs_kontrak} onChange={(event) => onChange({ ...form, kurs_kontrak: event.target.value })} placeholder="Contoh: 15800" disabled={disabled} /></Field>}
      </div>
      <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
        <div><p className="text-xs text-muted-foreground">KJL / nama pekerjaan</p><p className="mt-1 font-medium">{job.nama_pekerjaan || job.nomor_job}</p><p className="mt-0.5 text-xs text-muted-foreground">{job.nomor_job} · {job.client?.nama ?? job.nama_pelanggan}</p></div>
        <div className="sm:text-right"><p className="text-xs text-muted-foreground">Nilai kontrak IDR</p><p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(valueIdr)}</p>{currency === "USD" && <p className="mt-0.5 text-xs text-muted-foreground">{valueUsd > 0 ? money(valueUsd, "USD") : "Masukkan kurs untuk menghitung nilai USD"} · setara {formatRupiah(valueIdr)}</p>}</div>
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 sm:col-span-2"><p className="text-xs font-medium text-emerald-800">Skema pembayaran otomatis</p><p className="mt-1 text-sm font-semibold text-emerald-950">Uang muka wajib · tanpa termin</p><p className="mt-1 text-xs text-emerald-800">Batas Retail di bawah Rp50 juta. Kasir PILT mencatat penerimaan, dan saldo harus lunas sebelum pekerjaan teknis dimulai.</p></div>
      </div>
    </ModalSection>
  </div>;
}

export function RetailContractListPage({ initialSourceFilter = "SEMUA" }: { initialSourceFilter?: "SEMUA" | "PROYEK" | "RETAIL" }) {
  const router = useRouter();
  const user = useCurrentUser();
  const [roleReady, setRoleReady] = useState(false);
  const [sourceReady, setSourceReady] = useState(false);
  useEffect(() => {
    setRoleReady(true);
    const requestedSource = new URLSearchParams(window.location.search).get("sumber")?.toUpperCase();
    if (requestedSource === "PROYEK" || requestedSource === "RETAIL") setSourceFilter(requestedSource);
    setSourceReady(true);
  }, []);
  const role = user.data?.role?.toLowerCase() ?? "";
  const canCreateRetail = roleReady && (role === "superadmin" || role === "pilt_cs" || role === "pilt");
  const canManageProject = roleReady && (role === "superadmin" || role === "koordinator" || role === "subkoor");
  const [sourceFilter, setSourceFilter] = useState<"SEMUA" | "PROYEK" | "RETAIL">(initialSourceFilter);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [createChoiceOpen, setCreateChoiceOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [candidates, setCandidates] = useState<Row[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [references, setReferences] = useState<Row[]>([]);
  const [referencesLoading, setReferencesLoading] = useState(false);
  const [retailContractIdPreview, setRetailContractIdPreview] = useState("");
  const [retailContractIdReservationId, setRetailContractIdReservationId] = useState("");
  const [retailContractIdLoading, setRetailContractIdLoading] = useState(false);
  const [retailContractNumberPreview, setRetailContractNumberPreview] = useState("");
  const [retailContractNumberReservationId, setRetailContractNumberReservationId] = useState("");
  const [retailContractNumberLoading, setRetailContractNumberLoading] = useState(false);
  const [form, setForm] = useState<ContractForm>(freshForm());
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectCandidates, setProjectCandidates] = useState<Row[]>([]);
  const [projectCandidatesLoading, setProjectCandidatesLoading] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectContractNumber, setProjectContractNumber] = useState("");
  const [projectNumberReservationId, setProjectNumberReservationId] = useState("");
  const [projectNumberLoading, setProjectNumberLoading] = useState(false);
  const [projectReferences, setProjectReferences] = useState<Row[]>([]);
  const [projectReferencesLoading, setProjectReferencesLoading] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectContractForm>(freshProjectContractForm());
  const [projectContractFile, setProjectContractFile] = useState<File | null>(null);
  const [projectSaveError, setProjectSaveError] = useState("");
  const [projectSaving, setProjectSaving] = useState(false);
  const projectNumberRequestRef = useRef(0);
  const retailContractIdRequestRef = useRef(0);
  const retailContractNumberRequestRef = useRef(0);

  const selectedJob = candidates.find((job) => String(job.id) === selectedJobId) ?? null;
  const selectedProject = projectCandidates.find((project) => String(project.id) === selectedProjectId) ?? null;
  const projectContractAmount = Number(projectForm.nilai_kontrak) || 0;
  const projectContractRate = projectForm.mata_uang_kontrak === "USD" ? Number(projectForm.kurs_kontrak) || 0 : 1;
  const projectContractValueIdr = projectForm.mata_uang_kontrak === "USD"
    ? Math.round(projectContractAmount * projectContractRate)
    : Math.round(projectContractAmount);
  const projectNeedsAdvance = projectContractValueIdr > 0 && projectContractValueIdr <= 50_000_000;
  const effectiveProjectTerms = projectNeedsAdvance
    ? [{ persentase: "100" }]
    : projectForm.termin_list;
  const projectTermsTotal = effectiveProjectTerms.reduce((sum, term) => sum + (Number(term.persentase) || 0), 0);
  const loadRows = useCallback(async () => {
    if (!sourceReady) return;
    setLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) params.set("query", search.trim());
      if (sourceFilter !== "SEMUA") params.set("sumber", sourceFilter);
      const result = unwrapContractList(await requestHrisApi(`/api/retail/kontrak?${params.toString()}`));
      setRows(result.rows);
      setTotal(Number(result.pagination?.total_datas ?? result.rows.length));
    } catch (cause) {
      setLoadError(apiErrorMessage(cause, "Daftar kontrak belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, [limit, page, search, sourceFilter, sourceReady]);

  useEffect(() => { void loadRows(); }, [loadRows]);

  useEffect(() => {
    if (!canCreateRetail || user.isLoading) return;
    let active = true;
    setCandidatesLoading(true);
    requestHrisApi("/api/retail/kontrak/calon")
      .then((value) => { if (active) setCandidates(unwrapRows(value)); })
      .catch(() => { if (active) setCandidates([]); })
      .finally(() => { if (active) setCandidatesLoading(false); });
    return () => { active = false; };
  }, [canCreateRetail, user.isLoading]);

  useEffect(() => {
    if (!canManageProject || user.isLoading) return;
    let active = true;
    setProjectCandidatesLoading(true);
    requestHrisApi("/api/proyek/kontrak/calon")
      .then((value) => { if (active) setProjectCandidates(unwrapRows(value)); })
      .catch(() => { if (active) setProjectCandidates([]); })
      .finally(() => { if (active) setProjectCandidatesLoading(false); });
    return () => { active = false; };
  }, [canManageProject, user.isLoading]);

  useEffect(() => {
    if (!selectedJob?.client_id) { setReferences([]); return; }
    let active = true;
    setReferencesLoading(true);
    requestHrisApi(`/api/retail/kontrak/referensi?client_id=${encodeURIComponent(String(selectedJob.client_id))}`)
      .then((value) => { if (active) setReferences(unwrapRows(value)); })
      .catch(() => { if (active) setReferences([]); })
      .finally(() => { if (active) setReferencesLoading(false); });
    return () => { active = false; };
  }, [selectedJob?.client_id]);

  useEffect(() => {
    if (!projectModalOpen || !selectedProjectId) { setProjectReferences([]); return; }
    let active = true;
    setProjectReferencesLoading(true);
    requestHrisApi(`/api/proyek/${selectedProjectId}/kontrak/referensi`)
      .then((value) => { if (active) setProjectReferences(unwrapRows(value)); })
      .catch(() => { if (active) setProjectReferences([]); })
      .finally(() => { if (active) setProjectReferencesLoading(false); });
    return () => { active = false; };
  }, [projectModalOpen, selectedProjectId]);

  async function openCreate() {
    retailContractIdRequestRef.current += 1;
    retailContractNumberRequestRef.current += 1;
    setModalOpen(true);
    setSaveError("");
    setSelectedJobId("");
    setReferences([]);
    setRetailContractIdPreview("");
    setRetailContractIdReservationId("");
    setRetailContractIdLoading(false);
    setRetailContractNumberPreview("");
    setRetailContractNumberReservationId("");
    setRetailContractNumberLoading(false);
    setForm(freshForm());
    setCandidatesLoading(true);
    try {
      setCandidates(unwrapRows(await requestHrisApi("/api/retail/kontrak/calon")));
    } catch (cause) {
      setSaveError(apiErrorMessage(cause, "KJL yang siap dibuatkan kontrak belum dapat dimuat."));
      setCandidates([]);
    } finally {
      setCandidatesLoading(false);
    }
  }

  async function reserveRetailContractId(contractDate: string) {
    const requestId = ++retailContractIdRequestRef.current;
    setRetailContractIdPreview("");
    setRetailContractIdReservationId("");
    setRetailContractIdLoading(true);
    setSaveError("");
    try {
      const response = await requestHrisApi<any>("/api/retail/kontrak/id-reservasi", {
        method: "POST",
        body: JSON.stringify({ tanggal_kontrak: contractDate }),
      });
      const reservation = unwrapData(response);
      if (!reservation?.id || !reservation?.id_kontrak) throw new Error("ID kontrak tidak diterima dari server.");
      if (retailContractIdRequestRef.current !== requestId) return;
      setRetailContractIdReservationId(String(reservation.id));
      setRetailContractIdPreview(String(reservation.id_kontrak));
    } catch (cause) {
      if (retailContractIdRequestRef.current === requestId) setSaveError(apiErrorMessage(cause, "ID kontrak Retail belum dapat disiapkan."));
    } finally {
      if (retailContractIdRequestRef.current === requestId) setRetailContractIdLoading(false);
    }
  }

  async function reserveRetailContractNumber() {
    const requestId = ++retailContractNumberRequestRef.current;
    setRetailContractNumberPreview("");
    setRetailContractNumberReservationId("");
    setRetailContractNumberLoading(true);
    setSaveError("");
    try {
      const response = await requestHrisApi<any>("/api/proyek/contract-number/reserve", { method: "POST", body: JSON.stringify({}) });
      const reservation = unwrapData(response);
      if (!reservation?.id || !reservation?.no_kontrak) throw new Error("Nomor kontrak tidak diterima dari server.");
      if (retailContractNumberRequestRef.current !== requestId) return;
      setRetailContractNumberReservationId(String(reservation.id));
      setRetailContractNumberPreview(String(reservation.no_kontrak));
      setForm((current) => ({ ...current, nomor_kontrak: String(reservation.no_kontrak) }));
    } catch (cause) {
      if (retailContractNumberRequestRef.current === requestId) setSaveError(apiErrorMessage(cause, "Nomor kontrak Retail belum dapat disiapkan."));
    } finally {
      if (retailContractNumberRequestRef.current === requestId) setRetailContractNumberLoading(false);
    }
  }

  function chooseJob(id: string) {
    setSelectedJobId(id);
    const candidate = candidates.find((job) => String(job.id) === id);
    setForm((current) => ({ ...current, retail_job_id: id, nama_kontrak: String(candidate?.nama_pekerjaan ?? "") }));
    if (id) {
      void reserveRetailContractId(form.tanggal_kontrak);
      void reserveRetailContractNumber();
    }
    else {
      retailContractIdRequestRef.current += 1;
      retailContractNumberRequestRef.current += 1;
      setRetailContractIdPreview("");
      setRetailContractIdReservationId("");
      setRetailContractIdLoading(false);
      setRetailContractNumberPreview("");
      setRetailContractNumberReservationId("");
      setRetailContractNumberLoading(false);
      setForm((current) => ({ ...current, nomor_kontrak: "" }));
    }
  }

  async function submitContract() {
    if (!selectedJob) {
      setSaveError("Pilih KJL yang akan dibuatkan kontrak.");
      return;
    }
    if (!retailContractIdReservationId || retailContractIdLoading) {
      setSaveError("Tunggu sampai ID kontrak otomatis selesai disiapkan.");
      return;
    }
    if (!retailContractNumberReservationId || retailContractNumberLoading || !retailContractNumberPreview) {
      setSaveError("Tunggu sampai nomor kontrak bersama selesai disiapkan.");
      return;
    }
    if (!form.nama_kontrak.trim() || !form.nomor_kontrak.trim() || !form.tanggal_kontrak || !form.mulai_kontrak || !form.berakhir_kontrak) {
      setSaveError("Lengkapi nama kontrak, nomor resmi pada dokumen, tanggal, dan masa kontrak.");
      return;
    }
    if (form.mata_uang_kontrak === "USD" && (!Number(form.kurs_kontrak) || Number(form.kurs_kontrak) <= 0)) {
      setSaveError("Kurs IDR per USD wajib lebih besar dari nol.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const response = await requestHrisApi<any>("/api/retail/kontrak", { method: "POST", body: JSON.stringify(contractBody(form, retailContractIdReservationId, retailContractNumberReservationId)) });
      const contract = unwrapData(response);
      const id = String(contract?.id ?? "");
      setModalOpen(false);
      if (id) router.push(`/dashboard/kontrak/${id}`);
      else await loadRows();
    } catch (cause) {
      setSaveError(apiErrorMessage(cause, "Kontrak Retail belum dapat disimpan."));
    } finally {
      setSaving(false);
    }
  }

  async function openProjectContract() {
    projectNumberRequestRef.current += 1;
    setProjectModalOpen(true);
    setProjectSaveError("");
    setSelectedProjectId("");
    setProjectContractNumber("");
    setProjectNumberReservationId("");
    setProjectNumberLoading(false);
    setProjectContractFile(null);
    setProjectForm(freshProjectContractForm());
    setProjectCandidatesLoading(true);
    try {
      setProjectCandidates(unwrapRows(await requestHrisApi("/api/proyek/kontrak/calon")));
    } catch (cause) {
      setProjectSaveError(apiErrorMessage(cause, "Order Proyek yang menunggu kontrak belum dapat dimuat."));
      setProjectCandidates([]);
    } finally {
      setProjectCandidatesLoading(false);
    }
  }

  function startContractCreation() {
    if (sourceFilter === "PROYEK") {
      if (canManageProject) void openProjectContract();
      return;
    }
    if (sourceFilter === "RETAIL") {
      if (canCreateRetail) void openCreate();
      return;
    }
    if (canCreateRetail && canManageProject) setCreateChoiceOpen(true);
    else if (canCreateRetail) void openCreate();
    else if (canManageProject) void openProjectContract();
  }

  async function chooseProject(id: string) {
    const requestId = ++projectNumberRequestRef.current;
    setSelectedProjectId(id);
    setProjectSaveError("");
    setProjectNumberReservationId("");
    setProjectNumberLoading(false);
    const candidate = projectCandidates.find((item) => String(item.id) === id);
    setProjectForm(freshProjectContractForm(candidate));
    const existingNumber = String(candidate?.kontrak?.nomor_kontrak ?? "");
    setProjectContractNumber(existingNumber);
    if (!id || existingNumber) return;
    setProjectNumberLoading(true);
    try {
      const response = await requestHrisApi<{ data?: { id: string; no_kontrak: string } }>(`/api/proyek/${id}/contract-number/reserve`, { method: "POST" });
      const reservation = unwrapData(response);
      if (!reservation?.id || !reservation.no_kontrak) throw new Error("Nomor kontrak belum diterima dari server.");
      if (projectNumberRequestRef.current !== requestId) return;
      setProjectNumberReservationId(String(reservation.id));
      setProjectContractNumber(String(reservation.no_kontrak));
    } catch (cause) {
      if (projectNumberRequestRef.current === requestId) setProjectSaveError(apiErrorMessage(cause, "Nomor kontrak Proyek belum dapat disiapkan."));
    } finally {
      if (projectNumberRequestRef.current === requestId) setProjectNumberLoading(false);
    }
  }

  async function submitProjectContract() {
    if (!selectedProject || !projectContractNumber || (!selectedProject.kontrak?.nomor_kontrak && !projectNumberReservationId)) {
      setProjectSaveError("Pilih order Proyek dan tunggu nomor kontrak otomatis selesai disiapkan.");
      return;
    }
    if (!projectForm.nama_proyek.trim() || !projectForm.tanggal_kontrak || !projectForm.mulai_kontrak || !projectForm.berakhir_kontrak || projectForm.berakhir_kontrak < projectForm.mulai_kontrak) {
      setProjectSaveError("Lengkapi nama Proyek, tanggal kontrak, serta tanggal mulai dan selesai yang valid.");
      return;
    }
    if (projectContractValueIdr <= 0 || (projectForm.mata_uang_kontrak === "USD" && projectContractRate <= 0)) {
      setProjectSaveError("Nilai kontrak dan kurs USD harus lebih besar dari nol.");
      return;
    }
    if (!effectiveProjectTerms.length || projectTermsTotal !== 100 || effectiveProjectTerms.some((term) => Number(term.persentase) <= 0)) {
      setProjectSaveError("Persentase seluruh termin harus berjumlah tepat 100%.");
      return;
    }
    setProjectSaving(true);
    setProjectSaveError("");
    try {
      const payload = {
        nama_proyek: projectForm.nama_proyek.trim(),
        jenis_kontrak: projectForm.jenis_kontrak,
        kontrak_induk_id: projectForm.kontrak_induk_id || null,
        ...(projectNumberReservationId ? { no_kontrak_reservasi_id: projectNumberReservationId } : {}),
        tanggal_kontrak: projectForm.tanggal_kontrak,
        mulai_kontrak: projectForm.mulai_kontrak,
        berakhir_kontrak: projectForm.berakhir_kontrak,
        mata_uang_kontrak: projectForm.mata_uang_kontrak,
        nilai_kontrak: projectContractValueIdr,
        ...(projectForm.mata_uang_kontrak === "USD" ? { nilai_kontrak_valas: projectContractAmount, kurs_kontrak: projectContractRate } : {}),
        termin_list: effectiveProjectTerms.map((term, index) => ({ nomor_termin: index + 1, persentase: Number(term.persentase) })),
      };
      const response = await requestHrisApi<any>(`/api/proyek/${selectedProject.id}/kontrak`, { method: "PUT", body: JSON.stringify(payload) });
      const savedContract = unwrapData(response);
      if (projectContractFile) {
        try {
          await uploadHrisFile(`/api/proyek/${selectedProject.id}/sk`, projectContractFile);
        } catch (cause) {
          setProjectSaveError(`Data kontrak tersimpan, tetapi dokumen gagal diunggah: ${apiErrorMessage(cause, "unggahan gagal")}`);
          await loadRows();
          return;
        }
      }
      setProjectModalOpen(false);
      await loadRows();
      setProjectCandidates(unwrapRows(await requestHrisApi("/api/proyek/kontrak/calon").catch(() => [])));
      if (savedContract?.id) router.push(`/dashboard/kontrak/proyek/${savedContract.id}`);
    } catch (cause) {
      setProjectSaveError(apiErrorMessage(cause, "Kontrak Proyek belum dapat disimpan."));
    } finally {
      setProjectSaving(false);
    }
  }

  function addProjectTerm() {
    setProjectForm((current) => ({ ...current, termin_list: [...current.termin_list, { persentase: "" }] }));
  }

  function removeProjectTerm(index: number) {
    setProjectForm((current) => ({ ...current, termin_list: current.termin_list.filter((_, currentIndex) => currentIndex !== index) }));
  }

  const columns = [
    { key: "kontrak", header: "KONTRAK", className: "min-w-[16rem]", render: (row: Row) => <div><p className="font-semibold">{row.nama_kontrak}</p><p className="mt-1 text-xs text-muted-foreground">ID arsip: <span className="font-mono text-foreground">{row.id_kontrak}</span></p><p className="mt-0.5 text-xs text-muted-foreground">Nomor kontrak: <span className="font-medium text-foreground">{row.nomor_kontrak || "Belum tercatat"}</span></p><p className="mt-0.5 text-xs text-muted-foreground">{CONTRACT_TYPES.find((type) => type.value === row.jenis_kontrak)?.label ?? row.jenis_kontrak}</p></div> },
    { key: "sumber", header: "SUMBER / PELANGGAN", className: "min-w-[16rem]", render: (row: Row) => row.proyek ? <div><p className="font-medium">Proyek · {row.proyek.nama_proyek}</p><p className="mt-0.5 text-xs text-muted-foreground">Order {row.proyek.nomor_order_pilt ?? "—"} · {row.nama_pelanggan_snapshot ?? row.proyek.nama_client ?? "Klien belum tercatat"}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.unit_host?.nama_unit ?? "Unit belum tercatat"}</p></div> : <div><p className="font-medium">Retail · {row.retail_job?.nomor_job ?? "Job Retail"}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.retail_job?.nama_pekerjaan ?? "Pekerjaan"} · {row.nama_pelanggan_snapshot}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.unit_host?.nama_unit ?? row.retail_job?.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p></div> },
    { key: "nilai", header: "MASA & NILAI", className: "min-w-[13rem]", render: (row: Row) => <div><p className="font-semibold tabular-nums">{money(row.nilai_kontrak_valas ?? row.nilai_kontrak_idr, row.mata_uang === "USD" ? "USD" : "IDR")}</p><p className="mt-0.5 text-xs text-muted-foreground">{dateLabel(row.tanggal_mulai)} – {dateLabel(row.tanggal_selesai)}</p><p className="mt-0.5 text-xs text-muted-foreground">Uang muka wajib · tanpa termin{row.mata_uang === "USD" ? ` · setara ${formatRupiah(row.nilai_kontrak_idr)}` : ""}</p></div> },
    { key: "status", header: "PROGRES", className: "min-w-[12rem]", render: (row: Row) => {
      if (row.proyek) return <div className="space-y-1.5"><StatusBadge status={row.proyek.status_proyek === "DISETUJUI_PIMPINAN" ? "ok" : "neutral"}>{String(row.proyek.status_proyek ?? "Proyek").replaceAll("_", " ")}</StatusBadge><p className="text-xs text-muted-foreground">{row.proyek.job_list?.length ?? 0} Job · {row.proyek.ro_list?.length ?? 0} RO</p></div>;
      const payments: Row[] = row.retail_job?.pembayaran_dimuka ?? [];
      const paid = payments.reduce((sum, payment) => sum + Number(payment.nominal_bruto ?? 0), 0);
      const invoiceStatus = String(row.retail_job?.invoice?.status ?? "");
      const isPaid = invoiceStatus === "LUNAS" || paid > 0;
      return <div className="space-y-1.5"><StatusBadge status={invoiceStatus === "LUNAS" ? "ok" : isPaid ? "warn" : "neutral"}>{invoiceStatus === "LUNAS" ? "Invoice lunas" : isPaid ? "Uang muka tercatat" : "Menunggu uang muka"}</StatusBadge><p className="text-xs text-muted-foreground">{row.retail_job?.status?.replaceAll("_", " ") ?? "KJL disetujui"}</p></div>;
    } },
    { key: "aksi", header: "AKSI", className: "min-w-[9rem]", render: (row: Row) => <Link href={row.proyek ? `/dashboard/kontrak/proyek/${row.id}` : `/dashboard/kontrak/${row.id}`}><Button size="sm" variant="outline">Detail <ArrowUpRight size={14} /></Button></Link> },
  ];

  const candidateOptions = useMemo(() => [
    { value: "", label: candidatesLoading ? "Memuat daftar KJL" : "Pilih KJL yang disetujui" },
    ...candidates.map((job) => ({ value: String(job.id), label: `${job.nomor_job} · ${job.nama_pekerjaan ?? "Pekerjaan"} · ${job.client?.nama ?? job.nama_pelanggan}`, badges: [formatRupiah(job.nilai_layanan), job.unit_pelaksana?.kode_dpm ?? ""] })),
  ], [candidates, candidatesLoading]);
  const projectCandidateOptions = useMemo(() => [
    { value: "", label: projectCandidatesLoading ? "Memuat order Proyek" : "Pilih order Proyek" },
    ...projectCandidates.map((project) => ({
      value: String(project.id),
      label: `${project.nomor_order_pilt ?? "Order Proyek"} · ${project.nama_proyek || "Nama proyek belum diisi"} · ${project.client?.nama ?? project.nama_client ?? "Klien"}`,
      badges: [project.kontrak?.nomor_kontrak ? "Kontrak tercatat" : "Belum ada kontrak", project.unit_pengusul?.kode_dpm ?? "DPM"],
    })),
  ], [projectCandidates, projectCandidatesLoading]);
  const projectReferenceOptions = useMemo(() => [
    { value: "", label: "Tanpa kontrak induk" },
    ...projectReferences.map((item) => ({ value: String(item.id), label: `${item.id_kontrak} · ${item.nama_kontrak} · ${item.nomor_kontrak}` })),
  ], [projectReferences]);
  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Administrasi kontrak</p><h1 className="mt-1 text-2xl font-bold">Kontrak</h1><p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Satu arsip untuk kontrak dari Proyek dan Retail. Gunakan filter sumber untuk melihat detail alur masing-masing; data transaksi dan aturan pembayarannya tetap mengikuti sumbernya.</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void loadRows()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat ulang</Button>{((sourceFilter === "PROYEK" && canManageProject) || (sourceFilter === "RETAIL" && canCreateRetail) || (sourceFilter === "SEMUA" && (canCreateRetail || canManageProject))) && <Button onClick={startContractCreation}><Plus size={15} /> Catat kontrak</Button>}</div>
    </header>

    <div className="grid gap-3 sm:grid-cols-3">
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">Kontrak ditampilkan</p><p className="mt-2 text-2xl font-semibold tabular-nums">{total}</p></CardContent></Card>
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">{sourceFilter === "RETAIL" ? "KJL siap dibuatkan kontrak" : "Order Proyek siap dicatat"}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{sourceFilter === "RETAIL" ? candidatesLoading ? "…" : candidates.length : projectCandidatesLoading ? "…" : projectCandidates.length}</p></CardContent></Card>
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">Aturan pembayaran</p><p className="mt-2 text-base font-semibold">{sourceFilter === "RETAIL" ? "Retail · uang muka 100%" : sourceFilter === "PROYEK" ? "≤ Rp50 juta · uang muka 100%" : "Retail dimuka · Proyek ≤ Rp50 juta dimuka"}</p></CardContent></Card>
    </div>

    <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Daftar kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Semua arsip kontrak tersedia di sini, dengan filter Proyek atau Retail.</p></div><div role="tablist" aria-label="Sumber kontrak" className="flex w-fit gap-1 rounded-lg bg-muted p-1">{([ ["SEMUA", "Semua"], ["PROYEK", "Proyek"], ["RETAIL", "Retail"] ] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={sourceFilter === value} onClick={() => { setSourceFilter(value); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${sourceFilter === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>)}</div></div>
      {loadError ? <EmptyData label={loadError} action={<Button variant="outline" size="sm" onClick={() => void loadRows()}>Coba lagi</Button>} /> : <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row, index) => String(row.id ?? index)}
        remoteSearch
        searchValue={search}
        searchPlaceholder="Cari ID/nomor kontrak, nomor order/Job, nama proyek, pekerjaan, atau klien..."
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        emptyMessage={loading ? "Memuat daftar kontrak..." : "Belum ada kontrak."}
        pagination={{ page, pageSize: limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), onPageChange: setPage, onPageSizeChange: (value) => { setLimit(value); setPage(1); } }}
      />}
    </CardContent></Card>

    <Modal open={createChoiceOpen} onClose={() => setCreateChoiceOpen(false)} title="Catat kontrak" description="Pilih sumbernya. Kontrak akan tersimpan di arsip yang sama, sementara proses dan aturan pembayarannya tetap mengikuti Proyek atau Retail." size="md" bodyClassName="grid gap-3 sm:grid-cols-2">
      {canManageProject && <button type="button" onClick={() => { setCreateChoiceOpen(false); void openProjectContract(); }} className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-primary/40 hover:bg-primary/5"><span className="flex items-center gap-2 font-semibold"><FileText size={17} /> Kontrak Proyek</span><span className="mt-2 block text-sm leading-relaxed text-muted-foreground">Pilih order Proyek, lalu catat nilai, termin, dan dokumen kontrak.</span></button>}
      {canCreateRetail && <button type="button" onClick={() => { setCreateChoiceOpen(false); void openCreate(); }} className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-primary/40 hover:bg-primary/5"><span className="flex items-center gap-2 font-semibold"><FileText size={17} /> Kontrak Retail</span><span className="mt-2 block text-sm leading-relaxed text-muted-foreground">Pilih KJL yang disetujui, lalu catat identitas kontrak dan uang muka.</span></button>}
    </Modal>

    <Modal open={projectModalOpen} onClose={() => !projectSaving && setProjectModalOpen(false)} title="Catat kontrak Proyek" description="PILT menerbitkan nomor order. Saat DPM utama memilih order, sistem menyiapkan nomor kontrak otomatis; DPM melengkapi nilai, termin, dan dokumennya." size="xl" bodyClassName="space-y-5" footer={<><Button variant="outline" onClick={() => setProjectModalOpen(false)} disabled={projectSaving}>Batal</Button><Button onClick={() => void submitProjectContract()} disabled={projectSaving || !selectedProject || projectCandidatesLoading || projectNumberLoading}>{projectSaving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />} Simpan kontrak Proyek</Button></>}>
      <ModalSection title="Order dan klien" description="Pilih order PILT yang belum memiliki Job/RO. Kontrak yang sudah dicatat tetapi belum dialokasikan tetap bisa diperbarui.">
        <FilterCombobox options={projectCandidateOptions} value={selectedProjectId} onValueChange={(value) => void chooseProject(value)} label={projectCandidatesLoading ? "Memuat order Proyek" : "Cari nomor order, klien, atau nama proyek"} disabled={projectCandidatesLoading || projectSaving || !projectCandidates.length} />
        {selectedProject && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-3"><p><span className="text-muted-foreground">Nomor order PILT</span><br /><strong className="font-mono">{selectedProject.nomor_order_pilt ?? "Belum tersedia"}</strong></p><p><span className="text-muted-foreground">Klien</span><br /><strong>{selectedProject.client?.nama ?? selectedProject.nama_client ?? "Belum tercatat"}</strong></p><p><span className="text-muted-foreground">DPM utama</span><br /><strong>{selectedProject.unit_pengusul?.nama_unit ?? "Belum tercatat"}</strong></p></div>}
      </ModalSection>
      {selectedProject && <>
        <ModalSection title="Identitas kontrak" description="Nomor kontrak dihasilkan otomatis oleh sistem. Kontrak induk dipilih bila kontrak ini turunan dari kontrak payung klien yang sama.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama proyek / kontrak *"><Input maxLength={200} value={projectForm.nama_proyek} onChange={(event) => setProjectForm((current) => ({ ...current, nama_proyek: event.target.value }))} placeholder="Nama proyek sesuai ruang lingkup kontrak" /></Field>
            <Field label="Jenis kontrak *"><FilterCombobox options={CONTRACT_TYPES} value={projectForm.jenis_kontrak} onValueChange={(value) => setProjectForm((current) => ({ ...current, jenis_kontrak: value }))} label="Pilih jenis kontrak" /></Field>
            <Field label="Nomor kontrak *"><Input readOnly value={projectNumberLoading ? "Menyiapkan nomor kontrak…" : projectContractNumber} className="bg-muted/30 font-mono" placeholder="Dibuat otomatis oleh sistem" /></Field>
            <Field label="Kontrak induk / payung"><FilterCombobox options={projectReferenceOptions} value={projectForm.kontrak_induk_id} onValueChange={(value) => setProjectForm((current) => ({ ...current, kontrak_induk_id: value }))} label={projectReferencesLoading ? "Memuat kontrak klien" : "Pilih kontrak induk"} disabled={projectReferencesLoading || !projectReferences.length} /></Field>
          </div>
        </ModalSection>
        <ModalSection title="Masa, nilai, dan pembayaran" description="Nilai kontrak menjadi dasar pembagian alokasi Job/RO. Untuk nilai sampai Rp50 juta, pembayaran otomatis 100% di muka; nilai lebih besar dapat memakai termin.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tanggal kontrak *"><Input type="date" value={projectForm.tanggal_kontrak} onChange={(event) => setProjectForm((current) => ({ ...current, tanggal_kontrak: event.target.value }))} /></Field>
            <Field label="Mata uang kontrak *"><FilterCombobox options={CURRENCIES} value={projectForm.mata_uang_kontrak} onValueChange={(value) => { if (value === "IDR" || value === "USD") setProjectForm((current) => ({ ...current, mata_uang_kontrak: value, nilai_kontrak: "", kurs_kontrak: value === "IDR" ? "" : current.kurs_kontrak })); }} label="Pilih mata uang" /></Field>
            <Field label="Mulai kontrak *"><Input type="date" value={projectForm.mulai_kontrak} onChange={(event) => setProjectForm((current) => ({ ...current, mulai_kontrak: event.target.value }))} /></Field>
            <Field label="Selesai kontrak *"><Input type="date" value={projectForm.berakhir_kontrak} onChange={(event) => setProjectForm((current) => ({ ...current, berakhir_kontrak: event.target.value }))} /></Field>
            {projectForm.mata_uang_kontrak === "USD" ? <>
              <Field label="Nilai kontrak (USD) *"><Input type="number" min="0" step="0.01" inputMode="decimal" value={projectForm.nilai_kontrak} onChange={(event) => setProjectForm((current) => ({ ...current, nilai_kontrak: event.target.value }))} placeholder="0.00" /></Field>
              <Field label="Kurs kontrak (IDR per USD) *"><Input type="number" min="0" step="0.00000001" inputMode="decimal" value={projectForm.kurs_kontrak} onChange={(event) => setProjectForm((current) => ({ ...current, kurs_kontrak: event.target.value }))} placeholder="Contoh: 15800" /></Field>
            </> : <Field label="Nilai kontrak (IDR) *"><MoneyInput value={projectForm.nilai_kontrak} onValueChange={(value) => setProjectForm((current) => ({ ...current, nilai_kontrak: value }))} /></Field>}
          </div>
          <div className="mt-4 grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Nilai untuk alokasi Job dan RO (IDR)</p><p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(projectContractValueIdr)}</p></div><div className="sm:text-right"><p className="text-xs text-muted-foreground">Aturan pembayaran</p><p className="mt-1 text-sm font-semibold">{projectNeedsAdvance ? "100% di muka · tanpa termin" : projectContractValueIdr > 50_000_000 ? "Lunas di muka atau gunakan termin" : "Tentukan nilai kontrak"}</p>{projectForm.mata_uang_kontrak === "USD" && <p className="mt-0.5 text-xs text-muted-foreground">Kurs kontrak: {projectContractRate.toLocaleString("id-ID")}</p>}</div></div>
          <div className="mt-4 space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-medium">Rencana pembayaran</p><p className="text-xs text-muted-foreground">Total persentase harus tepat 100%.</p></div>{!projectNeedsAdvance && <Button type="button" size="sm" variant="outline" onClick={() => setProjectForm((current) => ({ ...current, termin_list: [...current.termin_list, { persentase: "" }] }))}><Plus size={14} /> Tambah termin</Button>}</div>
            {effectiveProjectTerms.map((term, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"><Field label={`Termin ${String(index + 1).padStart(2, "0")} (%)`}><Input type="number" min="1" max="100" disabled={projectNeedsAdvance} value={projectNeedsAdvance ? "100" : term.persentase} onChange={(event) => setProjectForm((current) => ({ ...current, termin_list: current.termin_list.map((item, itemIndex) => itemIndex === index ? { ...item, persentase: event.target.value } : item) }))} /></Field>{!projectNeedsAdvance && projectForm.termin_list.length > 1 && <Button type="button" variant="ghost" size="sm" aria-label={`Hapus termin ${index + 1}`} onClick={() => setProjectForm((current) => ({ ...current, termin_list: current.termin_list.filter((_, itemIndex) => itemIndex !== index) }))}><Trash2 size={14} /> Hapus termin</Button>}</div>)}
            <p className={`rounded-md px-3 py-2 text-xs ${projectTermsTotal === 100 || projectNeedsAdvance ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{projectNeedsAdvance ? "Pembayaran wajib 100% di muka." : `Total rencana pembayaran: ${projectTermsTotal}% / 100%.`}</p>
          </div>
        </ModalSection>
        <ModalSection title="Dokumen kontrak" description="Unggah dokumen bertanda tangan bila tersedia. Dokumen dapat dilengkapi setelah data kontrak tersimpan.">
          <DocumentUploadField label="Kontrak Proyek (PDF)" accept=".pdf" value={projectContractFile} onChange={setProjectContractFile} currentFile={selectedProject.kontrak?.file_kontrak ?? null} actionLabel="Pilih file" />
        </ModalSection>
      </>}
      {projectSaveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{projectSaveError}</p>}
      {!projectCandidatesLoading && !projectCandidates.length && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada order Proyek yang menunggu pencatatan kontrak atau bisa diperbarui sebelum alokasi Job.</p>}
    </Modal>

    <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Buat kontrak Retail" description="Pilih KJL yang sudah disetujui, lalu lengkapi identitas dan masa kontrak. Pembayaran harus lunas di muka sebelum pekerjaan teknis dimulai." size="xl" bodyClassName="space-y-5" footer={<><Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Batal</Button><Button onClick={() => void submitContract()} disabled={saving || !selectedJob || !retailContractIdReservationId || retailContractIdLoading || !retailContractNumberReservationId || retailContractNumberLoading || candidatesLoading}>{saving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />} Simpan kontrak</Button></>}>
      <ModalSection title="Pilih KJL yang telah disetujui" description="KJL dengan status disetujui Ketua Kelompok akan muncul di daftar ini.">
        <FilterCombobox options={candidateOptions} value={selectedJobId} onValueChange={chooseJob} label={candidatesLoading ? "Memuat KJL" : "Pilih KJL Retail"} disabled={candidatesLoading || !candidates.length} />
        {selectedJob && <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-2"><p><span className="text-muted-foreground">Klien</span><br /><strong>{selectedJob.client?.nama ?? selectedJob.nama_pelanggan}</strong></p><p><span className="text-muted-foreground">DPM/Unit pelaksana</span><br /><strong>{selectedJob.unit_pelaksana?.nama_unit ?? "Belum tercatat"}</strong></p><p><span className="text-muted-foreground">Keluaran Job</span><br /><strong>{selectedJob.jenis_bukti_hasil ?? "Belum ditentukan"}</strong></p><p><span className="text-muted-foreground">Nilai setelah diskon</span><br /><strong>{formatRupiah(selectedJob.nilai_layanan)}</strong></p></div>}
      </ModalSection>
      {selectedJob && <RetailContractFields job={selectedJob} form={form} onChange={(next) => { setForm(next); if (next.tanggal_kontrak !== form.tanggal_kontrak) void reserveRetailContractId(next.tanggal_kontrak); }} references={references} referenceLoading={referencesLoading} internalIdPreview={retailContractIdPreview} internalIdLoading={retailContractIdLoading} autoNumberPreview={retailContractNumberPreview} autoNumberLoading={retailContractNumberLoading} />}
      {saveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{saveError}</p>}
      {!candidatesLoading && !candidates.length && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada KJL Retail disetujui yang belum memiliki kontrak.</p>}
    </Modal>
  </section>;
}

function ProjectContractDetail({ contract, onReload }: { contract: Row; onReload: () => void }) {
  const project: Row = contract.proyek ?? {};
  const jobs: Row[] = Array.isArray(project.job_list) ? project.job_list : [];
  const units: Row[] = Array.isArray(project.unit_terlibat_list) ? project.unit_terlibat_list : [];
  const terms: Row[] = Array.isArray(contract.termin_list) ? contract.termin_list : [];
  const currency: "IDR" | "USD" = contract.mata_uang === "USD" ? "USD" : "IDR";
  const signedDocument = String(contract.file_kontrak ?? "").trim();

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4 !p-6 sm:!p-7">
      <div><Link href="/dashboard/kontrak?sumber=PROYEK" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} /> Kembali ke arsip kontrak</Link><p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Kontrak Proyek · {contract.id_kontrak}</p><h1 className="mt-1 text-2xl font-bold">{contract.nama_kontrak || project.nama_proyek}</h1><p className="mt-2 text-sm text-muted-foreground">{contract.nomor_kontrak ?? "Nomor kontrak belum ditetapkan"} · {contract.nama_pelanggan_snapshot ?? project.nama_client ?? "Klien belum tercatat"}</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={onReload}><RefreshCw size={15} /> Muat ulang</Button><Link href={`/dashboard/proyek/${project.id}`}><Button><ArrowUpRight size={15} /> Buka Proyek</Button></Link></div>
    </header>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card><CardContent className="!p-4"><p className="text-xs text-muted-foreground">Nomor order PILT</p><p className="mt-1 font-semibold">{project.nomor_order_pilt ?? "Belum tersedia"}</p></CardContent></Card>
      <Card><CardContent className="!p-4"><p className="text-xs text-muted-foreground">Nilai kontrak</p><p className="mt-1 font-semibold tabular-nums">{money(contract.nilai_kontrak_valas ?? contract.nilai_kontrak_idr, currency)}</p>{currency === "USD" && <p className="mt-0.5 text-xs text-muted-foreground">Setara {formatRupiah(contract.nilai_kontrak_idr)}</p>}</CardContent></Card>
      <Card><CardContent className="!p-4"><p className="text-xs text-muted-foreground">Masa kontrak</p><p className="mt-1 font-semibold">{dateLabel(contract.tanggal_mulai)} – {dateLabel(contract.tanggal_selesai)}</p></CardContent></Card>
      <Card><CardContent className="!p-4"><p className="text-xs text-muted-foreground">Status Proyek</p><div className="mt-1"><StatusBadge status={project.status_proyek === "DISETUJUI_PIMPINAN" ? "ok" : "neutral"}>{String(project.status_proyek ?? "Belum ditetapkan").replaceAll("_", " ")}</StatusBadge></div></CardContent></Card>
    </div>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
      <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
        <div><h2 className="font-semibold">Informasi kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Nilai dan data kontrak Proyek dikelola DPM/PJU Admin pada alokasi Proyek.</p></div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[ ["Nama proyek", project.nama_proyek], ["Jenis kontrak", CONTRACT_TYPES.find((type) => type.value === contract.jenis_kontrak)?.label ?? contract.jenis_kontrak], ["Klien", contract.nama_pelanggan_snapshot ?? project.nama_client], ["Nomor kontrak", contract.nomor_kontrak], ["ID arsip kontrak", contract.id_kontrak], ["Tanggal kontrak", dateLabel(contract.tanggal_kontrak)], ["Masa berlaku", `${dateLabel(contract.tanggal_mulai)} – ${dateLabel(contract.tanggal_selesai)}`], ["Kontrak induk / payung", contract.kontrak_induk ? `${contract.kontrak_induk.id_kontrak} · ${contract.kontrak_induk.nama_kontrak}` : "Tidak ada"], ["DPM host", contract.unit_host?.nama_unit ?? "Belum ditetapkan"] ].map(([label, value]) => <div key={String(label)} className="min-w-0 rounded-lg bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value || "Belum ditetapkan"}</dd></div>)}
        </dl>
        {signedDocument ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="flex min-w-0 items-center gap-2"><FileText size={17} className="shrink-0 text-primary" /><span className="truncate text-sm font-medium">Dokumen kontrak / SK tersimpan</span></div><div className="flex gap-2"><a className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium hover:bg-muted" href={documentUrl(signedDocument)} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Buka</a><a className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium hover:bg-muted" href={documentUrl(signedDocument)} download><Download size={13} /> Unduh</a></div></div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Belum ada dokumen kontrak/SK yang diunggah.</p>}
      </CardContent></Card>

      <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
        <div><h2 className="font-semibold">Rencana termin</h2><p className="mt-1 text-sm text-muted-foreground">Penagihan dan pembayaran tetap mengikuti alur Proyek yang berjalan.</p></div>
        {terms.length ? <div className="divide-y rounded-lg border">{terms.map((term) => <div key={term.id} className="flex flex-wrap items-center justify-between gap-3 p-3"><div><p className="font-medium">Termin {term.nomor_termin} · {term.persentase}%</p><p className="mt-0.5 text-xs text-muted-foreground">{String(term.status ?? "MENUNGGU_INVOICE").replaceAll("_", " ")}</p></div><strong className="tabular-nums">{formatRupiah(term.nilai_termin)}</strong></div>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Rencana termin belum dicatat.</p>}
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950"><strong>Alur proyek:</strong> DPM melengkapi nilai dan termin kontrak, lalu Proyek tetap berjalan melalui validasi, Job/RO, penagihan, dan penerimaan.</div>
      </CardContent></Card>
    </div>

    <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
      <div><h2 className="font-semibold">Unit, Job, dan RO terkait</h2><p className="mt-1 text-sm text-muted-foreground">Rincian operasional ditampilkan sebagai ringkasan; pengelolaannya tetap di halaman Proyek.</p></div>
      {units.length > 0 && <div className="flex flex-wrap gap-2">{units.map((item) => <span key={item.unit_kerja_id ?? item.unit_kerja?.id} className="rounded-full border bg-background px-3 py-1.5 text-xs">{item.unit_kerja?.nama_unit ?? "Unit"} · {item.peran === "PENGUSUL" ? "DPM utama" : "Kolaborator"}</span>)}</div>}
      {jobs.length ? <div className="space-y-3">{jobs.map((job) => <article key={job.id} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{job.nomor_job} · {job.nama_job}</p><p className="mt-1 text-xs text-muted-foreground">{job.unit_pemilik?.nama_unit ?? "Unit pemilik belum dicatat"} · {job.kategori_job ?? "Kategori belum ditetapkan"}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{formatRupiah(job.nilai_alokasi ?? 0)}</span></div>{Array.isArray(job.ro_list) && job.ro_list.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{job.ro_list.map((ro: Row) => <span key={ro.id} className="rounded-md bg-muted/50 px-2.5 py-1.5 text-xs">RO {ro.kode_ro} · {ro.mak?.nama_mak ?? "MAK"} · {ro.unit_koordinator?.nama_unit ?? "Unit"}</span>)}</div>}</article>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Job belum dibentuk.</p>}
    </CardContent></Card>

    {contract.kontrak_turunan?.length > 0 && <Card><CardContent className="!space-y-4 !p-5 sm:!p-6"><div><h2 className="font-semibold">Kontrak turunan</h2><p className="mt-1 text-sm text-muted-foreground">Kontrak yang mengacu pada kontrak induk/payung ini.</p></div><div className="divide-y rounded-lg border">{contract.kontrak_turunan.map((child: Row) => <Link key={child.id} href={`/dashboard/kontrak/${child.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm hover:bg-muted/40"><span><strong>{child.id_kontrak}</strong> · {child.nama_kontrak}</span><span className="text-muted-foreground">{child.nomor_kontrak}</span></Link>)}</div></CardContent></Card>}
  </section>;
}

export function RetailContractDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const user = useCurrentUser();
  const role = user.data?.role?.toLowerCase() ?? "";
  const canEdit = role === "superadmin" || role === "pilt";
  const [contract, setContract] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [references, setReferences] = useState<Row[]>([]);
  const [referencesLoading, setReferencesLoading] = useState(false);
  const [form, setForm] = useState<ContractForm>(freshForm());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [signedFile, setSignedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [language, setLanguage] = useState<"id" | "en">("id");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setContract(unwrapData(await requestHrisApi(`/api/retail/kontrak/${id}`))); }
    catch (cause) { setError(apiErrorMessage(cause, "Detail kontrak belum dapat dimuat.")); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  const job: Row = contract?.retail_job ?? {};
  const activePayments: Row[] = (job.pembayaran_dimuka ?? []).filter((payment: Row) => payment.status === "TERCATAT");
  const paidGross = activePayments.reduce((sum, payment) => sum + Number(payment.nominal_bruto ?? 0), 0);
  const invoice = job.invoice ?? null;
  const locked = activePayments.length > 0 || Boolean(invoice);
  const currency: "IDR" | "USD" = contract?.mata_uang === "USD" ? "USD" : "IDR";

  useEffect(() => {
    if (!editOpen || !contract) return;
    setForm(freshForm(job, contract));
    setSaveError("");
  }, [editOpen, contract]);
  useEffect(() => {
    if (!editOpen || !contract?.client_id) { setReferences([]); return; }
    let active = true; setReferencesLoading(true);
    requestHrisApi(`/api/retail/kontrak/referensi?client_id=${encodeURIComponent(String(contract.client_id))}&exclude_id=${encodeURIComponent(String(contract.id))}`)
      .then((value) => { if (active) setReferences(unwrapRows(value)); })
      .catch(() => { if (active) setReferences([]); })
      .finally(() => { if (active) setReferencesLoading(false); });
    return () => { active = false; };
  }, [editOpen, contract?.client_id, contract?.id]);

  async function updateContract() {
    if (!form.nama_kontrak.trim() || !form.nomor_kontrak.trim() || !form.tanggal_kontrak || !form.mulai_kontrak || !form.berakhir_kontrak) { setSaveError("Nama, nomor, tanggal, dan masa kontrak wajib diisi."); return; }
    if (form.mata_uang_kontrak === "USD" && Number(form.kurs_kontrak) <= 0) { setSaveError("Kurs IDR per USD wajib lebih besar dari nol."); return; }
    setSaving(true); setSaveError("");
    try {
      await requestHrisApi(`/api/retail/kontrak/${id}`, { method: "PATCH", body: JSON.stringify(contractBody(form)) });
      setEditOpen(false); await load();
    } catch (cause) { setSaveError(apiErrorMessage(cause, "Perubahan kontrak belum dapat disimpan.")); }
    finally { setSaving(false); }
  }

  async function uploadSignedContract() {
    if (!signedFile || !job.id) return;
    setUploading(true); setError("");
    try {
      await uploadHrisFile(`/api/retail/jobs/${job.id}/documents/KONTRAK`, signedFile);
      setSignedFile(null); await load();
    } catch (cause) { setError(apiErrorMessage(cause, "Dokumen kontrak belum dapat diunggah.")); }
    finally { setUploading(false); }
  }

  if (loading) return <section className="hris-page p-6"><p className="text-sm text-muted-foreground">Memuat detail kontrak...</p></section>;
  if (error && !contract) return <section className="hris-page space-y-4 p-6"><EmptyData label={error} action={<Button variant="outline" onClick={() => void load()}>Coba lagi</Button>} /><Link href="/dashboard/kontrak"><Button variant="outline"><ArrowLeft size={15} /> Daftar kontrak</Button></Link></section>;
  if (!contract) return null;
  if (contract.proyek) return <ProjectContractDetail contract={contract} onReload={() => void load()} />;

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4 !p-6 sm:!p-7">
      <div><Link href="/dashboard/kontrak" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} /> Semua kontrak</Link><p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Retail · {contract.id_kontrak} · {CONTRACT_TYPES.find((type) => type.value === contract.jenis_kontrak)?.label ?? contract.jenis_kontrak}</p><h1 className="mt-1 text-2xl font-bold">{contract.nama_kontrak}</h1><p className="mt-2 text-sm text-muted-foreground">{contract.nomor_kontrak} · {contract.nama_pelanggan_snapshot}</p></div>
      <div className="flex flex-wrap gap-2"><Link href={`/dashboard/retail/${job.id}`}><Button variant="outline">Buka detail Job <ArrowUpRight size={15} /></Button></Link>{canEdit && <Button variant="outline" onClick={() => setEditOpen(true)} disabled={locked}><Pencil size={15} /> Ubah kontrak</Button>}</div>
    </header>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
      <Card><CardContent className="!space-y-5 !p-5 sm:!p-6">
        <div><h2 className="font-semibold">Informasi kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Identitas kontrak dan pekerjaan yang tercakup.</p></div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[["Jenis kontrak", CONTRACT_TYPES.find((type) => type.value === contract.jenis_kontrak)?.label ?? contract.jenis_kontrak], ["ID kontrak sistem", contract.id_kontrak], ["Nomor kontrak", contract.nomor_kontrak], ["Tanggal kontrak", dateLabel(contract.tanggal_kontrak)], ["Masa kontrak", `${dateLabel(contract.tanggal_mulai)} – ${dateLabel(contract.tanggal_selesai)}`], ["Kontrak induk", contract.kontrak_induk ? `${contract.kontrak_induk.id_kontrak} · ${contract.kontrak_induk.nama_kontrak}` : "Tidak ada"], ["Klien", contract.nama_pelanggan_snapshot], ["Bagian penagihan", contract.bagian_penagihan || "Mengikuti nama pelanggan"], ["NPWP", contract.npwp_snapshot || "Tidak tercatat"], ["Alamat penagihan", contract.alamat_snapshot || "Tidak tercatat"], ["DPM/Unit pelaksana", contract.unit_host?.nama_unit || job.unit_pelaksana?.nama_unit || "Tidak tercatat"]].map(([label, value]) => <div key={label} className="min-w-0 rounded-lg bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>)}
        </dl>
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-sky-200 bg-sky-50 p-4"><div><p className="text-xs font-medium text-sky-800">Nilai kontrak</p><p className="mt-1 text-xl font-semibold tabular-nums text-sky-950">{money(contract.nilai_kontrak_valas ?? contract.nilai_kontrak_idr, currency)}</p>{currency === "USD" && <p className="mt-1 text-xs text-sky-800">Setara {formatRupiah(contract.nilai_kontrak_idr)} · 1 USD = {formatRupiah(contract.kurs_kontrak)}</p>}</div><div className="text-right"><p className="text-xs text-sky-800">KJL</p><p className="mt-1 font-semibold text-sky-950">{job.nomor_job} · {job.nama_pekerjaan ?? "Pekerjaan"}</p><p className="mt-1 text-xs text-sky-800">{job.jenis_bukti_hasil ?? "Keluaran belum ditetapkan"}</p></div></div>
      </CardContent></Card>

      <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
        <div><h2 className="font-semibold">Pembayaran dan langkah berikutnya</h2><p className="mt-1 text-sm text-muted-foreground">Nilai di bawah Rp50 juta otomatis memakai pembayaran di muka. Penerimaan dicatat Kasir PILT setelah kontrak dibuat, tanpa jadwal termin.</p></div>
        <div className="rounded-lg border p-4"><StatusBadge status={invoice?.status === "LUNAS" || job.status_pembayaran_dimuka === "LUNAS" ? "ok" : paidGross > 0 ? "warn" : "neutral"}>{invoice?.status === "LUNAS" ? "Invoice lunas" : job.status_pembayaran_dimuka === "LUNAS" ? "Uang muka lunas" : paidGross ? "Uang muka sebagian" : "Menunggu uang muka"}</StatusBadge><p className="mt-3 text-sm"><strong>{formatRupiah(paidGross)}</strong> bruto telah dicatat.</p><p className="mt-1 text-xs text-muted-foreground">Pembayaran dicatat oleh Kasir PILT dan harus lunas sebelum pekerjaan teknis dimulai. Invoice akhir merekonsiliasi penerimaan ini.</p></div>
        {activePayments.length > 0 && <div className="divide-y rounded-lg border">{activePayments.map((payment) => <div key={payment.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span>{payment.nomor_kwitansi} · {dateLabel(payment.tanggal)}</span><strong>{formatRupiah(payment.nominal_bruto)}</strong></div>)}</div>}
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"><strong>Alur:</strong> KJL disetujui → PILT mencatat kontrak → Kasir mencatat pembayaran dimuka → pekerjaan berjalan → proforma dan invoice akhir.</div>
      </CardContent></Card>
    </div>

    <Card><CardContent className="!space-y-5 !p-5 sm:!p-6">
      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0"><h2 className="font-semibold">Cetak dan dokumen kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Pilih bahasa kontrak, cetak dokumen, atau simpan salinan yang sudah ditandatangani.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="w-full sm:w-52"><Field label="Bahasa cetak"><FilterCombobox options={[{ value: "id", label: "Bahasa Indonesia" }, { value: "en", label: "English" }]} value={language} onValueChange={(value) => { if (value === "id" || value === "en") setLanguage(value); }} label="Pilih bahasa cetak" /></Field></div>
          <Button className="w-full sm:w-auto" variant="outline" onClick={() => window.print()}><Printer size={15} /> Cetak kontrak</Button>
        </div>
      </div>

      <div className={canEdit ? "grid gap-4 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]" : "grid gap-4"}>
        {canEdit && <DocumentUploadField label="Unggah kontrak bertanda tangan (opsional)" accept=".pdf,.jpg,.jpeg,.png" value={signedFile} onChange={setSignedFile} onUpload={() => void uploadSignedContract()} pending={uploading} actionLabel="Simpan dokumen" pendingLabel="Mengunggah..." className="h-fit !p-4" />}

        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div><h3 className="text-sm font-semibold">Dokumen tersimpan</h3><p className="mt-0.5 text-xs text-muted-foreground">Pratinjau berkas yang sudah diunggah.</p></div>
            <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{(job.dokumen ?? []).filter((document: Row) => document.jenis === "KONTRAK").length} file</span>
          </div>
          {(job.dokumen ?? []).filter((document: Row) => document.jenis === "KONTRAK").length ? (
            <div className="space-y-3">
              {(job.dokumen ?? []).filter((document: Row) => document.jenis === "KONTRAK").map((document: Row) => {
                const name = String(document.nama_file || String(document.path_file ?? "").split(/[\\/]/).pop() || "Dokumen kontrak");
                const extension = name.split(".").pop()?.toUpperCase() || "FILE";
                const href = documentUrl(document.path_file);
                const isPdf = extension === "PDF";
                const isImage = ["JPG", "JPEG", "PNG"].includes(extension);
                return <article key={document.id} className="overflow-hidden rounded-xl border border-border bg-background">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">{isImage ? <FileImage size={19} /> : <FileText size={19} />}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" title={name}>{name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Kontrak bertanda tangan{document.pengunggah?.nama ? ` · ${document.pengunggah.nama}` : ""}{document.created_at ? ` · ${dateLabel(document.created_at)}` : ""}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{extension}</span>
                      <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium transition-colors hover:bg-muted"><ExternalLink size={13} /> Buka</a>
                      <a href={href} download={name} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium transition-colors hover:bg-muted"><Download size={13} /> Unduh</a>
                    </div>
                  </div>
                  {isPdf ? <iframe title={`Pratinjau ${name}`} src={`${href}#toolbar=0&navpanes=0`} className="h-64 w-full border-t bg-muted/20 sm:h-80" /> : isImage ? <div className="grid min-h-44 place-items-center border-t bg-muted/20 p-3"><img src={href} alt={`Pratinjau ${name}`} className="max-h-72 max-w-full rounded-md object-contain" /></div> : <div className="flex items-center gap-2 border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground"><FileText size={14} /> Pratinjau tidak tersedia untuk format {extension}; gunakan tombol Buka atau Unduh.</div>}
                </article>;
              })}
            </div>
          ) : <div className="grid min-h-36 place-items-center rounded-xl border border-dashed border-border bg-muted/10 p-5 text-center"><div><span className="mx-auto grid size-10 place-items-center rounded-full bg-muted text-muted-foreground"><FileText size={18} /></span><p className="mt-2 text-sm font-medium">Belum ada dokumen kontrak</p><p className="mt-1 text-xs text-muted-foreground">Berkas bertanda tangan yang diunggah akan tampil di sini.</p></div></div>}
        </div>
      </div>
      <RetailContractPrint job={job} contract={contract} language={language} />
    </CardContent></Card>

    {contract.kontrak_turunan?.length > 0 && <Card><CardContent className="!space-y-4 !p-5 sm:!p-6"><div><h2 className="font-semibold">Kontrak turunan</h2><p className="mt-1 text-sm text-muted-foreground">Kontrak kecil yang mengacu pada kontrak induk ini.</p></div><div className="divide-y rounded-lg border">{contract.kontrak_turunan.map((child: Row) => <Link key={child.id} href={`/dashboard/kontrak/${child.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm hover:bg-muted/40"><span><strong>{child.id_kontrak}</strong> · {child.nama_kontrak}</span><span className="text-muted-foreground">{child.nomor_kontrak}</span></Link>)}</div></CardContent></Card>}

    <Modal open={editOpen} onClose={() => !saving && setEditOpen(false)} title="Ubah kontrak Retail" description="Perubahan hanya dapat dilakukan sebelum Kasir PILT mencatat pembayaran dimuka." size="xl" bodyClassName="space-y-5" footer={<><Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>Batal</Button><Button onClick={() => void updateContract()} disabled={saving}>{saving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />} Simpan perubahan</Button></>}>
      <RetailContractFields job={job} form={form} onChange={setForm} references={references} referenceLoading={referencesLoading} disabled={locked} />
      {saveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{saveError}</p>}
    </Modal>
  </section>;
}
