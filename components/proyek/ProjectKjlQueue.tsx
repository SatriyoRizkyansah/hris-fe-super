"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/table";
import { Modal } from "@/components/modal/Modal";
import { ProjectKjlFields, type ProjectKjlLine } from "./project-detail/ProjectKjlFields";
import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken, useCurrentUser } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiErrorMessage } from "@/lib/hris/api";
import { formatRupiah } from "@/lib/hris/format";

type Stage = "cs" | "pemtek" | "ketua";
type Row = Record<string, any>;
export const projectKjlStatusLabels: Record<string, string> = {
  MENUNGGU_PILT_CS: "Menunggu penyusunan layanan oleh PILT CS",
  MENUNGGU_PEMTEK: "Menunggu rincian teknis PILT Pemtek",
  MENUNGGU_KETUA_KELOMPOK: "Menunggu validasi Ketua Kelompok",
  PERLU_PERBAIKAN: "Perbaikan oleh PILT Pemtek",
  DISETUJUI: "KJL disetujui Ketua Kelompok",
};

function rowsOf(response: unknown): Row[] {
  let current: any = response;
  for (let depth = 0; depth < 6 && current && !Array.isArray(current); depth++) current = current.data;
  return Array.isArray(current) ? current : [];
}

export function KjlOrderSourcePage({ tahap, children }: { tahap: Stage; children: ReactNode }) {
  const [source, setSource] = useState("RETAIL");
  const [ready, setReady] = useState(false);
  useEffect(() => { setSource(new URLSearchParams(window.location.search).get("sumber") === "PROYEK" ? "PROYEK" : "RETAIL"); setReady(true); }, []);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4">
      <label htmlFor="kjl-source" className="text-sm font-medium">Jenis order</label>
      <select id="kjl-source" className="rounded-lg border bg-background px-3 py-2 text-sm" value={source} onChange={(event) => {
        setSource(event.target.value);
        const url = new URL(window.location.href); url.searchParams.set("sumber", event.target.value); window.history.replaceState(null, "", url);
      }}><option value="RETAIL">Retail</option><option value="PROYEK">Non Retail</option></select>
    </div>
    {ready && (source === "PROYEK" ? <ProjectKjlQueue tahap={tahap} /> : children)}
  </div>;
}

export function ProjectKjlQueue({ tahap }: { tahap: Stage }) {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const allowed = role === "superadmin" || role === (tahap === "cs" ? "pilt_cs" : tahap === "pemtek" ? "pilt_pemtek" : "ketua_kelompok");
  const [selected, setSelected] = useState<Row | null>(null);
  const [lines, setLines] = useState<ProjectKjlLine[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const queue = use_query({ tag: "proyekKjl", method: "queue", params: { tahap }, enabled: allowed, queryFn: async () => {
    setBrowserToken(); return browserApi.proyekKjl.proyekKjlControllerQueue({ tahap });
  } });
  const action = use_mutation({
    tag: "proyekKjl", method: "save", invalidateKeys: [["api", "proyekKjl"], ["api", "masterProyek"], ["pengujian"]],
    mutationFn: async ({ kirim, keputusan }: { kirim?: boolean; keputusan?: "SETUJUI" | "REVISI" }) => {
      if (!selected) throw new Error("Pilih permohonan KJL");
      setBrowserToken();
      if (tahap === "ketua") return browserApi.proyekKjl.proyekKjlControllerReview(selected.id, { keputusan: keputusan!, catatan: note.trim() || undefined });
      return browserApi.proyekKjl.proyekKjlControllerSave(selected.id, tahap, { rincian: lines.map(({ tarif_retail_id, metode_uji_id, jumlah }) => ({ tarif_retail_id, metode_uji_id, jumlah })), kirim: Boolean(kirim) });
    },
    onSuccess: () => { setSelected(null); setError(""); },
    onError: (cause) => setError(apiErrorMessage(cause, "KJL belum berhasil disimpan")),
  });
  function open(row: Row) {
    setSelected(row); setLines(Array.isArray(row.kjl_layanan) ? row.kjl_layanan : []); setNote(""); setError("");
  }
  if (user.isLoading) return <p className="p-5 text-sm">Memeriksa akses...</p>;
  if (!allowed) return <p role="alert" className="rounded-lg border border-rose-200 p-5 text-sm">Tahap KJL ini tidak tersedia untuk role Anda.</p>;
  const title = tahap === "cs" ? "Susun layanan KJL Non Retail" : tahap === "pemtek" ? "Rincian teknis KJL Non Retail" : "Validasi KJL Non Retail";
  const valid = lines.length > 0 && lines.every((line) => line.tarif_retail_id && Number.isInteger(line.jumlah) && line.jumlah > 0);
  return <main className="space-y-5 pb-6">
    <header className="rounded-2xl border bg-white p-6"><h1 className="text-2xl font-semibold">{title}</h1><p className="mt-2 text-sm text-muted-foreground">Permohonan dibuat otomatis saat alokasi Job dan RO dikirim. PILT CS menyusun layanan, Pemtek melengkapi teknis, lalu Ketua Kelompok memvalidasi. Nilai mengikuti kontrak dan alokasi Job.</p></header>
    <section className="rounded-xl border bg-white p-5">
      {queue.isError ? <p role="alert" className="mb-3 text-sm text-rose-700">{apiErrorMessage(queue.error, "Daftar KJL gagal dimuat")}</p> : null}
      <DataTable<Row> rows={rowsOf(queue.data)} rowKey={(row) => row.id} emptyMessage={queue.isLoading ? "Memuat permohonan..." : "Tidak ada permohonan KJL pada tahap ini."} columns={[
        { key: "job", header: "Job / proyek", render: (row) => <div><p className="font-semibold">{row.nomor_job}</p><p className="mt-1 text-sm">{row.nama_job}</p><p className="mt-1 text-xs text-muted-foreground">{row.proyek?.nama_proyek} / Order {row.proyek?.nomor_order_pilt}</p></div> },
        { key: "customer", header: "Pelanggan / unit", render: (row) => <div>{row.proyek?.nama_client}<p className="mt-1 text-xs text-muted-foreground">{row.unit_pemilik?.kode_unit} / {row.unit_pemilik?.nama_unit}</p></div> },
        { key: "value", header: "Nilai Job", render: (row) => formatRupiah(row.nilai_alokasi) },
        { key: "status", header: "Status KJL", render: (row) => <span className="text-sm">{projectKjlStatusLabels[row.kjl_status] ?? row.kjl_status}</span> },
        { key: "actions", header: "Aksi", render: (row) => <Button size="sm" onClick={() => open(row)}>{tahap === "ketua" && row.kjl_status !== "DISETUJUI" ? "Validasi" : row.kjl_status === "DISETUJUI" ? "Detail" : "Susun KJL"}</Button> },
      ]} />
    </section>
    <Modal open={Boolean(selected)} onClose={() => !action.isPending && setSelected(null)} title={title} description={selected ? `${selected.nomor_job} / ${selected.nama_job}` : ""} size="xl" footer={<>
      <Button variant="outline" disabled={action.isPending} onClick={() => setSelected(null)}>Tutup</Button>
      {tahap !== "ketua" && <><Button variant="outline" disabled={action.isPending || !valid} onClick={() => action.mutate({ kirim: false })}>Simpan draft</Button><Button disabled={action.isPending || !valid} onClick={() => action.mutate({ kirim: true })}>{action.isPending ? "Menyimpan..." : tahap === "cs" ? "Kirim ke Pemtek" : "Ajukan validasi Ketua"}</Button></>}
      {tahap === "ketua" && selected?.kjl_status === "MENUNGGU_KETUA_KELOMPOK" && <><Button variant="outline" disabled={action.isPending || !note.trim()} onClick={() => action.mutate({ keputusan: "REVISI" })}>Minta perbaikan</Button><Button disabled={action.isPending} onClick={() => action.mutate({ keputusan: "SETUJUI" })}>Setujui KJL</Button></>}
    </>}>
      {selected && <div className="space-y-4">
        <div className="rounded-lg border bg-muted/20 p-4 text-sm"><p className="font-medium">{selected.proyek?.nama_client} / {selected.proyek?.nama_proyek}</p><p className="mt-1">Nilai Job: {formatRupiah(selected.nilai_alokasi)}</p><p className="mt-1">{projectKjlStatusLabels[selected.kjl_status]}</p><Link className="mt-2 inline-block underline" href={`/dashboard/proyek/${selected.proyek_id}`}>Lihat kontrak dan detail proyek</Link></div>
        {selected.kjl_catatan && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">Catatan Ketua Kelompok: {selected.kjl_catatan}</p>}
        {tahap === "ketua" ? <div className="overflow-x-auto rounded-lg border"><table className="w-full text-left text-sm"><thead><tr className="bg-muted/30"><th className="p-3">Layanan</th><th className="p-3">Parameter / metode</th><th className="p-3">Jumlah</th></tr></thead><tbody>{(selected.kjl_layanan ?? []).map((line: Row, index: number) => <tr key={index} className="border-t"><td className="p-3">{line.nama_layanan}</td><td className="p-3">{line.parameter_uji}<p className="text-xs text-muted-foreground">{line.metode_uji}</p></td><td className="p-3">{line.jumlah} {line.satuan}</td></tr>)}</tbody></table></div> : <ProjectKjlFields value={lines} onChange={setLines} showMethods={tahap === "pemtek"} />}
        {tahap === "ketua" && selected.kjl_status !== "DISETUJUI" && <label className="grid gap-2 text-sm">Catatan validasi<textarea maxLength={1000} className="min-h-24 rounded-lg border p-3" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Wajib jika meminta perbaikan" /></label>}
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      </div>}
    </Modal>
  </main>;
}
