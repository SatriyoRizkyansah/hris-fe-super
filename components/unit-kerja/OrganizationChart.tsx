"use client";

import { useMemo, useState, type ReactNode } from "react";
import styles from "./organization-chart.module.css";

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

  const renderNode = (node: ChartNode): ReactNode => {
    const selected = node.kind === "UNIT" ? selectedUnitId === node.id : node.kind === "GROUP" ? selectedGroupId === node.id : false;
    const expanded = node.kind === "GROUP" ? expandedGroups.includes(node.id) : node.kind === "LAB_BUCKET" ? expandedLabBuckets.includes(node.id) : node.kind === "ROOT" || node.kind === "UNIT";
    const hasChildren = node.children.length > 0 || node.kind === "GROUP" || (node.kind === "LAB_BUCKET" && (node.data?.labs?.length ?? 0) > 0);
    const cardClass = `${styles.nodeCard} ${styles[`node${node.kind}`]} ${selected ? styles.selected : ""}`;
    const content = (
      <div className={cardClass}>
        <div className={styles.nodeTitle}>{node.label}</div>
        {node.code && <div className={styles.nodeCode}>{node.code}</div>}
        {node.caption && <div className={styles.nodeCaption}>{node.caption}</div>}
        {node.status && <span className={styles.status}>{statusLabel(node.status)}</span>}
        {node.kind === "GROUP" && <span className={styles.openHint}>{expanded ? "Klik untuk menutup rincian" : "Klik untuk melihat laboratorium & personel"}</span>}
        {node.kind === "LAB_BUCKET" && <span className={styles.openHint}>{expanded ? "Klik untuk menutup" : "Klik untuk melihat laboratorium"}</span>}
      </div>
    );
    let clickable: ReactNode = content;
    if (node.kind === "UNIT") clickable = <button type="button" className={styles.nodeButton} aria-pressed={selected} onClick={() => { onSelectUnit(node.id); onSelectGroup(""); }}>{content}</button>;
    if (node.kind === "GROUP") clickable = <button type="button" className={styles.nodeButton} aria-expanded={expanded} onClick={() => toggleGroup(node.data)}>{content}</button>;
    if (node.kind === "LAB_BUCKET") clickable = <button type="button" className={styles.nodeButton} aria-expanded={expanded} onClick={() => toggleLabBucket(node.id)}>{content}</button>;
    return (
      <li key={node.id} className={styles.nodeItem}>
        {clickable}
        {hasChildren && expanded && <ul className={styles.children}>{node.children.map(renderNode)}</ul>}
      </li>
    );
  };

  return (
    <div className={styles.viewport}>
      {chartRoots.length ? <div className={styles.tree}><ul><li className={styles.nodeItem}>
        <div className={`${styles.nodeCard} ${styles.nodeROOT}`}><div className={styles.nodeTitle}>{treeRoot.label}</div><div className={styles.nodeCaption}>{treeRoot.caption}</div></div>
        <ul className={styles.children}>{treeRoot.children.map(renderNode)}</ul>
      </li></ul></div> : <div className={styles.empty}>Belum ada unit pada periode {year}.</div>}
    </div>
  );
}
