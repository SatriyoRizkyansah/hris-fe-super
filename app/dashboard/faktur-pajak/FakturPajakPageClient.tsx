"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ExternalLink, FileText, LoaderCircle, Pencil, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type TaxStatus = "TERBIT" | "TIDAK_DIPERLUKAN";

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let depth = 0; depth < 6 && current && typeof current === "object"; depth += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function documentUrl(path: string) {
  const normalized = path.replace(/^\/+/, "").replace(/^uploads\//, "").replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function dateLabel(value: unknown) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function FakturPajakPageClient() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("BELUM_DICATAT");
  const [sourceFilter, setSourceFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Row | null>(null);
  const [taxStatus, setTaxStatus] = useState<TaxStatus>("TERBIT");
  const [taxDate, setTaxDate] = useState("");
  const [nsfp, setNsfp] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setRows(rowsOf(await requestHrisApi("/api/keuangan/faktur-pajak")));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Daftar Faktur Pajak tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visibleRows = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("id-ID");
    return rows.filter((row) => {
      if (statusFilter !== "SEMUA" && row.status_faktur_pajak !== statusFilter) return false;
      if (sourceFilter !== "SEMUA" && row.jenis !== sourceFilter) return false;
      if (!keyword) return true;
      return [row.nomor_invoice, row.nomor_proforma, row.nomor_kontrak, row.nama_kontrak, row.nama_klien, row.nama_proyek, row.nomor_job, row.nsfp]
        .some((value) => String(value ?? "").toLocaleLowerCase("id-ID").includes(keyword));
    });
  }, [rows, search, statusFilter, sourceFilter]);
  const pageRows = visibleRows.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(visibleRows.length / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pendingCount = rows.filter((row) => row.status_faktur_pajak === "BELUM_DICATAT").length;
  const issuedCount = rows.filter((row) => row.status_faktur_pajak === "TERBIT").length;
  const notRequiredCount = rows.filter((row) => row.status_faktur_pajak === "TIDAK_DIPERLUKAN").length;

  const columns = [
    {
      key: "nomor_invoice",
      header: "INVOICE / PROFORMA",
      className: "min-w-[14rem]",
      render: (row: Row) => <div>
        <p className="font-semibold text-foreground">{row.nomor_invoice ?? "Invoice belum diterbitkan"}</p>
        <p className="mt-1 text-xs text-muted-foreground">Proforma · {row.nomor_proforma ?? "Belum tercatat"}</p>
        <p className="mt-1 text-xs text-muted-foreground">{row.pre_invoice ? "Menunggu invoice resmi" : `Terbit ${dateLabel(row.tanggal_terbit)}`}</p>
      </div>,
    },
    {
      key: "nama_klien",
      header: "KLIEN / KONTRAK",
      className: "min-w-[14rem]",
      render: (row: Row) => <div className="min-w-0">
        <p className="max-w-[16rem] truncate font-medium text-foreground" title={row.nama_klien ?? "Klien belum tercatat"}>{row.nama_klien ?? "Klien belum tercatat"}</p>
        <p className="mt-1 max-w-[16rem] truncate text-xs text-muted-foreground" title={row.nama_kontrak ?? row.nomor_kontrak ?? "Kontrak belum tercatat"}>{row.nama_kontrak ?? row.nomor_kontrak ?? "Kontrak belum tercatat"}</p>
      </div>,
    },
    {
      key: "jenis",
      header: "SUMBER",
      className: "min-w-[10rem]",
      render: (row: Row) => <div>
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${row.jenis === "RETAIL" ? "bg-cyan-50 text-cyan-800" : row.jenis === "PENYEWAAN" ? "bg-amber-50 text-amber-800" : "bg-violet-50 text-violet-800"}`}>{row.jenis === "PENYEWAAN" ? "Penyewaan" : row.jenis === "RETAIL" ? "Retail" : "Proyek"}</span>
        <p className="mt-1.5 max-w-[12rem] truncate text-xs text-muted-foreground" title={row.nama_proyek ?? row.nomor_job ?? ""}>{row.nama_proyek ?? row.nomor_job ?? "—"}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{row.mata_uang ?? "IDR"}</p>
      </div>,
    },
    {
      key: "nominal_bruto",
      header: "DPP / PPN / BRUTO",
      className: "min-w-[12rem] text-right",
      render: (row: Row) => <div className="tabular-nums">
        <p>{formatRupiah(row.dpp)}</p>
        <p className="mt-1 text-xs text-muted-foreground">PPN {formatRupiah(row.ppn)}</p>
        <p className="mt-1 font-semibold">Bruto {formatRupiah(row.nominal_bruto)}</p>
      </div>,
    },
    {
      key: "status_faktur_pajak",
      header: "FAKTUR PAJAK",
      className: "min-w-[11rem]",
      render: (row: Row) => <div>
        <StatusBadge status={row.status_faktur_pajak === "TERBIT" ? "ok" : row.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? "neutral" : "warn"}>{row.status_faktur_pajak === "TERBIT" ? "Terbit" : row.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? "Tidak diperlukan" : "Belum dicatat"}</StatusBadge>
        {row.nsfp && <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">NSFP {row.nsfp}</p>}
      </div>,
    },
    {
      key: "aksi",
      header: "AKSI",
      className: "min-w-[9rem] text-right",
      filterable: false,
      render: (row: Row) => <div className="flex justify-end gap-2">
        {row.file_faktur_pajak && <a className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs hover:bg-muted" href={documentUrl(String(row.file_faktur_pajak))} target="_blank" rel="noreferrer" title="Buka PDF Faktur Pajak"><ExternalLink size={13} /> PDF</a>}
        <Button size="sm" variant="outline" onClick={() => openRecord(row)}><Pencil size={13} /> {row.status_faktur_pajak === "BELUM_DICATAT" ? "Catat" : "Ubah"}</Button>
      </div>,
    },
  ];

  const openRecord = (row: Row) => {
    setSelected(row);
    setTaxStatus(row.status_faktur_pajak === "TIDAK_DIPERLUKAN" ? "TIDAK_DIPERLUKAN" : "TERBIT");
    setTaxDate(String(row.tanggal_faktur_pajak ?? row.tanggal_terbit ?? "").slice(0, 10));
    setNsfp(String(row.nsfp ?? ""));
    setReason(String(row.alasan_faktur_tidak_diperlukan ?? ""));
    setFile(null);
    setFormError("");
  };

  const save = async () => {
    if (!selected) return;
    if (taxStatus === "TERBIT") {
      if (!/^\d{17}$/.test(nsfp)) { setFormError("NSFP harus terdiri dari 17 digit angka."); return; }
      if (!taxDate) { setFormError("Tanggal terbit Faktur Pajak wajib diisi."); return; }
      if (!file && !selected.file_faktur_pajak) { setFormError("Unggah PDF Faktur Pajak."); return; }
    } else if (!reason.trim()) {
      setFormError("Alasan Faktur Pajak tidak diperlukan wajib diisi."); return;
    }
    setSaving(true);
    setFormError("");
    const body = new FormData();
    body.append("status_faktur_pajak", taxStatus);
    if (taxStatus === "TERBIT") {
      body.append("tanggal_faktur_pajak", taxDate);
      body.append("nsfp", nsfp);
      if (file) body.append("file", file);
    } else {
      body.append("alasan_faktur_tidak_diperlukan", reason.trim());
    }
    try {
      const endpoint = selected.pre_invoice
        ? `/api/keuangan/faktur-pajak/pengajuan/${encodeURIComponent(String(selected.source_type))}/${encodeURIComponent(String(selected.source_id))}`
        : `/api/keuangan/faktur-pajak/${encodeURIComponent(String(selected.id))}`;
      await requestHrisApi(endpoint, { method: "PATCH", body });
      setSelected(null);
      await load();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Data Faktur Pajak gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="space-y-6 pb-8">
      <header className="rounded-2xl border bg-gradient-to-r from-white via-white to-amber-50 p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Keuangan &middot; Pajak &amp; Pembukuan</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">Faktur Pajak</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Catat status dan dokumen Faktur Pajak setelah proforma disetujui pelanggan, sebelum Billing menerbitkan invoice resmi. Data pajak otomatis ikut tersimpan pada invoice saat diterbitkan.</p>
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Muat ulang</Button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Menunggu pencatatan</p><p className="mt-1 text-2xl font-semibold tabular-nums">{pendingCount}</p><p className="mt-1 text-xs text-muted-foreground">Prioritas tindak lanjut</p></div>
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Faktur terbit</p><p className="mt-1 text-2xl font-semibold tabular-nums">{issuedCount}</p><p className="mt-1 text-xs text-muted-foreground">Sudah memiliki NSFP dan dokumen</p></div>
          <div className="rounded-xl border bg-background/80 p-4"><p className="text-xs font-medium text-muted-foreground">Tidak diperlukan</p><p className="mt-1 text-2xl font-semibold tabular-nums">{notRequiredCount}</p><p className="mt-1 text-xs text-muted-foreground">Dengan alasan yang tercatat</p></div>
        </div>
      </header>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div><CardTitle>Daftar Faktur Pajak</CardTitle><CardDescription className="mt-1">Antrean proforma menunggu pencatatan pajak dan arsip invoice yang sudah terbit.</CardDescription></div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative w-full sm:w-80"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari invoice, klien, kontrak, atau NSFP" aria-label="Cari Faktur Pajak" /></label>
            <select aria-label="Filter status Faktur Pajak" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="BELUM_DICATAT">Belum dicatat (prioritas)</option><option value="TERBIT">Faktur terbit</option><option value="TIDAK_DIPERLUKAN">Tidak diperlukan</option><option value="SEMUA">Semua status</option>
            </select>
            <select aria-label="Filter sumber invoice" value={sourceFilter} onChange={(event) => { setSourceFilter(event.target.value); setPage(1); }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="SEMUA">Semua sumber</option><option value="PROYEK">Proyek</option><option value="RETAIL">Retail</option><option value="PENYEWAAN">Penyewaan</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          {loadError && <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle size={16} />{loadError}<Button size="sm" variant="outline" className="ml-auto" onClick={() => void load()}>Coba lagi</Button></div>}
          {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Memuat daftar Faktur Pajak...</div> : null}
          {!loading && !loadError ? <DataTable<Row>
            columns={columns}
            rows={pageRows}
            rowKey={(row) => String(row.id)}
            hideSearch
            remoteSearch
            searchValue={search}
            emptyMessage={statusFilter === "BELUM_DICATAT" ? "Tidak ada Faktur Pajak yang menunggu pencatatan." : "Belum ada data Faktur Pajak yang cocok."}
            rowsPerPageOptions={[10, 25, 50]}
            tableClassName="min-w-[75rem]"
            pagination={{ page, pageSize, total: visibleRows.length, totalPages, onPageChange: setPage, onPageSizeChange: (size) => { setPageSize(size); setPage(1); } }}
          /> : null}
        </CardContent>
      </Card>

      <Modal open={Boolean(selected)} onClose={() => !saving && setSelected(null)} title="Pencatatan Faktur Pajak" description={selected ? `${selected.nomor_invoice ?? "Invoice belum terbit"} | Proforma ${selected.nomor_proforma ?? "-"} | ${selected.nama_klien ?? "Klien"}` : undefined} size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setSelected(null)} disabled={saving}>Batal</Button><Button onClick={() => void save()} disabled={saving}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Simpan data pajak</Button></>}>
        {selected && <>
          <ModalSection title="Data pendukung Faktur Pajak" description={selected.pre_invoice ? "Catat Faktur Pajak untuk proforma yang sudah dikonfirmasi pelanggan. Setelah tersimpan, Billing dapat menerbitkan invoice resmi." : "Cocokkan identitas klien dan nilai pajak dengan invoice serta dokumen Faktur Pajak yang diterima."}>
            <dl className="grid gap-3 sm:grid-cols-3">
              <div><dt className="text-xs text-muted-foreground">Nomor invoice</dt><dd className="mt-1 font-medium">{selected.nomor_invoice ?? "Belum diterbitkan"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Status tagihan</dt><dd className="mt-1 font-medium">{selected.pre_invoice ? "Proforma disetujui, menunggu Faktur Pajak" : `Invoice terbit ${dateLabel(selected.tanggal_terbit)}`}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Proforma</dt><dd className="mt-1 font-medium">{selected.nomor_proforma ?? "Belum tercatat"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Klien</dt><dd className="mt-1 font-medium">{selected.nama_klien ?? "Belum tercatat"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">NPWP</dt><dd className="mt-1 font-medium tabular-nums">{selected.npwp ?? "Belum tercatat"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Kontrak</dt><dd className="mt-1 font-medium">{selected.nama_kontrak ?? selected.nomor_kontrak ?? "Belum tercatat"}</dd></div>
              <div className="sm:col-span-3"><dt className="text-xs text-muted-foreground">Alamat penagihan</dt><dd className="mt-1 whitespace-pre-wrap font-medium">{selected.alamat_penagihan ?? "Belum tercatat"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">DPP (IDR)</dt><dd className="mt-1 font-medium tabular-nums">{formatRupiah(selected.dpp)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">PPN (IDR)</dt><dd className="mt-1 font-medium tabular-nums">{formatRupiah(selected.ppn)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Total invoice (IDR)</dt><dd className="mt-1 font-medium tabular-nums">{formatRupiah(selected.nominal_bruto)}</dd></div>
            </dl>
          </ModalSection>
          <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-semibold">Status Faktur Pajak</legend>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${taxStatus === "TERBIT" ? "border-primary bg-primary/5" : ""}`}><input type="radio" name="tax-status" checked={taxStatus === "TERBIT"} onChange={() => setTaxStatus("TERBIT")} className="mt-1" /><span><span className="font-medium">Faktur Pajak diterbitkan</span><span className="mt-1 block text-xs text-muted-foreground">Isi tanggal, NSFP, dan unggah PDF.</span></span></label>
            <label className={`flex items-start gap-3 rounded-lg border p-3 ${selected.status_faktur_pajak === "TERBIT" ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${taxStatus === "TIDAK_DIPERLUKAN" ? "border-amber-300 bg-amber-50" : ""}`}><input type="radio" name="tax-status" checked={taxStatus === "TIDAK_DIPERLUKAN"} onChange={() => setTaxStatus("TIDAK_DIPERLUKAN")} disabled={selected.status_faktur_pajak === "TERBIT"} className="mt-1" /><span><span className="font-medium">Tidak diperlukan</span><span className="mt-1 block text-xs text-muted-foreground">Catat dasar pengecualiannya.{selected.status_faktur_pajak === "TERBIT" ? " Faktur yang sudah terbit tetap tersimpan; koreksi datanya melalui pilihan Terbit." : ""}</span></span></label>
          </fieldset>
          {taxStatus === "TERBIT" ? <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm">Tanggal terbit Faktur Pajak *<Input type="date" value={taxDate} onChange={(event) => setTaxDate(event.target.value)} /></label><label className="grid gap-1.5 text-sm">NSFP *<Input inputMode="numeric" maxLength={17} value={nsfp} onChange={(event) => setNsfp(event.target.value.replace(/\D/g, ""))} placeholder="17 digit angka" /><span className="text-xs text-muted-foreground">{nsfp.length}/17 digit</span></label><div className="sm:col-span-2"><DocumentUploadField label={`PDF Faktur Pajak ${selected.file_faktur_pajak ? "(unggah baru bila ingin mengganti)" : "*"}`} accept=".pdf,application/pdf" value={file} onChange={setFile} />{selected.file_faktur_pajak && <a href={documentUrl(String(selected.file_faktur_pajak))} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline"><FileText size={13} /> Lihat PDF tersimpan</a>}</div></div> : <label className="grid gap-1.5 text-sm">Alasan Faktur Pajak tidak diperlukan *<textarea className="min-h-24 rounded-md border border-input bg-background px-3 py-2" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Tuliskan dasar atau keterangan pengecualian" /></label>}
          {formError && <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{formError}</p>}
        </>}
      </Modal>
    </main>
  );
}
