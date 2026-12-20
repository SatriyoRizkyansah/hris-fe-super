type Row = Record<string, any>;

export function kjlLineMappings(line: Row): Row[] {
  const mappings = [
    ...(Array.isArray(line.tarif_master?.mapping_pengujian_list) ? line.tarif_master.mapping_pengujian_list : []),
    ...(Array.isArray(line.metode_uji_master?.mapping_list) ? line.metode_uji_master.mapping_list : []),
  ];
  if (!mappings.length) return [];
  const methodId = String(line.metode_uji_id ?? "");
  const normalize = (value: unknown) => String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
  const methodNames = [line.metode_uji, line.metode_uji_master?.deskripsi, line.metode_uji_master?.nama].map(normalize).filter(Boolean);
  const unique = new Map<string, Row>();
  for (const item of mappings) {
    const key = String(item.id ?? `${item.bahan_produk}|${item.nama_pengujian}|${item.metode}`);
    if (unique.has(key)) continue;
    if (item.tarif_retail_id && String(item.tarif_retail_id) !== String(line.tarif_retail_id ?? "")) continue;
    const itemMethodId = String(item.metode_uji_id ?? item.metode_uji?.id ?? "");
    if (itemMethodId && itemMethodId !== methodId) continue;
    const itemMethod = normalize(item.metode ?? item.metode_uji?.deskripsi ?? item.metode_uji?.nama);
    if (!itemMethodId && itemMethod && !methodNames.includes(itemMethod)) continue;
    if (!itemMethodId && !itemMethod && !item.tarif_retail_id) continue;
    unique.set(key, item);
  }
  return [...unique.values()];
}

export function kjlLineMethod(line: Row): string {
  const mapping = kjlLineMappings(line).find((item) => item.metode_uji?.nama || item.metode || item.metode_uji?.kode);
  return String(
    line.metode_uji ||
      line.metode_uji_master?.nama ||
      line.tarif_master?.metode_uji ||
      mapping?.metode_uji?.nama ||
      mapping?.metode ||
      mapping?.metode_uji?.kode ||
      "",
  ).trim();
}

export function kjlLineGroup(line: Row): string {
  const mapping = kjlLineMappings(line).find((item) => item.kelompok?.nama || item.kelompok_layanan || item.unit_kerja?.nama_unit);
  return String(
    mapping?.kelompok?.nama ||
      mapping?.kelompok_layanan ||
      mapping?.unit_kerja?.nama_unit ||
      line.tarif_master?.unit_kerja?.nama_unit ||
      "",
  ).trim();
}

export function kjlAnalystTasks(job: Row): Row[] {
  const tasks = job.pengujian_proses?.tugas;
  return Array.isArray(tasks) ? tasks : [];
}

export function kjlReadiness(job: Row) {
  const items: Row[] = Array.isArray(job.rincian_layanan) ? job.rincian_layanan : [];
  const isCalibration = job.kategori_job === "KALIBRASI";
  const sampleBased = job.ada_sampel === true && !isCalibration;
  const missing: string[] = [];
  if (items.length === 0) {
    missing.push("Rincian layanan KJL belum dikirim.");
  } else {
    const withoutGroup = items.filter((line) => !kjlLineGroup(line)).length;
    const withoutMethod = items.filter((line) => !kjlLineMethod(line)).length;
    if (isCalibration) {
      const withoutRange = items.filter((line) => !hasSelection(line.kalibrasi_rentang_ukur)).length;
      const withoutStandard = items.filter((line) => !hasSelection(line.kalibrasi_peralatan_standar)).length;
      const withoutCalibrationReference = items.filter((line) => !hasSelection(line.kalibrasi_acuan_metode)).length;
      const withoutAnalyst = items.filter((line) => !Array.isArray(line.analis_list) || line.analis_list.length === 0).length;
      if (withoutRange) missing.push(`Rentang ukur belum ditetapkan pada ${withoutRange} dari ${items.length} rincian.`);
      if (withoutStandard) missing.push(`Peralatan standar belum ditetapkan pada ${withoutStandard} dari ${items.length} rincian.`);
      if (withoutCalibrationReference) missing.push(`Acuan metode kalibrasi belum ditetapkan pada ${withoutCalibrationReference} dari ${items.length} rincian.`);
      if (withoutAnalyst) missing.push(`Pelaksana analis belum ditetapkan pada ${withoutAnalyst} dari ${items.length} rincian.`);
    } else {
      if (withoutGroup) missing.push(`Kelompok/ruang lingkup belum terpetakan pada ${withoutGroup} dari ${items.length} rincian.`);
      if (withoutMethod) missing.push(`Metode uji belum dicantumkan pada ${withoutMethod} dari ${items.length} rincian.`);
    }
    if (sampleBased) {
      const withoutMapping = items.filter((line) => kjlLineMappings(line).length === 0).length;
      const withoutAnalyst = items.filter((line) => !Array.isArray(line.analis_list) || line.analis_list.length === 0).length;
      if (withoutMapping) missing.push(`Mapping produk/sifat uji untuk metode belum tersedia pada ${withoutMapping} dari ${items.length} rincian.`);
      if (withoutAnalyst) missing.push(`Pelaksana analis belum ditetapkan pada ${withoutAnalyst} dari ${items.length} rincian.`);
    }
  }
  const tasks = kjlAnalystTasks(job);
  const plannedAnalysts = items.flatMap((line) => (line.analis_list ?? []).map((entry: Row) => entry.analis?.nama).filter(Boolean));
  const assignedTasks = tasks.filter((task) => task.analis?.nama);
  const analysts = [...new Set([...plannedAnalysts, ...assignedTasks.map((task) => String(task.analis.nama))])];
  return {
    ready: missing.length === 0,
    missing,
    itemCount: items.length,
    isCalibration,
    groupCount: items.filter((line) => kjlLineGroup(line)).length,
    methodCount: items.filter((line) => kjlLineMethod(line)).length,
    mappingCount: items.filter((line) => kjlLineMappings(line).length > 0).length,
    calibrationPlanCount: items.filter((line) => hasSelection(line.kalibrasi_rentang_ukur) && hasSelection(line.kalibrasi_peralatan_standar) && hasSelection(line.kalibrasi_acuan_metode)).length,
    plannedAnalystCount: items.filter((line) => (line.analis_list ?? []).length > 0).length,
    taskCount: tasks.length,
    assignedTaskCount: assignedTasks.length,
    analysts,
  };
}

function hasSelection(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "string" ? value.trim().length > 0 : Boolean(value);
}
