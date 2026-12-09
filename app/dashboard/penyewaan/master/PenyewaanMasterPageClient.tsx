"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, Layers3, PencilLine, Plus, RefreshCw, Search, Tags, ToggleLeft, ToggleRight } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { DataTable } from "@/components/table";
import { apiErrorMessage, bodyData, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type KindForm = { id?: string; kode: string; nama: string; urutan: string };
type ServiceForm = { id?: string; jenis_pelayanan_id: string; kode: string; nama: string; satuan: string; tarif_normal: string };
const blankKind = (): KindForm => ({ kode: "", nama: "", urutan: "0" });
const blankService = (): ServiceForm => ({ jenis_pelayanan_id: "", kode: "", nama: "", satuan: "", tarif_normal: "" });

function rowsOf(value: unknown): Row[] {
  const data = bodyData<unknown>(value);
  return Array.isArray(data) ? data as Row[] : [];
}

function StatusPill({ active }: { active: boolean }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{active ? "Aktif" : "Nonaktif"}</span>;
}

export default function PenyewaanMasterPageClient() {
  const [groups, setGroups] = useState<Row[]>([]);
  const [tab, setTab] = useState<"jenis" | "layanan">("jenis");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [kindForm, setKindForm] = useState<KindForm>(blankKind());
  const [serviceForm, setServiceForm] = useState<ServiceForm>(blankService());
  const [kindOpen, setKindOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await requestHrisApi("/api/penyewaan/options");
      const data = bodyData<Row>(response);
      setGroups(Array.isArray(data?.jenis) ? data.jenis as Row[] : []);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Master layanan Penyewaan belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const allServices: Row[] = groups.flatMap((group) => (Array.isArray(group.layanan_list) ? group.layanan_list as Row[] : []).map((service) => ({ ...service, jenis: group })));
  const totalActiveServices = allServices.filter((service) => service.status_aktif === "AKTIF").length;
  const sourceRows = tab === "jenis" ? groups : allServices;
  const filteredRows = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("id-ID");
    return sourceRows.filter((row) => {
      const active = row.status_aktif === "AKTIF";
      if (statusFilter === "AKTIF" && !active) return false;
      if (statusFilter === "NONAKTIF" && active) return false;
      const searchable = tab === "jenis"
        ? `${row.kode} ${row.nama}`
        : `${row.kode} ${row.nama} ${row.satuan} ${row.jenis?.nama}`;
      return !needle || searchable.toLocaleLowerCase("id-ID").includes(needle);
    });
  }, [search, sourceRows, statusFilter, tab]);
  const groupsForSelect = useMemo(() => groups.filter((group) => group.status_aktif === "AKTIF"), [groups]);
  const groupOptions = useMemo(() => groupsForSelect.map((group) => ({ value: String(group.id), label: String(group.nama), badges: [String(group.kode)] })), [groupsForSelect]);

  function changeTab(nextTab: "jenis" | "layanan") {
    setTab(nextTab);
    setSearch("");
    setStatusFilter("SEMUA");
  }

  async function saveKind() {
    setSaving(true); setError(""); setNotice("");
    try {
      const path = kindForm.id ? `/api/penyewaan/master/jenis/${kindForm.id}` : "/api/penyewaan/master/jenis";
      await requestHrisApi(path, { method: kindForm.id ? "PUT" : "POST", body: JSON.stringify({ kode: kindForm.kode, nama: kindForm.nama, urutan: Number(kindForm.urutan) || 0 }) });
      setKindOpen(false); setKindForm(blankKind()); setNotice("Jenis pelayanan tersimpan."); await load();
    } catch (cause) { setError(apiErrorMessage(cause)); }
    finally { setSaving(false); }
  }

  async function saveService() {
    setSaving(true); setError(""); setNotice("");
    try {
      const path = serviceForm.id ? `/api/penyewaan/master/layanan/${serviceForm.id}` : "/api/penyewaan/master/layanan";
      await requestHrisApi(path, { method: serviceForm.id ? "PUT" : "POST", body: JSON.stringify({ ...serviceForm, tarif_normal: Number(serviceForm.tarif_normal) }) });
      setServiceOpen(false); setServiceForm(blankService()); setNotice("Layanan dan tarif tersimpan."); await load();
    } catch (cause) { setError(apiErrorMessage(cause)); }
    finally { setSaving(false); }
  }

  async function toggleStatus(row: Row, isKind: boolean) {
    setError(""); setNotice("");
    try {
      await requestHrisApi(`/api/penyewaan/master/${isKind ? "jenis" : "layanan"}/${row.id}/status`, {
        method: "PATCH", body: JSON.stringify({ status_aktif: row.status_aktif === "AKTIF" ? "NONAKTIF" : "AKTIF" }),
      });
      setNotice("Status master diperbarui."); await load();
    } catch (cause) { setError(apiErrorMessage(cause)); }
  }

  const columns = tab === "jenis" ? [
    { key: "kode", header: "Kode", className: "w-40", render: (row: Row) => <span className="block truncate font-mono text-[11px]" title={String(row.kode)}>{row.kode}</span> },
    { key: "nama", header: "Jenis pelayanan", className: "min-w-0", render: (row: Row) => <span className="block truncate font-medium" title={String(row.nama)}>{row.nama}</span> },
    { key: "layanan", header: "Jumlah layanan", className: "w-28 text-center", render: (row: Row) => <span className="tabular-nums">{(row.layanan_list as Row[] | undefined)?.length ?? 0}</span> },
    { key: "status", header: "Status", className: "w-24", render: (row: Row) => <StatusPill active={row.status_aktif === "AKTIF"} /> },
    { key: "aksi", header: "Aksi", className: "w-52 text-right", render: (row: Row) => <div className="flex justify-end gap-1"><Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => { setKindForm({ id: String(row.id), kode: String(row.kode), nama: String(row.nama), urutan: String(row.urutan ?? 0) }); setKindOpen(true); }}><PencilLine size={13} /> Ubah</Button><Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void toggleStatus(row, true)}>{row.status_aktif === "AKTIF" ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}{row.status_aktif === "AKTIF" ? "Nonaktif" : "Aktifkan"}</Button></div> },
  ] : [
    { key: "kode", header: "Kode layanan", className: "w-48", render: (row: Row) => <span className="block truncate font-mono text-[11px]" title={String(row.kode)}>{row.kode}</span> },
    { key: "nama", header: "Layanan", className: "min-w-0", render: (row: Row) => <div className="min-w-0"><span className="block truncate font-medium" title={String(row.nama)}>{row.nama}</span><span className="mt-0.5 block truncate text-[11px] text-muted-foreground" title={String(row.jenis?.nama ?? "")}>{row.jenis?.nama}</span></div> },
    { key: "satuan", header: "Satuan", className: "w-24 whitespace-nowrap", render: (row: Row) => <span>{row.satuan}</span> },
    { key: "tarif", header: "Tarif acuan", className: "w-40 whitespace-nowrap text-right tabular-nums", render: (row: Row) => <span className="font-semibold">{formatRupiah(Number(row.tarif_normal ?? 0))}<span className="font-normal text-muted-foreground">/{row.satuan}</span></span> },
    { key: "status", header: "Status", className: "w-24", render: (row: Row) => <StatusPill active={row.status_aktif === "AKTIF"} /> },
    { key: "aksi", header: "Aksi", className: "w-44 text-right", render: (row: Row) => <div className="flex justify-end gap-1"><Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => { setServiceForm({ id: String(row.id), jenis_pelayanan_id: String(row.jenis_pelayanan_id), kode: String(row.kode), nama: String(row.nama), satuan: String(row.satuan), tarif_normal: String(row.tarif_normal) }); setServiceOpen(true); }}><PencilLine size={13} /> Ubah</Button><Button size="sm" variant="ghost" className="h-7 w-8 p-0" onClick={() => void toggleStatus(row, false)} title={row.status_aktif === "AKTIF" ? "Nonaktifkan" : "Aktifkan"} aria-label={row.status_aktif === "AKTIF" ? "Nonaktifkan layanan" : "Aktifkan layanan"}>{row.status_aktif === "AKTIF" ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}</Button></div> },
  ];

  return (
    <section className="hris-page space-y-4">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-amber-50 p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800"><Building2 size={19} /></span>
          <div className="min-w-0">
            <Link href="/dashboard/penyewaan" className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft size={13} /> Kembali ke Penyewaan</Link>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-700">Data master</p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900">Master Penyewaan</h1>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">Kelola jenis layanan, satuan, dan tarif acuan Penyewaan.</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pl-4">
          <Button variant="outline" size="sm" className="h-8" onClick={() => void load()} disabled={loading}><RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Muat ulang</Button>
          {tab === "jenis" ? <Button size="sm" className="h-8" onClick={() => { setKindForm(blankKind()); setKindOpen(true); }}><Plus size={14} /> Tambah jenis</Button> : <Button size="sm" className="h-8" onClick={() => { setServiceForm({ ...blankService(), jenis_pelayanan_id: String(groupsForSelect[0]?.id ?? "") }); setServiceOpen(true); }} disabled={!groupsForSelect.length}><Plus size={14} /> Tambah layanan</Button>}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 !p-3.5"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-800"><Layers3 size={17} /></span><div><p className="text-[11px] text-muted-foreground">Jenis pelayanan</p><p className="mt-0.5 text-lg font-semibold leading-5 tabular-nums">{groups.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 !p-3.5"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-800"><Tags size={17} /></span><div><p className="text-[11px] text-muted-foreground">Layanan & tarif</p><p className="mt-0.5 text-lg font-semibold leading-5 tabular-nums">{allServices.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 !p-3.5"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-800"><BadgeCheck size={17} /></span><div><p className="text-[11px] text-muted-foreground">Layanan aktif</p><p className="mt-0.5 text-lg font-semibold leading-5 tabular-nums">{totalActiveServices}</p></div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="space-y-3 !p-4 sm:!p-5">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Daftar master Penyewaan</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Pilih jenis data, lalu cari atau saring daftar.</p>
            </div>
            <div className="inline-flex w-fit gap-1 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Data master Penyewaan">
              <button type="button" role="tab" aria-selected={tab === "jenis"} onClick={() => changeTab("jenis")} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${tab === "jenis" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Jenis layanan <span className="ml-1 tabular-nums text-muted-foreground">{groups.length}</span></button>
              <button type="button" role="tab" aria-selected={tab === "layanan"} onClick={() => changeTab("layanan")} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${tab === "layanan" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Layanan & tarif <span className="ml-1 tabular-nums text-muted-foreground">{allServices.length}</span></button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <label className="relative min-w-0"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="h-9 rounded-lg pl-9 text-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === "jenis" ? "Cari kode atau jenis layanan" : "Cari kode atau nama layanan"} aria-label="Cari master Penyewaan" /></label>
            <select className="h-9 rounded-lg border border-input bg-background px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter status">
              <option value="SEMUA">Semua status</option><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif</option>
            </select>
          </div>
          {tab === "layanan" && <Alert className="border-amber-200 bg-amber-50 py-2 text-amber-950"><AlertDescription className="text-xs"><strong>Data uji lokal.</strong> Kode <code>DUMMY-LOCAL</code> hanya untuk pengujian, bukan tarif transaksi resmi.</AlertDescription></Alert>}
          {error && <Alert variant="destructive" className="py-2"><AlertDescription className="text-xs">{error}</AlertDescription></Alert>}
          {notice && <Alert className="py-2"><AlertDescription className="text-xs">{notice}</AlertDescription></Alert>}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
          <div><h2 className="text-sm font-semibold text-slate-900">{tab === "jenis" ? "Jenis pelayanan" : "Layanan dan tarif"}</h2><p className="mt-0.5 text-[11px] text-muted-foreground">{filteredRows.length} baris ditampilkan</p></div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{statusFilter === "SEMUA" ? "Semua status" : statusFilter === "AKTIF" ? "Aktif" : "Nonaktif"}</span>
        </div>
        {loading ? <div className="px-4 py-10 text-center text-xs text-muted-foreground">Memuat data master Penyewaan...</div> : filteredRows.length === 0 && sourceRows.length === 0 ? (
          <div className="m-4 rounded-lg border border-dashed bg-slate-50 px-5 py-8 text-center">
            <p className="text-sm font-medium text-slate-800">{tab === "jenis" ? "Belum ada jenis pelayanan." : "Belum ada layanan dan tarif."}</p>
            <p className="mt-1 text-xs text-muted-foreground">Tambahkan data melalui tombol di bagian atas halaman.</p>
          </div>
        ) : <DataTable rows={filteredRows} rowKey={(row) => String(row.id)} columns={columns} pageSize={10} rowsPerPageOptions={[10, 25, 50]} hideSearch emptyMessage={search || statusFilter !== "SEMUA" ? "Tidak ada data yang cocok dengan filter." : "Belum ada data."} tableClassName="table-fixed text-xs" tableContainerClassName="!rounded-none !border-0 !shadow-none" />}
      </Card>

      <Modal
        open={kindOpen}
        onClose={() => setKindOpen(false)}
        title={kindForm.id ? "Ubah jenis pelayanan" : "Tambah jenis pelayanan"}
        description="Jenis pelayanan mengelompokkan layanan Penyewaan agar mudah dicari saat membuat kontrak."
        size="md"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setKindOpen(false)}>Batal</Button><Button disabled={saving || !kindForm.kode.trim() || !kindForm.nama.trim()} onClick={() => void saveKind()}>{saving ? "Menyimpan..." : "Simpan jenis"}</Button></>}
      >
        <ModalSection title="Informasi jenis pelayanan">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium"><span>Kode *</span><Input value={kindForm.kode} onChange={(event) => setKindForm((current) => ({ ...current, kode: event.target.value.toUpperCase() }))} placeholder="Contoh: RUANG_KANTOR" /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>Urutan tampilan</span><Input type="number" min="0" value={kindForm.urutan} onChange={(event) => setKindForm((current) => ({ ...current, urutan: event.target.value }))} /><span className="text-[11px] font-normal text-muted-foreground">Angka lebih kecil tampil lebih dulu.</span></label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2"><span>Nama jenis pelayanan *</span><Input value={kindForm.nama} onChange={(event) => setKindForm((current) => ({ ...current, nama: event.target.value }))} placeholder="Nama kelompok layanan" /></label>
          </div>
        </ModalSection>
      </Modal>

      <Modal
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        title={serviceForm.id ? "Ubah layanan Penyewaan" : "Tambah layanan Penyewaan"}
        description="Satu baris mewakili satu layanan yang dapat dipilih pada kontrak. Tarif dapat disesuaikan saat kontrak dicatat."
        size="lg"
        bodyClassName="space-y-4"
        footer={<><Button variant="outline" onClick={() => setServiceOpen(false)}>Batal</Button><Button disabled={saving || !serviceForm.jenis_pelayanan_id || !serviceForm.kode.trim() || !serviceForm.nama.trim() || !serviceForm.satuan.trim() || Number(serviceForm.tarif_normal) <= 0} onClick={() => void saveService()}>{saving ? "Menyimpan..." : "Simpan layanan"}</Button></>}
      >
        <ModalSection title="Informasi layanan" description="Pilih jenis pelayanan, lalu lengkapi nama, satuan, dan tarif acuannya.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2"><span>Jenis pelayanan *</span><FilterCombobox options={groupOptions} value={serviceForm.jenis_pelayanan_id} onValueChange={(value) => setServiceForm((current) => ({ ...current, jenis_pelayanan_id: value }))} label="Cari jenis pelayanan" /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>Kode layanan *</span><Input value={serviceForm.kode} onChange={(event) => setServiceForm((current) => ({ ...current, kode: event.target.value.toUpperCase() }))} placeholder="Contoh: RUANG-KERJA" /></label>
            <label className="grid gap-1.5 text-sm font-medium"><span>Satuan *</span><Input value={serviceForm.satuan} onChange={(event) => setServiceForm((current) => ({ ...current, satuan: event.target.value }))} placeholder="Contoh: malam, hari, m?" /></label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2"><span>Nama layanan *</span><Input value={serviceForm.nama} onChange={(event) => setServiceForm((current) => ({ ...current, nama: event.target.value }))} placeholder="Nama layanan yang akan dipilih pada kontrak" /></label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2"><span>Tarif normal *</span><MoneyInput value={serviceForm.tarif_normal} onValueChange={(value) => setServiceForm((current) => ({ ...current, tarif_normal: value }))} placeholder="0" /></label>
          </div>
        </ModalSection>
      </Modal>
    </section>
  );
}
