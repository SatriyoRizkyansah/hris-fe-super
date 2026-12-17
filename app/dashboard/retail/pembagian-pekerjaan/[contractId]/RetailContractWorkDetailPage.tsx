"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, FlaskConical, LoaderCircle, RefreshCw, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RetailRoPlanWorkflow } from "@/components/retail/RetailRoPlanWorkflow";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;

function unwrap(value: unknown): any {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (current.data && typeof current.data === "object" && !Array.isArray(current.data)) current = current.data;
    else break;
  }
  return current ?? {};
}

function dateLabel(value: unknown) {
  if (!value) return "Belum diatur";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum diatur" : date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

const distributionLabels: Record<string, string> = {
  BELUM_DIBAGI: "Belum dibagi",
  BELUM_HABIS: "Belum habis dibagi",
  LEBIH_DIBAGI: "Melebihi nilai kontrak",
  HABIS_DIBAGI: "Nilai kontrak habis dibagi",
};

export default function RetailContractWorkDetailPage({ contractId }: { contractId: string }) {
  const router = useRouter();
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLocaleLowerCase("id-ID");
  const [contract, setContract] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await requestHrisApi(`/api/retail/pembagian-pekerjaan/${encodeURIComponent(contractId)}`);
      const nextContract = unwrap(response);
      setContract(nextContract);
      const retailJobId = nextContract?.retail_job?.id;
      if (retailJobId) router.replace(`/dashboard/proyek/${encodeURIComponent(String(retailJobId))}`);
    } catch (cause) {
      setContract(null);
      setError(apiErrorMessage(cause, "Rincian pembagian kontrak Retail belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, [contractId, router]);

  useEffect(() => { void load(); }, [load]);

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;

  const job = contract?.retail_job as Row | undefined;
  const allocations: Row[] = Array.isArray(job?.alokasi_dpm_list) ? job.alokasi_dpm_list : [];
  const totalValue = Number(contract?.nilai_kontrak_idr ?? 0);
  const dividedValue = Number(contract?.nilai_sudah_dibagi ?? 0);
  const remainingValue = Number(contract?.sisa_nilai_kontrak ?? 0);

  return <section className="hris-page space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/dashboard/retail/pembagian-pekerjaan" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft size={16} /> Kembali ke pembagian Job Retail</Link>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat ulang</Button>
        <Link href="/dashboard/pengujian/distribusi"><Button variant="outline"><FlaskConical size={15} /> Alur pelaksanaan teknis</Button></Link>
        {job?.id && <Link href={`/dashboard/retail/${job.id}`}><Button variant="outline">Lihat proses KJL <ArrowUpRight size={15} /></Button></Link>}
      </div>
    </div>

    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

    {loading && !contract ? <Card><CardContent className="flex items-center justify-center gap-2 !py-14 text-sm text-muted-foreground"><LoaderCircle size={17} className="animate-spin" /> Memuat detail kontrak Retail...</CardContent></Card> : !contract || !job ? <Card><CardContent className="space-y-2 !py-10 text-center"><h1 className="font-semibold">Kontrak Retail tidak ditemukan</h1><p className="text-sm text-muted-foreground">Kontrak mungkin sudah tidak tersedia atau berada di luar kewenangan akun Anda.</p><Link href="/dashboard/retail/pembagian-pekerjaan"><Button variant="outline" className="mt-2">Kembali ke pembagian Job Retail</Button></Link></CardContent></Card> : <>
      <header className="flex flex-wrap items-start justify-between gap-4 !p-6 sm:!p-7">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><BriefcaseBusiness size={20} /></span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Retail · Pembagian Job</p>
            <h1 className="mt-1 text-2xl font-bold">{contract.nama_kontrak ?? job.nama_pekerjaan ?? "Rincian Pembagian Job"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{contract.id_kontrak} · {contract.nomor_kontrak ?? "Nomor kontrak belum dicatat"} · {contract.nama_pelanggan_snapshot ?? job.nama_pelanggan ?? "Klien belum dicatat"}</p>
          </div>
        </div>
        <StatusBadge status={contract.status_pembagian === "HABIS_DIBAGI" ? "ok" : contract.status_pembagian === "LEBIH_DIBAGI" ? "danger" : "warn"}>{distributionLabels[String(contract.status_pembagian)] ?? "Belum dibagi"}</StatusBadge>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Klien", value: contract.nama_pelanggan_snapshot ?? job.nama_pelanggan ?? "Belum tercatat", hint: "Pemilik kontrak Retail", icon: BriefcaseBusiness },
          { label: "Nilai kontrak", value: formatRupiah(totalValue), hint: `${dateLabel(contract.tanggal_mulai)} – ${dateLabel(contract.tanggal_selesai)}`, icon: Wallet },
          { label: "Nilai dibagi", value: formatRupiah(dividedValue), hint: `${contract.jumlah_job ?? allocations.length} Job tercatat`, icon: BriefcaseBusiness },
          { label: "Sisa untuk dibagi", value: formatRupiah(remainingValue), hint: "Alokasi Job harus menghabiskan nilai kontrak", icon: Wallet },
        ].map(({ label, value, hint, icon: Icon }) => <Card key={label}><CardContent className="flex min-h-[104px] items-center justify-between gap-3 !p-4 sm:!p-5"><div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-1 break-words text-base font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></div><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"><Icon size={17} /></span></CardContent></Card>)}
      </div>

      <Card>
        <CardContent className="!space-y-4 !p-5 sm:!p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Job di dalam kontrak</h2><p className="mt-1 text-sm text-muted-foreground">Setiap Job menangani rincian analisis/pengujian tertentu. DPM pemiliknya menyusun RO/MAK untuk bagiannya.</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{allocations.length} Job</span></div>
          {allocations.length ? <div className="divide-y rounded-xl border">{allocations.map((allocation) => {
            const lines: Row[] = Array.isArray(allocation.rincian_layanan) ? allocation.rincian_layanan : [];
            const ros: Row[] = Array.isArray(allocation.ro_list) ? allocation.ro_list : [];
            const submitted = Boolean(allocation.ro_diajukan_pada);
            return <article key={String(allocation.id)} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(13rem,0.55fr)_auto] lg:items-start">
              <div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{allocation.nomor_job} · {allocation.program ?? "BU"}</p><h3 className="mt-1 font-semibold">{allocation.nama_job}</h3><p className="mt-1 text-xs text-muted-foreground">{dateLabel(allocation.tanggal_mulai)} s.d. {dateLabel(allocation.tanggal_selesai)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{lines.length ? lines.map((line) => <span key={String(line.id)} className="rounded-md bg-sky-50 px-2.5 py-1.5 text-xs text-sky-900">{line.nama_layanan}{line.perconto?.nomor_perconto ? ` · ${line.perconto.nomor_perconto}` : line.id_sampel ? ` · ${line.id_sampel}` : ""}</span>) : <span className="text-xs text-amber-800">Analisis/pengujian belum dialokasikan</span>}</div>
              </div>
              <div className="space-y-1 text-sm"><p className="font-medium">{allocation.unit_kerja?.kode_dpm ?? allocation.unit_kerja?.kode_unit} · {allocation.unit_kerja?.nama_unit}</p><p className="text-xs text-muted-foreground">{ros.length} RO/MAK · {submitted ? "DPM sudah mengirim" : "Menunggu isian DPM"}</p></div>
              <div className="text-left lg:text-right"><p className="font-semibold tabular-nums">{formatRupiah(Number(allocation.nilai_alokasi ?? 0))}</p><p className="text-xs text-muted-foreground">nilai pekerjaan</p></div>
            </article>;
          })}</div> : <div className="rounded-xl border border-dashed px-4 py-7 text-center"><p className="font-medium">Belum ada Job di kontrak ini</p><p className="mt-1 text-sm text-muted-foreground">Mulai pembagian di bagian bawah untuk membuat Job pertama.</p></div>}
        </CardContent>
      </Card>

      <RetailRoPlanWorkflow jobId={String(job.id)} jobStatus={String(job.status_validasi_teknis ?? "")} contractId={String(contract.id)} role={role} onChanged={() => void load()} />
    </>}
  </section>;
}
