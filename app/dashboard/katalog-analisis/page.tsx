"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  FlaskConical,
  FolderTree,
  GitBranch,
  Layers3,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Tags,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { use_query } from "@/lib/api/use_query";

type Unit = { id: string; kode_unit: string; nama_unit: string };
type Analysis = {
  id: string;
  kode: string;
  nama_layanan: string;
  satuan: string;
  tarif: string;
  harga_min: string | null;
  harga_max: string | null;
  waktu: number | null;
  waktu_deskripsi: string | null;
  waktu_min_hari: number | null;
  waktu_max_hari: number | null;
  tahun_periode: number | null;
  path_layanan: string | null;
  status_aktif: boolean;
  unit_kerja_id: string | null;
  unit_kerja: Unit | null;
};
type TreeNode = {
  label: string;
  path: string;
  children: Map<string, TreeNode>;
  items: Analysis[];
  count: number;
};
type Draft = {
  nama: string;
  path_layanan: string;
  harga_min: string;
  harga_max: string;
  satuan: string;
  waktu: string;
  waktu_deskripsi: string;
  waktu_min_hari: string;
  waktu_max_hari: string;
  aktif: boolean;
};

function rowsOf(value: unknown): any[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function rupiah(value: string | number | null | undefined) {
  if (value == null || value === "") return "Belum diisi";
  return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

function makeTree(rows: Analysis[]) {
  const roots = new Map<string, TreeNode>();
  for (const row of rows) {
    const parts = (row.path_layanan || row.nama_layanan)
      .split(/\s*>\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (!parts.length) continue;
    let level = roots;
    let current: TreeNode | undefined;
    const pathParts: string[] = [];
    for (const part of parts) {
      pathParts.push(part);
      const path = pathParts.join(" > ");
      current = level.get(part);
      if (!current) {
        current = {
          label: part,
          path,
          children: new Map(),
          items: [],
          count: 0,
        };
        level.set(part, current);
      }
      current.count += 1;
      level = current.children;
    }
    current?.items.push(row);
  }
  return [...roots.values()].sort((a, b) =>
    a.label.localeCompare(b.label, "id"),
  );
}

function unitSummary(rows: Analysis[]) {
  const counts = new Map<string, { unit: Unit; count: number }>();
  for (const row of rows) {
    if (!row.unit_kerja) continue;
    const current = counts.get(row.unit_kerja.id);
    counts.set(row.unit_kerja.id, {
      unit: row.unit_kerja,
      count: (current?.count ?? 0) + 1,
    });
  }
  const values = [...counts.values()].sort((a, b) => b.count - a.count);
  return {
    values,
    unit: values.length === 1 ? values[0].unit : null,
    mixed: values.length > 1,
    total: rows.length,
    mapped: rows.filter((row) => Boolean(row.unit_kerja_id)).length,
  };
}

function TreeItem({
  node,
  depth,
  expanded,
  toggle,
  selectedId,
  onSelect,
  onSelectRoot,
  selectedRoot,
  rows,
}: {
  node: TreeNode;
  depth: number;
  expanded: Set<string>;
  toggle: (path: string) => void;
  selectedId: string;
  onSelect: (row: Analysis) => void;
  onSelectRoot: (node: TreeNode) => void;
  selectedRoot: string;
  rows: Analysis[];
}) {
  const isOpen = expanded.has(node.path);
  const children = [...node.children.values()].sort((a, b) =>
    a.label.localeCompare(b.label, "id"),
  );
  const isRoot = depth === 0;
  const summary = unitSummary(rows);
  const leafRows = node.items;
  const nodeSelectable = leafRows.length > 0 && children.length === 0;
  const primaryRow = leafRows[0];
  return (
    <div>
      <div
        className="flex min-w-0 items-center gap-1.5"
        style={{ paddingLeft: `${depth * 13}px` }}
      >
        {children.length > 0 ? (
          <button
            type="button"
            onClick={() => toggle(node.path)}
            aria-label={isOpen ? "Tutup kategori" : "Buka kategori"}
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted"
          >
            {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
        ) : (
          <span className="w-7 shrink-0" />
        )}
        <button
          type="button"
          onClick={() =>
            isRoot
              ? onSelectRoot(node)
              : nodeSelectable && primaryRow && onSelect(primaryRow)
          }
          onDoubleClick={() => children.length > 0 && toggle(node.path)}
          className={`group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
            isRoot && selectedRoot === node.label
              ? "border border-amber-300 bg-amber-100 text-slate-900"
              : nodeSelectable && primaryRow?.id === selectedId
                ? "bg-slate-900 text-white"
                : isRoot
                  ? "bg-amber-50/70 text-slate-900 hover:bg-amber-100/80"
                  : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {isRoot ? (
              <Layers3 size={15} className="shrink-0 text-amber-700" />
            ) : children.length ? (
              <FolderTree size={14} className="shrink-0 text-slate-400" />
            ) : (
              <span className="size-1.5 shrink-0 rounded-full bg-slate-300" />
            )}
            <span className="truncate text-sm font-medium" title={node.label}>
              {node.label}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {isRoot && summary.unit && (
              <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 sm:inline">
                {summary.unit.kode_unit}
              </span>
            )}
            {isRoot && summary.mixed && (
              <span className="hidden rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 sm:inline">
                Campuran
              </span>
            )}
            {isRoot && !summary.unit && !summary.mixed && (
              <span className="hidden rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline">
                Belum dipetakan
              </span>
            )}
            <span
              className={`min-w-7 rounded-full px-2 py-0.5 text-center text-[10px] tabular-nums ${nodeSelectable && primaryRow?.id === selectedId ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {node.count}
            </span>
          </span>
        </button>
      </div>
      {isOpen && (
        <div
          className="mt-1 space-y-1 border-l border-slate-200 pb-1"
          style={{ marginLeft: `${depth * 13 + 14}px` }}
        >
          {leafRows.length > 0 &&
            (children.length > 0 || leafRows.length > 1) &&
            leafRows.map((row) => (
              <button
                type="button"
                key={row.id}
                onClick={() => onSelect(row)}
                className={`ml-3 flex w-[calc(100%-0.75rem)] items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs ${row.id === selectedId ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
              >
                <span className="min-w-0 truncate">{row.nama_layanan}</span>
                <span className="shrink-0 text-[10px] opacity-70">
                  {row.kode}
                </span>
              </button>
            ))}
          {children.map((child) => (
            <TreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              toggle={toggle}
              selectedId={selectedId}
              onSelect={onSelect}
              onSelectRoot={onSelectRoot}
              selectedRoot={selectedRoot}
              rows={rows}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function KatalogAnalisisPage() {
  const user = useCurrentUser();
  const admin = String(user.data?.role || "").toLowerCase() === "superadmin";
  const currentYear = new Date().getFullYear();
  const catalog = use_query({
    tag: "masterPengujian",
    method: "katalog-analisis",
    params: "all",
    enabled: admin,
    queryFn: async () =>
      requestHrisApi("/api/master-pengujian/katalog-analisis?status=SEMUA"),
  });
  const unitsQuery = use_query({
    tag: "masterPengujian",
    method: "unit-options-katalog-analisis",
    params: "active",
    enabled: admin,
    queryFn: async () => requestHrisApi("/api/unit-kerja?page=1&limit=500"),
  });
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState(String(currentYear));
  const [status, setStatus] = useState("AKTIF");
  const [unitFilter, setUnitFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState("");
  const [selectedRoot, setSelectedRoot] = useState("");
  const [rootUnitDraft, setRootUnitDraft] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const allRows = useMemo(
    () =>
      rowsOf(catalog.data).filter(
        (row) => row.path_layanan && row.tahun_periode,
      ) as Analysis[],
    [catalog.data],
  );
  const units = useMemo(
    () => rowsOf(unitsQuery.data) as Unit[],
    [unitsQuery.data],
  );
  const years = useMemo(
    () =>
      [
        ...new Set(
          allRows.map((row) => row.tahun_periode).filter(Boolean) as number[],
        ),
      ].sort((a, b) => b - a),
    [allRows],
  );
  const visibleRows = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("id-ID");
    return allRows.filter((row) => {
      if (period && String(row.tahun_periode) !== period) return false;
      if (status === "AKTIF" && !row.status_aktif) return false;
      if (status === "NONAKTIF" && row.status_aktif) return false;
      if (unitFilter && row.unit_kerja_id !== unitFilter) return false;
      if (
        q &&
        !`${row.kode} ${row.nama_layanan} ${row.path_layanan}`
          .toLocaleLowerCase("id-ID")
          .includes(q)
      )
        return false;
      return true;
    });
  }, [allRows, period, status, unitFilter, search]);
  const roots = useMemo(() => makeTree(visibleRows), [visibleRows]);
  const selected = useMemo(
    () => visibleRows.find((row) => row.id === selectedId) || null,
    [visibleRows, selectedId],
  );
  const selectedRootRows = useMemo(
    () =>
      allRows.filter(
        (row) =>
          row.path_layanan?.split(/\s*>\s*/)[0] === selectedRoot &&
          (!period || String(row.tahun_periode) === period),
      ),
    [allRows, period, selectedRoot],
  );
  const selectedRootSummary = useMemo(
    () => unitSummary(selectedRootRows),
    [selectedRootRows],
  );
  const mappedCount = visibleRows.filter((row) =>
    Boolean(row.unit_kerja_id),
  ).length;
  const rootCount = roots.length;

  useEffect(() => {
    if (selectedRoot) {
      setRootUnitDraft(selectedRootSummary.unit?.id || "");
    }
  }, [selectedRoot, selectedRootSummary.unit?.id]);

  useEffect(() => {
    if (!selected) {
      setDraft(null);
      setEditing(false);
      return;
    }
    setDraft({
      nama: selected.nama_layanan,
      path_layanan: selected.path_layanan || selected.nama_layanan,
      harga_min: String(selected.harga_min ?? selected.tarif ?? ""),
      harga_max: String(selected.harga_max ?? selected.tarif ?? ""),
      satuan: selected.satuan || "",
      waktu: selected.waktu == null ? "" : String(selected.waktu),
      waktu_deskripsi: selected.waktu_deskripsi || "",
      waktu_min_hari:
        selected.waktu_min_hari == null ? "" : String(selected.waktu_min_hari),
      waktu_max_hari:
        selected.waktu_max_hari == null ? "" : String(selected.waktu_max_hari),
      aktif: selected.status_aktif,
    });
    setEditing(false);
  }, [selected?.id]);

  function togglePath(path: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function selectService(row: Analysis) {
    setSelectedId(row.id);
    setSelectedRoot("");
    const parts =
      row.path_layanan?.split(/\s*>\s*/).map((part) => part.trim()) || [];
    setExpanded(
      (current) =>
        new Set([
          ...current,
          ...parts
            .slice(0, -1)
            .map((_, index) => parts.slice(0, index + 1).join(" > ")),
        ]),
    );
  }

  function selectRoot(root: TreeNode) {
    setSelectedRoot(root.label);
    setSelectedId("");
    setEditing(false);
  }

  async function saveRootUnit() {
    if (!selectedRoot || !period) return;
    setBusy("root-unit");
    setError("");
    setNotice("");
    try {
      const response: any = await requestHrisApi(
        "/api/master-pengujian/katalog-analisis/pemetaan-unit",
        {
          method: "PUT",
          body: JSON.stringify({
            root: selectedRoot,
            tahun_periode: Number(period),
            unit_kerja_id: rootUnitDraft || null,
          }),
        },
      );
      const result = response?.data?.data ?? response?.data;
      setNotice(
        `Pemetaan ${selectedRoot} diperbarui untuk ${Number(result?.diperbarui ?? 0).toLocaleString("id-ID")} layanan.`,
      );
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  async function saveDetail() {
    if (!selected || !draft) return;
    const minimum = Number(draft.harga_min);
    const maximum = Number(draft.harga_max);
    if (
      !draft.nama.trim() ||
      !draft.path_layanan.trim() ||
      !draft.satuan.trim() ||
      !Number.isFinite(minimum) ||
      !Number.isFinite(maximum) ||
      minimum < 0 ||
      maximum < minimum
    ) {
      setError(
        "Nama, jalur, satuan, dan rentang tarif harus diisi dengan nilai yang valid.",
      );
      return;
    }
    setBusy("detail");
    setError("");
    setNotice("");
    try {
      await requestHrisApi(`/api/master-pengujian/referensi/${selected.id}`, {
        method: "PUT",
        body: JSON.stringify({
          jenis: "TARIF",
          nama: draft.nama.trim(),
          path_layanan: draft.path_layanan.trim(),
          satuan: draft.satuan.trim(),
          tarif: minimum,
          harga_min: minimum,
          harga_max: maximum,
          waktu: draft.waktu.trim() ? Number(draft.waktu) : null,
          waktu_deskripsi: draft.waktu_deskripsi.trim() || null,
          waktu_min_hari: draft.waktu_min_hari.trim()
            ? Number(draft.waktu_min_hari)
            : null,
          waktu_max_hari: draft.waktu_max_hari.trim()
            ? Number(draft.waktu_max_hari)
            : null,
          status_aktif: draft.aktif,
        }),
      });
      setNotice("Rincian tarif berhasil disimpan.");
      setEditing(false);
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  function resetFilters() {
    setSearch("");
    setPeriod(String(currentYear));
    setStatus("AKTIF");
    setUnitFilter("");
    setSelectedId("");
    setSelectedRoot("");
    setExpanded(new Set());
  }

  return (
    <section className="hris-page space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
            <FlaskConical size={21} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">
              Referensi tarif layanan
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Katalog Analisis
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Telusuri layanan dari kategori sampai tarif, lalu tetapkan unit
              kerja penanggung jawab pada satu kelompok layanan.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/master-pengujian"
          className="inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Master referensi lainnya
        </Link>
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 !p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-slate-100 text-slate-700">
              <Tags size={17} />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Layanan ditemukan</p>
              <p className="text-lg font-semibold tabular-nums">
                {visibleRows.length.toLocaleString("id-ID")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 !p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-amber-100 text-amber-800">
              <GitBranch size={17} />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Kelompok layanan</p>
              <p className="text-lg font-semibold tabular-nums">
                {rootCount.toLocaleString("id-ID")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 !p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-emerald-100 text-emerald-800">
              <BadgeCheck size={17} />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">
                Tarif dengan unit terpetakan
              </p>
              <p className="text-lg font-semibold tabular-nums">
                {mappedCount.toLocaleString("id-ID")}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  / {visibleRows.length.toLocaleString("id-ID")}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3 !p-4 sm:!p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-slate-500" />
              <div>
                <h2 className="text-sm font-semibold">
                  Cari dan saring katalog
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Penyaringan hanya memengaruhi daftar yang sedang dilihat.
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={resetFilters}
            >
              <RotateCcw size={14} /> Reset
            </Button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700">
              <span>Kata kunci</span>
              <span className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <Input
                  className="h-9 pl-9"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nama layanan atau kode"
                />
              </span>
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700">
              <span>Periode tarif</span>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"
                value={period}
                onChange={(event) => {
                  setPeriod(event.target.value);
                  setSelectedId("");
                  setSelectedRoot("");
                }}
              >
                <option value="">Semua periode</option>
                {years.map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700">
              <span>Status</span>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="AKTIF">Aktif</option>
                <option value="NONAKTIF">Nonaktif</option>
                <option value="SEMUA">Semua</option>
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700">
              <span>Unit kerja</span>
              <select
                className="h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm font-normal"
                value={unitFilter}
                onChange={(event) => setUnitFilter(event.target.value)}
              >
                <option value="">Semua unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.kode_unit} · {unit.nama_unit}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </CardContent>
      </Card>

      {catalog.isLoading ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Memuat katalog analisis…
          </CardContent>
        </Card>
      ) : catalog.isError ? (
        <Card>
          <CardContent className="space-y-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Katalog analisis belum dapat dimuat.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void catalog.refetch()}
            >
              Muat ulang
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(22rem,0.92fr)_minmax(0,1.5fr)]">
          <Card className="min-w-0 overflow-hidden">
            <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Jalur layanan
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Pilih kelompok untuk memetakan unit atau pilih layanan untuk
                  melihat tarif.
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm">
                {visibleRows.length.toLocaleString("id-ID")} item
              </span>
            </div>
            <div className="max-h-[72vh] min-h-[26rem] space-y-1 overflow-auto p-3">
              {roots.length ? (
                roots.map((root) => (
                  <TreeItem
                    key={root.path}
                    node={root}
                    depth={0}
                    expanded={expanded}
                    toggle={togglePath}
                    selectedId={selectedId}
                    onSelect={selectService}
                    onSelectRoot={selectRoot}
                    selectedRoot={selectedRoot}
                    rows={visibleRows.filter(
                      (row) =>
                        row.path_layanan?.split(/\s*>\s*/)[0] === root.label,
                    )}
                  />
                ))
              ) : (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Tidak ada layanan yang cocok dengan filter ini.
                </div>
              )}
            </div>
          </Card>

          <Card className="min-w-0 overflow-hidden">
            {selectedRoot ? (
              <>
                <div className="border-b bg-amber-50/70 px-5 py-4 sm:px-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                    Kelompok layanan · {period || "semua periode"}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    {selectedRoot}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Unit yang dipilih berlaku untuk seluruh layanan pada
                    kelompok ini di periode tersebut.
                  </p>
                </div>
                <div className="space-y-5 p-5 sm:p-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Jumlah tarif
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums">
                        {selectedRootRows.length.toLocaleString("id-ID")}
                      </p>
                    </div>
                    <div className="rounded-lg border bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Pemetaan saat ini
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedRootSummary.unit
                          ? `${selectedRootSummary.unit.kode_unit} · ${selectedRootSummary.unit.nama_unit}`
                          : selectedRootSummary.mixed
                            ? "Lebih dari satu unit"
                            : "Belum ada unit"}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {selectedRootSummary.mapped.toLocaleString("id-ID")}{" "}
                        dari {selectedRootSummary.total.toLocaleString("id-ID")}{" "}
                        tarif sudah memiliki unit.
                      </p>
                    </div>
                  </div>
                  {!period && (
                    <Alert>
                      <AlertDescription>
                        Pilih satu periode agar perubahan unit diterapkan ke
                        satu tahun tarif yang jelas.
                      </AlertDescription>
                    </Alert>
                  )}
                  <label className="grid gap-1.5 text-sm font-medium">
                    Unit kerja penanggung jawab
                    <select
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal"
                      value={rootUnitDraft}
                      onChange={(event) => setRootUnitDraft(event.target.value)}
                    >
                      <option value="">Belum dipetakan</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.kode_unit} · {unit.nama_unit}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs leading-relaxed text-sky-900">
                    Saat disimpan, pemetaan diperbarui pada semua tarif aktif
                    dan nonaktif dalam kelompok ini untuk periode{" "}
                    {period || "yang dipilih"}. Perubahan setiap tarif masuk ke
                    riwayat audit.
                  </div>
                  <div className="flex justify-end">
                    <Button
                      disabled={!period || busy === "root-unit"}
                      onClick={() => void saveRootUnit()}
                    >
                      {busy === "root-unit" ? (
                        <RotateCcw className="animate-spin" size={15} />
                      ) : (
                        <Save size={15} />
                      )}{" "}
                      Simpan pemetaan
                    </Button>
                  </div>
                </div>
              </>
            ) : selected ? (
              <>
                <div className="border-b bg-slate-50 px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-800">
                        Detail layanan ·{" "}
                        {selected.tahun_periode || "tanpa periode"}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-slate-900">
                        {selected.nama_layanan}
                      </h2>
                      <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                        {selected.path_layanan}
                      </p>
                    </div>
                    <StatusBadge
                      status={selected.status_aktif ? "ok" : "neutral"}
                    >
                      {selected.status_aktif ? "Aktif" : "Nonaktif"}
                    </StatusBadge>
                  </div>
                </div>
                <div className="space-y-5 p-5 sm:p-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                      <p className="text-xs font-medium text-amber-900">
                        Tarif layanan
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                        {rupiah(selected.harga_min ?? selected.tarif)}
                        {selected.harga_max != null &&
                        Number(selected.harga_max) !==
                          Number(selected.harga_min ?? selected.tarif) ? (
                          <span className="text-sm font-medium">
                            {" "}
                            – {rupiah(selected.harga_max)}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {selected.satuan || "Satuan belum diisi"}
                      </p>
                    </div>
                    <div className="rounded-lg border bg-white p-4">
                      <p className="text-xs font-medium text-slate-700">
                        Unit penanggung jawab
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {selected.unit_kerja
                          ? `${selected.unit_kerja.kode_unit} · ${selected.unit_kerja.nama_unit}`
                          : "Belum dipetakan"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pemetaan diatur pada kelompok layanan di panel kiri.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Waktu layanan
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {selected.waktu_deskripsi ||
                          (selected.waktu != null
                            ? `${selected.waktu} hari`
                            : "Belum dicatat")}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Rentang hari
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {selected.waktu_min_hari != null ||
                        selected.waktu_max_hari != null
                          ? `${selected.waktu_min_hari ?? "–"} – ${selected.waktu_max_hari ?? "–"} hari`
                          : "Belum dicatat"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Kode layanan
                      </p>
                      <p className="mt-1 break-all text-sm font-medium">
                        {selected.kode}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Tarif minimum · maksimum
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {rupiah(selected.harga_min ?? selected.tarif)} ·{" "}
                        {rupiah(selected.harga_max ?? selected.tarif)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock3 size={14} /> Data waktu yang kosong berarti belum
                      ditetapkan pada referensi tarif.
                    </div>
                    {!editing && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing(true)}
                      >
                        Ubah rincian tarif
                      </Button>
                    )}
                  </div>
                  {editing && draft && (
                    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div>
                        <h3 className="text-sm font-semibold">
                          Perbarui rincian layanan
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Perubahan dicatat pada audit tarif. Kode layanan
                          tetap.
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1 text-xs font-medium">
                          Nama layanan
                          <Input
                            className="h-9 text-sm"
                            value={draft.nama}
                            onChange={(event) =>
                              setDraft({ ...draft, nama: event.target.value })
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-medium">
                          Satuan
                          <Input
                            className="h-9 text-sm"
                            value={draft.satuan}
                            onChange={(event) =>
                              setDraft({ ...draft, satuan: event.target.value })
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-medium">
                          Hierarki layanan (gunakan tanda &gt; antar kategori)
                          <Input
                            className="h-9 text-sm"
                            value={draft.path_layanan}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                path_layanan: event.target.value,
                              })
                            }
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="grid gap-1 text-xs font-medium">
                            Harga minimum
                            <Input
                              type="number"
                              min="0"
                              className="h-9 text-sm"
                              value={draft.harga_min}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  harga_min: event.target.value,
                                })
                              }
                            />
                          </label>
                          <label className="grid gap-1 text-xs font-medium">
                            Harga maksimum
                            <Input
                              type="number"
                              min="0"
                              className="h-9 text-sm"
                              value={draft.harga_max}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  harga_max: event.target.value,
                                })
                              }
                            />
                          </label>
                        </div>
                        <label className="grid gap-1 text-xs font-medium">
                          Waktu (hari)
                          <Input
                            type="number"
                            min="0"
                            className="h-9 text-sm"
                            value={draft.waktu}
                            onChange={(event) =>
                              setDraft({ ...draft, waktu: event.target.value })
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-medium">
                          Deskripsi waktu
                          <Input
                            className="h-9 text-sm"
                            value={draft.waktu_deskripsi}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                waktu_deskripsi: event.target.value,
                              })
                            }
                            placeholder="Contoh: 2–3 hari"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="grid gap-1 text-xs font-medium">
                            Hari minimum
                            <Input
                              type="number"
                              min="0"
                              className="h-9 text-sm"
                              value={draft.waktu_min_hari}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  waktu_min_hari: event.target.value,
                                })
                              }
                            />
                          </label>
                          <label className="grid gap-1 text-xs font-medium">
                            Hari maksimum
                            <Input
                              type="number"
                              min="0"
                              className="h-9 text-sm"
                              value={draft.waktu_max_hari}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  waktu_max_hari: event.target.value,
                                })
                              }
                            />
                          </label>
                        </div>
                        <label className="flex items-center gap-2 self-end rounded-md border bg-white px-3 py-2 text-sm">
                          <input
                            type="checkbox"
                            checked={draft.aktif}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                aktif: event.target.checked,
                              })
                            }
                          />{" "}
                          Tarif aktif
                        </label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(false)}
                        >
                          Batal
                        </Button>
                        <Button
                          size="sm"
                          disabled={busy === "detail"}
                          onClick={() => void saveDetail()}
                        >
                          {busy === "detail" ? (
                            <RotateCcw className="animate-spin" size={14} />
                          ) : (
                            <Save size={14} />
                          )}{" "}
                          Simpan rincian
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex min-h-[26rem] flex-col items-center justify-center p-8 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                  <FolderTree size={22} />
                </span>
                <h2 className="mt-4 text-base font-semibold">
                  Pilih kategori atau layanan
                </h2>
                <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  Pilih kategori untuk mengatur unit seluruh layanannya, atau
                  buka kategori sampai ke layanan untuk melihat tarif dan waktu
                  pengerjaan.
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
