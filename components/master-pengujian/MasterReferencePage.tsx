"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Plus, Power, RefreshCw, RotateCcw, Save, Search, UsersRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/table/DataTable";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { use_query } from "@/lib/api/use_query";

type Row = Record<string, any>;
export type Kind = "KELOMPOK" | "LABORATORIUM" | "PERCONTO" | "METODE_UJI" | "TARIF" | "PP_TARIF" | "MAPPING_PENGUJIAN";
type Draft = Record<string, string | boolean>;
export const kinds: { value: Kind; label: string }[] = [
  { value: "KELOMPOK", label: "Kelompok Pengujian" },
  { value: "LABORATORIUM", label: "Laboratorium" },
  { value: "PERCONTO", label: "Jenis Perconto" },
  { value: "METODE_UJI", label: "Metode Uji" },
  { value: "TARIF", label: "Tarif Layanan" },
  { value: "PP_TARIF", label: "Dasar Tarif / PP" },
  { value: "MAPPING_PENGUJIAN", label: "Mapping Pengujian" },
];
const todayYear = new Date().getFullYear();
function blankDraft(): Draft {
  return {
    kode: "",
    nama: "",
    tahun_periode: String(todayYear),
    status_aktif: true,
    status: "AKTIF",
    jenis_perconto: "PERCONTO",
    satuan: "",
    deskripsi: "",
    sifat: "",
    kategori: "",
    parameter_uji: "",
    metode_uji: "",
    tarif: "0",
    harga_min: "",
    harga_max: "",
    nama_pengujian: "",
    bidang: "",
    kelompok_layanan: "",
    jasa_laboratorium: "",
    bahan_produk: "",
    metode: "",
    dokumen: "",
    tahun_berlaku: String(todayYear),
    path_layanan: "",
    unit_kerja_id: "",
    kelompok_id: "",
    perconto_id: "",
    metode_uji_id: "",
    tarif_retail_id: "",
    pp_tarif_id: "",
    parent_id: "",
  };
}
function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}
function isActive(kind: Kind, row: Row) {
  if (kind === "KELOMPOK" || kind === "LABORATORIUM") return row.status_aktif === "AKTIF";
  if (kind === "TARIF") return row.status_aktif === true;
  return row.status === "AKTIF";
}
function statusText(kind: Kind, row: Row) {
  if (kind === "KELOMPOK" || kind === "LABORATORIUM") return row.status_aktif;
  if (kind === "TARIF") return row.status_aktif ? "AKTIF" : "NONAKTIF";
  return row.status;
}
function paginationOf(value: unknown) {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (current.pagination) return current.pagination;
    current = current.data;
  }
  return {};
}
export default function MasterPengujianPage({ initialKind = "KELOMPOK" }: { initialKind?: Kind }) {
  const user = useCurrentUser();
  const admin = String(user.data?.role || "").toLowerCase() === "superadmin";
  const kind = initialKind;
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("");
  const [status, setStatus] = useState("");
  const [unitId, setUnitId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Row | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [memberGroup, setMemberGroup] = useState<Row | null>(null);
  const [memberId, setMemberId] = useState("");
  const [memberRole, setMemberRole] = useState("ANGGOTA");
  const [draft, setDraft] = useState<Draft>(blankDraft());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const list = use_query({
    tag: "masterPengujian",
    method: "referensi-" + kind,
    params: { kind, search, period, status, unitId, page, pageSize },
    enabled: admin,
    queryFn: async (params: any) => {
      const query = new URLSearchParams({ jenis: params.kind, page: String(params.page), limit: String(params.pageSize) });
      if (params.search) query.set("query", params.search);
      if (params.period) query.set("tahun_periode", params.period);
      if (params.status) query.set("status", params.status);
      if (params.unitId && ["KELOMPOK", "LABORATORIUM", "TARIF", "MAPPING_PENGUJIAN"].includes(params.kind)) query.set("unit_kerja_id", params.unitId);
      return requestHrisApi("/api/master-pengujian/referensi?" + query.toString());
    },
  });
  const unitsQuery = use_query({
    tag: "masterPengujian",
    method: "unit-options",
    params: { kind, period },
    enabled: admin && ["KELOMPOK", "LABORATORIUM", "TARIF", "MAPPING_PENGUJIAN"].includes(kind),
    queryFn: async () => requestHrisApi("/api/unit-kerja?page=1&limit=500&status_aktif=SEMUA&semua_periode=true"),
  });
  const groupsQuery = use_query({
    tag: "masterPengujian",
    method: "group-options",
    params: { kind, year: draft.tahun_periode },
    enabled: admin && ["LABORATORIUM", "MAPPING_PENGUJIAN"].includes(kind),
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=KELOMPOK&page=1&limit=100&tahun_periode=" + draft.tahun_periode),
  });
  const samplesQuery = use_query({
    tag: "masterPengujian",
    method: "sample-options",
    params: kind,
    enabled: admin && kind === "MAPPING_PENGUJIAN",
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=PERCONTO&page=1&limit=100"),
  });
  const methodsQuery = use_query({
    tag: "masterPengujian",
    method: "method-options",
    params: kind,
    enabled: admin && ["TARIF", "MAPPING_PENGUJIAN"].includes(kind),
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=METODE_UJI&page=1&limit=100"),
  });
  const tariffsQuery = use_query({
    tag: "masterPengujian",
    method: "tariff-options",
    params: kind,
    enabled: admin && kind === "MAPPING_PENGUJIAN",
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=TARIF&page=1&limit=100"),
  });
  const ppQuery = use_query({ tag: "masterPengujian", method: "pp-options", params: kind, enabled: admin && kind === "TARIF", queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=PP_TARIF&page=1&limit=100") });
  const peopleQuery = use_query({ tag: "masterPengujian", method: "personel-options", params: memberGroup?.id || "none", enabled: admin && Boolean(memberGroup), queryFn: async () => requestHrisApi("/api/master-pengujian/personel") });
  const records = useMemo(() => rowsOf(list.data), [list.data]);
  const pagination = paginationOf(list.data);
  const activeMemberGroup = records.find((row) => row.id === memberGroup?.id) ?? memberGroup;
  const allUnits = rowsOf(unitsQuery.data);
  const filterUnits = allUnits.filter((row) => !period || String(row.tahun_periode) === period);
  const units = allUnits.filter((row) => String(row.tahun_periode) === String(draft.tahun_periode || todayYear));
  const groups = rowsOf(groupsQuery.data).filter((row) => String(row.tahun_periode) === String(draft.tahun_periode || period || todayYear) && (kind === "LABORATORIUM" || !draft.unit_kerja_id || row.unit_kerja_id === draft.unit_kerja_id));
  const samples = rowsOf(samplesQuery.data);
  const methods = rowsOf(methodsQuery.data);
  const tariffs = rowsOf(tariffsQuery.data);
  const ppRows = rowsOf(ppQuery.data);
  const people = rowsOf(peopleQuery.data);

  function openForm(row?: Row) {
    const value = blankDraft();
    value.tahun_periode = period || String(todayYear);
    if (row) {
      for (const key of Object.keys(value)) if (row[key] !== undefined && row[key] !== null) value[key] = typeof row[key] === "boolean" ? row[key] : String(row[key]);
      if (kind === "KELOMPOK" || kind === "LABORATORIUM") value.status_aktif = row.status_aktif === "AKTIF";
      else if (kind === "TARIF") value.status_aktif = row.status_aktif === true;
      else value.status = row.status || "AKTIF";
      value.tarif = String(row.tarif ?? row.tarif_min ?? 0);
      value.harga_min = String(row.harga_min ?? row.tarif_min ?? "");
      value.harga_max = String(row.harga_max ?? row.tarif_max ?? "");
    }
    setSelected(row || null);
    setDraft(value);
    setError("");
    setFormOpen(true);
  }
  async function save() {
    const body: Row = { jenis: kind };
    const nullableRelations = new Set(["unit_kerja_id", "kelompok_id", "perconto_id", "metode_uji_id", "pp_tarif_id", "tarif_retail_id", "parent_id"]);
    Object.entries(draft).forEach(([key, value]) => {
      if (typeof value === "boolean") body[key] = value;
      else if (nullableRelations.has(key) && !String(value).trim()) body[key] = null;
      else if (String(value).trim()) body[key] = String(value).trim();
    });
    ["tahun_periode", "tahun_berlaku", "tarif", "harga_min", "harga_max"].forEach((key) => {
      if (body[key] !== undefined) body[key] = Number(body[key]);
    });
    const nameKey = kind === "MAPPING_PENGUJIAN" ? "nama_pengujian" : "nama";
    if (!selected && !body[nameKey]) {
      setError("Nama wajib diisi.");
      return;
    }
    if (!selected && ["KELOMPOK", "LABORATORIUM", "PERCONTO", "TARIF", "PP_TARIF"].includes(kind) && !body.kode) {
      setError("Kode wajib diisi.");
      return;
    }
    if (["KELOMPOK", "LABORATORIUM"].includes(kind) && !body.unit_kerja_id) { setError("Pilih unit kerja induk pada periode yang sama."); return; }
    setBusy("save");
    setError("");
    try {
      await requestHrisApi("/api/master-pengujian/referensi" + (selected ? "/" + selected.id : ""), { method: selected ? "PUT" : "POST", body: JSON.stringify(body) });
      setFormOpen(false);
      setSelected(null);
      await list.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }
  async function changeStatus(row: Row) {
    const active = isActive(kind, row);
    const status = ["KELOMPOK", "LABORATORIUM", "TARIF"].includes(kind) ? { status_aktif: !active } : { status: active ? "NONAKTIF" : "AKTIF" };
    setBusy(String(row.id));
    setError("");
    try {
      await requestHrisApi("/api/master-pengujian/referensi/" + row.id, { method: "PUT", body: JSON.stringify({ jenis: kind, ...status }) });
      await list.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }
  async function addMember() {
    if (!memberGroup || !memberId) return;
    setBusy("member");
    setError("");
    try {
      await requestHrisApi("/api/master-pengujian/kelompok/" + memberGroup.id + "/anggota", { method: "POST", body: JSON.stringify({ pegawai_id: memberId, peran: memberRole }) });
      setMemberGroup(null);
      setMemberId("");
      await list.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }
  async function changeMember(groupId: string, memberIdValue: string, body: Row) {
    setError("");
    try {
      await requestHrisApi("/api/master-pengujian/kelompok/" + groupId + "/anggota/" + memberIdValue, { method: "PATCH", body: JSON.stringify(body) });
      await list.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  if (user.isLoading) return <p className="p-6 text-sm text-muted-foreground">Memeriksa akses...</p>;
  if (!admin)
    return (
      <Alert variant="destructive" className="m-6">
        <AlertDescription>Master referensi ini hanya dapat dikelola Superadmin.</AlertDescription>
      </Alert>
    );
  const itemLabel = kinds.find((item) => item.value === kind)?.label || "Master";
  const field = (name: string, label: string, type = "text", wide = false) => (
    <label key={name} className={"grid min-w-0 gap-1 text-sm" + (wide ? " sm:col-span-2" : "")}>
      {label}
      <Input type={type} value={String(draft[name] ?? "")} onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))} />
    </label>
  );
  const moneyField = (name: string, label: string, wide = false) => (
    <label key={name} className={"grid min-w-0 gap-1 text-sm" + (wide ? " sm:col-span-2" : "")}>
      {label}
      <MoneyInput value={String(draft[name] ?? "")} onValueChange={(value) => setDraft((current) => ({ ...current, [name]: value, ...(name === "unit_kerja_id" ? { kelompok_id: "" } : {}), ...(name === "kelompok_id" && value ? { unit_kerja_id: groups.find(g => g.id === value)?.unit_kerja_id ?? current.unit_kerja_id } : {}) }))} />
    </label>
  );
  const textArea = (name: string, label: string, wide = false) => (
    <label key={name} className={"grid min-w-0 gap-1 text-sm" + (wide ? " sm:col-span-2" : "")}>
      {label}
      <textarea
        className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        value={String(draft[name] ?? "")}
        onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))}
      />
    </label>
  );
  const relation = (name: string, label: string, options: Row[], labelOf: (row: Row) => string) => (
    <label key={name} className="grid min-w-0 gap-1 text-sm">
      {label}
      <FilterCombobox
        options={[{ value: "", label: "Belum dipetakan" }, ...options.map((row) => ({ value: String(row.id), label: labelOf(row) }))]}
        value={String(draft[name] ?? "")}
        onValueChange={(value) => setDraft((current) => ({ ...current, [name]: value, ...(name === "unit_kerja_id" ? { kelompok_id: "" } : {}), ...(name === "kelompok_id" && value ? { unit_kerja_id: groups.find(g => g.id === value)?.unit_kerja_id ?? current.unit_kerja_id } : {}) }))}
        label={label}
      />
    </label>
  );
  const draftStatusLabel = kind === "MAPPING_PENGUJIAN" ? "Perlu review" : "Draft";
  const statusField = ["KELOMPOK", "LABORATORIUM", "TARIF"].includes(kind) ? (
    <label className="flex items-center gap-2 pb-2 text-sm">
      <input type="checkbox" checked={Boolean(draft.status_aktif)} onChange={(event) => setDraft((current) => ({ ...current, status_aktif: event.target.checked }))} /> Aktif
    </label>
  ) : (
    <label className="grid gap-1 text-sm">
      Status
      <FilterCombobox
        options={[{ value: "AKTIF", label: "Aktif" }, { value: "NONAKTIF", label: "Nonaktif" }, { value: "DRAFT", label: draftStatusLabel }]}
        value={String(draft.status)}
        onValueChange={(value) => setDraft((current) => ({ ...current, status: value }))}
        label="Status"
      />
    </label>
  );

  const unitFilterAvailable = ["KELOMPOK", "LABORATORIUM", "TARIF", "MAPPING_PENGUJIAN"].includes(kind);
  const statusOptions = ["KELOMPOK", "LABORATORIUM", "TARIF"].includes(kind)
    ? [
        { label: "Semua status", value: "" },
        { label: "Aktif", value: "AKTIF" },
        { label: "Nonaktif", value: "NONAKTIF" },
      ]
    : [
        { label: "Semua status", value: "" },
        { label: "Aktif", value: "AKTIF" },
        { label: "Nonaktif", value: "NONAKTIF" },
        { label: draftStatusLabel, value: "DRAFT" },
      ];
  const currentYear = new Date().getFullYear();
  const periodOptions = Array.from({ length: 16 }, (_, index) => currentYear - 10 + index);
  const codeColumn = (label = "Kode") => ({
    key: "kode",
    header: label,
    className: "w-32 whitespace-nowrap font-medium",
    render: (row: Row) => row.kode || "—",
  });
  const periodColumn = {
    key: "periode",
    header: kind === "PP_TARIF" ? "Berlaku" : "Periode",
    className: "w-24 whitespace-nowrap",
    render: (row: Row) => row.tahun_periode ?? row.tahun_berlaku ?? "—",
  };
  const statusColumn = {
    key: "status",
    header: "Status",
    className: "w-24 whitespace-nowrap",
    render: (row: Row) => <StatusBadge status={isActive(kind, row) ? "ok" : statusText(kind, row) === "DRAFT" ? "warn" : "neutral"}>{isActive(kind, row) ? "Aktif" : statusText(kind, row) === "DRAFT" ? draftStatusLabel : "Nonaktif"}</StatusBadge>,
  };
  const actionsColumn = {
    key: "actions",
    header: "Aksi",
    className: "w-28 whitespace-nowrap text-right",
    filterable: false,
    render: (row: Row) => (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="outline" className="h-8 px-2.5" onClick={() => { if (kind === "KELOMPOK") window.location.assign("/dashboard/unit-kerja?unit=" + row.id); else openForm(row); }}>
          Ubah
        </Button>
        {kind === "KELOMPOK" && (
          <Button size="icon-sm" variant="outline" aria-label="Kelola anggota" title="Kelola anggota" onClick={() => setMemberGroup(row)}>
            <UsersRound size={14} />
          </Button>
        )}
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={isActive(kind, row) ? "Nonaktifkan" : "Aktifkan"}
          title={isActive(kind, row) ? "Nonaktifkan" : "Aktifkan"}
          disabled={busy === String(row.id)}
          onClick={() => void changeStatus(row)}
        >
          {isActive(kind, row) ? <Power size={14} /> : <Check size={14} />}
        </Button>
      </div>
    ),
  };
  const columns: any[] = (() => {
    const name = (key: string, header: string, sub?: (row: Row) => string) => ({
      key,
      header,
      className: "min-w-56 max-w-[28rem]",
      render: (row: Row) => (
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium text-foreground" title={String(row[key] ?? "")}>
            {row[key] || "—"}
          </p>
          {sub?.(row) && (
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground" title={sub(row)}>
              {sub(row)}
            </p>
          )}
        </div>
      ),
    });
    const unit = {
      key: "unit",
      header: "Unit kerja",
      className: "min-w-56 max-w-72",
      render: (row: Row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.unit_kerja?.kode_unit || "—"}</p>
          <p className="line-clamp-1 text-xs text-muted-foreground" title={row.unit_kerja?.nama_unit || "Unit belum dipetakan"}>
            {row.unit_kerja?.nama_unit || "Unit belum dipetakan"}
          </p>
        </div>
      ),
    };
    switch (kind) {
      case "KELOMPOK":
        return [
          codeColumn("Kode kelompok"),
          name("nama", "Kelompok pengujian", (row) => `${row.anggota?.filter((member: Row) => member.status_aktif === "AKTIF").length ?? 0} anggota aktif`),
          unit,
          periodColumn,
          statusColumn,
          actionsColumn,
        ];
      case "LABORATORIUM":
        return [
          codeColumn("Kode lab"),
          name("nama", "Laboratorium"),
          {
            key: "kelompok",
            header: "Kelompok / unit kerja",
            className: "min-w-56 max-w-72",
            render: (row: Row) => (
              <div>
                <p className="line-clamp-1 font-medium">{row.kelompok?.nama || "Belum dipetakan"}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{row.unit_kerja?.nama_unit || "Unit belum dipetakan"}</p>
              </div>
            ),
          },
          periodColumn,
          statusColumn,
          actionsColumn,
        ];
      case "PERCONTO":
        return [
          codeColumn("Kode perconto"),
          name("nama", "Produk / alat yang diuji", (row) => row.sifat || "Sifat belum diisi"),
          { key: "jenis", header: "Jenis", className: "w-28", render: (row: Row) => (row.jenis === "ALAT" ? "Alat" : "Perconto") },
          statusColumn,
          actionsColumn,
        ];
      case "METODE_UJI":
        return [name("nama", "Nama analisa"), name("deskripsi", "Metode uji"), { key: "satuan", header: "Satuan", className: "w-28", render: (row: Row) => row.satuan || "—" }, statusColumn, actionsColumn];
      case "TARIF":
        return [
          codeColumn("Kode tarif"),
          name("nama_layanan", "Nama layanan", (row) => row.path_layanan || ""),
          unit,
          {
            key: "tarif",
            header: "Kisaran tarif",
            className: "w-44 whitespace-nowrap",
            render: (row: Row) => (
              <span className="tabular-nums">
                Rp {Number(row.harga_min ?? row.tarif ?? 0).toLocaleString("id-ID")}
                {row.harga_max != null && Number(row.harga_max) !== Number(row.harga_min) ? ` – Rp ${Number(row.harga_max).toLocaleString("id-ID")}` : ""}
              </span>
            ),
          },
          periodColumn,
          statusColumn,
          actionsColumn,
        ];
      case "PP_TARIF":
        return [
          codeColumn("Kode dasar tarif"),
          name("nama", "Nama layanan", (row) => [row.dokumen, row.satuan].filter(Boolean).join(" · ")),
          {
            key: "tarif",
            header: "Kisaran tarif",
            className: "w-44 whitespace-nowrap",
            render: (row: Row) =>
              row.tarif_min == null ? (
                "Belum ditetapkan"
              ) : (
                <span className="tabular-nums">
                  Rp {Number(row.tarif_min).toLocaleString("id-ID")}
                  {row.tarif_max != null && Number(row.tarif_max) !== Number(row.tarif_min) ? ` – Rp ${Number(row.tarif_max).toLocaleString("id-ID")}` : ""}
                </span>
              ),
          },
          periodColumn,
          statusColumn,
          actionsColumn,
        ];
      case "MAPPING_PENGUJIAN":
        return [
          name("bidang", "Bidang"),
          name("nama_pengujian", "Nama pengujian"),
          {
            key: "rincian",
            header: "Kelompok, layanan, produk, dan metode",
            className: "min-w-[24rem] max-w-[36rem]",
            render: (row: Row) => (
              <div className="space-y-0.5 text-xs text-muted-foreground">
                <p className="line-clamp-1" title={row.kelompok_layanan || ""}>
                  <b className="font-medium text-foreground">Kelompok:</b> {row.kelompok_layanan || "—"}
                </p>
                <p className="line-clamp-1" title={row.jasa_laboratorium || ""}>
                  <b className="font-medium text-foreground">Layanan:</b> {row.jasa_laboratorium || "—"}
                </p>
                <p className="line-clamp-1" title={row.bahan_produk || ""}>
                  <b className="font-medium text-foreground">Produk:</b> {row.bahan_produk || "—"} <span className="px-1">·</span>
                  <b className="font-medium text-foreground">Metode:</b> {row.metode || "—"}
                </p>
              </div>
            ),
          },
          statusColumn,
          actionsColumn,
        ];
    }
  })();

  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">Administrasi referensi</p>
          <Link href="/dashboard/master-pengujian" className="text-xs text-sky-700 hover:underline">Master Referensi Pengujian</Link><h1 className="mt-1 text-2xl font-bold">{itemLabel}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Kelola referensi organisasi dan layanan yang dipakai pada pengujian, perconto, dan Retail.</p>
        </div>
        {kind === "TARIF" ? (
          <Link href="/dashboard/katalog-analisis" className="inline-flex h-9 items-center gap-2 rounded-md bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800">
            <Plus size={15} /> Kelola layanan dan tarif
          </Link>
        ) : (
          <Button onClick={() => { if (kind === "KELOMPOK") window.location.assign("/dashboard/unit-kerja?buat=kelompok"); else openForm(); }}>
            <Plus size={16} /> Tambah {itemLabel}
          </Button>
        )}
      </header>

      {kind === "KELOMPOK" && <Alert><AlertDescription>Daftar ini berasal dari Unit Kerja yang ditandai sebagai kelompok pengujian. Identitas, pimpinan, dan anggota memakai data yang sama; tidak perlu input kelompok ulang.</AlertDescription></Alert>}
      {kind === "TARIF" && (
        <Alert>
          <AlertDescription>
            Gunakan tabel ini untuk mencari atau mengoreksi data tarif. Untuk menambah layanan, menyusun kelompok, atau membuat tarif periode baru, buka <Link href="/dashboard/katalog-analisis" className="font-semibold text-slate-900 underline underline-offset-2">Katalog Analisis</Link> agar relasi layanan tetap terjaga.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="space-y-4 !p-4 sm:!p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Filter {itemLabel}</h2>
              <p className="mt-1 text-xs text-muted-foreground">Cari dan persempit daftar tanpa mengubah data master.</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setPeriod("");
                setStatus("");
                setUnitId("");
                setPage(1);
              }}
            >
              <RotateCcw size={14} /> Reset filter
            </Button>
          </div>
          <div className={`grid min-w-0 gap-3 sm:grid-cols-2 ${unitFilterAvailable ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              <span>Kata kunci</span>
              <span className="relative min-w-0">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="w-full min-w-0 pl-9"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari kode atau nama"
                />
              </span>
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              <span>{kind === "PP_TARIF" ? "Tahun berlaku" : "Periode"}</span>
              <select
                className="h-10 w-full min-w-0 truncate rounded-md border border-input bg-background px-3 text-sm font-normal"
                value={period}
                onChange={(event) => {
                  setPeriod(event.target.value);
                  setUnitId("");
                  setPage(1);
                }}
              >
                <option value="">Semua periode</option>
                {periodOptions.map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              <span>Status</span>
              <select
                className="h-10 w-full min-w-0 truncate rounded-md border border-input bg-background px-3 text-sm font-normal"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                {statusOptions.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {unitFilterAvailable && (
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                <span>Unit kerja</span>
                <select
                  className="h-10 w-full min-w-0 truncate rounded-md border border-input bg-background px-3 text-sm font-normal"
                  value={unitId}
                  onChange={(event) => {
                    setUnitId(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Semua unit</option>
                  {filterUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.kode_unit} · {unit.nama_unit}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {list.isLoading ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">Memuat daftar {itemLabel.toLowerCase()}…</CardContent>
        </Card>
      ) : list.isError ? (
        <EmptyData
          label={`Daftar ${itemLabel.toLowerCase()} belum dapat dimuat: ${apiErrorMessage(list.error)}`}
          action={
            <Button size="sm" variant="outline" onClick={() => void list.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : (
        <DataTable<Row>
          columns={columns}
          rows={records}
          rowKey={(row) => row.id}
          hideSearch
          remoteSearch
          emptyMessage={`Belum ada ${itemLabel.toLowerCase()} untuk filter ini.`}
          pagination={{
            page,
            pageSize,
            total: pagination.total_datas ?? records.length,
            totalPages: pagination.total_pages ?? 1,
            onPageChange: setPage,
            onPageSizeChange: (size) => {
              setPageSize(size);
              setPage(1);
            },
          }}
        />
      )}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={(selected ? "Ubah " : "Tambah ") + itemLabel}
        description="Lengkapi informasi referensi dan relasinya agar bisa dipakai pada alur pengujian atau layanan."
        size={kind === "KELOMPOK" || kind === "LABORATORIUM" ? "md" : "xl"}
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button disabled={busy === "save"} onClick={() => void save()}>
              {busy === "save" ? <RefreshCw className="animate-spin" size={15} /> : <Save size={15} />} Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {kind === "MAPPING_PENGUJIAN" ? (
            <>
              <ModalSection title="Identitas mapping" description="Beri nama pengujian dan konteks bidangnya agar mudah ditemukan." className="p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {field("nama_pengujian", "Nama pengujian *", "text", true)}
                  {field("bidang", "Bidang")}
                  {field("tahun_periode", "Periode", "number")}
                </div>
              </ModalSection>
              <ModalSection title="Ruang lingkup teknis" description="Catat layanan, bahan/produk, dan metode yang terkait dengan pengujian ini." className="p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {textArea("kelompok_layanan", "Kelompok layanan", true)}
                  {textArea("jasa_laboratorium", "Layanan laboratorium", true)}
                  {textArea("bahan_produk", "Bahan / produk", true)}
                  {textArea("metode", "Metode", true)}
                </div>
              </ModalSection>
              <ModalSection title="Relasi referensi" description="Hubungkan dengan master yang sudah tersedia. Relasi bersifat opsional." className="p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {relation("unit_kerja_id", "Unit kerja", units, (row) => [row.kode_unit, row.kode_dpm, row.nama_unit].filter(Boolean).join(" / "))}
                  {relation("kelompok_id", "Kelompok pengujian", groups, (row) => row.kode + " · " + row.nama)}
                  {relation("perconto_id", "Jenis perconto", samples, (row) => row.kode + " · " + row.nama)}
                  {relation("metode_uji_id", "Metode uji", methods, (row) => (row.kode ? row.kode + " · " : "") + row.nama)}
                  {relation("tarif_retail_id", "Tarif layanan", tariffs, (row) => row.kode + " · " + row.nama_layanan)}
                </div>
              </ModalSection>
            </>
          ) : (
            <>
              <ModalSection title="Identitas referensi" description="Informasi utama yang tampil pada daftar master." className="p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {["KELOMPOK", "LABORATORIUM", "PERCONTO", "METODE_UJI", "TARIF", "PP_TARIF"].includes(kind) && field("kode", "Kode *")}
                  {kind === "TARIF" ? (
                    <div className="grid gap-1.5 text-sm sm:col-span-2"><span>Layanan katalog</span><p className="rounded-md border bg-muted/30 px-3 py-2 text-muted-foreground">Ubah nama dan kelompok layanan melalui Katalog Analisis agar semua tarif periode mengikuti layanan yang sama.</p></div>
                  ) : field("nama", kind === "PP_TARIF" ? "Nama dasar tarif *" : kind === "METODE_UJI" ? "Nama analisa *" : "Nama *", "text", kind === "PP_TARIF")}
                  {["KELOMPOK", "LABORATORIUM", "PERCONTO", "METODE_UJI", "TARIF"].includes(kind) && field("tahun_periode", "Periode", "number")}
                </div>
              </ModalSection>

              {kind === "KELOMPOK" && <ModalSection title="Penempatan kelompok" description="Tentukan unit kerja induk kelompok." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{relation("unit_kerja_id", "Unit kerja", units, (row) => [row.kode_unit, row.kode_dpm, row.nama_unit].filter(Boolean).join(" / "))}</div></ModalSection>}
              {kind === "LABORATORIUM" && <ModalSection title="Penempatan laboratorium" description="Pilih unit kerja dan kelompok yang menaungi laboratorium ini." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{relation("unit_kerja_id", "Unit kerja", units, (row) => [row.kode_unit, row.kode_dpm, row.nama_unit].filter(Boolean).join(" / "))}{relation("kelompok_id", "Kelompok pengujian", groups, (row) => row.kode + " · " + row.nama)}</div></ModalSection>}
              {kind === "PERCONTO" && <ModalSection title="Karakter perconto" description="Isi sifat dan jenis bahan atau alat yang dicatat." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{field("sifat", "Sifat / karakter", "text", true)}<label className="grid gap-1 text-sm">Jenis<FilterCombobox options={[{ value: "PERCONTO", label: "Perconto" }, { value: "ALAT", label: "Alat" }]} value={String(draft.jenis_perconto)} onValueChange={(value) => setDraft((current) => ({ ...current, jenis_perconto: value }))} label="Jenis perconto" /></label></div></ModalSection>}
              {kind === "METODE_UJI" && <ModalSection title="Detail metode" description="Nama analisa menjadi pilihan utama; lengkapi metode dan satuannya bila diketahui." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{field("deskripsi", "Metode uji", "text", true)}{field("satuan", "Satuan")}</div></ModalSection>}
              {kind === "TARIF" && <>
                <ModalSection title="Detail tarif" description="Struktur dan nama layanan dikelola dari Katalog Analisis; di sini Anda dapat mengoreksi data periode tarif." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{field("parameter_uji", "Parameter uji")}{field("metode_uji", "Metode uji (teks)")}{field("satuan", "Satuan")}</div></ModalSection>
                <ModalSection title="Tarif dan pemetaan" description="Atur tarif dalam format Rupiah serta hubungkan dengan referensi yang tersedia." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{moneyField("tarif", "Tarif acuan")}{moneyField("harga_min", "Harga minimum")}{moneyField("harga_max", "Harga maksimum")}{relation("metode_uji_id", "Metode uji master", methods, (row) => (row.kode ? row.kode + " · " : "") + row.nama)}{relation("pp_tarif_id", "Dasar tarif / PP", ppRows, (row) => (row.kode || "PP") + " · " + row.nama)}{relation("unit_kerja_id", "Unit kerja", units, (row) => [row.kode_unit, row.kode_dpm, row.nama_unit].filter(Boolean).join(" / "))}</div></ModalSection>
              </>}
              {kind === "PP_TARIF" && <ModalSection title="Dasar dan rentang tarif" description="Catat dokumen hukum, masa berlaku, dan rentang nilai yang mengacu padanya." className="p-4"><div className="grid gap-3 sm:grid-cols-2">{field("dokumen", "Dokumen dasar tarif", "text", true)}{field("tahun_berlaku", "Tahun berlaku", "number")}{field("satuan", "Satuan")}{moneyField("harga_min", "Tarif minimum")}{moneyField("harga_max", "Tarif maksimum")}</div></ModalSection>}
            </>
          )}

          <ModalSection title="Status referensi" description="Data nonaktif tetap tersimpan dan tidak tersedia untuk pilihan transaksi." className="p-4">
            {statusField}
          </ModalSection>
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </Modal>
      <Modal
        open={Boolean(memberGroup)}
        onClose={() => setMemberGroup(null)}
        title={"Anggota · " + (activeMemberGroup?.nama || "Kelompok Pengujian")}
        description="Pilih personel untuk ditetapkan sebagai ketua atau anggota. Penetapan ini tidak membuat akun login aplikasi."
        size="lg"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button variant="outline" onClick={() => setMemberGroup(null)}>
              Tutup
            </Button>
            <Button disabled={!memberId || busy === "member"} onClick={() => void addMember()}>
              <Plus size={15} /> Tambahkan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <ModalSection title="Tambahkan personel" description="Cari nama, kode pegawai, atau unit. Penetapan ini mengatur keanggotaan kelompok di aplikasi Keuangan." className="p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
              <label className="grid min-w-0 gap-1 text-sm">
                Personel aktif
                <FilterCombobox
                  options={[
                    { value: "", label: "Pilih personel" },
                    ...people.map((person) => ({
                      value: String(person.id),
                      label: `${person.nama} · ${person.kode_personel || person.nip_nik || "Tanpa kode"}`,
                      badges: [person.unit_kerja?.kode_unit, person.unit_kerja?.nama_unit].filter(Boolean).map(String),
                    })),
                  ]}
                  value={memberId}
                  onValueChange={setMemberId}
                  label="Pilih personel"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Peran dalam kelompok
                <FilterCombobox
                  options={[{ value: "ANGGOTA", label: "Anggota" }, { value: "KETUA", label: "Ketua" }]}
                  value={memberRole}
                  onValueChange={setMemberRole}
                  label="Pilih peran"
                />
              </label>
            </div>
            {peopleQuery.isLoading && <p className="mt-2 text-xs text-muted-foreground">Memuat direktori personel aktif...</p>}
            {!peopleQuery.isLoading && people.length === 0 && <p className="mt-2 text-xs text-amber-700">Direktori personel kosong atau belum dapat dimuat.</p>}
          </ModalSection>
          <ModalSection title={`Anggota tercatat · ${(activeMemberGroup?.anggota ?? []).length}`} description="Periksa ketua dan anggota aktif kelompok ini." className="p-4">
            <div className="divide-y overflow-hidden rounded-lg border bg-background">
              {(activeMemberGroup?.anggota ?? []).map((member: Row) => (
                <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{member.pegawai?.nama || member.user?.nama || "Pegawai"}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {member.peran === "KETUA" ? "Ketua kelompok" : "Anggota"} · {member.status_aktif} · {member.pegawai?.unit_kerja?.nama_unit || member.pegawai?.kode_personel || member.user?.email || "Akun aplikasi"}
                    </p>
                  </div>
                  {member.status_aktif === "AKTIF" && (
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant="outline" disabled={member.peran === "KETUA"} onClick={() => { if (activeMemberGroup) void changeMember(activeMemberGroup.id, member.id, { peran: "KETUA" }); }}>
                        Jadikan Ketua
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { if (activeMemberGroup) void changeMember(activeMemberGroup.id, member.id, { aktif: false }); }}>
                        Nonaktifkan
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {(activeMemberGroup?.anggota ?? []).length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">Belum ada anggota yang tercatat.</p>}
            </div>
          </ModalSection>
        </div>
      </Modal>
    </section>
  );
}
