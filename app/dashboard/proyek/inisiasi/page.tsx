"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, FlaskConical, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";

export default function OrderInitiationPage() {
  return (
    <main className="hris-page mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-sky-800">Operasional · Proyek &amp; RO</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Buat order baru</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Pilih jenis order. Setelah dipilih, sistem menyiapkan nomor order otomatis dan membuka form permohonan KJL atau inisiasi Proyek.
          Nomor order menjadi rujukan bersama; nomor kontrak dan nomor Job tetap dicatat pada tahapnya masing-masing.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="h-full">
          <CardContent className="flex h-full flex-col gap-5 p-6">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-800"><FlaskConical size={23} /></div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Retail · Permohonan &amp; KJL</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Untuk layanan yang memerlukan permohonan/KJL dan persetujuan Ketua Kelompok. Catat klien serta jenis pekerjaan terlebih dahulu; ruang lingkup dan tarif ditetapkan melalui alur KJL.
              </p>
            </div>
            <div className="rounded-xl border border-cyan-100 bg-cyan-50/60 p-4 text-sm leading-relaxed text-cyan-950">
              Retail mengikuti jenis layanan/KJL, bukan hanya nilai kontrak. Umumnya nilainya di bawah Rp50 juta, dibayar lunas di muka, dan tidak memakai termin. Aturan pembayaran mengikuti nilai dan ketentuan kontraknya.
            </div>
            <Button className="mt-auto w-full" render={<Link href="/dashboard/proyek?inisiasi=retail" />}>
              Lanjutkan permohonan Retail <ArrowRight size={16} />
            </Button>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardContent className="flex h-full flex-col gap-5 p-6">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-800"><BriefcaseBusiness size={23} /></div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Proyek / non-Retail</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Untuk pekerjaan non-Retail. PILT mencatat order, lalu data proyek, kontrak, Job, dan RO dilengkapi serta divalidasi pada tahap berikutnya.
              </p>
            </div>
            <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-4 text-sm leading-relaxed text-violet-950">
              Proyek dapat memakai termin. Proyek bernilai sampai Rp50 juta juga dapat mengikuti aturan pembayaran di muka. Job tetap dapat memiliki keluaran teknis seperti LHU, LHS, sertifikat, atau dokumen hasil sesuai jenis pekerjaannya.
            </div>
            <Button className="mt-auto w-full" render={<Link href="/dashboard/proyek?inisiasi=proyek" />}>
              Lanjutkan inisiasi Proyek <ArrowRight size={16} />
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-3 rounded-xl border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
        <Info size={17} className="mt-0.5 shrink-0 text-sky-700" />
        <p>
          Setelah KJL atau data proyek diproses dan kontrak dicatat, pembagian Job dan RO tersedia pada ruang kerja Job &amp; RO. Antrean validasi RO digunakan bersama; tahap notulen hanya berlaku untuk Proyek.
        </p>
      </div>
    </main>
  );
}
