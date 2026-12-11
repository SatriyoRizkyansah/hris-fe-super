"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Download, ExternalLink, FileImage, FileText, LoaderCircle, Pencil, Plus, Printer, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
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

function contractBody(form: ContractForm) {
  return {
    ...(form.retail_job_id ? { retail_job_id: form.retail_job_id } : {}),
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
  disabled = false,
}: {
  job: Row;
  form: ContractForm;
  onChange: (next: ContractForm) => void;
  references: Row[];
  referenceLoading: boolean;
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
        <Field label="Bagian penagihan"><Input maxLength={200} value={form.bagian_penagihan} onChange={(event) => onChange({ ...form, bagian_penagihan: event.target.value })} placeholder="Nama pihak atau bagian yang menerima tagihan" disabled={disabled} /></Field>
        <Field label="Nomor kontrak *"><Input maxLength={150} value={form.nomor_kontrak} onChange={(event) => onChange({ ...form, nomor_kontrak: event.target.value })} placeholder="Nomor pada dokumen kontrak" disabled={disabled} /></Field>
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

export function RetailContractListPage() {
  const router = useRouter();
  const user = useCurrentUser();
  const role = user.data?.role?.toLowerCase() ?? "";
  const canCreate = role === "superadmin" || role === "pilt";
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [candidates, setCandidates] = useState<Row[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [references, setReferences] = useState<Row[]>([]);
  const [referencesLoading, setReferencesLoading] = useState(false);
  const [form, setForm] = useState<ContractForm>(freshForm());
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedJob = candidates.find((job) => String(job.id) === selectedJobId) ?? null;
  const loadRows = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) params.set("query", search.trim());
      const result = unwrapContractList(await requestHrisApi(`/api/retail/kontrak?${params.toString()}`));
      setRows(result.rows);
      setTotal(Number(result.pagination?.total_datas ?? result.rows.length));
    } catch (cause) {
      setLoadError(apiErrorMessage(cause, "Daftar kontrak Retail belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, [limit, page, search]);

  useEffect(() => { void loadRows(); }, [loadRows]);

  useEffect(() => {
    if (!canCreate || user.isLoading) return;
    let active = true;
    setCandidatesLoading(true);
    requestHrisApi("/api/retail/kontrak/calon")
      .then((value) => { if (active) setCandidates(unwrapRows(value)); })
      .catch(() => { if (active) setCandidates([]); })
      .finally(() => { if (active) setCandidatesLoading(false); });
    return () => { active = false; };
  }, [canCreate, user.isLoading]);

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

  async function openCreate() {
    setModalOpen(true);
    setSaveError("");
    setSelectedJobId("");
    setReferences([]);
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

  function chooseJob(id: string) {
    setSelectedJobId(id);
    const candidate = candidates.find((job) => String(job.id) === id);
    setForm((current) => ({ ...current, retail_job_id: id, nama_kontrak: String(candidate?.nama_pekerjaan ?? "") }));
  }

  async function submitContract() {
    if (!selectedJob || !form.nama_kontrak.trim() || !form.nomor_kontrak.trim() || !form.tanggal_kontrak || !form.mulai_kontrak || !form.berakhir_kontrak) {
      setSaveError("Pilih KJL, lalu lengkapi nama, nomor, tanggal, dan masa kontrak.");
      return;
    }
    if (form.mata_uang_kontrak === "USD" && (!Number(form.kurs_kontrak) || Number(form.kurs_kontrak) <= 0)) {
      setSaveError("Kurs IDR per USD wajib lebih besar dari nol.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const response = await requestHrisApi<any>("/api/retail/kontrak", { method: "POST", body: JSON.stringify(contractBody(form)) });
      const contract = unwrapData(response);
      const id = String(contract?.id ?? "");
      setModalOpen(false);
      if (id) router.push(`/dashboard/kontrak-retail/${id}`);
      else await loadRows();
    } catch (cause) {
      setSaveError(apiErrorMessage(cause, "Kontrak Retail belum dapat disimpan."));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { key: "kontrak", header: "KONTRAK", className: "min-w-[16rem]", render: (row: Row) => <div><p className="font-semibold">{row.nama_kontrak}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.id_kontrak} · {row.nomor_kontrak}</p><p className="mt-0.5 text-xs text-muted-foreground">{CONTRACT_TYPES.find((type) => type.value === row.jenis_kontrak)?.label ?? row.jenis_kontrak}</p></div> },
    { key: "job", header: "KJL / KLIEN", className: "min-w-[16rem]", render: (row: Row) => <div><p className="font-medium">{row.retail_job?.nomor_job ?? "Job Retail"} · {row.retail_job?.nama_pekerjaan ?? "Pekerjaan"}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.nama_pelanggan_snapshot}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.unit_host?.nama_unit ?? row.retail_job?.unit_pelaksana?.nama_unit ?? "Unit belum tercatat"}</p></div> },
    { key: "nilai", header: "MASA & NILAI", className: "min-w-[13rem]", render: (row: Row) => <div><p className="font-semibold tabular-nums">{money(row.nilai_kontrak_valas ?? row.nilai_kontrak_idr, row.mata_uang === "USD" ? "USD" : "IDR")}</p><p className="mt-0.5 text-xs text-muted-foreground">{dateLabel(row.tanggal_mulai)} – {dateLabel(row.tanggal_selesai)}</p><p className="mt-0.5 text-xs text-muted-foreground">Uang muka wajib · tanpa termin{row.mata_uang === "USD" ? ` · setara ${formatRupiah(row.nilai_kontrak_idr)}` : ""}</p></div> },
    { key: "status", header: "PROGRES", className: "min-w-[12rem]", render: (row: Row) => {
      const payments: Row[] = row.retail_job?.pembayaran_dimuka ?? [];
      const paid = payments.reduce((sum, payment) => sum + Number(payment.nominal_bruto ?? 0), 0);
      const invoiceStatus = String(row.retail_job?.invoice?.status ?? "");
      const isPaid = invoiceStatus === "LUNAS" || paid > 0;
      return <div className="space-y-1.5"><StatusBadge status={invoiceStatus === "LUNAS" ? "ok" : isPaid ? "warn" : "neutral"}>{invoiceStatus === "LUNAS" ? "Invoice lunas" : isPaid ? "Uang muka tercatat" : "Menunggu uang muka"}</StatusBadge><p className="text-xs text-muted-foreground">{row.retail_job?.status?.replaceAll("_", " ") ?? "KJL disetujui"}</p></div>;
    } },
    { key: "aksi", header: "AKSI", className: "min-w-[9rem]", render: (row: Row) => <Link href={`/dashboard/kontrak-retail/${row.id}`}><Button size="sm" variant="outline">Detail <ArrowUpRight size={14} /></Button></Link> },
  ];

  const candidateOptions = useMemo(() => [
    { value: "", label: candidatesLoading ? "Memuat daftar KJL" : "Pilih KJL yang disetujui" },
    ...candidates.map((job) => ({ value: String(job.id), label: `${job.nomor_job} · ${job.nama_pekerjaan ?? "Pekerjaan"} · ${job.client?.nama ?? job.nama_pelanggan}`, badges: [formatRupiah(job.nilai_layanan), job.unit_pelaksana?.kode_dpm ?? ""] })),
  ], [candidates, candidatesLoading]);

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Modul Retail · Administrasi kontrak</p><h1 className="mt-1 text-2xl font-bold">Kontrak Retail</h1><p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Buat kontrak dari KJL yang disetujui Ketua Kelompok, kelola referensi kontrak induk, dan cetak dalam Bahasa Indonesia atau Inggris.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/dashboard/retail"><Button variant="outline"><ArrowLeft size={15} /> Kembali ke Retail</Button></Link><Button variant="outline" onClick={() => void loadRows()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat ulang</Button>{canCreate && <Button onClick={() => void openCreate()}><Plus size={15} /> Buat kontrak</Button>}</div>
    </header>

    <div className="grid gap-3 sm:grid-cols-3">
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">Kontrak ditampilkan</p><p className="mt-2 text-2xl font-semibold tabular-nums">{total}</p></CardContent></Card>
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">KJL siap dikontrakkan</p><p className="mt-2 text-2xl font-semibold tabular-nums">{candidates.length}</p></CardContent></Card>
      <Card><CardContent className="!p-5"><p className="text-xs text-muted-foreground">Ketentuan Retail</p><p className="mt-2 text-base font-semibold">Bayar di muka · tanpa termin</p></CardContent></Card>
    </div>

    <Card><CardContent className="!space-y-4 !p-5 sm:!p-6">
      <div><h2 className="font-semibold">Daftar kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Setiap kontrak terhubung ke satu KJL Retail. Kontrak payung dapat dirujuk oleh kontrak turunan untuk klien yang sama.</p></div>
      {loadError ? <EmptyData label={loadError} action={<Button variant="outline" size="sm" onClick={() => void loadRows()}>Coba lagi</Button>} /> : <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row, index) => String(row.id ?? index)}
        remoteSearch
        searchValue={search}
        searchPlaceholder="Cari ID/nomor kontrak, nomor Job, nama pekerjaan, atau klien..."
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        emptyMessage={loading ? "Memuat daftar kontrak Retail..." : "Belum ada kontrak Retail."}
        pagination={{ page, pageSize: limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), onPageChange: setPage, onPageSizeChange: (value) => { setLimit(value); setPage(1); } }}
      />}
    </CardContent></Card>

    <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Buat kontrak Retail" description="Pilih KJL yang sudah disetujui, lalu lengkapi identitas dan masa kontrak. Pembayaran harus lunas di muka sebelum pekerjaan teknis dimulai." size="xl" bodyClassName="space-y-5" footer={<><Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Batal</Button><Button onClick={() => void submitContract()} disabled={saving || !selectedJob || candidatesLoading}>{saving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />} Simpan kontrak</Button></>}>
      <ModalSection title="Pilih KJL yang telah disetujui" description="KJL dengan status disetujui Ketua Kelompok akan muncul di daftar ini.">
        <FilterCombobox options={candidateOptions} value={selectedJobId} onValueChange={chooseJob} label={candidatesLoading ? "Memuat KJL" : "Pilih KJL Retail"} disabled={candidatesLoading || !candidates.length} />
        {selectedJob && <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-2"><p><span className="text-muted-foreground">Klien</span><br /><strong>{selectedJob.client?.nama ?? selectedJob.nama_pelanggan}</strong></p><p><span className="text-muted-foreground">DPM/Unit pelaksana</span><br /><strong>{selectedJob.unit_pelaksana?.nama_unit ?? "Belum tercatat"}</strong></p><p><span className="text-muted-foreground">Keluaran Job</span><br /><strong>{selectedJob.jenis_bukti_hasil ?? "Belum ditentukan"}</strong></p><p><span className="text-muted-foreground">Nilai setelah diskon</span><br /><strong>{formatRupiah(selectedJob.nilai_layanan)}</strong></p></div>}
      </ModalSection>
      {selectedJob && <RetailContractFields job={selectedJob} form={form} onChange={setForm} references={references} referenceLoading={referencesLoading} />}
      {saveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{saveError}</p>}
      {!candidatesLoading && !candidates.length && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada KJL Retail disetujui yang belum memiliki kontrak.</p>}
    </Modal>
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
  if (error && !contract) return <section className="hris-page space-y-4 p-6"><EmptyData label={error} action={<Button variant="outline" onClick={() => void load()}>Coba lagi</Button>} /><Link href="/dashboard/kontrak-retail"><Button variant="outline"><ArrowLeft size={15} /> Daftar kontrak</Button></Link></section>;
  if (!contract) return null;

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4 !p-6 sm:!p-7">
      <div><Link href="/dashboard/kontrak-retail" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} /> Semua kontrak Retail</Link><p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">{contract.id_kontrak} · {CONTRACT_TYPES.find((type) => type.value === contract.jenis_kontrak)?.label ?? contract.jenis_kontrak}</p><h1 className="mt-1 text-2xl font-bold">{contract.nama_kontrak}</h1><p className="mt-2 text-sm text-muted-foreground">{contract.nomor_kontrak} · {contract.nama_pelanggan_snapshot}</p></div>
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

    {contract.kontrak_turunan?.length > 0 && <Card><CardContent className="!space-y-4 !p-5 sm:!p-6"><div><h2 className="font-semibold">Kontrak turunan</h2><p className="mt-1 text-sm text-muted-foreground">Kontrak kecil yang mengacu pada kontrak induk ini.</p></div><div className="divide-y rounded-lg border">{contract.kontrak_turunan.map((child: Row) => <Link key={child.id} href={`/dashboard/kontrak-retail/${child.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm hover:bg-muted/40"><span><strong>{child.id_kontrak}</strong> · {child.nama_kontrak}</span><span className="text-muted-foreground">{child.nomor_kontrak}</span></Link>)}</div></CardContent></Card>}

    <Modal open={editOpen} onClose={() => !saving && setEditOpen(false)} title="Ubah kontrak Retail" description="Perubahan hanya dapat dilakukan sebelum Kasir PILT mencatat pembayaran dimuka." size="xl" bodyClassName="space-y-5" footer={<><Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>Batal</Button><Button onClick={() => void updateContract()} disabled={saving}>{saving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />} Simpan perubahan</Button></>}>
      <RetailContractFields job={job} form={form} onChange={setForm} references={references} referenceLoading={referencesLoading} disabled={locked} />
      {saveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{saveError}</p>}
    </Modal>
  </section>;
}
