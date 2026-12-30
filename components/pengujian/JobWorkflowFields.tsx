"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import {
  inferJobOutput,
  jobNeedsSampleAnswer,
  jobOutputLabel,
  jobOutputOptions,
  specialCaseOutputOptions,
  type JenisBuktiHasilJob,
} from "@/lib/pengujian/job-workflow";

export function JobWorkflowFields({
  category,
  sample,
  output,
  onSampleChange,
  onOutputChange,
}: {
  category?: string | null;
  sample?: boolean | null;
  output?: string | null;
  onSampleChange: (value: boolean | null) => void;
  onOutputChange: (value: JenisBuktiHasilJob | null) => void;
}) {
  if (!category) return null;
  const specialCase = category === "SPECIAL_CASE";
  const asksSample = jobNeedsSampleAnswer(category);
  const inferred = inferJobOutput(category, sample);
  const effectiveOutput = inferred ?? output ?? null;
  const unresolvedSample = asksSample && sample == null;

  if (specialCase) {
    return (
      <div className="grid gap-3 rounded-lg border border-sky-200 bg-sky-50/60 p-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          <span>Luaran wajib Job *</span>
          <FilterCombobox
            options={[{ value: "", label: "Pilih keluaran hasil" }, ...specialCaseOutputOptions.map((item) => ({ value: item.value, label: item.label }))]}
            value={output ?? ""}
            onValueChange={(value) => {
              const selected = (value || null) as JenisBuktiHasilJob | null;
              onOutputChange(selected);
            }}
            label="Pilih keluaran hasil Special Case"
          />
          <span className="text-xs font-normal text-muted-foreground">Pilih dokumen yang harus tersedia sebelum Job dapat diajukan selesai dan ditagihkan.</span>
        </label>
        <div className="rounded-md border border-sky-200 bg-background px-3 py-2 text-sm">
          <p className="font-medium">Luaran dan alur Job</p>
          <p className="mt-1 text-muted-foreground">{output === "LHU" ? "Menggunakan sampel → LHU" : output === "LHS" ? "Tanpa sampel → LHS" : output === "DOKUMEN_HASIL" ? "Pelaksanaan pekerjaan → unggah laporan/dokumen hasil" : "Pilih jenis keluaran untuk menentukan alur Job."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
      {asksSample ? (
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          <span>Apakah Job menggunakan sampel? *</span>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 font-normal"
            value={sample == null ? "" : String(sample)}
            onChange={(event) => onSampleChange(event.target.value === "" ? null : event.target.value === "true")}
          >
            <option value="">Pilih jawaban</option>
            <option value="true">Ya, memakai sampel</option>
            <option value="false">Tidak memakai sampel</option>
          </select>
        </label>
      ) : (
        <div className="rounded-md border border-dashed bg-background px-3 py-2 text-sm">
          <p className="font-medium">Pertanyaan sampel</p>
          <p className="mt-1 text-xs text-muted-foreground">Tidak berlaku untuk kategori pekerjaan ini.</p>
        </div>
      )}

      {inferred ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
          <p className="font-medium">Luaran wajib Job</p>
          <p className="mt-1">{jobOutputLabel(inferred)}</p>
          <p className="mt-1 text-xs text-emerald-800">{category === "TENAGA_AHLI" ? "Tenaga ahli melaksanakan pekerjaan, lalu mengunggah laporan/dokumen hasil." : "Ditentukan otomatis dari jenis pekerjaan dan jawaban sampel."}</p>
        </div>
      ) : (
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          <span>Luaran wajib Job</span>
          <FilterCombobox
            options={[
              { value: "", label: "Belum ditetapkan" },
              ...jobOutputOptions.filter((item) => item.value !== "LHU" || sample === true).map((item) => ({ value: item.value, label: item.label })),
            ]}
            value={output ?? ""}
            onValueChange={(value) => onOutputChange((value || null) as JenisBuktiHasilJob | null)}
            label="Pilih keluaran hasil"
          />
          <span className="text-xs font-normal text-muted-foreground">
            {unresolvedSample
              ? "Pilih jawaban sampel dahulu; keluaran yang sudah pasti akan diisi otomatis."
              : "Pilih dokumen hasil yang harus diverifikasi sebelum Job selesai dan dapat ditagihkan."}
          </span>
        </label>
      )}

      {unresolvedSample && (
        <Alert className="sm:col-span-2">
          <AlertDescription>Jawab pertanyaan sampel sebelum menyimpan Job. Sistem tidak akan menebak keluaran hasil untuk kategori yang belum memiliki aturan pasti.</AlertDescription>
        </Alert>
      )}
      {!inferred && output && (
        <p className="text-xs text-muted-foreground sm:col-span-2">Keluaran yang dipilih: {jobOutputLabel(output)}.</p>
      )}
    </div>
  );
}
