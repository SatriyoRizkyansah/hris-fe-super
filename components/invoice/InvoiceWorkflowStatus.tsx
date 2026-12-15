import { Check, Circle, Clock3 } from "lucide-react";
import type { ReactNode } from "react";
import { pendingCheckpointRole, type InvoiceCheckpointItem } from "@/components/invoice/InvoiceReviewTimeline";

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
  DIAJUKAN: "Menunggu proses Billing",
  MENUNGGU_BILLING: "Menunggu proses Billing",
  PERLU_PERBAIKAN: "Perlu perbaikan DPM",
  PROFORMA_TERBIT: "Proforma terbit - siap jadi invoice",
  INVOICE_TERBIT: "Invoice resmi terbit",
  DIBATALKAN: "Dibatalkan",
  MENUNGGU_INVOICE: "Menunggu pengajuan DPM",
  MENUNGGU_PEMBAYARAN: "Menunggu pembayaran",
  SEBAGIAN_DIBAYAR: "Dibayar sebagian",
  MENUNGGU_VERIFIKASI_OPERASIONAL: "Menunggu verifikasi pembayaran",
  CAIR: "Lunas - pembayaran tervalidasi",
  LUNAS: "Lunas - pembayaran tervalidasi",
  DITOLAK_KEUANGAN: "Invoice ditolak",
};

const statusTones: Record<string, Tone> = {
  DIAJUKAN: "sky", MENUNGGU_BILLING: "sky", PERLU_PERBAIKAN: "rose",
  PROFORMA_TERBIT: "violet", INVOICE_TERBIT: "indigo", DIBATALKAN: "slate",
  MENUNGGU_INVOICE: "slate", MENUNGGU_PEMBAYARAN: "amber", SEBAGIAN_DIBAYAR: "amber",
  MENUNGGU_VERIFIKASI_OPERASIONAL: "amber", CAIR: "emerald", LUNAS: "emerald", DITOLAK_KEUANGAN: "rose",
};

export function invoiceWorkflowLabel(status?: string) {
  return status ? statusLabels[status] ?? status.replaceAll("_", " ") : "Belum diproses";
}

export function InvoiceWorkflowBadge({ status, children }: { status?: string; children?: ReactNode }) {
  const tone = statusTones[status ?? ""] ?? "slate";
  return <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-medium leading-4 ${toneStyles[tone]}`}>{children ?? invoiceWorkflowLabel(status)}</span>;
}

const jobSteps = [
  { title: "PJU Admin mengajukan", description: "PJU Admin mengirim pengajuan Job dan termin ke Billing." },
  { title: "Billing menyiapkan draft", description: "Keu Billing memeriksa data dan menghitung draft proforma." },
  { title: "Validasi Subkoor Keuangan", description: "Subkoordinator Keuangan memeriksa draft proforma." },
  { title: "Persetujuan Kabag / VIP", description: "Kepala Bagian Umum menyetujui; draft yang sama menjadi proforma." },
  { title: "Persetujuan pelanggan", description: "PJU Admin mencatat persetujuan pelanggan atas proforma." },
  { title: "Pencatatan Faktur Pajak", description: "Keu Billing mencatat NSFP, tanggal, dan PDF, atau alasan bila tidak diperlukan sebelum invoice resmi terbit." },
  { title: "Billing menerbitkan invoice", description: "Setelah data Faktur Pajak dicatat, Keu Billing menerbitkan invoice resmi dari proforma yang disetujui pelanggan." },
  { title: "Bendahara mencatat penerimaan", description: "Bendahara Penerimaan menautkan mutasi bank dan bukti uang masuk." },
  { title: "Verifikasi PJU Admin", description: "PJU Admin memeriksa kecocokan pembayaran dengan invoice." },
  { title: "Verifikasi PILT / MO", description: "PILT atau Manager Operasional memverifikasi; status menjadi lunas." },
];

const retailSteps = [
  { ...jobSteps[0], description: "PJU Admin mengirim Job Retail yang sudah siap ditagihkan." },
  { ...jobSteps[1], description: "Keu Billing menghitung draft proforma dari nilai layanan." },
  ...jobSteps.slice(2, 5),
  jobSteps[5],
  { ...jobSteps[6], description: "Setelah Faktur Pajak dicatat, Keu Billing menerbitkan invoice dan mengaitkan pembayaran di muka." },
  ...jobSteps.slice(7),
];

function getStepStates(
  status: string,
  invoiceStatus: string | undefined,
  draftReady: boolean,
  reviewReady: boolean,
  customerApproved: boolean,
  taxStatus: string | undefined,
  checkpoints: InvoiceCheckpointItem[],
): StepState[] {
  const states: StepState[] = Array(10).fill("pending");
  if (status === "DIBATALKAN") return states;
  if (status === "PERLU_PERBAIKAN") { states[0] = "current"; return states; }

  states[0] = "done";
  if (status === "DIAJUKAN" || status === "MENUNGGU_BILLING") {
    if (!draftReady) { states[1] = "current"; return states; }
    states[1] = "done";
    const subkoor = checkpoints.find((item) => item.tahap === "PROFORMA_SUBKOOR");
    if (subkoor?.status !== "DISETUJUI") { states[2] = "current"; return states; }
    states[2] = "done";
    const vip = checkpoints.find((item) => item.tahap === "PROFORMA_VIP");
    if (vip?.status !== "DISETUJUI") { states[3] = "current"; return states; }
    states[3] = "done";
    states[4] = "current";
    return states;
  }

  if (status === "PROFORMA_TERBIT") {
    states.splice(0, 4, "done", "done", "done", "done");
    if (!customerApproved) { states[4] = "current"; return states; }
    states[4] = "done";
    if (!taxStatus || taxStatus === "BELUM_DICATAT") { states[5] = "current"; return states; }
    states[5] = "done";
    states[6] = "current";
    return states;
  }

  if (status === "INVOICE_TERBIT") {
    states.splice(0, 7, "done", "done", "done", "done", "done", "done", "done");
    const taxRecordMissing = !taxStatus || taxStatus === "BELUM_DICATAT";
    if (taxRecordMissing) states[5] = "current";
    if (invoiceStatus === "LUNAS" || invoiceStatus === "CAIR") {
      if (taxRecordMissing) return states;
      return Array(10).fill("done");
    }
    if (invoiceStatus !== "MENUNGGU_VERIFIKASI_OPERASIONAL") { states[7] = "current"; return states; }
    states[7] = "done";
    const pju = checkpoints.find((item) => item.tahap === "PEMBAYARAN_PJU");
    if (pju?.status !== "DISETUJUI") { states[8] = "current"; return states; }
    states[8] = "done";
    const mo = checkpoints.find((item) => item.tahap === "PEMBAYARAN_MO");
    if (mo?.status !== "DISETUJUI") { states[9] = "current"; return states; }
    states[9] = "done";
  }
  return states;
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
  taxStatus,
  compact = false,
  flow = "job",
  proformaCheckpoints = [],
  paymentCheckpoints = [],
  proformaDraftReady = false,
  proformaReviewRequired = false,
  proformaReviewReady = false,
  proformaCustomerApproved = false,
}: {
  status?: string;
  invoiceStatus?: string;
  taxStatus?: string;
  compact?: boolean;
  flow?: "job" | "retail";
  proformaCheckpoints?: InvoiceCheckpointItem[];
  paymentCheckpoints?: InvoiceCheckpointItem[];
  proformaDraftReady?: boolean;
  proformaReviewRequired?: boolean;
  proformaReviewReady?: boolean;
  proformaCustomerApproved?: boolean;
}) {
  const currentStatus = status ?? "";
  const waitingRole = currentStatus === "DIAJUKAN" && proformaDraftReady && proformaReviewRequired && !proformaReviewReady
    ? pendingCheckpointRole(proformaCheckpoints)
    : null;
  const baseSteps = flow === "retail" ? retailSteps : jobSteps;
  const workflowSteps = waitingRole
    ? baseSteps.map((step, index) => index === 2
      ? { ...step, title: `Validasi · ${waitingRole}`, description: `Tahap aktif menunggu ${waitingRole}; setelahnya draft diperiksa Kepala Bagian Umum / VIP.` }
      : step)
    : baseSteps;
  const states = getStepStates(currentStatus, invoiceStatus, proformaDraftReady, proformaReviewReady, proformaCustomerApproved, taxStatus, paymentCheckpoints);
  const canceled = currentStatus === "DIBATALKAN";
  const displayStatus = invoiceStatus === "LUNAS" || invoiceStatus === "CAIR"
    ? "LUNAS"
    : invoiceStatus === "MENUNGGU_VERIFIKASI_OPERASIONAL" ? invoiceStatus : currentStatus;
  const taxRecordMissingAfterIssue = currentStatus === "INVOICE_TERBIT" && (!taxStatus || taxStatus === "BELUM_DICATAT");
  const workflowLabel = taxRecordMissingAfterIssue
    ? "Invoice terbit · data Faktur Pajak perlu dilengkapi"
    : currentStatus === "DIAJUKAN"
    ? !proformaDraftReady ? "Menunggu draft Billing" : waitingRole ? `Menunggu ${waitingRole}` : "Menunggu validasi proforma"
    : currentStatus === "PROFORMA_TERBIT"
      ? !proformaCustomerApproved
        ? "Menunggu persetujuan pelanggan oleh PJU Admin"
        : !taxStatus || taxStatus === "BELUM_DICATAT"
          ? "Menunggu pencatatan Faktur Pajak oleh Keu Billing"
          : "Faktur Pajak tercatat · invoice siap diterbitkan"
      : invoiceStatus === "MENUNGGU_VERIFIKASI_OPERASIONAL" ? "Menunggu verifikasi PJU Admin dan PILT / MO" : undefined;

  return (
    <section className={`rounded-lg border bg-background ${compact ? "p-3" : "p-4"}`} aria-label={flow === "retail" ? "Alur invoice Retail" : "Alur pengajuan invoice Job"}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Alur invoice dan penerimaan</p>
          {!compact && <p className="mt-0.5 text-xs text-muted-foreground">Validasi berjenjang dilakukan pada proforma. Setelah pelanggan menyetujui proforma, Keu Billing mencatat Faktur Pajak sebelum menerbitkan invoice resmi. Pembayaran lalu diverifikasi PJU Admin dan PILT / MO.</p>}
        </div>
        <InvoiceWorkflowBadge status={displayStatus}>{workflowLabel}</InvoiceWorkflowBadge>
      </div>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {workflowSteps.map((step, index) => {
          const state = states[index];
          const tone = stepTone(state, currentStatus);
          return (
            <li key={`${index}-${step.title}`} className={`min-w-0 rounded-md border p-2.5 ${toneStyles[tone]}`}>
              <div className="flex items-center gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/80">{state === "done" ? <Check size={13} /> : state === "current" ? <Clock3 size={13} /> : <Circle size={11} />}</span>
                <span className="text-xs font-semibold leading-4">{index + 1}. {step.title}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-4 opacity-90">{step.description}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide">{canceled ? "Dibatalkan" : state === "done" ? "Selesai" : state === "current" ? "Tahap saat ini" : "Berikutnya"}</p>
            </li>
          );
        })}
      </ol>
      {invoiceStatus === "SEBAGIAN_DIBAYAR" && <p className="mt-2 text-xs text-amber-800">Penerimaan sudah dicatat sebagian; sisa tagihan masih menunggu pembayaran.</p>}
      {taxRecordMissingAfterIssue && <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Invoice ini belum memiliki catatan Faktur Pajak. Lengkapi atau konfirmasi statusnya melalui menu Faktur Pajak.</p>}
      {canceled && <p className="mt-2 text-xs text-slate-600">Pengajuan ini dibatalkan dan tidak dilanjutkan ke tahap berikutnya.</p>}
    </section>
  );
}
