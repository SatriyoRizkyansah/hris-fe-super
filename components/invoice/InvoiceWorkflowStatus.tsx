import { Check, Circle, Clock3 } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "sky" | "rose" | "violet" | "indigo" | "amber" | "emerald" | "slate";
type StepState = "done" | "current" | "pending";

const toneStyles: Record<Tone, string> = {
  sky: "border-sky-200 bg-sky-50 text-sky-800",
  rose: "border-rose-200 bg-rose-50 text-rose-800",
  violet: "border-violet-200 bg-violet-50 text-violet-800",
  indigo: "border-indigo-200 bg-indigo-50 text-indigo-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-800",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
};

const statusLabels: Record<string, string> = {
  DIAJUKAN: "Menunggu pemeriksaan Billing",
  MENUNGGU_BILLING: "Menunggu pemeriksaan Billing",
  PERLU_PERBAIKAN: "Perlu perbaikan DPM",
  PROFORMA_TERBIT: "Proforma terbit - siap jadi invoice",
  INVOICE_TERBIT: "Invoice resmi terbit",
  DIBATALKAN: "Dibatalkan",
  MENUNGGU_INVOICE: "Menunggu pengajuan DPM",
  MENUNGGU_PEMBAYARAN: "Menunggu pembayaran",
  SEBAGIAN_DIBAYAR: "Dibayar sebagian",
  CAIR: "Lunas - penerimaan tervalidasi",
  LUNAS: "Lunas - penerimaan tervalidasi",
  DITOLAK_KEUANGAN: "Invoice ditolak",
};

const statusTones: Record<string, Tone> = {
  DIAJUKAN: "sky",
  MENUNGGU_BILLING: "sky",
  PERLU_PERBAIKAN: "rose",
  PROFORMA_TERBIT: "violet",
  INVOICE_TERBIT: "indigo",
  DIBATALKAN: "slate",
  MENUNGGU_INVOICE: "slate",
  MENUNGGU_PEMBAYARAN: "amber",
  SEBAGIAN_DIBAYAR: "amber",
  CAIR: "emerald",
  LUNAS: "emerald",
  DITOLAK_KEUANGAN: "rose",
};

export function invoiceWorkflowLabel(status?: string) {
  return status ? statusLabels[status] ?? status.replaceAll("_", " ") : "Belum diproses";
}

export function InvoiceWorkflowBadge({ status, children }: { status?: string; children?: ReactNode }) {
  const tone = statusTones[status ?? ""] ?? "slate";
  return (
    <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-medium leading-4 ${toneStyles[tone]}`}>
      {children ?? invoiceWorkflowLabel(status)}
    </span>
  );
}

const steps = [
  { title: "DPM mengajukan", description: "Data Job dikirim ke Billing." },
  { title: "Pemeriksaan & draft proforma", description: "Billing mencocokkan Job, klien, kontrak, dan nilai sebelum menyiapkan draft." },
  { title: "Proforma terbit", description: "Hasil pemeriksaan dan hitungan pajak tercatat." },
  { title: "Invoice & Faktur Pajak", description: "Simpan NSFP dan PDF Faktur Pajak, atau alasan jika tidak diperlukan." },
  { title: "Penerimaan tervalidasi", description: "Bendahara Penerimaan mencatat uang masuk." },
];

const retailSteps = [
  { title: "PJU Admin mengajukan", description: "Job yang hasilnya final dikirim ke Billing." },
  { title: "Billing memeriksa", description: "Billing mencocokkan nilai, laporan, dan pembayaran dimuka." },
  { title: "Proforma diterbitkan", description: "Rincian nilai dan pajak disahkan sebelum invoice akhir." },
  { title: "Invoice akhir terbit", description: "Billing menautkan uang muka agar klien tidak ditagih dua kali." },
];

function getStepStates(status: string, invoiceStatus?: string): StepState[] {
  if (status === "DIBATALKAN") return ["pending", "pending", "pending", "pending", "pending"];
  if (status === "PERLU_PERBAIKAN") return ["current", "pending", "pending", "pending", "pending"];
  if (status === "DIAJUKAN" || status === "MENUNGGU_BILLING") return ["done", "current", "pending", "pending", "pending"];
  if (status === "PROFORMA_TERBIT") return ["done", "done", "done", "current", "pending"];
  if (status === "INVOICE_TERBIT") {
    if (invoiceStatus === "LUNAS") return ["done", "done", "done", "done", "done"];
    if (invoiceStatus === "SEBAGIAN_DIBAYAR") return ["done", "done", "done", "done", "current"];
    return ["done", "done", "done", "done", "current"];
  }
  return ["pending", "pending", "pending", "pending", "pending"];
}

function stepTone(state: StepState, status: string): Tone {
  if (state === "done") return "emerald";
  if (state === "pending") return "slate";
  if (status === "DIAJUKAN" || status === "MENUNGGU_BILLING") return "sky";
  if (status === "PERLU_PERBAIKAN") return "rose";
  if (status === "PROFORMA_TERBIT") return "violet";
  if (status === "INVOICE_TERBIT") return "amber";
  return "slate";
}

export function InvoiceWorkflowProgress({
  status,
  invoiceStatus,
  compact = false,
  flow = "job",
}: {
  status?: string;
  invoiceStatus?: string;
  compact?: boolean;
  flow?: "job" | "retail";
}) {
  const currentStatus = status ?? "";
  const baseSteps = flow === "retail" ? retailSteps : steps;
  const currentSteps = currentStatus === "PERLU_PERBAIKAN"
    ? [{ ...baseSteps[0], title: flow === "retail" ? "Perbaikan PJU Admin" : "Perbaikan DPM", description: "Lengkapi data yang dikembalikan Billing." }, ...baseSteps.slice(1)]
    : baseSteps;
  const states = getStepStates(currentStatus, invoiceStatus);
  const canceled = currentStatus === "DIBATALKAN";
  const displayStatus = flow === "job" && invoiceStatus === "LUNAS" ? "CAIR" : currentStatus;
  const retailLabel = flow === "retail" && currentStatus === "PERLU_PERBAIKAN"
    ? "Perlu perbaikan PJU Admin"
    : flow === "retail" && currentStatus === "INVOICE_TERBIT"
      ? "Invoice akhir terbit · uang muka direkonsiliasi"
      : undefined;

  return (
    <section className={`rounded-lg border bg-background ${compact ? "p-3" : "p-4"}`} aria-label={flow === "retail" ? "Alur invoice Retail" : "Alur pengajuan invoice Job"}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{flow === "retail" ? "Proses invoice Retail" : "Proses tagihan Job"}</p>
          {!compact && <p className="mt-0.5 text-xs text-muted-foreground">{flow === "retail" ? "Pembayaran diterima di muka; invoice akhir dibuat setelah hasil final untuk pencatatan dan rekonsiliasi." : "Billing menyiapkan draft setelah pemeriksaan; proforma dan invoice resmi diterbitkan pada tahap berikutnya."}</p>}
        </div>
        <InvoiceWorkflowBadge status={displayStatus}>{retailLabel}</InvoiceWorkflowBadge>
      </div>
      <ol className={`grid gap-2 sm:grid-cols-2 ${flow === "retail" ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
        {currentSteps.map((step, index) => {
          const state = states[index];
          const tone = stepTone(state, currentStatus);
          return (
            <li key={`${index}-${step.title}`} className={`min-w-0 rounded-md border p-2.5 ${toneStyles[tone]}`}>
              <div className="flex items-center gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/80">
                  {state === "done" ? <Check size={13} /> : state === "current" ? <Clock3 size={13} /> : <Circle size={11} />}
                </span>
                <span className="text-xs font-semibold leading-4">{step.title}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-4 opacity-90">{step.description}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide">
                {canceled ? "Dibatalkan" : state === "done" ? "Selesai" : state === "current" ? "Tahap saat ini" : "Berikutnya"}
              </p>
            </li>
          );
        })}
      </ol>
      {flow === "job" && invoiceStatus === "SEBAGIAN_DIBAYAR" && <p className="mt-2 text-xs text-amber-800">Penerimaan sudah dicatat sebagian; sisa tagihan masih menunggu pembayaran.</p>}
      {canceled && <p className="mt-2 text-xs text-slate-600">Pengajuan ini dibatalkan dan tidak dilanjutkan ke tahap berikutnya.</p>}
    </section>
  );
}
