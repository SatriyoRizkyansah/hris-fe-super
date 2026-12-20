export type KategoriJob =
  | "LABORATORIUM"
  | "STUDI"
  | "KALIBRASI"
  | "TENAGA_AHLI"
  | "SPECIAL_CASE";

export type JenisBuktiHasilJob = "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL";

export const kategoriJobOptions: Array<{ value: KategoriJob; label: string }> = [
  { value: "STUDI", label: "Jasa Studi" },
  { value: "KALIBRASI", label: "Jasa Kalibrasi" },
  { value: "LABORATORIUM", label: "Pengujian Laboratorium" },
  { value: "TENAGA_AHLI", label: "Perbantuan Tenaga Ahli" },
  { value: "SPECIAL_CASE", label: "Special Case" },
];

export function jobCategoryLabel(value?: string | null) {
  const category = String(value ?? "").trim();
  const label = kategoriJobOptions.find((option) => option.value === category)?.label;
  if (label) return label;
  const legacyLabels: Record<string, string> = {
    KAJIAN: "Kajian",
    DOMINAN_LAB: "Dominan Laboratorium",
    DOMINAN_STUDI: "Dominan Jasa Studi",
  };
  return legacyLabels[category] ?? "Jenis layanan belum ditetapkan";
}

export function jobSampleRequirementLabel(categoryValue?: string | null, adaSampel?: boolean | null) {
  const category = String(categoryValue ?? "").trim();
  if (category !== "STUDI" && category !== "DOMINAN_STUDI") return null;
  if (adaSampel === true) return "Dengan sampel";
  if (adaSampel === false) return "Tanpa sampel";
  return "Kebutuhan sampel belum ditentukan";
}

export const jobOutputOptions: Array<{ value: JenisBuktiHasilJob; label: string }> = [
  { value: "LHU", label: "Laporan Hasil Uji (LHU)" },
  { value: "LHS", label: "Laporan Hasil Studi (LHS)" },
  { value: "SERTIFIKAT_KALIBRASI", label: "Sertifikat Kalibrasi" },
  { value: "LAPORAN_TENAGA_AHLI", label: "Laporan Pelaksanaan Jasa Tenaga Ahli" },
  { value: "DOKUMEN_HASIL", label: "Laporan/dokumen hasil" },
];

export const specialCaseOutputOptions = jobOutputOptions.filter((item) =>
  ["LHU", "LHS", "DOKUMEN_HASIL"].includes(item.value),
);

export function jobNeedsSampleAnswer(category?: string | null) {
  // Old categories are retained for viewing/editing historical Jobs only.
  return ["LABORATORIUM", "STUDI", "DOMINAN_LAB", "DOMINAN_STUDI"].includes(category ?? "");
}

export function jobWorkflowIsComplete(category?: string | null, sample?: boolean | null, output?: string | null) {
  if (!category) return false;
  if (category === "SPECIAL_CASE") return ["LHU", "LHS", "DOKUMEN_HASIL"].includes(output ?? "");
  if (jobNeedsSampleAnswer(category)) return sample != null;
  return Boolean(inferJobOutput(category, sample) || output);
}

export function sampleForJobOutput(category?: string | null, output?: string | null): boolean | null | undefined {
  if (category !== "SPECIAL_CASE") return undefined;
  if (output === "LHU") return true;
  if (output === "LHS") return false;
  return null;
}

export function inferJobOutput(category?: string | null, sample?: boolean | null): JenisBuktiHasilJob | null {
  if (category === "KALIBRASI") return "SERTIFIKAT_KALIBRASI";
  if (category === "TENAGA_AHLI") return "DOKUMEN_HASIL";
  if ((category === "LABORATORIUM" || category === "STUDI") && sample === true) return "LHU";
  if ((category === "LABORATORIUM" || category === "STUDI") && sample === false) return "LHS";
  if (category === "DOMINAN_LAB" && sample === true) return "LHU";
  if (category === "DOMINAN_STUDI" && sample === false) return "LHS";
  return null;
}

export function jobOutputLabel(value?: string | null) {
  return jobOutputOptions.find((item) => item.value === value)?.label ?? "Belum ditetapkan";
}
