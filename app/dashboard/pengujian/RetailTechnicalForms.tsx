import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/StatusBadge";
import { requestHrisApi } from "@/lib/hris/api";

type Row = Record<string, any>;
type Execute = (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
const retailTaskStatusLabels: Record<string, string> = {
  MENUNGGU_LAB: "Menunggu persiapan Laboratorium",
  DITUGASKAN: "Menunggu diterima",
  DALAM_ANALISIS: "Dalam analisis",
  MENUNGGU_PEMERIKSAAN_LAB: "Menunggu pemeriksaan Lab",
  DISETUJUI_KETUA: "Disetujui Ketua Kelompok",
  DISETUJUI_LAB: "Menunggu verifikasi Ketua",
  PERLU_PERBAIKAN: "Perlu perbaikan",
  TUGAS_SELESAI: "Selesai",
};
export type DraftRow = {
  perconto_id: string;
  layanan_id: string;
  penetapan: string;
  tanggal_analisis: string;
  satuan: string;
};

export function RetailKjlSummary({ lines }: { lines: Row[] }) {
  if (!lines.length) return null;
  return (
    <section className="rounded-lg border">
      <h4 className="border-b bg-slate-50 px-4 py-3 text-sm font-semibold">Kebutuhan KJL untuk Job ini</h4>
      <ul className="divide-y">
        {lines.map((line) => (
          <li key={line.id} className="space-y-2 px-4 py-3">
            {line.kategori_layanan && <p className="text-xs text-muted-foreground">{line.kategori_layanan}</p>}
            <p className="text-sm font-medium">{line.nama_layanan}</p>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Metode uji</dt>
                <dd>{[line.metode_uji_master?.nama ?? line.parameter_uji, line.metode_uji_master?.deskripsi ?? line.metode_uji].filter(Boolean).join(" · ") || "Belum tercatat"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Pelaksana rencana</dt>
                <dd>{(line.analis_list ?? []).map((person: Row) => person.nama).filter(Boolean).join(", ") || "Belum tercatat"}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RetailSampleList({ samples }: { samples: Row[] }) {
  return (
    <section>
      <h4 className="mb-2 text-sm font-semibold">Perconto untuk Job ini</h4>
      {samples.length ? (
        <ul className="divide-y rounded-lg border">
          {samples.map((sample) => (
            <li key={sample.id} className="flex flex-wrap justify-between gap-2 px-3 py-2 text-sm">
              <span>{sample.nomor_perconto} · {sample.sifat_perconto}</span>
              <span className="text-muted-foreground">{sample.jumlah} {sample.satuan}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted-foreground">Belum ada rincian perconto yang tercatat.</p>}
    </section>
  );
}

function retailJobGroups(job: Row): Row[] {
  const allocations: Row[] = job.retail_job_alokasi_list ?? [];
  return allocations.length ? allocations : job.mengikuti_flow_jlt ? [] : [{ id: "", nomor_job: job.nomor_job, nama_job: job.nama_job, unit_kerja: job.unit }];
}

export function RetailLabHandoff({ job, tasks, analysts, canSend, canPrepare, execute, busy }: {
  job: Row; tasks: Row[]; analysts: Row[]; canSend: boolean; canPrepare: boolean; execute: Execute; busy: string;
}) {
  const groups = retailJobGroups(job);
  const [selected, setSelected] = useState(String(groups[0]?.id ?? ""));
  const group = groups.find((row) => row.id === selected) ?? groups[0];
  if (!group) return <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Belum ada Job dari pembagian KJL. Buat dan simpan Job terlebih dahulu.</p>;
  const lines: Row[] = (job.nama_layanan_list ?? []).filter((line: Row) => (line.retail_job_alokasi?.id ?? "") === group.id);
  const assigned = tasks.find((task) => task.status !== "DITARIK" && (task.retail_job_alokasi_id ?? "") === group.id);
  return <div className="space-y-4">
    {groups.length > 1 && <label className="grid max-w-2xl gap-1 text-sm font-medium">Job yang dikirim ke Laboratorium<FilterCombobox value={group.id} onValueChange={setSelected} label="Pilih Job" options={groups.map((row) => ({ value: row.id, label: [row.nomor_job, row.nama_job, row.unit_kerja?.nama_unit].filter(Boolean).join(" · ") }))} /></label>}
    <RetailJobTimeline group={group} task={assigned} />
    {(!assigned || assigned.status !== "MENUNGGU_LAB") && <RetailKjlSummary lines={lines} />}
    {assigned ? <section className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold text-sky-950">{group.nomor_job} · {group.nama_job}</p><p className="mt-1 text-sm text-sky-900">Analis tujuan: {assigned.analis?.nama ?? "Belum ditentukan"}{assigned.retail_penugasan?.laboratorium ? ` · ${assigned.retail_penugasan.laboratorium}` : ""}{assigned.retail_penugasan?.tanggal_selesai ? ` · Target selesai ${String(assigned.retail_penugasan.tanggal_selesai).slice(0, 10)}` : ""}</p></div><StatusBadge status={assigned.status}>{retailTaskStatusLabels[String(assigned.status)] ?? String(assigned.status).replaceAll("_", " ")}</StatusBadge></div>
      {assigned.status === "MENUNGGU_LAB" ? <RetailLabPreparation job={job} tasks={[assigned]} busy={busy} execute={execute} readOnly={!canPrepare} /> : <p className="rounded-lg border border-white/80 bg-white p-3 text-sm text-slate-700">Job sudah diteruskan ke tahap berikutnya. Status dan riwayat checkpoint tercatat di atas.</p>}
    </section>
      : <RetailDispatchForm key={group.id || job.id} job={job} group={group} lines={lines} analysts={analysts} canSend={canSend} execute={execute} busy={busy} />}
  </div>;
}

function RetailJobTimeline({ group, task }: { group: Row; task?: Row }) {
  const preparedAt = task?.retail_penugasan?.disiapkan_pada;
  const prepared = Boolean(task && (preparedAt || task.status !== "MENUNGGU_LAB"));
  const steps = [
    { title: "Job dibentuk dari KJL", date: group.created_at, detail: "Lingkup dan DPM ditetapkan", state: "done" },
    { title: "Job dikirim ke Laboratorium", date: task?.dibuat_pada, detail: task ? (task.pembuat?.nama ? `Dikirim oleh ${task.pembuat.nama}` : "Masuk antrean Laboratorium") : "Checkpoint saat ini · lengkapi form pengiriman di bawah", state: task ? "done" : "current" },
    { title: "Persiapan Laboratorium", date: preparedAt, detail: prepared ? "Data persiapan disimpan" : task ? "Checkpoint saat ini · isi batch/blending lalu kirim ke Analis" : "Menunggu Job diterima Laboratorium", state: prepared ? "done" : task ? "current" : "pending" },
  ];
  return <section className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-semibold text-slate-900">Riwayat dan checkpoint Job</h4><span className="text-xs text-muted-foreground">Urutan proses Retail</span></div>
    <ol className="mt-3 grid gap-3 md:grid-cols-3">
      {steps.map((step, index) => <li key={step.title} className={`relative rounded-lg border p-3 ${step.state === "current" ? "border-sky-300 bg-sky-50" : step.state === "done" ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-slate-50/70"}`}>
        <div className="flex items-start gap-2.5"><span className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${step.state === "current" ? "bg-sky-700 text-white" : step.state === "done" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>{step.state === "done" ? "✓" : index + 1}</span><div className="min-w-0"><p className="text-sm font-medium text-slate-900">{step.title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{step.detail}</p>{step.date && <time className="mt-1 block text-[11px] text-slate-500">{formatRetailTimelineDate(step.date)}</time>}</div></div>
      </li>)}
    </ol>
    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">Setelah persiapan Lab: Analis mengunggah hasil → Lab memverifikasi → Ketua Kelompok memverifikasi → LHU disusun.</p>
  </section>;
}

function formatRetailTimelineDate(value: unknown) {
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function RetailDispatchForm({ job, group, lines, analysts, canSend, execute, busy }: {
  job: Row; group: Row; lines: Row[]; analysts: Row[]; canSend: boolean; execute: Execute; busy: string;
}) {
  const samples: Row[] = job.perconto_list ?? [];
  const preferred = [...new Set(lines.flatMap((line) => line.analis_ids ?? []))];
  const options = [...analysts]
    .sort((a, b) => {
      const priority = (analyst: Row) => preferred.includes(analyst.id) ? 2 : analyst.unit_kerja?.id === group.unit_kerja?.id ? 1 : 0;
      return priority(b) - priority(a);
    });
  const [analystId, setAnalystId] = useState("");
  const [labId, setLabId] = useState("");
  const [completionDate, setCompletionDate] = useState("");
  const [sampleIds, setSampleIds] = useState<string[]>(() => {
    const linked = new Set(lines.map((line) => line.perconto_id).filter(Boolean));
    return samples.filter((sample) => linked.has(sample.id) || samples.length === 1).map((sample) => sample.id);
  });
  const labsQuery = useQuery({
    queryKey: ["pengujian", "lab-aktif", job.id, group.id],
    queryFn: async () => {
      const response = await requestHrisApi<{ data?: Row[] }>(`/api/pengujian/jobs/RETAIL/${job.id}/laboratorium${group.id ? `?alokasi=${group.id}` : ""}`);
      return response.data ?? [];
    },
  });
  const labs = labsQuery.data ?? [];
  const selectedAnalyst = analystId || (options.length === 1 ? options[0].id : "");
  const selectedLab = labId || (labs.length === 1 ? labs[0].id : "");
  const key = `retail-kirim-lab:${job.id}:${group.id}`;
  async function send(event: FormEvent) {
    event.preventDefault();
    await execute(key, () => requestHrisApi(`/api/pengujian/jobs/RETAIL/${job.id}/tugas`, {
      method: "POST",
      body: JSON.stringify({
        retail_job_alokasi_id: group.id || undefined,
        analis_id: selectedAnalyst,
        laboratorium_id: selectedLab || undefined,
        perconto_ids: sampleIds,
        tanggal_selesai: completionDate || undefined,
      }),
    }), "Job diserahkan ke Laboratorium untuk persiapan.");
  }
  return (
    <form className="space-y-4 rounded-xl border bg-white p-4" onSubmit={send}>
      <div><h4 className="font-semibold">Kirim Job ke Laboratorium</h4><p className="mt-1 text-sm text-muted-foreground">Pilih perconto yang digunakan, Laboratorium tujuan, dan Analis yang akan menerima Job setelah Lab menyelesaikan persiapannya.</p></div>
      {!canSend && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Pengiriman Job tersedia setelah perconto diterima dan hanya dapat dicatat oleh PJU Admin, Ketua Kelompok, atau Superadmin.</p>}
      {!lines.length && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Job ini belum memiliki rincian layanan KJL.</p>}
      {!!samples.length && <fieldset className="space-y-2 rounded-lg border p-3">
        <legend className="px-1 text-sm font-medium">Pilih perconto untuk Job ini</legend>
        {samples.map((sample) => <label key={sample.id} className="flex items-start gap-2 text-sm">
          <input className="mt-1" type="checkbox" checked={sampleIds.includes(sample.id)} onChange={(event) => {
            setSampleIds((current) => event.target.checked ? [...current, sample.id] : current.filter((id) => id !== sample.id));
          }} />
          <span>{sample.nomor_perconto} · {sample.sifat_perconto} <span className="text-muted-foreground">({sample.jumlah} {sample.satuan})</span></span>
        </label>)}
        <p className="text-xs text-muted-foreground">Perconto yang sama dapat dipilih pada Job lain dalam order ini.</p>
      </fieldset>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">Analis tujuan *
          <FilterCombobox
            options={options.map((analyst) => ({ value: String(analyst.id), label: String(analyst.nama ?? "Analis"), badges: preferred.includes(analyst.id) ? ["Rencana KJL"] : [] }))}
            value={selectedAnalyst}
            onValueChange={setAnalystId}
            label={options.length ? "Pilih Analis" : "Tidak ada Analis aktif"}
            disabled={!options.length}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">Laboratorium
          <FilterCombobox
            options={labs.map((lab) => ({ value: String(lab.id), label: String(lab.nama ?? "Laboratorium") }))}
            value={selectedLab}
            onValueChange={setLabId}
            label={labsQuery.isLoading ? "Memuat laboratorium…" : labsQuery.isError ? "Gagal memuat laboratorium" : labs.length ? "Pilih laboratorium" : "Belum ada laboratorium aktif"}
            disabled={labsQuery.isLoading || labsQuery.isError || !labs.length}
          />
        </label>
        <label className="grid gap-1 text-sm">Tanggal selesai yang direncanakan <Input value={completionDate} type="date" onChange={(event) => setCompletionDate(event.target.value)} /></label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!canSend || !selectedAnalyst || !sampleIds.length || !selectedLab || !lines.length || labsQuery.isLoading || labsQuery.isError || busy === key}>{busy === key ? "Mengirim ke Laboratorium…" : "Kirim ke Laboratorium"}</Button>
      </div>
    </form>
  );
}

export function RetailLabPreparation({ job, tasks, busy, execute, readOnly = false }: {
  job: Row; tasks: Row[]; busy: string; execute: Execute; readOnly?: boolean;
}) {
  const pending = tasks.filter((task) => task.status === "MENUNGGU_LAB");
  if (!pending.length) return <p className="rounded-lg border bg-slate-50 p-4 text-sm text-muted-foreground">Belum ada Job Retail yang menunggu persiapan Laboratorium.</p>;
  return <div className="space-y-4">{pending.map((task) => <RetailLabPreparationForm key={task.id} job={job} task={task} busy={busy} execute={execute} readOnly={readOnly} />)}</div>;
}

function RetailLabPreparationForm({ job, task, busy, execute, readOnly }: {
  job: Row; task: Row; busy: string; execute: Execute; readOnly: boolean;
}) {
  const [batch, setBatch] = useState(String(task.retail_penugasan?.nomor_batch ?? ""));
  const [blendingQty, setBlendingQty] = useState(task.retail_penugasan?.jumlah_blending == null ? "" : String(task.retail_penugasan.jumlah_blending));
  const [blendingDate, setBlendingDate] = useState(String(task.retail_penugasan?.tanggal_blending ?? ""));
  const [samplingDate, setSamplingDate] = useState(String(task.retail_penugasan?.tanggal_sampling ?? ""));
  const lines = (job.nama_layanan_list ?? []).filter((line: Row) => (line.retail_job_alokasi?.id ?? null) === (task.retail_job_alokasi_id ?? null));
  const key = `retail-lab-analis:${task.id}`;
  async function send(event: FormEvent) {
    event.preventDefault();
    await execute(key, () => requestHrisApi(`/api/pengujian/tugas/${task.id}/retail-kirim-analis`, {
      method: "POST",
      body: JSON.stringify({ nomor_batch: batch || undefined, jumlah_blending: blendingQty ? Number(blendingQty) : undefined, tanggal_blending: blendingDate || undefined, tanggal_sampling: samplingDate || undefined }),
    }), "Persiapan Laboratorium selesai. Job dikirim ke Analis.");
  }
  return <form onSubmit={send} className="space-y-4 rounded-xl border border-indigo-200 bg-white p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Persiapan Laboratorium</p><h3 className="mt-1 font-semibold">{task.retail_job_alokasi?.nomor_job ?? job.nomor_job} · {task.nama_tugas}</h3><p className="mt-1 text-sm text-muted-foreground">Tujuan: {task.retail_penugasan?.laboratorium ?? "Laboratorium belum ditentukan"} · Analis: {task.analis?.nama ?? "Belum ditentukan"}</p></div><StatusBadge status={task.status}>{retailTaskStatusLabels[String(task.status)] ?? "Menunggu persiapan Laboratorium"}</StatusBadge></div>
    <RetailKjlSummary lines={lines} />
    <RetailSampleList samples={retailTaskSamples(job, task)} />
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Nomor batch<Input value={batch} maxLength={100} onChange={(event) => setBatch(event.target.value)} disabled={readOnly} /></label>
      <label className="grid gap-1 text-sm">Jumlah blending<Input value={blendingQty} type="number" min="0.001" step="0.001" onChange={(event) => setBlendingQty(event.target.value)} disabled={readOnly} /></label>
      <label className="grid gap-1 text-sm">Tanggal blending<Input value={blendingDate} type="date" onChange={(event) => setBlendingDate(event.target.value)} disabled={readOnly} /></label>
      <label className="grid gap-1 text-sm">Tanggal sampling<Input value={samplingDate} type="date" onChange={(event) => setSamplingDate(event.target.value)} disabled={readOnly} /></label>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-950"><span>Setelah dikirim, Job muncul di antrean Analis tujuan untuk diterima dan diunggah hasilnya.</span><Button type="submit" disabled={readOnly || busy === key}>{busy === key ? "Mengirim…" : "Simpan persiapan & kirim ke Analis"}</Button></div>
  </form>;
}

function retailTaskSamples(job: Row, task: Row): Row[] {
  const ids: string[] = task.retail_penugasan?.perconto_ids ?? [];
  const samples: Row[] = job.perconto_list ?? [];
  return ids.length ? samples.filter((sample) => ids.includes(sample.id)) : samples;
}

export function RetailLhuEditor({ samples, lines, rows, onChange, metadata }: {
  samples: Row[]; lines: Row[]; rows: DraftRow[]; onChange: (rows: DraftRow[]) => void;
  metadata: Array<[string, string]>;
}) {
  function update(index: number, patch: Partial<DraftRow>) {
    onChange(rows.map((row, current) => current === index ? { ...row, ...patch } : row));
  }
  const hints: Record<string, string> = {
    "Laboratorium uji": "Terisi dari penugasan Job.", "Laboratorium": "Terisi dari penugasan Job.",
    "Ref No. PP": "Terisi dari kontrak/KJL.", "Kelompok": "Terisi dari DPM pemilik Job.",
    "Jenis / Type": "Terisi dari perconto yang diterima.", "Tanggal diterima / Received Date": "Terisi dari penerimaan pertama.",
  };
  return <section className="space-y-5 rounded-xl border bg-white p-4 sm:p-5 md:col-span-2 xl:col-span-3">
    <h4 className="font-semibold">Data Perconto / Sample Data</h4>
    <div className="grid gap-4 sm:grid-cols-2">
      {metadata.map(([label, value]) => <label key={label} className="grid min-w-0 gap-1.5 text-sm font-medium">{label}
        <Input readOnly value={value || "-"} title={value} className="bg-slate-50" />
        {hints[label] && <span className="text-xs font-normal text-muted-foreground">{hints[label]}</span>}
      </label>)}
    </div>
    <div className="rounded-lg border border-sky-100 border-l-4 border-l-sky-600 bg-sky-50 px-3 py-2.5 text-sm font-semibold text-sky-950">Rincian Pengujian</div>
    <p className="text-sm text-muted-foreground">Periksa perconto, penetapan, dan metode dari KJL Job ini. Lengkapi tanggal analisis dan satuan untuk laporan.</p>
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[1000px] text-sm">
        <thead className="bg-sky-50 text-left text-[11px] uppercase tracking-wide text-slate-600"><tr>
          {["Nomor perconto", "Penetapan", "Metode / teknik", "Tanggal analisis", "Satuan", "Aksi"].map((label) => <th key={label} className="px-3 py-3 font-semibold">{label}</th>)}
        </tr></thead>
        <tbody className="divide-y">{rows.map((row, index) => <tr key={index}>
          <td className="w-[190px] min-w-[190px] p-3"><FilterCombobox value={row.perconto_id} onValueChange={(value) => update(index, { perconto_id: value })} label="Pilih perconto" options={samples.map((sample) => ({ value: sample.id, label: sample.nomor_perconto, description: sample.sifat_perconto }))} /></td>
          <td className="min-w-[170px] p-3"><Input aria-label={`Penetapan baris ${index + 1}`} required maxLength={300} value={row.penetapan} onChange={(event) => update(index, { penetapan: event.target.value })} /></td>
          <td className="w-[320px] min-w-[260px] p-3"><FilterCombobox value={row.layanan_id} label="Pilih metode / teknik" options={lines.map((line) => ({ value: line.id, label: [line.metode_uji_master?.nama ?? line.parameter_uji ?? line.nama_layanan, line.metode_uji_master?.deskripsi ?? line.metode_uji].filter(Boolean).join(" - ") }))} onValueChange={(value) => {
            const line = lines.find((entry) => entry.id === value);
            update(index, { layanan_id: value, penetapan: line?.parameter_uji ?? line?.metode_uji_master?.nama ?? line?.nama_layanan ?? "", satuan: line?.metode_uji_master?.satuan ?? "" });
          }} /></td>
          <td className="min-w-[165px] p-3"><Input aria-label={`Tanggal analisis baris ${index + 1}`} required type="date" value={row.tanggal_analisis} onChange={(event) => update(index, { tanggal_analisis: event.target.value })} /></td>
          <td className="min-w-[100px] p-3"><Input aria-label={`Satuan baris ${index + 1}`} maxLength={40} value={row.satuan} onChange={(event) => update(index, { satuan: event.target.value })} /></td>
          <td className="p-3"><Button type="button" variant="outline" size="sm" onClick={() => onChange(rows.filter((_, current) => current !== index))}>Hapus</Button></td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <p className="p-5 text-sm text-muted-foreground">Tambahkan baris rincian pengujian untuk menyusun LHU.</p>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-xs text-muted-foreground">{rows.length} rincian pengujian. Tambahkan baris jika ada perconto tambahan dalam Job ini.</p>
      <Button type="button" variant="outline" size="sm" disabled={!samples.length || !lines.length || rows.length >= 200} onClick={() => onChange([...rows, {
        perconto_id: samples[0].id, layanan_id: lines[0].id, penetapan: lines[0].parameter_uji ?? lines[0].nama_layanan,
        tanggal_analisis: rows[0]?.tanggal_analisis ?? "", satuan: lines[0].metode_uji_master?.satuan ?? "",
      }])}>Tambah baris</Button>
    </div>
  </section>;
}
