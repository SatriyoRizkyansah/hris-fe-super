"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, FileText, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RetailRoPlanWorkflow } from "@/components/retail/RetailRoPlanWorkflow";
import { RetailInvoiceRequestWorkflow } from "@/components/retail/RetailInvoiceRequestWorkflow";
import { RetailRoValidationDecisionModal, type RoValidationDecision } from "@/components/retail/RetailRoValidationDecisionModal";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;

function dateLabel(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

function dateRangeLabel(start: unknown, end: unknown) {
  if (!start && !end) return "Belum dicatat";
  if (!start) return `Sampai ${dateLabel(end)}`;
  if (!end) return `Mulai ${dateLabel(start)}`;
  return `${dateLabel(start)} – ${dateLabel(end)}`;
}

function fileUrl(path: string) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function field(label: string, value: unknown) {
  return <div className="min-w-0" key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value == null || value === "" ? "Belum dicatat" : String(value)}</p></div>;
}

export function RetailProjectDetailWorkspace({ job, role, onChanged }: { job: Row; role: string; onChanged: () => void | Promise<void> }) {
  const [validationOpen, setValidationOpen] = useState(false);
  const [validationSaving, setValidationSaving] = useState(false);
  const [validationError, setValidationError] = useState("");
  const contract = (job.kontrak ?? {}) as Row;
  const contractValue = Number(contract.nilai_kontrak_idr ?? job.nilai_layanan ?? 0);
  const roStatus = String(job.status_rencana_ro ?? "LEGACY");
  const normalizedRole = role.toLocaleLowerCase("id-ID");
  const validationStage = roStatus === "MENUNGGU_VALIDASI_LAYANAN" ? "Verifikator RO Teknis"
    : roStatus === "MENUNGGU_VALIDASI_UMUM" ? "Kepala Bagian Umum"
    : roStatus === "MENUNGGU_VALIDASI_PIMPINAN" ? "Pimpinan" : "";
  const canReview = roStatus === "MENUNGGU_VALIDASI_LAYANAN" && ["superadmin", "ro_verifikator_teknis"].includes(normalizedRole)
    || roStatus === "MENUNGGU_VALIDASI_UMUM" && ["superadmin", "kepala_bagian_umum"].includes(normalizedRole)
    || roStatus === "MENUNGGU_VALIDASI_PIMPINAN" && ["superadmin", "pimpinan"].includes(normalizedRole);
  const validationPath = roStatus === "MENUNGGU_VALIDASI_LAYANAN" ? "validasi-layanan"
    : roStatus === "MENUNGGU_VALIDASI_UMUM" ? "validasi-umum"
    : roStatus === "MENUNGGU_VALIDASI_PIMPINAN" ? "validasi-pimpinan" : "";
  const roStatusLabel: Record<string, string> = {
    LEGACY: "Pembagian Job & RO belum dimulai",
    BELUM_DIALOKASIKAN: "Menunggu pembagian Job & RO",
    DRAFT: "DPM mengisi RO masing-masing",
    MENUNGGU_VALIDASI_LAYANAN: "Menunggu Verifikator RO Teknis",
    MENUNGGU_VALIDASI_UMUM: "Menunggu Kepala Bagian Umum",
    MENUNGGU_VALIDASI_PIMPINAN: "Menunggu Pimpinan",
    PERLU_PERBAIKAN: "Perlu perbaikan DPM",
    DISETUJUI: "RO disetujui · siap untuk belanja",
    DITOLAK: "Rencana RO ditolak",
  };
  const roTone = roStatus === "DISETUJUI" ? "ok" : roStatus.startsWith("MENUNGGU") || roStatus === "DRAFT" || roStatus === "BELUM_DIALOKASIKAN" ? "warn" : roStatus === "DITOLAK" ? "danger" : "neutral";

  async function decideRo(decision: RoValidationDecision, note: string) {
    if (!validationPath || validationSaving) return;
    setValidationSaving(true);
    setValidationError("");
    try {
      await requestHrisApi(`/api/retail/jobs/${encodeURIComponent(String(job.id))}/rencana-ro/${validationPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disetujui: decision === "SETUJUI", minta_revisi: decision === "REVISI", catatan: note || undefined }),
      });
      setValidationOpen(false);
      await onChanged();
    } catch (cause) {
      setValidationError(apiErrorMessage(cause, "Keputusan validasi RO belum berhasil disimpan."));
    } finally {
      setValidationSaving(false);
    }
  }

  return <main className="hris-page space-y-5 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/dashboard/proyek" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft size={16} /> Kembali ke Proyek &amp; RO</Link>
      <Button variant="outline" render={<Link href={`/dashboard/retail/${encodeURIComponent(String(job.id))}`} />}><FileText size={15} /> Buka proses KJL <ArrowUpRight size={14} /></Button>
    </div>

    <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-cyan-50 p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-900">Retail · KJL</span><span className="text-xs text-muted-foreground">Order PILT · {job.nomor_order_pilt ?? job.nomor_job ?? "Belum ada nomor"}</span></div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{job.nama_pekerjaan ?? job.nama_layanan ?? "Detail order Retail"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{job.nama_pelanggan ?? job.client?.nama ?? "Klien belum dicatat"} · Detail kontrak, pembagian Job/RO, dan validasi dikelola melalui alur Proyek &amp; RO.</p>
        </div>
        <StatusBadge status={roTone}>{roStatusLabel[roStatus] ?? roStatus.replaceAll("_", " ")}</StatusBadge>
      </div>
    </header>

    <Card>
      <CardHeader className="border-b px-5 py-4"><CardTitle className="flex items-center gap-2 text-base"><FileText size={17} className="text-sky-700" /> Informasi kontrak Retail</CardTitle><p className="text-sm text-muted-foreground">Kontrak menjadi dasar pembagian nilai ke Job. Retail dibayar di muka dan tidak memakai termin.</p></CardHeader>
      <CardContent className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
        {field("ID kontrak", contract.id_kontrak)}
        {field("Nomor kontrak", contract.nomor_kontrak)}
        {field("Nama kontrak", contract.nama_kontrak)}
        {field("Jenis kontrak", contract.jenis_kontrak)}
        {field("Klien", contract.nama_pelanggan_snapshot ?? job.nama_pelanggan ?? job.client?.nama)}
        {field("Nilai kontrak", formatRupiah(contractValue))}
        {contract.mata_uang && contract.mata_uang !== "IDR" ? field("Nilai dalam mata uang kontrak", `${contract.mata_uang} ${Number(contract.nilai_kontrak_valas ?? 0).toLocaleString("id-ID")}`) : null}
        {contract.mata_uang && contract.mata_uang !== "IDR" ? field("Kurs kontrak", `Rp ${Number(contract.kurs_kontrak ?? 0).toLocaleString("id-ID")}`) : null}
        {field("Tanggal kontrak", dateLabel(contract.tanggal_kontrak))}
        {field("Masa berlaku", dateRangeLabel(contract.tanggal_mulai, contract.tanggal_selesai))}
        {field("NPWP klien", contract.npwp_snapshot ?? job.client?.npwp)}
        {field("Bagian penagihan", contract.bagian_penagihan)}
        {field("Alamat penagihan", contract.alamat_snapshot ?? job.client?.alamat)}
        {field("Kontrak induk / payung", contract.kontrak_induk?.nama_kontrak ?? contract.kontrak_induk?.nomor_kontrak ?? "Tanpa kontrak induk")}
        {field("Pembayaran", "Di muka · tanpa termin")}
        {field("Status pembayaran di muka", String(job.status_pembayaran_dimuka ?? "Belum dicatat").replaceAll("_", " "))}
        {contract.file_kontrak ? <div className="flex items-end"><a className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted" href={fileUrl(String(contract.file_kontrak))} target="_blank" rel="noreferrer"><FileText size={14} /> Dokumen kontrak</a></div> : null}
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle className="flex items-center gap-2 text-base"><Wallet size={17} className="text-sky-700" /> Status pengajuan RO</CardTitle><p className="text-sm text-muted-foreground">Alur Retail memakai tahapan validasi Proyek &amp; RO. Tahap notulen proyek tidak berlaku untuk Retail.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          {validationStage ? <StatusBadge status="warn">Menunggu {validationStage}</StatusBadge> : null}
          {canReview ? <Button type="button" variant="outline" onClick={() => { setValidationError(""); setValidationOpen(true); }}>Validasi</Button> : null}
        </div>
      </CardHeader>
      <CardContent className="p-5">
        <ol className="grid grid-cols-1 gap-0 sm:grid-cols-3 xl:grid-cols-6">
          {[
            { title: "Persetujuan KJL", detail: "Ketua Kelompok menyetujui lingkup layanan.", done: job.status_validasi_teknis === "DISETUJUI" },
            { title: "Kontrak dicatat", detail: "Kontrak menjadi dasar pembagian nilai ke Job.", done: Boolean(contract.id) },
            { title: "Pembagian Job & RO", detail: "Analisis dibagi ke Job; setiap DPM mengisi MAK dan pagu RO.", done: ["MENUNGGU_VALIDASI_LAYANAN", "MENUNGGU_VALIDASI_UMUM", "MENUNGGU_VALIDASI_PIMPINAN", "DISETUJUI"].includes(roStatus) },
            { title: "Verifikator RO Teknis", detail: "Memeriksa lingkup, alokasi Job, MAK, dan pagu RO.", done: ["MENUNGGU_VALIDASI_UMUM", "MENUNGGU_VALIDASI_PIMPINAN", "DISETUJUI"].includes(roStatus) },
            { title: "Kepala Bagian Umum", detail: "Memeriksa rencana RO setelah verifikasi teknis.", done: ["MENUNGGU_VALIDASI_PIMPINAN", "DISETUJUI"].includes(roStatus) },
            { title: "Persetujuan Pimpinan", detail: "Persetujuan akhir mengaktifkan RO untuk belanja.", done: roStatus === "DISETUJUI" },
          ].map((step, index, all) => {
            const activeIndex = roStatus === "MENUNGGU_VALIDASI_LAYANAN" ? 3
              : roStatus === "MENUNGGU_VALIDASI_UMUM" ? 4
              : roStatus === "MENUNGGU_VALIDASI_PIMPINAN" ? 5
              : roStatus === "DISETUJUI" ? 6
              : ["BELUM_DIALOKASIKAN", "DRAFT", "PERLU_PERBAIKAN"].includes(roStatus) ? 2
              : job.status_validasi_teknis === "DISETUJUI" ? contract.id ? 2 : 1 : 0;
            const active = index === activeIndex && roStatus !== "DISETUJUI";
            return <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
              {index < all.length - 1 ? <span aria-hidden="true" className={`absolute left-[15px] top-8 h-[calc(100%-1rem)] w-0.5 ${step.done ? "bg-emerald-600" : "bg-border"} sm:left-[calc(50%+16px)] sm:top-[15px] sm:h-0.5 sm:w-[calc(100%-32px)]`} /> : null}
              <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${step.done ? "bg-emerald-600" : active ? "bg-primary" : "bg-border"}`}>{step.done ? <Check size={16} /> : index + 1}</span>
              <span className="pt-1 sm:pt-2"><span className={`block text-sm font-medium leading-snug ${step.done ? "text-emerald-800" : active ? "text-foreground" : "text-muted-foreground"}`}>{step.title}</span><span className={`mt-1 block text-xs ${step.done ? "text-emerald-700" : active ? "text-primary" : "text-muted-foreground"}`}>{step.done ? "Selesai" : active ? "Sedang diproses" : "Menunggu"}</span><span className="mt-1 hidden text-xs leading-relaxed text-muted-foreground xl:block">{step.detail}</span></span>
            </li>;
          })}
        </ol>
        {validationStage && !canReview ? <Alert className="mt-5"><AlertDescription>Pengajuan sedang menunggu <strong>{validationStage}</strong>. Tombol validasi tersedia pada akun dengan role tersebut.</AlertDescription></Alert> : null}
        {roStatus === "LEGACY" && job.status_validasi_teknis !== "DISETUJUI" ? <Alert className="mt-5"><AlertDescription>Pembagian Job &amp; RO terbuka setelah KJL disetujui Ketua Kelompok dan kontrak dicatat. Gunakan tombol <strong>Buka proses KJL</strong> di atas untuk melanjutkan permohonan.</AlertDescription></Alert> : null}
      </CardContent>
    </Card>

    <RetailRoPlanWorkflow key={`${job.id}-${roStatus}`} jobId={String(job.id)} jobStatus={String(job.status_validasi_teknis ?? "")} contractId={contract.id ? String(contract.id) : undefined} role={role} onChanged={() => void onChanged()} showQueueLink={false} />
    <RetailInvoiceRequestWorkflow job={job} role={role} onChanged={onChanged} />
    <RetailRoValidationDecisionModal
      open={validationOpen}
      onClose={() => setValidationOpen(false)}
      target={{ id: String(job.id), name: String(job.nama_pekerjaan ?? job.nama_layanan ?? "Order Retail / KJL"), reference: String(job.nomor_order_pilt ?? job.nomor_job ?? "Order Retail"), status: roStatus }}
      saving={validationSaving}
      error={validationError}
      onSubmit={(decision, note) => void decideRo(decision, note)}
    />
  </main>;
}
