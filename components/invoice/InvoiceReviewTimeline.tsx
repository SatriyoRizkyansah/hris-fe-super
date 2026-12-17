import { ArrowUpRight, Check, Clock3, Circle, FileText, RotateCcw } from "lucide-react";

export type InvoiceCheckpointItem = {
  tahap: string;
  status: string;
  catatan?: string | null;
  file_bukti?: string | null;
  ditinjau_pada?: string | null;
  peninjau?: { nama?: string | null } | null;
};

const STAGES = {
  proforma: [
    { key: "PROFORMA_PENGUJI", role: "Penguji Keuangan", action: "Memeriksa isi dan hitungan draft proforma" },
    { key: "PROFORMA_SUBKOOR", role: "Subkoordinator Keuangan", action: "Memverifikasi draft proforma" },
    { key: "PROFORMA_VIP", role: "Kepala Bagian Umum / VIP", action: "Menyetujui; draft yang sama otomatis menjadi proforma" },
    { key: "PROFORMA_PJU", role: "PJU Admin", action: "Mencatat konfirmasi pelanggan atas proforma terbit" },
  ],
  billing: [
    { key: "DOKUMEN_PNBP", role: "Keuangan Billing", action: "Memeriksa kelengkapan sebelum Faktur Pajak dicatat" },
  ],
  invoice: [
    { key: "INVOICE_SUBKOOR", role: "Subkoordinator Keuangan", action: "Memverifikasi invoice dan dokumen pendukung" },
    { key: "INVOICE_VIP", role: "Kepala Bagian Umum / VIP", action: "Menyetujui penerbitan invoice" },
    { key: "INVOICE_BENDAHARA", role: "Bendahara Penerimaan", action: "Memvalidasi invoice sebelum penerimaan dicatat" },
  ],
  payment: [
    { key: "PEMBAYARAN_PJU", role: "PJU Admin", action: "Memeriksa kecocokan pembayaran" },
    { key: "PEMBAYARAN_MO", role: "Manager Operasional PILT", action: "Memverifikasi pembayaran dan memposting status lunas" },
  ],
} as const;
const ALL_STAGES = [...STAGES.proforma, ...STAGES.billing, ...STAGES.invoice, ...STAGES.payment];

export function checkpointRoleLabel(tahap: string) {
  return ALL_STAGES.find((stage) => stage.key === tahap)?.role ?? "Petugas terkait";
}

function dateLabel(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function uploadedFileUrl(path: string) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

export function pendingCheckpointRole(checkpoints: InvoiceCheckpointItem[] = []) {
  const current = checkpoints.find((checkpoint) => checkpoint.status === "MENUNGGU");
  if (!current) return null;
  return checkpointRoleLabel(current.tahap);
}

export function InvoiceReviewTimeline({
  title,
  stages,
  checkpoints = [],
}: {
  title: string;
  stages: readonly { key: string; role: string; action: string }[];
  checkpoints?: InvoiceCheckpointItem[];
}) {
  const hasHistory = checkpoints.length > 0;
  const relevantCheckpoints = checkpoints.filter((item) => stages.some((stage) => stage.key === item.tahap));
  return (
    <section className="rounded-xl border bg-card p-4" aria-label={title}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">Urutan pemeriksaan, penanggung jawab, dan hasil tiap tahap.</p>
        </div>
        {hasHistory && <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">{relevantCheckpoints.filter((item) => item.status === "DISETUJUI").length}/{stages.length} disetujui</span>}
      </div>
      {!hasHistory ? (
        <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">Tahap ini belum dimulai.</p>
      ) : (
        <ol className="grid gap-2 md:grid-cols-3">
          {stages.map((stage, index) => {
            const checkpoint = checkpoints.find((item) => item.tahap === stage.key);
            const previousApproved = stages.slice(0, index).every((prior) => checkpoints.some((item) => item.tahap === prior.key && item.status === "DISETUJUI"));
            const state = checkpoint?.status ?? (previousApproved ? "BELUM_DIMULAI" : "MENUNGGU_TAHAP_SEBELUMNYA");
            const approved = state === "DISETUJUI";
            const returned = state === "DIKEMBALIKAN";
            const waiting = state === "MENUNGGU";
            const tone = approved ? "border-emerald-200 bg-emerald-50 text-emerald-950" : returned ? "border-rose-200 bg-rose-50 text-rose-950" : waiting ? "border-sky-200 bg-sky-50 text-sky-950" : "border-slate-200 bg-slate-50 text-slate-700";
            const stateLabel = approved ? "Disetujui" : returned ? "Dikembalikan" : waiting ? "Menunggu tindakan" : state === "BELUM_DIMULAI" ? "Belum dimulai" : "Menunggu tahap sebelumnya";
            const reviewer = checkpoint?.peninjau?.nama;
            const reviewedAt = dateLabel(checkpoint?.ditinjau_pada);
            return (
              <li key={stage.key} className={`min-w-0 rounded-lg border p-3 ${tone}`}>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">{approved ? <Check size={16} /> : returned ? <RotateCcw size={15} /> : waiting ? <Clock3 size={16} /> : <Circle size={15} />}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-75">Tahap {index + 1}</p>
                    <p className="mt-0.5 text-sm font-semibold">{stage.role}</p>
                    <p className="mt-0.5 text-xs leading-4 opacity-80">{stage.action}</p>
                    <p className="mt-2 text-xs font-semibold">{stateLabel}</p>
                    {reviewer && <p className="mt-1 text-xs opacity-80">Oleh {reviewer}{reviewedAt ? ` · ${reviewedAt}` : ""}</p>}
                    {checkpoint?.catatan && <p className="mt-1 whitespace-pre-wrap text-xs opacity-80">Catatan: {checkpoint.catatan}</p>}
                    {checkpoint?.file_bukti && <a href={uploadedFileUrl(checkpoint.file_bukti)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2"><FileText size={12} /> Buka lampiran <ArrowUpRight size={12} /></a>}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {checkpoints.some((item) => item.status === "DILEWATI") && <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">Riwayat memuat tahap lama yang sudah dinonaktifkan. Catatan historis tetap tersimpan; tahap aktif mengikuti daftar di atas.</p>}
    </section>
  );
}

export const PROFORMA_REVIEW_STAGES = STAGES.proforma;
export const BILLING_REVIEW_STAGES = STAGES.billing;
export const INVOICE_REVIEW_STAGES = STAGES.invoice;
export const PAYMENT_REVIEW_STAGES = STAGES.payment;
