"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { formatRupiah } from "@/lib/hris/format";

export type JobRoSplitOption = { value: string; label: string };
export type JobRoSplitLine = { key: string; mak_id: string; value: string };

export function JobRoSplitEditor({
  title,
  number,
  ownerId,
  ownerLabel,
  ownerOptions,
  ownerEditable,
  onOwnerChange,
  ownerHelp,
  jobValue,
  jobValueInvalid,
  jobValueEditable,
  onJobValueChange,
  jobValueHelp,
  jobName,
  jobNameLabel = "Nama Job",
  jobNameRequired = true,
  jobNameEditable,
  onJobNameChange,
  jobNameHelp,
  makOptions,
  lines,
  linesEditable,
  amountLabel = "Plafon RO",
  onLineChange,
  onAddLine,
  onRemoveLine,
  onRemoveJob,
  canRemoveJob = false,
  loadingMaks = false,
  makError = false,
  onReloadMaks,
  costLabel = "Direct Cost",
  marginLabel = "Margin Job",
  showSummary = true,
  showRoSection = true,
  allowRemoveLastRo = false,
  addRoLabel = "Tambah RO split",
  children,
  footer,
  headerAccessory,
  className = "",
}: {
  title: string;
  number?: string;
  ownerId: string;
  ownerLabel?: string;
  ownerOptions: JobRoSplitOption[];
  ownerEditable: boolean;
  onOwnerChange?: (value: string) => void;
  ownerHelp?: string;
  jobValue: string | number;
  jobValueInvalid?: boolean;
  jobValueEditable: boolean;
  onJobValueChange?: (value: string) => void;
  jobValueHelp?: string;
  jobName: string;
  jobNameLabel?: string;
  jobNameRequired?: boolean;
  jobNameEditable: boolean;
  onJobNameChange?: (value: string) => void;
  jobNameHelp?: string;
  makOptions: JobRoSplitOption[];
  lines: JobRoSplitLine[];
  linesEditable: boolean;
  amountLabel?: string;
  onLineChange?: (key: string, field: "mak_id" | "value", value: string) => void;
  onAddLine?: () => void;
  onRemoveLine?: (key: string) => void;
  onRemoveJob?: () => void;
  canRemoveJob?: boolean;
  loadingMaks?: boolean;
  makError?: boolean;
  onReloadMaks?: () => void;
  costLabel?: string;
  marginLabel?: string;
  showSummary?: boolean;
  allowRemoveLastRo?: boolean;
  addRoLabel?: string;
  showRoSection?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  headerAccessory?: ReactNode;
  className?: string;
}) {
  const allocation = Number(jobValue) || 0;
  const invalidAllocation = jobValueInvalid ?? allocation <= 0;
  const directCost = lines.reduce((sum, line) => sum + (Number(line.value) || 0), 0);
  const margin = allocation - directCost;
  const marginPercent = allocation > 0 ? (margin / allocation) * 100 : null;

  return <article className={`min-w-0 space-y-4 rounded-xl border bg-background p-4 sm:p-5 ${className}`}>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
      <div className="min-w-0"><h4 className="font-semibold">{title}</h4>{number ? <p className="mt-0.5 break-all font-mono text-xs text-muted-foreground">{number}</p> : <p className="mt-0.5 text-xs text-muted-foreground">Nomor Job dibuat otomatis setelah disimpan.</p>}</div>
      <div className="flex items-center gap-2">{headerAccessory}{canRemoveJob && onRemoveJob ? <Button type="button" size="sm" variant="ghost" onClick={onRemoveJob}><Trash2 size={14} /> Hapus Job</Button> : null}</div>
    </div>

    <div className="grid min-w-0 gap-4 sm:grid-cols-2">
      <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!ownerId ? "text-rose-800" : undefined}>DPM pemilik Job *</span>{ownerEditable ? <FilterCombobox options={ownerOptions} value={ownerId} onValueChange={(value) => onOwnerChange?.(value)} label="Pilih DPM pemilik Job" invalid={!ownerId} /> : <div className="flex min-h-10 min-w-0 items-center rounded-md border bg-muted/30 px-3 text-sm font-normal">{ownerLabel || ownerOptions.find((option) => option.value === ownerId)?.label || "DPM belum ditentukan"}</div>}{ownerHelp ? <span className="text-xs font-normal leading-4 text-muted-foreground">{ownerHelp}</span> : null}</label>
      <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={invalidAllocation ? "text-rose-800" : undefined}>Nilai alokasi Job *</span>{jobValueEditable ? <MoneyInput aria-label="Nilai alokasi Job" aria-invalid={invalidAllocation} value={String(jobValue ?? "")} onValueChange={(value) => onJobValueChange?.(value)} /> : <div className="flex min-h-10 items-center rounded-md border bg-muted/30 px-3 text-sm font-semibold tabular-nums">{formatRupiah(allocation)}</div>}{jobValueHelp ? <span className="text-xs font-normal leading-4 text-muted-foreground">{jobValueHelp}</span> : null}</label>
      <label className="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2">
        <span className={jobNameEditable && jobNameRequired && !jobName.trim() ? "text-rose-800" : undefined}>{jobNameLabel}{jobNameRequired ? " *" : ""}</span>
        {jobNameEditable ? <Input maxLength={200} aria-invalid={jobNameRequired && !jobName.trim()} value={jobName} onChange={(event) => onJobNameChange?.(event.target.value)} placeholder={jobNameLabel} /> : <div className="flex min-h-10 items-center rounded-md border bg-muted/30 px-3 text-sm font-normal">{jobName || "Nama Job belum diisi"}</div>}
        {jobNameHelp ? <span className="text-xs font-normal leading-4 text-muted-foreground">{jobNameHelp}</span> : null}
      </label>
    </div>

    {children}

    {showRoSection && <section className="min-w-0 space-y-3 rounded-lg border bg-muted/10 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h5 className="text-sm font-semibold">Rencana RO dan MAK</h5><p className="mt-0.5 text-xs text-muted-foreground">Satu Job dapat dipecah menjadi beberapa RO. Setiap RO memakai satu MAK.</p></div>{linesEditable && onAddLine ? <Button type="button" size="sm" variant="outline" onClick={onAddLine}><Plus size={14} /> {addRoLabel}</Button> : null}</div>
      {linesEditable && !lines.length ? <p className="rounded-md border border-dashed bg-background px-3 py-3 text-sm text-muted-foreground">Belum ada RO. Tambahkan RO hanya jika pekerjaan ini sudah memerlukannya.</p> : null}
      {linesEditable ? lines.map((line, index) => <div key={line.key} className="grid min-w-0 gap-3 rounded-md border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)_auto] sm:items-end">
        <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={!line.mak_id ? "text-rose-800" : undefined}>MAK *</span>{loadingMaks ? <span className="flex h-10 items-center rounded-md border px-3 text-xs font-normal text-muted-foreground">Memuat daftar MAK...</span> : makError ? <span className="flex h-10 items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 text-xs font-normal text-amber-900"><span>Daftar MAK belum dapat dimuat.</span>{onReloadMaks ? <Button type="button" size="sm" variant="outline" onClick={onReloadMaks}>Coba lagi</Button> : null}</span> : <FilterCombobox options={makOptions} value={line.mak_id} onValueChange={(value) => onLineChange?.(line.key, "mak_id", value)} label={makOptions.length ? "Pilih MAK" : "MAK belum tersedia"} invalid={!line.mak_id} disabled={!makOptions.length} />}</label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span className={Number(line.value) <= 0 ? "text-rose-800" : undefined}>{amountLabel} *</span><MoneyInput aria-label={amountLabel} aria-invalid={Number(line.value) <= 0} value={line.value} onValueChange={(value) => onLineChange?.(line.key, "value", value)} /></label>
        {onRemoveLine ? <Button type="button" className="justify-self-end" size="icon" variant="ghost" aria-label={`Hapus RO ${index + 1}`} disabled={!allowRemoveLastRo && lines.length <= 1} onClick={() => onRemoveLine(line.key)}><Trash2 size={15} /></Button> : <span />}
      </div>) : lines.length ? <div className="divide-y rounded-lg border bg-background">{lines.map((line) => <div key={line.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"><span>{makOptions.find((option) => option.value === line.mak_id)?.label ?? "MAK belum dipilih"}</span><strong className="tabular-nums">{formatRupiah(line.value)}</strong></div>)}</div> : <div className="rounded-md border border-dashed bg-background px-3 py-3 text-sm text-muted-foreground">DPM pemilik Job ini akan mengisi MAK dan pagu RO pada langkah berikutnya.</div>}
      {showSummary ? <div className="grid gap-2 rounded-md border bg-background p-3 sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Nilai alokasi Job</p><p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(allocation)}</p></div><div><p className="text-xs text-muted-foreground">{costLabel}</p><p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(directCost)}</p></div><div><p className="text-xs text-muted-foreground">{marginLabel}</p><p className={`mt-1 text-sm font-semibold tabular-nums ${margin < 0 ? "text-destructive" : "text-emerald-700"}`}>{formatRupiah(margin)}</p><p className="mt-0.5 text-xs text-muted-foreground">{marginPercent === null ? "Persentase tersedia setelah alokasi Job diisi" : `${marginPercent.toFixed(2)}% dari nilai alokasi Job`}</p></div></div> : null}
    </section>}

    {footer}
  </article>;
}
