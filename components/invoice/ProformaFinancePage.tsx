"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, ClipboardCheck, FileText, ReceiptText } from "lucide-react";
import { InvoiceCheckpointQueue } from "@/components/invoice/InvoiceCheckpointQueue";
import { InvoiceRequestBillingQueue } from "@/components/invoice/InvoiceRequestBillingQueue";
import { RetailInvoiceRequestBillingQueue } from "@/components/invoice/RetailInvoiceRequestBillingQueue";
import { RentalInvoiceRequestBillingQueue } from "@/components/invoice/RentalInvoiceRequestBillingQueue";
import { useCurrentUser } from "@/lib/api/hooks";

type View = "billing" | "penguji" | "penyewaan" | "validasi";
const pageCopy: Record<View, { eyebrow: string; title: string; description: string }> = {
  billing: {
    eyebrow: "PENDAPATAN & PENAGIHAN",
    title: "Proforma & Tagihan",
    description: "Billing menyiapkan draft proforma dan memeriksa kelengkapan setelah pelanggan menyetujuinya. Gunakan tab untuk memilih sumber tagihan.",
  },
  penguji: {
    eyebrow: "PENDAPATAN & PENAGIHAN",
    title: "Draft Proforma & Penerbitan Invoice",
    description: "Penguji memeriksa draft proforma, lalu menerbitkan invoice setelah seluruh persetujuan, konfirmasi pelanggan, dan pencatatan pajak selesai.",
  },
  penyewaan: {
    eyebrow: "PENDAPATAN PENYEWAAN",
    title: "Tagihan Penyewaan",
    description: "Kelola draft proforma atau penerbitan invoice penyewaan sesuai kewenangan role. Validasi berikutnya tetap tercatat pada antrean keuangan.",
  },
  validasi: {
    eyebrow: "ANTREAN KEUANGAN",
    title: "Validasi Proforma & Invoice",
    description: "Periksa tahapan sesuai role Anda, dari validasi draft proforma hingga verifikasi penerimaan oleh PJU Admin dan Manager Operasional. Nilai, pajak, dokumen, dan riwayat tersedia di Detail.",
  },
};

function PageTab({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-pressed={active} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors ${active ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>{children}</button>;
}

export function ProformaFinancePage({ view }: { view: View }) {
  const currentUser = useCurrentUser();
  const role = currentUser.data?.role?.toLowerCase() ?? "";
  const isSuperadmin = role === "superadmin";
  const [billingSource, setBillingSource] = useState<"proyek" | "retail">("proyek");
  const [pengujiTab, setPengujiTab] = useState<"draft" | "invoice">("draft");
  const [pengujiSource, setPengujiSource] = useState<"proyek" | "retail">("proyek");
  const [rentalMode, setRentalMode] = useState<"billing" | "penguji">(role === "keu_penguji" ? "penguji" : "billing");
  const copy = pageCopy[view];
  useEffect(() => {
    if (role === "keu_penguji") setRentalMode("penguji");
  }, [role]);

  return <main className="mx-auto w-full max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
    <header className="rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">{copy.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">{copy.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{copy.description}</p>
        </div>
        {view !== "validasi" && <Link href="/dashboard/faktur-pajak" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><ReceiptText size={16} /> Faktur Pajak <ArrowUpRight size={14} /></Link>}
      </div>
      {view === "penguji" && <div className="mt-4 grid gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-sm text-sky-950 sm:grid-cols-3">
        <p><strong>Draft:</strong> Penguji → Subkoor Keuangan → Kabag/VIP.</p>
        <p><strong>Sebelum invoice:</strong> PJU Admin mengonfirmasi pelanggan, Billing memeriksa dokumen, lalu Faktur Pajak dicatat.</p>
        <p><strong>Invoice:</strong> Penguji menerbitkan; Subkoor → Kabag/VIP → Bendahara Penerimaan memvalidasi.</p>
      </div>}
    </header>

    {view === "billing" && <>
      <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-white p-1.5 shadow-sm" role="tablist" aria-label="Sumber proforma">
        <PageTab active={billingSource === "proyek"} onClick={() => setBillingSource("proyek")}><FileText size={15} /> Proyek</PageTab>
        <PageTab active={billingSource === "retail"} onClick={() => setBillingSource("retail")}><ClipboardCheck size={15} /> Retail</PageTab>
      </div>
      {billingSource === "proyek" ? <InvoiceRequestBillingQueue mode="billing" /> : <RetailInvoiceRequestBillingQueue mode="billing" />}
    </>}

    {view === "penguji" && <>
      <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-white p-1.5 shadow-sm" role="tablist" aria-label="Tugas Penguji">
        <PageTab active={pengujiTab === "draft"} onClick={() => setPengujiTab("draft")}><ClipboardCheck size={15} /> Validasi draft proforma</PageTab>
        <PageTab active={pengujiTab === "invoice"} onClick={() => setPengujiTab("invoice")}><FileText size={15} /> Penerbitan invoice</PageTab>
      </div>
      {pengujiTab === "draft" ? <InvoiceCheckpointQueue stageFilter={["PROFORMA_PENGUJI"]} title="Validasi draft proforma · Penguji" description="Periksa kesesuaian nilai dan hitungan pajak draft. Setelah disetujui, draft diteruskan ke Subkoordinator Keuangan lalu Kepala Bagian Umum/VIP." /> : <>
        <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-white p-1.5 shadow-sm" role="tablist" aria-label="Sumber invoice">
          <PageTab active={pengujiSource === "proyek"} onClick={() => setPengujiSource("proyek")}><FileText size={15} /> Proyek</PageTab>
          <PageTab active={pengujiSource === "retail"} onClick={() => setPengujiSource("retail")}><ClipboardCheck size={15} /> Retail</PageTab>
        </div>
        {pengujiSource === "proyek" ? <InvoiceRequestBillingQueue mode="penguji" /> : <RetailInvoiceRequestBillingQueue mode="penguji" />}
      </>}
    </>}

    {view === "penyewaan" && <>
      {(isSuperadmin || role === "keu_penguji") && <div className="flex flex-wrap items-center gap-1 rounded-xl border bg-white p-1.5 shadow-sm" role="tablist" aria-label="Tugas tagihan penyewaan">
        {isSuperadmin && <PageTab active={rentalMode === "billing"} onClick={() => setRentalMode("billing")}><Building2 size={15} /> Billing · Draft proforma</PageTab>}
        <PageTab active={rentalMode === "penguji"} onClick={() => setRentalMode("penguji")}><FileText size={15} /> Penguji · Terbitkan invoice</PageTab>
      </div>}
      <RentalInvoiceRequestBillingQueue mode={rentalMode} />
    </>}

    {view === "validasi" && <InvoiceCheckpointQueue
      stageFilter={["PROFORMA_PENGUJI", "PROFORMA_SUBKOOR", "PROFORMA_VIP", "PROFORMA_PJU", "DOKUMEN_PNBP", "INVOICE_SUBKOOR", "INVOICE_VIP", "INVOICE_BENDAHARA", "PEMBAYARAN_PJU", "PEMBAYARAN_MO"]}
      initialStatusFilter="MENUNGGU"
      title="Antrean validasi proforma & invoice"
      description="Antrean menampilkan tugas sesuai role aktif, dari draft proforma, pemeriksaan dokumen, validasi invoice, sampai verifikasi pembayaran. Item yang perlu tindakan muncul lebih dahulu; riwayat yang selesai tetap dapat dilihat."
    />}
  </main>;
}
