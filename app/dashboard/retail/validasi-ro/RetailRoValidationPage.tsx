"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ClipboardCheck, Eye, LoaderCircle, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RetailRoPlanWorkflow } from "@/components/retail/RetailRoPlanWorkflow";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type QueueData = { rows: Row[]; total: number; totalPages: number };

const stageLabels: Record<string, string> = {
  MENUNGGU_VALIDASI_LAYANAN: "Menunggu Verifikator RO Teknis",
  MENUNGGU_VALIDASI_UMUM: "Menunggu Kepala Bagian Umum",
  MENUNGGU_VALIDASI_PIMPINAN: "Menunggu Pimpinan",
};

function unwrap(value: unknown): any {
  let current: any = value;
  for (let index = 0; index < 6 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current.data)) return current;
    if (current.data && typeof current.data === "object") current = current.data;
    else break;
  }
  return current ?? {};
}

function displayDate(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

function stageRole(role: string) {
  if (role === "superadmin") return "Superadmin";
  if (role === "ro_verifikator_teknis") return "Verifikator RO Teknis";
  if (role === "kepala_bagian_umum") return "Kepala Bagian Umum";
  if (role === "pimpinan") return "Pimpinan";
  return "Role tidak berwenang";
}

export default function RetailRoValidationPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLocaleLowerCase("id-ID");
  const canReview = ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(role);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [queue, setQueue] = useState<QueueData>({ rows: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<Row | null>(null);
  const [validationTarget, setValidationTarget] = useState<Row | null>(null);

  const load = useCallback(async () => {
    if (!canReview) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search.trim()) params.set("query", search.trim());
      const response = await requestHrisApi(`/api/retail/antrean-validasi-ro?${params.toString()}`);
      const data = unwrap(response);
      const resultRows = Array.isArray(data.data) ? data.data : Array.isArray(data.list) ? data.list : [];
      const pagination = data.pagination ?? {};
      setQueue({ rows: resultRows, total: Number(pagination.total_datas ?? resultRows.length), totalPages: Math.max(1, Number(pagination.total_pages ?? 1)) });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Antrean validasi RO Retail belum dapat dimuat."));
      setQueue({ rows: [], total: 0, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [canReview, page, pageSize, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const columns = [
    {
      key: "job",
      header: "Job Retail",
      className: "min-w-[15rem]",
      render: (row: Row) => <div><p className="font-semibold">{row.nomor_order_pilt ?? row.nomor_job}</p><p className="mt-1 line-clamp-1 text-sm">{row.nama_pekerjaan ?? "Nama pekerjaan belum dicatat"}</p><p className="mt-1 text-xs text-muted-foreground">{row.nama_pelanggan ?? row.client?.nama ?? "Klien belum dicatat"}</p></div>,
    },
    {
      key: "dpm",
      header: "Pembagian DPM / RO",
      className: "min-w-[14rem]",
      render: (row: Row) => <div><p className="font-medium">{row.alokasi_dpm_list?.length ?? 0} DPM</p><p className="mt-1 text-xs text-muted-foreground">{row.alokasi_dpm_list?.reduce((sum: number, item: Row) => sum + (item.ro_list?.length ?? 0), 0) ?? 0} RO direncanakan</p></div>,
    },
    {
      key: "nilai",
      header: "Nilai Job",
      className: "min-w-[10rem] text-right",
      render: (row: Row) => <div className="text-right font-semibold tabular-nums">{formatRupiah(row.nilai_layanan)}</div>,
    },
    {
      key: "status",
      header: "Menunggu validasi role",
      className: "min-w-[13rem]",
      render: (row: Row) => <StatusBadge status="warn">{stageLabels[String(row.status_rencana_ro)] ?? String(row.status_rencana_ro ?? "Status belum dicatat")}</StatusBadge>,
    },
    {
      key: "aksi",
      header: "Aksi",
      className: "min-w-[13rem] text-right",
      render: (row: Row) => <div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => setDetail(row)}><Eye size={14} /> Detail</Button><Button size="sm" onClick={() => setValidationTarget(row)}><ClipboardCheck size={14} /> Validasi</Button></div>,
    },
  ];

  return <main className="space-y-6 pb-8">
    <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-sky-50 p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-800"><ShieldCheck size={17} /> Operasional · Retail</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Validasi rencana RO Retail</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Antrean hanya menampilkan Job yang menunggu role Anda. Periksa pembagian nilai ke DPM, MAK dan pagu RO, serta margin sebelum menyetujui.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>{loading ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang</Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Job sesuai pencarian</p><p className="mt-1 text-2xl font-semibold tabular-nums">{loading ? "—" : queue.total}</p><p className="mt-1 text-xs text-muted-foreground">Antrean validasi RO Retail</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Pemeriksa aktif</p><p className="mt-1 text-base font-semibold">{stageRole(role)}</p><p className="mt-1 text-xs text-muted-foreground">Status antrean mengikuti tahapan berurutan</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Setelah disetujui</p><p className="mt-1 text-base font-semibold">RO aktif untuk SLIP</p><p className="mt-1 text-xs text-muted-foreground">Persetujuan Pimpinan mengaktifkan RO; PBJ tetap berupa pencatatan/referensi.</p></div>
      </div>
    </header>

    {!user.isLoading && !canReview ? <Alert variant="destructive"><ShieldCheck /><AlertDescription>Halaman ini tersedia untuk Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan, dan Superadmin.</AlertDescription></Alert> : null}
    {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Daftar yang menunggu pemeriksaan</CardTitle><CardDescription className="mt-1">Urut dari pengajuan paling lama. Gunakan Detail untuk membaca berkas dan rincian sebelum memvalidasi.</CardDescription></div>
        <div className="relative w-full sm:w-80"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari Job, klien, atau kontrak" aria-label="Cari antrean RO Retail" /></div>
      </CardHeader>
      <CardContent className="space-y-4 p-5">
        {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean RO Retail…</div> : null}
        {!loading && error ? <EmptyData label="Antrean validasi belum tersedia." action={<Button variant="outline" size="sm" onClick={() => void load()}>Coba lagi</Button>} /> : null}
        {!loading && !error && canReview ? <DataTable<Row>
          rows={queue.rows}
          rowKey={(row) => String(row.id)}
          columns={columns}
          hideSearch
          remoteSearch
          searchValue={search}
          emptyMessage="Tidak ada rencana RO Retail yang menunggu validasi Anda."
          tableClassName="min-w-[72rem]"
          pagination={{ page, pageSize, total: queue.total, totalPages: queue.totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
        /> : null}
        {!loading && !error && queue.total > 0 ? <p className="text-xs text-muted-foreground">Halaman ini memuat tahap yang sedang menunggu role aktif. Setelah disetujui, Job berpindah otomatis ke pemeriksa berikutnya.</p> : null}
      </CardContent>
    </Card>

    <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Rincian rencana RO · ${detail?.nomor_job ?? ""}`} description="Periksa ringkasan nilai dan pembagian sebelum menyetujui rencana." size="lg" bodyClassName="space-y-4">
      {detail ? <>
        <ModalSection title="Job dan kontrak Retail">
          <ModalDetailGrid>
            <ModalDetailItem label="KJL" value={`${detail.nomor_order_pilt ?? detail.nomor_job} · ${detail.nama_pekerjaan ?? "Nama belum dicatat"}`} />
            <ModalDetailItem label="Klien" value={detail.nama_pelanggan ?? detail.client?.nama} />
            <ModalDetailItem label="Nilai Job netto" value={formatRupiah(detail.nilai_layanan)} />
            <ModalDetailItem label="Nomor kontrak" value={detail.kontrak?.nomor_kontrak ?? "Belum tercatat"} />
            <ModalDetailItem label="Tanggal pengajuan rencana" value={displayDate(detail.rencana_ro_diajukan_pada)} />
            <ModalDetailItem label="Menunggu role" value={stageLabels[String(detail.status_rencana_ro)] ?? "Status belum tercatat"} />
          </ModalDetailGrid>
        </ModalSection>
        <ModalSection title="Pembagian DPM dan rencana RO/MAK">
          {detail.alokasi_dpm_list?.length ? (
            <div className="space-y-3">
              {detail.alokasi_dpm_list.map((allocation: Row) => (
                <div key={String(allocation.id)} className="rounded-lg border p-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold">{allocation.unit_kerja?.kode_dpm ?? "DPM"} · {allocation.unit_kerja?.nama_unit}</p>
                      <p className="text-xs text-muted-foreground">Bagian nilai Job {formatRupiah(allocation.nilai_alokasi)}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{allocation.ro_list?.length ?? 0} RO</span>
                  </div>
                  <div className="mt-2 divide-y rounded-md bg-muted/20">
                    {allocation.ro_list?.map((ro: Row) => (
                      <div key={String(ro.id)} className="flex flex-wrap justify-between gap-2 px-3 py-2 text-sm">
                        <span>{ro.mak?.kode_mak} · {ro.mak?.nama_mak}</span>
                        <strong className="tabular-nums">{formatRupiah(ro.nilai_rencana)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Rincian pembagian tidak tersedia.</p>
          )}
        </ModalSection>
        <div className="flex flex-wrap justify-between gap-2"><Link href={`/dashboard/retail/${encodeURIComponent(String(detail.id))}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Buka halaman Job <ArrowUpRight size={14} /></Link><Button onClick={() => { setValidationTarget(detail); setDetail(null); }}><ClipboardCheck size={15} /> Lanjutkan ke validasi</Button></div>
      </> : null}
    </Modal>

    <Modal open={Boolean(validationTarget)} onClose={() => setValidationTarget(null)} title={`Validasi rencana RO · ${validationTarget?.nomor_job ?? ""}`} description="Pastikan pembagian Job, pemilik DPM, MAK dan pagu RO sesuai sebelum keputusan disimpan." size="full" bodyClassName="space-y-4" contentClassName="max-w-[min(96vw,90rem)]">
      {validationTarget ? <RetailRoPlanWorkflow jobId={String(validationTarget.id)} jobStatus={String(validationTarget.status_validasi_teknis ?? "")} contractId={validationTarget.kontrak?.id} role={role} validationMode onChanged={() => { setValidationTarget(null); void load(); }} /> : null}
    </Modal>
  </main>;
}
