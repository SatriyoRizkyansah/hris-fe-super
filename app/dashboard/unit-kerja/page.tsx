"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/table/DataTable";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyData } from "@/components/loading/EmptyData";
import { requestHrisApi } from "@/lib/hris/api";
import { OrganizationChart } from "@/components/unit-kerja/OrganizationChart";

const unwrap = (value: any) => value?.data ?? value;

export default function UnitKerjaPage() {
  const [pageTab, setPageTab] = useState<"daftar" | "bagan">("daftar");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [period, setPeriod] = useState(String(new Date().getFullYear()));
  const [structurePeriod, setStructurePeriod] = useState(String(new Date().getFullYear()));
  const [view, setView] = useState<"aktif" | "riwayat" | "draft">("aktif");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [cloneSource, setCloneSource] = useState("");
  const [cloneTarget, setCloneTarget] = useState("");
  const [assignmentUnit, setAssignmentUnit] = useState<any>(null);
  const [historyLinkUnit, setHistoryLinkUnit] = useState<any>(null);
  const [historyLinkIdentity, setHistoryLinkIdentity] = useState("");
  const [assignmentForm, setAssignmentForm] = useState({ pegawai_id: "", jabatan_peran: "", berlaku_mulai: `${new Date().getFullYear()}-01-01`, berlaku_selesai: "" });
  const [assignmentMessage, setAssignmentMessage] = useState("");
  const [selectedStructureUnitId, setSelectedStructureUnitId] = useState("");
  const [selectedStructureGroupId, setSelectedStructureGroupId] = useState("");
  const [form, setForm] = useState({ kode_unit: "", kode_dpm: "", nama_unit: "", tipe_unit: "KOORDINATOR", tahun_periode: String(new Date().getFullYear()), program_nama: "BU", identitas_unit_id: "", id_parent_unit: "", id_kepala_unit: "", deskripsi: "" });
  const params = useMemo(() => ({ query: search || undefined, page, limit: 10, tipe_unit: type || undefined, status_aktif: view === "aktif" ? "AKTIF" : view === "riwayat" ? "NONAKTIF" : "DRAFT", ...(period ? { tahun_periode: Number(period) } : { semua_periode: "true" }) }) as any, [search, page, type, period, view]);
  const list = use_query({
    tag: "masterUnitKerja",
    method: "unitKerjaGetGetDataControllerGetData",
    params,
    queryFn: async (p) => {
      setBrowserToken();
      return browserApi.masterUnitKerja.unitKerjaGetGetDataControllerGetData(p) as any;
    },
  });
  const unitLookup = use_query({
    tag: "masterUnitKerja",
    method: "unitKerjaGetGetDataControllerGetData",
    params: { page: 1, limit: 500, status_aktif: "SEMUA", semua_periode: "true" } as any,
    queryFn: async (p) => {
      setBrowserToken();
      return browserApi.masterUnitKerja.unitKerjaGetGetDataControllerGetData(p) as any;
    },
  });
  const people = use_query({
    tag: "masterPegawai",
    method: "pegawaiGetGetDataControllerGetData",
    params: { status_aktif: "AKTIF", limit: 200 } as any,
    queryFn: async (p) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiGetGetDataControllerGetData(p) as any;
    },
  });
  const keys = [apiQueryKeys.resource("masterUnitKerja")];
  const create = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaPostControllerCreate",
    mutationFn: async (data: any) => {
      setBrowserToken();
      return browserApi.masterUnitKerja.unitKerjaPostControllerCreate(data) as any;
    },
    invalidateKeys: keys,
    onSuccess: () => setFormOpen(false),
  });
  const update = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaPutControllerUpdate",
    mutationFn: async ({ id, data }: any) => {
      setBrowserToken();
      return browserApi.masterUnitKerja.unitKerjaPutControllerUpdate(id, data) as any;
    },
    invalidateKeys: keys,
    onSuccess: () => {
      setFormOpen(false);
      setHistoryLinkUnit(null);
      setHistoryLinkIdentity("");
    },
  });
  const remove = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaDeleteControllerRemove",
    mutationFn: async (id: string) => {
      setBrowserToken();
      return browserApi.masterUnitKerja.unitKerjaDeleteControllerRemove(id) as any;
    },
    invalidateKeys: keys,
  });
  const copyPeriod = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaCopyPeriod",
    mutationFn: async (data: { tahun_sumber: number; tahun_tujuan: number }) =>
      requestHrisApi("/api/unit-kerja/periode/salin", { method: "POST", body: JSON.stringify(data) }),
    invalidateKeys: keys,
    onSuccess: (response: any) => {
      const result = unwrap(response) as any;
      const data = result?.data ?? result;
      setPeriod(String(data?.tahun_tujuan ?? ""));
      setView("draft");
      setPage(1);
      setCloneOpen(false);
    },
  });
  const publishPeriod = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaPublishPeriod",
    mutationFn: async (data: { tahun_periode: number }) =>
      requestHrisApi("/api/unit-kerja/periode/tetapkan", { method: "POST", body: JSON.stringify(data) }),
    invalidateKeys: keys,
    onSuccess: () => {
      setPublishOpen(false);
      setView("aktif");
    },
  });
  const assignmentsQuery = use_query({
    tag: "masterUnitKerja",
    method: "unitKerjaAssignments",
    params: { id: String(assignmentUnit?.id ?? "") },
    enabled: Boolean(assignmentUnit),
    queryFn: async ({ id }: { id: string }) => {
      setBrowserToken();
      return requestHrisApi(`/api/unit-kerja/${id}/penugasan`);
    },
  });
  const addAssignment = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaAddAssignment",
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      setBrowserToken();
      return requestHrisApi(`/api/unit-kerja/${id}/penugasan`, { method: "POST", body: JSON.stringify(data) });
    },
    invalidateKeys: keys,
    onSuccess: () => {
      setAssignmentMessage("Penugasan berhasil dicatat.");
      void assignmentsQuery.refetch();
    },
    onError: (error: any) => setAssignmentMessage(error?.message ?? "Penugasan gagal disimpan."),
  });
  const closeAssignment = use_mutation({
    tag: "masterUnitKerja",
    method: "unitKerjaCloseAssignment",
    mutationFn: async ({ id, date }: { id: string; date: string }) => {
      setBrowserToken();
      return requestHrisApi(`/api/unit-kerja/penugasan/${id}/tutup`, { method: "PATCH", body: JSON.stringify({ berlaku_selesai: date }) });
    },
    invalidateKeys: keys,
    onSuccess: () => {
      setAssignmentMessage("Masa penugasan berhasil diakhiri.");
      void assignmentsQuery.refetch();
    },
    onError: (error: any) => setAssignmentMessage(error?.message ?? "Penugasan gagal diakhiri."),
  });
  const payload: any = unwrap(list.data) ?? {};
  const rows = payload.data ?? [];
  const pagination = payload.pagination ?? {};
  const lookupPayload: any = unwrap(unitLookup.data) ?? {};
  const allUnits: any[] = lookupPayload.data ?? [];
  const selectedDraftCount = allUnits.filter((row: any) => row.status_aktif === "DRAFT" && String(row.tahun_periode) === period).length;
  const unitNames = new Map<string, any>(allUnits.map((unit: any) => [String(unit.id), unit]));
  const units = allUnits.filter((row: any) => row.tipe_unit === "KOORDINATOR" && row.id !== selected?.id && (!form.tahun_periode || row.tahun_periode == null || String(row.tahun_periode) === form.tahun_periode));
  const identityCandidatesFor = (unit: any) => {
    const candidates = allUnits.filter((row: any) => {
      if (!row.identitas_unit_id || row.id === unit?.id) return false;
      if (!unit) {
        if (row.tahun_periode == null || Number(row.tahun_periode) >= Number(form.tahun_periode)) return false;
        return !allUnits.some((other: any) => other.identitas_unit_id === row.identitas_unit_id && String(other.tahun_periode) === form.tahun_periode);
      }
      if (unit.tahun_periode == null || row.tahun_periode == null || row.identitas_unit_id === unit.identitas_unit_id) return false;
      return !allUnits.some((other: any) => other.id !== unit.id && other.identitas_unit_id === row.identitas_unit_id && other.tahun_periode === unit.tahun_periode);
    });
    const latestByIdentity = new Map<string, any>();
    for (const row of candidates) {
      const current = latestByIdentity.get(row.identitas_unit_id);
      if (!current || Number(row.tahun_periode ?? 0) > Number(current.tahun_periode ?? 0)) latestByIdentity.set(row.identitas_unit_id, row);
    }
    return [...latestByIdentity.values()];
  };
  const identityCandidates = identityCandidatesFor(selected);
  const historyIdentityCandidates = identityCandidatesFor(historyLinkUnit);
  const identitySelectOptions = selected?.identitas_unit_id ? [selected, ...identityCandidates] : identityCandidates;
  const lineageYears = (row: any) => allUnits.filter((unit: any) => unit.identitas_unit_id === row.identitas_unit_id && unit.tahun_periode != null).map((unit: any) => Number(unit.tahun_periode)).sort((a: number, b: number) => a - b);
  const availableYears = [...new Set<number>(allUnits.filter((unit: any) => unit.tahun_periode != null).map((unit: any) => Number(unit.tahun_periode)))].sort((a, b) => a - b);
  const activeYears = [...new Set<number>(allUnits.filter((unit: any) => unit.status_aktif === "AKTIF" && unit.tahun_periode != null).map((unit: any) => Number(unit.tahun_periode)))].sort((a, b) => a - b);
  const structureYear = availableYears.includes(Number(structurePeriod))
    ? Number(structurePeriod)
    : activeYears.at(-1) ?? availableYears.at(-1) ?? new Date().getFullYear();
  const structureUnits = allUnits.filter((unit: any) => Number(unit.tahun_periode) === structureYear);
  const structureUnitById = new Map<string, any>(structureUnits.map((unit: any) => [String(unit.id), unit]));
  const structureGroupsQuery = use_query({
    tag: "masterPengujian",
    method: "unitKerjaStructureGroups",
    params: { tahun_periode: structureYear },
    queryFn: async ({ tahun_periode }: { tahun_periode: number }) => {
      setBrowserToken();
      return requestHrisApi(`/api/master-pengujian/referensi?jenis=KELOMPOK&tahun_periode=${tahun_periode}&page=1&limit=100`);
    },
  });
  const structureLabsQuery = use_query({
    tag: "masterPengujian",
    method: "unitKerjaStructureLabs",
    params: { tahun_periode: structureYear },
    queryFn: async ({ tahun_periode }: { tahun_periode: number }) => {
      setBrowserToken();
      return requestHrisApi(`/api/master-pengujian/referensi?jenis=LABORATORIUM&tahun_periode=${tahun_periode}&page=1&limit=100`);
    },
  });
  const structureRows = (value: any) => {
    const body = unwrap(value);
    return Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
  };
  const structureGroups: any[] = structureRows(structureGroupsQuery.data);
  const structureLabs: any[] = structureRows(structureLabsQuery.data);
  const unmappedGroups = structureGroups.filter((group: any) => !group.unit_kerja_id || !structureUnitById.has(String(group.unit_kerja_id)));
  const mappedGroupIds = new Set(structureGroups.filter((group: any) => group.unit_kerja_id && structureUnitById.has(String(group.unit_kerja_id))).map((group: any) => String(group.id)));
  const unmappedLabs = structureLabs.filter((lab: any) => {
    const groupId = lab.kelompok_id ?? lab.kelompok?.id;
    const unitId = lab.unit_kerja_id;
    return (!groupId || !mappedGroupIds.has(String(groupId))) && (!unitId || !structureUnitById.has(String(unitId)));
  });
  const employees = unwrap(people.data)?.data ?? [];
  const assignmentPayload: any = unwrap(assignmentsQuery.data) ?? [];
  const assignmentRows = Array.isArray(assignmentPayload) ? assignmentPayload : assignmentPayload.data ?? [];
  const openEdit = (row: any) => {
    setSelected(row);
    setForm({ kode_unit: row.kode_unit ?? "", kode_dpm: row.kode_dpm ?? "", nama_unit: row.nama_unit ?? "", tipe_unit: row.tipe_unit ?? "KOORDINATOR", tahun_periode: row.tahun_periode ? String(row.tahun_periode) : "", program_nama: row.program_nama ?? "BU", identitas_unit_id: row.identitas_unit_id ?? "", id_parent_unit: row.parent_unit_id ?? "", id_kepala_unit: row.id_kepala_unit ?? "", deskripsi: row.deskripsi ?? "" });
    setFormOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = { kode_unit: form.kode_unit, kode_dpm: form.kode_dpm || null, nama_unit: form.nama_unit, tipe_unit: form.tipe_unit, ...(selected?.tahun_periode != null ? { program_nama: form.program_nama || undefined } : {}), ...(selected && form.identitas_unit_id !== selected.identitas_unit_id ? { identitas_unit_id: form.identitas_unit_id } : {}), id_parent_unit: form.id_parent_unit || undefined, id_kepala_unit: form.id_kepala_unit || undefined, deskripsi: form.deskripsi || undefined };
    if (selected) update.mutate({ id: String(selected.id), data });
    else create.mutate({ ...data, tahun_periode: form.tahun_periode ? Number(form.tahun_periode) : undefined, identitas_unit_id: form.identitas_unit_id || undefined });
  };
  const submitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentUnit) return;
    addAssignment.mutate({
      id: String(assignmentUnit.id),
      data: {
        pegawai_id: assignmentForm.pegawai_id,
        jabatan_peran: assignmentForm.jabatan_peran,
        berlaku_mulai: assignmentForm.berlaku_mulai,
        ...(assignmentForm.berlaku_selesai ? { berlaku_selesai: assignmentForm.berlaku_selesai } : {}),
      },
    });
  };

  return (
    <section className="hris-page space-y-5" aria-labelledby="unit-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="unit-title" className="text-2xl font-bold">
            Struktur Organisasi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Lihat hubungan pimpinan unit, Koordinator, Subkoordinator, kelompok pengujian, laboratorium, dan personel. Daftar unit tetap tersedia di bawah bagan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pageTab === "daftar" && view === "draft" && period && selectedDraftCount > 0 && <Button variant="outline" onClick={() => setPublishOpen(true)}>Tinjau & tetapkan {period}</Button>}
          {pageTab === "daftar" && view !== "riwayat" && <Button variant="outline" onClick={() => {
            const latestYear = activeYears.at(-1) ?? new Date().getFullYear();
            setCloneSource(String(latestYear));
            setCloneTarget(String(latestYear + 1));
            setCloneOpen(true);
          }}>Siapkan periode baru</Button>}
          {pageTab === "daftar" && view !== "riwayat" && <Button
            onClick={() => {
              setSelected(null);
              setForm({ kode_unit: "", kode_dpm: "", nama_unit: "", tipe_unit: "KOORDINATOR", tahun_periode: period || String(new Date().getFullYear()), program_nama: "BU", identitas_unit_id: "", id_parent_unit: "", id_kepala_unit: "", deskripsi: "" });
              setFormOpen(true);
            }}
          >
            Tambah Unit
          </Button>}
        </div>
      </header>
      <div className="space-y-5">
        <div role="tablist" aria-label="Tampilan unit kerja" className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          <button type="button" role="tab" aria-selected={pageTab === "daftar"} onClick={() => setPageTab("daftar")} className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${pageTab === "daftar" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Daftar unit</button>
          <button type="button" role="tab" aria-selected={pageTab === "bagan"} onClick={() => setPageTab("bagan")} className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${pageTab === "bagan" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Bagan organisasi</button>
        </div>
        {pageTab === "bagan" && <Card>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-800">Bagan silsilah unit</p>
                <h2 className="mt-1 text-xl font-semibold">Struktur organisasi - {structureYear}</h2>
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Klik kartu unit untuk membuka unit turunannya dan kelompok yang dipetakan. Klik kelompok untuk membuka laboratorium serta anggota yang tercatat.</p>
              </div>
              <label className="grid gap-1 text-sm font-medium">Lihat tahun organisasi
                <select className="h-10 min-w-48 rounded-md border bg-background px-3" value={String(structureYear)} onChange={(e) => { setStructurePeriod(e.target.value); setSelectedStructureUnitId(""); setSelectedStructureGroupId(""); }}>
                  {availableYears.map((year) => <option key={year} value={String(year)}>{year}{activeYears.includes(year) ? " - berlaku" : " - arsip/persiapan"}</option>)}
                  {availableYears.length === 0 && <option value={String(structureYear)}>{structureYear}</option>}
                </select>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Unit", structureUnits.length, "Versi unit pada tahun terpilih"],
                ["Kelompok", structureGroups.length, "Kelompok pengujian pada tahun terpilih"],
                ["Laboratorium", structureLabs.length, "Laboratorium pada tahun terpilih"],
                ["Belum terpetakan", unmappedGroups.length + unmappedLabs.length, unmappedGroups.length + " kelompok, " + unmappedLabs.length + " laboratorium"],
              ].map(([label, value, detail]) => <div key={String(label)} className="rounded-xl border bg-slate-50/70 p-3">
                <p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p>
              </div>)}
            </div>
            {(unitLookup.isLoading || structureGroupsQuery.isLoading || structureLabsQuery.isLoading)
              ? <p className="rounded-lg border bg-slate-50 p-8 text-center text-sm text-muted-foreground">Memuat bagan organisasi...</p>
              : <OrganizationChart
                  year={structureYear}
                  units={structureUnits}
                  groups={structureGroups}
                  labs={structureLabs}
                  selectedUnitId={selectedStructureUnitId}
                  onSelectUnit={setSelectedStructureUnitId}
                  selectedGroupId={selectedStructureGroupId}
                  onSelectGroup={setSelectedStructureGroupId}
                />}
            {(structureGroupsQuery.isError || structureLabsQuery.isError || unitLookup.isError) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">Sebagian data bagan gagal dimuat. Muat ulang halaman untuk mencoba kembali.</p>}
            <div className="grid gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-sky-950">Cara membaca hubungan</h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-5 text-sky-950">
                  <li><b>Koordinator ke Subkoordinator:</b> hubungan induk unit.</li>
                  <li><b>Unit ke Kelompok pengujian:</b> pemetaan unit pada master kelompok.</li>
                  <li><b>Kelompok ke Laboratorium:</b> pemetaan kelompok pada master laboratorium.</li>
                  <li><b>Kelompok ke Ketua/anggota:</b> daftar personel yang ditugaskan ke kelompok.</li>
                </ul>
                <p className="mt-2 border-t border-sky-200 pt-2 text-xs leading-5 text-sky-950">Kepala unit tampil di kartu masing-masing. Pimpinan organisasi belum menjadi node tersendiri pada master; kotak paling atas hanya pembungkus bagan.</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-sky-950">Pemetaan yang belum lengkap</h3>
                <p className="mt-2 text-xs leading-5 text-sky-950">Data yang belum cocok dengan unit atau kelompok pada tahun ini ditampilkan terpisah. Sistem tidak menyimpulkan hubungan dari nama atau kode.</p>
                <details className="mt-2 rounded-lg border border-sky-200 bg-white p-3">
                  <summary className="cursor-pointer text-sm font-medium">Lihat daftar kelompok dan laboratorium belum terpetakan</summary>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kelompok tanpa unit yang cocok</h4>{unmappedGroups.length ? <ul className="mt-2 space-y-1">{unmappedGroups.map((group: any) => <li key={group.id} className="rounded bg-slate-50 px-2 py-1.5 text-xs">{group.nama} <span className="text-muted-foreground">({group.kode})</span></li>)}</ul> : <p className="mt-2 text-xs text-muted-foreground">Semua kelompok sudah terpetakan.</p>}</div>
                    <div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Laboratorium tanpa kelompok/unit yang cocok</h4>{unmappedLabs.length ? <ul className="mt-2 space-y-1">{unmappedLabs.map((lab: any) => <li key={lab.id} className="rounded bg-slate-50 px-2 py-1.5 text-xs">{lab.nama} <span className="text-muted-foreground">({lab.kode})</span></li>)}</ul> : <p className="mt-2 text-xs text-muted-foreground">Semua laboratorium sudah terpetakan.</p>}</div>
                  </div>
                  <Link className="mt-3 inline-flex text-xs font-medium text-sky-800 underline underline-offset-4" href="/dashboard/master-pengujian">Buka Master Referensi Pengujian untuk meninjau pemetaan</Link>
                </details>
              </div>
            </div>
          </CardContent>
        </Card>}
        {pageTab === "daftar" && <Card>
        <CardContent className="space-y-4">
          {list.isLoading ? (
            <p role="status">Memuat unit kerja…</p>
          ) : list.isError ? (
            <EmptyData
              label="Data unit kerja belum dapat dimuat."
              action={
                <Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()}>
                  Coba lagi
                </Button>
              }
            />
          ) : (
            <>
            <section className="rounded-lg border border-sky-200 bg-sky-50 p-4" aria-label="Panduan pengelolaan unit kerja">
              <h2 className="font-semibold text-slate-900">Cara menyiapkan data organisasi</h2>
              <div className="mt-3 grid gap-4 text-sm md:grid-cols-3">
                <div><p className="font-medium">1. Siapkan periode</p><p className="mt-1 text-muted-foreground">Salin unit aktif menjadi Draft. Versi baru memiliki ID sendiri; transaksi lama tetap menyimpan ID versi sebelumnya.</p></div>
                <div><p className="font-medium">2. Tinjau dan hubungkan unit</p><p className="mt-1 text-muted-foreground">Perbarui kode, nama, dan parent. Hubungkan histori jika unitnya berlanjut. Unit baru atau hasil pemekaran memakai identitas baru.</p></div>
                <div><p className="font-medium">3. Plot pegawai dan akses</p><p className="mt-1 text-muted-foreground">Unit pegawai diatur pada Data Pegawai. Jabatan organisasi dicatat lewat Penugasan. Role login diatur terpisah pada Pengguna.</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 border-t border-sky-200 pt-3 text-sm">
                <Link className="font-medium text-sky-800 underline underline-offset-4" href="/dashboard/pegawai">Atur unit pegawai</Link>
                <Link className="font-medium text-sky-800 underline underline-offset-4" href="/dashboard/pengguna">Atur role dan akun pengguna</Link>
              </div>
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Daftar versi unit" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
                {([
                  ["aktif", "Berlaku untuk transaksi"],
                  ["riwayat", "Tahun sebelumnya"],
                  ["draft", "Persiapan periode baru"],
                ] as const).map(([key, label]) => (
                  <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => { setView(key); setPeriod(key === "aktif" ? String(new Date().getFullYear()) : ""); setPage(1); }} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${view === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="max-w-xl text-xs text-muted-foreground">{view === "aktif" ? "Unit dengan status Berlaku dapat dipilih saat membuat transaksi baru. Ini menunjukkan versi yang dipakai sekarang." : view === "riwayat" ? "Versi periode lampau disimpan untuk membaca transaksi lama. Data arsip tidak dihapus dan tidak muncul pada transaksi baru." : "Salinan struktur untuk tahun berikutnya. Periksa nama, induk, kepala unit, dan hubungkan perubahan sebelum menetapkannya berlaku."}</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">
                Tahun {view === "riwayat" ? "arsip" : view === "draft" ? "persiapan" : "berlaku"}
                <select className="h-10 min-w-48 rounded-md border bg-background px-3" value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}>
                  <option value="">Semua tahun</option>
                  {availableYears.map((year) => <option key={year} value={String(year)}>{year}</option>)}
                </select>
              </label>
              <span className="pb-2 text-xs text-muted-foreground">{view === "riwayat" ? "Hubungkan dua tahun hanya jika memang unit yang sama dan berlanjut." : view === "draft" ? "Perubahan pada draft belum mengubah pilihan unit di transaksi." : "Setiap tahun memakai versi tersendiri agar transaksi lama tetap terlacak."}</span>
            </div>
            <div className="border-t pt-4">
              <div className="mb-3"><h2 className="font-semibold">Daftar unit kerja</h2><p className="mt-1 text-xs text-muted-foreground">Tabel ringkas untuk mencari dan mengelola versi unit.</p></div>
            <DataTable
              columns={[
                { key: "nama_unit", header: "Unit kerja", render: (row: any) => {
                  const years = lineageYears(row);
                  return <div className="min-w-48"><p className="font-medium">{row.nama_unit}</p><p className="text-xs text-muted-foreground">{row.kode_unit}{row.kode_dpm ? " - DPM " + row.kode_dpm : ""}{years.length > 1 ? " - riwayat " + years.join(" / ") : ""}</p></div>;
                } },
                { key: "tipe_unit", header: "Jenis", render: (row: any) => row.tipe_unit === "SUB_KOORDINATOR" ? "Subkoordinator" : /spi/i.test(row.nama_unit ?? "") ? "SPI" : "Koordinator" },
                { key: "parent_unit_id", header: "Unit induk", render: (row: any) => row.parent_unit_id ? unitNames.get(String(row.parent_unit_id))?.nama_unit ?? "Induk periode lain" : "Unit tingkat atas" },
                { key: "tahun_periode", header: "Tahun", render: (row: any) => row.tahun_periode ?? "Lama" },
                { key: "kepala_unit_nama", header: "Kepala unit", render: (row: any) => row.kepala_unit_nama || <span className="text-muted-foreground">Belum ditetapkan</span> },
                { key: "status_aktif", header: "Status", render: (row: any) => row.status_aktif === "AKTIF" ? "Berlaku" : row.status_aktif === "DRAFT" ? "Persiapan" : "Arsip" },
                {
                  key: "actions",
                  header: "Aksi",
                  filterable: false,
                  render: (row: any) => (
                    <div className="flex gap-1">
                      {view === "riwayat" ? (
                        <Button size="sm" variant="outline" onClick={() => { setHistoryLinkUnit(row); setHistoryLinkIdentity(""); }}>Hubungkan riwayat</Button>
                      ) : (
                        <>
                          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>Ubah</Button>
                          <Button size="sm" variant="outline" onClick={() => {
                            setAssignmentUnit(row);
                            setAssignmentMessage("");
                            setAssignmentForm({ pegawai_id: "", jabatan_peran: "", berlaku_mulai: String(row.tahun_periode ?? new Date().getFullYear()) + "-01-01", berlaku_selesai: "" });
                          }}>Catat jabatan</Button>
                          <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={() => {
                            if (confirm("Nonaktifkan unit " + row.nama_unit + "?")) remove.mutate(String(row.id));
                          }}>Nonaktifkan</Button>
                        </>
                      )}
                    </div>
                  ),
                },
              ]}
              rows={rows}
              rowKey={(row: any) => row.id}
              searchValue={search}
              searchPlaceholder="Cari kode atau nama unit"
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              filters={[
                {
                  field: "tipe_unit",
                  label: "Tipe unit",
                  options: [
                    { label: "Koordinator", value: "KOORDINATOR" },
                    { label: "Sub Koordinator", value: "SUB_KOORDINATOR" },
                  ],
                },
              ]}
              filterValues={{ tipe_unit: type || "__all" }}
              onFilterChange={(field, value) => {
                if (field === "tipe_unit") setType(value === "__all" ? "" : value);
                setPage(1);
              }}
              remoteSearch
              pagination={{ page, pageSize: 10, total: pagination.total_datas ?? rows.length, totalPages: pagination.total_pages ?? 1, onPageChange: setPage, onPageSizeChange: () => undefined }}
              emptyMessage={view === "aktif" ? "Tidak ada versi unit aktif untuk filter ini." : view === "riwayat" ? "Belum ada versi unit yang diarsipkan." : "Belum ada draft periode."}
            />
            </div>
            </>
          )}
        </CardContent>
        </Card>}
      </div>
      {cloneOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="copy-period-title" className="w-full max-w-lg space-y-4 rounded-xl bg-background p-6 shadow-xl">
            <div>
              <h2 id="copy-period-title" className="text-lg font-semibold">Siapkan periode organisasi</h2>
              <p className="mt-1 text-sm text-muted-foreground">Salin unit aktif sebagai draft periode baru. Identitas unit dan hierarki diteruskan, sementara kepala unit tidak disalin agar penanggung jawab dikonfirmasi ulang.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">Salin dari periode
                <select className="h-10 rounded-md border bg-background px-3" value={cloneSource} onChange={(e) => setCloneSource(e.target.value)}>
                  {activeYears.map((year) => <option key={year} value={String(year)}>{year}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">Periode baru
                <Input type="number" min={2000} max={2200} value={cloneTarget} onChange={(e) => setCloneTarget(e.target.value)} />
              </label>
            </div>
            {copyPeriod.isError && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{(copyPeriod.error as any)?.message ?? "Periode gagal disiapkan."}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCloneOpen(false)}>Batal</Button>
              <Button type="button" disabled={copyPeriod.isPending || !cloneSource || !cloneTarget || Number(cloneTarget) <= Number(cloneSource)} onClick={() => copyPeriod.mutate({ tahun_sumber: Number(cloneSource), tahun_tujuan: Number(cloneTarget) })}>
                {copyPeriod.isPending ? "Menyiapkan…" : "Salin sebagai draft"}
              </Button>
            </div>
          </section>
        </div>
      )}
      {publishOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="publish-period-title" className="w-full max-w-lg space-y-4 rounded-xl bg-background p-6 shadow-xl">
            <div>
              <h2 id="publish-period-title" className="text-lg font-semibold">Tetapkan periode {period}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{selectedDraftCount} unit Draft akan tersedia untuk transaksi baru. Unit periode lebih lama dinonaktifkan dari pilihan baru, tetapi tetap tersimpan untuk membaca histori transaksi.</p>
            </div>
            {publishPeriod.isError && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{(publishPeriod.error as any)?.message ?? "Periode gagal ditetapkan."}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPublishOpen(false)}>Kembali</Button>
              <Button type="button" disabled={publishPeriod.isPending || !period} onClick={() => publishPeriod.mutate({ tahun_periode: Number(period) })}>{publishPeriod.isPending ? "Menetapkan…" : "Tetapkan periode"}</Button>
            </div>
          </section>
        </div>
      )}
      {historyLinkUnit && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="history-link-title" className="w-full max-w-xl space-y-4 rounded-xl bg-background p-6 shadow-xl">
            <div>
              <h2 id="history-link-title" className="text-lg font-semibold">Hubungkan versi unit lama</h2>
              <p className="mt-1 text-sm text-muted-foreground">{historyLinkUnit.nama_unit} · {historyLinkUnit.tahun_periode ?? "Tanpa periode"}. Hubungkan hanya jika secara organisasi ini unit yang sama. Nama dan ID versi lama tidak berubah.</p>
            </div>
            <label className="grid gap-1 text-sm">Versi unit yang berlanjut
              <select className="h-10 rounded-md border bg-background px-3" value={historyLinkIdentity} onChange={(e) => setHistoryLinkIdentity(e.target.value)}>
                <option value="">Pilih versi unit pada periode lain</option>
                {historyIdentityCandidates.map((unit: any) => <option key={unit.identitas_unit_id} value={unit.identitas_unit_id}>{lineageYears(unit).join(" → ")} · {unit.kode_unit} · {unit.nama_unit}</option>)}
              </select>
            </label>
            {historyIdentityCandidates.length === 0 && <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada versi periode lain yang bisa ditautkan. Buat versi unit tujuan terlebih dahulu, lalu kembali ke tab ini.</p>}
            {update.isError && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{(update.error as any)?.message ?? "Riwayat unit gagal ditautkan."}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setHistoryLinkUnit(null)}>Batal</Button>
              <Button type="button" disabled={!historyLinkIdentity || update.isPending} onClick={() => update.mutate({ id: String(historyLinkUnit.id), data: { identitas_unit_id: historyLinkIdentity } })}>{update.isPending ? "Menyimpan…" : "Simpan hubungan"}</Button>
            </div>
          </section>
        </div>
      )}
      {formOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form aria-label={selected ? "Edit unit kerja" : "Tambah unit kerja"} onSubmit={submit} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-auto rounded-xl bg-background p-6 shadow-xl">
            <h2 className="text-lg font-semibold">{selected ? "Ubah Unit" : "Tambah Unit"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-sm">
                Kode Unit
                <Input required value={form.kode_unit} onChange={(e) => setForm((f) => ({ ...f, kode_unit: e.target.value }))} />
              </label>
              <label className="block space-y-1 text-sm">
                Kode DPM (opsional)
                <Input value={form.kode_dpm} onChange={(e) => setForm((f) => ({ ...f, kode_dpm: e.target.value }))} />
              </label>
            </div>
            {!selected && (
              <label className="block space-y-1 text-sm">
                Periode versi
                <Input type="number" min={2000} max={2200} required value={form.tahun_periode} onChange={(e) => setForm((f) => ({ ...f, tahun_periode: e.target.value }))} />
                <span className="text-xs text-muted-foreground">Gunakan periode baru saat struktur organisasi berubah. Unit lama tetap tersimpan untuk histori.</span>
              </label>
            )}
            {(selected || form.tahun_periode) && (
              <label className="block space-y-1 text-sm">
                {selected ? "Hubungkan histori versi unit" : "Unit berlanjut dari (opsional)"}
                <select className="h-10 w-full rounded-md border bg-background px-3" value={form.identitas_unit_id} onChange={(e) => setForm((f) => ({ ...f, identitas_unit_id: e.target.value }))}>
                  {!selected && <option value="">Unit baru / belum dipetakan</option>}
                  {identitySelectOptions.map((unit: any) => (
                    <option key={unit.identitas_unit_id} value={unit.identitas_unit_id}>{lineageYears(unit).join(" → ")} · {unit.kode_unit} · {unit.nama_unit}</option>
                  ))}
                </select>
                <span className="text-xs text-muted-foreground">{selected ? "Menghubungkan histori tidak mengubah ID versi unit yang dipakai transaksi." : "Pilih hanya jika ini kelanjutan unit yang sama. Unit hasil pemecahan atau unit baru memakai identitas baru."}</span>
              </label>
            )}
            <label className="block space-y-1 text-sm">
              Program Nama
              <select className="h-10 w-full rounded-md border bg-background px-3" value={form.program_nama} onChange={(e) => setForm((f) => ({ ...f, program_nama: e.target.value }))}>
                <option value="BU">BU</option>
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              Nama Unit
              <Input required value={form.nama_unit} onChange={(e) => setForm((f) => ({ ...f, nama_unit: e.target.value }))} />
            </label>
            <label className="block space-y-1 text-sm">
              Tipe Unit
              <select className="h-10 w-full rounded-md border bg-background px-3" value={form.tipe_unit} onChange={(e) => setForm((f) => ({ ...f, tipe_unit: e.target.value, id_parent_unit: "" }))}>
                <option value="KOORDINATOR">Koordinator</option>
                <option value="SUB_KOORDINATOR">Sub Koordinator</option>
              </select>
            </label>
            {form.tipe_unit === "SUB_KOORDINATOR" && (
              <label className="block space-y-1 text-sm">
                Unit Koordinator
                <select required className="h-10 w-full rounded-md border bg-background px-3" value={form.id_parent_unit} onChange={(e) => setForm((f) => ({ ...f, id_parent_unit: e.target.value }))}>
                  <option value="">Pilih unit</option>
                  {units.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.kode_unit} — {u.nama_unit}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1 text-sm">
              Kepala Unit
              <select className="h-10 w-full rounded-md border bg-background px-3" value={form.id_kepala_unit} onChange={(e) => setForm((f) => ({ ...f, id_kepala_unit: e.target.value }))}>
                <option value="">Pilih pegawai</option>
                {employees.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} — {p.nip_nik}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              Deskripsi
              <textarea className="min-h-20 w-full rounded-md border bg-background p-2" value={form.deskripsi} onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))} />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>
                Simpan
              </Button>
            </div>
          </form>
        </div>
      )}
      {assignmentUnit && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="unit-assignment-title" className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-auto rounded-xl bg-background p-6 shadow-xl">
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 id="unit-assignment-title" className="text-lg font-semibold">Riwayat penugasan</h2>
                <p className="mt-1 text-sm text-muted-foreground">{assignmentUnit.nama_unit} · Periode {assignmentUnit.tahun_periode ?? "tanpa periode"}. Jabatan organisasi dicatat terpisah dari role akses aplikasi.</p>
              </div>
              <Button type="button" variant="outline" onClick={() => setAssignmentUnit(null)}>Tutup</Button>
            </header>
            <form onSubmit={submitAssignment} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm sm:col-span-2">Pegawai
                <select required className="h-10 rounded-md border bg-background px-3" value={assignmentForm.pegawai_id} onChange={(e) => setAssignmentForm((f) => ({ ...f, pegawai_id: e.target.value }))}>
                  <option value="">Pilih pegawai</option>
                  {employees.map((employee: any) => <option key={employee.id} value={employee.id}>{employee.nama}{employee.nip_nik ? ` · ${employee.nip_nik}` : ""}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">Jabatan / peran organisasi
                <Input required maxLength={120} placeholder="Contoh: Koordinator, Subkoordinator, Ketua Kelompok" value={assignmentForm.jabatan_peran} onChange={(e) => setAssignmentForm((f) => ({ ...f, jabatan_peran: e.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">Berlaku mulai
                <Input required type="date" value={assignmentForm.berlaku_mulai} onChange={(e) => setAssignmentForm((f) => ({ ...f, berlaku_mulai: e.target.value }))} />
              </label>
              <label className="grid gap-1 text-sm">Berlaku sampai (opsional)
                <Input type="date" value={assignmentForm.berlaku_selesai} onChange={(e) => setAssignmentForm((f) => ({ ...f, berlaku_selesai: e.target.value }))} />
              </label>
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <p className="text-sm text-muted-foreground">Tanggal berlaku disimpan sebagai riwayat, tidak mengubah transaksi lama.</p>
                <Button type="submit" disabled={addAssignment.isPending || assignmentUnit.tahun_periode == null}>{addAssignment.isPending ? "Menyimpan…" : "Catat penugasan"}</Button>
              </div>
            </form>
            {assignmentMessage && <p className="text-sm text-muted-foreground" role="status">{assignmentMessage}</p>}
            <div className="overflow-hidden rounded-lg border">
              {assignmentsQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Memuat riwayat…</p> : assignmentRows.length ? (
                <div className="divide-y">
                  {assignmentRows.map((assignment: any) => (
                    <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <p className="font-medium">{assignment.pegawai?.nama ?? "Pegawai tidak ditemukan"} · {assignment.jabatan_peran}</p>
                        <p className="text-sm text-muted-foreground">{String(assignment.berlaku_mulai).slice(0, 10)} – {assignment.berlaku_selesai ? String(assignment.berlaku_selesai).slice(0, 10) : "Masih berlaku"}</p>
                      </div>
                      {!assignment.berlaku_selesai && <Button size="sm" variant="outline" disabled={closeAssignment.isPending} onClick={() => {
                        const today = new Date();
                        const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
                        closeAssignment.mutate({ id: assignment.id, date });
                      }}>Akhiri hari ini</Button>}
                    </div>
                  ))}
                </div>
              ) : <p className="p-4 text-sm text-muted-foreground">Belum ada riwayat penugasan. Data kepala unit lama tetap tersimpan di versi unitnya.</p>}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
