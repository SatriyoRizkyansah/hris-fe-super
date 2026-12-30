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
  PROFORMA_TERBIT: "Proforma terbit",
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

const workflowSteps = [
  { title: "PJU Admin mengajukan", description: "Pengajuan tagihan Job dikirim ke Billing." },
  { title: "Billing menyiapkan draft", description: "Billing memeriksa data dan menghitung draft proforma." },
  { title: "Penguji memvalidasi draft", description: "Penguji memeriksa isi dan hitungan pajak draft." },
  { title: "Subkoor Keuangan memvalidasi draft", description: "Subkoordinator memeriksa draft proforma." },
  { title: "Kabag / VIP menyetujui draft", description: "Draft yang sama disahkan sebagai proforma." },
  { title: "PJU Admin mengonfirmasi pelanggan", description: "Persetujuan pelanggan atas proforma dicatat." },
  { title: "Billing memeriksa dokumen", description: "Billing memeriksa dokumen pendukung sebelum proses pajak." },
  { title: "Faktur Pajak dicatat", description: "NSFP, tanggal, dan dokumen pajak dicatat sebelum invoice terbit." },
  { title: "Penguji menerbitkan invoice", description: "Penguji memilih skema lunas atau termin dan menerbitkan invoice." },
  { title: "Subkoor Keuangan memvalidasi invoice", description: "Subkoordinator memeriksa invoice dan dokumen pendukung." },
  { title: "Kabag / VIP menyetujui invoice", description: "Kepala Bagian Umum menyetujui invoice." },
  { title: "Bendahara Penerimaan memvalidasi invoice", description: "Invoice disahkan sebelum penerimaan dicatat." },
  { title: "Bendahara mencatat penerimaan", description: "Dana masuk dicatat dan ditautkan dengan invoice." },
  { title: "PJU Admin memverifikasi pembayaran", description: "PJU Admin memeriksa kecocokan pembayaran." },
  { title: "Manager Operasional memposting lunas", description: "Manager Operasional menyelesaikan verifikasi dan posting lunas." },
];

const compactWorkflowSteps = [
  { title: "Pengajuan & draft", description: "PJU Admin mengajukan; Billing menyiapkan draft proforma.", indexes: [0, 1] },
  { title: "Validasi draft proforma", description: "Penguji → Subkoordinator Keuangan → Kepala Bagian Umum/VIP.", indexes: [2, 3, 4] },
  { title: "Pelanggan, dokumen & pajak", description: "PJU Admin mengonfirmasi pelanggan; Billing memeriksa dokumen; Faktur Pajak dicatat.", indexes: [5, 6, 7] },
  { title: "Terbit & validasi invoice", description: "Penguji menerbitkan; Subkoordinator, Kabag/VIP, dan Bendahara Penerimaan memvalidasi.", indexes: [8, 9, 10, 11] },
  { title: "Penerimaan & pelunasan", description: "Bendahara mencatat dana; PJU Admin memeriksa; Manager Operasional memposting lunas.", indexes: [12, 13, 14] },
];

function getStepStates(
  status: string,
  invoiceStatus: string | undefined,
  draftReady: boolean,
  taxStatus: string | undefined,
  proformaCheckpoints: InvoiceCheckpointItem[],
  invoiceCheckpoints: InvoiceCheckpointItem[],
  customerApproved: boolean,
): StepState[] {
  const states: StepState[] = Array(workflowSteps.length).fill("pending");
  if (status === "DIBATALKAN") return states;
  if (status === "PERLU_PERBAIKAN") { states[0] = "current"; return states; }

  const checkpointApproved = (items: InvoiceCheckpointItem[], stage: string) => items.some((item) => item.tahap === stage && item.status === "DISETUJUI");
  const invoiceExists = status === "INVOICE_TERBIT" || Boolean(invoiceStatus);
  const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(taxStatus));
  const receiptRecorded = invoiceCheckpoints.some((item) => item.tahap === "PEMBAYARAN_PJU")
    || ["SEBAGIAN_DIBAYAR", "MENUNGGU_VERIFIKASI_OPERASIONAL", "LUNAS", "CAIR"].includes(String(invoiceStatus));
  const complete = [
    true,
    draftReady || status !== "DIAJUKAN",
    checkpointApproved(proformaCheckpoints, "PROFORMA_PENGUJI"),
    checkpointApproved(proformaCheckpoints, "PROFORMA_SUBKOOR"),
    checkpointApproved(proformaCheckpoints, "PROFORMA_VIP"),
    checkpointApproved(proformaCheckpoints, "PROFORMA_PJU"),
    checkpointApproved(proformaCheckpoints, "DOKUMEN_PNBP"),
    taxReady,
    invoiceExists,
    checkpointApproved(invoiceCheckpoints, "INVOICE_SUBKOOR"),
    checkpointApproved(invoiceCheckpoints, "INVOICE_VIP"),
    checkpointApproved(invoiceCheckpoints, "INVOICE_BENDAHARA"),
    receiptRecorded,
    checkpointApproved(invoiceCheckpoints, "PEMBAYARAN_PJU"),
    checkpointApproved(invoiceCheckpoints, "PEMBAYARAN_MO") || ["LUNAS", "CAIR"].includes(String(invoiceStatus)),
  ];
  if (status === "PROFORMA_TERBIT") {
    [0, 1, 2, 3, 4].forEach((index) => { complete[index] = true; });
    if (customerApproved) complete[5] = true;
  }
  if (invoiceExists) {
    [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach((index) => { complete[index] = true; });
  }
  complete.forEach((done, index) => { if (done) states[index] = "done"; });
  const activeIndex = complete.findIndex((done) => !done);
  if (activeIndex >= 0) states[activeIndex] = "current";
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
  const billingDocumentsApproved = proformaCheckpoints.some((item) => item.tahap === "DOKUMEN_PNBP" && item.status === "DISETUJUI");
  const taxReady = ["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(taxStatus));
  const waitingRole = (proformaReviewRequired && proformaDraftReady && !proformaReviewReady)
    ? pendingCheckpointRole(proformaCheckpoints)
    : pendingCheckpointRole(proformaCheckpoints) ?? pendingCheckpointRole(paymentCheckpoints);
  const activeCheckpoint = proformaCheckpoints.find((item) => item.status === "MENUNGGU") ?? paymentCheckpoints.find((item) => item.status === "MENUNGGU");
  const stageIndexes: Record<string, number> = { PROFORMA_PENGUJI: 2, PROFORMA_SUBKOOR: 3, PROFORMA_VIP: 4, PROFORMA_PJU: 5, DOKUMEN_PNBP: 6, INVOICE_SUBKOOR: 9, INVOICE_VIP: 10, INVOICE_BENDAHARA: 11, PEMBAYARAN_PJU: 13, PEMBAYARAN_MO: 14 };
  const activeIndex = activeCheckpoint ? stageIndexes[activeCheckpoint.tahap] : undefined;
  const states = getStepStates(currentStatus, invoiceStatus, proformaDraftReady, taxStatus, proformaCheckpoints, paymentCheckpoints, proformaCustomerApproved);
  const compactSteps = compactWorkflowSteps.map((step) => {
    const groupStates = step.indexes.map((index) => states[index]);
    const state: StepState = groupStates.every((item) => item === "done") ? "done" : groupStates.includes("current") ? "current" : "pending";
    const activeGroupIndex = step.indexes.find((index) => states[index] === "current");
    const title = waitingRole && activeGroupIndex === activeIndex ? `Menunggu ${waitingRole}` : step.title;
    return { ...step, state, title };
  });
  const canceled = currentStatus === "DIBATALKAN";
  const displayStatus = invoiceStatus === "LUNAS" || invoiceStatus === "CAIR"
    ? "LUNAS"
    : invoiceStatus === "MENUNGGU_VERIFIKASI_OPERASIONAL" ? invoiceStatus : currentStatus;
  const workflowLabel = waitingRole
    ? `Menunggu ${waitingRole}`
    : currentStatus === "DIAJUKAN"
      ? !proformaDraftReady ? "Menunggu draft Billing" : "Menunggu validasi proforma"
      : currentStatus === "PROFORMA_TERBIT"
        ? !proformaCustomerApproved ? "Menunggu konfirmasi pelanggan oleh PJU Admin" : !billingDocumentsApproved ? "Menunggu pemeriksaan Billing" : !taxReady ? "Menunggu pencatatan Faktur Pajak" : "Siap diterbitkan Penguji"
        : invoiceStatus === "MENUNGGU_VERIFIKASI_OPERASIONAL" ? "Menunggu verifikasi pembayaran" : undefined;

  return (
    <section className={`rounded-lg border bg-background ${compact ? "p-3" : "p-4"}`} aria-label={flow === "retail" ? "Alur invoice Retail" : "Alur pengajuan invoice Job"}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Alur proforma, invoice & pembayaran</p>
          {!compact && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Ikuti urutan dari pengajuan sampai pelunasan. Setiap tahap menampilkan penanggung jawab, status, dan pemeriksa yang sudah mengambil tindakan.</p>}
        </div>
        <InvoiceWorkflowBadge status={displayStatus}>{workflowLabel}</InvoiceWorkflowBadge>
      </div>
      {!compact && <ol className="space-y-4">
        {compactWorkflowSteps.map((group, groupIndex) => <li key={group.title} className="overflow-hidden rounded-xl border">
          <div className="flex items-start gap-3 border-b bg-muted/30 px-4 py-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full border bg-background text-xs font-semibold">{groupIndex + 1}</span>
            <div><h3 className="text-sm font-semibold">{group.title}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{group.description}</p></div>
          </div>
          <ol className="grid gap-3 p-3 md:grid-cols-2">
            {group.indexes.map((index) => {
              const step = workflowSteps[index];
              const stage = Object.entries(stageIndexes).find(([, value]) => value === index)?.[0];
              const checkpoint = stage ? [...proformaCheckpoints, ...paymentCheckpoints].find((item) => item.tahap === stage) : undefined;
              const state = states[index];
              const returned = checkpoint?.status === "DIKEMBALIKAN";
              const skipped = checkpoint?.status === "DILEWATI";
              const label = canceled ? "Dibatalkan" : returned ? "Dikembalikan" : skipped ? "Dilewati (riwayat)" : state === "done" ? "Selesai" : checkpoint?.status === "MENUNGGU" || state === "current" ? "Menunggu tindakan" : "Belum dimulai";
              return <li key={index} className={`min-w-0 rounded-lg border p-3 ${toneStyles[returned ? "rose" : stepTone(state, currentStatus)]}`}>
                <div className="flex items-start gap-2"><span className="mt-0.5 shrink-0">{state === "done" ? <Check size={15} /> : state === "current" ? <Clock3 size={15} /> : <Circle size={14} />}</span><div className="min-w-0"><p className="text-xs font-semibold">{index + 1}. {step.title}</p><p className="mt-1 text-xs leading-relaxed opacity-80">{step.description}</p><p className="mt-2 text-xs font-semibold">{label}</p>
                  {checkpoint?.peninjau?.nama && <p className="mt-1 text-xs">Diperiksa oleh {checkpoint.peninjau.nama}</p>}
                  {checkpoint?.ditinjau_pada && <p className="mt-1 text-xs opacity-80">{new Date(checkpoint.ditinjau_pada).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>}
                  {checkpoint?.catatan && <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed">Catatan: {checkpoint.catatan}</p>}
                </div></div>
              </li>;
            })}
          </ol>
        </li>)}
      </ol>}
      {compact && <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {compactSteps.map((step, index) => {
          const state = compact ? compactSteps[index].state : states[index];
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
      </ol>}
      {invoiceStatus === "SEBAGIAN_DIBAYAR" && <p className="mt-2 text-xs text-amber-800">Penerimaan sudah dicatat sebagian; sisa tagihan masih menunggu pembayaran.</p>}
      {(currentStatus === "INVOICE_TERBIT" || Boolean(invoiceStatus)) && !["TERBIT", "TIDAK_DIPERLUKAN"].includes(String(taxStatus)) && <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Invoice ini belum memiliki catatan Faktur Pajak. Periksa data historisnya melalui menu Faktur Pajak.</p>}
      {canceled && <p className="mt-2 text-xs text-slate-600">Pengajuan ini dibatalkan dan tidak dilanjutkan ke tahap berikutnya.</p>}
    </section>
  );
}
