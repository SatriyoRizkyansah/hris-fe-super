"use client";

import Link from "next/link";
import { ArrowRight, Beaker, CheckCircle2, FileText, FlaskConical, PackageCheck, Truck } from "lucide-react";
import { useCurrentUser } from "@/lib/api/hooks";
import PengujianWorkPage from "../PengujianWorkPage";

type DistributionStage = "serah-lab" | "lab-perconto" | "analis" | "laboratorium";

const stages: { id: DistributionStage; label: string; roleLabel: string; description: string; roles: string[]; icon: typeof PackageCheck }[] = [
  { id: "serah-lab", label: "Serah perconto Proyek", roleLabel: "PJU Admin / Ketua Kelompok", description: "Khusus Proyek reguler: catat penyerahan sampel fisik sesuai rencana Job.", roles: ["superadmin", "pju_admin", "ketua_kelompok"], icon: Truck },
  { id: "lab-perconto", label: "Persiapan Laboratorium", roleLabel: "Laboratorium", description: "Retail tampil di sini sebelum Lab meneruskan Job ke Analis. Proyek reguler: terima dan distribusikan perconto.", roles: ["superadmin", "laboratorium"], icon: PackageCheck },
  { id: "analis", label: "Hasil Analis", roleLabel: "Analis", description: "Job Retail pindah ke sini setelah Lab mengirimkannya. Analis menerima tugas dan mengunggah hasil ke Laboratorium.", roles: ["superadmin", "analis"], icon: Beaker },
  { id: "laboratorium", label: "Periksa hasil", roleLabel: "Laboratorium", description: "Setujui hasil Analis atau kembalikan dengan catatan perbaikan.", roles: ["superadmin", "laboratorium"], icon: FlaskConical },
];

function defaultStage(role: string): DistributionStage {
  if (role === "pju_admin" || role === "ketua_kelompok") return "serah-lab";
  if (role === "analis") return "analis";
  return "lab-perconto";
}

export default function PengujianDistributionPage({ requestedStage }: { requestedStage?: string }) {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const availableStages = stages.filter((stage) => role === "superadmin" || stage.roles.includes(role));
  const requested = stages.find((stage) => stage.id === requestedStage && (role === "superadmin" || stage.roles.includes(role)));
  const activeStage = requested?.id ?? defaultStage(role);

  return (
    <div className="hris-page mx-auto w-full max-w-7xl space-y-5 px-4 py-6 md:px-8">
      <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-sky-50 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800"><PackageCheck size={20} /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-sky-800">Pelaksanaan Pengujian</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">Alur Pelaksanaan Job</h1>
            <p className="mt-1 max-w-4xl text-sm leading-6 text-muted-foreground">Job tampil hanya pada antrean checkpoint yang sedang menunggu tindakan. Setelah checkpoint disimpan, Job berpindah ke antrean berikutnya.</p>
          </div>
        </div>

        <ol aria-label="Tahap pelaksanaan Job" className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {stages.map((stage, index) => {
            const Icon = stage.icon;
            const isActive = stage.id === activeStage;
            const canOpen = availableStages.some((available) => available.id === stage.id);
            const cardClass = `group flex min-h-[7.25rem] min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition-colors ${isActive ? "border-sky-400 bg-sky-50 text-sky-950 shadow-sm" : "border-slate-200 bg-white/90 text-slate-700"} ${canOpen && !isActive ? "hover:border-sky-300 hover:bg-sky-50/60" : ""}`;
            const content = <>
              <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${isActive ? "bg-sky-700 text-white" : "bg-slate-100 text-slate-600"}`}>{isActive ? <CheckCircle2 size={16} /> : <Icon size={16} />}</span>
              <span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Langkah {index + 1} · {stage.roleLabel}</span><span className="mt-0.5 block text-sm font-semibold">{stage.label}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{stage.description}</span></span>
              {canOpen && <ArrowRight className={`mt-1 size-4 shrink-0 ${isActive ? "text-sky-700" : "text-slate-300 group-hover:text-sky-700"}`} aria-hidden />}
            </>;
            return <li key={stage.id}>
              {canOpen ? <Link href={`/dashboard/pengujian/distribusi?tahap=${stage.id}`} aria-current={isActive ? "step" : undefined} className={cardClass}>{content}</Link> : <div className={`${cardClass} cursor-not-allowed opacity-60`} aria-disabled="true">{content}</div>}
            </li>;
          })}
        </ol>
      </header>

      <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-6 text-sky-950">Untuk Job Retail: status <strong>Menunggu persiapan Laboratorium</strong> ada di tab Persiapan Laboratorium. Setelah Lab mengirimnya, status <strong>Menunggu diterima / Ditugaskan</strong> pindah ke tab Hasil Analis, sehingga tidak tampil lagi di Persiapan Laboratorium.</p>
      {activeStage === "serah-lab" && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">Pengiriman Job Retail dilakukan langsung di <Link className="font-semibold underline underline-offset-2" href="/dashboard/pengujian/pembagian">Penugasan Job & Kirim ke Lab</Link>. Tahap ini hanya menangani serah-terima perconto untuk Proyek reguler.</p>}

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tahap awal bersama, jalur hasil menyesuaikan Job</p>
          <p className="mt-1 text-sm leading-6 text-slate-700">Semua keluaran mulai dari Job/order. Pada persiapan teknis, Pemtek menetapkan layanan dan kebutuhan objek kerja, lalu metode serta pelaksana bila berlaku. Setelah perconto atau alat diterima, proses bercabang sesuai jenis keluaran:</p>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"><p className="text-sm font-semibold text-emerald-950">LHU · pengujian sampel</p><p className="mt-1 text-xs leading-5 text-slate-700">Retail: Job dikirim ke Lab → Lab mencatat blending dan mengirim ke Analis → Lab memeriksa hasil → Ketua memverifikasi → LHU. Proyek reguler: Lab menerima dan membagi perconto sebelum Analis bekerja.</p></div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3"><p className="text-sm font-semibold text-sky-950">Sertifikat kalibrasi</p><p className="mt-1 text-xs leading-5 text-slate-700">Catat alat diterima → sertifikat diunggah dari luar aplikasi → Koordinator verifikasi. Tidak melewati antrean Analis.</p></div>
          <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3"><p className="text-sm font-semibold text-violet-950">LHS / dokumen hasil</p><p className="mt-1 text-xs leading-5 text-slate-700">Laboratorium susun atau unggah dokumen → dokumen diajukan ke tahap verifikasi yang berlaku.</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/pengujian/sampel" className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><PackageCheck size={15} /> Penerimaan perconto / alat</Link>
          <Link href="/dashboard/pengujian/laboratorium/laporan" className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><FileText size={15} /> Susun / unggah hasil</Link>
        </div>
      </section>

      {user.isLoading ? <div className="rounded-xl border bg-white p-6 text-sm text-muted-foreground">Memeriksa akses...</div> : availableStages.length === 0 ? <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">Halaman ini tersedia untuk PJU Admin, Ketua Kelompok, Laboratorium, Analis, dan Superadmin.</div> : <PengujianWorkPage view={activeStage} />}
    </div>
  );
}
