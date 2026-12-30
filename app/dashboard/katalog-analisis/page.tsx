"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  FlaskConical,
  FolderPlus,
  FolderTree,
  Layers3,
  Minus,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Tags,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { use_query } from "@/lib/api/use_query";

type Unit = { id: string; kode_unit: string; nama_unit: string };
type Option = { id: string; kode?: string | null; nama: string };
type Rate = {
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
  metode_uji_id?: string | null;
  metode_uji_master?: Option | null;
  pp_tarif_id?: string | null;
  pp_tarif?: Option | null;
};
type CatalogNode = {
  id: string;
  parent_id: string | null;
  nama: string;
  jenis: "KELOMPOK" | "LAYANAN";
  urutan: number;
  status_aktif: boolean;
  children: CatalogNode[];
  tarif_list: Rate[];
};
type NodeEditor = {
  mode: "create" | "edit";
  jenis: "KELOMPOK" | "LAYANAN";
  parent_id: string | null;
  node?: CatalogNode;
};
type PendingCatalogAction =
  | { action: "DELETE"; node: CatalogNode }
  | { action: "DEACTIVATE"; node: CatalogNode };
type RateDraft = {
  kode: string;
  tahun_periode: string;
  harga_min: string;
  harga_max: string;
  satuan: string;
  unit_kerja_id: string;
  metode_uji_id: string;
  pp_tarif_id: string;
  waktu: string;
  waktu_deskripsi: string;
  waktu_min_hari: string;
  waktu_max_hari: string;
  status_aktif: boolean;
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

function flatten(nodes: CatalogNode[], target: CatalogNode[] = []) {
  for (const node of nodes) {
    target.push(node);
    flatten(node.children || [], target);
  }
  return target;
}

function ratesUnder(node: CatalogNode): Rate[] {
  return [...(node.tarif_list || []), ...(node.children || []).flatMap(ratesUnder)];
}

function pathOf(node: CatalogNode, byId: Map<string, CatalogNode>) {
  const parts = [node.nama];
  let parentId = node.parent_id;
  while (parentId) {
    const parent = byId.get(parentId);
    if (!parent) break;
    parts.unshift(parent.nama);
    parentId = parent.parent_id;
  }
  return parts.join(" › ");
}

function rateLabel(rate: Rate) {
  const min = rate.harga_min ?? rate.tarif;
  const max = rate.harga_max ?? rate.tarif;
  return Number(min) === Number(max) ? rupiah(min) : `${rupiah(min)} – ${rupiah(max)}`;
}

function unitSummary(rates: Rate[]) {
  const units = new Map<string, Unit>();
  for (const rate of rates) if (rate.unit_kerja) units.set(rate.unit_kerja.id, rate.unit_kerja);
  const values = [...units.values()];
  return {
    unit: values.length === 1 ? values[0] : null,
    mixed: values.length > 1,
    mapped: rates.filter((rate) => Boolean(rate.unit_kerja_id)).length,
    total: rates.length,
  };
}

function filterTree(
  nodes: CatalogNode[],
  filters: { query: string; period: string; status: string; unitId: string },
  inheritedMatch = false,
): CatalogNode[] {
  const query = filters.query.trim().toLocaleLowerCase("id-ID");
  return nodes.flatMap((node) => {
    if (filters.status === "AKTIF" && node.jenis === "LAYANAN" && !node.status_aktif) return [];
    if (filters.status === "NONAKTIF" && node.jenis === "LAYANAN" && node.status_aktif) return [];
    const nameMatch = Boolean(query && node.nama.toLocaleLowerCase("id-ID").includes(query));
    const searchContext = inheritedMatch || nameMatch;
    const ownRates = (node.tarif_list || []).filter((rate) => {
      if (filters.period && String(rate.tahun_periode ?? "") !== filters.period) return false;
      if (filters.status === "AKTIF" && !rate.status_aktif) return false;
      if (filters.status === "NONAKTIF" && rate.status_aktif) return false;
      if (filters.unitId && rate.unit_kerja_id !== filters.unitId) return false;
      if (!query || searchContext) return true;
      return `${rate.kode} ${rate.nama_layanan} ${rate.path_layanan || ""}`.toLocaleLowerCase("id-ID").includes(query);
    });
    const children = filterTree(node.children || [], filters, searchContext);
    if (query && !nameMatch && !ownRates.length && !children.length) return [];
    return [{ ...node, tarif_list: ownRates, children }];
  });
}

function countVisibleRates(node: CatalogNode): number {
  return node.tarif_list.length + node.children.reduce((sum, child) => sum + countVisibleRates(child), 0);
}

function CatalogTreeRow({
  node,
  depth,
  expanded,
  selectedId,
  onToggle,
  onSelect,
  onAddChild,
  onRemove,
}: {
  node: CatalogNode;
  depth: number;
  expanded: Set<string>;
  selectedId: string;
  onToggle: (id: string) => void;
  onSelect: (node: CatalogNode) => void;
  onAddChild: (node: CatalogNode) => void;
  onRemove: (node: CatalogNode) => void;
}) {
  const isOpen = expanded.has(node.id);
  const hasChildren = node.children.length > 0;
  const canRemove = !hasChildren && node.tarif_list.length === 0;
  const count = countVisibleRates(node);
  return (
    <div>
      <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: `${depth * 13}px` }}>
        {hasChildren ? (
          <button type="button" onClick={() => onToggle(node.id)} aria-label={isOpen ? "Tutup kelompok" : "Buka kelompok"} className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted">
            {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
        ) : <span className="w-7 shrink-0" />}
        <button type="button" onClick={() => onSelect(node)} className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${selectedId === node.id ? "bg-slate-900 text-white" : node.jenis === "KELOMPOK" && depth === 0 ? "bg-amber-50 text-slate-900 hover:bg-amber-100" : "text-slate-700 hover:bg-slate-100"}`}>
          <span className="flex min-w-0 items-center gap-2">
            {node.jenis === "KELOMPOK" ? <FolderTree size={14} className="shrink-0 text-sky-700" /> : <FlaskConical size={14} className="shrink-0 text-violet-700" />}
            <span className="truncate text-sm font-medium" title={node.nama}>{node.nama}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {!node.status_aktif && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">Nonaktif</span>}
            <span className={`min-w-7 rounded-full px-2 py-0.5 text-center text-[10px] tabular-nums ${selectedId === node.id ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>{count}</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-0.5">
          {node.jenis === "KELOMPOK" && <button type="button" onClick={() => onAddChild(node)} aria-label={`Tambah isi ke ${node.nama}`} title={`Tambah subkelompok atau layanan ke ${node.nama}`} className="grid size-7 place-items-center rounded-md text-sky-700 hover:bg-sky-50 hover:text-sky-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"><Plus size={15} /></button>}
          <button type="button" onClick={() => onRemove(node)} disabled={!canRemove} aria-label={`Hapus ${node.nama}`} title={canRemove ? `Hapus ${node.nama}` : hasChildren ? "Kosongkan turunan terlebih dahulu" : "Node yang memiliki riwayat tarif tidak dapat dihapus"} className="grid size-7 place-items-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-25"><Minus size={15} /></button>
        </div>
      </div>
      {isOpen && hasChildren && <div className="mt-1 space-y-1 border-l border-slate-200 pb-1" style={{ marginLeft: `${depth * 13 + 14}px` }}>
        {node.children.map((child) => <CatalogTreeRow key={child.id} node={child} depth={depth + 1} expanded={expanded} selectedId={selectedId} onToggle={onToggle} onSelect={onSelect} onAddChild={onAddChild} onRemove={onRemove} />)}
      </div>}
    </div>
  );
}

function RateTable({ rows, onEdit }: { rows: Rate[]; onEdit: (rate: Rate) => void }) {
  if (!rows.length) return <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">Tidak ada tarif pada periode dan filter yang dipilih.</div>;
  return <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[600px] text-left text-xs"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600"><tr><th className="px-3 py-2.5">Periode / kode</th><th className="px-3 py-2.5">Tarif</th><th className="px-3 py-2.5">Unit kerja</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5 text-right">Aksi</th></tr></thead><tbody className="divide-y">{rows.map((rate) => <tr key={rate.id} className="bg-white"><td className="px-3 py-2.5"><span className="font-semibold">{rate.tahun_periode ?? "Tanpa periode"}</span><span className="mt-0.5 block text-muted-foreground">{rate.kode}</span></td><td className="px-3 py-2.5"><span className="font-semibold tabular-nums">{rateLabel(rate)}</span><span className="mt-0.5 block text-muted-foreground">{rate.satuan || "Satuan belum diisi"}</span></td><td className="px-3 py-2.5">{rate.unit_kerja ? <><span className="font-medium">{rate.unit_kerja.kode_unit}</span><span className="mt-0.5 block max-w-52 truncate text-muted-foreground" title={rate.unit_kerja.nama_unit}>{rate.unit_kerja.nama_unit}</span></> : <span className="text-amber-700">Belum dipetakan</span>}</td><td className="px-3 py-2.5"><StatusBadge status={rate.status_aktif ? "ok" : "neutral"}>{rate.status_aktif ? "Aktif" : "Nonaktif"}</StatusBadge></td><td className="px-3 py-2.5 text-right"><Button size="sm" variant="outline" className="h-8" onClick={() => onEdit(rate)}>Ubah tarif</Button></td></tr>)}</tbody></table></div>;
}

export default function KatalogAnalisisPage() {
  const user = useCurrentUser();
  const admin = String(user.data?.role || "").toLowerCase() === "superadmin";
  const currentYear = new Date().getFullYear();
  const catalog = use_query({
    tag: "masterPengujian",
    method: "katalog-analisis-bertingkat",
    params: "tree",
    enabled: admin,
    queryFn: async () => requestHrisApi("/api/master-pengujian/katalog-analisis?status=SEMUA"),
  });
  const unitsQuery = use_query({
    tag: "masterPengujian",
    method: "unit-options-katalog-analisis",
    params: "active",
    enabled: admin,
    queryFn: async () => requestHrisApi("/api/unit-kerja?page=1&limit=500"),
  });
  const methodsQuery = use_query({
    tag: "masterPengujian",
    method: "method-options-katalog-analisis",
    params: "active",
    enabled: admin,
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=METODE_UJI&page=1&limit=100&status=AKTIF"),
  });
  const ppQuery = use_query({
    tag: "masterPengujian",
    method: "pp-options-katalog-analisis",
    params: "active",
    enabled: admin,
    queryFn: async () => requestHrisApi("/api/master-pengujian/referensi?jenis=PP_TARIF&page=1&limit=100&status=AKTIF"),
  });

  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState(String(currentYear));
  const [status, setStatus] = useState("AKTIF");
  const [unitFilter, setUnitFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState("");
  const [unitDraft, setUnitDraft] = useState("");
  const [nodeEditor, setNodeEditor] = useState<NodeEditor | null>(null);
  const [nodeName, setNodeName] = useState("");
  const [rateEditor, setRateEditor] = useState<{ mode: "create" | "edit"; rate?: Rate } | null>(null);
  const [rateDraft, setRateDraft] = useState<RateDraft | null>(null);
  const [pendingCatalogAction, setPendingCatalogAction] = useState<PendingCatalogAction | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const roots = useMemo(() => rowsOf(catalog.data) as CatalogNode[], [catalog.data]);
  const allNodes = useMemo(() => flatten(roots), [roots]);
  const nodesById = useMemo(() => new Map(allNodes.map((node) => [node.id, node])), [allNodes]);
  const allRates = useMemo(() => allNodes.flatMap((node) => node.tarif_list || []), [allNodes]);
  const units = useMemo(() => rowsOf(unitsQuery.data) as Unit[], [unitsQuery.data]);
  const methods = useMemo(() => rowsOf(methodsQuery.data) as Option[], [methodsQuery.data]);
  const ppTariffs = useMemo(() => rowsOf(ppQuery.data) as Option[], [ppQuery.data]);
  const periods = useMemo(() => [...new Set(allRates.map((rate) => rate.tahun_periode).filter((year): year is number => year != null))].sort((a, b) => b - a), [allRates]);
  const visibleTree = useMemo(() => filterTree(roots, { query: search, period, status, unitId: unitFilter }), [roots, search, period, status, unitFilter]);
  const selected = nodesById.get(selectedId) || null;
  const selectedPath = selected ? pathOf(selected, nodesById) : "";
  const selectedRates = useMemo(() => {
    if (!selected) return [];
    const query = search.trim().toLocaleLowerCase("id-ID");
    return (selected.tarif_list || []).filter((rate) => {
      if (period && String(rate.tahun_periode ?? "") !== period) return false;
      if (status === "AKTIF" && !rate.status_aktif) return false;
      if (status === "NONAKTIF" && rate.status_aktif) return false;
      if (unitFilter && rate.unit_kerja_id !== unitFilter) return false;
      if (query && !`${rate.kode} ${rate.nama_layanan} ${pathOf(selected, nodesById)}`.toLocaleLowerCase("id-ID").includes(query)) return false;
      return true;
    }).sort((a, b) => (b.tahun_periode ?? 0) - (a.tahun_periode ?? 0) || a.kode.localeCompare(b.kode, "id"));
  }, [selected, period, status, unitFilter, search, nodesById]);
  const visibleRateCount = useMemo(() => visibleTree.reduce((sum, node) => sum + countVisibleRates(node), 0), [visibleTree]);
  const visibleNodeCount = useMemo(() => flatten(visibleTree).length, [visibleTree]);
  const visibleRates = useMemo(() => flatten(visibleTree).flatMap((node) => node.tarif_list), [visibleTree]);
  const mappedRateCount = visibleRates.filter((rate) => Boolean(rate.unit_kerja_id)).length;
  const selectedDescendantRates = useMemo(() => selected ? ratesUnder(selected).filter((rate) => !period || String(rate.tahun_periode ?? "") === period) : [], [selected, period]);
  const selectedUnitSummary = useMemo(() => unitSummary(selectedDescendantRates), [selectedDescendantRates]);

  useEffect(() => {
    if (selected?.jenis !== "KELOMPOK") return;
    setUnitDraft(selectedUnitSummary.unit?.id || "");
  }, [selected?.id, selectedUnitSummary.unit?.id]);

  function toggleNode(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openCreateNode(jenis: "KELOMPOK" | "LAYANAN", parentId: string | null) {
    setNodeName("");
    setNodeEditor({ mode: "create", jenis, parent_id: parentId });
    setError("");
  }

  function openCreateChild(parent: CatalogNode) {
    setNodeName("");
    setNodeEditor({ mode: "create", jenis: "LAYANAN", parent_id: parent.id });
    setError("");
  }

  function openEditNode(node: CatalogNode) {
    setNodeName(node.nama);
    setNodeEditor({ mode: "edit", jenis: node.jenis, parent_id: node.parent_id, node });
    setError("");
  }

  async function saveNode() {
    if (!nodeEditor || !nodeName.trim()) {
      setError("Nama kelompok atau layanan wajib diisi.");
      return;
    }
    setBusy("node");
    setError("");
    setNotice("");
    try {
      const creating = nodeEditor.mode === "create";
      const response: any = await requestHrisApi(creating ? "/api/master-pengujian/katalog-analisis/nodes" : `/api/master-pengujian/katalog-analisis/nodes/${nodeEditor.node!.id}`, {
        method: creating ? "POST" : "PUT",
        body: JSON.stringify(creating ? { nama: nodeName.trim(), jenis: nodeEditor.jenis, parent_id: nodeEditor.parent_id } : { nama: nodeName.trim() }),
      });
      const createdNode = response?.data?.data ?? response?.data;
      setNotice(creating ? "Kelompok atau layanan berhasil ditambahkan." : "Nama katalog berhasil diperbarui.");
      if (creating && nodeEditor.parent_id) setExpanded((current) => new Set(current).add(nodeEditor.parent_id!));
      if (creating && createdNode?.id) setSelectedId(String(createdNode.id));
      setNodeEditor(null);
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  async function removeEmptyNode(node: CatalogNode) {
    setBusy(node.id);
    setError("");
    setNotice("");
    try {
      await requestHrisApi(`/api/master-pengujian/katalog-analisis/nodes/${node.id}`, { method: "DELETE" });
      setPendingCatalogAction(null);
      setSelectedId("");
      setNotice("Node katalog kosong berhasil dihapus.");
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  async function toggleServiceStatus(node: CatalogNode, confirmed = false) {
    const activating = !node.status_aktif;
    if (!activating && !confirmed) {
      setError("");
      setPendingCatalogAction({ action: "DEACTIVATE", node });
      return;
    }
    setBusy(node.id);
    setError("");
    setNotice("");
    try {
      await requestHrisApi(`/api/master-pengujian/katalog-analisis/nodes/${node.id}`, {
        method: "PUT",
        body: JSON.stringify({ status_aktif: activating }),
      });
      setPendingCatalogAction(null);
      setNotice(activating ? "Layanan diaktifkan. Tambahkan atau aktifkan tarif yang berlaku agar dapat dipakai pada penawaran." : "Layanan dan seluruh tarifnya dinonaktifkan.");
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  async function saveGroupUnit() {
    if (!selected || !period) return;
    setBusy("unit");
    setError("");
    setNotice("");
    try {
      const response: any = await requestHrisApi("/api/master-pengujian/katalog-analisis/pemetaan-unit", {
        method: "PUT",
        body: JSON.stringify({ node_id: selected.id, tahun_periode: Number(period), unit_kerja_id: unitDraft || null }),
      });
      const result = response?.data?.data ?? response?.data;
      setNotice(`Pemetaan unit kelompok ${selected.nama} diperbarui pada ${Number(result?.diperbarui ?? 0).toLocaleString("id-ID")} tarif.`);
      await catalog.refetch();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy("");
    }
  }

  function blankRateDraft(rate?: Rate): RateDraft {
    return {
      kode: rate?.kode || "",
      tahun_periode: String(rate?.tahun_periode ?? currentYear),
      harga_min: String(rate?.harga_min ?? rate?.tarif ?? ""),
      harga_max: String(rate?.harga_max ?? rate?.tarif ?? ""),
      satuan: rate?.satuan || "Sampel",
      unit_kerja_id: rate?.unit_kerja_id || "",
      metode_uji_id: rate?.metode_uji_id || "",
      pp_tarif_id: rate?.pp_tarif_id || "",
      waktu: rate?.waktu == null ? "" : String(rate.waktu),
      waktu_deskripsi: rate?.waktu_deskripsi || "",
      waktu_min_hari: rate?.waktu_min_hari == null ? "" : String(rate.waktu_min_hari),
      waktu_max_hari: rate?.waktu_max_hari == null ? "" : String(rate.waktu_max_hari),
      status_aktif: rate?.status_aktif ?? true,
    };
  }

  function openCreateRate() {
    setRateDraft(blankRateDraft());
    setRateEditor({ mode: "create" });
    setError("");
  }

  function openEditRate(rate: Rate) {
    setRateDraft(blankRateDraft(rate));
    setRateEditor({ mode: "edit", rate });
    setError("");
  }

  async function saveRate() {
    if (!selected || !rateEditor || !rateDraft) return;
    const min = Number(rateDraft.harga_min);
    const max = Number(rateDraft.harga_max);
    const year = Number(rateDraft.tahun_periode);
    if (!rateDraft.satuan.trim() || !rateDraft.tahun_periode || !Number.isInteger(year) || year < 2000 || !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min || (rateEditor.mode === "create" && (!rateDraft.kode.trim() || !Number.isFinite(min)))) {
      setError("Kode, periode, satuan, dan rentang tarif harus diisi dengan nilai yang valid.");
      return;
    }
    setBusy("rate");
    setError("");
    setNotice("");
    const body = {
      jenis: "TARIF",
      ...(rateEditor.mode === "create" ? { kode: rateDraft.kode.trim(), nama: selected.nama } : {}),
      tarif: min,
      harga_min: min,
      harga_max: max,
      satuan: rateDraft.satuan.trim(),
      tahun_periode: year,
      unit_kerja_id: rateDraft.unit_kerja_id || null,
      metode_uji_id: rateDraft.metode_uji_id || null,
      pp_tarif_id: rateDraft.pp_tarif_id || null,
      waktu: rateDraft.waktu ? Number(rateDraft.waktu) : null,
      waktu_deskripsi: rateDraft.waktu_deskripsi.trim() || null,
      waktu_min_hari: rateDraft.waktu_min_hari ? Number(rateDraft.waktu_min_hari) : null,
      waktu_max_hari: rateDraft.waktu_max_hari ? Number(rateDraft.waktu_max_hari) : null,
      status_aktif: rateDraft.status_aktif,
    };
    try {
      if (rateEditor.mode === "create") {
        await requestHrisApi(`/api/master-pengujian/katalog-analisis/nodes/${selected.id}/tarif`, { method: "POST", body: JSON.stringify(body) });
        setNotice("Tarif periode baru berhasil ditambahkan pada layanan ini.");
      } else {
        await requestHrisApi(`/api/master-pengujian/referensi/${rateEditor.rate!.id}`, { method: "PUT", body: JSON.stringify(body) });
        setNotice("Tarif berhasil diperbarui.");
      }
      setRateEditor(null);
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
  }

  if (user.isLoading) return <p className="p-6 text-sm text-muted-foreground">Memeriksa akses...</p>;
  if (!admin) return <Alert variant="destructive"><AlertDescription>Katalog analisis hanya dapat dikelola Superadmin.</AlertDescription></Alert>;

  const unitOptions = [{ value: "", label: "Belum dipetakan" }, ...units.map((unit) => ({ value: unit.id, label: `${unit.kode_unit} · ${unit.nama_unit}` }))];
  const methodOptions = [{ value: "", label: "Tidak ditetapkan" }, ...methods.map((item) => ({ value: item.id, label: `${item.kode ? `${item.kode} · ` : ""}${item.nama}` }))];
  const ppOptions = [{ value: "", label: "Tidak ditetapkan" }, ...ppTariffs.map((item) => ({ value: item.id, label: `${item.kode ? `${item.kode} · ` : ""}${item.nama}` }))];

  return (
    <section className="hris-page space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800"><FlaskConical size={21} /></div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">Katalog dan harga layanan</p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Katalog Analisis</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Susun kelompok dan layanan. Pilih satu layanan untuk melihat atau mengelola tarif per periode.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/master-pengujian" className="inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Master pengujian</Link>
          <Button onClick={() => openCreateNode("KELOMPOK", null)}><FolderPlus size={15} /> Tambah kelompok utama</Button>
        </div>
      </header>

      {error && !pendingCatalogAction && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {notice && <Alert><AlertDescription>{notice}</AlertDescription></Alert>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 !p-4"><span className="grid size-9 place-items-center rounded-lg bg-slate-100 text-slate-700"><Tags size={17} /></span><div><p className="text-xs text-muted-foreground">Tarif pada daftar</p><p className="text-lg font-semibold tabular-nums">{visibleRateCount.toLocaleString("id-ID")}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 !p-4"><span className="grid size-9 place-items-center rounded-lg bg-amber-100 text-amber-800"><Layers3 size={17} /></span><div><p className="text-xs text-muted-foreground">Kelompok dan layanan</p><p className="text-lg font-semibold tabular-nums">{visibleNodeCount.toLocaleString("id-ID")}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 !p-4"><span className="grid size-9 place-items-center rounded-lg bg-emerald-100 text-emerald-800"><BadgeCheck size={17} /></span><div><p className="text-xs text-muted-foreground">Tarif dengan unit kerja</p><p className="text-lg font-semibold tabular-nums">{mappedRateCount.toLocaleString("id-ID")} <span className="text-xs font-normal text-muted-foreground">/ {visibleRateCount.toLocaleString("id-ID")}</span></p></div></CardContent></Card>
      </div>

      <Card><CardContent className="space-y-3 !p-4 sm:!p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><SlidersHorizontal size={16} className="text-slate-500" /><div><h2 className="text-sm font-semibold">Cari dan saring katalog</h2><p className="mt-0.5 text-xs text-muted-foreground">Filter berlaku pada pohon layanan dan daftar tarif di panel detail.</p></div></div><Button type="button" size="sm" variant="ghost" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button></div>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700"><span>Kata kunci</span><span className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><Input className="h-9 pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Kelompok, layanan, atau kode tarif" /></span></label>
          <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700"><span>Periode tarif</span><select className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="">Semua periode</option>{periods.map((year) => <option key={year} value={String(year)}>{year}</option>)}</select></label>
          <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700"><span>Status</span><select className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal" value={status} onChange={(event) => setStatus(event.target.value)}><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif</option><option value="SEMUA">Semua</option></select></label>
          <label className="grid min-w-0 gap-1 text-xs font-medium text-slate-700"><span>Unit kerja</span><select className="h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm font-normal" value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)}><option value="">Semua unit</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.kode_unit} · {unit.nama_unit}</option>)}</select></label>
        </div>
      </CardContent></Card>

      {catalog.isLoading ? <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Memuat struktur katalog...</CardContent></Card> : catalog.isError ? <Card><CardContent className="space-y-3 p-8 text-center"><p className="text-sm text-muted-foreground">Katalog layanan belum dapat dimuat.</p><Button variant="outline" size="sm" onClick={() => void catalog.refetch()}>Muat ulang</Button></CardContent></Card> : (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(22rem,0.9fr)_minmax(0,1.35fr)]">
          <Card className="min-w-0 overflow-hidden">
            <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3"><div><h2 className="text-sm font-semibold text-slate-900">Struktur layanan</h2><p className="mt-0.5 text-xs text-muted-foreground">Pilih kelompok untuk mengelola isi, atau pilih layanan untuk mengelola tarif.</p></div><span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm">{visibleNodeCount.toLocaleString("id-ID")} node</span></div>
            <div className="max-h-[72vh] min-h-[26rem] space-y-1 overflow-auto p-3">
              {visibleTree.length ? visibleTree.map((node) => <CatalogTreeRow key={node.id} node={node} depth={0} expanded={expanded} selectedId={selectedId} onToggle={toggleNode} onSelect={(item) => setSelectedId(item.id)} onAddChild={openCreateChild} onRemove={(item) => { setError(""); setPendingCatalogAction({ action: "DELETE", node: item }); }} />) : <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Tidak ada kelompok atau layanan yang cocok dengan filter.</div>}
            </div>
          </Card>

          <Card className="min-w-0 overflow-hidden">
            {!selected ? <div className="grid min-h-[26rem] place-items-center p-8 text-center text-sm text-muted-foreground">Pilih kelompok atau layanan dari struktur di sebelah kiri.</div> : selected.jenis === "KELOMPOK" ? (
              <>
                <div className="border-b bg-sky-50/70 px-5 py-4 sm:px-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-sky-800">Kelompok layanan</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{selected.nama}</h2><p className="mt-1 text-xs text-muted-foreground">{selectedPath}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => openEditNode(selected)}><Pencil size={14} /> Ubah nama</Button>{!selected.children.length && !selected.tarif_list.length && <Button size="sm" variant="outline" onClick={() => { setError(""); setPendingCatalogAction({ action: "DELETE", node: selected }); }} disabled={busy === selected.id}><Trash2 size={14} /> Hapus</Button>}</div></div></div>
                <div className="space-y-4 p-5 sm:p-6">
                  <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border bg-slate-50 p-3"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Isi kelompok</p><p className="mt-1 text-sm font-semibold">{selected.children.length} kelompok/layanan langsung</p><p className="mt-1 text-xs text-muted-foreground">{ratesUnder(selected).length} tarif pada seluruh turunannya</p></div><div className="rounded-lg border bg-slate-50 p-3"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Pemetaan unit · {period || "semua periode"}</p><p className="mt-1 text-sm font-semibold">{selectedUnitSummary.unit ? `${selectedUnitSummary.unit.kode_unit} · ${selectedUnitSummary.unit.nama_unit}` : selectedUnitSummary.mixed ? "Lebih dari satu unit" : "Belum dipetakan"}</p><p className="mt-1 text-xs text-muted-foreground">{selectedUnitSummary.mapped} dari {selectedUnitSummary.total} tarif memiliki unit kerja.</p></div></div>
                  <p className="text-xs text-muted-foreground">Untuk menambah subkelompok atau layanan di sini, gunakan tombol + pada baris kelompok di struktur layanan.</p>
                  <ModalSection title="Unit kerja kelompok" description="Pemetaan diterapkan pada seluruh tarif turunannya untuk periode yang dipilih.">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><label className="grid min-w-0 gap-1 text-sm">Periode tarif<select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="">Pilih periode</option>{periods.map((year) => <option key={year} value={String(year)}>{year}</option>)}</select></label><label className="grid min-w-0 gap-1 text-sm sm:col-span-2">Unit kerja penanggung jawab<FilterCombobox options={unitOptions} value={unitDraft} onValueChange={setUnitDraft} label="Unit kerja" /></label><Button disabled={!period || busy === "unit"} onClick={() => void saveGroupUnit()}><Save size={14} /> Simpan pemetaan</Button></div>
                  </ModalSection>
                  {selected.tarif_list.length > 0 && <ModalSection title="Tarif yang melekat pada kelompok ini" description="Sebagian kelompok memiliki tarif langsung selain layanan turunannya. Tarif tetap dikelola per periode." action={<Button size="sm" onClick={openCreateRate}><Plus size={14} /> Tambah tarif periode</Button>}><RateTable rows={selectedRates} onEdit={openEditRate} /></ModalSection>}
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs leading-relaxed text-sky-900">Untuk mengurangi katalog, nonaktifkan layanan dan tarifnya. Kelompok hanya dapat dihapus jika belum memiliki layanan atau turunan.</div>
                </div>
              </>
            ) : (
              <>
                <div className="border-b bg-violet-50/70 px-5 py-4 sm:px-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-violet-800">Layanan</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{selected.nama}</h2><p className="mt-1 text-xs text-muted-foreground">{selectedPath}</p></div><div className="flex flex-wrap gap-2"><StatusBadge status={selected.status_aktif ? "ok" : "neutral"}>{selected.status_aktif ? "Aktif" : "Nonaktif"}</StatusBadge><Button size="sm" variant="outline" onClick={() => openEditNode(selected)}><Pencil size={14} /> Ubah nama</Button><Button size="sm" variant="outline" disabled={busy === selected.id} onClick={() => void toggleServiceStatus(selected)}><Power size={14} /> {selected.status_aktif ? "Nonaktifkan" : "Aktifkan"}</Button>{!selected.tarif_list.length && <Button size="sm" variant="outline" onClick={() => { setError(""); setPendingCatalogAction({ action: "DELETE", node: selected }); }} disabled={busy === selected.id}><Trash2 size={14} /> Hapus</Button>}</div></div></div>
                <div className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Tarif layanan</h3><p className="mt-1 text-xs text-muted-foreground">Harga dikelola per periode. Tarif lama tetap menjadi riwayat transaksi.</p></div><Button size="sm" disabled={!selected.status_aktif} onClick={openCreateRate}><Plus size={14} /> Tambah tarif periode</Button></div>
                  <RateTable rows={selectedRates} onEdit={openEditRate} />
                  {selectedRates[0] && <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border bg-slate-50 p-3"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Metode uji pada tarif terbaru</p><p className="mt-1 text-sm font-medium">{selectedRates[0].metode_uji_master?.nama || "Belum ditetapkan"}</p></div><div className="rounded-lg border bg-slate-50 p-3"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Dasar tarif pada tarif terbaru</p><p className="mt-1 text-sm font-medium">{selectedRates[0].pp_tarif?.nama || "Belum ditetapkan"}</p></div></div>}
                  <div className="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground"><Clock3 size={14} /> Harga transaksi yang sudah dicatat tetap memakai snapshot saat order dibuat.</div>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      <Modal open={Boolean(nodeEditor)} onClose={() => setNodeEditor(null)} title={nodeEditor?.mode === "edit" ? `Ubah ${nodeEditor.jenis === "KELOMPOK" ? "kelompok" : "layanan"}` : `Tambah ${nodeEditor?.parent_id ? "isi kelompok" : "kelompok utama"}`} description={nodeEditor?.mode === "create" && nodeEditor.parent_id ? `Induk: ${nodesById.get(nodeEditor.parent_id)?.nama || "Kelompok"}. Pilih jenis isi yang akan ditambahkan.` : "Nama kelompok disimpan sebagai node katalog; tingkat turunannya dapat ditambahkan kemudian."} size="md" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setNodeEditor(null)}>Batal</Button><Button disabled={busy === "node"} onClick={() => void saveNode()}><Save size={14} /> Simpan</Button></>}>
        {nodeEditor?.mode === "create" && nodeEditor.parent_id && <ModalSection title="Jenis isi" description="Kelompok untuk menambah tingkat kategori lagi; layanan untuk item yang memiliki tarif." className="p-4"><div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => setNodeEditor((current) => current ? { ...current, jenis: "KELOMPOK" } : current)} className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition ${nodeEditor.jenis === "KELOMPOK" ? "border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-500" : "hover:bg-muted/50"}`}><FolderTree size={17} /><span><span className="block font-semibold">Subkelompok</span><span className="mt-0.5 block text-xs text-muted-foreground">Untuk membuat cabang kategori</span></span></button><button type="button" onClick={() => setNodeEditor((current) => current ? { ...current, jenis: "LAYANAN" } : current)} className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition ${nodeEditor.jenis === "LAYANAN" ? "border-violet-500 bg-violet-50 text-violet-900 ring-1 ring-violet-500" : "hover:bg-muted/50"}`}><FlaskConical size={17} /><span><span className="block font-semibold">Layanan</span><span className="mt-0.5 block text-xs text-muted-foreground">Untuk menambahkan item tarif</span></span></button></div></ModalSection>}
        <ModalSection title={nodeEditor?.jenis === "KELOMPOK" ? "Nama kelompok" : "Nama layanan"} description={nodeEditor?.jenis === "LAYANAN" ? "Tarif dan unit kerja ditetapkan setelah layanan dibuat." : "Kelompok membantu pengguna menelusuri layanan."} className="p-4"><label className="grid gap-1.5 text-sm font-medium">Nama<Input autoFocus maxLength={500} value={nodeName} onChange={(event) => setNodeName(event.target.value)} placeholder={nodeEditor?.jenis === "KELOMPOK" ? "Contoh: Jasa Laboratorium" : "Contoh: Analisis kualitas minyak"} /></label></ModalSection>
      </Modal>

      <Modal
        open={Boolean(pendingCatalogAction)}
        onClose={() => {
          if (pendingCatalogAction && busy === pendingCatalogAction.node.id) return;
          setPendingCatalogAction(null);
          setError("");
        }}
        title={pendingCatalogAction?.action === "DELETE" ? "Hapus node katalog?" : "Nonaktifkan layanan?"}
        description={pendingCatalogAction?.action === "DELETE" ? "Tinjau node yang akan dihapus sebelum melanjutkan." : "Layanan ini tidak akan tersedia untuk penawaran baru."}
        size="sm"
        bodyClassName="space-y-3"
        footer={
          <>
            <Button variant="outline" disabled={Boolean(pendingCatalogAction && busy === pendingCatalogAction.node.id)} onClick={() => { setPendingCatalogAction(null); setError(""); }}>Batal</Button>
            <Button
              variant="destructive"
              disabled={!pendingCatalogAction || busy === pendingCatalogAction.node.id}
              onClick={() => {
                if (!pendingCatalogAction) return;
                if (pendingCatalogAction.action === "DELETE") void removeEmptyNode(pendingCatalogAction.node);
                else void toggleServiceStatus(pendingCatalogAction.node, true);
              }}
            >
              {pendingCatalogAction?.action === "DELETE" ? <><Trash2 size={14} /> Hapus node</> : <><Power size={14} /> Nonaktifkan layanan</>}
            </Button>
          </>
        }
      >
        {pendingCatalogAction && <div className="space-y-3">
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
            <p className="text-sm font-semibold text-slate-900">{pendingCatalogAction.node.nama}</p>
            <p className="mt-1 text-xs text-slate-600">{pathOf(pendingCatalogAction.node, nodesById)}</p>
          </div>
          {pendingCatalogAction.action === "DELETE" ? (
            <p className="text-sm leading-relaxed text-muted-foreground">Node katalog akan dihapus permanen. Penghapusan hanya berhasil jika node belum memiliki turunan atau riwayat tarif.</p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">Semua tarif layanan ini juga akan dinonaktifkan untuk penawaran baru. Riwayat transaksi yang sudah tercatat tetap tersimpan.</p>
          )}
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        </div>}
      </Modal>

      <Modal open={Boolean(rateEditor)} onClose={() => setRateEditor(null)} title={rateEditor?.mode === "create" ? "Tambah tarif periode" : "Ubah tarif layanan"} description={selected ? `${selected.nama} · ${selectedPath}` : "Tarif per periode"} size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setRateEditor(null)}>Batal</Button><Button disabled={busy === "rate"} onClick={() => void saveRate()}><Save size={14} /> Simpan tarif</Button></>}>
        {rateDraft && <div className="space-y-4">
          <ModalSection title="Identitas dan harga" description="Setiap periode dapat memiliki satu tarif. Perubahan pada periode lama dicatat pada tarif tersebut." className="p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {rateEditor?.mode === "create" ? <label className="grid min-w-0 gap-1.5 text-sm">Kode tarif<Input maxLength={100} value={rateDraft.kode} onChange={(event) => setRateDraft({ ...rateDraft, kode: event.target.value })} placeholder="Contoh: TRF-2027-0001" /></label> : <div className="grid gap-1 text-sm"><span>Kode tarif</span><div className="flex h-10 items-center rounded-md border bg-muted/30 px-3 font-medium">{rateEditor?.rate?.kode}</div></div>}
              <label className="grid min-w-0 gap-1.5 text-sm">Periode tarif<Input type="number" min="2000" max="2200" value={rateDraft.tahun_periode} onChange={(event) => setRateDraft({ ...rateDraft, tahun_periode: event.target.value })} /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Harga minimum<MoneyInput value={rateDraft.harga_min} onValueChange={(value) => setRateDraft({ ...rateDraft, harga_min: value })} /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Harga maksimum<MoneyInput value={rateDraft.harga_max} onValueChange={(value) => setRateDraft({ ...rateDraft, harga_max: value })} /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Satuan<Input maxLength={100} value={rateDraft.satuan} onChange={(event) => setRateDraft({ ...rateDraft, satuan: event.target.value })} placeholder="Contoh: Sampel, Paket, Hari" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Unit kerja<FilterCombobox options={unitOptions} value={rateDraft.unit_kerja_id} onValueChange={(value) => setRateDraft({ ...rateDraft, unit_kerja_id: value })} label="Unit kerja" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Metode uji<FilterCombobox options={methodOptions} value={rateDraft.metode_uji_id} onValueChange={(value) => setRateDraft({ ...rateDraft, metode_uji_id: value })} label="Metode uji" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm">Dasar tarif / PP<FilterCombobox options={ppOptions} value={rateDraft.pp_tarif_id} onValueChange={(value) => setRateDraft({ ...rateDraft, pp_tarif_id: value })} label="Dasar tarif / PP" /></label>
            </div>
          </ModalSection>
          <ModalSection title="Waktu dan status" description="Informasi waktu bersifat pendukung dan dapat dilengkapi kemudian." className="p-4">
            <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm">Waktu layanan (hari)<Input type="number" min="0" value={rateDraft.waktu} onChange={(event) => setRateDraft({ ...rateDraft, waktu: event.target.value })} /></label><label className="grid gap-1.5 text-sm">Keterangan waktu<Input value={rateDraft.waktu_deskripsi} onChange={(event) => setRateDraft({ ...rateDraft, waktu_deskripsi: event.target.value })} placeholder="Contoh: 2–3 hari kerja" /></label><label className="grid gap-1.5 text-sm">Rentang hari minimum<Input type="number" min="0" value={rateDraft.waktu_min_hari} onChange={(event) => setRateDraft({ ...rateDraft, waktu_min_hari: event.target.value })} /></label><label className="grid gap-1.5 text-sm">Rentang hari maksimum<Input type="number" min="0" value={rateDraft.waktu_max_hari} onChange={(event) => setRateDraft({ ...rateDraft, waktu_max_hari: event.target.value })} /></label><label className="flex items-center gap-2 self-end rounded-md border bg-background px-3 py-2.5 text-sm sm:col-span-2"><input type="checkbox" checked={rateDraft.status_aktif} onChange={(event) => setRateDraft({ ...rateDraft, status_aktif: event.target.checked })} /> Tarif aktif untuk penawaran baru</label></div>
          </ModalSection>
        </div>}
      </Modal>
    </section>
  );
}
