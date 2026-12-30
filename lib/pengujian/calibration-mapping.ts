import { calibrationMappingReferences } from "@/lib/pengujian/mapping-kalibrasi-jltv2";

export type CalibrationField = "rentang_ukur" | "peralatan_standar" | "acuan_metode_kalibrasi";

const instrumentAliases: Record<string, string[]> = {
  "Anak Timbangan E2": ["anak timbangan"],
  "Timbangan Analitik": ["timbangan analitik"],
  "POVA (PISTON-OPERATED VOLUMETRIC APPARATUS) (Micropipette, Dispenser)": ["pova", "piston-operated volumetric apparatus", "micropip", "dispenser"],
  Buret: ["buret"],
  "Pipet Volume": ["pipet volume"],
  "Labu Ukur": ["labu ukur"],
  "Gelas Ukur": ["gelas ukur"],
  "Pipet Ukur": ["pipet ukur"],
  "Centrifuge Tube": ["centrifuge tube"],
  "Pressure Gauge": ["pressure gauge"],
  "Test Gauge": ["test gauge"],
  "Termometer Gelas (Liquid in Glass Thermometer)": ["termometer gelas", "liquid in glass"],
  "Temperatur Enklosur Water Bath Oil Bath Incubator Oven Furnace": ["water bath", "oil bath", "incubator", "oven", "furnace", "enklosur"],
  "Sensor Temperatur dengan Unit Display": ["sensor temperatur"],
};

function normalize(value: unknown) {
  return String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("id-ID").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function unique(values: string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function rangesFromMapping(raw: string) {
  const number = "-?\\d+(?:[.,]\\d+)?";
  const unit = "(?:µL|μL|mL|kg|g|psi)";
  const rangeWithUnits = `${number}\\s*${unit}\\s*~\\s*${number}\\s*${unit}`;
  const temperatureRange = `(?:Ambient|${number})\\s*~\\s*${number}\\s*°?\\s*C`;
  const rangeWithFinalUnit = `${number}\\s*~\\s*${number}\\s*${unit}`;
  const single = `${number}\\s*(?:${unit}|°\\s*C)`;
  const matcher = new RegExp(`(?:${rangeWithUnits}|${temperatureRange}|${rangeWithFinalUnit}|${single})`, "gi");
  return unique([...raw.matchAll(matcher)].map(([value]) => value.replace(/\s*~\s*/g, " ~ ").replace(/\s+/g, " ").replace(/\s*°\s*C/gi, "°C")));
}

function standardsFromMapping(raw: string) {
  return unique(raw.split(/\s*,\s*|\s+dan\s+/i));
}

function methodsFromMapping(raw: string) {
  const starts = /(?=(?:Edwin C\. Morris|OIML R|ISO TAG|CSIRO|IS\/ISO|JCGM|ISO\/FDIS|AS \d|Australian Standard|British Standard|BS EN|ASTM|JGCM|JIS Z))/g;
  const methods = raw.split(starts).map((value) => value.trim()).filter(Boolean);
  return unique(methods.length ? methods : [raw]);
}

export function calibrationReferencesForTariff(tariff?: Record<string, any> | null) {
  if (!tariff) return { mapped: false, rentangUkur: [], peralatanStandar: [], acuanMetode: [], alatTerkait: [] };
  const search = normalize(`${tariff?.nama_layanan ?? ""} ${tariff?.path_layanan ?? ""} ${tariff?.kategori ?? ""}`);
  const mapped = calibrationMappingReferences.filter((reference) => {
    const aliases = instrumentAliases[reference.alat] ?? [reference.alat];
    return aliases.some((alias) => search.includes(normalize(alias)));
  });
  return {
    mapped: mapped.length > 0,
    rentangUkur: unique(mapped.flatMap((reference) => rangesFromMapping(reference.rentangUkur))),
    peralatanStandar: unique(mapped.flatMap((reference) => standardsFromMapping(reference.peralatanStandar))),
    acuanMetode: unique(mapped.flatMap((reference) => methodsFromMapping(reference.acuanMetode))),
    alatTerkait: unique(mapped.map((reference) => reference.alat)),
  };
}

export function calibrationFieldLabel(field: CalibrationField) {
  if (field === "rentang_ukur") return "Rentang ukur";
  if (field === "peralatan_standar") return "Peralatan standar";
  return "Acuan metode kalibrasi";
}

