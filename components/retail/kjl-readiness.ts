type Row = Record<string, any>;

export function kjlLineMappings(line: Row): Row[] {
  const mappings = line.tarif_master?.mapping_pengujian_list;
  return Array.isArray(mappings) ? mappings : [];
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
  const missing: string[] = [];
  if (items.length === 0) {
    missing.push("Rincian layanan KJL belum dikirim.");
  } else {
    const withoutGroup = items.filter((line) => !kjlLineGroup(line)).length;
    const withoutMethod = items.filter((line) => !kjlLineMethod(line)).length;
    if (withoutGroup) missing.push(`Kelompok/ruang lingkup belum terpetakan pada ${withoutGroup} dari ${items.length} rincian.`);
    if (withoutMethod) missing.push(`Metode uji belum dicantumkan pada ${withoutMethod} dari ${items.length} rincian.`);
  }
  const tasks = kjlAnalystTasks(job);
  const assignedTasks = tasks.filter((task) => task.analis?.nama);
  const analysts = [...new Set(assignedTasks.map((task) => String(task.analis.nama)))];
  return {
    ready: missing.length === 0,
    missing,
    itemCount: items.length,
    groupCount: items.filter((line) => kjlLineGroup(line)).length,
    methodCount: items.filter((line) => kjlLineMethod(line)).length,
    taskCount: tasks.length,
    assignedTaskCount: assignedTasks.length,
    analysts,
  };
}
