"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, ExternalLink, FileText, LoaderCircle, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal } from "@/components/modal/Modal";
import { ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { apiErrorMessage, requestHrisApi, uploadHrisFile } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { useCurrentUser } from "@/lib/api/hooks";

type Row = Record<string, any>;
type ItemForm = { uraian: string; spesifikasi: string; kuantitas: string; satuan: string; harga_satuan: string };
type CreateForm = { ro_id: string; jenis: "BARANG" | "JASA"; nama_kebutuhan: string; tanggal: string; catatan: string; item_list: ItemForm[] };
type ReferenceForm = { status: string; nomor_ppb_ppj: string; sistem_pengadaan: string; external_id: string; nomor_spk: string; tanggal_spk: string; nilai_spk: string; nama_penyedia: string; catatan: string };

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const blankItem = (): ItemForm => ({ uraian: "", spesifikasi: "", kuantitas: "1", satuan: "", harga_satuan: "0" });
const blankForm = (): CreateForm => ({ ro_id: "", jenis: "BARANG", nama_kebutuhan: "", tanggal: today(), catatan: "", item_list: [blankItem()] });
const statusLabel: Record<string, string> = { TERCATAT: "Tercatat", PROSES_PENGADAAN: "Proses pengadaan", SPK_TERSEDIA: "SPK tersedia", SELESAI: "Selesai", DIBATALKAN: "Dibatalkan" };
const statusTone = (value: string): "ok" | "warn" | "danger" | "neutral" => value === "SELESAI" || value === "SPK_TERSEDIA" ? "ok" : value === "PROSES_PENGADAAN" ? "warn" : value === "DIBATALKAN" ? "danger" : "neutral";
function rowsOf(value: any): Row[] { return Array.isArray(value?.data) ? value.data : Array.isArray(value) ? value : []; }
function money(value: unknown) { return formatRupiah(Number(value ?? 0)); }
function localDate(value?: unknown) { if (!value) return ""; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }

export default function PbjPageClient() {
  const user = useCurrentUser();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateForm>(blankForm);
  const [roList, setRoList] = useState<Row[]>([]);
  const [roLoading, setRoLoading] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  const [reference, setReference] = useState<ReferenceForm | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentPending, setDocumentPending] = useState(false);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) params.set("query", search.trim());
      if (statusFilter !== "__all") params.set("status", statusFilter);
      const response: any = await requestHrisApi(`/api/pbj?${params.toString()}`);
      setRows(rowsOf(response));
      setTotal(Number(response?.pagination?.total_datas ?? 0));
      setTotalPages(Number(response?.pagination?.total_pages ?? 1));
    } catch (cause) {
      setError(apiErrorMessage(cause, "Daftar PBJ gagal dimuat."));
    } finally {
      setLoading(false);
    }
  }, [limit, page, search, statusFilter]);

  useEffect(() => { void loadRows(); }, [loadRows]);
  useEffect(() => {
    if (!createOpen) return;
    let active = true;
    setRoLoading(true);
    requestHrisApi<any>("/api/ro?limit=200&page=1")
      .then((response) => { if (active) setRoList(rowsOf(response)); })
      .catch((cause) => { if (active) setError(apiErrorMessage(cause, "Daftar RO gagal dimuat.")); })
      .finally(() => { if (active) setRoLoading(false); });
    return () => { active = false; };
  }, [createOpen]);

  const estimatedTotal = useMemo(() => form.item_list.reduce((sum, item) => sum + Math.round((Number(item.kuantitas) || 0) * (Number(item.harga_satuan) || 0)), 0), [form.item_list]);
  const selectedRo = roList.find((ro) => String(ro.id) === form.ro_id);
  const roOptions = useMemo(() => roList.map((ro) => {
    const projectName = ro.nama_proyek ?? ro.proyek?.nama_proyek;
    const contractNumber = ro.no_kontrak ?? ro.proyek?.no_kontrak;
    const jobNumber = ro.nomor_job ?? ro.job_proyek?.nomor_job;
    const jobName = ro.nama_job ?? ro.job_proyek?.nama_job;
    const projectLabel = [contractNumber, projectName].filter(Boolean).join(" · ");
    const jobLabel = [jobNumber, jobName].filter(Boolean).join(" · ");
    const unitName = ro.nama_unit_koordinator ?? ro.unit_koordinator?.nama_unit;
    const secondaryContext = [jobLabel && `Job ${jobLabel}`, unitName, ro.kode_mak && `MAK ${ro.kode_mak}`, ro.tahun_fiscal && `TA ${ro.tahun_fiscal}`].filter(Boolean).join(" · ");

    return {
      value: String(ro.id),
      label: projectLabel || ro.nama_ro || ro.kode_ro || "RO tanpa nama",
      badges: [ro.kode_ro || "Kode RO tidak tersedia", secondaryContext].filter(Boolean),
    };
  }), [roList]);
  const activeRole = user.data?.role?.toLowerCase() ?? "";
  const canCreatePbj = activeRole === "superadmin" || ["koordinator", "subkoor"].includes(activeRole);
  const canManageSelected = Boolean(selected && (activeRole === "superadmin" || (["koordinator", "subkoor"].includes(activeRole) && String(selected.dibuat_oleh_id ?? "") === String(user.data?.id ?? ""))));

  async function create() {
    const focusField = (selector: string) => {
      window.setTimeout(() => {
        const field = document.querySelector<HTMLElement>(selector);
        field?.scrollIntoView({ behavior: "smooth", block: "center" });
        field?.focus({ preventScroll: true });
      }, 0);
    };
    if (!form.ro_id) {
      setError("Pilih RO sebagai sumber anggaran PBJ.");
      focusField("[data-pbj-target='ro'] button");
      return;
    }
    if (!form.nama_kebutuhan.trim()) {
      setError("Isi nama atau ringkasan kebutuhan PBJ.");
      focusField("[data-pbj-field='nama-kebutuhan']");
      return;
    }
    if (!form.tanggal) {
      setError("Isi tanggal pencatatan PBJ.");
      focusField("[data-pbj-field='tanggal']");
      return;
    }
    if (!form.item_list.length) {
      setError("Tambahkan minimal satu rincian barang atau jasa.");
      focusField("[data-pbj-target='items'] button");
      return;
    }
    const invalidItemIndex = form.item_list.findIndex((item) => !item.uraian.trim() || !item.satuan.trim() || !Number.isFinite(Number(item.kuantitas)) || Number(item.kuantitas) <= 0);
    if (invalidItemIndex >= 0) {
      const item = form.item_list[invalidItemIndex];
      const missing = [
        !item.uraian.trim() && "uraian",
        (!Number.isFinite(Number(item.kuantitas)) || Number(item.kuantitas) <= 0) && "jumlah lebih dari 0",
        !item.satuan.trim() && "satuan",
      ].filter(Boolean);
      setError(`Lengkapi rincian ${invalidItemIndex + 1}: ${missing.join(", ")}.`);
      const field = !item.uraian.trim() ? "uraian" : (!Number.isFinite(Number(item.kuantitas)) || Number(item.kuantitas) <= 0) ? "kuantitas" : "satuan";
      focusField(`[data-pbj-row='${invalidItemIndex}'] [data-pbj-field='${field}']`);
      return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      await requestHrisApi("/api/pbj", { method: "POST", body: JSON.stringify({
        ro_id: form.ro_id, jenis: form.jenis, nama_kebutuhan: form.nama_kebutuhan.trim(), tanggal: form.tanggal,
        catatan: form.catatan.trim() || undefined,
        item_list: form.item_list.map((item) => ({ uraian: item.uraian.trim(), spesifikasi: item.spesifikasi.trim() || undefined, kuantitas: Number(item.kuantitas), satuan: item.satuan.trim(), harga_satuan: Number(item.harga_satuan) || 0 })),
      }) });
      setCreateOpen(false); setForm(blankForm()); setNotice("Permintaan PBJ berhasil dicatat."); await loadRows();
    } catch (cause) { setError(apiErrorMessage(cause, "Permintaan PBJ gagal disimpan.")); }
    finally { setSaving(false); }
  }

  async function openDetail(row: Row) {
    setSelected(row); setReference(null); setDetailLoading(true); setError(""); setDocumentFile(null);
    try {
      const response: any = await requestHrisApi(`/api/pbj/${encodeURIComponent(String(row.id))}`);
      const item = response?.data ?? response;
      setSelected(item);
      setReference({ status: item.status ?? "TERCATAT", nomor_ppb_ppj: item.nomor_ppb_ppj ?? "", sistem_pengadaan: item.sistem_pengadaan ?? "", external_id: item.external_id ?? "", nomor_spk: item.nomor_spk ?? "", tanggal_spk: localDate(item.tanggal_spk), nilai_spk: item.nilai_spk == null ? "" : String(item.nilai_spk), nama_penyedia: item.nama_penyedia ?? "", catatan: item.catatan ?? "" });
    } catch (cause) { setError(apiErrorMessage(cause, "Detail PBJ gagal dimuat.")); }
    finally { setDetailLoading(false); }
  }

  async function saveReference() {
    if (!selected || !reference) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response: any = await requestHrisApi(`/api/pbj/${encodeURIComponent(String(selected.id))}`, { method: "PATCH", body: JSON.stringify({
        status: reference.status, nomor_ppb_ppj: reference.nomor_ppb_ppj.trim() || undefined, sistem_pengadaan: reference.sistem_pengadaan.trim() || undefined,
        external_id: reference.external_id.trim() || undefined, nomor_spk: reference.nomor_spk.trim() || undefined, tanggal_spk: reference.tanggal_spk || undefined,
        nilai_spk: reference.nilai_spk ? Number(reference.nilai_spk) : undefined, nama_penyedia: reference.nama_penyedia.trim() || undefined, catatan: reference.catatan.trim() || undefined,
      }) });
      await openDetail(selected);
      setNotice("Referensi PBJ berhasil diperbarui."); await loadRows();
    } catch (cause) { setError(apiErrorMessage(cause, "Referensi PBJ gagal diperbarui.")); }
    finally { setSaving(false); }
  }

  async function uploadDocument() {
    if (!selected || !documentFile) return;
    setDocumentPending(true); setError("");
    try {
      await uploadHrisFile(`/api/pbj/${encodeURIComponent(String(selected.id))}/dokumen`, documentFile);
      setDocumentFile(null); await openDetail(selected); setNotice("Dokumen PBJ berhasil diunggah."); await loadRows();
    } catch (cause) { setError(apiErrorMessage(cause, "Dokumen gagal diunggah.")); }
    finally { setDocumentPending(false); }
  }

  const columns = [
    { key: "nomor_internal", header: "Nomor PBJ", className: "min-w-36", render: (row: Row) => <div><p className="font-semibold">{row.nomor_internal}</p><p className="text-xs text-muted-foreground">{row.jenis === "JASA" ? "Jasa" : "Barang"}</p></div> },
    { key: "nama_kebutuhan", header: "Kebutuhan", className: "min-w-56", render: (row: Row) => <div><p className="font-medium">{row.nama_kebutuhan}</p><p className="text-xs text-muted-foreground">MAK: {[row.ro?.mak?.kode_mak, row.ro?.mak?.nama_mak].filter(Boolean).join(" · ") || "Belum tertaut"}</p><p className="text-xs text-muted-foreground">{[row.ro?.proyek?.no_kontrak, row.ro?.proyek?.nama_proyek].filter(Boolean).join(" · ")}</p></div> },
    { key: "nilai_estimasi", header: "Estimasi", render: (row: Row) => money(row.nilai_estimasi) },
    { key: "referensi", header: "PPB / SPK", className: "min-w-40", render: (row: Row) => <div><p>{row.nomor_ppb_ppj ?? "Belum ada nomor PPB/PPJ"}</p><p className="text-xs text-muted-foreground">{row.nomor_spk ? `SPK ${row.nomor_spk}` : "SPK belum dicatat"}</p></div> },
    { key: "status", header: "Status referensi", render: (row: Row) => <StatusBadge status={statusTone(row.status)}>{statusLabel[row.status] ?? row.status}</StatusBadge> },
    { key: "pembuat", header: "Pemohon", render: (row: Row) => row.pembuat?.nama ?? "—" },
    { key: "aksi", header: "Aksi", render: (row: Row) => <Button size="sm" variant="outline" onClick={() => void openDetail(row)}>Detail</Button> },
  ];

  return <main className="space-y-5 p-4 sm:p-6">
    <Card className="border-0 bg-gradient-to-r from-white to-amber-50 shadow-sm"><CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Pengadaan sementara · Keuangan</p><h1 className="mt-1 text-2xl font-semibold">Permintaan PBJ</h1><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{canCreatePbj ? "Catat kebutuhan dan rincian barang/jasa dari RO. Nomor internal ini bukan nomor resmi PPB/PPJ; proses pengadaan dan persetujuan tetap mengikuti aturan yang berlaku." : "Lihat kebutuhan dan rincian barang/jasa yang diajukan unit dari RO. Pencairan belanja dicatat terpisah pada Pengajuan Belanja."}</p></div>
      {canCreatePbj && <Button onClick={() => { setError(""); setForm(blankForm()); setCreateOpen(true); }}><Plus /> Catat PBJ</Button>}
    </CardContent></Card>

    {notice && <Alert><AlertDescription>{notice}</AlertDescription></Alert>}
    {error && !createOpen && !selected && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

    <Card><CardContent className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-semibold">Daftar permintaan</h2><p className="text-sm text-muted-foreground">PBJ aktif dan histori tetap tersimpan; pencairan dicatat terpisah pada Pengajuan Belanja.</p></div><Button variant="outline" size="sm" onClick={() => void loadRows()} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} /> Muat ulang</Button></div>
      <div className="grid gap-3 sm:grid-cols-[minmax(16rem,1fr)_14rem]"><Input placeholder="Cari nomor, kebutuhan, PPB/PPJ, SPK, penyedia" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /><select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="__all">Semua status</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <DataTable columns={columns} rows={rows} rowKey={(row, index) => String(row.id ?? index)} hideSearch remoteSearch emptyMessage={loading ? "Memuat permintaan PBJ…" : "Belum ada permintaan PBJ."} pagination={{ page, pageSize: limit, total, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setLimit(size); setPage(1); } }} />
    </CardContent></Card>

    <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Catat permintaan PBJ" description="Catatan ini menyiapkan kebutuhan dan rincian; belum menjadi persetujuan pengadaan atau pembayaran." size="xl" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button><Button disabled={saving} onClick={() => void create()}>{saving ? <LoaderCircle className="animate-spin" /> : <ClipboardList />} Simpan PBJ</Button></>}>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <ModalSection title="Sumber anggaran" description="Pilih RO agar PBJ tertaut ke proyek dan MAK yang benar.">
        <div className="grid gap-3 sm:grid-cols-2">
          <label data-pbj-target="ro" className="grid min-w-0 gap-1 text-sm">RO *
            <FilterCombobox options={roOptions} value={form.ro_id} onValueChange={(value) => setForm((current) => ({ ...current, ro_id: value }))} label={roLoading ? "Memuat daftar RO…" : "Cari nomor RO, proyek, Job, atau MAK"} />
            {!roLoading && !roList.length && <span className="text-xs text-muted-foreground">Belum ada RO yang dapat dipilih.</span>}
          </label>
          <label className="grid gap-1 text-sm">Jenis kebutuhan *<select className="h-9 rounded-md border border-input bg-background px-3" value={form.jenis} onChange={(event) => setForm((current) => ({ ...current, jenis: event.target.value as CreateForm["jenis"] }))}><option value="BARANG">Barang</option><option value="JASA">Jasa</option></select></label>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Nama/ringkasan kebutuhan *<Input data-pbj-field="nama-kebutuhan" maxLength={200} value={form.nama_kebutuhan} onChange={(event) => setForm((current) => ({ ...current, nama_kebutuhan: event.target.value }))} placeholder="Contoh: Pengadaan bahan pengujian laboratorium" /></label>
          <label className="grid min-w-0 gap-1 text-sm">Tanggal pencatatan *<Input data-pbj-field="tanggal" type="date" value={form.tanggal} onChange={(event) => setForm((current) => ({ ...current, tanggal: event.target.value }))} /></label>
          {selectedRo && <div className="rounded-md border border-sky-200 bg-sky-50/60 px-3 py-2 text-sm sm:col-span-2"><p className="text-xs font-medium text-sky-800">RO terpilih</p><p className="font-medium text-slate-900">{[selectedRo.no_kontrak, selectedRo.nama_proyek, selectedRo.nama_ro].filter(Boolean).join(" · ") || selectedRo.kode_ro}</p><p className="mt-0.5 text-xs text-slate-600">{[selectedRo.nomor_job && `Job ${selectedRo.nomor_job}`, selectedRo.nama_job, selectedRo.nama_unit_koordinator && `DPM ${selectedRo.nama_unit_koordinator}`, selectedRo.kode_mak && `MAK ${selectedRo.kode_mak}`, selectedRo.tahun_fiscal && `TA ${selectedRo.tahun_fiscal}`].filter(Boolean).join(" · ")}</p></div>}
        </div>
      </ModalSection>
      <ModalSection title="Rincian barang/jasa" description="Isi paling sedikit satu baris: uraian, jumlah, dan satuan. Masukkan estimasi kuantitas dan harga; nilai ini belum menjadi komitmen pembayaran.">
        <div data-pbj-target="items" className="min-w-0 space-y-3">{form.item_list.map((item, index) => <div data-pbj-row={index} key={index} className="grid min-w-0 gap-3 rounded-lg border p-3 sm:grid-cols-12">
          <div className="text-xs font-semibold text-muted-foreground sm:col-span-12">Rincian {index + 1}</div>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-5">Uraian *<Input data-pbj-field="uraian" value={item.uraian} onChange={(event) => setForm((current) => ({ ...current, item_list: current.item_list.map((line, i) => i === index ? { ...line, uraian: event.target.value } : line) }))} /></label>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Kuantitas *<Input data-pbj-field="kuantitas" type="number" min="0.001" step="0.001" value={item.kuantitas} onChange={(event) => setForm((current) => ({ ...current, item_list: current.item_list.map((line, i) => i === index ? { ...line, kuantitas: event.target.value } : line) }))} /></label>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Satuan *<Input data-pbj-field="satuan" maxLength={50} placeholder="Unit / paket" value={item.satuan} onChange={(event) => setForm((current) => ({ ...current, item_list: current.item_list.map((line, i) => i === index ? { ...line, satuan: event.target.value } : line) }))} /></label>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-3">Harga satuan<MoneyInput value={item.harga_satuan} onValueChange={(value) => setForm((current) => ({ ...current, item_list: current.item_list.map((line, i) => i === index ? { ...line, harga_satuan: value } : line) }))} /></label>
          <label className="grid min-w-0 gap-1 text-sm sm:col-span-10">Spesifikasi / catatan<Input value={item.spesifikasi} onChange={(event) => setForm((current) => ({ ...current, item_list: current.item_list.map((line, i) => i === index ? { ...line, spesifikasi: event.target.value } : line) }))} /></label>
          <div className="flex min-w-0 items-end justify-between gap-2 sm:col-span-2"><span className="truncate pb-2 text-xs text-muted-foreground">{money(Math.round((Number(item.kuantitas) || 0) * (Number(item.harga_satuan) || 0)))}</span><Button type="button" variant="ghost" size="icon" aria-label="Hapus rincian" disabled={form.item_list.length <= 1} onClick={() => setForm((current) => ({ ...current, item_list: current.item_list.filter((_line, i) => i !== index) }))}><Trash2 className="text-destructive" /></Button></div>
        </div>)}
          <div className="flex flex-wrap items-center justify-between gap-3"><Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, item_list: [...current.item_list, blankItem()] }))}><Plus /> Tambah rincian</Button><p className="text-sm font-semibold">Estimasi total <span className="ml-2 text-base">{money(estimatedTotal)}</span></p></div>
        </div>
      </ModalSection>
      <ModalSection title="Catatan tambahan"><textarea className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={1000} value={form.catatan} onChange={(event) => setForm((current) => ({ ...current, catatan: event.target.value }))} placeholder="Keterangan kebutuhan, urgensi, atau informasi pendukung" /></ModalSection>
    </Modal>

    <Modal open={Boolean(selected)} onClose={() => { setSelected(null); setReference(null); setError(""); }} title={selected?.nomor_internal ?? "Detail PBJ"} description={selected?.nama_kebutuhan ?? "Ringkasan kebutuhan, referensi pengadaan, dan pencairan terkait."} size="xl" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => { setSelected(null); setReference(null); }}>Tutup</Button>{canManageSelected && <Button onClick={() => void saveReference()} disabled={saving || detailLoading || !reference}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />} Simpan referensi</Button>}</>}>
      {detailLoading && <p className="text-sm text-muted-foreground">Memuat detail PBJ…</p>}
      {error && selected && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {selected && reference && <>
        <ModalSection title="Ringkasan" description="Nomor internal hanya untuk penelusuran di Keuangan. PPB/PPJ dan SPK tetap diisi sesuai nomor resmi dari proses pengadaan.">
          <ModalDetailGrid><ModalDetailItem label="MAK / Anggaran" value={[selected.ro?.mak?.kode_mak, selected.ro?.mak?.nama_mak].filter(Boolean).join(" · ") || "Belum tertaut"} /><ModalDetailItem label="Proyek" value={[selected.ro?.proyek?.no_kontrak, selected.ro?.proyek?.nama_proyek].filter(Boolean).join(" · ") || "Tidak tertaut ke proyek"} /><ModalDetailItem label="Unit / DPM" value={selected.ro?.unit_koordinator?.nama_unit ?? "Belum tersedia"} /><ModalDetailItem label="Jenis kebutuhan" value={selected.jenis === "JASA" ? "Jasa" : "Barang"} /><ModalDetailItem label="Estimasi kebutuhan" value={money(selected.nilai_estimasi)} /></ModalDetailGrid>
        </ModalSection>
        <ModalSection title="Rincian kebutuhan">
          <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[42rem] text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-2">Uraian</th><th className="p-2">Jumlah</th><th className="p-2">Satuan</th><th className="p-2">Harga satuan</th><th className="p-2">Subtotal</th></tr></thead><tbody>{(selected.item_list ?? []).map((item: Row) => <tr key={item.id} className="border-t"><td className="p-2"><p className="font-medium">{item.uraian}</p>{item.spesifikasi && <p className="text-xs text-muted-foreground">{item.spesifikasi}</p>}</td><td className="p-2">{item.kuantitas}</td><td className="p-2">{item.satuan}</td><td className="p-2">{money(item.harga_satuan)}</td><td className="p-2">{money(item.subtotal)}</td></tr>)}</tbody></table></div>
        </ModalSection>
        <ModalSection title="Status dan referensi pengadaan" description="Pencatatan referensi; bukan antrean approval PBJ. Nomor eksternal dapat diisi setelah tersedia.">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Status referensi<select disabled={!canManageSelected} className="h-9 rounded-md border border-input bg-background px-3 disabled:bg-muted" value={reference.status} onChange={(event) => setReference({ ...reference, status: event.target.value })}>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="grid gap-1 text-sm">Nomor PPB / PPJ<Input disabled={!canManageSelected} value={reference.nomor_ppb_ppj} onChange={(event) => setReference({ ...reference, nomor_ppb_ppj: event.target.value })} /></label>
            <label className="grid gap-1 text-sm">Aplikasi pengadaan / sumber referensi<Input disabled={!canManageSelected} value={reference.sistem_pengadaan} onChange={(event) => setReference({ ...reference, sistem_pengadaan: event.target.value })} placeholder="Opsional" /></label>
            <label className="grid gap-1 text-sm">ID eksternal<Input disabled={!canManageSelected} value={reference.external_id} onChange={(event) => setReference({ ...reference, external_id: event.target.value })} placeholder="Opsional" /></label>
            <label className="grid gap-1 text-sm">Nomor SPK / Perikatan<Input disabled={!canManageSelected} value={reference.nomor_spk} onChange={(event) => setReference({ ...reference, nomor_spk: event.target.value })} /></label>
            <label className="grid gap-1 text-sm">Tanggal SPK<Input disabled={!canManageSelected} type="date" value={reference.tanggal_spk} onChange={(event) => setReference({ ...reference, tanggal_spk: event.target.value })} /></label>
            <label className="grid gap-1 text-sm">Nilai SPK<MoneyInput disabled={!canManageSelected} value={reference.nilai_spk} onValueChange={(value) => setReference({ ...reference, nilai_spk: value })} /></label>
            <label className="grid gap-1 text-sm">Penyedia / vendor<Input disabled={!canManageSelected} value={reference.nama_penyedia} onChange={(event) => setReference({ ...reference, nama_penyedia: event.target.value })} /></label>
            <label className="grid gap-1 text-sm sm:col-span-2">Catatan<textarea disabled={!canManageSelected} className="min-h-16 rounded-md border border-input bg-background px-3 py-2 text-sm disabled:bg-muted" maxLength={1000} value={reference.catatan} onChange={(event) => setReference({ ...reference, catatan: event.target.value })} /></label>
          </div>
        </ModalSection>
        <ModalSection title="Dokumen pendukung"><DocumentUploadField label="Dokumen PBJ / PPB / SPK" accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png" value={documentFile} onChange={setDocumentFile} currentFile={selected.dokumen_path} onUpload={() => void uploadDocument()} pending={documentPending} disabled={!canManageSelected} actionLabel="Unggah dokumen" /></ModalSection>
        <ModalSection title="Pencairan Keuangan" description="Setiap pembayaran tetap diajukan di menu Pengajuan Belanja dan melewati approval Keuangan yang berlaku.">
          {(selected.pencairan_list ?? []).length ? <div className="space-y-2">{selected.pencairan_list.map((payout: Row) => <div key={payout.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"><div><Link className="font-medium text-primary hover:underline" href={`/dashboard/pengajuan-belanja?pengajuan_id=${encodeURIComponent(String(payout.id))}`}>{payout.nomor_pengajuan} · {payout.nama_kegiatan}</Link><p className="text-xs text-muted-foreground">{payout.pembayaran?.nomor_pembayaran ? `Dibayar ${payout.pembayaran.nomor_pembayaran}` : statusLabel[payout.status] ?? payout.status}</p></div><span className="font-semibold">{money(payout.jumlah)}</span></div>)}</div> : <p className="text-sm text-muted-foreground">Belum ada pengajuan pencairan yang tertaut.</p>}
          {selected.dokumen_path && <a className="inline-flex items-center gap-2 text-sm text-primary underline" href={`${process.env.NEXT_PUBLIC_API_BASE_URL ?? ""}/api/uploaded/${String(selected.dokumen_path).replace(/^uploads\//, "")}`} target="_blank" rel="noreferrer"><FileText size={15} /> Buka dokumen PBJ <ExternalLink size={13} /></a>}
        </ModalSection>
        {(selected.audit_list ?? []).length > 0 && <ModalSection title="Riwayat perubahan"><div className="space-y-2">{selected.audit_list.map((audit: Row) => <div key={audit.id} className="flex justify-between gap-3 border-b pb-2 text-xs"><span><strong>{audit.aksi}</strong> · {audit.aktor?.nama ?? "Pengguna"}{audit.catatan ? ` · ${audit.catatan}` : ""}</span><time className="shrink-0 text-muted-foreground">{new Date(audit.created_at).toLocaleString("id-ID")}</time></div>)}</div></ModalSection>}
      </>}
    </Modal>
  </main>;
}
