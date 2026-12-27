"use client";

import { useMemo, useState, type ReactNode } from "react";


type Props = {
  year: number;
  units: any[];
  groups: any[];
  labs: any[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
  selectedGroupId: string;
  onSelectGroup: (id: string) => void;
};

type ChartNode = {
  id: string;
  kind: "ROOT" | "UNIT" | "GROUP" | "LAB_BUCKET" | "LAB" | "PERSON" | "EMPTY";
  label: string;
  code?: string;
  caption?: string;
  status?: string;
  children: ChartNode[];
  data?: any;
};

const statusLabel = (status?: string) => status === "DRAFT" ? "Persiapan" : status === "NONAKTIF" ? "Arsip" : "Berlaku";

export function OrganizationChart({ year, units, groups, labs, selectedUnitId, onSelectUnit, selectedGroupId, onSelectGroup }: Props) {
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [expandedLabBuckets, setExpandedLabBuckets] = useState<string[]>([]);
  const unitMap = useMemo(() => new Map(units.map((unit) => [String(unit.id), unit])), [units]);
  const roots = units.filter((unit) => !unit.parent_unit_id || !unitMap.has(String(unit.parent_unit_id)));

  const toggleGroup = (group: any) => {
    const id = String(group.id);
    onSelectGroup(selectedGroupId === id ? "" : id);
    setExpandedGroups((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };
  const toggleLabBucket = (id: string) => {
    setExpandedLabBuckets((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };
  const buildLabNode = (lab: any): ChartNode => ({
    id: `lab-${lab.id}`,
    kind: "LAB",
    label: lab.nama,
    code: lab.kode,
    caption: statusLabel(lab.status_aktif),
    status: lab.status_aktif,
    children: [],
    data: lab,
  });

  const buildGroupNode = (group: any): ChartNode => {
    const members = (group.anggota ?? []).filter((member: any) => member.status_aktif === "AKTIF");
    const groupLabs = labs.filter((lab: any) => String(lab.kelompok_id ?? lab.kelompok?.id ?? "") === String(group.id));
    const expanded = expandedGroups.includes(String(group.id));
    const children: ChartNode[] = expanded
      ? [
          ...groupLabs.map(buildLabNode),
          ...members.map((member: any) => ({
            id: `member-${member.id}`,
            kind: "PERSON" as const,
            label: member.pegawai?.nama ?? member.user?.nama ?? "Nama personel tidak tersedia",
            code: member.pegawai?.nip_nik ?? member.user?.email ?? undefined,
            caption: member.peran === "KETUA" ? "Ketua Kelompok" : member.pegawai?.fungsi ?? "Anggota Kelompok",
            children: [],
            data: member,
          })),
          ...(groupLabs.length === 0 && members.length === 0 ? [{ id: `empty-${group.id}`, kind: "EMPTY" as const, label: "Belum ada laboratorium atau anggota yang dipetakan", children: [] }] : []),
        ]
      : [];
    const leader = members.find((member: any) => member.peran === "KETUA");
    return {
      id: String(group.id),
      kind: "GROUP",
      label: group.nama,
      code: group.kode,
      caption: `Ketua: ${leader?.pegawai?.nama ?? leader?.user?.nama ?? "belum ditetapkan"} · ${members.length} anggota · ${groupLabs.length} laboratorium`,
      status: group.status_aktif,
      children,
      data: group,
    };
  };

  const buildUnitNode = (unit: any, ancestors = new Set<string>()): ChartNode => {
    const id = String(unit.id);
    const nextAncestors = new Set(ancestors).add(id);
    const children: ChartNode[] = [];
    units
      .filter((child) => String(child.parent_unit_id ?? "") === id && !nextAncestors.has(String(child.id)))
      .forEach((child) => children.push(buildUnitNode(child, nextAncestors)));
    groups.filter((group) => String(group.unit_kerja_id ?? "") === id).forEach((group) => children.push(buildGroupNode(group)));
    const directLabs = labs.filter((lab) => String(lab.unit_kerja_id ?? "") === id && !lab.kelompok_id && !lab.kelompok?.id);
    if (directLabs.length > 0) {
      const bucketId = `unit-labs-${id}`;
      const bucketExpanded = expandedLabBuckets.includes(bucketId);
      children.push({
        id: bucketId,
        kind: "LAB_BUCKET",
        label: "Laboratorium langsung di unit",
        code: `${directLabs.length} lab`,
        caption: "Belum ditautkan ke kelompok kerja",
        children: bucketExpanded ? directLabs.map(buildLabNode) : [],
        data: { unitId: id, labs: directLabs },
      });
    }
    const isSub = unit.tipe_unit === "SUB_KOORDINATOR";
    const isSpi = /spi/i.test(unit.nama_unit ?? "");
    const isGeneralSection = /bagian umum/i.test(unit.nama_unit ?? "");
    return {
      id,
      kind: "UNIT",
      label: unit.nama_unit,
      code: unit.kode_unit,
      caption: `${isSub ? "Subkoordinator" : isSpi ? "Satuan Pengawasan Intern" : isGeneralSection ? "Kepala Bagian" : "Koordinator"} · Pimpinan: ${unit.kepala_unit_nama ?? "belum ditetapkan"}`,
      status: unit.status_aktif,
      children,
      data: unit,
    };
  };

  const chartRoots: ChartNode[] = roots.map((unit) => buildUnitNode(unit));
  const treeRoot: ChartNode = { id: `organization-${year}`, kind: "ROOT", label: `Pimpinan Organisasi · ${year}`, caption: "Level pimpinan · unit Koordinator dan Bagian Umum berada di bawahnya", children: chartRoots };

  const [search, setSearch] = useState("");
  const matches = (node: ChartNode): boolean => !search || `${node.label} ${node.code ?? ""} ${node.caption ?? ""}`.toLowerCase().includes(search.toLowerCase()) || node.children.some(matches);
  const renderNode = (node: ChartNode): ReactNode => {
    if (!matches(node)) return null;
    const branch = node.kind === "UNIT" || node.kind === "GROUP" || node.kind === "LAB_BUCKET";
    const selected = node.kind === "UNIT" ? selectedUnitId === node.id : selectedGroupId === node.id;
    const content = <div className={`min-w-0 rounded-lg border p-3 ${selected ? "border-sky-400 bg-sky-50" : "bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{node.code || node.kind}</span><span className="break-words text-sm font-semibold">{node.label}</span>{node.status && <span className="text-xs text-muted-foreground">{statusLabel(node.status)}</span>}</div>
      {node.caption && <p className="mt-1 break-words text-xs text-muted-foreground">{node.caption}</p>}
    </div>;
    if (!branch) return <div key={node.id}>{content}</div>;
    return <details key={`${year}-${node.id}-${Boolean(search)}`} open={search ? true : undefined} className="min-w-0" onToggle={(event) => {
      if (!event.currentTarget.open) return;
      if (node.kind === "UNIT") onSelectUnit(node.id);
      if (node.kind === "GROUP" && !expandedGroups.includes(node.id)) toggleGroup(node.data);
      if (node.kind === "LAB_BUCKET" && !expandedLabBuckets.includes(node.id)) toggleLabBucket(node.id);
    }}>
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"><div className="flex items-start gap-2"><span className="pt-3 text-sky-700" aria-hidden>?</span><div className="min-w-0 flex-1">{content}</div></div></summary>
      <div className="ml-2 mt-2 space-y-2 border-l-2 border-slate-200 pl-3 sm:ml-4 sm:pl-4">{node.children.length ? node.children.map(renderNode) : <p className="p-2 text-xs text-muted-foreground">Belum ada rincian pada cabang ini.</p>}</div>
    </details>;
  };
  return <div className="min-w-0 space-y-3 rounded-xl border bg-slate-50 p-3 sm:p-4">
    <div className="flex flex-wrap items-center gap-3"><input aria-label="Cari unit, kode, atau pimpinan" placeholder="Cari kode, unit, atau pimpinan?" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 text-sm"/><span className="text-xs text-muted-foreground">Klik cabang untuk membuka rincian</span></div>
    <div className="max-h-[60dvh] space-y-2 overflow-y-auto overscroll-contain pr-1">{chartRoots.length ? chartRoots.map(renderNode) : <p className="p-6 text-center text-sm">Belum ada unit pada periode {year}.</p>}</div>
  </div>;
}
