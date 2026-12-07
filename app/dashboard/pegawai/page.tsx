"use client";

import { useEffect, useMemo, useState } from "react";
import { UserRoundPlus, Eye, Pencil, UserRoundX } from "lucide-react";
import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table/DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/lib/api/hooks";
import { EmptyData } from "@/components/loading/EmptyData";

const unwrap = (v: any) => v?.data ?? v;

export default function PegawaiPage() {
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [tipe, setTipe] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ kode_personel: "", nip_nik: "", nama: "", tipe_pegawai: "", ta_kategori: "BIASA", jabatan: "", email: "", telepon: "", tanggal_mulai: "", unit_kerja_id: "", fungsi: "", kode_fungsi: "", nama_laboratorium: "", status_kepegawaian: "" });
  const currentUser = useCurrentUser();
  const role = currentUser.data?.role?.toLowerCase() ?? "";
  useEffect(() => setMounted(true), []);
  const canEdit = mounted && role === "superadmin";
  const params = useMemo(() => ({ query: search || undefined, page, limit: 10, tipe_pegawai: tipe || undefined, status_aktif: status || undefined }) as any, [search, page, tipe, status]);
  const list = use_query({
    tag: "masterPegawai",
    method: "pegawaiGetGetDataControllerGetData",
    params,
    queryFn: async (p) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiGetGetDataControllerGetData(p) as any;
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
  const payload: any = unwrap(list.data);
  const rows: any[] = payload?.data ?? [];
  const pagination = payload?.pagination ?? {};
  const units: any[] = unwrap(unitLookup.data)?.data ?? [];
  const refreshKey = apiQueryKeys.resource("masterPegawai");
  const create = use_mutation({
    tag: "masterPegawai",
    method: "pegawaiPostControllerCreate",
    mutationFn: async (data: any) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiPostControllerCreate(data) as any;
    },
    invalidateKeys: [refreshKey],
    onSuccess: () => setFormOpen(false),
  });
  const update = use_mutation({
    tag: "masterPegawai",
    method: "pegawaiPutControllerUpdate",
    mutationFn: async ({ id, data }: any) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiPutControllerUpdate(id, data) as any;
    },
    invalidateKeys: [refreshKey],
    onSuccess: () => setFormOpen(false),
  });
  const deactivate = use_mutation({
    tag: "masterPegawai",
    method: "pegawaiDeleteControllerRemove",
    mutationFn: async (id: string) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiDeleteControllerRemove(id) as any;
    },
    invalidateKeys: [refreshKey],
  });
  const detail = use_query({
    tag: "masterPegawai",
    method: "pegawaiGetGetDetailControllerGetDetail",
    params: selected?.id ?? "",
    enabled: Boolean(selected?.id),
    queryFn: async (id: string) => {
      setBrowserToken();
      return browserApi.masterPegawai.pegawaiGetGetDetailControllerGetDetail(id) as any;
    },
  });
  const openEdit = (row: any) => {
    setSelected(row);
    setForm({
      kode_personel: row.kode_personel ?? "",
      nip_nik: row.nip_nik ?? "",
      nama: row.nama ?? "",
      tipe_pegawai: row.tipe_pegawai ?? "",
      ta_kategori: row.ta_kategori ?? "BIASA",
      jabatan: row.jabatan ?? "",
      email: row.email ?? "",
      telepon: row.telepon ?? "",
      tanggal_mulai: row.tanggal_mulai?.slice(0, 10) ?? "",
      unit_kerja_id: row.unit_kerja?.id ?? row.unit_kerja_id ?? "",
      fungsi: row.fungsi ?? "",
      kode_fungsi: row.kode_fungsi ?? "",
      nama_laboratorium: row.nama_laboratorium ?? "",
      status_kepegawaian: row.status_kepegawaian ?? "",
    });
    setFormOpen(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = {
      ...form,
      tipe_pegawai: form.tipe_pegawai || null,
      tanggal_mulai: form.tanggal_mulai || null,
      unit_kerja_id: form.unit_kerja_id || null,
      fungsi: form.fungsi || null,
      kode_fungsi: form.kode_fungsi || null,
      nama_laboratorium: form.nama_laboratorium || null,
      status_kepegawaian: form.status_kepegawaian || null,
    };
    selected ? update.mutate({ id: String(selected.id), data }) : create.mutate(data);
  };

  return (
    <section className="hris-page space-y-5" aria-labelledby="pegawai-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="pegawai-title" className="text-2xl font-bold">
            Data Pegawai
          </h1>
              <p className="mt-1 text-sm text-muted-foreground">Satu direktori personel untuk akun aplikasi dan pelaksana pengujian. Data lab atau fungsi boleh kosong bila tidak tersedia.</p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setSelected(null);
              setForm({ kode_personel: "", nip_nik: "", nama: "", tipe_pegawai: "", ta_kategori: "BIASA", jabatan: "", email: "", telepon: "", tanggal_mulai: "", unit_kerja_id: "", fungsi: "", kode_fungsi: "", nama_laboratorium: "", status_kepegawaian: "" });
              setFormOpen(true);
            }}
          >
            <UserRoundPlus className="mr-2 size-4" />
            Tambah Pegawai
          </Button>
        )}
      </header>
      <Card>
        <CardContent className="space-y-4">
          {list.isLoading ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">
              Memuat data pegawai…
            </p>
          ) : list.isError ? (
            <EmptyData label="Data pegawai belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()}>Coba lagi</Button>} />
          ) : (
            <DataTable
              columns={[
                { key: "kode_personel", header: "Kode personel", render: (r: any) => r.kode_personel ?? "—" },
                { key: "nip_nik", header: "NIP/NIK", render: (r: any) => r.nip_nik ?? "—" },
                { key: "nama", header: "Nama", render: (r: any) => <span className="font-medium">{r.nama}</span> },
                { key: "unit_kerja", header: "Unit kerja", render: (r: any) => r.unit_kerja?.nama_unit ?? "—" },
                { key: "fungsi", header: "Fungsi", render: (r: any) => r.fungsi ?? "—" },
                { key: "nama_laboratorium", header: "Laboratorium", render: (r: any) => r.nama_laboratorium ?? "—" },
                { key: "status_aktif", header: "Status", render: (r: any) => r.status_aktif },
                {
                  key: "actions",
                  header: "Aksi",
                  filterable: false,
                  render: (r: any) => (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Detail ${r.nama}`} onClick={() => setSelected(r)}>
                        <Eye className="size-4" />
                      </Button>
                      {canEdit && (
                        <>
                          <Button variant="ghost" size="icon" aria-label={`Edit ${r.nama}`} onClick={() => openEdit(r)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Nonaktifkan ${r.nama}`}
                            onClick={() => {
                              if (confirm(`Nonaktifkan ${r.nama}?`)) deactivate.mutate(String(r.id));
                            }}
                          >
                            <UserRoundX className="size-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  ),
                },
              ]}
              rows={rows}
              rowKey={(r: any) => r.id}
              searchValue={search}
              searchPlaceholder="Cari nama atau NIP/NIK"
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              filters={[
                { field: "tipe_pegawai", label: "Tipe pegawai", options: ["PNS", "ASN", "OUTSOURCING", "TA"].map((value) => ({ label: value, value })) },
                { field: "status_aktif", label: "Status pegawai", options: ["AKTIF", "NONAKTIF"].map((value) => ({ label: value, value })) },
              ]}
              filterValues={{ tipe_pegawai: tipe || "__all", status_aktif: status || "__all" }}
              onFilterChange={(field, value) => {
                if (field === "tipe_pegawai") setTipe(value === "__all" ? "" : value);
                if (field === "status_aktif") setStatus(value === "__all" ? "" : value);
                setPage(1);
              }}
              remoteSearch
              pagination={{ page, pageSize: 10, total: pagination.total_datas ?? rows.length, totalPages: pagination.total_pages ?? 1, onPageChange: setPage, onPageSizeChange: () => undefined }}
              emptyMessage="Tidak ada data pegawai."
            />
          )}
        </CardContent>
      </Card>
      {formOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation">
          <form onSubmit={submit} aria-label={selected ? "Edit pegawai" : "Tambah pegawai"} className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-auto rounded-xl bg-background p-6 shadow-xl">
            <h2 className="text-lg font-semibold">{selected ? "Edit Pegawai" : "Tambah Pegawai"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["kode_personel", "Kode personel JLT"],
                  ["nip_nik", "NIP/NIK"],
                  ["nama", "Nama"],
                  ["jabatan", "Jabatan"],
                  ["email", "Email"],
                  ["telepon", "Telepon"],
                  ["tanggal_mulai", "Tanggal mulai"],
                  ["fungsi", "Fungsi"],
                  ["kode_fungsi", "Kode fungsi"],
                  ["nama_laboratorium", "Laboratorium"],
                  ["status_kepegawaian", "Status kepegawaian"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="space-y-1 text-sm">
                  {label}
                  <Input
                    type={key === "tanggal_mulai" ? "date" : "text"}
                    required={key === "nama" || (key === "nip_nik" && !form.kode_personel) || (key === "kode_personel" && !form.nip_nik)}
                    value={(form as any)[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                </label>
              ))}
              <label className="space-y-1 text-sm">
                Unit kerja
                <select className="h-10 w-full rounded-md border bg-background px-3" value={form.unit_kerja_id} onChange={(e) => setForm((f) => ({ ...f, unit_kerja_id: e.target.value }))}>
                  <option value="">Tidak ditetapkan</option>
                  {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.kode_unit} · {unit.nama_unit}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                Tipe pegawai
                <select className="h-10 w-full rounded-md border bg-background px-3" value={form.tipe_pegawai} onChange={(e) => setForm((f) => ({ ...f, tipe_pegawai: e.target.value }))}>
                  <option value="">Belum diklasifikasikan</option>
                  {["PNS", "ASN", "OUTSOURCING", "TA"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {form.tipe_pegawai === "TA" && (
                <label className="space-y-1 text-sm">
                  Kategori TA
                  <select className="h-10 w-full rounded-md border bg-background px-3" value={form.ta_kategori} onChange={(e) => setForm((f) => ({ ...f, ta_kategori: e.target.value }))}>
                    {["BIASA", "KOORDINATOR", "SUBKOORDINATOR"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {selected ? "Simpan" : "Tambah"}
              </Button>
            </div>
          </form>
        </div>
      )}
      {selected && !formOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setSelected(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="detail-title" className="w-full max-w-lg rounded-xl bg-background p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="detail-title" className="text-lg font-semibold">
              Detail Pegawai
            </h2>
            <p className="mt-4">
              <b>Nama:</b> {unwrap(detail.data)?.nama ?? selected.nama}
            </p>
            <p className="mt-2">
              <b>NIP/NIK:</b> {unwrap(detail.data)?.nip_nik ?? selected.nip_nik ?? "—"}
            </p>
            <p className="mt-2">
              <b>Tipe:</b> {unwrap(detail.data)?.tipe_pegawai ?? selected.tipe_pegawai}
            </p>
            <p className="mt-2"><b>Kode personel:</b> {unwrap(detail.data)?.kode_personel ?? selected.kode_personel ?? "—"}</p>
            <p className="mt-2"><b>Unit kerja:</b> {unwrap(detail.data)?.unit_kerja?.nama_unit ?? selected.unit_kerja?.nama_unit ?? "—"}</p>
            <p className="mt-2"><b>Fungsi:</b> {unwrap(detail.data)?.fungsi ?? selected.fungsi ?? "—"} {unwrap(detail.data)?.kode_fungsi ?? selected.kode_fungsi ?? ""}</p>
            <p className="mt-2"><b>Laboratorium:</b> {unwrap(detail.data)?.nama_laboratorium ?? selected.nama_laboratorium ?? "—"}</p>
            <p className="mt-2"><b>Status kepegawaian:</b> {unwrap(detail.data)?.status_kepegawaian ?? selected.status_kepegawaian ?? "—"}</p>
            <p className="mt-2">
              <b>Status:</b> {unwrap(detail.data)?.status_aktif ?? selected.status_aktif}
            </p>
            <div className="mt-5 flex justify-end">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Tutup
              </Button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
