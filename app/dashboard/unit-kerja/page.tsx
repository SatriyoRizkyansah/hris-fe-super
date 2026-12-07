"use client";

import { useMemo, useState } from "react";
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

const unwrap = (value: any) => value?.data ?? value;

export default function UnitKerjaPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [period, setPeriod] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ kode_unit: "", nama_unit: "", tipe_unit: "KOORDINATOR", tahun_periode: String(new Date().getFullYear()), program_nama: "BU", id_parent_unit: "", id_kepala_unit: "", deskripsi: "" });
  const params = useMemo(() => ({ query: search || undefined, page, limit: 10, tipe_unit: type || undefined, tahun_periode: period ? Number(period) : undefined }) as any, [search, page, type, period]);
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
    params: { page: 1, limit: 500 } as any,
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
    onSuccess: () => setFormOpen(false),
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
  const payload: any = unwrap(list.data) ?? {};
  const rows = payload.data ?? [];
  const pagination = payload.pagination ?? {};
  const lookupPayload: any = unwrap(unitLookup.data) ?? {};
  const unitNames = new Map<string, any>((lookupPayload.data ?? []).map((unit: any) => [String(unit.id), unit]));
  const units = (lookupPayload.data ?? []).filter((row: any) => row.tipe_unit === "KOORDINATOR" && row.id !== selected?.id && (!form.tahun_periode || row.tahun_periode == null || String(row.tahun_periode) === form.tahun_periode));
  const employees = unwrap(people.data)?.data ?? [];
  const openEdit = (row: any) => {
    setSelected(row);
    setForm({ kode_unit: row.kode_unit ?? "", nama_unit: row.nama_unit ?? "", tipe_unit: row.tipe_unit ?? "KOORDINATOR", tahun_periode: row.tahun_periode ? String(row.tahun_periode) : "", program_nama: row.program_nama ?? "BU", id_parent_unit: row.parent_unit_id ?? "", id_kepala_unit: row.id_kepala_unit ?? "", deskripsi: row.deskripsi ?? "" });
    setFormOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = { nama_unit: form.nama_unit, tipe_unit: form.tipe_unit, ...(selected?.tahun_periode != null ? { program_nama: form.program_nama || undefined } : {}), id_parent_unit: form.id_parent_unit || undefined, id_kepala_unit: form.id_kepala_unit || undefined, deskripsi: form.deskripsi || undefined };
    if (selected) update.mutate({ id: String(selected.id), data });
    else create.mutate({ ...data, kode_unit: form.kode_unit, tahun_periode: form.tahun_periode ? Number(form.tahun_periode) : undefined });
  };

  return (
    <section className="hris-page space-y-5" aria-labelledby="unit-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="unit-title" className="text-2xl font-bold">
            Struktur Organisasi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Pengelolaan unit kerja koordinator dan sub koordinator.</p>
        </div>
        <Button
          onClick={() => {
            setSelected(null);
            setForm({ kode_unit: "", nama_unit: "", tipe_unit: "KOORDINATOR", tahun_periode: String(new Date().getFullYear()), program_nama: "BU", id_parent_unit: "", id_kepala_unit: "", deskripsi: "" });
            setFormOpen(true);
          }}
        >
          Tambah Unit
        </Button>
      </header>
      <Card>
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
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">
                Periode organisasi
                <select className="h-10 min-w-48 rounded-md border bg-background px-3" value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}>
                  <option value="">Semua periode dan unit lama</option>
                  {Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - 1 + index).map((year) => <option key={year} value={String(year)}>{year}</option>)}
                </select>
              </label>
              <span className="pb-2 text-xs text-muted-foreground">Versi periode baru dibuat sebagai baris baru agar histori dan transaksi lama tetap terjaga.</span>
            </div>
            <DataTable
              columns={[
                { key: "kode_unit", header: "Kode", render: (row: any) => row.kode_unit },
                { key: "kode_dpm", header: "Kode DPM", render: (row: any) => row.kode_dpm || "—" },
                { key: "tahun_periode", header: "Periode", render: (row: any) => row.tahun_periode ?? "Unit lama" },
                { key: "program_nama", header: "Program Nama", render: (row: any) => row.program_nama ?? "—" },
                {
                  key: "nama_koordinator",
                  header: "Nama Koordinator",
                  render: (row: any) => (
                    <div className="min-w-44">
                      <b>{row.tipe_unit === "KOORDINATOR" ? row.nama_unit : (unitNames.get(String(row.parent_unit_id))?.nama_unit ?? "Koordinator belum ditentukan")}</b>
                      <p className="text-xs text-muted-foreground">{row.tipe_unit === "KOORDINATOR" ? row.kode_unit : (unitNames.get(String(row.parent_unit_id))?.kode_unit ?? "—")}</p>
                    </div>
                  ),
                },
                {
                  key: "nama_subkoordinator",
                  header: "Nama Subkoordinator",
                  render: (row: any) =>
                    row.tipe_unit === "SUB_KOORDINATOR" ? (
                      <div className="min-w-44">
                        <b>{row.nama_unit}</b>
                        <p className="text-xs text-muted-foreground">{row.deskripsi || row.kode_unit}</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    ),
                },
                { key: "tipe_unit", header: "Tipe internal", render: (row: any) => row.tipe_unit },
                { key: "kepala_unit_nama", header: "Kepala Unit", render: (row: any) => row.kepala_unit_nama ?? "—" },
                { key: "jumlah_pegawai_aktif", header: "Pegawai Aktif", render: (row: any) => row.jumlah_pegawai_aktif ?? 0 },
                { key: "status_aktif", header: "Status", render: (row: any) => row.status_aktif },
                {
                  key: "actions",
                  header: "Aksi",
                  filterable: false,
                  render: (row: any) => (
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                        Ubah
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={remove.isPending}
                        onClick={() => {
                          if (confirm(`Nonaktifkan unit ${row.nama_unit}?`)) remove.mutate(String(row.id));
                        }}
                      >
                        Nonaktifkan
                      </Button>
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
              emptyMessage="Tidak ada data unit kerja."
            />
            </>
          )}
        </CardContent>
      </Card>
      {formOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form aria-label={selected ? "Edit unit kerja" : "Tambah unit kerja"} onSubmit={submit} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-auto rounded-xl bg-background p-6 shadow-xl">
            <h2 className="text-lg font-semibold">{selected ? "Ubah Unit" : "Tambah Unit"}</h2>
            {!selected && (
              <label className="block space-y-1 text-sm">
                Kode Unit
                <Input required value={form.kode_unit} onChange={(e) => setForm((f) => ({ ...f, kode_unit: e.target.value }))} />
              </label>
            )}
            {!selected && (
              <label className="block space-y-1 text-sm">
                Periode versi
                <Input type="number" min={2000} max={2200} required value={form.tahun_periode} onChange={(e) => setForm((f) => ({ ...f, tahun_periode: e.target.value }))} />
                <span className="text-xs text-muted-foreground">Gunakan periode baru saat struktur organisasi berubah. Unit lama tetap tersimpan untuk histori.</span>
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
    </section>
  );
}
