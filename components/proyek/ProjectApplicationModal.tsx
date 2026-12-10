"use client";

import { useEffect, type Dispatch, type SetStateAction } from "react";
import Link from "next/link";
import { ExternalLink, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal } from "@/components/modal/Modal";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { ProjectClientField } from "@/components/proyek/ProjectClientField";
import { formatRupiah } from "@/lib/hris/format";
import type { JobDraft, JobMetadataField, ProjectForm, RoDraft, TerminDraft } from "@/components/proyek/project-form.types";
import { JobWorkflowFields } from "@/components/pengujian/JobWorkflowFields";
import { kategoriJobOptions } from "@/lib/pengujian/job-workflow";

type Option = { value: string; label: string };
type MoneyKey = "nilai_kontrak" | "total_direct_cost" | "total_margin";
type Props = {
  open: boolean;
  closeModal: () => void;
  mode?: "create" | "revision";
  piltInitiation?: boolean;
  revisionNote?: string;
  currentSk?: string | null;
  currentRab?: string | null;
  form: ProjectForm;
  setForm: Dispatch<SetStateAction<ProjectForm>>;
  contractDatesRequired: boolean;
  editingDraftId: string | null;
  nomorOrderPreview?: string;
  identity: { role: string | null };
  currentUnit?: { kode_unit?: string; nama_unit?: string };
  unitComboboxOptions: Option[];
  unitPengusulId: string;
  changeLeadUnit: (unitId: string) => void;
  availableCollaboratorOptions: Option[];
  addCollaborator: (unitId: string) => void;
  unitKolaborasiIds: string[];
  assignedRoUnitIds: Set<string>;
  normalizeUnitId: (value: unknown) => string;
  removeCollaborator: (unitId: string) => void;
  numeric: (key: MoneyKey) => number;
  contractOk: boolean;
  jobs: JobDraft[];
  addJob: () => void;
  removeJob: (jobKey: string) => void;
  updateJob: (jobKey: string, field: JobMetadataField, value: string) => void;
  updateRo: (roKey: string, field: keyof RoDraft, value: string) => void;
  addRo: (jobKey: string) => void;
  removeRo: (roKey: string) => void;
  addRoCollaborator: (roKey: string, unitId: string) => void;
  removeRoCollaborator: (roKey: string, unitId: string) => void;
  roUnitComboboxOptions: Option[];
  makComboboxOptions: Option[];
  makNameById: Record<string, string>;
  roTotal: number;
  terms: TerminDraft[];
  setTerms: Dispatch<SetStateAction<TerminDraft[]>>;
  addTerm: () => void;
  updateTerm: (termKey: string, value: string) => void;
  termsTotal: number;
  sk: File | null;
  setSk: (file: File | null) => void;
  rab: File | null;
  setRab: (file: File | null) => void;
  formError: string;
  saveDraft?: () => void;
  submit: () => void;
  submitting: boolean;
};

function MoneyField({ label, value, onChange, required = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}{required ? " *" : ""}</span>
      <MoneyInput aria-label={label} value={value} onValueChange={onChange} />
    </label>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}{required ? " *" : ""}</span>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function ProjectApplicationModal(props: Props) {
  const {
    open, closeModal, form, setForm, contractDatesRequired, editingDraftId, nomorOrderPreview,
    mode = "create", piltInitiation = false, revisionNote, currentSk, currentRab,
    identity, currentUnit, unitComboboxOptions, unitPengusulId, changeLeadUnit,
    availableCollaboratorOptions, addCollaborator, unitKolaborasiIds, assignedRoUnitIds,
    normalizeUnitId, removeCollaborator, numeric, contractOk, jobs, addJob, removeJob,
    updateJob, updateRo, addRo, removeRo, addRoCollaborator, removeRoCollaborator,
    roUnitComboboxOptions, makComboboxOptions, makNameById, roTotal, terms,
    setTerms, addTerm, updateTerm, termsTotal, sk, setSk, rab, setRab, formError, saveDraft,
    submit, submitting,
  } = props;
  const harusBayarDimuka = !piltInitiation && numeric("nilai_kontrak") <= 50_000_000;
  useEffect(() => {
    if (!open || !harusBayarDimuka) return;
    if (terms.length === 1 && Number(terms[0]?.persentaseText) === 100) return;
    setTerms((rows) => [{ ...(rows[0] ?? { key: "termin-bayar-dimuka" }), nomor_termin: 1, persentase: 100, persentaseText: "100" }]);
  }, [harusBayarDimuka, open, setTerms, terms]);
  function ubahNilaiKontrak(value: string) {
    setForm((current) => ({ ...current, nilai_kontrak: value }));
    if (Number(value) <= 50_000_000) {
      setTerms((rows) => [{ ...(rows[0] ?? { key: `termin-awal-${Date.now()}` }), nomor_termin: 1, persentase: 100, persentaseText: "100" }]);
    }
  }
  return (
    <Modal
        open={open}
        onClose={closeModal}
        title={mode === "revision" ? "Perbaiki Pengajuan Proyek" : piltInitiation ? "Inisiasi Proyek melalui PILT" : "Ajukan Proyek"}
        description={mode === "revision" ? "Perbarui informasi proyek, unit, Job/RO, anggaran, termin, dan dokumen. Setelah dikirim ulang, pengajuan kembali ke pemeriksaan Koordinator Layanan dan menjalani urutan persetujuan dari awal." : piltInitiation ? "PILT mencatat order dan memilih satu DPM utama. Setelah draft dibuat, DPM utama dapat menambahkan DPM kolaborator." : undefined}
        size={mode === "revision" ? "xl" : "md"}
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Batal
            </Button>
            {mode === "create" && (
              <Button variant="outline" onClick={saveDraft}>
                Simpan Draft
              </Button>
            )}
            <Button disabled={submitting} onClick={submit}>
              {submitting && <LoaderCircle className="animate-spin" size={16} />} {mode === "revision" ? "Ajukan Ulang" : piltInitiation ? "Buat Draft Proyek" : "Simpan Pengajuan"}
            </Button>
          </>
        }
      >
        {mode === "create" ? <div className="space-y-3">
          <Alert>
            <AlertTitle>{piltInitiation ? "Tahap inisiasi PILT" : "Tahapan persetujuan"}</AlertTitle>
            <AlertDescription>{piltInitiation ? "PILT mencatat nomor order dan data klien, lalu memilih satu DPM utama. DPM utama melengkapi informasi proyek, Job, dan RO setelah draft dibuat." : "Pengajuan → pemeriksaan Koordinator Layanan → rapat dan unggah notulen → validasi Bagian Umum → persetujuan Pimpinan. RO aktif setelah disetujui Pimpinan."}</AlertDescription>
          </Alert>
          <p className="text-xs text-muted-foreground">Perubahan otomatis disimpan sebagai draft saat modal ditutup.</p>
          {editingDraftId && (
            <Alert>
              <AlertTitle>Draft tersimpan di browser ini</AlertTitle>
              <AlertDescription>{piltInitiation ? "Draft tersimpan hanya di browser ini dan tidak tersedia di profil atau perangkat lain." : "Draft tidak tersedia di browser, profil, atau perangkat lain. Berkas Kontrak Proyek dan RAB harus dipilih kembali sebelum pengajuan."}</AlertDescription>
            </Alert>
          )}
        </div> : <Alert className="border-amber-200 bg-amber-50 text-amber-950">
          <AlertTitle>Catatan pemeriksa</AlertTitle>
          <AlertDescription className="whitespace-pre-wrap">{revisionNote || "Pemeriksa meminta perbaikan pada pengajuan ini."}</AlertDescription>
        </Alert>}
        {!piltInitiation && <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">RO awal dan rencana termin wajib seimbang sebelum proyek dikirim.</div>}
        {piltInitiation ? (
          <section className="space-y-4 rounded-lg border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Informasi order</h2>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-muted-foreground">Nomor order disiapkan saat form dibuka. DPM utama melengkapi data proyek dan alokasi setelah draft dibuat.</p>
              </div>
              <Link href="/dashboard/client" target="_blank" rel="noreferrer" className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-md border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                Master klien <ExternalLink size={13} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid items-start gap-x-5 gap-y-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                <span>Nomor Order</span>
                <Input value={nomorOrderPreview ?? ""} readOnly className="bg-muted/30 font-mono" placeholder="Menyiapkan preview nomor order..." />
                <span className="text-xs font-normal text-muted-foreground">Format tahunan YYYYNNNN. Nomor dikunci saat draft dibuat.</span>
              </label>
              <ProjectClientField
                clientId={form.client_id}
                name={form.nama_client}
                required
                onSelect={(client) => setForm((current) => ({ ...current, client_id: client?.id ?? "", nama_client: client?.nama ?? "" }))}
              />
            </div>
          </section>
        ) : (
          <section className="space-y-4 rounded-lg border p-4">
            <div>
              <h2 className="text-sm font-semibold">Informasi proyek</h2>
              <p className="mt-1 text-xs text-muted-foreground">Identitas dan penanggung jawab proyek.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              <span>Nomor kontrak</span>
              <Input
                value={form.no_kontrak}
                readOnly
                placeholder="Menyiapkan nomor kontrak..."
                className="bg-muted/30 font-mono"
                aria-label="Nomor kontrak otomatis"
              />
              <span className="text-xs font-normal text-muted-foreground">Dibuat otomatis dan dikunci untuk proyek ini.</span>
            </label>
            <Field label="Tahun fiscal" type="number" required value={form.tahun_fiscal} onChange={(value) => setForm((current) => ({ ...current, tahun_fiscal: value }))} />
            <Field label="Nama proyek" required value={form.nama_proyek} onChange={(value) => setForm((current) => ({ ...current, nama_proyek: value }))} />
            <ProjectClientField
              clientId={form.client_id}
              name={form.nama_client}
              onSelect={(client) => setForm((current) => ({ ...current, client_id: client?.id ?? "", nama_client: client?.nama ?? "" }))}
            />
            <label className="grid gap-1.5 text-sm font-medium">
              <span>Sumber pendanaan</span>
              <Input value="BLU" readOnly className="bg-muted/30" aria-label="Sumber pendanaan BLU" />
            </label>
            <Field label="PJ 1" value={form.pj_1} onChange={(value) => setForm((current) => ({ ...current, pj_1: value }))} />
            <Field label="PJ 2" value={form.pj_2} onChange={(value) => setForm((current) => ({ ...current, pj_2: value }))} />
            <Field label="Mulai Kontrak" type="date" required={contractDatesRequired} value={form.mulai_kontrak} onChange={(value) => setForm((current) => ({ ...current, mulai_kontrak: value }))} />
            <Field label="Berakhir Kontrak" type="date" required={contractDatesRequired} value={form.berakhir_kontrak} onChange={(value) => setForm((current) => ({ ...current, berakhir_kontrak: value }))} />
            </div>
            <p className="text-xs text-muted-foreground">Periode kontrak ini berlaku untuk seluruh RO. Wajib diisi jika detail administrasi RO dilengkapi sekarang.</p>
          </section>
        )}
        <section className="min-w-0 space-y-3 rounded-lg border p-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">Unit terlibat</h2>
              <p className="max-w-3xl text-xs leading-5 text-muted-foreground">Pilih DPM utama yang akan mengisi data proyek dan alokasi. DPM utama dapat menambahkan unit kolaborator setelah draft dibuat.</p>
          </div>
          <div className={`grid min-w-0 items-start gap-4 ${piltInitiation ? "md:grid-cols-1" : "md:grid-cols-2"}`}>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              <span>{piltInitiation ? "DPM utama proyek *" : "Unit pengusul *"}</span>
              {identity.role === "superadmin" || piltInitiation ? (
                <FilterCombobox options={unitComboboxOptions} value={unitPengusulId} onValueChange={changeLeadUnit} label={piltInitiation ? "Pilih DPM utama" : "Pilih unit pengusul"} />
              ) : (
                <div title={[currentUnit?.kode_unit, currentUnit?.nama_unit].filter(Boolean).join(" — ")} className="flex h-10 min-w-0 items-center overflow-hidden rounded-lg border bg-muted/30 px-3 text-sm font-normal text-muted-foreground">
                  <span className="min-w-0 truncate">{[currentUnit?.kode_unit, currentUnit?.nama_unit].filter(Boolean).join(" · ") || "Unit akun belum tersedia"}</span>
                </div>
              )}
            </label>
            {!piltInitiation && <div className="grid min-w-0 gap-1.5 text-sm font-medium">
              <span>{piltInitiation ? "Tambah DPM yang terlibat" : "Tambah unit kolaborator"}</span>
              <FilterCombobox options={availableCollaboratorOptions} value="" onValueChange={addCollaborator} label={piltInitiation ? "Pilih DPM untuk ditambahkan" : "Pilih unit untuk ditambahkan"} />
              <span className="text-xs font-normal leading-4 text-muted-foreground">Unit yang dipilih langsung masuk ke daftar.</span>
            </div>}
          </div>
          {piltInitiation && unitPengusulId && (
            <div className="rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              DPM utama: <strong className="text-foreground">{unitComboboxOptions.find((option) => option.value === unitPengusulId)?.label ?? "Unit terpilih"}</strong>
            </div>
          )}
          {!piltInitiation && (unitPengusulId || unitKolaborasiIds.length > 0) && (
            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span>Unit pada proyek</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px]">{unitKolaborasiIds.length + Number(Boolean(unitPengusulId))}</span>
              </div>
              <div className="flex min-w-0 flex-wrap gap-2">
                {unitPengusulId && (() => {
                  const unitLabel = unitComboboxOptions.find((option) => option.value === unitPengusulId)?.label ?? "Unit pengusul";
                  return (
                    <div title={unitLabel} className="inline-flex min-h-9 min-w-0 max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-xs">
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 font-semibold text-primary">{piltInitiation ? "DPM utama" : "Pengusul"}</span>
                      <span className="max-w-[min(60vw,32rem)] truncate text-foreground">{unitLabel}</span>
                    </div>
                  );
                })()}
                {unitKolaborasiIds.map((unitId) => {
                  const unitLabel = unitComboboxOptions.find((option) => option.value === unitId)?.label ?? "Unit kolaborator";
                  return (
                    <div key={unitId} title={unitLabel} className="inline-flex min-h-9 min-w-0 max-w-full items-center gap-2 rounded-full border bg-background px-2.5 py-1.5 text-xs">
                      <span className="shrink-0 rounded-full bg-muted px-2 py-1 font-medium text-muted-foreground">{piltInitiation ? "DPM terlibat" : "Kolaborator"}</span>
                      <span className="max-w-[min(52vw,28rem)] truncate">{unitLabel}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${assignedRoUnitIds.has(normalizeUnitId(unitId)) ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {assignedRoUnitIds.has(normalizeUnitId(unitId)) ? "Ada di RO" : "Belum di RO"}
                      </span>
                      <button type="button" aria-label={`Hapus ${unitLabel}`} onClick={() => removeCollaborator(unitId)} className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X size={13} /></button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {!unitPengusulId && <p className="text-xs text-amber-700">Pilih DPM utama sebelum order dibuat.</p>}
        </section>
        {!piltInitiation && <section className="space-y-4 rounded-lg border p-4">
          <div>
            <h2 className="text-sm font-semibold">Nilai proyek</h2>
            <p className="mt-1 text-xs text-muted-foreground">Pastikan nilai kontrak sama dengan direct cost dan margin.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <MoneyField label="Nilai kontrak" required value={form.nilai_kontrak} onChange={ubahNilaiKontrak} />
            <MoneyField label="Total direct cost" required value={form.total_direct_cost} onChange={(value) => setForm((current) => ({ ...current, total_direct_cost: value }))} />
            <MoneyField label="Total margin" required value={form.total_margin} onChange={(value) => setForm((current) => ({ ...current, total_margin: value }))} />
          </div>
          <p className={`rounded-md px-3 py-2 text-xs ${contractOk ? "bg-emerald-50 text-emerald-700" : "bg-destructive/10 text-destructive"}`}>
            Kontrak {formatRupiah(numeric("nilai_kontrak"))} = direct cost {formatRupiah(numeric("total_direct_cost"))} + margin {formatRupiah(numeric("total_margin"))}
          </p>
        </section>}
        {!piltInitiation && <section className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Job dan alokasi RO</h2>
              <p className="mt-1 text-xs text-muted-foreground">Nomor Job menjadi induk. Tambahkan beberapa RO di dalam Job yang sama jika anggaran dibagi ke unit berbeda.</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={addJob}>
              <Plus size={14} /> Tambah Job
            </Button>
          </div>
          {jobs.map((job, jobIndex) => {
            const jobRoTotal = job.ros.reduce((total, row) => total + (Number(row.plafonText) || 0), 0);
            return (
              <article key={job.key} className="overflow-hidden rounded-xl border bg-background shadow-sm">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
                  <div>
                    <h3 className="font-semibold">Job {String(jobIndex + 1).padStart(2, "0")}</h3>
                    <p className="text-xs text-muted-foreground">{job.ros.length > 1 ? `Split ke ${job.ros.length} RO · Total ${formatRupiah(jobRoTotal)}` : "Satu Job dapat memuat satu atau beberapa alokasi RO."}</p>
                  </div>
                  {jobs.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeJob(job.key)}>
                      <Trash2 size={14} /> Hapus Job
                    </Button>
                  )}
                </header>
                <div className="space-y-4 p-4">
                  <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                    <span>Nomor Job</span>
                    <Input aria-label="Nomor Job" readOnly value={job.nomor_job ?? "Menyiapkan nomor..."} className="max-w-xl cursor-not-allowed bg-muted/40 font-mono" />
                    <span className="text-xs font-normal text-muted-foreground">Dibuat otomatis saat form dibuka dan tidak dapat diubah.</span>
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nama Job *" required value={job.nama_job} onChange={(value) => updateJob(job.key, "nama_job", value)} />
                    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                      <span>Kategori Job *</span>
                      <select className="h-9 rounded-md border bg-background px-3 text-sm font-normal" value={job.kategori_job} onChange={(event) => updateJob(job.key, "kategori_job", event.target.value)}>
                        <option value="">Pilih kategori</option>
                        {kategoriJobOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                    </label>
                  </div>
                  <JobWorkflowFields
                    category={job.kategori_job}
                    sample={job.ada_sampel}
                    output={job.jenis_bukti_hasil}
                    onSampleChange={(value) => updateJob(job.key, "ada_sampel", value == null ? "" : String(value))}
                    onOutputChange={(value) => updateJob(job.key, "jenis_bukti_hasil", value ?? "")}
                  />
                  <div className="space-y-3">
                    {job.ros.map((row, rowIndex) => {
                      const availableRoCollaborators = roUnitComboboxOptions.filter((option) => option.value !== row.id_unit_koordinator && !(row.unit_kolaborasi_ids ?? []).includes(option.value));
                      return (
                        <article key={row.key} className="overflow-hidden rounded-lg border">
                          <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-3 py-2">
                            <div>
                              <h4 className="text-sm font-semibold">RO {String(rowIndex + 1).padStart(2, "0")}{row.mak_id && makNameById[row.mak_id] ? ` · ${makNameById[row.mak_id]}` : ""}</h4>
                              <p className="text-xs text-muted-foreground">{row.detailMode === "detail" ? "PJ RO diisi sekarang" : "PJ RO dilengkapi nanti"}</p>
                            </div>
                            {job.ros.length > 1 && <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeRo(row.key)}><Trash2 size={14} /> Hapus RO</Button>}
                          </header>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 border-b bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                            <span>Job: <strong className="text-foreground">{job.nama_job || "Belum diisi"}</strong></span>
                            <span>Kategori: <strong className="text-foreground">{job.kategori_job || "Belum dipilih"}</strong></span>
                            {job.nomor_job ? <span>No. Job: <strong className="text-foreground">{job.nomor_job}</strong></span> : null}
                          </div>
                          <div className="grid gap-4 p-3 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                                <span>MAK *</span>
                                <FilterCombobox options={makComboboxOptions} value={row.mak_id} onValueChange={(value) => updateRo(row.key, "mak_id", value)} label="Pilih MAK" />
                                <span className="text-xs font-normal text-muted-foreground">Nama RO mengikuti nama MAK yang dipilih.</span>
                              </label>
                            </div>
                            <MoneyField label="Plafon" required value={row.plafonText} onChange={(value) => updateRo(row.key, "plafonText", value)} />
                            <fieldset className="grid gap-2 sm:col-span-2">
                              <legend className="text-sm font-medium">Detail administrasi RO</legend>
                              <div className="grid gap-2 sm:grid-cols-2">
                                <label className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm ${row.detailMode === "detail" ? "border-primary bg-primary/5" : ""}`}>
                                  <input type="radio" name={`ro-detail-${row.key}`} checked={row.detailMode === "detail"} onChange={() => updateRo(row.key, "detailMode", "detail")} className="mt-1 accent-primary" />
                                  <span><strong className="block">Isi sekarang</strong><span className="text-xs text-muted-foreground">Isi PJ khusus untuk RO ini. Periode SK diatur di informasi proyek.</span></span>
                                </label>
                                <label className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm ${row.detailMode === "later" ? "border-primary bg-primary/5" : ""}`}>
                                  <input type="radio" name={`ro-detail-${row.key}`} checked={row.detailMode === "later"} onChange={() => updateRo(row.key, "detailMode", "later")} className="mt-1 accent-primary" />
                                  <span><strong className="block">Lengkapi nanti</strong><span className="text-xs text-muted-foreground">PJ RO dapat dilengkapi setelah proyek disetujui.</span></span>
                                </label>
                              </div>
                            </fieldset>
                            {row.detailMode === "detail" && (
                              <>
                                <div className="sm:col-span-2">
                                  <Field label="Penanggung jawab RO" required value={row.pj} onChange={(value) => updateRo(row.key, "pj", value)} />
                                </div>
                              </>
                            )}
                            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                              <span>Unit pemilik RO *</span>
                              <FilterCombobox options={roUnitComboboxOptions} value={row.id_unit_koordinator} onValueChange={(value) => updateRo(row.key, "id_unit_koordinator", value)} label="Pilih unit pemilik RO" />
                            </label>
                            <div className="grid min-w-0 content-start gap-1.5 text-sm font-medium sm:col-span-2">
                              <span>Unit kolaborasi RO</span>
                              {availableRoCollaborators.length ? (
                                <FilterCombobox options={availableRoCollaborators} value="" onValueChange={(value) => addRoCollaborator(row.key, value)} label="Pilih unit untuk langsung ditambahkan ke RO ini" />
                              ) : <p className="flex h-10 items-center rounded-md border border-dashed px-3 text-xs font-normal text-muted-foreground">Tidak ada unit lain untuk dipilih.</p>}
                              {(row.unit_kolaborasi_ids ?? []).length ? (
                                <div className="grid gap-1.5 pt-1">
                                  {(row.unit_kolaborasi_ids ?? []).map((unitId) => (
                                    <div key={unitId} title={unitComboboxOptions.find((option) => option.value === unitId)?.label ?? "Unit kolaborator"} className="flex min-h-9 min-w-0 items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs font-normal">
                                      <span className="min-w-0 flex-1 truncate text-foreground">{unitComboboxOptions.find((option) => option.value === unitId)?.label ?? "Unit kolaborator"}</span>
                                      <button type="button" aria-label="Hapus unit kolaborasi" onClick={() => removeRoCollaborator(row.key, unitId)} className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X size={12} /></button>
                                    </div>
                                  ))}
                                </div>
                              ) : <span className="text-xs font-normal text-muted-foreground">Opsional. Gunakan untuk unit yang ikut terlibat dalam RO ini.</span>}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <p className="text-xs text-muted-foreground">Total alokasi Job: <strong className="text-foreground">{formatRupiah(jobRoTotal)}</strong></p>
                    <Button type="button" size="sm" variant="outline" onClick={() => addRo(job.key)}><Plus size={14} /> Tambah RO split</Button>
                  </div>
                </div>
              </article>
            );
          })}
          <p className={roTotal === numeric("total_direct_cost") ? "text-sm text-emerald-700" : "text-sm text-destructive"}>Total plafon RO: {formatRupiah(roTotal)}. Harus sama dengan direct cost.</p>
        </section>}
        {!piltInitiation && <section className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Rencana termin</h2>
              <p className="mt-1 text-xs text-muted-foreground">{harusBayarDimuka ? "Nilai sampai Rp50 juta wajib ditagih 100% di muka dan harus lunas sebelum pekerjaan teknis dimulai." : "Nilai di atas Rp50 juta dapat ditagih sekaligus atau dibagi ke beberapa termin."}</p>
            </div>
            {!harusBayarDimuka && <Button type="button" size="sm" variant="outline" onClick={addTerm}><Plus size={14} /> Tambah Termin</Button>}
          </div>
          {terms.map((term, index) => (
            <div key={term.key} className="grid items-end gap-3 rounded-md bg-muted/30 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              <p className="pb-2 text-sm font-medium">Termin {String(index + 1).padStart(2, "0")}</p>
              <div>
                <Field label="Persentase (%)" type="number" required value={harusBayarDimuka ? "100" : term.persentaseText} onChange={(value) => updateTerm(term.key, value)} />
                <p className="mt-1 text-xs text-muted-foreground">{formatRupiah((numeric("nilai_kontrak") * (Number(term.persentaseText) || 0)) / 100)}</p>
              </div>
              {!harusBayarDimuka && terms.length > 1 && (
                <Button type="button" variant="destructive" size="sm" onClick={() => setTerms((rows) => rows.filter((item) => item.key !== term.key))}>
                  <Trash2 size={14} />
                </Button>
              )}
            </div>
          ))}
          <p className={termsTotal === 100 ? "text-sm text-emerald-700" : "text-sm text-destructive"}>Total termin: {termsTotal}% / 100%.</p>
        </section>}
        {!piltInitiation && <section className="space-y-4 rounded-lg border p-4">
          <div>
            <h2 className="text-sm font-semibold">Dokumen pendukung</h2>
            <p className="mt-1 text-xs text-muted-foreground">Unggah dokumen opsional untuk melengkapi pengajuan.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <DocumentUploadField label="Kontrak Proyek" accept=".pdf" value={sk} onChange={setSk} currentFile={mode === "revision" ? currentSk : null} />
            <DocumentUploadField label="RAB Proyek" accept=".pdf,.xls,.xlsx" value={rab} onChange={setRab} currentFile={mode === "revision" ? currentRab : null} />
          </div>
        </section>}
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
    </Modal>
  );
}
