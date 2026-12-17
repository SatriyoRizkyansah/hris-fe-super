"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, FlaskConical, Info, Wallet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";

type OrderKind = "PROYEK" | "RETAIL";

export default function OrderInitiationPage() {
  const [kind, setKind] = useState<OrderKind>("PROYEK");
  const retail = kind === "RETAIL";

  return (
    <main className="hris-page mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-sky-800">Operasional · Proyek &amp; RO</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Buat order baru</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Proyek dan Retail masuk ke ruang kerja order yang sama. Retail dan Proyek berbagi urutan nomor order, serta berbagi urutan nomor kontrak. Pembagian Job, antrean validasi RO, dan alur Job/belanja juga terhubung.
        </p>
      </header>

      <Card>
        <CardContent className="space-y-6 p-5 sm:p-7">
          <div>
            <h2 className="text-lg font-semibold">Pilih jenis order</h2>
            <p className="mt-1 text-sm text-muted-foreground">Pilih berdasarkan cara permohonan masuk. Setelah tahap awal, pengelolaan order berlanjut di ruang kerja Proyek &amp; RO yang sama.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Jenis order">
            <button type="button" aria-pressed={!retail} onClick={() => setKind("PROYEK")} className={`rounded-xl border p-4 text-left transition ${!retail ? "border-sky-300 bg-sky-50 ring-2 ring-sky-100" : "bg-background hover:bg-muted/40"}`}>
              <span className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><BriefcaseBusiness size={20} /></span>
                <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2 font-semibold">Proyek / non-Retail{!retail && <Check size={17} className="text-sky-800" />}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">PILT mencatat order; DPM melengkapi kontrak, Job, RO, dan dokumen persetujuan.</span></span>
              </span>
            </button>
            <button type="button" aria-pressed={retail} onClick={() => setKind("RETAIL")} className={`rounded-xl border p-4 text-left transition ${retail ? "border-cyan-300 bg-cyan-50 ring-2 ring-cyan-100" : "bg-background hover:bg-muted/40"}`}>
              <span className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-800"><FlaskConical size={20} /></span>
                <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2 font-semibold">Retail · permohonan KJL{retail && <Check size={17} className="text-cyan-800" />}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">Mulai dari permohonan/KJL dan persetujuan lingkup layanan, lalu masuk ke pembagian Job &amp; RO bersama.</span></span>
              </span>
            </button>
          </div>

          <div className={`rounded-xl border p-4 ${retail ? "border-cyan-200 bg-cyan-50/60" : "border-violet-200 bg-violet-50/60"}`}>
            <div className="flex items-start gap-3">
              <Info size={17} className={`mt-0.5 shrink-0 ${retail ? "text-cyan-800" : "text-violet-800"}`} />
              <div className="min-w-0">
                <p className="font-medium">{retail ? "Aturan khusus Retail" : "Aturan khusus Proyek"}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {retail
                    ? "Untuk layanan Retail di bawah Rp50 juta: KJL disetujui Ketua Kelompok sebelum pembagian Job, dan analisis harus ditetapkan ke Job. Notulen proyek dilewati, RO/MAK opsional, serta pembayaran dilakukan di muka tanpa termin."
                    : "Order mengikuti kelengkapan proyek dan persetujuan yang berlaku, termasuk notulen rapat. Job dibagi ke DPM; RO/MAK disusun pada Job sebelum alur belanja dimulai."}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-muted/20 p-4">
            <div className="flex items-center gap-2 font-medium"><Wallet size={17} className="text-sky-800" /> Bagian bersama setelah order dimulai</div>
            <ol className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-4">
              {["Pembagian Job dan DPM", "RO/MAK bila diperlukan", "Validasi dalam antrean bersama", "Pelaksanaan Job dan belanja"].map((step, index) => <li key={step} className="flex items-center gap-2"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background text-xs font-semibold text-foreground">{index + 1}</span>{step}</li>)}
            </ol>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">Nomor order dibuat otomatis saat permohonan dicatat. Nomor kontrak otomatis dari urutan kontrak bersama saat kontrak dicatat.</p>
            <Button className="shrink-0" render={<Link href={retail ? "/dashboard/proyek?inisiasi=retail" : "/dashboard/proyek?inisiasi=proyek"} />}>
              {retail ? "Mulai permohonan Retail" : "Mulai inisiasi Proyek"}<ArrowRight size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
