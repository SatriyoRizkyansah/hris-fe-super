import Link from "next/link";
import { ArrowLeft, FileClock, Upload } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ProjectFinalReportButton } from "@/components/proyek/ProjectFinalReportButton";
import { formatDate, projectStatusLabel, projectStatusTone } from "@/lib/hris/format";
import type { ProjectDetail } from "./types";

function ProjectMeta({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

export function ProjectDetailHeader({
  project,
  status,
  hasActions,
  canExtend,
  pendingExtension,
  isSubmitter,
  onExtend,
  onWorkflow,
}: {
  project: ProjectDetail;
  status: string;
  hasActions: boolean;
  canExtend: boolean;
  pendingExtension: boolean;
  isSubmitter: boolean;
  onExtend: () => void;
  onWorkflow: (action: "bast") => void;
}) {
  const clientName = project.client?.nama?.trim() || project.nama_client?.trim() || "";
  const clientNpwp = project.client?.npwp?.trim() || "";
  const clientAddress = project.client?.alamat?.trim() || "";
  const contractPeriod = project.mulai_kontrak || project.berakhir_kontrak
    ? `${project.mulai_kontrak ? formatDate(String(project.mulai_kontrak)) : "Belum diatur"} - ${project.berakhir_kontrak ? formatDate(String(project.berakhir_kontrak)) : "Belum diatur"}`
    : null;

  return (
    <header className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Button variant="ghost" size="sm" className="mb-2 -ml-2" render={<Link href="/dashboard/proyek" />}>
            <ArrowLeft size={16} /> Semua Proyek
          </Button>
          <h1 className="max-w-5xl text-2xl font-bold leading-tight">{project.nama_proyek || "Menunggu nama proyek dari DPM utama"}</h1>
        </div>
        <div className="flex items-center">
          <StatusBadge status={projectStatusTone(status)}>{projectStatusLabel(status)}</StatusBadge>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-y border-border py-3 sm:grid-cols-2 lg:grid-cols-4">
        <ProjectMeta label="Klien" className="lg:col-span-2">{clientName || "Belum ada data klien"}</ProjectMeta>
        <ProjectMeta label="Tahun fiskal">{project.tahun_fiscal}</ProjectMeta>
        <ProjectMeta label="Tanggal pengajuan">{formatDate(project.created_at)}</ProjectMeta>
        {clientNpwp && <ProjectMeta label="NPWP">{clientNpwp}</ProjectMeta>}
        {clientAddress && <ProjectMeta label="Alamat klien" className="sm:col-span-2 lg:col-span-3">{clientAddress}</ProjectMeta>}
        {project.nomor_order_pilt && <ProjectMeta label="Nomor order">{project.nomor_order_pilt}</ProjectMeta>}
        {project.no_kontrak && <ProjectMeta label="Nomor kontrak">{String(project.no_kontrak)}</ProjectMeta>}
        {contractPeriod && <ProjectMeta label="Periode kontrak" className="sm:col-span-2">{contractPeriod}</ProjectMeta>}
      </dl>

      {project.unit_terlibat?.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Unit terlibat:</span>
          {project.unit_terlibat.map((unit) => (
            <span key={unit.id} className={`rounded-full px-2.5 py-1 text-xs ${unit.peran === "PENGUSUL" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
              {unit.nama_unit}{unit.peran === "PENGUSUL" ? " | DPM utama" : " | Kolaborator"}
            </span>
          ))}
        </div>
      ) : null}

      {(hasActions || status !== "MENUNGGU_ALOKASI_DPM") && <div className="border-t border-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {hasActions && (
            <div className="flex flex-wrap items-center gap-2">
              {canExtend && (
                <Button type="button" size="sm" variant="outline" onClick={onExtend}>
                  <FileClock size={15} /> Ajukan perpanjangan kontrak
                </Button>
              )}
              {isSubmitter && status === "DISETUJUI_PIMPINAN" && (
                <Button type="button" size="sm" onClick={() => onWorkflow("bast")}>
                  <Upload size={15} /> Unggah BAST untuk menyelesaikan
                </Button>
              )}
              {pendingExtension && isSubmitter && <span className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">Perpanjangan kontrak sedang diperiksa Keuangan - Penguji</span>}
            </div>
          )}
          {status !== "MENUNGGU_ALOKASI_DPM" && (
            <div className="ml-auto flex items-center gap-3">
              <span className="text-xs font-medium text-muted-foreground">Laporan proyek</span>
              <ProjectFinalReportButton project={project} />
            </div>
          )}
        </div>
      </div>}
    </header>
  );
}
