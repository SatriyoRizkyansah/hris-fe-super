"use client";

import { useEffect, useMemo, useState } from "react";
import { Info, LoaderCircle, Plus, RotateCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/modal/Modal";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { ProjectClientField, type ProjectClient } from "@/components/proyek/ProjectClientField";
import { JobWorkflowFields } from "@/components/pengujian/JobWorkflowFields";
import { use_query } from "@/lib/api/use_query";
import { use_mutation } from "@/lib/api/use_mutation";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { inferJobOutput, jobNeedsSampleAnswer, jobWorkflowIsComplete, kategoriJobOptions, sampleForJobOutput } from "@/lib/pengujian/job-workflow";

type Row = Record<string, any>;
type OrderForm = {
  unit_pelaksana_id: string;
  client_id: string;
  kategori_job: string;
  ada_sampel: boolean | null;
  jenis_bukti_hasil: string | null;
  tanggal_permohonan: string;
  detail_perconto: string;
};

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const blankOrder = (): OrderForm => ({
  unit_pelaksana_id: "",
  client_id: "",
  kategori_job: "",
  ada_sampel: null,
  jenis_bukti_hasil: null,
  tanggal_permohonan: today(),
  detail_perconto: "",
});

function listRows(value: unknown): Row[] {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object"; index += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.list)) return current.list;
    current = current.data;
  }
  return [];
}

function payload(value: unknown): Row {
  let current: any = value;
  for (let index = 0; index < 5 && current && typeof current === "object" && current.data && typeof current.data === "object"; index += 1) current = current.data;
  return current && typeof current === "object" ? current : {};
}

type RetailOrderIntakeModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
};

/** Shared KJL intake form that can be opened from the central Proyek & RO workspace. */
export function RetailOrderIntakeModal({ open, onOpenChange, onCreated }: RetailOrderIntakeModalProps) {
  const [orderReservation, setOrderReservation] = useState<{ id: string; nomor_order: string } | null>(null);
  const [orderReservationLoading, setOrderReservationLoading] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderForm>(blankOrder);
  const [error, setError] = useState("");

  const unitsQuery = use_query({
    tag: "retail",
    method: "retailUnits",
    params: { intake: true },
    enabled: open,
    queryFn: async () => requestHrisApi("/api/retail/units"),
  });
  const units = useMemo(() => listRows(unitsQuery.data), [unitsQuery.data]);
  const unitOptions = useMemo(() => units.map((unit) => ({
    value: String(unit.id),
    label: [unit.kode_dpm, unit.nama_unit].filter(Boolean).join(" · "),
  })), [units]);

  const createOrderMutation = use_mutation<unknown, Error, OrderForm>({
    tag: "retail",
    method: "createRetailOrder",
    mutationFn: async (form) => requestHrisApi("/api/retail/jobs", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        nomor_order_reservasi_id: orderReservation?.id,
        client_id: String(form.client_id),
        unit_pelaksana_id: String(form.unit_pelaksana_id),
      }),
    }),
    onSuccess: () => {
      onOpenChange(false);
      setOrderForm(blankOrder());
      setOrderReservation(null);
      setError("");
      onCreated?.();
    },
    onError: (cause) => setError(apiErrorMessage(cause)),
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setOrderForm(blankOrder());
    setOrderReservation(null);
    setError("");
    setOrderReservationLoading(true);
    void requestHrisApi("/api/proyek/order-number/reserve", { method: "POST" })
      .then((response) => {
        const reservation = payload(response) as { id?: string; nomor_order?: string };
        if (!reservation.id || !reservation.nomor_order) throw new Error("Nomor order belum diterima dari server.");
        if (!cancelled) setOrderReservation({ id: reservation.id, nomor_order: reservation.nomor_order });
      })
      .catch((cause) => {
        if (!cancelled) setError(apiErrorMessage(cause, "Nomor order belum dapat disiapkan. Tutup form lalu coba lagi."));
      })
      .finally(() => {
        if (!cancelled) setOrderReservationLoading(false);
      });
    return () => { cancelled = true; };
  }, [open]);

  async function saveOrder() {
    if (!orderReservation?.id) return setError("Nomor order belum siap. Tutup form lalu coba lagi.");
    if (!orderForm.unit_pelaksana_id || !orderForm.client_id || !orderForm.tanggal_permohonan) {
      return setError("DPM tujuan, klien dari Master Client, dan tanggal permohonan wajib dipilih.");
    }
    if (!orderForm.kategori_job) return setError("Jenis pekerjaan wajib dipilih.");
    if (!jobWorkflowIsComplete(orderForm.kategori_job, orderForm.ada_sampel, orderForm.jenis_bukti_hasil)) {
      return setError(orderForm.kategori_job === "SPECIAL_CASE" ? "Pilih keluaran untuk Special Case." : "Jawab apakah Job menggunakan sampel.");
    }
    setError("");
    await createOrderMutation.mutateAsync(orderForm);
  }

  return (
    <Modal
      open={open}
      onClose={() => onOpenChange(false)}
      title="Inisiasi Permohonan & KJL Retail"
      description="Order Retail dibuat di pusat Proyek & RO. Tahap permohonan dan persetujuan KJL tetap mengikuti alur Retail; setelah kontrak dicatat, Job dan RO masuk ke ruang kerja bersama."
      size="lg"
      bodyClassName="space-y-4"
      footer={<>
        <Button variant="outline" disabled={createOrderMutation.isPending} onClick={() => onOpenChange(false)}>Batal</Button>
        <Button disabled={createOrderMutation.isPending || orderReservationLoading || !orderReservation || unitsQuery.isError || !units.length || !orderForm.unit_pelaksana_id || !orderForm.client_id || !jobWorkflowIsComplete(orderForm.kategori_job, orderForm.ada_sampel, orderForm.jenis_bukti_hasil)} onClick={() => void saveOrder()}>
          {createOrderMutation.isPending || orderReservationLoading ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={15} />} Catat permohonan
        </Button>
      </>}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm">
        <span className="text-sky-950">Nomor order otomatis</span>
        <strong className="tabular-nums text-sky-900">{orderReservationLoading ? "Menyiapkan…" : orderReservation?.nomor_order ?? "Belum tersedia"}</strong>
      </div>
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold">Data permohonan</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Tentukan DPM pelaksana, klien, dan jenis pekerjaan. KJL dan persetujuan Ketua Kelompok tetap dicatat pada tahap Retail.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div className="grid min-w-0 content-start gap-1.5 text-sm font-medium">
            <span>DPM tujuan *</span>
            <FilterCombobox
              options={[{ value: "", label: unitsQuery.isLoading ? "Memuat DPM…" : "Pilih DPM pelaksana" }, ...unitOptions]}
              value={orderForm.unit_pelaksana_id}
              onValueChange={(value) => setOrderForm((current) => ({ ...current, unit_pelaksana_id: value }))}
              label="DPM tujuan"
              invalid={Boolean(unitsQuery.isError)}
            />
            {unitsQuery.isError ? <div className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-normal text-amber-900"><span className="min-w-0">{apiErrorMessage(unitsQuery.error, "Daftar DPM belum dapat dimuat.")}</span><Button type="button" variant="outline" size="sm" className="h-7 shrink-0 bg-white" onClick={() => void unitsQuery.refetch()}><RotateCw size={13} /> Muat ulang</Button></div> : !unitsQuery.isLoading && !unitOptions.length ? <p className="text-xs font-normal text-muted-foreground">Belum ada DPM aktif yang dapat dipilih.</p> : null}
          </div>
          <div className="min-w-0"><ProjectClientField clientId={orderForm.client_id} name="" label="Klien dari Master Client" required onSelect={(client: ProjectClient | null) => setOrderForm((current) => ({ ...current, client_id: client?.id ?? "" }))} /></div>
          <label className="grid min-w-0 content-start gap-1.5 text-sm">Jenis pekerjaan *<FilterCombobox options={[{ value: "", label: "Pilih jenis pekerjaan" }, ...kategoriJobOptions]} value={orderForm.kategori_job} onValueChange={(value) => setOrderForm((current) => {
            const sampleApplies = jobNeedsSampleAnswer(value);
            const sample = sampleApplies && value === current.kategori_job ? current.ada_sampel : null;
            return { ...current, kategori_job: value, ada_sampel: sample, jenis_bukti_hasil: inferJobOutput(value, sample) };
          })} label="Pilih jenis pekerjaan" /></label>
          <label className="grid min-w-0 content-start gap-1.5 text-sm">Tanggal permohonan *<Input className="w-full min-w-0" type="date" value={orderForm.tanggal_permohonan} onChange={(event) => setOrderForm((current) => ({ ...current, tanggal_permohonan: event.target.value }))} /></label>
          {orderForm.kategori_job && <div className="min-w-0 sm:col-span-2"><JobWorkflowFields category={orderForm.kategori_job} sample={orderForm.ada_sampel} output={orderForm.jenis_bukti_hasil} onSampleChange={(value) => setOrderForm((current) => ({ ...current, ada_sampel: value, jenis_bukti_hasil: inferJobOutput(current.kategori_job, value) }))} onOutputChange={(value) => setOrderForm((current) => ({ ...current, jenis_bukti_hasil: value, ada_sampel: current.kategori_job === "SPECIAL_CASE" ? sampleForJobOutput(current.kategori_job, value) ?? null : current.ada_sampel }))} /></div>}
          <label className="grid min-w-0 gap-1.5 text-sm sm:col-span-2">Keterangan permohonan / perconto<textarea className="min-h-24 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={2000} value={orderForm.detail_perconto} onChange={(event) => setOrderForm((current) => ({ ...current, detail_perconto: event.target.value }))} placeholder="Ruang lingkup awal, keterangan sampel, atau catatan permohonan" /></label>
        </div>
      </section>
      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"><Info size={18} className="mt-0.5 shrink-0 text-amber-700" /><div className="min-w-0 space-y-1"><p className="font-semibold">Retail tetap memakai proses KJL</p><p className="leading-relaxed text-amber-900">PILT Customer Service menetapkan layanan dan tarif, Pemtek memilih metode serta pelaksana berdasarkan Mapping Pengujian, lalu Ketua Kelompok memvalidasi KJL. PILT CS mencatat kontrak setelah KJL disetujui. Nilai di bawah Rp50 juta mengikuti pembayaran lunas di muka tanpa termin.</p></div></div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </Modal>
  );
}
