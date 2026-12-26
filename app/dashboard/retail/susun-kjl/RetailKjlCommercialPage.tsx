"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  FolderTree,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";
import { jobSampleRequirementLabel, kategoriJobOptions, jobOutputLabel } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type ServiceLine = { tarif_retail_id: string; jumlah: string; tarif_disepakati: string; catatan: string };
type CatalogGroup = { path: string; name: string; children: CatalogGroup[]; tariffs: Row[] };
const CATALOG_PAGE_SIZE = 40;

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function paginationOf(value: unknown) {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (current.pagination) return current.pagination as { total_datas?: number; total_pages?: number };
    current = current.data;
  }
  return { total_datas: 0, total_pages: 1 };
}

function displayDate(value: unknown) {
  if (!value) return "Tanggal belum dicatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? "Tanggal belum dicatat"
    : date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

function jobCategoryLabel(value: unknown) {
  const category = String(value ?? "");
  const known = kategoriJobOptions.find((option) => option.value === category)?.label;
  if (known) return known;
  const legacyLabels: Record<string, string> = {
    KAJIAN: "Kajian",
    DOMINAN_LAB: "Dominan Laboratorium",
    DOMINAN_STUDI: "Dominan Jasa Studi",
  };
  return legacyLabels[category] ?? "Jenis layanan belum ditetapkan";
}

function tariffRange(tariff: Row) {
  const minimum = Number(tariff.harga_min ?? tariff.tarif ?? 0);
  const maximum = Number(tariff.harga_max ?? tariff.tarif ?? 0);
  return { minimum, maximum, ranged: minimum !== maximum };
}

function catalogPath(tariff: Row) {
  const name = String(tariff.nama_layanan ?? "").trim();
  const raw = String(tariff.path_layanan ?? tariff.kategori ?? "").trim();
  const parts = raw.split(/\s*>\s*/).map((part) => part.trim()).filter(Boolean);
  if (parts.length && name && parts[parts.length - 1].toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID")) parts.pop();
  return parts.length ? parts : ["Layanan lainnya"];
}

function buildCatalog(tariffs: Row[]): CatalogGroup[] {
  const roots: CatalogGroup[] = [];
  const byPath = new Map<string, CatalogGroup>();
  for (const tariff of tariffs) {
    let parent: CatalogGroup | undefined;
    const parts = catalogPath(tariff);
    parts.forEach((name, index) => {
      const path = parts.slice(0, index + 1).join(" > ");
      let node = byPath.get(path);
      if (!node) {
        node = { path, name, children: [], tariffs: [] };
        byPath.set(path, node);
        if (parent) parent.children.push(node);
        else roots.push(node);
      }
      parent = node;
    });
    parent?.tariffs.push(tariff);
  }
  const sort = (nodes: CatalogGroup[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name, "id"));
    nodes.forEach((node) => sort(node.children));
  };
  sort(roots);
  return roots;
}

function countTariffs(group: CatalogGroup): number {
  return group.tariffs.length + group.children.reduce((sum, child) => sum + countTariffs(child), 0);
}

function CatalogGroupRow({
  group,
  depth,
  expanded,
  selectedPath,
  onToggle,
  onSelect,
}: {
  group: CatalogGroup;
  depth: number;
  expanded: Set<string>;
  selectedPath: string;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
}) {
  const active = selectedPath === group.path;
  const isOpen = expanded.has(group.path);
  const hasChildren = group.children.length > 0;
  return <div>
    <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: `${depth * 13}px` }}>
      {hasChildren ? <button type="button" onClick={() => onToggle(group.path)} aria-label={isOpen ? `Tutup ${group.name}` : `Buka ${group.name}`} className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted">{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button> : <span className="w-7 shrink-0" />}
      <button type="button" onClick={() => { onSelect(group.path); if (hasChildren && !isOpen) onToggle(group.path); }} className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${active ? "bg-slate-900 font-medium text-white" : depth === 0 ? "bg-sky-50/70 text-slate-800 hover:bg-sky-100" : "text-slate-700 hover:bg-sky-50"}`}>
        <span className="flex min-w-0 items-center gap-2"><FolderTree size={14} className={`shrink-0 ${active ? "text-sky-200" : "text-sky-700"}`} /><span className="truncate text-sm font-medium" title={group.name}>{group.name}</span></span>
        <span className={`min-w-7 shrink-0 rounded-full px-2 py-0.5 text-center text-[10px] tabular-nums ${active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>{countTariffs(group).toLocaleString("id-ID")}</span>
      </button>
    </div>
    {isOpen && hasChildren && <div className="mt-1 space-y-1 border-l border-slate-200 pb-1" style={{ marginLeft: `${depth * 13 + 14}px` }}>
      {group.children.map((child) => <CatalogGroupRow key={child.path} group={child} depth={depth + 1} expanded={expanded} selectedPath={selectedPath} onToggle={onToggle} onSelect={onSelect} />)}
    </div>}
  </div>;
}

export default function RetailKjlCommercialPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLocaleLowerCase("id-ID");
  const canCompose = role === "superadmin" || role === "pilt_cs";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Row | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedGroupPath, setSelectedGroupPath] = useState("");
  const [expandedCatalogGroups, setExpandedCatalogGroups] = useState<Set<string>>(new Set());
  const [browseAllCatalog, setBrowseAllCatalog] = useState(false);
  const [catalogPage, setCatalogPage] = useState(1);
  const [lines, setLines] = useState<ServiceLine[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const deferredCatalogSearch = useDeferredValue(catalogSearch.trim().toLocaleLowerCase("id-ID"));
  const isCatalogSearchPending = catalogSearch.trim().toLocaleLowerCase("id-ID") !== deferredCatalogSearch;

  const queueQuery = use_query({
    tag: "retail",
    method: "retailKjlCommercialQueue",
    params: { page, limit: pageSize, query: deferredSearch, status_validasi_teknis: "MENUNGGU_PILT_CS" },
    enabled: canCompose,
    queryFn: async ({ page: currentPage, limit, query }) => {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(limit), status_validasi_teknis: "MENUNGGU_PILT_CS" });
      if (query) params.set("query", query);
      return requestHrisApi(`/api/retail/kebutuhan-kjl?${params.toString()}`);
    },
  });
  const tariffQuery = use_query({
    tag: "retail",
    method: "retailActiveTariffsForKjl",
    params: {},
    enabled: canCompose && Boolean(selected),
    queryFn: async () => requestHrisApi("/api/retail/tarif"),
  });

  const rows = useMemo(() => rowsOf(queueQuery.data), [queueQuery.data]);
  const pagination = paginationOf(queueQuery.data);
  const total = Number(pagination.total_datas ?? rows.length);
  const totalPages = Math.max(1, Number(pagination.total_pages ?? 1));
  const tariffs = useMemo(() => rowsOf(tariffQuery.data), [tariffQuery.data]);
  const catalog = useMemo(() => buildCatalog(tariffs), [tariffs]);
  const tariffById = useMemo(() => new Map(tariffs.map((tariff) => [String(tariff.id), tariff])), [tariffs]);
  const searchedTariffs = useMemo(() => {
    if (!deferredCatalogSearch) return tariffs;
    return tariffs.filter((tariff) => `${tariff.kode ?? ""} ${tariff.nama_layanan ?? ""} ${tariff.path_layanan ?? ""} ${tariff.kategori ?? ""} ${tariff.parameter_uji ?? ""} ${tariff.metode_uji ?? ""}`.toLocaleLowerCase("id-ID").includes(deferredCatalogSearch));
  }, [deferredCatalogSearch, tariffs]);
  const visibleCatalog = useMemo(() => deferredCatalogSearch ? buildCatalog(searchedTariffs) : catalog, [catalog, deferredCatalogSearch, searchedTariffs]);

  const visibleTariffs = useMemo(() => {
    const matchesGroup = (tariff: Row) => !selectedGroupPath || catalogPath(tariff).join(" > ") === selectedGroupPath || catalogPath(tariff).join(" > ").startsWith(`${selectedGroupPath} > `);
    const matchesQuery = (tariff: Row) => !deferredCatalogSearch || searchedTariffs.includes(tariff);
    if (!browseAllCatalog && !selectedGroupPath && !deferredCatalogSearch) return [];
    return tariffs.filter((tariff) => matchesGroup(tariff) && matchesQuery(tariff)).sort((a, b) => String(a.nama_layanan ?? "").localeCompare(String(b.nama_layanan ?? ""), "id"));
  }, [browseAllCatalog, deferredCatalogSearch, searchedTariffs, selectedGroupPath, tariffs]);
  const catalogPageCount = Math.max(1, Math.ceil(visibleTariffs.length / CATALOG_PAGE_SIZE));
  const pageTariffs = visibleTariffs.slice((catalogPage - 1) * CATALOG_PAGE_SIZE, catalogPage * CATALOG_PAGE_SIZE);

  const lineDetails = useMemo(() => lines.map((line) => {
    const tariff = tariffById.get(line.tarif_retail_id);
    const range = tariff ? tariffRange(tariff) : { minimum: 0, maximum: 0, ranged: false };
    const amount = range.ranged ? Number(line.tarif_disepakati || 0) : range.minimum;
    const quantity = Number(line.jumlah || 0);
    return { line, tariff, range, amount, quantity, subtotal: amount * quantity };
  }), [lines, tariffById]);
  const totalValue = lineDetails.reduce((sum, item) => sum + (Number.isSafeInteger(item.subtotal) ? item.subtotal : 0), 0);
  const linesValid = lineDetails.length > 0 && lineDetails.every(({ tariff, line, range, amount, quantity, subtotal }) => {
    if (!tariff || !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(subtotal)) return false;
    if (range.ranged && (!Number.isSafeInteger(amount) || amount < range.minimum || amount > range.maximum)) return false;
    return true;
  });
  const canSubmit = linesValid && Number.isSafeInteger(totalValue) && totalValue > 0 && totalValue < 50_000_000 && !saving;

  function openComposer(row: Row) {
    setSelected(row);
    setCatalogSearch("");
    setSelectedGroupPath("");
    setBrowseAllCatalog(false);
    setCatalogPage(1);
    setLines([]);
    setError("");
  }

  function closeComposer() {
    if (saving) return;
    setSelected(null);
    setError("");
  }

  function addTariff(tariff: Row) {
    const id = String(tariff.id);
    if (lines.some((line) => line.tarif_retail_id === id)) return;
    const range = tariffRange(tariff);
    setLines((current) => [...current, { tarif_retail_id: id, jumlah: "1", tarif_disepakati: range.ranged ? String(range.minimum) : "", catatan: "" }]);
    setError("");
  }

  function toggleCatalogGroup(path: string) {
    setExpandedCatalogGroups((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function updateLine(tariffId: string, patch: Partial<ServiceLine>) {
    setLines((current) => current.map((line) => line.tarif_retail_id === tariffId ? { ...line, ...patch } : line));
  }

  async function submitServices() {
    if (!selected) return;
    if (!linesValid) {
      setError("Lengkapi jumlah layanan dan tarif yang disepakati untuk tarif rentang.");
      return;
    }
    if (totalValue <= 0 || totalValue >= 50_000_000) {
      setError("Total sebelum pajak harus lebih dari Rp0 dan kurang dari Rp50.000.000.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${selected.id}/layanan-kjl`, {
        method: "POST",
        body: JSON.stringify({
          rincian: lineDetails.map(({ line, amount }) => ({
            tarif_retail_id: line.tarif_retail_id,
            jumlah: Number(line.jumlah),
            tarif_disepakati: amount,
            ...(line.catatan.trim() ? { catatan: line.catatan.trim() } : {}),
          })),
        }),
      });
      const submittedJob = String(selected.nomor_order_pilt ?? selected.nomor_job ?? "KJL");
      setSelected(null);
      setNotice(`Layanan KJL ${submittedJob} dikirim ke antrean Verifikasi Kebutuhan KJL oleh Pemtek.`);
      await queueQuery.refetch();
    } catch (submitError) {
      setError(apiErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: "nomor_job",
      header: "ORDER / JOB",
      className: "min-w-[14rem]",
      render: (row: Row) => <div><p className="text-xs font-medium text-sky-800">Nomor KJL</p><p className="mt-0.5 font-semibold">{row.nomor_order_pilt ?? row.nomor_job ?? "Belum tercatat"}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{row.nama_pekerjaan || "Nama pekerjaan menunggu penetapan Ketua Kelompok"}</p></div>,
    },
    {
      key: "klien",
      header: "KLIEN / UNIT",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><p className="font-medium">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum tercatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.unit_pelaksana?.nama_unit ?? "Unit pelaksana belum ditetapkan"}</p></div>,
    },
    {
      key: "kategori_job",
      header: "JENIS KAJIAN / LAYANAN",
      className: "min-w-[13rem]",
      render: (row: Row) => { const sampleRequirement = jobSampleRequirementLabel(row.kategori_job, row.ada_sampel); return <div><span className="inline-flex max-w-full rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">{jobCategoryLabel(row.kategori_job)}</span>{row.jenis_bukti_hasil ? <p className="mt-1.5 text-xs text-muted-foreground">{jobOutputLabel(row.jenis_bukti_hasil)}</p> : !sampleRequirement && row.ada_sampel !== null && row.ada_sampel !== undefined ? <p className="mt-1.5 text-xs text-muted-foreground">{row.ada_sampel ? "Dengan sampel" : "Tanpa sampel"}</p> : null}{sampleRequirement && <p className="mt-1.5 text-xs text-muted-foreground">Sampel: {sampleRequirement}</p>}</div>; },
    },
    {
      key: "kebutuhan",
      header: "KEBUTUHAN",
      className: "min-w-[13rem] max-w-[22rem]",
      render: (row: Row) => <div><p className="line-clamp-2 font-medium">{row.detail_perconto || row.keterangan || "Kebutuhan menunggu rincian"}</p><p className="mt-1 text-xs text-muted-foreground">{displayDate(row.tanggal_permohonan)}</p></div>,
    },
    {
      key: "status",
      header: "TAHAP",
      className: "min-w-[12rem]",
      render: () => <StatusBadge status="warn">Menunggu susun layanan · PILT CS</StatusBadge>,
    },
    {
      key: "aksi",
      header: "AKSI",
      className: "min-w-[12rem] text-right",
      render: (row: Row) => <Button type="button" size="sm" onClick={() => openComposer(row)}><ClipboardList size={15} /> Susun layanan</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!canCompose) return <Alert variant="destructive" className="m-6"><AlertDescription>Halaman Susun Layanan & Tarif KJL hanya dapat digunakan PILT Customer Service dan Superadmin.</AlertDescription></Alert>;

  return <main className="space-y-6 pb-8">
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-gradient-to-r from-white via-white to-sky-50 p-5 shadow-sm sm:p-7">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-sky-800"><FlaskConical size={17} /> Operasional · Retail</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Susun Layanan & Tarif KJL</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">PILT Customer Service memilih layanan dari katalog tarif. Setelah dikirim, Pemtek menetapkan metode dan pelaksana sebelum Ketua Kelompok memvalidasi KJL.</p>
      </div>
      <Button type="button" variant="outline" onClick={() => void queueQuery.refetch()} disabled={queueQuery.isFetching}>{queueQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang</Button>
    </header>

    {notice && <Alert><AlertDescription>{notice}</AlertDescription></Alert>}

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Antrean penyusunan layanan</CardTitle><CardDescription className="mt-1">Daftar permohonan yang sudah dicatat PILT dan siap dilengkapi layanan serta tarif.</CardDescription></div>
        <span className="rounded-full border bg-muted/30 px-3 py-1 text-xs font-medium">{total} permohonan menunggu</span>
      </CardHeader>
      <CardContent className="p-5">
        {queueQuery.isError ? <EmptyData label={apiErrorMessage(queueQuery.error, "Antrean KJL belum dapat dimuat.")} action={<Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()}>Coba lagi</Button>} /> : queueQuery.isLoading ? <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean KJL...</div> : <DataTable
          rows={rows}
          rowKey={(row, index) => String(row.id ?? index)}
          columns={columns}
          remoteSearch
          searchValue={search}
          onSearchChange={(value) => { setSearch(value); setPage(1); }}
          searchPlaceholder="Cari nomor order, Job, klien, atau kebutuhan"
          emptyMessage="Tidak ada permohonan yang menunggu susunan layanan PILT CS."
          tableClassName="min-w-[86rem]"
          pagination={{ page, pageSize, total, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
        />}
      </CardContent>
    </Card>

    <Modal
      open={Boolean(selected)}
      onClose={closeComposer}
      title="Susun layanan dan tarif KJL"
      description={selected ? `KJL ${selected.nomor_order_pilt ?? selected.nomor_job ?? "belum tercatat"} · ${selected.nama_pelanggan ?? selected.client?.nama ?? "Klien belum tercatat"} · ${jobCategoryLabel(selected.kategori_job)}` : undefined}
      size="full"
      contentClassName="!max-h-[94dvh]"
      bodyClassName="space-y-4 bg-muted/20"
      footer={<>
        <div className="mr-auto hidden min-w-0 sm:block"><p className="text-xs text-muted-foreground">Total sebelum pajak</p><p className="font-semibold tabular-nums">{formatRupiah(totalValue)}</p></div>
        <Button type="button" variant="outline" onClick={closeComposer} disabled={saving}>Batal</Button>
        <Button type="button" onClick={() => void submitServices()} disabled={!canSubmit}>{saving ? <LoaderCircle className="animate-spin" /> : <Send size={15} />} Kirim ke Pemtek</Button>
      </>}
    >
      {selected && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Nomor KJL</p><p className="mt-1 font-medium">{selected.nomor_order_pilt ?? selected.nomor_job ?? "Belum tercatat"}</p></div>
          <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Klien</p><p className="mt-1 font-medium">{selected.nama_pelanggan ?? selected.client?.nama ?? "Belum tercatat"}</p></div>
          <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Jenis kajian / layanan</p><p className="mt-1 font-medium">{jobCategoryLabel(selected.kategori_job)}</p>{jobSampleRequirementLabel(selected.kategori_job, selected.ada_sampel) && <p className="mt-1 text-xs text-muted-foreground">Sampel: {jobSampleRequirementLabel(selected.kategori_job, selected.ada_sampel)}</p>}</div>
          <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Tahap sesudah dikirim</p><p className="mt-1 font-medium text-sky-800">Verifikasi kebutuhan oleh Pemtek</p></div>
        </div>

        <ModalSection title="Pilih layanan dari katalog" description="Telusuri kelompok layanan seperti di Katalog Analisis, lalu tambahkan tarif yang dibutuhkan. Metode uji dan pelaksana ditentukan Pemtek pada tahap berikutnya." className="border-sky-200 bg-background">
          <label className="relative block"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input value={catalogSearch} onChange={(event) => { setCatalogSearch(event.target.value); setSelectedGroupPath(""); setBrowseAllCatalog(false); setCatalogPage(1); }} placeholder="Cari kode, nama layanan, kelompok, atau parameter..." className="pl-9" /></label>
          {tariffQuery.isLoading ? <div role="status" aria-live="polite" className="grid gap-4 lg:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.5fr)]">
            <div className="space-y-3 rounded-xl border bg-muted/20 p-3"><div className="flex items-center gap-2 text-sm font-medium"><LoaderCircle className="size-4 animate-spin text-sky-700" /> Memuat kelompok layanan...</div>{Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className={`h-9 ${index % 2 ? "ml-5 w-[85%]" : "w-full"}`} />)}</div>
            <div className="space-y-3 rounded-xl border bg-background p-4"><div className="flex items-center gap-2 text-sm font-medium"><LoaderCircle className="size-4 animate-spin text-sky-700" /> Mengambil tarif dari server...</div><Skeleton className="h-5 w-2/3" />{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-[4.5rem] w-full" />)}</div>
          </div> : tariffQuery.isError && tariffs.length === 0 ? <Alert variant="destructive"><AlertDescription className="flex flex-wrap items-center justify-between gap-3"><span>{apiErrorMessage(tariffQuery.error, "Katalog tarif belum dapat dimuat.")}</span><Button size="sm" variant="outline" onClick={() => void tariffQuery.refetch()} disabled={tariffQuery.isFetching}>{tariffQuery.isFetching ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Coba lagi</Button></AlertDescription></Alert> : tariffs.length === 0 ? <EmptyData className="min-h-40 border-0 shadow-none" label="Katalog belum memiliki tarif aktif. Hubungi pengelola Katalog Analisis." /> : <div className="grid min-h-0 gap-4 lg:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.5fr)]">
            <aside className="rounded-xl border bg-muted/20 p-3">
              <div className="mb-2 flex items-center justify-between gap-2 px-1"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kelompok layanan</p><span className="text-xs text-muted-foreground">{searchedTariffs.length.toLocaleString("id-ID")} {deferredCatalogSearch ? "hasil" : "tarif aktif"}</span></div>
              <div className="max-h-[42dvh] space-y-1 overflow-y-auto pr-1">
                <button type="button" onClick={() => { setSelectedGroupPath(""); setBrowseAllCatalog(true); setCatalogPage(1); }} className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${browseAllCatalog && !selectedGroupPath ? "bg-slate-900 font-medium text-white" : "hover:bg-slate-100"}`}><span className="flex items-center gap-2"><FolderTree size={14} /> Semua layanan</span><span className={`rounded-full px-2 py-0.5 text-[10px] ${browseAllCatalog && !selectedGroupPath ? "bg-white/15" : "bg-slate-100 text-slate-600"}`}>{searchedTariffs.length.toLocaleString("id-ID")}</span></button>
                {visibleCatalog.map((group) => <CatalogGroupRow key={group.path} group={group} depth={0} expanded={expandedCatalogGroups} selectedPath={selectedGroupPath} onToggle={toggleCatalogGroup} onSelect={(path) => { setSelectedGroupPath(path); setBrowseAllCatalog(false); setCatalogPage(1); }} />)}
                {deferredCatalogSearch && visibleCatalog.length === 0 && <p className="px-2 py-4 text-xs text-muted-foreground">Tidak ada kelompok layanan yang cocok.</p>}
              </div>
            </aside>
            <div className="min-w-0 rounded-xl border bg-background">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-3 sm:px-4"><div><p className="font-semibold">Daftar layanan / tarif</p><p className="mt-0.5 text-xs text-muted-foreground">{selectedGroupPath || (browseAllCatalog ? "Semua kelompok layanan" : "Pilih kelompok layanan atau cari tarif")}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{(selectedGroupPath || browseAllCatalog || deferredCatalogSearch ? visibleTariffs.length.toLocaleString("id-ID") : tariffs.length.toLocaleString("id-ID"))} {selectedGroupPath || browseAllCatalog || deferredCatalogSearch ? "hasil" : "tersedia"}</span></div>
              {(tariffQuery.isFetching || isCatalogSearchPending) ? <div aria-live="polite" className="flex items-center gap-2 border-b bg-sky-50/70 px-4 py-2 text-xs text-sky-800"><LoaderCircle className="size-3.5 animate-spin" /> {isCatalogSearchPending ? "Menyaring hasil pencarian..." : "Memperbarui katalog tarif..."}</div> : null}
              {tariffQuery.isError && tariffs.length > 0 ? <div role="status" className="border-b bg-amber-50 px-4 py-2 text-xs text-amber-900">Katalog terbaru belum berhasil dimuat. Data terakhir yang tersedia tetap ditampilkan.</div> : null}
              {!selectedGroupPath && !browseAllCatalog && !deferredCatalogSearch ? <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center"><FolderTree className="size-8 text-sky-700" /><p className="mt-3 font-medium">Pilih kelompok untuk melihat layanannya</p><p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">Ketik nama layanan atau parameter untuk mencari di seluruh katalog, atau pilih kelompok di sebelah kiri. Hasil ditampilkan bertahap agar modal tetap ringan.</p></div> : visibleTariffs.length === 0 ? <EmptyData className="min-h-40 border-0 shadow-none" label={deferredCatalogSearch ? "Tidak ada tarif yang cocok dengan pencarian." : "Belum ada tarif pada kelompok ini."} /> : <>
                <div className="max-h-[42dvh] divide-y overflow-y-auto">
                  {pageTariffs.map((tariff) => {
                    const id = String(tariff.id);
                    const added = lines.some((line) => line.tarif_retail_id === id);
                    const range = tariffRange(tariff);
                    return <article key={id} className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{tariff.nama_layanan ?? "Layanan tanpa nama"}</p>{tariff.kode && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{tariff.kode}</span>}</div><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{tariff.path_layanan || tariff.kategori || "Layanan"}</p><p className="mt-1 text-xs text-muted-foreground">Per {tariff.satuan || "unit"}{tariff.metode_uji ? ` · ${tariff.metode_uji}` : ""}</p></div>
                      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end"><div className="text-right"><p className="font-semibold tabular-nums">{range.ranged ? `${formatRupiah(range.minimum)} – ${formatRupiah(range.maximum)}` : formatRupiah(range.minimum)}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{range.ranged ? "Rentang tarif · nilai disepakati diisi" : `Tarif tetap${tariff.tahun_periode ? ` · ${tariff.tahun_periode}` : ""}`}</p></div><Button type="button" size="sm" variant={added ? "outline" : "default"} disabled={added} onClick={() => addTariff(tariff)}>{added ? "Ditambahkan" : <><Plus size={14} /> Tambah</>}</Button></div>
                    </article>;
                  })}
                </div>
                {visibleTariffs.length > CATALOG_PAGE_SIZE && <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground sm:px-4"><span>Menampilkan {((catalogPage - 1) * CATALOG_PAGE_SIZE + 1).toLocaleString("id-ID")}–{Math.min(catalogPage * CATALOG_PAGE_SIZE, visibleTariffs.length).toLocaleString("id-ID")} dari {visibleTariffs.length.toLocaleString("id-ID")}</span><div className="flex items-center gap-2"><Button type="button" size="sm" variant="outline" disabled={catalogPage <= 1} onClick={() => setCatalogPage((current) => Math.max(1, current - 1))}>Sebelumnya</Button><span className="min-w-14 text-center">{catalogPage} / {catalogPageCount}</span><Button type="button" size="sm" variant="outline" disabled={catalogPage >= catalogPageCount} onClick={() => setCatalogPage((current) => Math.min(catalogPageCount, current + 1))}>Berikutnya</Button></div></div>}
              </>}
            </div>
          </div>}
        </ModalSection>

        <ModalSection title={`Layanan terpilih · ${lines.length}`} description="Atur jumlah dan catatan untuk setiap layanan. Tarif tetap mengikuti katalog; tarif rentang meminta nilai kesepakatan." className="bg-background">
          {!lines.length ? <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center"><FlaskConical className="mx-auto size-5 text-muted-foreground" /><p className="mt-2 text-sm font-medium">Belum ada layanan dipilih</p><p className="mt-1 text-xs text-muted-foreground">Pilih kelompok atau cari layanan di katalog, lalu tekan Tambah.</p></div> : <div className="space-y-3">
            {lineDetails.map(({ line, tariff, range, amount, quantity, subtotal }, index) => <article key={line.tarif_retail_id} className="rounded-xl border bg-background p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Layanan {index + 1}{tariff?.kode ? ` · ${tariff.kode}` : ""}</p><h3 className="mt-1 font-semibold">{tariff?.nama_layanan ?? "Tarif tidak ditemukan"}</h3><p className="mt-1 text-xs text-muted-foreground">{tariff?.path_layanan || tariff?.kategori || "Layanan"}</p></div><Button type="button" variant="ghost" size="icon-sm" aria-label={`Hapus ${tariff?.nama_layanan ?? "layanan"}`} onClick={() => setLines((current) => current.filter((item) => item.tarif_retail_id !== line.tarif_retail_id))}><Trash2 size={16} className="text-rose-600" /></Button></div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <label className="grid gap-1.5 text-xs font-medium">Jumlah<Input type="number" min="1" step="1" value={line.jumlah} onChange={(event) => updateLine(line.tarif_retail_id, { jumlah: event.target.value })} /></label>
                <div className="grid gap-1.5 text-xs font-medium"><span>{range.ranged ? "Tarif disepakati" : "Tarif katalog"}</span>{range.ranged ? <MoneyInput aria-label={`Tarif disepakati untuk ${tariff?.nama_layanan ?? "layanan"}`} value={line.tarif_disepakati} onValueChange={(value) => updateLine(line.tarif_retail_id, { tarif_disepakati: value })} placeholder={`${range.minimum.toLocaleString("id-ID")}–${range.maximum.toLocaleString("id-ID")}`} /> : <div className="flex h-9 items-center rounded-md border bg-muted/30 px-3 text-sm tabular-nums">{formatRupiah(range.minimum)}</div>}{range.ranged && <span className="font-normal text-muted-foreground">Rentang {formatRupiah(range.minimum)} – {formatRupiah(range.maximum)}</span>}</div>
                <div className="grid gap-1.5 text-xs font-medium"><span>Subtotal</span><div className="flex h-9 items-center rounded-md border bg-muted/30 px-3 text-sm font-semibold tabular-nums">{formatRupiah(subtotal)}</div></div>
                <label className="grid gap-1.5 text-xs font-medium sm:col-span-2 xl:col-span-1">Catatan layanan <Input value={line.catatan} onChange={(event) => updateLine(line.tarif_retail_id, { catatan: event.target.value })} placeholder="Opsional" maxLength={2000} /></label>
              </div>
              {!Number.isSafeInteger(quantity) || quantity < 1 ? <p className="mt-2 text-xs text-rose-700">Jumlah harus bilangan bulat minimal 1.</p> : null}
              {range.ranged && line.tarif_disepakati && (amount < range.minimum || amount > range.maximum) ? <p className="mt-2 text-xs text-rose-700">Nilai tarif harus berada di dalam rentang master.</p> : null}
            </article>)}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white"><div><p className="text-xs text-slate-300">Total sebelum pajak</p><p className="mt-0.5 text-lg font-semibold tabular-nums">{formatRupiah(totalValue)}</p></div><p className="max-w-md text-xs leading-relaxed text-slate-300">Nilai layanan retail harus di bawah Rp50.000.000 sebelum pajak.</p></div>
          </div>}
        </ModalSection>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      </>}
    </Modal>
  </main>;
}
