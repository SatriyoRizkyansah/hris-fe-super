"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness, FileText, LoaderCircle, RefreshCw, Search, Split, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type LoadState = { rows: Row[]; total: number };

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

const statusLabel: Record<string, string> = {
  BELUM_DIBAGI: "Belum dibagi",
  BELUM_HABIS: "Belum habis dibagi",
  LEBIH_DIBAGI: "Melebihi nilai kontrak",
  HABIS_DIBAGI: "Nilai kontrak habis dibagi",
};

export default function RetailContractWorkPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLocaleLowerCase("id-ID");
  const allowed = ["superadmin", "koordinator", "subkoor", "pilt_cs", "pju_admin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(role);
  const [data, setData] = useState<LoadState>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"SEMUA" | "BELUM_DIBAGI" | "SUDAH_DIBAGI">("BELUM_DIBAGI");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    if (!allowed) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: "1", limit: "1000" });
      const response = await requestHrisApi(`/api/retail/pembagian-pekerjaan?${params.toString()}`);
      const result = unwrap(response);
      const rows = Array.isArray(result.data) ? result.data : Array.isArray(result.list) ? result.list : [];
      setData({ rows, total: Number(result.pagination?.total_datas ?? rows.length) });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Daftar kontrak Retail belum dapat dimuat."));
      setData({ rows: [], total: 0 });
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => { void load(); }, [load]);

  const visibleRows = useMemo(() => data.rows.filter((row) => {
    const matchesStatus = filter === "SEMUA"
      || (filter === "SUDAH_DIBAGI" ? row.status_pembagian === "HABIS_DIBAGI" : row.status_pembagian !== "HABIS_DIBAGI");
    if (!matchesStatus) return false;
    const term = search.trim().toLocaleLowerCase("id-ID");
    if (!term) return true;
    const job = row.retail_job ?? {};
    const childJobs = Array.isArray(job.alokasi_dpm_list) ? job.alokasi_dpm_list : [];
    return [row.id_kontrak, row.nomor_kontrak, row.nama_kontrak, row.nama_pelanggan_snapshot, job.nomor_job, job.nama_pekerjaan, job.nama_pelanggan, ...childJobs.flatMap((child: Row) => [child.nomor_job, child.nama_job])]
      .some((value) => String(value ?? "").toLocaleLowerCase("id-ID").includes(term));
  }), [data.rows, filter, search]);

  const totalValue = data.rows.reduce((sum, row) => sum + Number(row.nilai_kontrak_idr ?? 0), 0);
  const allocatedValue = data.rows.reduce((sum, row) => sum + Number(row.nilai_sudah_dibagi ?? 0), 0);
  const remainingValue = data.rows.reduce((sum, row) => sum + Number(row.sisa_nilai_kontrak ?? 0), 0);
  const pendingCount = data.rows.filter((row) => row.status_pembagian !== "HABIS_DIBAGI").length;
  const completeCount = data.rows.filter((row) => row.status_pembagian === "HABIS_DIBAGI").length;

  const columns = [
    {
      key: "contract",
      header: "KONTRAK / KLIEN",
      className: "min-w-[17rem]",
      render: (row: Row) => <div><p className="font-semibold">{row.id_kontrak} · {row.nomor_kontrak ?? "Nomor kontrak belum dicatat"}</p><p className="mt-1 text-sm">{row.nama_kontrak}</p><p className="mt-1 text-xs text-muted-foreground">{row.nama_pelanggan_snapshot ?? row.retail_job?.nama_pelanggan ?? "Klien belum dicatat"}</p></div>,
    },
    {
      key: "period",
      header: "MASA KONTRAK",
      className: "min-w-[11rem]",
      render: (row: Row) => <div className="text-sm"><p>{dateLabel(row.tanggal_mulai)}</p><p className="text-xs text-muted-foreground">s.d. {dateLabel(row.tanggal_selesai)}</p></div>,
    },
    {
      key: "nilai_kontrak_idr",
      header: "NILAI KONTRAK",
      className: "min-w-[12rem] whitespace-nowrap",
      render: (row: Row) => <span className="font-semibold tabular-nums">{formatRupiah(Number(row.nilai_kontrak_idr ?? 0))}</span>,
    },
    {
      key: "distribution",
      header: "SUDAH DIBAGI / SISA",
      className: "min-w-[15rem]",
      render: (row: Row) => {
        const total = Number(row.nilai_kontrak_idr ?? 0);
        const divided = Number(row.nilai_sudah_dibagi ?? 0);
        const percent = total > 0 ? Math.min(100, (divided / total) * 100) : 0;
        return <div><div className="flex justify-between gap-2 text-xs"><span>{formatRupiah(divided)} dibagi</span><span className="text-muted-foreground">{Math.round(percent)}%</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${percent}%` }} /></div><p className="mt-1.5 text-xs text-amber-800">Sisa {formatRupiah(Number(row.sisa_nilai_kontrak ?? 0))}</p></div>;
      },
    },
    {
      key: "status_pembagian",
      header: "STATUS",
      className: "min-w-[12rem]",
      render: (row: Row) => <div><StatusBadge status={row.status_pembagian === "HABIS_DIBAGI" ? "ok" : row.status_pembagian === "LEBIH_DIBAGI" ? "danger" : row.status_pembagian === "BELUM_HABIS" ? "warn" : "neutral"}>{statusLabel[String(row.status_pembagian)] ?? "Belum dibagi"}</StatusBadge><p className="mt-1.5 text-xs text-muted-foreground">{row.jumlah_job ?? 0} Job · {row.analisis_sudah_dibagi ?? 0}/{row.jumlah_analisis ?? 0} analisis · {row.jumlah_ro ?? 0} RO</p></div>,
    },
    {
      key: "actions",
      header: "AKSI",
      className: "min-w-[10rem]",
      render: (row: Row) => <Button size="sm" variant="outline" disabled={!row.retail_job?.id} render={<Link href={`/dashboard/retail/pembagian-pekerjaan/${encodeURIComponent(String(row.id))}`} />}><Split size={14} /> {row.status_pembagian === "HABIS_DIBAGI" || !["superadmin", "koordinator", "subkoor"].includes(role) ? "Lihat pekerjaan" : "Bagi pekerjaan"}</Button>,
    },
  ];

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!allowed) return <Alert variant="destructive" className="m-6"><AlertDescription>Halaman ini tersedia untuk Superadmin, DPM, PILT, PJU Admin, dan validator RO.</AlertDescription></Alert>;

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div className="flex min-w-0 items-start gap-3"><span className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><BriefcaseBusiness size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Retail · Pembagian pekerjaan</p><h1 className="mt-1 text-2xl font-bold">Bagi nilai kontrak ke beberapa Job</h1><p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Pilih kontrak sebagai acuan. Buat beberapa Job di bawah kontrak itu, tetapkan nama dan DPM pelaksana, lalu bagi nilai kontrak sampai tepat habis. Rencana RO/MAK disusun per Job.</p></div></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat ulang</Button><Link href="/dashboard/retail"><Button variant="outline"><ArrowUpRight size={15} /> Order Retail</Button></Link></div>
    </header>

    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Kontrak Retail", value: data.total, hint: "KJL disetujui dan kontrak tercatat", icon: FileText },
        { label: "Perlu dibagi", value: pendingCount, hint: "Nilai masih tersisa atau belum dimulai", icon: Split },
        { label: "Nilai kontrak", value: formatRupiah(totalValue), hint: `${data.rows.reduce((sum, row) => sum + Number(row.jumlah_job ?? 0), 0)} Job sudah dicatat`, icon: Wallet },
        { label: "Nilai tersisa", value: formatRupiah(remainingValue), hint: `${formatRupiah(allocatedValue)} sudah dibagi`, icon: BriefcaseBusiness },
      ].map(({ label, value, hint, icon: Icon }) => <Card key={label}><CardContent className="flex min-h-[106px] items-center justify-between gap-3 !p-4 sm:!p-5"><div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-1 break-words text-lg font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></div><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><Icon size={18} /></span></CardContent></Card>)}
    </div>

    <Card>
      <CardContent className="!space-y-4 !p-5 sm:!p-6">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-semibold">Daftar kontrak untuk pembagian Job</h2><p className="mt-1 text-sm text-muted-foreground">Nilai pembagian mengacu pada nilai kontrak tersimpan, bukan nilai dari satu Job atau satu DPM.</p></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><Search size={14} /> Cari nomor, nama kontrak, atau klien lewat kolom tabel</div></div>
        <div role="tablist" aria-label="Filter status pembagian" className="flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-1">
          {([["BELUM_DIBAGI", `Belum habis dibagi · ${pendingCount}`], ["SUDAH_DIBAGI", `Sudah habis dibagi · ${completeCount}`], ["SEMUA", `Semua · ${data.total}`]] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${filter === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>)}
        </div>
        {loading && !data.rows.length ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><LoaderCircle size={16} className="animate-spin" /> Memuat kontrak Retail...</div> : <DataTable
          rows={visibleRows}
          rowKey={(row) => String(row.id)}
          remoteSearch
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari nomor kontrak, nama, klien, atau Job..."
          emptyMessage={filter === "SUDAH_DIBAGI" ? "Belum ada kontrak dengan seluruh nilainya dibagi ke Job." : "Belum ada kontrak Retail yang siap dibagi. Kontrak muncul setelah KJL disetujui dan kontrak dicatat."}
          tableClassName="min-w-[75rem]"
          columns={columns}
        />}
        <p className="text-xs leading-relaxed text-muted-foreground">Pembagian yang disimpan sebagai draft dapat diperbaiki. Setelah dikirim ke validasi RO, pembagian terkunci sampai dikembalikan oleh validator.</p>
      </CardContent>
    </Card>


  </section>;
}
