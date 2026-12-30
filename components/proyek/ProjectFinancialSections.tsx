"use client";

import { MoneyFlow } from "@/components/common/MoneyFlow";
import { ProjectOverviewCharts } from "@/components/proyek/ProjectOverviewCharts";
import { formatDate, formatRupiah } from "@/lib/hris/format";
import { ChevronDown } from "lucide-react";

type Row = Record<string, any>;
type FinanceSummary = {
  contract: number;
  directCost: number;
  margin: number;
  marginDistributed: number;
  roPlan: number;
  approvedRoBudget: number;
  roUsed: number;
  roCashReceived: number;
  roCashPosition: number;
  roRemainingRight: number;
  usedPercent: number;
  marginPercent: number;
};
type Props = {
  summary: FinanceSummary;
  roRows: Row[];
  termRows: Row[];
  termTotal: number;
  termPaid: number;
  termRemaining: number;
  roCount: number;
  hasRestrictedRos: boolean;
};

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ProjectFinancialSections({ summary, roRows, termRows, termTotal, termPaid, termRemaining, roCount, hasRestrictedRos }: Props) {
  const {
    contract, directCost, margin, marginDistributed, roPlan, approvedRoBudget,
    roUsed, roCashReceived, roCashPosition, roRemainingRight,
    usedPercent, marginPercent,
  } = summary;
  const marginOfProjectPercent = contract > 0 ? (margin / contract) * 100 : null;
  return (
    <>
      <section className="rounded-2xl border border-border bg-background p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Ringkasan keuangan</h2>
            <p className="mt-1 text-sm text-muted-foreground">Validasi nilai kontrak, penggunaan plafon RO, dan distribusi margin.</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${contract === directCost + margin ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
            {contract === directCost + margin ? "Kontrak seimbang" : "Kontrak tidak seimbang"}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card label="Nilai Kontrak" value={formatRupiah(contract)} />
          <Card label="Direct Cost" value={formatRupiah(directCost)} hint={`${roCount} RO · alokasi rencana ${formatRupiah(roPlan)}`} />
          <Card
            label="Total Margin"
            value={formatRupiah(margin)}
            hint={`${marginOfProjectPercent === null ? "Persentase dari nilai proyek belum tersedia" : `${marginOfProjectPercent.toFixed(2)}% dari nilai proyek`} · Distribusi ${formatRupiah(marginDistributed)}`}
          />
          <Card label={hasRestrictedRos ? "Posisi kas RO unit Anda" : "Posisi kas seluruh RO"} value={formatRupiah(roCashPosition)} hint={`Kas masuk ${formatRupiah(roCashReceived)} · realisasi ${formatRupiah(roUsed)}`} />
        </div>
        <ProjectOverviewCharts roRows={roRows} termRows={termRows} />
        <div className="mt-5 grid gap-4 border-t pt-5 xl:grid-cols-2">
          <div className="space-y-2">
            <div>
              <p className="text-sm font-semibold">{hasRestrictedRos ? "Hak belanja RO unit Anda" : "Hak belanja seluruh RO"}</p>
              <p className="text-xs text-muted-foreground">{hasRestrictedRos ? "Ringkasan ini hanya mencakup RO yang dapat diakses unit Anda." : "Ringkasan pagu, realisasi, dan sisa hak belanja RO."}</p>
            </div>
            <MoneyFlow items={[
              { label: "Pagu disetujui", amount: approvedRoBudget },
              { label: "Realisasi", amount: roUsed, operator: "−", tone: "text-rose-700" },
              { label: "Sisa hak belanja", amount: roRemainingRight, operator: "", tone: roRemainingRight < 0 ? "text-rose-700" : "text-emerald-700" },
            ]} />
          </div>
          <div className="space-y-2">
            <div>
              <p className="text-sm font-semibold">{hasRestrictedRos ? "Arus kas RO unit Anda" : "Arus kas seluruh RO"}</p>
              <p className="text-xs text-muted-foreground">{hasRestrictedRos ? "Ringkasan ini hanya mencakup RO yang dapat diakses unit Anda." : "Penerimaan dari invoice dikurangi realisasi belanja."}</p>
            </div>
            <MoneyFlow items={[
              { label: "Penerimaan kas", amount: roCashReceived, tone: "text-sky-700" },
              { label: "Realisasi", amount: roUsed, operator: "−", tone: "text-rose-700" },
              { label: "Posisi kas", amount: roCashPosition, operator: "=", tone: roCashPosition < 0 ? "text-rose-700" : "text-foreground" },
            ]} />
          </div>
        </div>
        <div className="mt-5 grid gap-5 border-t pt-4 md:grid-cols-2">
          <div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{hasRestrictedRos ? "Pemakaian pagu RO unit Anda" : "Pemakaian pagu RO"}</span>
              <strong>{usedPercent.toFixed(1)}%</strong>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatRupiah(roUsed)} terealisasi dari {formatRupiah(approvedRoBudget)}
            </p>
          </div>
          <div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Margin terdistribusi</span>
              <strong>{marginPercent.toFixed(1)}%</strong>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, marginPercent)}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatRupiah(marginDistributed)} dari {formatRupiah(margin)}
            </p>
          </div>
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
        <details className="group/term-list">
          <summary className="flex list-none cursor-pointer flex-col gap-3 bg-muted/30 px-4 py-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground transition-transform group-open/term-list:rotate-180"><ChevronDown size={17} /></span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">Jadwal termin invoice <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">{termRows.length} termin</span></span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Jadwal tagihan dan status penerimaan proyek</span>
              </span>
            </span>
            <span className="grid grid-cols-3 gap-3 pl-12 text-left sm:pl-0 sm:text-right">
              <span><span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total</span><span className="block whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm">{formatRupiah(termTotal)}</span></span>
              <span><span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Diterima</span><span className="block whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm">{formatRupiah(termPaid)}</span></span>
              <span><span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Sisa</span><span className="block whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm">{formatRupiah(termRemaining)}</span></span>
            </span>
          </summary>
          <div className="border-t border-border">
            <div className="border-b bg-muted/10 px-5 py-4">
              <p className="mb-3 text-sm text-muted-foreground">Termin menjadi jadwal tagihan. Status cair setelah pembayaran invoice tercatat lunas.</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Card label="Total nilai termin" value={formatRupiah(termTotal)} hint={`${termRows.length} termin`} />
                <Card label="Sudah cair" value={formatRupiah(termPaid)} hint={`${termRows.filter((term) => String(term.status) === "CAIR").length} termin dicairkan`} />
                <Card label="Belum cair" value={formatRupiah(termRemaining)} hint={`${termRows.filter((term) => String(term.status) !== "CAIR").length} termin tersisa`} />
                <Card label="Progres pencairan" value={`${termTotal ? ((termPaid / termTotal) * 100).toFixed(1) : "0.0"}%`} hint="Berdasarkan nilai termin" />
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${termTotal ? Math.min(100, (termPaid / termTotal) * 100) : 0}%` }} />
              </div>
            </div>
            <div className="grid gap-3 p-5">
          {termRows.length ? (
            termRows.map((term) => {
              const termStatus = String(term.status ?? "MENUNGGU_INVOICE");
              const invoices = Array.isArray(term.invoice_list) ? (term.invoice_list as Row[]) : [];
              const issued = Number(term.nilai_terbit ?? invoices.reduce((sum, invoice) => sum + Number(invoice.nominal ?? 0), 0));
              const received = Number(term.nilai_dibayar ?? invoices.reduce((sum, invoice) => sum + Number(invoice.nominal_dibayar ?? 0), 0));
              const remaining = Number(term.sisa_kuota ?? Math.max(0, Number(term.nilai_termin ?? 0) - issued));
              const stage = termStatus === "CAIR"
                ? "Lunas"
                : termStatus === "SEBAGIAN_DIBAYAR"
                  ? "Ada pembayaran sebagian"
                  : termStatus === "MENUNGGU_PEMBAYARAN"
                    ? "Menunggu pembayaran invoice"
                    : termStatus === "DITOLAK_KEUANGAN"
                      ? "Invoice perlu diperiksa ulang"
                      : "Menunggu invoice dari Billing";
              return (
                <details key={String(term.id)} className="group/term-item overflow-hidden rounded-xl border border-border bg-background">
                  <summary className="flex list-none cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 [&::-webkit-details-marker]:hidden">
                    <span className="flex min-w-0 items-center gap-3">
                      <ChevronDown size={16} className="shrink-0 text-muted-foreground transition-transform group-open/term-item:rotate-180" />
                      <span className="min-w-0">
                        <span className="block font-medium">Termin {String(term.nomor_termin ?? "-")} - {String(term.persentase ?? 0)}%</span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          Kuota {formatRupiah(term.nilai_termin ?? term.nilai ?? term.nominal)}
                          <span className="mx-1.5">·</span>
                          Diterima {formatRupiah(received)}
                          <span className="mx-1.5">·</span>
                          {invoices.length} invoice
                        </span>
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${termStatus === "CAIR" ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}>{stage}</span>
                  </summary>
                  <div className="space-y-3 border-t border-border p-4">
                    <div className="grid gap-2 rounded-lg bg-muted/20 p-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                      <div><p className="text-xs text-muted-foreground">Sudah ditagihkan</p><p className="font-medium tabular-nums">{formatRupiah(issued)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Sudah diterima</p><p className="font-medium tabular-nums">{formatRupiah(received)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Sisa kuota invoice</p><p className="font-medium tabular-nums">{formatRupiah(remaining)}</p></div>
                      <div><p className="text-xs text-muted-foreground">Jumlah invoice</p><p className="font-medium tabular-nums">{invoices.length}</p></div>
                    </div>
                    {invoices.length > 0 ? (
                      <div className="divide-y rounded-lg border bg-background">
                        {invoices.map((invoice) => {
                          const allocationLabels = (invoice.alokasi_job_list ?? []).map((allocation: Row) => {
                            const job = allocation.job_proyek ?? {};
                            return [job.nomor_job, job.nama_job].filter(Boolean).join(" - ") || "Job";
                          });
                          return (
                            <div key={String(invoice.id)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-medium">{String(invoice.nomor_invoice ?? "Invoice tanpa nomor")} <span className="font-normal text-muted-foreground">- {humanizeInvoiceStatus(String(invoice.status ?? ""))}</span></p>
                                <p className="truncate text-muted-foreground">{allocationLabels.length ? allocationLabels.join(", ") : "Belum ada alokasi Job"}</p>
                              </div>
                              <p className="shrink-0 text-right tabular-nums">{formatRupiah(invoice.nominal)} - diterima {formatRupiah(invoice.nominal_dibayar)}</p>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Belum ada invoice yang diterbitkan untuk termin ini.</p>
                    )}
                    {term.dicairkan_pada && <p className="text-xs text-muted-foreground">Dicairkan {formatDate(String(term.dicairkan_pada))}</p>}
                  </div>
                </details>
              );
            })
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Belum ada termin.</p>
          )}
            </div>
          </div>
        </details>
      </section>
    </>
  );
}


function humanizeInvoiceStatus(status: string) {
  const labels: Record<string, string> = {
    DITERBITKAN: "Menunggu pembayaran",
    SEBAGIAN_DIBAYAR: "Dibayar sebagian",
    LUNAS: "Lunas",
    DITOLAK_KEUANGAN: "Ditolak Keuangan",
  };
  return labels[status] ?? status.replaceAll("_", " ").toLowerCase();
}
