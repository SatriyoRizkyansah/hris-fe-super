"use client";

import Link from "next/link";
import { ArrowRight, Beaker, CheckCircle2, FlaskConical, PackageCheck, Truck } from "lucide-react";
import { useCurrentUser } from "@/lib/api/hooks";
import PengujianWorkPage from "../PengujianWorkPage";

type DistributionStage = "serah-lab" | "lab-perconto" | "analis" | "laboratorium";

const stages: { id: DistributionStage; label: string; roleLabel: string; roles: string[]; icon: typeof PackageCheck }[] = [
  { id: "serah-lab", label: "Serah ke Lab", roleLabel: "PJU Admin / Ketua Kelompok", roles: ["superadmin", "pju_admin", "ketua_kelompok"], icon: Truck },
  { id: "lab-perconto", label: "Penerimaan & distribusi", roleLabel: "Laboratorium", roles: ["superadmin", "laboratorium"], icon: PackageCheck },
  { id: "analis", label: "Pekerjaan Analis", roleLabel: "Analis", roles: ["superadmin", "analis"], icon: Beaker },
  { id: "laboratorium", label: "Pemeriksaan hasil", roleLabel: "Laboratorium", roles: ["superadmin", "laboratorium"], icon: FlaskConical },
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
            <h1 className="mt-1 text-xl font-semibold tracking-tight">Distribusi Perconto & Analisis</h1>
            <p className="mt-1 max-w-4xl text-sm leading-6 text-muted-foreground">Pusatkan serah-terima dari PJU, penerimaan dan pembagian perconto oleh Laboratorium, pekerjaan Analis, sampai pemeriksaan hasil dalam satu alur Job. Retail mengikuti KJL dan pembagian Job yang sudah disetujui sebelum masuk ke proses teknis ini.</p>
          </div>
        </div>

        <ol aria-label="Urutan pelaksanaan pengujian" className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {stages.map((stage, index) => {
            const Icon = stage.icon;
            const isActive = stage.id === activeStage;
            return <li key={stage.id} className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 ${isActive ? "border-sky-300 bg-sky-50 text-sky-950" : "bg-white/80 text-slate-600"}`}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${isActive ? "bg-sky-700 text-white" : "bg-slate-100 text-slate-600"}`}>{isActive ? <CheckCircle2 size={16} /> : <Icon size={16} />}</span>
              <span className="min-w-0"><span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Tahap {index + 1} · {stage.roleLabel}</span><span className="block truncate text-sm font-semibold">{stage.label}</span></span>
              {index < stages.length - 1 && <ArrowRight className="ml-auto hidden shrink-0 text-slate-300 xl:block" size={15} aria-hidden />}
            </li>;
          })}
        </ol>
      </header>

      {availableStages.length > 1 && <nav aria-label="Tahap distribusi perconto" className="flex flex-wrap gap-2 rounded-xl border bg-white p-2 shadow-sm">
        {availableStages.map((stage) => {
          const Icon = stage.icon;
          const active = activeStage === stage.id;
          return <Link key={stage.id} href={`/dashboard/pengujian/distribusi?tahap=${stage.id}`} aria-current={active ? "page" : undefined} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
            <Icon size={16} />{stage.label}
          </Link>;
        })}
      </nav>}

      {user.isLoading ? <div className="rounded-xl border bg-white p-6 text-sm text-muted-foreground">Memeriksa akses...</div> : availableStages.length === 0 ? <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">Halaman ini tersedia untuk PJU Admin, Ketua Kelompok, Laboratorium, Analis, dan Superadmin.</div> : <PengujianWorkPage view={activeStage} />}
    </div>
  );
}
