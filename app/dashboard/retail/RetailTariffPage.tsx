"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, Plus, Save } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Modal } from "@/components/modal/Modal";
import { DataTable } from "@/components/table";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Row = Record<string, any>;
type Form = { id?: string; kode: string; nama_layanan: string; kategori: string; parameter_uji: string; metode_uji: string; satuan: string; tarif: string; harga_min: string; harga_max: string; tahun_periode: string; status_aktif: boolean };
const blank = (): Form => ({ kode: "", nama_layanan: "", kategori: "", parameter_uji: "", metode_uji: "", satuan: "Sampel", tarif: "", harga_min: "", harga_max: "", tahun_periode: String(new Date().getFullYear()), status_aktif: true });

function rowsOf(value: unknown): Row[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

export default function RetailTariffPage() {
  const user = useCurrentUser();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(blank);
  const [error, setError] = useState("");
  const isAdmin = user.data?.role?.toLowerCase() === "superadmin";
  const query = use_query({
    tag: "retail",
    method: "retailTariffs",
    params: { search },
    enabled: isAdmin,
    queryFn: async ({ search: text }) => requestHrisApi(`/api/retail/tarif?include_inactive=true${text ? `&query=${encodeURIComponent(text)}` : ""}`),
  });
  const tariffs = useMemo(() => rowsOf(query.data), [query.data]);
  const invalidate = [apiQueryKeys.resource("retail")];
  const save = use_mutation<unknown, Error, Form>({
    tag: "retail",
    method: "saveRetailTariff",
    invalidateKeys: invalidate,
    mutationFn: async (value) => requestHrisApi(`/api/retail/tarif${value.id ? `/${value.id}` : ""}`, {
      method: value.id ? "PATCH" : "POST",
      body: JSON.stringify({
        kode: value.kode.trim(),
        nama_layanan: value.nama_layanan.trim(),
        kategori: value.kategori.trim() || undefined,
        parameter_uji: value.parameter_uji.trim() || undefined,
        metode_uji: value.metode_uji.trim() || undefined,
        satuan: value.satuan,
        tarif: Number(value.tarif),
        harga_min: value.harga_min ? Number(value.harga_min) : undefined,
        harga_max: value.harga_max ? Number(value.harga_max) : undefined,
        tahun_periode: value.tahun_periode ? Number(value.tahun_periode) : undefined,
        status_aktif: value.status_aktif,
      }),
    }),
    onSuccess: () => { setOpen(false); setForm(blank()); setError(""); },
    onError: (cause) => setError(apiErrorMessage(cause)),
  });

  function edit(row?: Row) {
    setError("");
    setForm(row ? {
      id: String(row.id), kode: String(row.kode ?? ""), nama_layanan: String(row.nama_layanan ?? ""),
      kategori: String(row.kategori ?? ""), parameter_uji: String(row.parameter_uji ?? ""),
      metode_uji: String(row.metode_uji ?? ""), satuan: String(row.satuan ?? "Sampel"),
      tarif: String(row.tarif ?? ""), harga_min: String(row.harga_min ?? ""), harga_max: String(row.harga_max ?? ""),
      tahun_periode: String(row.tahun_periode ?? new Date().getFullYear()), status_aktif: row.status_aktif !== false,
    } : blank());
    setOpen(true);
  }

  async function submit() {
    if (!form.kode.trim() || !form.nama_layanan.trim() || !form.tarif) {
      setError("Kode, nama layanan, dan tarif wajib diisi.");
      return;
    }
    const amount = Number(form.tarif);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Tarif harus berupa bilangan bulat positif.");
      return;
    }
    const minimum = form.harga_min ? Number(form.harga_min) : amount;
    const maximum = form.harga_max ? Number(form.harga_max) : amount;
    if (!Number.isSafeInteger(minimum) || !Number.isSafeInteger(maximum) || minimum < 0 || minimum > maximum) {
      setError("Rentang harga tidak valid. Harga minimum harus kurang dari atau sama dengan maksimum.");
      return;
    }
    try { setError(""); await save.mutateAsync(form); } catch (cause) { setError(apiErrorMessage(cause)); }
  }

  if (user.isLoading) return <div className="p-6 text-sm text-muted-foreground">Memeriksa akses...</div>;
  if (!isAdmin) return <Alert variant="destructive" className="m-6"><AlertDescription>Master tarif retail hanya dapat dikelola Superadmin.</AlertDescription></Alert>;

  return <section className="hris-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4 !p-6 sm:!p-7">
      <div>
        <Button variant="ghost" size="sm" className="mb-2 -ml-2" render={<Link href="/dashboard/retail" />}><ArrowLeft size={16} /> Layanan Retail</Button>
        <h1 className="text-2xl font-bold">Master Tarif Retail</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Pemtek memilih layanan dari daftar tarif ini. Tarif aktual tidak disediakan tanpa data resmi yang sudah dimuat.</p>
      </div>
      <Button onClick={() => edit()}><Plus size={16} /> Tambah tarif</Button>
    </header>
    <Card><CardContent className="space-y-4 !p-5 sm:!p-6">
      <div><h2 className="font-semibold">Daftar tarif</h2><p className="mt-1 text-sm text-muted-foreground">Nonaktifkan tarif lama agar tidak dipakai pada penawaran baru; nilai historis order tetap tersimpan sebagai snapshot.</p></div>
      {tariffs.some((row) => String(row.kode ?? "").startsWith("DUMMY-DEV-")) && <Alert className="border-amber-300 bg-amber-50 text-amber-950"><AlertDescription>Tarif berkode DUMMY-DEV adalah data uji coba, bukan tarif resmi. Jangan gunakan untuk penawaran riil; nonaktifkan setelah daftar resmi dimuat.</AlertDescription></Alert>}
      {query.isError ? <EmptyData label="Master tarif belum dapat dimuat." action={<Button size="sm" variant="outline" onClick={() => void query.refetch()}>Coba lagi</Button>} /> : <DataTable
        rows={tariffs}
        rowKey={(row, index) => String(row.id ?? index)}
        remoteSearch
        searchValue={search}
        searchPlaceholder="Cari kode, layanan, atau kategori..."
        onSearchChange={setSearch}
        emptyMessage={query.isLoading ? "Memuat tarif..." : "Belum ada tarif. Muat data tarif resmi sebelum Pemtek membuat penawaran."}
        columns={[
          { key: "code", header: "KODE / LAYANAN", className: "min-w-[18rem]", render: (row: Row) => <div><p className="font-semibold">{row.kode} · {row.nama_layanan}</p><p className="mt-1 text-xs text-muted-foreground">{row.kategori || "Tanpa kategori"}{row.parameter_uji ? ` · ${row.parameter_uji}` : ""}</p></div> },
          { key: "method", header: "METODE / SATUAN", render: (row: Row) => <div><p>{row.metode_uji || "—"}</p><p className="mt-1 text-xs text-muted-foreground">Per {row.satuan}</p></div> },
          { key: "price", header: "TARIF / PERIODE", className: "whitespace-nowrap", render: (row: Row) => <div><p>{row.harga_min != null && row.harga_max != null && Number(row.harga_min) !== Number(row.harga_max) ? `${formatRupiah(row.harga_min)} – ${formatRupiah(row.harga_max)}` : formatRupiah(row.tarif)}</p><p className="mt-1 text-xs text-muted-foreground">{row.tahun_periode ?? "Tanpa periode"}</p></div> },
          { key: "status", header: "STATUS", render: (row: Row) => <StatusBadge status={row.status_aktif ? "ok" : "neutral"}>{row.status_aktif ? "Aktif" : "Nonaktif"}</StatusBadge> },
          { key: "action", header: "AKSI", render: (row: Row) => <Button size="sm" variant="outline" onClick={() => edit(row)}>Ubah</Button> },
        ]}
      />}
    </CardContent></Card>
    <Modal open={open} onClose={() => { setOpen(false); setError(""); }} title={form.id ? "Ubah Tarif Retail" : "Tambah Tarif Retail"} description="Data tarif dipakai sebagai sumber harga penawaran Pemtek." size="lg" bodyClassName="space-y-4" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Batal</Button><Button disabled={save.isPending} onClick={submit}>{save.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />} Simpan tarif</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Kode tarif *<Input maxLength={60} value={form.kode} onChange={(event) => setForm((current) => ({ ...current, kode: event.target.value }))} /></label>
        <label className="grid gap-1 text-sm">Nama layanan *<Input maxLength={200} value={form.nama_layanan} onChange={(event) => setForm((current) => ({ ...current, nama_layanan: event.target.value }))} /></label>
        <label className="grid gap-1 text-sm">Kategori<Input maxLength={100} value={form.kategori} onChange={(event) => setForm((current) => ({ ...current, kategori: event.target.value }))} /></label>
        <label className="grid gap-1 text-sm">Parameter uji<Input maxLength={300} value={form.parameter_uji} onChange={(event) => setForm((current) => ({ ...current, parameter_uji: event.target.value }))} /></label>
        <label className="grid gap-1 text-sm">Metode uji<Input maxLength={200} value={form.metode_uji} onChange={(event) => setForm((current) => ({ ...current, metode_uji: event.target.value }))} /></label>
        <label className="grid gap-1 text-sm">Satuan layanan<Input maxLength={40} value={form.satuan} onChange={(event) => setForm((current) => ({ ...current, satuan: event.target.value }))} placeholder="Contoh: Per Permohonan" /></label>
        <label className="grid gap-1 text-sm">Tarif acuan *<MoneyInput value={form.tarif} onValueChange={(tarif) => setForm((current) => ({ ...current, tarif }))} /></label>
        <label className="grid gap-1 text-sm">Harga minimum (opsional)<MoneyInput value={form.harga_min} onValueChange={(harga_min) => setForm((current) => ({ ...current, harga_min }))} /></label>
        <label className="grid gap-1 text-sm">Harga maksimum (opsional)<MoneyInput value={form.harga_max} onValueChange={(harga_max) => setForm((current) => ({ ...current, harga_max }))} /></label>
        <label className="grid gap-1 text-sm">Periode tarif<Input type="number" min={2000} value={form.tahun_periode} onChange={(event) => setForm((current) => ({ ...current, tahun_periode: event.target.value }))} /></label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.status_aktif} onChange={(event) => setForm((current) => ({ ...current, status_aktif: event.target.checked }))} /> Tarif aktif untuk penawaran baru</label>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </Modal>
  </section>;
}
