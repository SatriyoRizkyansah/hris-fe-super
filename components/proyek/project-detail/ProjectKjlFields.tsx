"use client";

import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";

export type ProjectKjlLine = { tarif_retail_id: string; jumlah: number; metode_uji_id?: string; nama_layanan?: string };

export function ProjectKjlFields({ value, onChange, showMethods = true }: { value: ProjectKjlLine[]; onChange: (lines: ProjectKjlLine[]) => void; showMethods?: boolean }) {
  const services = use_query({ tag: "retail", method: "projectKjlServices", params: {}, queryFn: async () => {
    setBrowserToken();
    return browserApi.layananRetail.retailCommercialControllerListTariffs({ query: "", include_inactive: "false" });
  } });
  const methods = use_query({ tag: "master-pengujian", method: "projectKjlMethods", params: {}, enabled: showMethods, queryFn: async () => {
    setBrowserToken();
    const result: any[] = [];
    for (let page = 1, last = 1; page <= last; page++) {
      const response: any = await browserApi.masterReferensiPengujian.masterPengujianControllerFindAll({ jenis: "METODE_UJI", status: "AKTIF", page: page as unknown as object, limit: 100 as unknown as object });
      let current: any = response;
      for (let depth = 0; depth < 6 && current && !Array.isArray(current); depth++) {
        last = Number(current.pagination?.total_pages ?? last);
        current = current.data;
      }
      if (Array.isArray(current)) result.push(...current);
    }
    return result;
  } });
  const methodRows: any[] = Array.isArray(methods.data) ? methods.data : [];
  let data: any = services.data;
  for (let depth = 0; depth < 6 && data && !Array.isArray(data); depth++) data = data.data;
  const rows: any[] = Array.isArray(data) ? data : [];
  return <section className="space-y-3 rounded-lg border bg-sky-50/40 p-4 sm:col-span-2">
    <div><h4 className="font-semibold">Rincian layanan KJL</h4><p className="mt-1 text-xs text-muted-foreground">Susun layanan sesuai lingkup kontrak. Nilai Job dan termin mengikuti kontrak yang sudah tercatat.</p></div>
    {value.map((line, index) => <div key={index} className={`grid items-end gap-2 ${showMethods ? "sm:grid-cols-[1fr_1fr_100px_auto]" : "sm:grid-cols-[1fr_100px_auto]"}`}>
      <FilterCombobox options={rows.map((row) => ({ value: row.id, label: `${row.kode} · ${row.nama_layanan}`, badges: [row.parameter_uji, row.metode_uji].filter(Boolean) }))} value={line.tarif_retail_id} onValueChange={(id) => onChange(value.map((item, i) => i === index ? { ...item, tarif_retail_id: id, nama_layanan: rows.find((row) => row.id === id)?.nama_layanan, metode_uji_id: rows.find((row) => row.id === id)?.metode_uji_id ?? undefined } : item))} label={services.isLoading ? "Memuat layanan…" : "Pilih layanan"} />
      {showMethods && <FilterCombobox options={methodRows.map((row) => ({ value: row.id, label: `${row.kode || ""} - ${row.nama}`, badges: [row.deskripsi].filter(Boolean) }))} value={line.metode_uji_id ?? ""} onValueChange={(id) => onChange(value.map((item, i) => i === index ? { ...item, metode_uji_id: id } : item))} label={methods.isLoading ? "Memuat metode..." : "Pilih metode (jika berlaku)"} />}
      <label className="grid gap-1 text-xs">Jumlah<Input type="number" min={1} step={1} value={line.jumlah} onChange={(event) => onChange(value.map((item, i) => i === index ? { ...item, jumlah: Number(event.target.value) } : item))} /></label>
      <Button type="button" variant="outline" onClick={() => onChange(value.filter((_, i) => i !== index))}>Hapus</Button>
    </div>)}
    {services.isError && <p role="alert" className="text-xs text-rose-700">Referensi layanan gagal dimuat.</p>}
    <Button type="button" size="sm" variant="outline" onClick={() => onChange([...value, { tarif_retail_id: "", jumlah: 1 }])}>Tambah layanan</Button>
  </section>;
}
