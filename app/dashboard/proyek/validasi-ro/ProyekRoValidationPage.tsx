"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ClipboardCheck, Eye, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RetailRoValidationDecisionModal, type RoValidationDecision } from "@/components/retail/RetailRoValidationDecisionModal";
import { useCurrentUser } from "@/lib/api/hooks";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type QueueData = { rows: Row[]; total: number; totalPages: number };

const stageLabels: Record<string, string> = {
  MENUNGGU_VALIDASI_LAYANAN: "Verifikator RO Teknis",
  MENUNGGU_VALIDASI_UMUM: "Kepala Bagian Umum",
  MENUNGGU_VALIDASI_PIMPINAN: "Pimpinan",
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

function stageName(value: string) {
  return value.replace("MENUNGGU_VALIDASI_", "").replaceAll("_", " ");
}

function displayDate(value: unknown) {
  if (!value) return "Belum dicatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long", timeStyle: "short" });
}

function roleLabel(role: string) {
  return ({
    superadmin: "Superadmin · semua tahap",
    ro_verifikator_teknis: "Verifikator RO Teknis",
    kepala_bagian_umum: "Kepala Bagian Umum",
    pimpinan: "Pimpinan",
  } as Record<string, string>)[role] ?? "Role tidak berwenang";
}

export default function ProyekRoValidationPage() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLocaleLowerCase("id-ID");
  const canReview = ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"].includes(role);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("SEMUA");
  const [sourceReady, setSourceReady] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [queue, setQueue] = useState<QueueData>({ rows: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<Row | null>(null);
  const [validationTarget, setValidationTarget] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const requestedSource = new URLSearchParams(window.location.search).get("sumber")?.toUpperCase();
    if (requestedSource === "PROYEK" || requestedSource === "RETAIL") setSource(requestedSource);
    setSourceReady(true);
  }, []);

  const load = useCallback(async () => {
    if (!canReview || !sourceReady) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize), sumber: source });
      if (search.trim()) params.set("query", search.trim());
      const data = unwrap(await requestHrisApi(`/api/proyek-ro/antrean-validasi?${params.toString()}`));
      const rows = Array.isArray(data.data) ? data.data : [];
      const pagination = data.pagination ?? {};
      setQueue({ rows, total: Number(pagination.total_datas ?? rows.length), totalPages: Math.max(1, Number(pagination.total_pages ?? 1)) });
    } catch (cause) {
      setError(apiErrorMessage(cause, "Antrean validasi RO belum dapat dimuat."));
      setQueue({ rows: [], total: 0, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [canReview, page, pageSize, search, source, sourceReady]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function decide(decision: RoValidationDecision, note: string) {
    if (!validationTarget) return;
    const approved = decision === "SETUJUI";
    setSaving(true);
    setError("");
    try {
      await requestHrisApi(`/api/proyek-ro/${validationTarget.sumber}/${validationTarget.id}/validasi/${stageName(String(validationTarget.status)).replaceAll(" ", "")}`, {
        method: "POST",
        body: JSON.stringify({ disetujui: approved, minta_revisi: decision === "REVISI", catatan: note || undefined }),
      });
      setNotice(approved ? "Rencana RO disetujui. Proses berlanjut ke tahap berikutnya." : decision === "REVISI" ? "Rencana RO dikembalikan kepada DPM untuk diperbaiki." : "Rencana RO ditolak.");
      setValidationTarget(null);
      await load();
    } catch (cause) {
      setError(apiErrorMessage(cause, "Keputusan validasi belum berhasil disimpan."));
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: "work",
      header: "PROYEK / KJL DAN KLIEN",
      className: "min-w-[18rem]",
      render: (row: Row) => <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.sumber === "RETAIL" ? "bg-cyan-50 text-cyan-800" : "bg-violet-50 text-violet-800"}`}>{row.sumber === "RETAIL" ? "Retail · KJL" : "Proyek"}</span>
          <span className="text-xs text-muted-foreground">No. order · {row.nomor_referensi || "belum dicatat"}</span>
        </div>
        <p className="mt-1 font-semibold">{row.nama}</p>
        {row.sumber === "RETAIL" && row.nomor_job_order ? <p className="mt-1 text-xs text-muted-foreground">Nomor Job Retail · {row.nomor_job_order}</p> : null}
        <p className="mt-1 text-xs text-muted-foreground">{row.klien ?? "Klien belum dicatat"} · Kontrak {row.kontrak?.nomor_kontrak ?? row.kontrak?.id_kontrak ?? "belum dicatat"}</p>
      </div>,
    },
    {
      key: "allocation",
      header: "PEMBAGIAN JOB / RO",
      className: "min-w-[12rem]",
      render: (row: Row) => <div><p className="font-medium">{row.jumlah_job} Job · {row.jumlah_dpm} DPM</p><p className="mt-1 text-xs text-muted-foreground">{row.jumlah_ro} RO direncanakan</p><p className="mt-1 text-xs font-medium tabular-nums">Pagu RO {formatRupiah(row.total_pagu_ro)}</p></div>,
    },
    {
      key: "margin",
      header: "NILAI / MARGIN INDIKATIF",
      className: "min-w-[13rem]",
      render: (row: Row) => <div><p className="font-semibold tabular-nums">{formatRupiah(row.nilai_kontrak)}</p><p className={`mt-1 text-xs font-medium tabular-nums ${Number(row.margin_indikatif) < 0 ? "text-rose-700" : "text-emerald-700"}`}>Margin {formatRupiah(row.margin_indikatif)}</p></div>,
    },
    {
      key: "stage",
      header: "MENUNGGU ROLE",
      className: "min-w-[13rem]",
      render: (row: Row) => <StatusBadge status="warn">{stageLabels[String(row.status)] ?? "Status validasi"}</StatusBadge>,
    },
    {
      key: "actions",
      header: "AKSI",
      className: "min-w-[12rem] text-right",
      render: (row: Row) => <div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => setDetail(row)}><Eye size={14} /> Detail</Button><Button size="sm" onClick={() => { setValidationTarget(row); setError(""); }}><ClipboardCheck size={14} /> Validasi paket</Button></div>,
    },
  ];

  return <main className="space-y-6 pb-8">
    <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-sky-50 p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-800"><ShieldCheck size={17} /> Operasional · Proyek &amp; RO</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Validasi rencana RO</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Satu baris mewakili satu proyek atau satu order KJL. Validasi Retail mencakup seluruh split Job dan RO/MAK pada order tersebut, bukan per RO.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>{loading ? <LoaderCircle className="animate-spin" /> : <RefreshCw />} Muat ulang</Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Pengajuan sesuai filter</p><p className="mt-1 text-2xl font-semibold tabular-nums">{loading ? "—" : queue.total}</p><p className="mt-1 text-xs text-muted-foreground">Paket RO menunggu keputusan</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Role Anda</p><p className="mt-1 text-base font-semibold">{roleLabel(role)}</p><p className="mt-1 text-xs text-muted-foreground">Validasi berjalan berurutan</p></div>
        <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Setelah disetujui Pimpinan</p><p className="mt-1 text-base font-semibold">RO aktif untuk SLIP</p><p className="mt-1 text-xs text-muted-foreground">Retail tidak memerlukan tahap notulen.</p></div>
      </div>
    </header>

    {!user.isLoading && !canReview ? <Alert variant="destructive"><ShieldCheck /><AlertDescription>Halaman ini tersedia untuk Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan, dan Superadmin.</AlertDescription></Alert> : null}
    {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
    {notice ? <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900"><Check /><AlertDescription>{notice}</AlertDescription></Alert> : null}

    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div><CardTitle>Daftar yang menunggu pemeriksaan</CardTitle><CardDescription className="mt-1">Setiap keputusan mencakup satu pengajuan utuh: semua Job split, DPM, dan RO/MAK dalam proyek atau order KJL yang sama. Order lain tetap tampil sebagai pengajuan terpisah.</CardDescription></div>
      </CardHeader>
      <CardContent className="space-y-4 p-5">
        {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat antrean gabungan…</div> : null}
        {!loading && error ? <EmptyData label="Antrean validasi belum tersedia." action={<Button variant="outline" size="sm" onClick={() => void load()}>Coba lagi</Button>} /> : null}
        {!loading && !error && canReview ? <DataTable<Row>
          rows={queue.rows}
          rowKey={(row) => `${row.sumber}:${row.id}`}
          columns={columns}
          remoteSearch
          searchValue={search}
          onSearchChange={(value) => { setSearch(value); setPage(1); }}
          searchPlaceholder="Cari proyek, KJL, Job, klien, atau kontrak"
          filters={[{ field: "sumber", label: "Sumber pengajuan", options: [
            { label: "Proyek", value: "PROYEK" },
            { label: "Retail · KJL", value: "RETAIL" },
          ] }]}
          filterValues={{ sumber: source === "SEMUA" ? "__all" : source }}
          onFilterChange={(_field, value) => { setSource(value === "__all" ? "SEMUA" : value); setPage(1); }}
          emptyMessage="Tidak ada paket RO yang menunggu validasi Anda."
          tableClassName="min-w-[78rem]"
          pagination={{ page, pageSize, total: queue.total, totalPages: queue.totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
        /> : null}
      </CardContent>
    </Card>

    <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={`Rincian rencana RO · ${detail?.nomor_referensi || "nomor order belum dicatat"}`} description="Ringkasan kontrak, pembagian Job, DPM, MAK, dan pagu RO." size="xl" bodyClassName="space-y-4">
      {detail ? <>
        <ModalSection title={detail.sumber === "RETAIL" ? "Permohonan/KJL dan kontrak Retail" : "Proyek dan kontrak"}>
          <ModalDetailGrid>
            <ModalDetailItem label="Nomor order PILT" value={detail.nomor_referensi} />
            {detail.sumber === "RETAIL" && <ModalDetailItem label="Nomor Job Retail" value={detail.nomor_job_order} />}
            <ModalDetailItem label="Nama pekerjaan" value={detail.nama} />
            <ModalDetailItem label="Klien" value={detail.klien} />
            <ModalDetailItem label="Nomor kontrak" value={detail.kontrak?.nomor_kontrak ?? detail.kontrak?.id_kontrak} />
            <ModalDetailItem label="Nilai kontrak" value={formatRupiah(detail.nilai_kontrak)} />
            <ModalDetailItem label="Diajukan" value={displayDate(detail.diajukan_pada)} />
            <ModalDetailItem label="Menunggu role" value={stageLabels[String(detail.status)]} />
            <ModalDetailItem label="Tahap notulen" value={detail.sumber === "RETAIL" ? "Tidak berlaku untuk Retail" : "Setelah validasi teknis"} />
          </ModalDetailGrid>
        </ModalSection>
        <ModalSection title="Pembagian Job, DPM, MAK, dan RO">
          {detail.jobs?.length ? <div className="space-y-3">{detail.jobs.map((job: Row) => <article key={job.id} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{job.nomor_job} · {job.nama_job}</p><p className="mt-1 text-sm text-muted-foreground">{job.unit?.kode_dpm ?? "DPM"} · {job.unit?.nama_unit ?? "Unit belum dipetakan"} · Nilai Job {formatRupiah(job.nilai_alokasi)}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{job.ro_list?.length ?? 0} RO</span></div>
            {job.rincian_layanan?.length ? <p className="mt-2 text-xs text-muted-foreground">Lingkup: {job.rincian_layanan.map((item: Row) => item.nama_layanan).join(", ")}</p> : null}
            {job.ro_list?.length ? <div className="mt-3 divide-y rounded-lg border">{job.ro_list.map((ro: Row) => <div key={ro.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"><span>{ro.kode_ro} · {ro.mak?.kode_mak ?? "MAK belum dipilih"} {ro.mak?.nama_mak ? `· ${ro.mak.nama_mak}` : ""}</span><strong className="tabular-nums">{formatRupiah(ro.total_plafon ?? ro.nilai_rencana)}</strong></div>)}</div> : <p className="mt-3 text-sm text-amber-700">Belum ada RO yang tercatat pada Job ini.</p>}
          </article>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Rincian Job belum tersedia.</p>}
        </ModalSection>
        <div className="flex justify-end"><Button onClick={() => { setValidationTarget(detail); setDetail(null); }}><ClipboardCheck size={15} /> Validasi</Button></div>
      </> : null}
    </Modal>

    <RetailRoValidationDecisionModal
      open={Boolean(validationTarget)}
      onClose={() => !saving && setValidationTarget(null)}
      target={validationTarget ? {
        id: String(validationTarget.id),
        name: String(validationTarget.nama ?? "Proyek / KJL"),
        reference: String(validationTarget.nomor_referensi ?? "Order PILT"),
        status: String(validationTarget.status ?? ""),
        source: validationTarget.sumber,
        scopeSummary: `${validationTarget.jumlah_job ?? 0} Job split · ${validationTarget.jumlah_ro ?? 0} RO/MAK · total pagu ${formatRupiah(validationTarget.total_pagu_ro)}. Satu keputusan berlaku untuk seluruh paket ini.`,
      } : null}
      saving={saving}
      error={error}
      onSubmit={(decision, note) => void decide(decision, note)}
    />
  </main>;
}
