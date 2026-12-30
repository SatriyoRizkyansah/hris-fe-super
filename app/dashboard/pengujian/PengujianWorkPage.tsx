"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ArrowRight, Beaker, Check, ClipboardCheck, FileClock, FileText, FlaskConical, PackageCheck, RefreshCw, ShieldCheck, Undo2, UsersRound } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/table/DataTable";
import { apiErrorMessage, requestHrisApi, requestHrisPdfPreview, uploadHrisFile } from "@/lib/hris/api";
import { useCurrentUser } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { SatuanSelect } from "@/lib/pengujian/satuan";
import { WorkflowDiagram, type WorkflowAction, type WorkflowStage } from "@/components/common/WorkflowDiagram";
import { inferJobOutput, jobNeedsSampleAnswer, jobOutputLabel, jobOutputOptions, type JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";

import { RetailKjlSummary, RetailLabHandoff, RetailLhuEditor, RetailSampleList, type DraftRow } from "./RetailTechnicalForms";

type View = "dashboard" | "sampel" | "pembagian" | "serah-lab" | "lab-perconto" | "analis" | "laboratorium" | "distribusi" | "laporan" | "verifikasi" | "detail";
type AnyRow = Record<string, any>;
type Job = {
  kjl_status?: string | null;
  id: string;
  sumber: "PROYEK" | "RETAIL";
  nomor_job: string;
  nama_job?: string | null;
  nama_pekerjaan?: string | null;
  nama_proyek?: string | null;
  nama_pelanggan?: string | null;
  alamat_pelanggan?: string | null;
  no_kontrak?: string | null;
  nomor_order_pilt?: string | null;
  nama_client?: string | null;
  kategori_job?: string | null;
  nomor_surat_permohonan?: string | null;
  referensi_kontrak?: string | null;
  tanggal_permohonan?: string | null;
  nama_layanan_list?: AnyRow[];
  status_proyek?: string | null;
  parent_id?: string | null;
  parent_label?: string | null;
  proyek_id?: string | null;
  perconto_list?: AnyRow[];
  related_jobs?: Job[];
  unit?: { id?: string; nama_unit?: string; kode_unit?: string; program_nama?: string | null } | null;
  ada_sampel: boolean | null;
  jenis_bukti_hasil: JenisBuktiHasilJob | null;
  status_pelaksanaan: string;
  updated_at?: string;
  queue_task?: AnyRow;
  retail_scope_id?: string | null;
  retail_job_alokasi_list?: AnyRow[];
  kontrak_id?: string | null;
  mengikuti_flow_jlt?: boolean;
  proses?: AnyRow | null;
  laporan_terakhir?: AnyRow | null;
  riwayat_laporan?: AnyRow[];
  sertifikat_kalibrasi_list?: AnyRow[];
};
type QueueTableRow = {
  id: string;
  job: Job;
  relatedJobs: Job[];
  sumber: string;
  jenis_laporan: string;
  status: string;
  status_job: string;
  updated_at: string;
  task?: AnyRow;
};
type QuickVerificationTarget = {
  job: Job;
  evidence: AnyRow;
  kind: "LAPORAN" | "SERTIFIKAT";
};

const selectControlClass = "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40";
const textareaControlClass = "min-h-20 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm leading-5 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40";

function outputOfJob(job: Pick<Job, "kategori_job" | "ada_sampel" | "jenis_bukti_hasil">): JenisBuktiHasilJob | null {
  return inferJobOutput(job.kategori_job, job.ada_sampel) ?? job.jenis_bukti_hasil;
}

function rowsOf(value: unknown): AnyRow[] {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Array.isArray(current)) return current;
    if (Array.isArray(current.data)) return current.data;
    current = current.data;
  }
  return [];
}

function calibrationServiceLine(line: AnyRow) {
  const calibrationDetails = [line.kalibrasi_rentang_ukur, line.kalibrasi_peralatan_standar, line.kalibrasi_acuan_metode]
    .some((value) => value != null && value !== "" && (!Array.isArray(value) || value.length > 0));
  const servicePath = [line.kategori_layanan, line.kategori, line.katalog_layanan_path, line.katalog_layanan?.nama, line.nama_layanan]
    .filter(Boolean)
    .join(" ");
  return calibrationDetails || /kalibrasi/i.test(servicePath);
}

function isCalibrationJob(job?: Partial<Job> | null) {
  if (!job) return false;
  return job.kategori_job === "KALIBRASI"
    || outputOfJob(job as Pick<Job, "kategori_job" | "ada_sampel" | "jenis_bukti_hasil">) === "SERTIFIKAT_KALIBRASI"
    || Boolean(job.nama_layanan_list?.length && job.nama_layanan_list.every(calibrationServiceLine));
}

function jobCategoryDisplay(job: Job) {
  if (isCalibrationJob(job)) return "Jasa Kalibrasi";
  if (job.kategori_job) return categoryJobLabel(job.kategori_job);
  if (job.jenis_bukti_hasil === "LHU") return "Pengujian Laboratorium";
  if (job.jenis_bukti_hasil === "LHS") return "Jasa Studi";
  return categoryJobLabel(job.kategori_job);
}

const mappingStopWords = new Set([
  "analisa", "analisis", "kandungan", "pengujian", "pengukuran", "uji", "dalam", "pada", "untuk", "dengan", "yang", "dan", "dari", "atau", "serta", "terhadap", "secara", "jenis", "sifat", "parameter", "sample", "sampel",
]);

function mappingTokens(value: unknown) {
  return String(value ?? "")
    .normalize("NFKD")
    .toLocaleLowerCase("id-ID")
    .match(/[a-z0-9]+/g)
    ?.filter((token) => token.length > 2 && !mappingStopWords.has(token)) ?? [];
}

function mappingConflictsWithLine(mapping: AnyRow, line: AnyRow) {
  const lineMethodId = String(line.metode_uji_id ?? "");
  const mappingMethodId = String(mapping.metode_uji_id ?? mapping.metode_uji?.id ?? "");
  if (mapping.tarif_retail_id && line.tarif_retail_id && String(mapping.tarif_retail_id) !== String(line.tarif_retail_id)) return true;
  if (mapping.unit_kerja_id && line.unit_kerja_id && String(mapping.unit_kerja_id) !== String(line.unit_kerja_id)) return true;
  if (mappingMethodId && lineMethodId && mappingMethodId !== lineMethodId) return true;
  const lineMethod = String(line.metode_uji ?? line.metode_uji_master?.deskripsi ?? line.metode_uji_master?.nama ?? "").trim().toLocaleLowerCase("id-ID");
  const mappingMethod = String(mapping.metode ?? mapping.metode_uji?.deskripsi ?? mapping.metode_uji?.nama ?? "").trim().toLocaleLowerCase("id-ID");
  return Boolean(lineMethod && mappingMethod && lineMethod !== mappingMethod && !lineMethod.includes(mappingMethod) && !mappingMethod.includes(lineMethod));
}

function mappingMatchesLine(mapping: AnyRow, line: AnyRow) {
  if (mappingConflictsWithLine(mapping, line)) return false;
  const lineMethodId = String(line.metode_uji_id ?? "");
  const mappingMethodId = String(mapping.metode_uji_id ?? mapping.metode_uji?.id ?? "");
  const lineMethod = String(line.metode_uji ?? line.metode_uji_master?.deskripsi ?? line.metode_uji_master?.nama ?? "").trim().toLocaleLowerCase("id-ID");
  const mappingMethod = String(mapping.metode ?? mapping.metode_uji?.deskripsi ?? mapping.metode_uji?.nama ?? "").trim().toLocaleLowerCase("id-ID");

  const explicitLink = Boolean(
    (mapping.tarif_retail_id && line.tarif_retail_id && String(mapping.tarif_retail_id) === String(line.tarif_retail_id))
    || (mapping.unit_kerja_id && line.unit_kerja_id && String(mapping.unit_kerja_id) === String(line.unit_kerja_id))
    || (mappingMethodId && lineMethodId && mappingMethodId === lineMethodId)
    || (lineMethod && mappingMethod && (lineMethod === mappingMethod || lineMethod.includes(mappingMethod) || mappingMethod.includes(lineMethod))),
  );
  return explicitLink;
}

function semanticMappingScore(mapping: AnyRow, line: AnyRow) {
  const queryTokens = new Set(mappingTokens([line.nama_layanan, line.parameter_uji, line.metode_uji, line.metode_uji_master?.nama, line.metode_uji_master?.deskripsi].filter(Boolean).join(" ")));
  if (!queryTokens.size) return 0;
  const mappingText = [mapping.bahan_produk, mapping.nama_pengujian, mapping.metode, mapping.metode_uji?.nama, mapping.metode_uji?.deskripsi].filter(Boolean).join(" ");
  const candidateTokens = new Set(mappingTokens(mappingText));
  let score = 0;
  for (const token of queryTokens) if (candidateTokens.has(token)) score += token.length >= 7 ? 2 : 1;
  const minimum = queryTokens.size >= 3 ? 2 : 1;
  return score >= minimum ? score : 0;
}

function mappingOptionsForJob(mappingOptions: AnyRow[], job?: Job) {
  if (!job || job.sumber !== "RETAIL") return { options: mappingOptions, mode: "general" as const };
  const serviceLines = job.nama_layanan_list ?? [];
  const explicitlyLinked = mappingOptions.filter((mapping) => serviceLines.some((line) => mappingMatchesLine(mapping, line)));
  const unresolvedLines = serviceLines.filter((line) => !mappingOptions.some((mapping) => mappingMatchesLine(mapping, line)));

  const semantic = mappingOptions
    .map((mapping) => ({ mapping, score: unresolvedLines.reduce((best, line) => mappingConflictsWithLine(mapping, line) ? best : Math.max(best, semanticMappingScore(mapping, line)), 0) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.mapping);
  if (explicitlyLinked.length) {
    const options = [...new Map([...explicitlyLinked, ...semantic].map((mapping) => [String(mapping.id), mapping])).values()];
    return { options, mode: semantic.length ? "mixed" as const : "linked" as const };
  }
  if (semantic.length) return { options: semantic, mode: "semantic" as const };

  return { options: mappingOptions, mode: "search" as const };
}

function dataOf<T>(value: unknown): T | null {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (Object.prototype.hasOwnProperty.call(current, "data")) {
      current = current.data;
      continue;
    }
    return current as T;
  }
  return null;
}

function paginationOf(value: unknown) {
  let current: any = value;
  for (let i = 0; i < 5 && current && typeof current === "object"; i += 1) {
    if (current.pagination) return current.pagination;
    if (current.data && typeof current.data === "object" && !Array.isArray(current.data)) {
      current = current.data;
      continue;
    }
    break;
  }
  return { page: 1, limit: 25, total_datas: 0, total_pages: 1 };
}

async function fetchMasterPercontoCatalog() {
  const path = (page: number) => `/api/master-pengujian/referensi?jenis=PERCONTO&status=AKTIF&page=${page}&limit=100`;
  const firstPage = await requestHrisApi(path(1));
  const totalPages = Math.max(1, Number(paginationOf(firstPage).total_pages) || 1);
  if (totalPages === 1) return rowsOf(firstPage);
  const remaining = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) => requestHrisApi(path(index + 2))));
  return [firstPage, ...remaining].flatMap(rowsOf);
}

function queueStage(view: View) {
  const stages: Partial<Record<View, string>> = {
    sampel: "SAMPEL",
    pembagian: "PEMBAGIAN",
    "serah-lab": "SERAH_LAB",
    "lab-perconto": "LAB_PERCONTO",
    analis: "ANALIS",
    laboratorium: "LAB_PEMERIKSAAN",
    distribusi: "DISTRIBUSI",
    laporan: "LAPORAN",
    verifikasi: "VERIFIKASI",
  };
  return stages[view] ?? "SEMUA";
}

function dateToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function dateLabel(value: unknown) {
  if (!value) return "Belum tercatat";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? "Belum tercatat"
    : date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function statusLabel(value: unknown) {
  if (value === "BELUM_DIKIRIM_KE_LAB") return "Belum dikirim ke Lab";
  if (value === "SIAP_DISUSUN_LHS") return "Siap Disusun LHS";
  if (value === "SIAP_DISUSUN_HASIL") return "Siap Disusun Dokumen Hasil";
  if (value === "DRAFT") return "Draf";
  if (value === "MENUNGGU_KETUA_KELOMPOK") return "Menunggu Ketua Kelompok";
  if (value === "DISETUJUI_KETUA") return "Disetujui Ketua Kelompok";
  if (value === "MENUNGGU_L1") return "Menunggu Koordinator";
  if (value === "MENUNGGU_L2") return "Menunggu Kepala Balai";
  if (value === "L2") return "Kepala Balai";
  return String(value ?? "BELUM DIPROSES")
    .replaceAll("_", " ")
    .toLocaleLowerCase("id-ID")
    .replace(/(^|\s)\S/g, (letter) => letter.toLocaleUpperCase("id-ID"));
}

function statusTone(value: unknown) {
  const status = String(value ?? "").toLocaleUpperCase("id-ID").replaceAll(" ", "_");
  if (/DITOLAK|DIBATALKAN|PERLU_REVISI|PERLU_PERBAIKAN|DITARIK|GAGAL/.test(status)) return "border-rose-200 bg-rose-50 text-rose-800";
  if (status.includes("MENUNGGU") || status.startsWith("BELUM") || status.includes("SEBAGIAN") || status.includes("PERLU_")) return "border-amber-200 bg-amber-50 text-amber-900";
  if (/FINAL_VERIFIED|DISETUJUI|SETUJU|DIVERIFIKASI|DITERBITKAN|TERBIT|DITERIMA|TERCATAT|TUGAS_SELESAI|SELESAI|LUNAS/.test(status)) return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (/DALAM_|PENGUJIAN|PENERBITAN|DIBAGIKAN|DITUGASKAN|DIDISTRIBUSIKAN|DIKIRIM|DIPROSES|DIAJUKAN|SIAP_/.test(status)) return "border-sky-200 bg-sky-50 text-sky-800";
  return "border-slate-200 bg-slate-100 text-slate-700";
}

function StatusBadge({ status, label, className = "", compact = false }: { status: unknown; label?: string; className?: string; compact?: boolean }) {
  const displayLabel = label ?? statusLabel(status);
  return (
    <span
      title={displayLabel}
      className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border font-semibold ${compact ? "h-6 max-w-[10.5rem] px-2 text-[11px] leading-none" : "px-2.5 py-1 text-xs leading-4"} ${statusTone(status)} ${className}`}
    >
      <span aria-hidden className={`shrink-0 rounded-full bg-current ${compact ? "h-1 w-1" : "h-1.5 w-1.5"}`} />
      <span className={compact ? "min-w-0 truncate" : ""}>{displayLabel}</span>
    </span>
  );
}

function categoryJobLabel(value: unknown) {
  const labels: Record<string, string> = {
    LABORATORIUM: "Pengujian Laboratorium",
    STUDI: "Jasa Studi",
    KAJIAN: "Kajian",
    DOMINAN_LAB: "Dominan Laboratorium",
    DOMINAN_STUDI: "Dominan Studi",
    KALIBRASI: "Jasa Kalibrasi",
    TENAGA_AHLI: "Perbantuan Tenaga Ahli",
    SPECIAL_CASE: "Special Case",
  };
  return labels[String(value ?? "").toLocaleUpperCase("id-ID")] ?? "Belum ditentukan";
}

function unitLabel(unit?: Job["unit"]) {
  if (!unit) return "Belum tercatat";
  return [unit.kode_unit, unit.nama_unit].filter(Boolean).join(" · ") || "Belum tercatat";
}

function sampleReceived(job: Job) {
  return Boolean(job.perconto_list?.length || job.proses?.tanggal_sampel_diterima || job.proses?.status === "MENUNGGU_PEMBAGIAN" || job.proses?.tugas?.length);
}

function needsPhysicalReceipt(job: Job) {
  return Boolean(job.ada_sampel) || isCalibrationJob(job);
}

function latestCalibrationCertificates(job: Job) {
  const latest = new Map<string, AnyRow>();
  for (const certificate of job.sertifikat_kalibrasi_list ?? []) {
    if (!latest.has(String(certificate.perconto_id))) latest.set(String(certificate.perconto_id), certificate);
  }
  return [...latest.values()];
}

function quickVerificationTarget(job: Job, role: string, currentUserId: string): QuickVerificationTarget | null {
  if (outputOfJob(job) === "SERTIFIKAT_KALIBRASI") {
    const genericEvidence = job.laporan_terakhir;
    if (genericEvidence && ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1"].includes(String(genericEvidence.status))) {
      const roleCanReview = role === "superadmin" || (genericEvidence.status === "MENUNGGU_KETUA_KELOMPOK" && role === "ketua_kelompok") || (genericEvidence.status === "MENUNGGU_L1" && role === "koordinator");
      const isUploader = genericEvidence.diunggah_oleh_id === currentUserId && role !== "superadmin";
      if (roleCanReview && !isUploader) return { job, evidence: genericEvidence, kind: "LAPORAN" };
    }
    const stageRole: Record<string, string> = {
      MENUNGGU_KETUA_KELOMPOK: "ketua_kelompok",
      MENUNGGU_L1: "koordinator",
      MENUNGGU_L2: "pimpinan",
    };
    const evidence = latestCalibrationCertificates(job).find((certificate) => {
      const status = String(certificate.status ?? "");
      return Boolean(stageRole[status] && (role === "superadmin" || role === stageRole[status]));
    });
    return evidence ? { job, evidence, kind: "SERTIFIKAT" } : null;
  }

  const evidence = job.laporan_terakhir;
  if (!evidence || !["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1"].includes(String(evidence.status))) return null;
  const roleCanReview = role === "superadmin" || (evidence.status === "MENUNGGU_KETUA_KELOMPOK" && role === "ketua_kelompok") || (evidence.status === "MENUNGGU_L1" && role === "koordinator");
  const isUploader = evidence.diunggah_oleh_id === currentUserId && role !== "superadmin";
  return roleCanReview && !isUploader ? { job, evidence, kind: "LAPORAN" } : null;
}

function reportFinal(job: Job) {
  return job.laporan_terakhir?.status === "FINAL_VERIFIED";
}

function jobIsTerminal(job: Job) {
  return job.status_proyek === "SELESAI" || reportFinal(job) || ["SELESAI_TEKNIS", "SIAP_DITAGIH", "INVOICE_DITERBITKAN", "LUNAS", "SELESAI", "DIBATALKAN"].includes(job.status_pelaksanaan);
}

function retailHasUnassignedJob(job: Job) {
  const activeTasks = (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status !== "DITARIK");
  const allocations = job.retail_job_alokasi_list ?? [];
  return allocations.length
    ? allocations.some((allocation) => !activeTasks.some((task: AnyRow) => task.retail_job_alokasi_id === allocation.id))
    : !activeTasks.some((task: AnyRow) => !task.retail_job_alokasi_id);
}

function queueStageStatus(view: View, job: Job) {
  const tasks: AnyRow[] = job.proses?.tugas ?? [];
  const handoffs: AnyRow[] = job.proses?.serah_terima_lab_list ?? [];
  if (view === "sampel") return job.perconto_list?.length ? "PERCONTO_TERCATAT" : "BELUM_DITERIMA";
  if (view === "pembagian") {
    if (job.sumber === "RETAIL" && retailHasUnassignedJob(job)) return "BELUM_DIKIRIM_KE_LAB";
    if (!tasks.length) return "BELUM_DIBAGI";
    if (tasks.every((task) => task.status === "DISETUJUI_KETUA" || task.status === "DITARIK")) return "TUGAS_SELESAI";
    return "TUGAS_DIBAGIKAN";
  }
  if (view === "serah-lab") {
    if (handoffs.some((handoff) => handoff.status === "MENUNGGU_PENERIMAAN")) return "MENUNGGU_PENERIMAAN";
    if (handoffs.some((handoff) => handoff.status === "DITOLAK")) return "ADA_SERAHAN_DITOLAK";
    return handoffs.length ? "DITERIMA_LAB" : "BELUM_DISERAHKAN";
  }
  if (view === "lab-perconto") {
    if (job.sumber === "RETAIL") return tasks.some((task) => task.status === "MENUNGGU_LAB") ? "MENUNGGU_LAB" : "MENUNGGU_DISTRIBUSI";
    if (handoffs.some((handoff) => handoff.status === "MENUNGGU_PENERIMAAN")) return "MENUNGGU_PENERIMAAN";
    if (tasks.some((task) => (task.distribusi_perconto_list ?? []).length)) return "PERCONTO_DIDISTRIBUSIKAN";
    return "MENUNGGU_DISTRIBUSI";
  }
  if (view === "analis" || view === "laboratorium" || view === "distribusi") return job.queue_task?.status ?? job.laporan_terakhir?.status ?? job.proses?.status ?? job.status_pelaksanaan;
  if (outputOfJob(job) === "SERTIFIKAT_KALIBRASI") {
    if (job.laporan_terakhir) return job.laporan_terakhir.status;
    const certificates = latestCalibrationCertificates(job);
    if (view === "laporan") return certificates.find((row) => row.status === "PERLU_REVISI")?.status ?? certificates[0]?.status ?? "SIAP_DISUSUN_HASIL";
    if (view === "verifikasi") return certificates.find((row) => ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"].includes(String(row.status)))?.status ?? "BELUM_DIAJUKAN";
  }
  if (view === "laporan" && outputOfJob(job) === "LHS" && !job.laporan_terakhir) return job.proses?.status === "SIAP_DISUSUN_LHS" ? "SIAP_DISUSUN_LHS" : "MENUNGGU_KETUA_KELOMPOK";
  if (view === "laporan" && outputOfJob(job) && outputOfJob(job) !== "LHU" && !job.laporan_terakhir) return "SIAP_DISUSUN_HASIL";
  if (view === "laporan" || view === "verifikasi") return job.laporan_terakhir?.status ?? job.proses?.status ?? "BELUM_DIAJUKAN";
  return job.laporan_terakhir?.status ?? job.proses?.status ?? job.status_pelaksanaan;
}

function reportStatus(job: Job) {
  if (outputOfJob(job) === "SERTIFIKAT_KALIBRASI") {
    if (job.laporan_terakhir) return String(job.laporan_terakhir.status ?? "BELUM_DIAJUKAN");
    const certificates = latestCalibrationCertificates(job);
    return String(
      certificates.find((row) => ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"].includes(String(row.status)))?.status ??
      certificates.find((row) => row.status === "PERLU_REVISI")?.status ??
      (certificates.length && certificates.every((row) => row.status === "FINAL_VERIFIED") ? "FINAL_VERIFIED" : "BELUM_DIAJUKAN"),
    );
  }
  return String(job.laporan_terakhir?.status ?? "BELUM_DIAJUKAN");
}

function isInTechnicalStage(job: Job) {
  if (job.sumber === "PROYEK" && job.kjl_status && job.kjl_status !== "DISETUJUI") return false;
  return job.sumber === "PROYEK" ? job.status_pelaksanaan === "DALAM_PENGUJIAN" : ["PERMOHONAN_DITERIMA", "PERCONTO_DITERIMA", "PENGUJIAN"].includes(job.status_pelaksanaan);
}

function jobDetailHref(job: Job, stage?: View, returnTo?: string, taskId?: string) {
  const params = new URLSearchParams();
  if (stage) params.set("stage", stage);
  if (returnTo) params.set("kembali", returnTo);
  if (taskId) params.set("tugas", taskId);
  if (job.retail_scope_id) params.set("alokasi", job.retail_scope_id);
  const query = params.toString();
  return `/dashboard/pengujian/job/${job.sumber.toLocaleLowerCase("id-ID")}/${job.id}${query ? `?${query}` : ""}`;
}

const viewPaths: Partial<Record<View, string>> = {
  sampel: "/dashboard/pengujian/sampel",
  pembagian: "/dashboard/pengujian/pembagian",
  "serah-lab": "/dashboard/pengujian/pembagian",
  "lab-perconto": "/dashboard/pengujian/pembagian",
  analis: "/dashboard/pengujian/distribusi",
  laboratorium: "/dashboard/pengujian/distribusi",
  distribusi: "/dashboard/pengujian/distribusi",
  laporan: "/dashboard/pengujian/laboratorium/laporan/lhu",
  verifikasi: "/dashboard/pengujian/laboratorium/laporan/lhu",
};

function sourceLabel(job: Job) {
  return job.sumber === "PROYEK" ? "RO biasa" : "RO retail";
}

function jobTitle(job: Job) {
  if (job.sumber === "RETAIL" && !job.retail_scope_id && !job.queue_task?.retail_job_alokasi_id) {
    const services = (job.nama_layanan_list ?? []).map((item) => String(item.nama_layanan ?? "").trim()).filter(Boolean);
    if (services.length) return services.join(", ");
  }
  return job.nama_job || job.nama_pelanggan || job.nama_proyek || "Job tanpa nama";
}

function uploadedFileUrl(path: unknown) {
  const normalized = String(path ?? "")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "")
    .replace(/^api\//, "");
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/${normalized.startsWith("uploaded/") ? normalized : `uploaded/${normalized}`}`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function printPercontoLabel(sample: AnyRow) {
  const printWindow = window.open("", "_blank", "width=420,height=520");
  const qr = document.getElementById(`qr-${sample.id}`)?.outerHTML;
  if (!printWindow || !qr) return;
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html><head><title>Label ${escapeHtml(sample.nomor_perconto)}</title><style>
    @page { size: 70mm 90mm; margin: 5mm; }
    body { font: 12px Arial, sans-serif; color: #111; text-align: center; }
    .label { border: 1px solid #bbb; border-radius: 8px; padding: 12px; }
    .code { font-size: 18px; font-weight: 700; margin: 0 0 8px; }
    .qr { margin: 8px auto; width: 45mm; height: 45mm; }
    .meta { margin: 5px 0; }
  </style></head><body><section class="label">
    <p class="code">${escapeHtml(sample.nomor_perconto)}</p>
    <div class="qr">${qr}</div>
    <p class="meta">${escapeHtml(sample.sifat_perconto)}</p>
    <p class="meta">${escapeHtml(sample.jumlah)} ${escapeHtml(sample.satuan)}</p>
    <p class="meta">Diterima ${escapeHtml(dateLabel(sample.tanggal_diterima))}</p>
  </section><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close()}</script></body></html>`);
  printWindow.document.close();
}

export default function PengujianWorkPage({ view, source, jobId, detailStage, returnTo, taskId, allocationId, embedded = false, onClose }: { view: View; source?: string; jobId?: string; detailStage?: View; returnTo?: string; taskId?: string; allocationId?: string; embedded?: boolean; onClose?: () => void }) {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const [hasHydrated, setHasHydrated] = useState(false);
  useEffect(() => setHasHydrated(true), []);
  const role = hasHydrated ? String(user.data?.role ?? "").toLowerCase() : "";
  const [busy, setBusy] = useState("");
  const [quickVerification, setQuickVerification] = useState<QuickVerificationTarget | null>(null);
  const [sampleIntakeRowId, setSampleIntakeRowId] = useState<string | null>(null);
  const [quickSampleReady, setQuickSampleReady] = useState(false);
  const [quickVerificationNote, setQuickVerificationNote] = useState("");
  const [quickIssueDate, setQuickIssueDate] = useState(dateToday());
  const [queueState, setQueueState] = useState({
    page: 1,
    limit: 25,
    query: "",
    sumber: "__all",
    unit_id: "__all",
    status: "__all",
    jenis_laporan: "__all",
    tanggal_dari: "",
    tanggal_sampai: "",
  });
  const queueUrlReady = useRef(false);
  const skipQueueUrlSync = useRef(false);
  useEffect(() => {
    if (!hasHydrated || view === "detail") return;
    const params = new URLSearchParams(window.location.search);
    queueUrlReady.current = true;
    skipQueueUrlSync.current = true;
    setQueueState({
      page: Math.max(1, Number(params.get("page") || 1)),
      limit: Math.min(100, Math.max(25, Number(params.get("limit") || 25))),
      query: params.get("query") || "",
      sumber: params.get("sumber") || "__all",
      unit_id: params.get("unit_id") || "__all",
      status: params.get("status") || "__all",
      jenis_laporan: params.get("jenis_laporan") || "__all",
      tanggal_dari: params.get("tanggal_dari") || "",
      tanggal_sampai: params.get("tanggal_sampai") || "",
    });
  }, [hasHydrated, view]);
  useEffect(() => {
    if (!hasHydrated || view === "detail" || !queueUrlReady.current) return;
    if (skipQueueUrlSync.current) {
      skipQueueUrlSync.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (["serah-lab", "lab-perconto", "analis", "laboratorium"].includes(view)) params.set("tahap", view);
    if (queueState.page > 1) params.set("page", String(queueState.page));
    if (queueState.limit !== 25) params.set("limit", String(queueState.limit));
    if (queueState.query) params.set("query", queueState.query);
    if (queueState.sumber !== "__all") params.set("sumber", queueState.sumber);
    if (queueState.unit_id !== "__all") params.set("unit_id", queueState.unit_id);
    if (queueState.status !== "__all") params.set("status", queueState.status);
    if (queueState.jenis_laporan !== "__all") params.set("jenis_laporan", queueState.jenis_laporan);
    if (queueState.tanggal_dari) params.set("tanggal_dari", queueState.tanggal_dari);
    if (queueState.tanggal_sampai) params.set("tanggal_sampai", queueState.tanggal_sampai);
    const query = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, [hasHydrated, queueState, view]);
  function updateQueueState(next: Partial<typeof queueState>) {
    setQueueState((current) => {
      return { ...current, ...next };
    });
  }
  const jobsQuery = useQuery({
    queryKey: view === "dashboard" ? ["pengujian", "jobs"] : ["pengujian", "antrean", view, queueState],
    queryFn: async () =>
      rowsOf(
        await requestHrisApi(
          view === "dashboard"
            ? "/api/pengujian/jobs"
            : `/api/pengujian/antrean?${new URLSearchParams({
                page: String(queueState.page),
                limit: String(queueState.limit),
                tahap: queueStage(view),
                ...(queueState.query ? { query: queueState.query } : {}),
                ...(queueState.sumber !== "__all" ? { sumber: queueState.sumber } : {}),
                ...(queueState.unit_id !== "__all" ? { unit_id: queueState.unit_id } : {}),
                ...(queueState.status !== "__all" ? { status: queueState.status } : {}),
                ...(queueState.jenis_laporan !== "__all" ? { jenis_laporan: queueState.jenis_laporan } : {}),
                ...(queueState.tanggal_dari ? { tanggal_dari: queueState.tanggal_dari } : {}),
                ...(queueState.tanggal_sampai ? { tanggal_sampai: queueState.tanggal_sampai } : {}),
              }).toString()}`,
        ),
      ) as Job[],
    enabled: view !== "detail" && hasHydrated,
    staleTime: 20_000,
    refetchOnMount: "always",
  });
  const jobDetailQuery = useQuery({
    queryKey: ["pengujian", "job-detail", source, jobId],
    queryFn: async () => dataOf<Job>(await requestHrisApi(`/api/pengujian/jobs/${source?.toUpperCase()}/${jobId}`)),
    enabled: view === "detail" && hasHydrated && Boolean(source && jobId),
    staleTime: 10_000,
    refetchOnMount: "always",
  });
  const analystsQuery = useQuery({
    queryKey: ["pengujian", "analis"],
    queryFn: async () => rowsOf(await requestHrisApi("/api/pengujian/analis")),
    enabled: view === "pembagian" || view === "serah-lab" || (view === "detail" && ["pembagian", "serah-lab"].includes(detailStage ?? "")),
  });
  const queueUnitsQuery = useQuery({
    queryKey: ["pengujian", "queue-units"],
    queryFn: async () => rowsOf(await requestHrisApi("/api/pengujian/unit-filter")),
    enabled: view !== "dashboard" && view !== "detail" && hasHydrated,
    staleTime: 60_000,
  });
  const jobs = hasHydrated ? (jobsQuery.data ?? []) : [];
  const jobsLoading = !hasHydrated || (view === "detail" ? jobDetailQuery.isLoading : jobsQuery.isLoading);
  const jobsError = hasHydrated && (view === "detail" ? jobDetailQuery.isError : jobsQuery.isError);
  const selectedJob = view === "detail" ? (jobDetailQuery.data ?? undefined) : jobs.find((job) => job.id === jobId && job.sumber.toLowerCase() === source?.toLowerCase());
  const activeJobs = jobs.filter((job) => !jobIsTerminal(job));
  const completedJobs = jobs.length - activeJobs.length;
  const waitingSample = activeJobs.filter((job) => needsPhysicalReceipt(job) && isInTechnicalStage(job) && (!job.laporan_terakhir || job.laporan_terakhir.status === "PERLU_REVISI"));
  const waitingDistribution = activeJobs.filter((job) => {
    if (!isInTechnicalStage(job) || !job.ada_sampel || (job.laporan_terakhir && job.laporan_terakhir.status !== "PERLU_REVISI")) return false;
    if (job.sumber === "RETAIL") return retailHasUnassignedJob(job);
    return sampleReceived(job) && (!job.proses?.tugas?.length || job.proses?.status === "DALAM_PENGUJIAN");
  });
  const waitingLabHandoff = activeJobs.filter(
    (job) =>
      job.sumber !== "RETAIL" &&
      job.ada_sampel &&
      isInTechnicalStage(job) &&
      (job.perconto_list?.length ?? 0) > 0 &&
      (job.proses?.tugas?.length ?? 0) > 0 &&
      jobCanSendPlannedPerconto(job) &&
      (!job.laporan_terakhir || job.laporan_terakhir.status === "PERLU_REVISI"),
  );
  const stageByRole: Record<string, string[]> = {
    ketua_kelompok: ["MENUNGGU_KETUA_KELOMPOK"],
    koordinator: ["MENUNGGU_L1"],
    pimpinan: ["MENUNGGU_L2"],
    superadmin: ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "MENUNGGU_L2"],
  };
  const waitingVerification = jobs.filter((job) => (stageByRole[role] ?? []).includes(reportStatus(job)));
  const readyReport = activeJobs.filter((job) => {
    const output = outputOfJob(job);
    const tasks = (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status !== "DITARIK");
    const ready = output === "LHU"
      ? tasks.length > 0 && tasks.every((task: AnyRow) => task.status === "DISETUJUI_KETUA")
      : output === "LHS"
        ? job.proses?.status === "SIAP_DISUSUN_LHS"
        : isInTechnicalStage(job);
    return Boolean(output && ready && isInTechnicalStage(job) && ["BELUM_DIAJUKAN", "DRAFT", "PERLU_REVISI"].includes(reportStatus(job)));
  });
  const tasks = activeJobs.filter((job) => job.ada_sampel === true).flatMap((job) => job.proses?.tugas ?? []);
  const waitingLabReceiptCount = activeJobs.reduce((total, job) => total + (job.proses?.serah_terima_lab_list ?? []).filter((handoff: AnyRow) => handoff.status === "MENUNGGU_PENERIMAAN").length, 0);
  const waitingRetailLabPreparationCount = activeJobs.reduce((total, job) => total + (job.proses?.tugas ?? []).filter((task: AnyRow) => job.sumber === "RETAIL" && task.status === "MENUNGGU_LAB").length, 0);
  const waitingLabDistributionCount = activeJobs.reduce((total, job) => total + (job.proses?.tugas ?? []).filter((task: AnyRow) => job.sumber !== "RETAIL" && job.ada_sampel && task.status === "DITUGASKAN" && !(task.distribusi_perconto_list ?? []).length).length, 0);
  const analystActiveTaskCount = tasks.filter((task: AnyRow) => ["DITUGASKAN", "DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(task.status)).length;
  const labReviewTaskCount = tasks.filter((task: AnyRow) => task.status === "MENUNGGU_PEMERIKSAAN_LAB").length;
  const sampleJobCount = activeJobs.filter((job) => outputOfJob(job) === "LHU").length;
  const noSampleJobCount = activeJobs.filter((job) => {
    const output = outputOfJob(job);
    return output && output !== "LHU";
  }).length;
  const canOpen = (allowedRoles: string[]) => role === "superadmin" || allowedRoles.includes(role);
  const flowAction = (allowedRoles: string[], destination: View, label: string, href: string): WorkflowAction | undefined => (canOpen(allowedRoles) && view !== destination ? { label, href } : undefined);
  const flowStages: WorkflowStage[] = [
    {
      title: "Job aktif dan keluaran hasil",
      owner: "PILT / PEMILIK JOB",
      icon: Activity,
      color: "sky",
      summary: "Job proyek atau retail masuk proses teknis setelah diaktifkan.",
      result: jobsLoading ? "Memuat antrean…" : `${activeJobs.length} Job aktif · ${completedJobs} selesai/terminal · ${sampleJobCount} keluaran LHU · ${noSampleJobCount} keluaran non-LHU`,
      next: "Keluaran mengikuti kategori Job dan jawaban sampel. Kombinasi yang belum memiliki aturan tetap berstatus belum ditetapkan sampai dipilih.",
    },
    {
      title: "Penerimaan sampel / alat",
      owner: "PILT",
      icon: PackageCheck,
      color: "sky",
      summary: "PILT mencatat sampel untuk pengujian atau alat pelanggan untuk kalibrasi. Jenisnya mengikuti Job.",
      result: jobsLoading ? "Memuat antrean…" : `${waitingSample.length} Job pada antrean PILT`,
      next: "Pengujian dengan LHU melanjutkan sampel ke pembagian dan distribusi Analis. Kalibrasi mencatat alat pelanggan lalu mengikuti penyusunan Sertifikat Kalibrasi, tanpa alur distribusi sampel LHU.",
    },
    {
      title: "Penugasan Job / kirim ke Lab",
      owner: "PJU ADMIN / LABORATORIUM",
      icon: UsersRound,
      color: "violet",
      summary: "Job pengujian LHU memakai tugas Analis dan rencana sampel. Kalibrasi, LHS, serta dokumen lain memakai jalur dokumen hasil masing-masing.",
      result: jobsLoading ? "Memuat antrean…" : `${waitingDistribution.length} Job menunggu penugasan / pengiriman`,
      next: "Retail: kirim Job ke Lab. Proyek reguler: bagikan tugas Analis. Job keluar dari antrean ini setelah tugas Retail dikirim ke Lab.",
    },
    {
      title: "Serah-terima perconto proyek",
      owner: "PJU ADMIN / KETUA KELOMPOK",
      icon: PackageCheck,
      color: "amber",
      summary: "Tahap ini hanya untuk Proyek reguler yang menyerahkan perconto fisik sesuai rencana. Retail mengirim Job dari halaman Penugasan Job.",
      result: jobsLoading ? "Memuat antrean…" : `${waitingLabHandoff.length} Job Proyek memiliki perconto tersisa untuk diserahkan`,
      next: "Setelah perconto Proyek diterima Lab, lanjutkan distribusi fisik. Untuk Retail, pengiriman Job sudah dilakukan pada tahap Penugasan Job.",
    },
    {
      title: "Persiapan Laboratorium",
      owner: "LABORATORIUM",
      icon: FlaskConical,
      color: "indigo",
      summary: "Proyek reguler: Lab menerima dan membagi perconto ke tugas Analis. Retail: Lab mencatat batch, blending, dan sampling sebelum mengirim Job.",
      result: jobsLoading ? "Memuat antrean…" : `${waitingRetailLabPreparationCount} Job Retail menunggu persiapan · ${waitingLabReceiptCount} serah-terima reguler menunggu · ${waitingLabDistributionCount} tugas reguler menunggu distribusi`,
      next: "Tugas Proyek reguler sudah terlihat di antrean Analis sejak dibagikan, tetapi baru bisa dimulai setelah perconto diterima. Tugas Retail masuk setelah Lab mengirim Job.",
    },
    {
      title: "Pekerjaan Analis",
      owner: "ANALIS",
      icon: Beaker,
      color: "violet",
      summary: "Tugas Proyek reguler berasal dari pembagian Job; tugas Retail berasal dari pengiriman Laboratorium. Analis mencatat pekerjaan dan mengirim hasil untuk diperiksa Lab.",
      result: jobsLoading ? "Memuat antrean…" : `${analystActiveTaskCount} tugas aktif`,
      next: "Jumlah aktual harus sesuai satuan dan tidak melebihi jumlah yang ditugaskan atau diterima. Hasil diteruskan ke Laboratorium.",
    },
    {
      title: "Pemeriksaan hasil Analis",
      owner: "LABORATORIUM",
      icon: ClipboardCheck,
      color: "indigo",
      summary: "Khusus LHU: Laboratorium memeriksa hasil tiap tugas Analis. Sertifikat dan laporan non-LHU tidak menunggu persetujuan tugas Analis.",
      result: jobsLoading ? "Memuat antrean…" : `${labReviewTaskCount} hasil menunggu pemeriksaan`,
      next: "Retail: setelah Job dibagi, Job dikirim ke Laboratorium. Lab mencatat blending dan mengirimkan Job ke Analis. Hasil yang disetujui Lab diteruskan ke Ketua Kelompok sebelum LHU disusun.",
    },
    {
      title: "Penyusunan dokumen hasil",
      owner: "LABORATORIUM · KETUA KELOMPOK · PILT",
      icon: FileText,
      color: "indigo",
      summary: "Kelola Sertifikat Kalibrasi, LHU, LHS, dan penyerahan dokumen dalam daftar terpisah sesuai keluaran Job.",
      result: jobsLoading ? "Memuat antrean…" : `${readyReport.length} Job siap dibuatkan laporan`,
      next: "Pilih Buat LHU atau dokumen lain untuk melihat Job yang memenuhi prasyarat. Hasil yang sudah dibuat tampil bersama status verifikasi dan penerbitannya.",
    },
    {
      title: "Verifikasi laporan final",
      owner: "LHU: KETUA KELOMPOK → KOORDINATOR · DOKUMEN LAIN: KOORDINATOR",
      icon: ShieldCheck,
      color: "emerald",
      summary: "Retail: Ketua Kelompok memverifikasi hasil Job sebelum penyusunan LHU. LHU yang sudah disusun diverifikasi Koordinator. Dokumen lainnya mengikuti jenis keluaran Job.",
      result: jobsLoading ? "Memuat antrean…" : `${waitingVerification.length} laporan menunggu role aktif`,
      next: "Setelah verifikasi Koordinator, laporan menjadi bukti hasil final. Persetujuan L2 Pimpinan tidak digunakan pada alur saat ini.",
    },
  ];
  const flowActions: (WorkflowAction | undefined)[] = [
    undefined,
    flowAction(["pilt", "pilt_penerimaan_sampel"], "sampel", "Buka antrean PILT", "/dashboard/pengujian/sampel"),
    flowAction(["pju_admin", "laboratorium", "ketua_kelompok"], "pembagian", "Buka penugasan / kirim Job", "/dashboard/pengujian/pembagian"),
    flowAction(["pju_admin", "ketua_kelompok"], "serah-lab", "Buka Pembagian & Persiapan Perconto", "/dashboard/pengujian/pembagian"),
    flowAction(["laboratorium"], "lab-perconto", "Buka Pembagian & Persiapan Perconto", "/dashboard/pengujian/pembagian"),
    flowAction(["analis"], "analis", "Buka Pekerjaan Analis", "/dashboard/pengujian/distribusi"),
    flowAction(["laboratorium", "ketua_kelompok"], "laboratorium", "Buka validasi hasil Job", "/dashboard/pengujian/distribusi"),
    flowAction(["laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"], "laporan", "Buka Laporan Hasil Uji", "/dashboard/pengujian/laboratorium/laporan/lhu"),
  ];
  const initialFlowStage: Record<View, number> = {
    dashboard: 0,
    sampel: 1,
    pembagian: 2,
    "serah-lab": 3,
    "lab-perconto": 4,
    analis: 5,
    laboratorium: 6,
    distribusi: 6,
    laporan: 7,
    verifikasi: 8,
    detail: 0,
  };

  const filteredJobs = useMemo(() => {
    if (view === "detail") return selectedJob ? [selectedJob] : [];
    return jobs;
  }, [view, jobs, selectedJob]);

  const queuePageMeta = paginationOf(jobsQuery.data);
  useEffect(() => {
    if (view === "dashboard" || view === "detail" || jobsQuery.isLoading) return;
    if (queuePageMeta.page && queuePageMeta.page !== queueState.page) {
      setQueueState((current) => ({ ...current, page: queuePageMeta.page }));
    }
  }, [jobsQuery.isLoading, queuePageMeta.page, queueState.page, view]);
  const queueRows = useMemo<QueueTableRow[]>(() => {
    const mapped = new Map<string, Job[]>();
    for (const job of filteredJobs) {
      const isTaskQueue = view === "analis" || view === "laboratorium" || view === "distribusi";
      const key = view === "sampel" ? `${job.sumber}:${job.parent_id ?? job.id}` : isTaskQueue && job.queue_task ? `${job.sumber}:${job.id}:${job.queue_task.id}` : `${job.sumber}:${job.id}:${job.retail_scope_id ?? ""}`;
      mapped.set(key, [...(mapped.get(key) ?? []), job]);
    }
    return Array.from(mapped, ([id, relatedJobs]) => {
      const job = relatedJobs[0];
      return {
        id,
        job,
        relatedJobs: view === "sampel" && job.related_jobs?.length ? job.related_jobs : relatedJobs,
        sumber: job.sumber,
        jenis_laporan: job.jenis_bukti_hasil ?? "",
        status: queueStageStatus(view, job),
        status_job: view === "sampel"
          ? `${relatedJobs.filter((related) => jobIsTerminal(related)).length} dari ${relatedJobs.length} Job selesai`
          : job.status_pelaksanaan,
        updated_at: job.updated_at ?? "",
        task: job.queue_task,
      };
    });
  }, [filteredJobs, view]);
  const queueReturnHref = useMemo(() => {
    const params = new URLSearchParams();
    if (["serah-lab", "lab-perconto", "analis", "laboratorium"].includes(view)) params.set("tahap", view);
    if (queueState.page > 1) params.set("page", String(queueState.page));
    if (queueState.limit !== 25) params.set("limit", String(queueState.limit));
    if (queueState.query) params.set("query", queueState.query);
    if (queueState.sumber !== "__all") params.set("sumber", queueState.sumber);
    if (queueState.unit_id !== "__all") params.set("unit_id", queueState.unit_id);
    if (queueState.status !== "__all") params.set("status", queueState.status);
    if (queueState.jenis_laporan !== "__all") params.set("jenis_laporan", queueState.jenis_laporan);
    if (queueState.tanggal_dari) params.set("tanggal_dari", queueState.tanggal_dari);
    if (queueState.tanggal_sampai) params.set("tanggal_sampai", queueState.tanggal_sampai);
    const search = params.toString();
    return `${viewPaths[view] ?? "/dashboard/pengujian"}${search ? `?${search}` : ""}`;
  }, [queueState, view]);
  const safeDetailReturnHref = returnTo?.startsWith("/dashboard/") ? returnTo : "/dashboard/pengujian/pembagian";
  const retailPlanWorkspaceHref = selectedJob?.sumber === "RETAIL"
    ? `/dashboard/proyek/${encodeURIComponent(selectedJob.id)}?${new URLSearchParams({ kembali: safeDetailReturnHref }).toString()}`
    : "";
  const retailPlanHasJobs = Boolean(selectedJob?.retail_scope_id || selectedJob?.retail_job_alokasi_list?.length);

  const jobAction = use_mutation<unknown, Error, { action: () => Promise<unknown>; message: string }>({
    tag: "pengujian",
    method: "job-action",
    mutationFn: ({ action }) => action(),
    invalidateKeys: [["pengujian"]],
    successMessage: (_, { message }) => message,
  });

  async function execute(key: string, action: () => Promise<unknown>, message: string) {
    setBusy(key);
    try {
      await jobAction.mutateAsync({ action, message });
    } catch {
      // use_mutation mengirim pesan error dari API ke notifikasi bersama.
    } finally {
      setBusy("");
    }
  }

  async function submitQuickSample(job: Job, values: Record<string, unknown>) {
    const busyKey = `perconto:${job.parent_id ?? job.id}`;
    setBusy(busyKey);
    try {
      const response = await requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/perconto`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      const responseMessage = response && typeof response === "object" && "message" in response && typeof response.message === "string"
        ? response.message.trim()
        : "";
      window.dispatchEvent(new CustomEvent("api:success", { detail: { message: responseMessage || `${isCalibrationJob(job) ? "Alat kalibrasi" : "Perconto"} diterima dan ID/QR dibuat.` } }));
      await queryClient.invalidateQueries({ queryKey: ["pengujian"] }).catch(() => undefined);
      setSampleIntakeRowId(null);
      setQuickSampleReady(false);
    } catch (error) {
      window.dispatchEvent(new CustomEvent("api:error", { detail: { error } }));
    } finally {
      setBusy("");
    }
  }

  function openQuickVerification(target: QuickVerificationTarget) {
    setQuickVerification(target);
    setQuickVerificationNote("");
    setQuickIssueDate(target.evidence.tanggal_terbit ? String(target.evidence.tanggal_terbit).slice(0, 10) : dateToday());
  }

  async function submitQuickVerification(decision: "SETUJU" | "PERLU_REVISI") {
    const target = quickVerification;
    if (!target || busy) return;
    if (decision === "PERLU_REVISI" && !quickVerificationNote.trim()) return;

    const { job, evidence, kind } = target;
    const busyKey = `quick-verifikasi:${evidence.id}`;
    const stage = String(evidence.status ?? "");
    const path = kind === "SERTIFIKAT"
      ? `/api/pengujian/jobs/${job.sumber}/${job.id}/sertifikat-kalibrasi/${evidence.id}/verifikasi`
      : job.sumber === "PROYEK"
        ? `/api/proyek/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`
        : `/api/retail/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`;

    setBusy(busyKey);
    try {
      const body = kind === "SERTIFIKAT"
        ? {
            keputusan: decision,
            ...(quickVerificationNote.trim() ? { catatan: quickVerificationNote.trim() } : {}),
            ...(stage === "MENUNGGU_L2" ? { tanggal_terbit: quickIssueDate } : {}),
          }
        : { keputusan: decision, catatan: quickVerificationNote.trim() };
      const response = await requestHrisApi(path, { method: "POST", body: JSON.stringify(body) });
      const responseMessage = response && typeof response === "object" && "message" in response && typeof response.message === "string"
        ? response.message.trim()
        : "";
      window.dispatchEvent(new CustomEvent("api:success", {
        detail: { message: responseMessage || (decision === "SETUJU" ? "Dokumen berhasil diverifikasi." : "Dokumen dikembalikan untuk revisi.") },
      }));
      await queryClient.invalidateQueries({ queryKey: ["pengujian"] }).catch(() => undefined);
      setQuickVerification(null);
      setQuickVerificationNote("");
    } catch (error) {
      window.dispatchEvent(new CustomEvent("api:error", { detail: { error } }));
    } finally {
      setBusy("");
    }
  }

  const heading: Record<View, { title: string; description: string; icon: any }> = {
    dashboard: {
      title: "Alur Pengujian Job",
      description: "Pantau pekerjaan teknis proyek dan Retail dari alur sampel hingga dokumen hasil diverifikasi.",
      icon: Activity,
    },
    sampel: {
      title: "Penerimaan Perconto",
      description: "PILT mencatat satu atau beberapa perconto pada proyek/order saat sampel fisik tiba. Setiap perconto mendapat ID dan QR.",
      icon: PackageCheck,
    },
    pembagian: {
      title: "Pembagian Job & Persiapan Perconto",
      description: "Proyek reguler: bagikan tugas, rencanakan perconto, serahkan ke Lab, lalu Lab mencatat penerimaan dan distribusinya. Retail: kirim Job ke Lab, lalu catat persiapan Lab sebelum Analis mulai bekerja.",
      icon: PackageCheck,
    },
    "serah-lab": {
      title: "Serah-terima Perconto Proyek",
      description: "Khusus Proyek reguler: serahkan sisa perconto fisik sesuai rencana ke Laboratorium. Pengiriman Job Retail sudah dilakukan pada tahap Penugasan Job.",
      icon: PackageCheck,
    },
    "lab-perconto": {
      title: "Persiapan Laboratorium",
      description: "Proyek reguler: konfirmasi penerimaan dan distribusikan perconto ke tugas Analis. Retail: catat batch, blending, dan sampling, lalu kirim Job ke Analis tujuan.",
      icon: FlaskConical,
    },
    analis: {
      title: "Pekerjaan Analis",
      description: "Tugas Proyek reguler berasal dari Penugasan Job; tugas Retail masuk setelah dikirim Laboratorium. Untuk tugas yang memerlukan sampel, terima semua perconto sebelum memulai analisis.",
      icon: Beaker,
    },
    laboratorium: {
      title: "Pemeriksaan Laboratorium",
      description: "Periksa dokumen hasil Analis. Setujui hasil Job atau kembalikan dengan catatan revisi.",
      icon: FlaskConical,
    },
    distribusi: {
      title: "Pekerjaan dan validasi Job",
      description: "Pantau tugas Analis, pemeriksaan Laboratorium, dan validasi Ketua Kelompok sesuai akses role aktif.",
      icon: ClipboardCheck,
    },
    laporan: {
      title: "Penyusunan dokumen hasil",
      description: "Susun dokumen sesuai keluaran Job. LHU menunggu seluruh hasil tugas Analis disetujui.",
      icon: FileText,
    },
    verifikasi: {
      title: "Verifikasi hasil Job dan dokumen hasil",
      description: "Untuk Retail, Ketua Kelompok memeriksa hasil Job setelah disetujui Lab. Setelah itu Laboratorium menyusun LHU untuk verifikasi Koordinator. Proyek reguler tetap memakai checkpoint LHU.",
      icon: ShieldCheck,
    },
    detail: {
      title: "Detail Job Pengujian",
      description: "Tinjau pekerjaan pada tahap aktif dan lanjutkan prosesnya.",
      icon: FileText,
    },
  };
  const HeaderIcon = heading[view].icon;
  const queueFilters = [
    {
      field: "sumber",
      label: "Sumber",
      options: [
        { label: "Semua sumber", value: "__all" },
        { label: "RO biasa", value: "PROYEK" },
        { label: "RO retail", value: "RETAIL" },
      ],
    },
    {
      field: "unit_id",
      label: "Unit / DPM",
      options: [
        { label: "Semua unit", value: "__all" },
        ...(queueUnitsQuery.data ?? []).map((unit: AnyRow) => ({
          label: `${unit.kode_unit} · ${unit.nama_unit}`,
          value: unit.id,
        })),
      ],
    },
    {
      field: "jenis_laporan",
      label: "Jalur laporan",
      options: [
        { label: "Semua jalur", value: "__all" },
        ...jobOutputOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
    {
      field: "status",
      label: "Status",
      options: [
        { label: "Semua status", value: "__all" },
        ...["BELUM_DIMULAI", "DALAM_PENGUJIAN", "MENUNGGU_VERIFIKASI_HASIL", "SELESAI_TEKNIS", "PERMOHONAN_DITERIMA", "PERCONTO_DITERIMA", "PENGUJIAN", "LHU_TERBIT", "SIAP_DITAGIH", "INVOICE_DITERBITKAN", "LUNAS", "SELESAI", "DIBATALKAN", "MENUNGGU_LAB", "DITUGASKAN", "DALAM_ANALISIS", "MENUNGGU_PEMERIKSAAN_LAB", "DISETUJUI_LAB", "DISETUJUI_KETUA", "DITARIK", "MENUNGGU_PENERIMAAN", "DITERIMA", "DITERIMA_SEBAGIAN", "DITOLAK", "PERLU_PERBAIKAN", "SIAP_DISUSUN_HASIL", "SIAP_DISUSUN_LHS", "BELUM_DIAJUKAN", "DRAFT", "PERLU_REVISI", "MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1", "FINAL_VERIFIED"].map((value) => ({
          label: statusLabel(value),
          value,
        })),
      ],
    },
  ];
  const tableColumns = [
    {
      key: "pekerjaan",
      header: view === "sampel" ? "Kontrak / order" : view === "analis" || view === "laboratorium" ? "Tugas Analis" : view === "distribusi" ? "Tugas / Job" : "Job",
      render: (row: QueueTableRow) => {
        if (view !== "sampel") return (
          <div className="min-w-52">
            <p className="font-medium">{row.task ? row.task.nama_tugas : `${row.job.nomor_job} · ${jobTitle(row.job)}`}</p>
            <p className="mt-1 text-xs text-muted-foreground">{row.task ? `${row.job.nomor_job} · ${jobTitle(row.job)} · ${row.task.analis?.nama ?? "Analis"}` : `${row.job.nama_proyek ? `Proyek: ${row.job.nama_proyek} · ` : ""}${sourceLabel(row.job)}${row.job.no_kontrak ? ` · Kontrak ${row.job.no_kontrak}` : ""}`}</p>
          </div>
        );
        const contractNumber = row.job.no_kontrak || row.job.referensi_kontrak;
        const heading = contractNumber
          ? `Kontrak ${contractNumber}`
          : row.job.sumber === "RETAIL"
            ? "Kontrak belum tercatat"
            : row.job.parent_label || row.job.nama_proyek || row.job.nomor_job;
        const context = row.job.sumber === "PROYEK"
          ? [`Proyek: ${row.job.nama_proyek || "Belum tercatat"}`, row.job.nomor_order_pilt ? `Order ${row.job.nomor_order_pilt}` : "", `${row.relatedJobs.length} Job terkait`].filter(Boolean).join(" · ")
          : [`${row.job.nomor_job} · ${jobTitle(row.job)}`, `Klien: ${row.job.nama_pelanggan || "Belum tercatat"}`].join(" · ");
        return (
          <div className="min-w-52 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-medium">{heading}</p>
              {row.job.sumber === "RETAIL" && <span className="inline-flex rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold leading-4 text-violet-800">Retail</span>}
            </div>
            <p className="text-xs text-muted-foreground">{context}</p>
          </div>
        );
      },
    },
    {
      key: "unit",
      header: "Unit / DPM",
      render: (row: QueueTableRow) => {
        if (view !== "sampel") return row.job.unit?.nama_unit ?? "Belum tercatat";
        const units = Array.from(new Set(row.relatedJobs.map((related) => related.unit?.nama_unit).filter(Boolean)));
        return units.length ? units.join(", ") : "Belum tercatat";
      },
    },
    {
      key: "jalur",
      header: "Jalur",
      className: "w-24 min-w-24",
      render: (row: QueueTableRow) => <StatusBadge status={row.jenis_laporan} label={row.jenis_laporan || "Belum ditentukan"} compact className="!border-violet-200 !bg-violet-50 !text-violet-800" />,
    },
    {
      key: "status_ringkas",
      header: view === "sampel" ? "Perconto dan status tahap" : view === "distribusi" ? "Status tugas / validasi" : "Status tahap",
      className: "w-52 min-w-52",
      render: (row: QueueTableRow) => {
        const tasks: AnyRow[] = row.job.proses?.tugas ?? [];
        const pendingTasks = tasks.filter((task) => !["DISETUJUI_KETUA", "DITARIK"].includes(task.status));
        const pendingHandoffs = (row.job.proses?.serah_terima_lab_list ?? []).filter((handoff: AnyRow) => handoff.status === "MENUNGGU_PENERIMAAN");
        const summary =
          view === "sampel"
            ? `${row.job.perconto_list?.length ?? 0} perconto tercatat`
            : view === "analis"
              ? statusLabel(row.task?.status ?? "DITUGASKAN")
              : view === "lab-perconto"
                ? row.job.sumber === "RETAIL"
                  ? `${tasks.filter((task) => task.status === "MENUNGGU_LAB").length} Job menunggu persiapan Lab`
                  : `${pendingHandoffs.length} serah-terima menunggu · ${tasks.filter((task) => task.status === "DITUGASKAN" && row.job.ada_sampel && !(task.distribusi_perconto_list ?? []).length).length} tugas perlu distribusi`
                : view === "laboratorium"
                  ? statusLabel(row.task?.status ?? "MENUNGGU_PEMERIKSAAN_LAB")
                : view === "distribusi"
                  ? row.task?.status === "MENUNGGU_PEMERIKSAAN_LAB"
                    ? "Menunggu validasi Laboratorium"
                    : row.task?.status === "DISETUJUI_LAB"
                      ? "Menunggu validasi Ketua Kelompok"
                        : row.task?.status === "DISETUJUI_KETUA"
                          ? "Disetujui Ketua · siap disusun LHU"
                          : row.task?.status === "PERLU_PERBAIKAN"
                            ? "Perlu perbaikan Analis"
                            : statusLabel(row.task?.status ?? "DITUGASKAN")
                  : view === "laporan"
                    ? `Siap menyusun ${jobOutputLabel(outputOfJob(row.job))}`
                    : view === "verifikasi"
                      ? (row.job.sumber === "RETAIL" && !row.job.laporan_terakhir ? "Hasil Job - verifikasi Ketua Kelompok" : `${row.job.laporan_terakhir?.nomor_laporan ?? "Laporan"} - ${statusLabel(row.job.laporan_terakhir?.status)}`)
                      : view === "pembagian"
                        ? `${tasks.length} tugas · ${pendingTasks.length} belum disetujui`
                        : statusLabel(row.status);
        return (
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <StatusBadge status={row.status} compact />
            <p title={summary} className="line-clamp-2 max-w-52 text-xs leading-4 text-muted-foreground">{summary}</p>
          </div>
        );
      },
    },
    {
      key: "status_job",
      header: "Status Job",
      className: "w-40 min-w-40",
      render: (row: QueueTableRow) => {
        if (view !== "sampel") return <StatusBadge status={row.status_job} compact />;
        const statusCounts = new Map<string, number>();
        for (const job of row.relatedJobs.length ? row.relatedJobs : [row.job]) {
          const status = String(job.status_pelaksanaan || "BELUM_DIMULAI");
          statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
        }
        return <div className="max-w-56 space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            {[...statusCounts].map(([status, count]) => <StatusBadge key={status} status={status} label={count > 1 ? `${statusLabel(status)} · ${count} Job` : statusLabel(status)} compact />)}
          </div>
          <p title={row.status_job} className="line-clamp-2 text-xs leading-4 text-muted-foreground">{row.status_job}</p>
        </div>;
      },
    },
    {
      key: "diperbarui",
      header: "Diperbarui",
      render: (row: QueueTableRow) => dateLabel(row.updated_at),
    },
    {
      key: "aksi",
      header: "",
      className: "text-right",
      render: (row: QueueTableRow) => {
        const quickTarget = view === "verifikasi" ? quickVerificationTarget(row.job, role, user.data?.id ?? "") : null;
        const sampleGroup = row.relatedJobs.length ? row.relatedJobs : [row.job];
        const canReceiveSample = role === "superadmin" || role === "pilt_cs" || role === "pilt_penerimaan_sampel";
        const hasReceiveTarget = sampleGroup.some((job) => needsPhysicalReceipt(job) && isInTechnicalStage(job) && !jobIsTerminal(job));
        const sampleReceivedForWorkspace = row.job.sumber === "RETAIL"
          ? (row.job.perconto_list?.length ?? 0) > 0
          : sampleGroup.some((job) => (job.perconto_list?.length ?? 0) > 0);
        const workspaceId = row.job.sumber === "RETAIL" ? row.job.id : row.job.proyek_id ?? row.job.parent_id;
        const canOpenPlanningWorkspace = ["sampel", "pembagian"].includes(view) && sampleReceivedForWorkspace && Boolean(workspaceId);
        const planningWorkspaceHref = canOpenPlanningWorkspace
          ? `/dashboard/proyek/${encodeURIComponent(String(workspaceId))}?${new URLSearchParams({ kembali: queueReturnHref }).toString()}`
          : "";
        const calibrationCount = sampleGroup.filter(isCalibrationJob).length;
        const receiveActionLabel = calibrationCount === sampleGroup.length ? "Tambah alat" : calibrationCount ? "Tambah penerimaan" : "Tambah perconto";
        return (
          <div className="flex flex-wrap justify-end gap-2">
            {view === "sampel" && canReceiveSample && hasReceiveTarget && <Button type="button" size="sm" onClick={() => setSampleIntakeRowId(row.id)}>
              <PackageCheck className="mr-1.5 h-4 w-4" /> {receiveActionLabel}
            </Button>}
            {planningWorkspaceHref && <Button type="button" size="sm" variant="outline" render={<Link href={planningWorkspaceHref} />}>
              <UsersRound className="mr-1.5 h-4 w-4" /> {row.job.sumber === "RETAIL" && !row.job.kontrak_id ? "Cek prasyarat KJL" : row.job.sumber === "RETAIL" && row.job.retail_job_alokasi_list?.length ? "Tinjau Job & RO" : row.job.sumber === "RETAIL" ? "Atur Job & RO" : "Buka Proyek & RO"}
            </Button>}
            {quickTarget && <Button type="button" size="sm" onClick={() => openQuickVerification(quickTarget)}>
              <Check className="mr-1.5 h-4 w-4" /> Validasi
            </Button>}
            <Link href={jobDetailHref(row.job, view === "distribusi"
              ? (role === "ketua_kelompok" && ["DISETUJUI_LAB", "DISETUJUI_KETUA"].includes(String(row.task?.status))
                ? "distribusi"
                : (["DITUGASKAN", "DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(String(row.task?.status)) && ["superadmin", "analis"].includes(role) ? "analis" : "laboratorium"))
              : view, queueReturnHref, row.task?.id)} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
              Buka detail <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        );
      },
    },
  ];

  return (
    <main className={embedded ? "w-full space-y-4" : "hris-page mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8"}>
      {view !== "detail" ? (
        <header className="flex flex-col gap-4 rounded-2xl border bg-white p-6 shadow-sm md:flex-row md:items-start md:justify-between">
          <div className="flex gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <HeaderIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-primary">Pusat Operasional · RO biasa & RO retail</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">{heading[view].title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{heading[view].description}</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => void queryClient.invalidateQueries({ queryKey: ["pengujian"] })} disabled={jobsQuery.isFetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${jobsQuery.isFetching ? "animate-spin" : ""}`} /> Muat ulang
          </Button>
        </header>
      ) : selectedJob ? (
        <header className="pengujian-detail-header overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="bg-gradient-to-r from-sky-50 via-white to-indigo-50/60 p-5 md:p-7">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700">{sourceLabel(selectedJob)}</span>
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Detail pekerjaan</span>
                </div>
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Nomor Job</p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">{selectedJob.nomor_job}</h1>
                  <p className="mt-1 text-lg font-medium text-slate-700">{jobTitle(selectedJob)}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">
                    Jalur hasil: {jobOutputLabel(outputOfJob(selectedJob))}{jobNeedsSampleAnswer(selectedJob.kategori_job) ? ` · ${selectedJob.ada_sampel == null ? "kebutuhan sampel belum dijawab" : selectedJob.ada_sampel ? "dengan sampel" : "tanpa sampel"}` : " · sampel tidak ditanyakan"}
                  </span>
                  {selectedJob.kategori_job && <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-medium text-slate-700">{categoryJobLabel(selectedJob.kategori_job)}</span>}
                  {selectedJob.status_proyek && <StatusBadge status={selectedJob.status_proyek} label={`Proyek · ${statusLabel(selectedJob.status_proyek)}`} />}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="outline" onClick={() => void queryClient.invalidateQueries({ queryKey: ["pengujian", "job-detail", source, jobId] })} disabled={jobDetailQuery.isFetching}>
                  <RefreshCw className={`mr-2 h-4 w-4 ${jobDetailQuery.isFetching ? "animate-spin" : ""}`} /> Muat ulang
                </Button>
                {embedded ? <Button variant="outline" onClick={onClose}>Tutup form</Button> : <Link href={returnTo || "/dashboard/pengujian"} className="inline-flex h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                  <ArrowRight className="h-4 w-4 rotate-180" /> Kembali ke antrean
                </Link>}
              </div>
            </div>
          </div>

          <div className="border-t px-5 py-4 md:px-7">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{selectedJob.sumber === "PROYEK" ? "Identitas proyek dan pemilik pekerjaan" : "Identitas permohonan dan pemilik pekerjaan"}</p>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {selectedJob.sumber === "PROYEK" ? (
                <>
                  <Info label="Nama proyek" value={selectedJob.nama_proyek || "Belum tercatat"} />
                  <Info label="Nomor order PILT" value={selectedJob.nomor_order_pilt || "Belum tercatat"} />
                  <Info label="Nomor kontrak" value={selectedJob.no_kontrak || "Belum tercatat"} />
                  <Info label="DPM pemilik Job" value={unitLabel(selectedJob.unit)} />
                  <Info label="Klien" value={selectedJob.nama_client || "Belum tercatat"} />
                  <Info label="Kategori Job" value={categoryJobLabel(selectedJob.kategori_job)} />
                </>
              ) : (
                <>
                  <Info label="Pelanggan" value={selectedJob.nama_pelanggan || jobTitle(selectedJob)} />
                  <Info label="Nomor surat permohonan" value={selectedJob.nomor_surat_permohonan || "Belum tercatat"} />
                  <Info label="Referensi kontrak" value={selectedJob.referensi_kontrak || "Belum tercatat"} />
                  <Info label="Tanggal permohonan" value={dateLabel(selectedJob.tanggal_permohonan)} />
                  <Info label="Unit pelaksana" value={unitLabel(selectedJob.unit)} />
                </>
              )}
            </div>
          </div>

          <div className="border-t bg-slate-50/70 px-5 py-4 md:px-7">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Status proses saat ini</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <StatusInfo label="Status Job" status={selectedJob.status_pelaksanaan} />
              <StatusInfo label="Proses teknis" status={selectedJob.proses?.status ?? "BELUM_DIMULAI"} />
              <StatusInfo label="Laporan" status={selectedJob.laporan_terakhir?.status ?? "BELUM_DIAJUKAN"} />
            </div>
          </div>
        </header>
      ) : (
        <header className="pengujian-detail-header rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Pusat Operasional · RO biasa & RO retail</p>
          <h1 className="mt-1 text-xl font-semibold">Memuat detail Job…</h1>
        </header>
      )}

      {jobsError && (
        <Alert variant="destructive">
          <AlertDescription>{apiErrorMessage(view === "detail" ? jobDetailQuery.error : jobsQuery.error, "Antrean pengujian gagal dimuat.")}</AlertDescription>
        </Alert>
      )}
      {jobsLoading && view !== "detail" && (
        <Card>
          <CardContent className="p-8 text-sm text-muted-foreground">Memuat antrean Job Proyek dan Retail…</CardContent>
        </Card>
      )}

      {view === "dashboard" && (
        <WorkflowDiagram
          key={view}
          title="Alur pengujian Job"
          description="Ikuti urutan kerja, lihat antrean pada tiap tahap, dan buka halaman sesuai role Anda. Setiap Job dapat berada di tahap yang berbeda."
          stages={flowStages}
          actions={flowActions}
          initialActiveStage={initialFlowStage[view]}
          compact
          compactGridClassName="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
          footerNote="Retail mengikuti pembagian Job → pengiriman Job ke Laboratorium → persiapan blending/sampling oleh Lab → unggah hasil oleh Analis → verifikasi Lab → verifikasi Ketua Kelompok → penyusunan LHU. Proyek reguler tetap memakai serah-terima perconto dan distribusi fisik."
        />
      )}

      {view === "dashboard" && <DashboardSummary jobs={jobs} loading={jobsLoading} role={role} userId={user.data?.id ?? ""} />}

      {view !== "dashboard" && view !== "detail" && (
        <section className="space-y-4">
          {view === "distribusi" && <section className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3">
            <p className="text-sm font-semibold text-sky-950">Satu daftar tugas mengikuti tahap proses dan akses role.</p>
            <p className="mt-1 text-xs leading-5 text-sky-900">Analis melihat tugas yang ditugaskan kepadanya; Laboratorium melihat hasil yang perlu diperiksa; Ketua Kelompok melihat hasil Retail yang sudah disetujui Lab. Status menunjukkan tahap berikutnya.</p>
          </section>}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/20 px-4 py-3 text-sm">
            <span className="font-medium text-primary">Tahap kerja</span>
            <span>{heading[view].title}</span>
            <span className="ml-auto text-muted-foreground">{queuePageMeta.total_datas ?? queueRows.length} data sesuai akses role Anda</span>
          </div>
          <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4 shadow-sm">
            <label className="grid gap-1 text-sm">
              Diperbarui dari
              <Input type="date" value={queueState.tanggal_dari} onChange={(event) => updateQueueState({ tanggal_dari: event.target.value, page: 1 })} className="h-10" />
            </label>
            <label className="grid gap-1 text-sm">
              Sampai
              <Input type="date" value={queueState.tanggal_sampai} onChange={(event) => updateQueueState({ tanggal_sampai: event.target.value, page: 1 })} className="h-10" />
            </label>
            {(queueState.tanggal_dari || queueState.tanggal_sampai) && (
              <Button type="button" variant="outline" onClick={() => updateQueueState({ tanggal_dari: "", tanggal_sampai: "", page: 1 })}>
                Hapus rentang tanggal
              </Button>
            )}
          </div>
          <Card>
            <CardContent className="pt-4">
              <DataTable<QueueTableRow>
                title="Daftar pekerjaan"
                rows={queueRows}
                rowKey={(row) => row.id}
                columns={tableColumns}
                searchValue={queueState.query}
                searchPlaceholder="Cari nomor Job, kontrak/order, atau nama pelanggan"
                onSearchChange={(query) => updateQueueState({ query, page: 1 })}
                remoteSearch
                filters={queueFilters}
                filterValues={{
                  sumber: queueState.sumber,
                  unit_id: queueState.unit_id,
                  status: queueState.status,
                  jenis_laporan: queueState.jenis_laporan,
                }}
                onFilterChange={(field, value) => {
                  if (field === "sumber") updateQueueState({ sumber: value, page: 1 });
                  if (field === "unit_id") updateQueueState({ unit_id: value, page: 1 });
                  if (field === "status") updateQueueState({ status: value, page: 1 });
                  if (field === "jenis_laporan") updateQueueState({ jenis_laporan: value, page: 1 });
                }}
                pagination={{
                  page: queuePageMeta.page ?? queueState.page,
                  pageSize: queuePageMeta.limit ?? queueState.limit,
                  total: queuePageMeta.total_datas ?? queueRows.length,
                  totalPages: queuePageMeta.total_pages ?? 1,
                  onPageChange: (page) => updateQueueState({ page }),
                  onPageSizeChange: (limit) => updateQueueState({ page: 1, limit }),
                }}
                rowsPerPageOptions={[25, 50, 100]}
                emptyMessage="Belum ada pekerjaan pada tahap ini."
              />
            </CardContent>
          </Card>
        </section>
      )}

      {view === "detail" &&
        (selectedJob ? (
          <section className="space-y-4">
            <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              <div className="border-b bg-sky-50/70 px-4 py-4 md:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">{detailStage ? "Posisi dalam alur pengujian" : "Ringkasan pekerjaan"}</p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-950">{heading[detailStage ?? "detail"].title}</h2>
                    <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-600">
                    {selectedJob.sumber === "RETAIL" && detailStage === "pembagian"
                      ? "Pembagian KJL ke Job dan penyusunan RO dilakukan di ruang Proyek & RO. Di tahap ini, teruskan Job yang sudah dibagi ke Laboratorium."
                      : heading[detailStage ?? "detail"].description}
                  </p>
                  </div>
                  {detailStage && <StatusBadge status={queueStageStatus(detailStage, selectedJob)} className="shrink-0" />}
                </div>
              </div>
              <div className="p-4 md:p-5">
                {detailStage === "sampel" ? (
                  <SampleIntakeCard group={selectedJob.related_jobs?.length ? selectedJob.related_jobs : [selectedJob]} busy={busy} execute={execute} compact />
                ) : selectedJob.sumber === "RETAIL" && selectedJob.mengikuti_flow_jlt === true && detailStage === "pembagian" ? (
                  <div className="space-y-4">
                    <section className="flex flex-col gap-3 rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold text-cyan-950">{retailPlanHasJobs ? "Pembagian KJL sudah tersedia" : selectedJob.kontrak_id ? "Mulai dari pembagian KJL ke Job & RO" : "Pastikan KJL dan kontrak siap"}</p>
                        <p className="mt-1 max-w-3xl text-sm leading-5 text-cyan-900">{retailPlanHasJobs ? "Tinjau pembagian layanan, DPM, dan RO di workspace ini. Setelah siap, kembali ke sini untuk mengirim Job ke Laboratorium." : selectedJob.kontrak_id ? "Bagi lingkup KJL ke Job dan siapkan rencana RO di detail Order Retail. Setelah disimpan, kembali ke tahap ini untuk mengirim Job ke Laboratorium." : "Pembagian Job tersedia setelah KJL disetujui Ketua Kelompok dan kontrak dicatat. Buka workspace untuk melihat status dan langkah yang masih perlu diselesaikan."}</p>
                      </div>
                      <Button type="button" variant={retailPlanHasJobs ? "outline" : "default"} className="shrink-0" render={<Link href={retailPlanWorkspaceHref} />}>
                        <ArrowRight className="size-4" /> {retailPlanHasJobs ? "Tinjau Job & RO" : selectedJob.kontrak_id ? "Atur Job & RO" : "Cek prasyarat KJL"}
                      </Button>
                    </section>
                    {retailPlanHasJobs ? <JobCard
                      job={selectedJob}
                      view={detailStage}
                      currentUserId={user.data?.id ?? ""}
                      currentUserRole={role}
                      analysts={hasHydrated ? (analystsQuery.data ?? []) : []}
                      analystsLoading={!hasHydrated || analystsQuery.isLoading}
                      busy={busy}
                      execute={execute}
                      hideDetailLink
                      detailMode
                      focusTaskId={taskId}
                      allocationId={allocationId}
                    /> : <Alert><AlertDescription>Form pengiriman ke Laboratorium muncul setelah pembagian Job dari KJL tersimpan.</AlertDescription></Alert>}
                  </div>
                ) : detailStage ? (
                  <JobCard
                    job={selectedJob}
                    view={detailStage}
                    currentUserId={user.data?.id ?? ""}
                    currentUserRole={role}
                    analysts={hasHydrated ? (analystsQuery.data ?? []) : []}
                    analystsLoading={!hasHydrated || analystsQuery.isLoading}
                    busy={busy}
                    execute={execute}
                    hideDetailLink
                    detailMode
                    focusTaskId={taskId}
                    allocationId={allocationId}
                  />
                ) : (
                  <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Buka detail dari antrean tahap untuk melihat tindakan yang sesuai dengan prosesnya.</p>
                )}
              </div>
            </section>
            {!embedded && <details className="group overflow-hidden rounded-2xl border bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-4 [&::-webkit-details-marker]:hidden md:px-5">
                <div>
                  <p className="font-semibold text-slate-950">Rincian Job dan riwayat proses</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {selectedJob.ada_sampel == null ? "Jalur sampel belum ditentukan" : selectedJob.ada_sampel ? `${selectedJob.perconto_list?.length ?? 0} perconto di proyek/order` : "Job tanpa perconto"}
                    {` · ${selectedJob.proses?.tugas?.length ?? 0} tugas di Job · ${selectedJob.riwayat_laporan?.length ?? (selectedJob.laporan_terakhir ? 1 : 0)} versi laporan Job`}
                  </p>
                </div>
                <span className="rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-slate-600 group-open:hidden">Buka rincian</span>
                <span className="hidden rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-slate-600 group-open:inline-flex">Tutup rincian</span>
              </summary>
              <div className="border-t px-4 py-4">
                <JobDetail job={selectedJob} />
              </div>
            </details>}
          </section>
        ) : !jobsLoading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="font-medium">Job tidak ditemukan atau sudah keluar dari antrean ini.</p>
              <Link className="mt-3 inline-flex items-center text-sm text-primary" href={returnTo || "/dashboard/pengujian"}>
                Kembali ke antrean <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        ) : null)}

      <Dialog open={Boolean(quickVerification)} onOpenChange={(open) => {
        if (!open && !busy.startsWith("quick-verifikasi:")) {
          setQuickVerification(null);
          setQuickVerificationNote("");
        }
      }}>
        <DialogContent className="max-w-xl gap-0 overflow-hidden p-0" showCloseButton>
          {quickVerification && (() => {
            const { job, evidence, kind } = quickVerification;
            const isFinalCertificateReview = kind === "SERTIFIKAT" && evidence.status === "MENUNGGU_L2";
            const documentUrl = kind === "SERTIFIKAT"
              ? uploadedFileUrl(evidence.file_path)
              : `/dashboard/pengujian/laporan/${job.sumber.toLowerCase()}/${job.id}/${evidence.id}`;
            const documentLabel = kind === "SERTIFIKAT" ? "Buka sertifikat" : evidence.jenis_laporan === "LHU" ? "Lihat laporan LHU" : "Lihat dokumen hasil";
            return <>
              <DialogHeader className="border-b bg-sky-50/70 px-6 py-5 pr-14">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Validasi singkat · {kind === "SERTIFIKAT" ? "Sertifikat kalibrasi" : evidence.jenis_laporan || "Dokumen hasil"}</p>
                <DialogTitle className="mt-1 text-lg">{kind === "SERTIFIKAT" ? evidence.nomor_sertifikat || "Sertifikat kalibrasi" : `${evidence.jenis_laporan || "Dokumen"} ${evidence.nomor_laporan || ""}`}</DialogTitle>
                <DialogDescription>{job.nomor_job} · {jobTitle(job)} · {statusLabel(evidence.status)}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-50 p-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium text-slate-900">{sourceLabel(job)}{job.nama_proyek ? ` · ${job.nama_proyek}` : ""}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Diajukan {dateLabel(evidence.diunggah_pada)}{evidence.pengunggah?.nama ? ` oleh ${evidence.pengunggah.nama}` : ""}</p>
                  </div>
                  <StatusBadge status={evidence.status} />
                </div>
                <a href={documentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-medium text-primary hover:bg-muted">
                  <FileText className="h-4 w-4" /> {documentLabel}
                </a>
                {kind === "SERTIFIKAT" && <p className="text-xs text-muted-foreground">Alat: {evidence.nama_alat || "Belum dicantumkan"} · pemilik: {evidence.nama_pemilik || "Belum dicantumkan"}</p>}
                {isFinalCertificateReview && <label className="grid gap-1.5 text-sm font-medium">
                  Tanggal terbit sertifikat
                  <Input required type="date" value={quickIssueDate} onChange={(event) => setQuickIssueDate(event.target.value)} className="h-10" />
                </label>}
                <label className="grid gap-1.5 text-sm font-medium">
                  Catatan validasi
                  <textarea value={quickVerificationNote} onChange={(event) => setQuickVerificationNote(event.target.value)} rows={3} className={textareaControlClass} placeholder="Opsional saat menyetujui; wajib diisi jika meminta revisi." />
                </label>
              </div>
              <DialogFooter className="mx-0 mb-0 px-6">
                <Button type="button" variant="outline" disabled={!quickVerificationNote.trim() || Boolean(busy)} onClick={() => void submitQuickVerification("PERLU_REVISI")}>
                  Minta revisi
                </Button>
                <Button type="button" disabled={Boolean(busy) || (isFinalCertificateReview && !quickIssueDate)} onClick={() => void submitQuickVerification("SETUJU")}>
                  <Check className="mr-2 h-4 w-4" /> {isFinalCertificateReview ? "Verifikasi & terbitkan" : "Setujui"}
                </Button>
              </DialogFooter>
            </>;
          })()}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(sampleIntakeRowId)} onOpenChange={(open) => {
        if (!open && !busy.startsWith("perconto:")) {
          setSampleIntakeRowId(null);
          setQuickSampleReady(false);
        }
      }}>
        <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-0 overflow-hidden p-0" showCloseButton>
          {sampleIntakeRowId && (() => {
            const row = queueRows.find((item) => item.id === sampleIntakeRowId);
            if (!row) return null;
            const group = row.relatedJobs.length ? row.relatedJobs : [row.job];
            const samples = [...new Map(group.flatMap((job) => job.perconto_list ?? []).map((sample: AnyRow) => [String(sample.id), sample])).values()];
            const calibrationCount = group.filter(isCalibrationJob).length;
            const intakeLabel = calibrationCount === group.length ? "alat" : calibrationCount ? "alat / perconto" : "perconto";
            return <>
              <DialogHeader className="border-b bg-sky-50/70 px-6 py-5 pr-14">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Penerimaan {intakeLabel}</p>
                <DialogTitle className="mt-1 text-lg">Tambah {intakeLabel}</DialogTitle>
                <DialogDescription>Catat sampel pengujian atau alat kalibrasi yang diterima tanpa meninggalkan antrean.</DialogDescription>
              </DialogHeader>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="grid gap-3 rounded-xl border bg-slate-50 p-4 sm:grid-cols-3">
                  <div className="min-w-0 sm:col-span-2">
                    <p className="text-xs font-medium text-muted-foreground">Proyek / order</p>
                    <p className="mt-1 truncate font-semibold" title={row.job.parent_label || row.job.nama_proyek || row.job.nomor_job}>{row.job.parent_label || row.job.nama_proyek || row.job.nomor_job}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{row.job.nama_proyek ? `${row.job.nama_proyek} · ` : ""}{row.job.nama_client || row.job.nama_pelanggan || sourceLabel(row.job)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Terkait</p>
                    <p className="mt-1 font-semibold">{group.length} Job · {samples.length} {intakeLabel} tercatat</p>
                  </div>
                </div>
                <QuickSampleIntakeForm group={group} busy={busy} onSubmit={submitQuickSample} onReadyChange={setQuickSampleReady} />
              </div>
              <div className="flex shrink-0 flex-col-reverse justify-end gap-2 border-t bg-white px-6 py-4 sm:flex-row">
                <Button type="button" variant="outline" disabled={busy.startsWith("perconto:")} onClick={() => { setSampleIntakeRowId(null); setQuickSampleReady(false); }}>Batal</Button>
                <Button type="submit" form="quick-sample-intake-form" disabled={busy.startsWith("perconto:") || !quickSampleReady}>
                  <PackageCheck className="mr-2 h-4 w-4" /> {busy.startsWith("perconto:") ? "Menyimpan…" : `Simpan ${intakeLabel}`}
                </Button>
              </div>
            </>;
          })()}
        </DialogContent>
      </Dialog>
    </main>
  );
}

function DashboardSummary({ jobs, loading, role, userId }: { jobs: Job[]; loading: boolean; role: string; userId: string }) {
  const active = jobs.filter((job) => !jobIsTerminal(job));
  const cards = [
    {
      title: "Menunggu perconto",
      value: active.filter((job) => job.ada_sampel && !sampleReceived(job)).length,
      href: "/dashboard/pengujian/sampel",
      roles: ["superadmin", "pilt", "pilt_penerimaan_sampel"],
      icon: PackageCheck,
    },
    {
      title: "Menunggu penugasan / kirim ke Lab",
      value: active.filter((job) => job.sumber === "RETAIL"
        ? job.ada_sampel === true && retailHasUnassignedJob(job)
        : (!job.ada_sampel || sampleReceived(job)) && !job.proses?.tugas?.length).length,
      href: "/dashboard/pengujian/pembagian",
      roles: ["superadmin", "pju_admin", "laboratorium", "ketua_kelompok"],
      icon: UsersRound,
    },
    {
      title: "Diperiksa Laboratorium",
      value: active.reduce((n, job) => n + (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status === "MENUNGGU_PEMERIKSAAN_LAB").length, 0),
      href: "/dashboard/pengujian/distribusi",
      roles: ["superadmin", "laboratorium"],
      icon: FlaskConical,
    },
    {
      title: "Persiapan Laboratorium",
      value: active.reduce(
        (n, job) =>
          n +
          (job.proses?.serah_terima_lab_list ?? []).filter((handoff: AnyRow) => job.sumber !== "RETAIL" && handoff.status === "MENUNGGU_PENERIMAAN").length +
          (job.proses?.tugas ?? []).filter((task: AnyRow) => job.sumber === "RETAIL"
            ? task.status === "MENUNGGU_LAB"
            : job.ada_sampel && task.status === "DITUGASKAN" && !(task.distribusi_perconto_list ?? []).length).length,
        0,
      ),
      href: "/dashboard/pengujian/pembagian",
      roles: ["superadmin", "laboratorium"],
      icon: PackageCheck,
    },
    {
      title: role === "superadmin" ? "Tugas Analis aktif" : "Tugas Analis saya",
      value: active.reduce((n, job) => n + (job.proses?.tugas ?? []).filter((task: AnyRow) => (role === "superadmin" || task.analis_id === userId) && ["DITUGASKAN", "DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(task.status)).length, 0),
      href: "/dashboard/pengujian/distribusi",
      roles: ["superadmin", "analis"],
      icon: Beaker,
    },
    {
      title: "Validasi hasil Job oleh Ketua",
      value: active.reduce((n, job) => n + (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status === "DISETUJUI_LAB").length, 0),
      href: "/dashboard/pengujian/distribusi",
      roles: ["superadmin", "ketua_kelompok"],
      icon: ShieldCheck,
    },
    {
      title: "Siap disusun dokumen hasil",
      value: active.filter((job) => {
        const output = outputOfJob(job);
        const tasks = (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status !== "DITARIK");
        const ready = output === "LHU"
          ? tasks.length > 0 && tasks.every((task: AnyRow) => task.status === "DISETUJUI_KETUA")
          : output === "LHS"
            ? job.proses?.status === "SIAP_DISUSUN_LHS"
            : isInTechnicalStage(job);
        return Boolean(output && ["BELUM_DIAJUKAN", "DRAFT", "PERLU_REVISI"].includes(reportStatus(job)) && isInTechnicalStage(job) && ready);
      }).length,
      href: "/dashboard/pengujian/laboratorium/laporan/lhu",
      roles: ["superadmin", "laboratorium", "ketua_kelompok"],
      icon: FileText,
    },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards
          .filter((card) => card.roles.includes(role))
          .map(({ title, value, href, icon: Icon }) => (
            <Link href={href} key={title} className="group rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{title}</span>
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-4 text-3xl font-semibold">{loading ? "—" : value}</p>
              <p className="mt-2 text-xs text-primary group-hover:underline">
                Buka antrean <ArrowRight className="ml-1 inline h-3 w-3" />
              </p>
            </Link>
          ))}
      </div>
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
        Ini ringkasan jumlah Job, bukan antrean tindakan. Buka <Link className="font-semibold text-primary underline underline-offset-2" href="/dashboard/pengujian/pembagian">Penugasan Job &amp; Kirim ke Lab</Link> untuk pembagian dan pengiriman Job Retail, atau <Link className="font-semibold text-primary underline underline-offset-2" href="/dashboard/pengujian/distribusi">Persiapan Lab &amp; Analisis</Link> untuk tahap setelahnya.
      </p>
    </>
  );
}

function JobCard({
  job,
  view,
  currentUserId,
  currentUserRole,
  analysts,
  analystsLoading,
  busy,
  execute,
  hideDetailLink = false,
  detailMode = false,
  focusTaskId,
  allocationId,
}: {
  job: Job;
  view: View;
  currentUserId: string;
  currentUserRole: string;
  analysts: AnyRow[];
  analystsLoading: boolean;
  busy: string;
  hideDetailLink?: boolean;
  detailMode?: boolean;
  focusTaskId?: string;
  allocationId?: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const [taskName, setTaskName] = useState(job.nama_job || job.nama_pelanggan || "");
  const [parameter, setParameter] = useState("");
  const [method, setMethod] = useState("");
  const [methodId, setMethodId] = useState("");
  const [analisId, setAnalisId] = useState("");
  const [reportDate, setReportDate] = useState(dateToday());
  const [externalReportNumber, setExternalReportNumber] = useState("");
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [reportVerifierId, setReportVerifierId] = useState("");
  const [lhuPreviewUrl, setLhuPreviewUrl] = useState("");
  const [lhuPreviewLoading, setLhuPreviewLoading] = useState(false);
  const [lhuPreviewError, setLhuPreviewError] = useState("");
  useEffect(() => {
    return () => {
      if (lhuPreviewUrl) URL.revokeObjectURL(lhuPreviewUrl);
    };
  }, [lhuPreviewUrl]);
  const methodQuery = useQuery({
    queryKey: ["master-pengujian", "METODE_UJI", "AKTIF"],
    enabled: view === "pembagian" && job.ada_sampel === true && job.sumber !== "RETAIL",
    queryFn: async () => {
      const first = await requestHrisApi("/api/master-pengujian/referensi?jenis=METODE_UJI&status=AKTIF&page=1&limit=100");
      const totalPages = Number(paginationOf(first).total_pages ?? 1);
      const remaining = await Promise.all(Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
        requestHrisApi(`/api/master-pengujian/referensi?jenis=METODE_UJI&status=AKTIF&page=${index + 2}&limit=100`),
      ));
      return [...rowsOf(first), ...remaining.flatMap(rowsOf)];
    },
  });
  const methods = rowsOf(methodQuery.data);
  const retailMode = job.sumber === "RETAIL";
  const methodOptions = [
    { value: "", label: "Pilih dari master atau isi manual" },
    ...methods.map((item) => ({
      value: String(item.id),
      label: String(item.nama ?? "Metode tanpa nama"),
      badges: [item.deskripsi, item.satuan, item.tahun_periode ? `Periode ${item.tahun_periode}` : null]
        .filter((value): value is string | number => value !== null && value !== undefined && String(value).trim() !== "")
        .map(String),
    })),
    { value: "__manual__", label: "Isi metode secara manual", badges: ["Manual"] },
  ];
  const allTasks: AnyRow[] = job.proses?.tugas ?? [];
  const focusTask = allTasks.find((task) => task.id === focusTaskId);
  const retailScope = allocationId ?? job.retail_scope_id ?? focusTask?.retail_job_alokasi_id ?? null;
  const selectedAllocation = (job.retail_job_alokasi_list ?? []).find((row) => row.id === retailScope);
  const retailLines = (job.nama_layanan_list ?? []).filter((line) => (line.retail_job_alokasi?.id ?? null) === retailScope);
  const expectedOutput = outputOfJob(job);
  const tasks = focusTaskId
    ? allTasks.filter((task) => task.id === focusTaskId)
    : retailMode && ["laporan", "verifikasi"].includes(view)
      ? allTasks.filter((task) => (task.retail_job_alokasi_id ?? null) === retailScope)
      : allTasks;
  const isRetailReportFormView = retailMode && Boolean(retailScope) && (view === "laporan" || (view === "laboratorium" && expectedOutput === "LHU"));
  const isReportFormView = view === "laporan" || isRetailReportFormView;
  const reportTasks = retailMode && retailScope && ["laporan", "verifikasi", "laboratorium"].includes(view)
    ? allTasks.filter((task) => (task.retail_job_alokasi_id ?? null) === retailScope)
    : tasks;
  const latest = retailMode && ["laporan", "verifikasi", "laboratorium"].includes(view)
    ? (job.riwayat_laporan ?? []).find((report) => (report.retail_job_alokasi_id ?? null) === retailScope)
    : job.laporan_terakhir;
  const reportAuthorRole = expectedOutput === "LHU" || expectedOutput === "SERTIFIKAT_KALIBRASI" ? "laboratorium" : "ketua_kelompok";
  const canAuthorReport = currentUserRole === "superadmin" || currentUserRole === reportAuthorRole;
  const reportNumber = ["DRAFT", "PERLU_REVISI"].includes(String(latest?.status)) ? latest?.nomor_laporan : null;
  const reportNumberHint = reportNumber
    ? "Nomor ini dipertahankan saat draft diperbarui dan diajukan."
    : "Nomor laporan dibuat otomatis saat draft disimpan.";
  const isGenericCertificateReport = expectedOutput === "SERTIFIKAT_KALIBRASI" && latest?.jenis_laporan === "SERTIFIKAT_KALIBRASI";
  const reportSamples = retailMode
    ? [...new Map(reportTasks.flatMap((task) => retailTaskSamples(job, task)).map((sample) => [String(sample.id), sample])).values()]
    : job.perconto_list ?? [];
  const reportSampleIds = reportSamples.map((sample) => sample.id).join("|");
  const draftLinesSignature = retailLines.map((line) => line.id).join("|");
  const [draftRows, setDraftRows] = useState<DraftRow[]>([]);
  useEffect(() => {
    if (!latest || !["DRAFT", "PERLU_REVISI"].includes(String(latest.status))) return;
    if (latest.tanggal_laporan) setReportDate(String(latest.tanggal_laporan).slice(0, 10));
    if (latest.verifikator_koordinator_id) setReportVerifierId(String(latest.verifikator_koordinator_id));
    if (latest.nomor_laporan) setExternalReportNumber(String(latest.nomor_laporan));
  }, [latest?.id, latest?.tanggal_laporan, latest?.verifikator_koordinator_id, latest?.nomor_laporan]);
  useEffect(() => {
    if (!retailMode || !isRetailReportFormView) return;
    const saved = ["DRAFT", "PERLU_REVISI"].includes(String(latest?.status)) ? latest?.isi_laporan?.results : undefined;
    if (Array.isArray(saved) && saved.some((row) => row.perconto_id && row.layanan_id)) {
      setDraftRows(saved.filter((row) => row.perconto_id && row.layanan_id).map((row) => ({
        perconto_id: row.perconto_id, layanan_id: row.layanan_id, penetapan: row.penetapan,
        tanggal_analisis: String(row.tanggal_analisis ?? "").slice(0, 10), satuan: row.satuan ?? "",
      })));
      return;
    }
    setDraftRows(reportSamples.length ? retailLines.map((line) => ({
      perconto_id: reportSamples.find((sample) => sample.id === line.perconto_id)?.id ?? reportSamples[0].id,
      layanan_id: line.id, penetapan: line.parameter_uji ?? line.metode_uji_master?.nama ?? line.nama_layanan,
      tanggal_analisis: String(reportTasks[0]?.diselesaikan_pada ?? dateToday()).slice(0, 10),
      satuan: line.metode_uji_master?.satuan ?? "",
    })) : []);
  }, [retailMode, isRetailReportFormView, job.id, retailScope, reportSampleIds, draftLinesSignature, latest?.id, latest?.isi_laporan, reportTasks[0]?.diselesaikan_pada]);
  const hasRetailDraft = retailMode && expectedOutput === "LHU" && retailLines.length > 0 && reportSamples.length > 0;
  const draftValid = !hasRetailDraft || (draftRows.length > 0 && draftRows.every((row) =>
    row.penetapan.trim() && row.tanggal_analisis && reportSamples.some((sample) => sample.id === row.perconto_id)
    && retailLines.some((line) => line.id === row.layanan_id)));
  const latestReportStatus = latest?.status ?? "BELUM_DIAJUKAN";
  const lhuPayload = {
    tanggal_laporan: reportDate,
    verifikator_koordinator_id: reportVerifierId,
    ...(retailScope ? { retail_job_alokasi_id: retailScope } : {}),
    ...(hasRetailDraft ? { rincian_pengujian: draftRows } : {}),
  };
  const reportLabNames = [...new Set<string>((job.proses?.serah_terima_lab_list ?? [])
    .filter((handoff: AnyRow) => handoff.status === "DITERIMA")
    .map((handoff: AnyRow) => String(handoff.laboratorium?.nama ?? ""))
    .filter(Boolean))].join(", ");
  const approvedReportTasks = reportTasks.filter((task) => task.status === "DISETUJUI_KETUA");
  const reportIdentity = [
    ["No. Order / Order Number", job.nomor_order_pilt || job.nomor_job],
    ["Nomor PK / PO WO", job.no_kontrak || job.referensi_kontrak],
    ["Satuan Kerja", job.unit?.nama_unit],
    ["Kelompok / Group", job.unit?.program_nama],
    ["Nama Pekerjaan / Job", job.nama_job || job.nama_pekerjaan || job.nama_proyek],
    ["Pelanggan / Customer", job.nama_client || job.nama_pelanggan],
    ["Nomor Surat Permintaan", job.nomor_surat_permohonan],
    ["Tanggal Permintaan", job.tanggal_permohonan ? dateLabel(job.tanggal_permohonan) : null],
    ["Lokasi Pengujian / Place of Testing", reportLabNames || null],
  ];
  const canMutateJob = isInTechnicalStage(job) && !jobIsTerminal(job);
  const reportVerifierQuery = useQuery({
    queryKey: ["pengujian", "verifikator-koordinator", job.sumber, job.id, retailScope],
    enabled: isReportFormView && expectedOutput === "LHU" && canAuthorReport,
    queryFn: async () => requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/verifikator-koordinator${retailScope ? `?alokasi=${retailScope}` : ""}`),
  });
  const reportVerifiers = rowsOf(reportVerifierQuery.data);
  const reportVerifierOptions = [
    { value: "", label: "Pilih Koordinator atau Superadmin" },
    ...reportVerifiers.map((person) => ({
      value: String(person.id),
      label: String(person.nama ?? "Verifikator"),
      badges: [String(person.role?.kode === "SUPERADMIN" ? "Superadmin" : person.unit_kerja?.nama_unit ?? "Koordinator")].filter(Boolean),
    })),
  ];

  async function assignTask(event: FormEvent) {
    event.preventDefault();
    await execute(
      `bagi:${job.id}`,
      () => requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/tugas`, {
        method: "POST",
        body: JSON.stringify({
          nama_tugas: taskName, parameter_uji: parameter, metode_uji: method,
          ...(methodId && methodId !== "__manual__" ? { metode_uji_id: methodId } : {}),
          analis_id: analisId,
        }),
      }),
      "Tugas berhasil dibagikan kepada Analis.",
    );
    setParameter("");
    setMethod("");
    setMethodId("");
  }

  async function persistReport(saveDraft: boolean) {
    const documentNumber = externalReportNumber.trim() || String(latest?.nomor_laporan ?? "");
    const existingDraft = latest?.status === "DRAFT";
    if (expectedOutput === "LHU") {
      if (!reportVerifierId || !draftValid) return;
      if (!saveDraft && !existingDraft) return;
    } else if (!documentNumber || (saveDraft && !reportFile && !existingDraft) || (!saveDraft && !existingDraft)) {
      return;
    }
    const path = job.sumber === "PROYEK" ? `/api/proyek/jobs/${job.id}/bukti-hasil` : `/api/retail/jobs/${job.id}/bukti-hasil`;
    const payload = {
      ...(expectedOutput === "LHU" ? lhuPayload : { tanggal_laporan: reportDate, nomor_laporan: documentNumber }),
      simpan_draft: saveDraft,
    };
    await execute(
      `laporan:${job.id}`,
      () => expectedOutput !== "LHU" && reportFile
        ? uploadHrisFile(path, reportFile, {
            tanggal_laporan: reportDate,
            nomor_laporan: documentNumber,
            simpan_draft: String(saveDraft),
          })
        : requestHrisApi(path, { method: "POST", body: JSON.stringify(payload) }),
      saveDraft
        ? `Draft ${jobOutputLabel(expectedOutput)} berhasil disimpan.`
        : `${jobOutputLabel(expectedOutput)} diajukan ke Koordinator untuk verifikasi.`,
    );
  }

  async function submitReport(event: FormEvent) {
    event.preventDefault();
    await persistReport(false);
  }

  async function confirmLhsReady() {
    await execute(
      `siap-lhs:${job.id}`,
      () => requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/siap-disusun-lhs`, { method: "POST" }),
      "Pekerjaan teknis ditandai siap disusun menjadi LHS.",
    );
  }

  async function previewLhu() {
    if (!reportDate || !reportVerifierId || !draftValid) return;
    setLhuPreviewLoading(true);
    setLhuPreviewError("");
    try {
      const path = job.sumber === "PROYEK"
        ? "/api/proyek/jobs/" + job.id + "/bukti-hasil/preview"
        : "/api/retail/jobs/" + job.id + "/bukti-hasil/preview";
      const blob = await requestHrisPdfPreview(path, lhuPayload);
      setLhuPreviewUrl(URL.createObjectURL(blob));
    } catch (error) {
      setLhuPreviewError(apiErrorMessage(error, "Pratinjau PDF LHU gagal dibuat."));
    } finally {
      setLhuPreviewLoading(false);
    }
  }

  const showAssignmentForm = view === "pembagian";
  const showAnalystTasks = view === "analis";
  const showLabTasks = ["laboratorium", "laporan", "distribusi"].includes(view);
  const activeReportTasks = reportTasks.filter((task) => task.status !== "DITARIK");
  const lhsReady = job.proses?.status === "SIAP_DISUSUN_LHS";
  const reportReady = Boolean(expectedOutput && (
    expectedOutput === "LHU"
      ? activeReportTasks.length > 0 && activeReportTasks.every((task) => task.status === "DISETUJUI_KETUA")
      : expectedOutput === "LHS"
        ? lhsReady
        : isInTechnicalStage(job)
  ));
  const showReportForm = canMutateJob && canAuthorReport && isReportFormView && expectedOutput !== "SERTIFIKAT_KALIBRASI" && reportReady && ["BELUM_DIAJUKAN", "DRAFT", "PERLU_REVISI"].includes(latestReportStatus);
  const canMarkLhsReady = view === "laporan" && expectedOutput === "LHS" && canMutateJob && ["superadmin", "ketua_kelompok"].includes(currentUserRole) && !lhsReady && ["BELUM_DIAJUKAN", "DRAFT", "PERLU_REVISI"].includes(latestReportStatus);
  const showVerification = view === "verifikasi";

  return (
    <article className={detailMode ? "space-y-4" : "rounded-2xl border bg-white p-5 shadow-sm"}>
      {job.sumber === "PROYEK" && job.kjl_status && job.kjl_status !== "DISETUJUI" && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">Job menunggu penyusunan dan persetujuan KJL. Status: {job.kjl_status.replaceAll("_", " ")}. PILT menyusun layanan, Pemtek melengkapi teknis, lalu Ketua Kelompok memvalidasi.</div>}
      {!detailMode && <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">
              {job.nomor_job} · {jobTitle(job)}
            </h2>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{sourceLabel(job)}</span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{jobOutputLabel(expectedOutput)}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {job.nama_proyek ? `${job.nama_proyek} · ` : ""}
            {job.unit?.nama_unit ?? "Unit belum tercatat"}
            {job.no_kontrak ? ` · Kontrak ${job.no_kontrak}` : ""}
          </p>
        </div>
        {!hideDetailLink && (
          <Link href={jobDetailHref(job)} className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-primary hover:underline">
            Detail Job <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>}
      {!detailMode && <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <StatusInfo label="Tahap Job" status={job.status_pelaksanaan} />
        <Info
          label={isCalibrationJob(job) ? "Penerimaan alat" : "Penerimaan perconto"}
          value={isCalibrationJob(job)
            ? sampleReceived(job) ? `Diterima · ${job.perconto_list?.length ?? 1} alat` : "Belum diterima"
            : !jobNeedsSampleAnswer(job.kategori_job) ? "Tidak ditanyakan untuk kategori ini" : job.ada_sampel == null ? "Belum dijawab" : job.ada_sampel ? (sampleReceived(job) ? `Diterima · ${job.perconto_list?.length ?? 1} perconto` : "Belum diterima") : "Tidak memakai sampel"}
        />
        <Info label="Penugasan Analis" value={!(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? "Tidak diperlukan untuk keluaran ini" : `${tasks.filter((task) => task.status !== "DITARIK").length} aktif · ${tasks.filter((task) => task.status === "DISETUJUI_KETUA").length} disetujui Ketua${tasks.some((task) => task.status === "DITARIK") ? ` · ${tasks.filter((task) => task.status === "DITARIK").length} ditarik` : ""}`} />
        <StatusInfo label="Laporan terakhir" status={latest?.status ?? "BELUM_DIAJUKAN"} />
      </div>}

      {showAssignmentForm && (
        <div className="mt-5 space-y-4">
          <section className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b bg-slate-50/80 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white">{(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? "1" : "i"}</span>
                <h3 className="font-semibold text-slate-950">{retailMode ? "Kirim Job ke Laboratorium" : (["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? "Bagikan tugas pengujian ke Analis" : "Jalur teknis Job"}</h3>
                {tasks.filter((task) => task.status !== "DITARIK").length > 0 && <span className="rounded-full border bg-white px-2.5 py-1 text-xs font-medium text-slate-600">{tasks.filter((task) => task.status !== "DITARIK").length} tugas aktif</span>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{retailMode ? "Job dan lingkupnya mengikuti pembagian KJL. Lengkapi form di bawah untuk menyerahkan Job beserta perconto ke Laboratorium." : !(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? "Keluaran Job ini tidak memakai tugas Analis. Lanjutkan ke penyusunan dokumen hasil sesuai jenis keluaran." : "Satu tugas mencatat satu pekerjaan Analis. Setelah ada tugas, lanjutkan ke langkah 2 untuk merencanakan jumlah perconto Job."}</p>
            </div>
            <div className="space-y-4 p-4">
          {!canMutateJob ? (
            <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">Job sudah melewati tahap teknis aktif. Form pembagian dikunci; riwayat tugas dan alokasi tetap dapat ditinjau.</p>
          ) : jobNeedsSampleAnswer(job.kategori_job) && job.ada_sampel == null ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Jawaban penggunaan sampel belum dicatat. Lengkapi data Job sebelum memprosesnya.</p>
          ) : !retailMode && job.ada_sampel === true && !sampleReceived(job) ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Pembagian belum dapat dilakukan. PILT perlu mencatat penerimaan sampel terlebih dahulu.</p>
          ) : !(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
              <p className="font-semibold text-sky-950">Keluaran: {jobOutputLabel(expectedOutput)}</p>
              <p className="mt-1 text-sm leading-6 text-sky-900">Keluaran ini tidak memerlukan penugasan Analis pada tahap ini. Ketua Kelompok menyusun LHS atau laporan Tenaga Ahli; Laboratorium menyusun sertifikat kalibrasi. Dokumen hasil diajukan ke Koordinator setelah pekerjaan teknis siap.</p>
              {expectedOutput ? <Link href={jobDetailHref(job, "laporan", viewPaths.laporan)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-sky-300 bg-white px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100">Buka penyusunan dokumen hasil <ArrowRight className="h-4 w-4" /></Link> : <p className="mt-2 text-sm text-amber-800">Keluaran belum ditetapkan. Tentukan dari data Job sebelum mengajukan hasil.</p>}
              {tasks.length > 0 && (
                <details className="mt-4 rounded-lg border border-sky-200 bg-white p-3">
                  <summary className="cursor-pointer text-sm font-medium">Riwayat tugas lama ({tasks.length})</summary>
                  <div className="mt-3"><TaskList tasks={tasks} requiresSample={false} /></div>
                </details>
              )}
            </div>
          ) : retailMode ? (
            <RetailLabHandoff job={job} tasks={allTasks} analysts={analysts}
              canSend={canMutateJob && ["superadmin", "pju_admin", "ketua_kelompok"].includes(currentUserRole) && sampleReceived(job)}
              canPrepare={canMutateJob && ["superadmin", "laboratorium"].includes(currentUserRole)}
              busy={busy} execute={execute} />
          ) : (
            <form onSubmit={assignTask} className="grid items-start gap-4 rounded-xl border bg-muted/20 p-4 md:grid-cols-2 xl:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Nama pekerjaan *
                <Input required maxLength={200} value={taskName} onChange={(event) => setTaskName(event.target.value)} className="h-10" />
              </label>
              <label className="grid gap-1 text-sm">
                Analis *
                <select required value={analisId} onChange={(event) => setAnalisId(event.target.value)} className={selectControlClass}>
                  <option value="">{analystsLoading ? "Memuat Analis…" : "Pilih Analis"}</option>
                  {analysts.map((analis) => (
                    <option key={analis.id} value={analis.id}>
                      {analis.nama}
                      {analis.unit_kerja?.nama_unit ? ` · ${analis.unit_kerja.nama_unit}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Parameter uji
                <Input value={parameter} onChange={(event) => setParameter(event.target.value)} maxLength={300} className="h-10" />
              </label>
              <label className="grid gap-1 text-sm">
                Metode uji
                {methods.length > 0 ? (
                  <>
                    <FilterCombobox
                      options={methodOptions}
                      value={methodId}
                      onValueChange={(value) => {
                      setMethodId(value);
                      const selected = methods.find((item) => String(item.id) === value);
                      setParameter(value === "__manual__" ? "" : selected?.nama ?? "");
                      setMethod(value === "__manual__" ? "" : selected?.deskripsi ?? "");
                      }}
                      label="Pilih analisa/metode uji"
                    />
                    {(methodId === "__manual__" || !methodId) && <Input value={method} onChange={(event) => setMethod(event.target.value)} maxLength={200} className="h-10" placeholder="Metode uji" />}
                  </>
                ) : (
                  <Input value={method} onChange={(event) => { setMethod(event.target.value); setMethodId(""); }} maxLength={200} className="h-10" placeholder={methodQuery.isLoading ? "Memuat master metode..." : "Nama metode uji (manual)"} />
                )}
              </label>
              <p className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 md:col-span-2 xl:col-span-2">
                Setelah tugas dibagikan, atur jumlah perconto Job. Berikutnya, serah-terima fisik dan pembagian perconto ke tiap tugas dicatat di bagian bawah halaman ini.
              </p>
              <div className="flex justify-end md:col-span-2 xl:col-span-2">
                <Button type="submit" disabled={!analisId || busy === `bagi:${job.id}`}>
                  <UsersRound className="mr-2 h-4 w-4" />
                  Bagikan tugas
                </Button>
              </div>
            </form>
          )}
            </div>
          </section>
          {job.ada_sampel === true && (
            <TaskList
              tasks={tasks}
              requiresSample={!retailMode && Boolean(job.ada_sampel)}
              canWithdraw={showAssignmentForm && canMutateJob && (["superadmin", "pju_admin", "laboratorium"].includes(currentUserRole) || (retailMode && currentUserRole === "ketua_kelompok"))}
              busy={busy}
              execute={execute}
            />
          )}
          {job.sumber !== "RETAIL" && job.ada_sampel === true && (
            <PercontoAllocationPlan job={job} busy={busy} execute={execute} readOnly={!canMutateJob} />
          )}
          {job.sumber !== "RETAIL" && job.ada_sampel === true && tasks.some((task) => task.status !== "DITARIK") && (
            <PjuLabHandoff job={job} busy={busy} execute={execute} readOnly={!canMutateJob || !["superadmin", "pju_admin", "ketua_kelompok"].includes(currentUserRole)} />
          )}
          {job.sumber !== "RETAIL" && (job.proses?.serah_terima_lab_list ?? []).map((handoff: AnyRow) => (
            <LabHandoffCard key={handoff.id} handoff={handoff} busy={busy} execute={execute} readOnly={!canMutateJob || !["superadmin", "laboratorium"].includes(currentUserRole)} />
          ))}
          {job.sumber !== "RETAIL" && job.ada_sampel === true && (["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) &&
            tasks.filter((task) => (task.status === "DITUGASKAN" || (task.distribusi_perconto_list ?? []).length > 0) && job.ada_sampel === true).map((task) => (
              <PercontoDispatch key={task.id} task={task} handoffs={job.proses?.serah_terima_lab_list ?? []} busy={busy} execute={execute} readOnly={!canMutateJob || !["superadmin", "laboratorium"].includes(currentUserRole)} />
            ))}
        </div>
      )}

      {showAnalystTasks && (
        <div className="mt-5 space-y-3">
          {!(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) ? (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
              <p className="font-semibold">Penugasan Analis tidak diperlukan untuk {jobOutputLabel(expectedOutput)}.</p>
              <p className="mt-1">Tugas historis tetap tersimpan; keluaran ini tidak menunggu hasil tugas Analis.</p>
              {tasks.length > 0 && (
                <details className="mt-3 rounded-lg border border-sky-200 bg-white p-3">
                  <summary className="cursor-pointer font-medium">Riwayat tugas lama ({tasks.length})</summary>
                  <div className="mt-3"><TaskList tasks={tasks} requiresSample={false} /></div>
                </details>
              )}
            </div>
          ) : (
            <>
              {tasks.map((task) => (
                <AnalystTask key={task.id} task={task} requiresSample={Boolean(job.ada_sampel)} legacyReceiptRecorded={Boolean(job.proses?.tanggal_sampel_diterima)} retailJob={retailMode ? job : undefined} busy={busy} execute={execute} readOnly={!canMutateJob} />
              ))}
              {tasks.length === 0 && <p className="rounded-lg bg-muted/30 p-4 text-sm text-muted-foreground">Belum ada tugas yang dibagikan kepada Anda.</p>}
            </>
          )}
        </div>
      )}

      {showLabTasks && (
        <div className="mt-5 space-y-4">
          {view === "distribusi" && (["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) && tasks.filter((task) => ["DISETUJUI_LAB", "DISETUJUI_KETUA"].includes(task.status)).map((task) => (
            <GroupResultReview key={task.id} task={task} busy={busy} execute={execute} canReview={canMutateJob && ["superadmin", "ketua_kelompok"].includes(currentUserRole)} />
          ))}
          {view === "laboratorium" && (["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) && tasks.filter((task) => Boolean(task.hasil) || ["MENUNGGU_PEMERIKSAAN_LAB", "DISETUJUI_LAB", "DISETUJUI_KETUA", "PERLU_PERBAIKAN"].includes(task.status)).map((task) => retailMode && ["DISETUJUI_LAB", "DISETUJUI_KETUA"].includes(task.status)
            ? <RetailGroupResultReview key={task.id} job={job} task={task} busy={busy} execute={execute} canReview={canMutateJob && ["superadmin", "ketua_kelompok"].includes(currentUserRole)} />
            : <LabTaskReview key={task.id} task={task} retailJob={retailMode ? job : undefined} busy={busy} execute={execute} readOnly={!canMutateJob || !["superadmin", "laboratorium"].includes(currentUserRole) || task.status !== "MENUNGGU_PEMERIKSAAN_LAB"} />)}
          {view === "laboratorium" && !(["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) && tasks.length > 0 && <p className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">Riwayat tugas Analis tidak menjadi prasyarat untuk {jobOutputLabel(expectedOutput)}.</p>}
          {view === "laporan" && expectedOutput === "LHS" && !lhsReady && (
            <section className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div><h3 className="font-semibold text-amber-950">Konfirmasi kesiapan pekerjaan teknis</h3><p className="mt-1 text-sm leading-5 text-amber-900">Ketua Kelompok menandai pekerjaan teknis selesai sebelum formulir LHS dibuka. Status Job tetap berjalan sampai LHS diajukan untuk verifikasi.</p></div>
              {canMarkLhsReady && <Button type="button" disabled={busy === `siap-lhs:${job.id}`} onClick={() => void confirmLhsReady()}><Check className="mr-2 size-4" />Tandai siap disusun</Button>}
              {!canMarkLhsReady && <StatusBadge status="MENUNGGU_KETUA_KELOMPOK" label="Menunggu Ketua Kelompok" />}
            </section>
          )}
          {retailMode && expectedOutput === "LHU" && view === "laporan" && !retailScope && !showReportForm && (job.retail_job_alokasi_list ?? []).length > 0 && (
            <section className="space-y-3 rounded-xl border bg-white p-4">
              <h3 className="font-semibold">Penyusunan LHU per Job</h3>
              {(job.retail_job_alokasi_list ?? []).map((allocation) => {
                const assigned = allTasks.filter((task) => task.retail_job_alokasi_id === allocation.id && task.status !== "DITARIK");
                const ready = assigned.length > 0 && assigned.every((task) => task.status === "DISETUJUI_KETUA");
                return <section className="space-y-3 rounded-lg border bg-slate-50/60 p-3" key={allocation.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-medium">{allocation.nomor_job} · {allocation.nama_job}</p><p className="mt-1 text-xs text-muted-foreground">{assigned.filter((task) => task.status === "DISETUJUI_KETUA").length} dari {assigned.length} tugas disetujui Ketua Kelompok</p></div>
                    {!ready && <StatusBadge status="MENUNGGU_VALIDASI" label="Menunggu validasi" />}
                  </div>
                  {ready ? <JobCard
                    job={job}
                    view="laporan"
                    currentUserId={currentUserId}
                    currentUserRole={currentUserRole}
                    analysts={analysts}
                    analystsLoading={analystsLoading}
                    busy={busy}
                    execute={execute}
                    hideDetailLink
                    detailMode
                    allocationId={allocation.id}
                  /> : <p className="text-sm text-muted-foreground">Form LHU tersedia setelah hasil seluruh tugas pada Job ini disetujui Laboratorium dan Ketua Kelompok.</p>}
                </section>;
              })}
            </section>
          )}
          {view === "laporan" && (["LHU", "SERTIFIKAT_KALIBRASI"].includes(expectedOutput ?? "")) && !reportReady && !(retailMode && !retailScope && (job.retail_job_alokasi_list ?? []).length > 0) && (
            <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div>
                <h3 className="font-semibold text-amber-950">LHU belum siap dibuat</h3>
                <p className="mt-1 text-sm leading-5 text-amber-900">Draft LHU tersedia setelah pengujian teknis selesai, seluruh hasil diperiksa Laboratorium, lalu disetujui Ketua Kelompok.</p>
              </div>
              {activeReportTasks.length ? (
                <div className="divide-y rounded-lg border border-amber-200 bg-white">
                  {activeReportTasks.map((task) => (
                    <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                      <span className="text-sm font-medium">{task.nama_tugas || task.parameter_uji || "Tugas pengujian"}</span>
                      <StatusBadge status={task.status} />
                    </div>
                  ))}
                </div>
              ) : <p className="rounded-lg border border-amber-200 bg-white px-3 py-2.5 text-sm text-muted-foreground">Belum ada tugas teknis aktif untuk Job ini.</p>}
              <p className="text-xs text-amber-900">{activeReportTasks.filter((task) => task.status === "DISETUJUI_KETUA").length} dari {activeReportTasks.length} tugas aktif sudah disetujui Ketua Kelompok.</p>
            </section>
          )}
          {showReportForm && (
            <form onSubmit={submitReport} className="grid grid-cols-1 gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 md:grid-cols-2 xl:grid-cols-3">
              <div className="md:col-span-2 xl:col-span-3">
                <h3 className="font-semibold">Susun {jobOutputLabel(expectedOutput)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{expectedOutput === "LHU" ? "Semua tugas aktif telah disetujui Laboratorium dan Ketua Kelompok. Simpan draft untuk meninjau isinya; pengajuan ke Koordinator dilakukan terpisah." : `${jobOutputLabel(expectedOutput)} dapat disimpan sebagai draft setelah kesiapan pekerjaan teknis dikonfirmasi. Ajukan draft ke Koordinator setelah isinya siap.`} Verifikasi final Pimpinan belum diaktifkan pada alur ini.</p>
              </div>
              {hasRetailDraft && (
                <RetailLhuEditor samples={reportSamples} lines={retailLines} rows={draftRows}
                  onChange={(rows) => { setDraftRows(rows); setLhuPreviewUrl(""); }}
                  metadata={[
                    ["Laboratorium uji", tasks[0]?.retail_penugasan?.laboratorium ?? reportLabNames],
                    ["Ref No. PP", job.no_kontrak ?? job.nomor_order_pilt ?? job.nomor_job],
                    ["Kelompok", selectedAllocation?.unit_kerja?.nama_unit ?? job.unit?.nama_unit ?? ""],
                    ["Laboratorium", tasks[0]?.retail_penugasan?.laboratorium ?? reportLabNames],
                    ["Job", selectedAllocation?.nama_job ?? job.nama_job ?? ""],
                    ["Jenis / Type", [...new Set(reportSamples.map((sample) => sample.sifat_perconto))].join(", ")],
                    ["Tanggal diterima / Received Date", dateLabel(reportSamples.map((sample) => sample.tanggal_diterima).sort()[0])],
                  ]} />
              )}
              {expectedOutput === "LHU" && !hasRetailDraft && (
                <section className="rounded-xl border bg-white p-3 md:col-span-2 xl:col-span-3">
                  <div>
                    <h4 className="font-semibold">Data LHU dari Job</h4>
                    <p className="mt-1 text-xs text-muted-foreground">Identitas order, pelanggan, perconto, dan hasil Analis akan terisi otomatis dari data yang sudah dicatat.</p>
                  </div>
                  <dl className="mt-3 grid gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                    {reportIdentity.map(([label, value]) => (
                      <div key={label} className="min-w-0 border-b pb-2">
                        <dt className="text-[11px] text-muted-foreground">{label}</dt>
                        <dd className="mt-1 break-words text-sm font-medium">{String(value ?? "Belum tersedia")}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 text-xs text-muted-foreground">Alamat, telepon, dan faks pelanggan diambil dari Master Client bila tersedia. Data yang tidak tercatat akan tampil kosong pada PDF.</p>
                  <details className="mt-3 rounded-lg border bg-slate-50/70 p-3">
                    <summary className="cursor-pointer text-sm font-medium">Periksa perconto dan hasil Analis ({reportSamples.length} perconto · {approvedReportTasks.length} tugas disetujui)</summary>
                    <div className="mt-3 space-y-4">
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Perconto</h5>
                        {reportSamples.length ? (
                          <div className="mt-2 divide-y rounded-lg border bg-white">
                            {reportSamples.map((sample: AnyRow) => (
                              <div key={sample.id ?? sample.nomor_perconto} className="flex flex-wrap justify-between gap-2 px-3 py-2 text-xs">
                                <span className="font-medium">{sample.nomor_perconto} · {sample.sifat_perconto}</span>
                                <span className="text-muted-foreground">{sample.jumlah} {sample.satuan} · diterima {dateLabel(sample.tanggal_diterima)}</span>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-xs text-muted-foreground">Daftar perconto akan diambil dari penerimaan Job.</p>}
                      </div>
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Hasil tugas Analis</h5>
                        {approvedReportTasks.length ? (
                          <div className="mt-2 divide-y rounded-lg border bg-white">
                            {approvedReportTasks.map((task: AnyRow) => (
                              <div key={task.id} className="grid gap-1 px-3 py-2 text-xs sm:grid-cols-2">
                                <span className="font-medium">{task.nama_tugas} · {task.analis?.nama ?? "Analis"}</span>
                                <span className="text-muted-foreground">{[task.parameter_uji, task.metode_uji].filter(Boolean).join(" · ") || "Metode belum dicatat"}</span>
                                <span className="sm:col-span-2">{task.hasil || "Hasil belum dicatat"}</span>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-xs text-muted-foreground">Hasil yang sudah lolos pemeriksaan Laboratorium dan validasi Ketua Kelompok akan muncul di sini.</p>}
                      </div>
                    </div>
                  </details>
                </section>
              )}
              {expectedOutput === "LHU" ? <label className="grid gap-1 text-sm">
                Nomor Laporan (LHU) / Report Number
                <Input readOnly value={reportNumber ?? "Dibuat saat disimpan."} className="h-10 bg-muted" />
                <span className="text-xs leading-5 text-muted-foreground">{reportNumberHint}</span>
              </label> : <label className="grid gap-1 text-sm">
                Nomor / ID dokumen eksternal *
                <Input required maxLength={100} value={externalReportNumber || (["DRAFT", "PERLU_REVISI"].includes(String(latest?.status)) ? String(latest?.nomor_laporan ?? "") : "")} onChange={(event) => setExternalReportNumber(event.target.value)} className="h-10" placeholder={`Nomor pada ${jobOutputLabel(expectedOutput)}`} />
              </label>}
              <label className="grid gap-1 text-sm">
                {expectedOutput === "LHU" ? "Tanggal Penerbitan / Date of Issued *" : "Tanggal laporan *"}
                <Input required type="date" value={reportDate} onChange={(event) => { setReportDate(event.target.value); setLhuPreviewUrl(""); setLhuPreviewError(""); }} className="h-10" />
              </label>
              {expectedOutput === "LHU" ? (
                <div className="grid gap-2 md:col-span-2 xl:col-span-3">
                  <label className="grid gap-1 text-sm">
                    Koordinator verifikator *
                    <FilterCombobox
                      options={reportVerifierOptions}
                      value={reportVerifierId}
                      onValueChange={(value) => { setReportVerifierId(value); setLhuPreviewUrl(""); setLhuPreviewError(""); }}
                      label="Pilih Koordinator atau Superadmin"
                      disabled={reportVerifierQuery.isLoading || reportVerifiers.length === 0 || busy === `laporan:${job.id}`}
                    />
                  </label>
                  {reportVerifierQuery.isLoading ? (
                    <p className="text-xs text-muted-foreground">Memuat Koordinator pada unit Job ini…</p>
                  ) : reportVerifierQuery.isError ? (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{apiErrorMessage(reportVerifierQuery.error, "Daftar Koordinator gagal dimuat.")}</p>
                  ) : reportVerifiers.length === 0 ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada akun Koordinator atau Superadmin aktif yang dapat dipilih sebagai verifikator LHU.</p>
                  ) : (
                    <p className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm leading-5 text-sky-950">
                      Sistem menyusun PDF LHU dari data Job, perconto, metode, dan hasil yang sudah disetujui Laboratorium serta Ketua Kelompok. File hasil yang diunggah Analis dilampirkan setelah halaman laporan. Draft dapat diperiksa sebelum diajukan ke Koordinator yang dipilih.
                    </p>
                  )}
                </div>
              ) : (
                <DocumentUploadField
                  label="File PDF *"
                  accept=".pdf"
                  value={reportFile}
                  onChange={setReportFile}
                  disabled={busy === `laporan:${job.id}`}
                  className="min-w-0 border-0 bg-transparent p-0 shadow-none md:col-span-2 xl:col-span-1"
                />
              )}
              <div className="flex items-end justify-end md:col-span-2 xl:col-span-3">
                {expectedOutput === "LHU" && (
                  <Button type="button" variant="outline" onClick={() => void previewLhu()} disabled={!reportDate || !reportVerifierId || !draftValid || lhuPreviewLoading || reportVerifierQuery.isLoading || busy === `laporan:${job.id}`}>
                    <FileText className="mr-2 h-4 w-4" />
                    {lhuPreviewLoading ? "Membuat pratinjau..." : "Pratinjau PDF LHU"}
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => void persistReport(true)} disabled={(expectedOutput === "LHU" ? !reportVerifierId || !draftValid || reportVerifierQuery.isLoading : (!reportFile && latest?.status !== "DRAFT") || (!externalReportNumber.trim() && !latest?.nomor_laporan)) || busy === `laporan:${job.id}`}>
                  <FileText className="mr-2 h-4 w-4" />
                  {latest?.status === "DRAFT" ? "Perbarui draft" : "Simpan draft"}
                </Button>
                <Button type="submit" disabled={latest?.status !== "DRAFT" || (expectedOutput === "LHU" ? !reportVerifierId || !draftValid || reportVerifierQuery.isLoading : !externalReportNumber.trim() && !latest?.nomor_laporan) || busy === `laporan:${job.id}`}>
                  <ArrowRight className="mr-2 h-4 w-4" />
                  Ajukan verifikasi
                </Button>
              </div>
              {lhuPreviewError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 md:col-span-2 xl:col-span-3">{lhuPreviewError}</p>}
              {expectedOutput === "LHU" && lhuPreviewUrl && (
                <section className="overflow-hidden rounded-xl border bg-white md:col-span-2 xl:col-span-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3">
                    <div>
                      <h4 className="text-sm font-semibold">Pratinjau LHU</h4>
                      <p className="mt-1 text-xs text-muted-foreground">Periksa isi laporan dan tanggal penerbitan sebelum mengajukan.</p>
                    </div>
                    <a href={lhuPreviewUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary underline">Buka PDF penuh</a>
                  </div>
                  <iframe title="Pratinjau PDF LHU" src={lhuPreviewUrl} className="h-[70vh] min-h-[520px] w-full bg-slate-100" />
                </section>
              )}
            </form>
          )}
          {!retailMode && view !== "lab-perconto" && expectedOutput === "LHU" && tasks.length > 0 && <TaskList tasks={tasks} requiresSample={Boolean(job.ada_sampel)} />}
        </div>
      )}

      {expectedOutput === "SERTIFIKAT_KALIBRASI" && ["laporan", "verifikasi", "detail", "distribusi"].includes(view) && !isGenericCertificateReport && (
        <CalibrationCertificatePanel
          job={job}
          view={view}
          currentUserRole={currentUserRole}
          canMutateJob={canMutateJob}
          busy={busy}
          execute={execute}
        />
      )}

      {retailMode && showVerification && expectedOutput === "LHU" && tasks.filter((task) => ["DISETUJUI_LAB", "DISETUJUI_KETUA"].includes(task.status)).map((task) => (
        <RetailGroupResultReview key={task.id} job={job} task={task} busy={busy} execute={execute} canReview={canMutateJob && ["superadmin", "ketua_kelompok"].includes(currentUserRole)} />
      ))}
      {showVerification && latest && (expectedOutput !== "SERTIFIKAT_KALIBRASI" || isGenericCertificateReport) && <ReportReview evidence={latest} job={job} currentUserId={currentUserId} currentUserRole={currentUserRole} busy={busy} execute={execute} />}
    </article>
  );
}

function CalibrationCertificatePanel({
  job,
  view,
  currentUserRole,
  canMutateJob,
  busy,
  execute,
}: {
  job: Job;
  view: View;
  currentUserRole: string;
  canMutateJob: boolean;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const certificatesQuery = useQuery({
    queryKey: ["pengujian", "sertifikat-kalibrasi", job.sumber, job.id],
    queryFn: async () => rowsOf(await requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/sertifikat-kalibrasi`)),
    enabled: ["laporan", "verifikasi", "detail", "distribusi"].includes(view),
  });
  const certificates = certificatesQuery.data ?? [];
  const certificateByTool = new Map<string, AnyRow>(certificates.map((row: AnyRow) => [String(row.perconto_id), row]));
  const receivedTools = useMemo(() => job.perconto_list ?? [], [job.perconto_list]);
  const tools = receivedTools.filter((tool: AnyRow) => !certificateByTool.has(String(tool.id)) || certificateByTool.get(String(tool.id))?.status === "PERLU_REVISI");
  const [toolId, setToolId] = useState("");
  const [certificateCode, setCertificateCode] = useState(job.nomor_job);
  const [toolCode, setToolCode] = useState("");
  const [toolName, setToolName] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [serial, setSerial] = useState("");
  const [capacity, setCapacity] = useState("");
  const [smallestDivision, setSmallestDivision] = useState("");
  const [other, setOther] = useState("");
  const [owner, setOwner] = useState(job.nama_client || job.nama_pelanggan || "");
  const [ownerAddress, setOwnerAddress] = useState(job.alamat_pelanggan || "");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerFax, setOwnerFax] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [issueDate, setIssueDate] = useState(dateToday());

  useEffect(() => {
    if (!toolId && tools.length) setToolId(String(tools[0].id));
  }, [toolId, tools]);
  useEffect(() => {
    const selected = receivedTools.find((row: AnyRow) => String(row.id) === toolId);
    if (!selected) return;
    const existing = certificateByTool.get(String(selected.id));
    let receipt: AnyRow = {};
    try { receipt = JSON.parse(selected.keterangan ?? "{}"); } catch { /* Legacy text note. */ }
    setManufacturer(receipt.merek_pabrik ?? "");
    setSerial(receipt.tipe_nomor_seri ?? "");
    setCapacity(receipt.kelas_kapasitas ?? "");
    setSmallestDivision(receipt.skala_terkecil ?? "");

    setToolCode(existing?.no_kode_alat ?? selected.nomor_perconto ?? "");
    setToolName(existing?.nama_alat ?? selected.sifat_perconto ?? "");
    if (existing) {
      setCertificateCode(existing.kode ?? job.nomor_job);
      setManufacturer(existing.merek_pabrik ?? "");
      setSerial(existing.tipe_nomor_seri ?? "");
      setCapacity(existing.kelas_kapasitas ?? "");
      setSmallestDivision(existing.skala_terkecil ?? "");
      setOther(existing.lain_lain ?? "");
      setOwner(existing.nama_pemilik ?? job.nama_client ?? job.nama_pelanggan ?? "");
      setOwnerAddress(existing.alamat_pemilik ?? job.alamat_pelanggan ?? "");
      setOwnerPhone(existing.telepon_pemilik ?? "");
      setOwnerFax(existing.fax_pemilik ?? "");
      setOwnerEmail(existing.email_pemilik ?? "");
      setIssueDate(existing.tanggal_terbit ? String(existing.tanggal_terbit).slice(0, 10) : dateToday());
    }
  // Refill only when the selected received tool changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId, receivedTools]);
  const toolOptions = [
    { value: "", label: "Pilih alat diterima" },
    ...tools.map((tool: AnyRow) => ({ value: String(tool.id), label: `${tool.nomor_perconto} · ${tool.sifat_perconto}`, badges: [`Diterima ${dateLabel(tool.tanggal_diterima)}`] })),
  ];
  const canSubmit = ["laporan", "distribusi"].includes(view) && (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status !== "DITARIK").length > 0 && (job.proses?.tugas ?? []).filter((task: AnyRow) => task.status !== "DITARIK").every((task: AnyRow) => task.status === "DISETUJUI_KETUA") && canMutateJob && ["laboratorium", "superadmin"].includes(currentUserRole);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!toolId) return;
    const path = `/api/pengujian/jobs/${job.sumber}/${job.id}/sertifikat-kalibrasi`;
    await execute(
      `sertifikat-kalibrasi:${job.id}`,
      () => requestHrisApi(path, { method: "POST", body: JSON.stringify({
        perconto_id: toolId,
        kode: certificateCode,
        no_kode_alat: toolCode,
        nama_alat: toolName,
        merek_pabrik: manufacturer,
        tipe_nomor_seri: serial,
        kelas_kapasitas: capacity,
        skala_terkecil: smallestDivision,
        lain_lain: other,
        nama_pemilik: owner,
        alamat_pemilik: ownerAddress,
        telepon_pemilik: ownerPhone,
        fax_pemilik: ownerFax,
        email_pemilik: ownerEmail,
        tanggal_terbit: issueDate,
      }) }),
      "Sertifikat diajukan ke Ketua Kelompok untuk verifikasi.",
    );

    await queryClient.invalidateQueries({ queryKey: ["pengujian", "sertifikat-kalibrasi", job.sumber, job.id] });
  }

  return (
    <section className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-violet-950">Sertifikat Kalibrasi · alat pelanggan</h3>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-violet-900">Form dan verifikasi mengikuti field yang terdokumentasi di JLTv2. Setiap alat yang diterima memiliki satu nomor sertifikat. Unggah PDF sertifikat resmi; alat pelanggan ini tidak masuk inventaris Lemigas.</p>
        </div>
        <StatusBadge status={certificatesQuery.isLoading ? "MEMUAT" : certificates.length ? "TERCATAT" : "BELUM_DIAJUKAN"} label={certificatesQuery.isLoading ? "Memuat sertifikat" : `${certificates.length} sertifikat`} />
      </div>
      {certificatesQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{apiErrorMessage(certificatesQuery.error, "Daftar sertifikat gagal dimuat.")}</p>}
      {canSubmit && (tools.length > 0 ? (
        <form onSubmit={submit} className="space-y-4 rounded-xl border bg-white p-4">
          <div>
            <h4 className="font-medium text-slate-950">{certificates.some((row: AnyRow) => row.status === "PERLU_REVISI") ? "Perbaiki sertifikat" : "Catat sertifikat alat"}</h4>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Pilih alat dari penerimaan PILT, periksa identitas alat dan pemiliknya, lalu unggah file PDF. Nomor sertifikat dibuat otomatis saat disimpan.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="grid gap-1 text-sm md:col-span-2 xl:col-span-3">Alat diterima *
              <FilterCombobox options={toolOptions} value={toolId} onValueChange={setToolId} label="Pilih alat eksternal yang diterima" />
            </label>
            <label className="grid gap-1 text-sm">Nomor order / kode Job<Input readOnly value={job.nomor_order_pilt || job.nomor_job} className="h-10 bg-muted/50" /></label>
            <label className="grid gap-1 text-sm">Kode *<Input required maxLength={100} value={certificateCode} onChange={(event) => setCertificateCode(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">No./kode alat<Input maxLength={100} value={toolCode} onChange={(event) => setToolCode(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Nama alat *<Input required maxLength={200} value={toolName} onChange={(event) => setToolName(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Merek pabrik<Input maxLength={200} value={manufacturer} onChange={(event) => setManufacturer(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Tipe / nomor seri<Input maxLength={200} value={serial} onChange={(event) => setSerial(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Kelas kapasitas<Input maxLength={200} value={capacity} onChange={(event) => setCapacity(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Skala terkecil<Input maxLength={200} value={smallestDivision} onChange={(event) => setSmallestDivision(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Lain-lain<Input maxLength={500} value={other} onChange={(event) => setOther(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Nama pemilik *<Input required maxLength={200} value={owner} onChange={(event) => setOwner(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm md:col-span-2">Alamat pemilik<Input maxLength={500} value={ownerAddress} onChange={(event) => setOwnerAddress(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Telepon<Input maxLength={50} value={ownerPhone} onChange={(event) => setOwnerPhone(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Fax<Input maxLength={50} value={ownerFax} onChange={(event) => setOwnerFax(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Email<Input type="email" maxLength={150} value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} className="h-10" /></label>
            <label className="grid gap-1 text-sm">Tanggal terbit<Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} className="h-10" /></label>
            <p className="text-sm text-muted-foreground md:col-span-2">PDF sertifikat dibuat otomatis oleh sistem dari data alat dan pemilik.</p>
          </div>
          <div className="flex justify-end"><Button type="submit" disabled={!toolId || !certificateCode.trim() || !toolName.trim() || !owner.trim() || busy === `sertifikat-kalibrasi:${job.id}`}><FileText className="mr-2 h-4 w-4" />Ajukan sertifikat</Button></div>
        </form>
      ) : <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada alat eksternal yang diterima untuk Job ini. Catat penerimaan alat melalui antrean Sampel/Alat terlebih dahulu.</p>)}
      {certificatesQuery.isLoading ? <p className="rounded-lg border bg-white p-3 text-sm text-muted-foreground">Memuat daftar sertifikat…</p> : certificates.length ? (
        <div className="space-y-3">
          {certificates.map((certificate: AnyRow) => (
            <CalibrationCertificateCard key={certificate.id} certificate={certificate} job={job} view={view} currentUserRole={currentUserRole} busy={busy} execute={execute} />
          ))}
        </div>
      ) : <p className="rounded-lg border border-dashed bg-white p-3 text-sm text-muted-foreground">Belum ada sertifikat kalibrasi yang diajukan.</p>}
      {!canSubmit && certificates.length === 0 && view === "laporan" && <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-muted-foreground">Pengajuan sertifikat dilakukan Laboratorium setelah alat diterima dan seluruh hasil tugas disetujui Lab serta Ketua Kelompok.</p>}
    </section>
  );
}

function CalibrationCertificateCard({
  certificate,
  job,
  view,
  currentUserRole,
  busy,
  execute,
}: {
  certificate: AnyRow;
  job: Job;
  view: View;
  currentUserRole: string;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [issueDate, setIssueDate] = useState(certificate.tanggal_terbit ? String(certificate.tanggal_terbit).slice(0, 10) : dateToday());
  const stageRole: Record<string, string> = {
    MENUNGGU_KETUA_KELOMPOK: "ketua_kelompok",
    MENUNGGU_L1: "koordinator",
    MENUNGGU_L2: "pimpinan",
  };
  const stage = String(certificate.status ?? "");
  const canReview = ["verifikasi", "distribusi"].includes(view) && Boolean(stageRole[stage]) && (currentUserRole === "superadmin" || currentUserRole === stageRole[stage]);

  async function decide(decision: "SETUJU" | "PERLU_REVISI") {
    if (decision === "PERLU_REVISI" && !note.trim()) return;
    const path = `/api/pengujian/jobs/${job.sumber}/${job.id}/sertifikat-kalibrasi/${certificate.id}/verifikasi`;
    await execute(
      `verifikasi-sertifikat:${certificate.id}`,
      () => requestHrisApi(path, {
        method: "POST",
        body: JSON.stringify({ keputusan: decision, ...(note.trim() ? { catatan: note.trim() } : {}), ...(stage === "MENUNGGU_L2" ? { tanggal_terbit: issueDate } : {}) }),
      }),
      decision === "SETUJU" ? "Verifikasi sertifikat berhasil dicatat." : "Sertifikat dikembalikan untuk revisi.",
    );
    setNote("");
  }

  return (
    <article className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">{certificate.nomor_sertifikat} · versi {certificate.versi}</p>
          <h4 className="mt-1 font-semibold text-slate-950">{certificate.nama_alat}</h4>
          <p className="mt-1 text-sm text-muted-foreground">{certificate.perconto?.nomor_perconto} · {certificate.perconto?.sifat_perconto} · pemilik {certificate.nama_pemilik}</p>
        </div>
        <div className="flex items-center gap-2"><StatusBadge status={certificate.status} /><a href={uploadedFileUrl(certificate.file_path)} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-sm font-medium text-primary hover:bg-muted">Buka PDF</a></div>
      </div>
      <dl className="grid gap-x-4 gap-y-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {[["Merek pabrik", certificate.merek_pabrik], ["Tipe / nomor seri", certificate.tipe_nomor_seri], ["Kelas kapasitas", certificate.kelas_kapasitas], ["Skala terkecil", certificate.skala_terkecil], ["Kode", certificate.kode], ["Tanggal terbit", certificate.tanggal_terbit ? dateLabel(certificate.tanggal_terbit) : "Belum ditetapkan"], ["Alamat pemilik", certificate.alamat_pemilik], ["Telepon / fax", [certificate.telepon_pemilik, certificate.fax_pemilik].filter(Boolean).join(" / ")], ["Email", certificate.email_pemilik]].map(([label, value]) => <div key={String(label)} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words font-medium">{String(value || "—")}</dd></div>)}
      </dl>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Riwayat verifikasi</p>
        {(certificate.review_list ?? []).length ? <ol className="grid gap-2 md:grid-cols-3">{(certificate.review_list ?? []).map((review: AnyRow) => <li key={review.id} className="rounded-lg border p-3 text-xs"><p className="font-semibold">{statusLabel(review.tahap)} · {statusLabel(review.keputusan)}</p><p className="mt-1 text-muted-foreground">{review.reviewer?.nama ?? "Reviewer"} · {dateLabel(review.direview_pada)}</p>{review.catatan && <p className="mt-1 text-slate-700">{review.catatan}</p>}</li>)}</ol> : <p className="text-sm text-muted-foreground">Belum ada verifikasi.</p>}
      </div>
      {canReview && (
        <div className="grid gap-3 border-t pt-3 md:grid-cols-2">
          {stage === "MENUNGGU_L2" && <label className="grid gap-1 text-sm">Tanggal terbit sertifikat *<Input required type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} className="h-10" /></label>}
          <label className="grid gap-1 text-sm md:col-span-2">Catatan verifikasi{stage === "MENUNGGU_L2" ? "" : " (wajib jika revisi)"}<textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} className={textareaControlClass} /></label>
          <div className="flex justify-end gap-2 md:col-span-2">
            <Button type="button" variant="outline" disabled={!note.trim() || busy === `verifikasi-sertifikat:${certificate.id}`} onClick={() => void decide("PERLU_REVISI")}>Minta revisi</Button>
            <Button type="button" disabled={(stage === "MENUNGGU_L2" && !issueDate) || busy === `verifikasi-sertifikat:${certificate.id}`} onClick={() => void decide("SETUJU")}><Check className="mr-2 h-4 w-4" />Verifikasi</Button>
          </div>
        </div>
      )}
    </article>
  );
}


function CalibrationReceiptFields({ job, value, onChange }: { job?: Job; value: Record<string, string>; onChange: (value: Record<string, string>) => void }) {
  const lines: AnyRow[] = job?.nama_layanan_list ?? [];
  const remaining = (line: AnyRow) => Math.max(0, Number(line.jumlah) - (job?.perconto_list ?? []).reduce((total: number, tool: AnyRow) => {
    try { return total + (JSON.parse(tool.keterangan ?? "{}").kjl_item_id === line.id ? Number(tool.jumlah) : 0); } catch { return total; }
  }, 0));

  return <div className="grid gap-3 sm:grid-cols-2">
    <p className="text-xs text-muted-foreground sm:col-span-2">Catat satu alat per nomor seri. Setiap alat memiliki sertifikat tersendiri.</p>
    {job?.sumber === "RETAIL" && <label className="grid gap-1 text-sm sm:col-span-2">Alat dari kebutuhan KJL *<select required className={selectControlClass} value={value.kjl_item_id ?? ""} onChange={(event) => onChange({ ...value, kjl_item_id: event.target.value })}><option value="">Pilih kebutuhan KJL</option>{lines.map((line) => <option key={line.id} value={line.id} disabled={remaining(line) <= 0}>{line.nama_layanan} ? sisa {remaining(line)} dari {line.jumlah} alat</option>)}</select></label>}
    {[["merek_pabrik", "Merek pabrik"], ["tipe_nomor_seri", "Tipe / nomor seri"], ["skala_terkecil", "Skala terkecil"], ["kelas_kapasitas", "Kelas / kapasitas"], ["keterangan", "Keterangan"]].map(([key, label]) => <label key={key} className="grid gap-1 text-sm">{label} *<Input required maxLength={200} value={value[key] ?? ""} onChange={(event) => onChange({ ...value, [key]: event.target.value })} /></label>)}
  </div>;
}

function QuickSampleIntakeForm({ group, busy, onSubmit, onReadyChange }: { group: Job[]; busy: string; onSubmit: (job: Job, values: Record<string, unknown>) => Promise<void>; onReadyChange: (ready: boolean) => void }) {
  const eligibleTargets = group.filter((job) => needsPhysicalReceipt(job) && isInTechnicalStage(job) && !jobIsTerminal(job));
  const [targetId, setTargetId] = useState(() => eligibleTargets.find(isCalibrationJob)?.id ?? eligibleTargets[0]?.id ?? "");
  const target = eligibleTargets.find((job) => job.id === targetId) ?? eligibleTargets[0];
  const catalogType = isCalibrationJob(target) ? "ALAT" : "PERCONTO";
  const isCalibration = catalogType === "ALAT";
  const catalogQuery = useQuery({
    queryKey: ["master-pengujian", catalogType, new Date().getFullYear()],
    queryFn: async () => isCalibration
      ? fetchMasterPercontoCatalog()
      : requestHrisApi("/api/master-pengujian/pilihan-perconto"),
    staleTime: 60_000,
  });
  const catalog = useMemo(() => isCalibration ? rowsOf(catalogQuery.data).filter((item) => item.jenis === "ALAT") : [], [catalogQuery.data, isCalibration]);
  const mappingOptions = useMemo(() => isCalibration ? [] : rowsOf(catalogQuery.data).filter((row) => row.status === "AKTIF"), [catalogQuery.data, isCalibration]);
  const [masterId, setMasterId] = useState("");
  const [calibrationReceipt, setCalibrationReceipt] = useState<Record<string, string>>({});
  const [mappingId, setMappingId] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState(catalogType === "ALAT" ? "Buah" : "Sampel");
  const [receivedDate, setReceivedDate] = useState(dateToday());
  const [note, setNote] = useState("");
  const mappingScope = useMemo(() => isCalibration
    ? { options: [] as AnyRow[], mode: "general" as const }
    : mappingOptionsForJob(mappingOptions, target), [isCalibration, mappingOptions, target]);
  const scopedMappings = mappingScope.options;
  const selectedMapping = scopedMappings.find((row) => String(row.id) === mappingId);

  useEffect(() => {
    setMasterId("");
    setMappingId("");
    setName("");
    setUnit(catalogType === "ALAT" ? "Buah" : "Sampel");
  }, [catalogType]);

  useEffect(() => {
    if (isCalibration) return;
    setMappingId((current) => current && scopedMappings.some((row) => String(row.id) === current)
      ? current
      : scopedMappings.length === 1 ? String(scopedMappings[0].id) : "");
  }, [isCalibration, scopedMappings, target?.id]);

  useEffect(() => {
    onReadyChange(Boolean(target && (isCalibration ? (target?.sumber === "RETAIL" ? calibrationReceipt.kjl_item_id : masterId) : mappingId) && Number(quantity) > 0 && unit && receivedDate));
  }, [calibrationReceipt, isCalibration, mappingId, masterId, onReadyChange, quantity, receivedDate, target, unit]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target || busy || (isCalibration ? !(target?.sumber === "RETAIL" ? calibrationReceipt.kjl_item_id : masterId) : !mappingId)) return;
    await onSubmit(target, {
      ...(isCalibration ? { ...calibrationReceipt, master_perconto_id: masterId || undefined } : { mapping_pengujian_id: mappingId }),
      jumlah: Number(quantity),
      satuan: unit,
      tanggal_diterima: receivedDate,
      keterangan: isCalibration ? calibrationReceipt.keterangan : note.trim(),
    });
  }

  return (
    <form id="quick-sample-intake-form" onSubmit={submit} className="space-y-5">
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Tujuan penerimaan</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Pilih Job yang menerima perconto ini. ID dan QR akan dibuat otomatis setelah disimpan.</p>
        </div>
        {eligibleTargets.length > 1 ? (
          <label className="grid gap-1.5 text-sm font-medium">
            Job tujuan
            <select value={target?.id ?? ""} onChange={(event) => setTargetId(event.target.value)} className={selectControlClass} required>
              {eligibleTargets.map((job) => <option key={job.id} value={job.id}>{job.nomor_job} · {jobTitle(job)}</option>)}
            </select>
          </label>
        ) : target ? (
          <div className="flex flex-col gap-1 rounded-lg border bg-slate-50 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-medium">{target.nomor_job} · {jobTitle(target)}</span>
            <span className="text-xs text-muted-foreground">{jobCategoryDisplay(target)}</span>
          </div>
        ) : <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Tidak ada Job yang masih dapat menerima perconto.</p>}
      </section>

      {target && <section className="space-y-3 border-t pt-4">
        <div>
          <h3 className="text-sm font-semibold">{isCalibration ? "Data alat kalibrasi" : "Data perconto"}</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{isCalibration ? "Penerimaan alat pelanggan dicatat terpisah dari penerimaan sampel pengujian. Data ini diteruskan ke alur Sertifikat Kalibrasi." : "Produk dan sifat uji diambil dari Mapping Pengujian, lalu dicocokkan dengan layanan dan metode Job."}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {isCalibration ? <>
            <CalibrationReceiptFields job={target} value={calibrationReceipt} onChange={setCalibrationReceipt} />
            {target?.sumber !== "RETAIL" && <label className="grid content-start gap-1.5 text-sm font-medium">
              Alat pelanggan yang diterima *
              <FilterCombobox
                options={catalog.map((item) => ({ value: String(item.id), label: `${item.kode} · ${item.nama}`, badges: [item.sifat].filter(Boolean).map(String) }))}
                value={masterId}
                onValueChange={(id) => {
                setMasterId(id);
                setName(catalog.find((item) => item.id === id)?.nama ?? "");
                }}
                label={catalogQuery.isLoading ? "Memuat katalog alat…" : catalog.length ? "Cari alat berdasarkan nama atau kode" : "Katalog alat aktif belum tersedia"}
                disabled={catalogQuery.isLoading || catalog.length === 0}
              />
              <span className={`text-xs font-normal leading-5 ${catalog.length || catalogQuery.isLoading ? "text-muted-foreground" : "text-amber-700"}`}>{catalogQuery.isLoading ? "Memuat seluruh halaman katalog alat…" : catalog.length ? "Pilih alat pelanggan yang diterima." : catalogQuery.isError ? "Katalog alat gagal dimuat. Muat ulang halaman untuk mencoba lagi." : "Master Perconto belum memiliki item berjenis ALAT yang aktif."}</span>
            </label>}
            <label className="grid content-start gap-1.5 text-sm font-medium">Alat yang dipilih<Input readOnly value={target?.sumber === "RETAIL" ? target.nama_layanan_list?.find((line: AnyRow) => line.id === calibrationReceipt.kjl_item_id)?.nama_layanan ?? "" : name} className="h-10 bg-slate-50 font-normal" placeholder="Pilih alat dari katalog" /></label>
          </> : <div className="space-y-2 sm:col-span-2">
            <div className="grid content-start gap-1.5 text-sm font-medium"><span>Perconto &amp; sifat yang diuji *</span>
              {scopedMappings.length > 1 && <FilterCombobox
                options={scopedMappings.map((mapping) => ({ value: String(mapping.id), label: `${mapping.bahan_produk} — ${mapping.nama_pengujian}`, badges: [mapping.metode, mapping.metode_uji?.nama, mapping.unit_kerja?.nama_unit].filter(Boolean).map(String) }))}
                value={mappingId}
                onValueChange={setMappingId}
                label="Cari produk atau sifat uji"
                disabled={catalogQuery.isLoading}
              />}
              {target.sumber === "RETAIL" && mappingScope.mode !== "linked" && <p className="text-xs font-normal leading-5 text-muted-foreground">{mappingScope.mode === "semantic" ? "Pilihan dicocokkan dari nama layanan KJL karena mapping belum ditautkan ke tarif/metode secara langsung." : mappingScope.mode === "mixed" ? "Daftar menggabungkan mapping tertaut dan kecocokan nama untuk layanan KJL yang belum memiliki tautan langsung." : mappingScope.mode === "search" ? "Mapping aktif tersedia. Cari produk atau sifat uji yang sesuai; tarif/metode Job belum ditautkan langsung." : ""}</p>}
            </div>
            {selectedMapping ? <div className="grid gap-3 rounded-lg border border-sky-100 bg-sky-50/50 p-3 sm:grid-cols-2">
              {scopedMappings.length === 1 && <p className="text-xs font-medium text-emerald-700 sm:col-span-2">{mappingScope.mode === "semantic" ? "Satu mapping cocok berdasarkan nama layanan Job." : mappingScope.mode === "linked" ? "Otomatis mengikuti tautan tarif/metode Job." : "Pilih mapping aktif yang sesuai dengan layanan Job."}</p>}
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Produk / perconto</p><p className="mt-1 text-sm font-semibold">{selectedMapping.bahan_produk}</p></div>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Sifat yang diuji</p><p className="mt-1 text-sm font-semibold">{selectedMapping.nama_pengujian}</p></div>
              {(selectedMapping.metode || selectedMapping.metode_uji?.nama) && <div className="sm:col-span-2"><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Metode dari Mapping Pengujian</p><p className="mt-1 text-sm">{selectedMapping.metode || selectedMapping.metode_uji?.nama}</p></div>}
            </div> : <p className={`rounded-lg border p-3 text-xs leading-5 ${catalogQuery.isError || (!catalogQuery.isLoading && scopedMappings.length === 0) ? "border-amber-200 bg-amber-50 text-amber-900" : "text-muted-foreground"}`}>
              {catalogQuery.isLoading ? "Memuat produk dan sifat uji dari Mapping Pengujian…" : catalogQuery.isError ? "Mapping Pengujian gagal dimuat. Muat ulang halaman untuk mencoba lagi." : !scopedMappings.length ? "Belum ada Mapping Pengujian aktif yang berisi produk dan sifat uji." : mappingScope.mode === "semantic" ? "Pilih mapping yang paling sesuai; daftar ini dicocokkan dari nama layanan Job karena relasi tarif/metode belum tercatat langsung." : mappingScope.mode === "search" ? "Data Mapping Pengujian aktif tersedia. Tarif/metode Job ini belum terhubung langsung, jadi cari dan pilih produk/sifat yang sesuai dengan layanan yang diterima." : "Pilih produk dan sifat uji yang diterima."}
            </p>}
          </div>}
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Jumlah diterima *
              <Input required type="number" min="0.001" step="0.001" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-10 font-normal" />
            </label>
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Satuan *
              <SatuanSelect required value={unit} onChange={setUnit} className={selectControlClass} />
            </label>
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Tanggal diterima *
              <Input required type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} className="h-10 font-normal" />
            </label>
          </div>
          <label className="grid content-start gap-1.5 text-sm font-medium sm:col-span-2">
            Keterangan / kondisi <span className="font-normal text-muted-foreground">(opsional)</span>
            <textarea maxLength={5000} rows={3} value={note} onChange={(event) => setNote(event.target.value)} className={textareaControlClass} placeholder="Catat kondisi kemasan, label, atau informasi penerimaan lain." />
          </label>
        </div>
      </section>}
    </form>
  );
}

function SampleIntakeCard({ group, busy, execute, compact = false }: { group: Job[]; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; compact?: boolean }) {
  const parent = group[0];
  const eligibleReceiveTargets = group.filter((job) => needsPhysicalReceipt(job) && isInTechnicalStage(job) && !jobIsTerminal(job));
  const [receiveJobId, setReceiveJobId] = useState(() => eligibleReceiveTargets.find(isCalibrationJob)?.id ?? eligibleReceiveTargets[0]?.id ?? "");
  const receiveTarget = eligibleReceiveTargets.find((job) => job.id === receiveJobId) ?? eligibleReceiveTargets[0];
  const receiptCatalogType = isCalibrationJob(receiveTarget) ? "ALAT" : "PERCONTO";
  const intakeItemLabel = group.every(isCalibrationJob) ? "alat" : group.some(isCalibrationJob) ? "alat / perconto" : "perconto";
  const catalogQuery = useQuery({
    queryKey: ["master-pengujian", receiptCatalogType, new Date().getFullYear()],
    queryFn: async () => receiptCatalogType === "ALAT"
      ? fetchMasterPercontoCatalog()
      : requestHrisApi("/api/master-pengujian/pilihan-perconto"),
    staleTime: 60_000,
  });
  const masterCatalog = receiptCatalogType === "ALAT"
    ? rowsOf(catalogQuery.data).filter((row) => row.jenis === "ALAT")
    : [];
  const mappingOptions = useMemo(
    () => receiptCatalogType === "ALAT" ? [] : rowsOf(catalogQuery.data).filter((row) => row.status === "AKTIF"),
    [catalogQuery.data, receiptCatalogType],
  );
  const mappingScope = useMemo(() => receiptCatalogType === "ALAT"
    ? { options: [] as AnyRow[], mode: "general" as const }
    : mappingOptionsForJob(mappingOptions, receiveTarget), [mappingOptions, receiveTarget, receiptCatalogType]);
  const scopedMappingOptions = mappingScope.options;
  const [masterPercontoId, setMasterPercontoId] = useState("");
  const [calibrationReceipt, setCalibrationReceipt] = useState<Record<string, string>>({});
  const [mappingPengujianId, setMappingPengujianId] = useState("");
  const [sifat, setSifat] = useState("");
  const [jumlah, setJumlah] = useState("1");
  const [satuan, setSatuan] = useState(receiptCatalogType === "ALAT" ? "Buah" : "Sampel");
  const [sampleSearch, setSampleSearch] = useState("");
  const [showReceiveForm, setShowReceiveForm] = useState(!compact);
  const selectedMapping = scopedMappingOptions.find((row) => String(row.id) === mappingPengujianId);
  const selectedKjlLine = selectedMapping && receiveTarget?.sumber === "RETAIL"
    ? (receiveTarget.nama_layanan_list ?? []).find((line) => mappingMatchesLine(selectedMapping, line))
      ?? (receiveTarget.nama_layanan_list ?? []).map((line) => ({ line, score: semanticMappingScore(selectedMapping, line) })).sort((a, b) => b.score - a.score)[0]?.line
    : undefined;
  useEffect(() => {
    setMasterPercontoId("");
    setMappingPengujianId("");
    setSifat("");
    setSatuan(receiptCatalogType === "ALAT" ? "Buah" : "Sampel");
  }, [receiptCatalogType]);
  useEffect(() => {
    if (receiptCatalogType === "ALAT") return;
    setMappingPengujianId((current) => {
      if (current && scopedMappingOptions.some((row) => String(row.id) === current)) return current;
      return scopedMappingOptions.length === 1 ? String(scopedMappingOptions[0].id) : "";
    });
  }, [receiveTarget?.id, receiptCatalogType, scopedMappingOptions]);
  const samples = [...new Map(group.flatMap((job) => job.perconto_list ?? []).map((sample: AnyRow) => [String(sample.id), sample])).values()];
  const visibleSamples = samples.filter((sample: AnyRow) =>
    `${sample.nomor_perconto ?? ""} ${sample.sifat_perconto ?? ""}`
      .toLocaleLowerCase("id-ID")
      .includes(sampleSearch.trim().toLocaleLowerCase("id-ID")),
  );
  async function receive(event: FormEvent) {
    event.preventDefault();
    await execute(
      `perconto:${(receiveTarget ?? parent).parent_id ?? (receiveTarget ?? parent).id}`,
      () =>
        requestHrisApi(`/api/pengujian/jobs/${(receiveTarget ?? parent).sumber}/${(receiveTarget ?? parent).id}/perconto`, {
          method: "POST",
          body: JSON.stringify({
            ...(receiptCatalogType === "ALAT"
              ? { ...calibrationReceipt, master_perconto_id: masterPercontoId || undefined }
              : { mapping_pengujian_id: mappingPengujianId }),
            jumlah: Number(jumlah),
            satuan,
          }),
        }),
      "Perconto diterima dan ID/QR dibuat.",
    );
    setMasterPercontoId("");
    setMappingPengujianId("");
    setSifat("");
    setJumlah("1");
    setSatuan(receiptCatalogType === "ALAT" ? "Buah" : "Sampel");
    if (compact) setShowReceiveForm(false);
  }
  return (
    <article className={compact ? "space-y-4" : "rounded-2xl border bg-white p-5 shadow-sm"}>
      {!compact && <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{parent.sumber === "PROYEK" ? "Proyek / kontrak" : "Order Retail"}</p>
          <h2 className="mt-1 text-lg font-semibold">{parent.parent_label || parent.nama_proyek || parent.nomor_job}</h2>
          {parent.nama_proyek && parent.sumber === "PROYEK" && <p className="text-sm text-muted-foreground">{parent.nama_proyek}</p>}
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          {samples.length} {intakeItemLabel} tercatat · {group.length} Job terkait
        </span>
      </div>}
      <div className={`rounded-xl border bg-muted/20 p-4 ${compact ? "" : "mt-4"}`}>
        <h3 className="font-medium">{group.length > 1 ? "Job yang menggunakan perconto atau alat dari order ini" : receiptCatalogType === "ALAT" ? "Job kalibrasi alat pelanggan" : "Job yang memerlukan sampel"}</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {group.map((job) => (
            <div key={job.id} className="rounded-lg border bg-background px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{job.nomor_job} · {jobTitle(job)}</p>
                <StatusBadge status={job.status_pelaksanaan} />
              </div>
              <p className="mt-1 text-muted-foreground">{unitLabel(job.unit)}{job.kategori_job ? ` · ${categoryJobLabel(job.kategori_job)}` : ""}</p>
              {job.laporan_terakhir?.status && <div className="mt-2"><StatusBadge status={job.laporan_terakhir.status} label={`Laporan · ${statusLabel(job.laporan_terakhir.status)}`} /></div>}
            </div>
          ))}
        </div>
      </div>
      {receiveTarget && compact && !showReceiveForm && (
        <Button type="button" variant="outline" onClick={() => setShowReceiveForm(true)}>
          {receiptCatalogType === "ALAT" ? "Catat penerimaan alat KJL" : "Catat perconto baru"}
        </Button>
      )}
      {receiveTarget && (!compact || showReceiveForm) && <form onSubmit={receive} className={`${compact ? "" : "mt-4"} space-y-4 rounded-xl border bg-white p-4`}>
        <div>
          <h3 className="font-semibold">{receiptCatalogType === "ALAT" ? "Catat alat eksternal diterima" : "Catat perconto diterima"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{receiptCatalogType === "ALAT" ? "Catat alat pelanggan untuk jalur kalibrasi dan sertifikat. Alat tidak masuk distribusi sampel ke Analis." : "Produk dan sifat uji mengikuti Mapping Pengujian yang sesuai dengan layanan/metode Job. Tanggal penerimaan dicatat otomatis saat disimpan."}</p>
        </div>
        {eligibleReceiveTargets.length > 1 && <label className="grid content-start gap-1 text-sm md:col-span-2 xl:col-span-4">
          Job tujuan penerimaan alat/perconto
          <FilterCombobox
            options={eligibleReceiveTargets.map((job) => ({ value: job.id, label: `${job.nomor_job} · ${jobTitle(job)}`, badges: [jobCategoryDisplay(job)] }))}
            value={receiveTarget?.id ?? ""}
            onValueChange={setReceiveJobId}
            label="Pilih Job tujuan"
          />
        </label>}
        {receiptCatalogType === "ALAT" ? (
          <section className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <CalibrationReceiptFields job={receiveTarget} value={calibrationReceipt} onChange={setCalibrationReceipt} />
            {receiveTarget?.sumber !== "RETAIL" && <label className="grid content-start gap-2 text-sm font-medium">
              Alat eksternal yang diterima *
              <select value={masterPercontoId} onChange={(event) => {
                const id = event.target.value;
                setMasterPercontoId(id);
                const selectedMaster = masterCatalog.find((row) => row.id === id);
                setSifat(selectedMaster?.nama ?? "");
              }} className={selectControlClass} required disabled={catalogQuery.isLoading || masterCatalog.length === 0}>
                <option value="">{catalogQuery.isLoading ? "Memuat pilihan alat..." : masterCatalog.length ? "Pilih alat" : "Belum ada master alat aktif"}</option>
                {masterCatalog.map((row) => <option key={row.id} value={row.id}>{row.kode} · {row.nama}</option>)}
              </select>
              {sifat && <span className="text-xs text-muted-foreground">Alat terpilih: <strong className="font-medium text-foreground">{sifat}</strong></span>}
              {!catalogQuery.isLoading && masterCatalog.length === 0 && <span className="text-xs text-amber-700">Tambahkan alat ke Master Perconto dengan jenis ALAT sebelum mencatat penerimaan.</span>}
            </label>}
          </section>
        ) : (
          <section className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <div className="grid gap-2 text-sm font-medium">
              <span>Perconto &amp; sifat yang diuji</span>
              {scopedMappingOptions.length > 1 && <FilterCombobox
                options={scopedMappingOptions.map((row) => ({
                  value: String(row.id),
                  label: `${row.bahan_produk} — ${row.nama_pengujian}`,
                  badges: row.metode ? [String(row.metode)] : [],
                }))}
                value={mappingPengujianId}
                onValueChange={setMappingPengujianId}
                label="Cari perconto dari KJL ini"
                disabled={catalogQuery.isLoading}
              />}
              {receiveTarget?.sumber === "RETAIL" && mappingScope.mode !== "linked" && <span className="text-xs font-normal leading-5 text-muted-foreground">{mappingScope.mode === "semantic" ? "Pilihan dicocokkan dari nama layanan KJL karena mapping belum ditautkan ke tarif/metode secara langsung." : mappingScope.mode === "mixed" ? "Daftar menggabungkan mapping tertaut dan kecocokan nama layanan yang belum memiliki tautan langsung." : mappingScope.mode === "search" ? "Mapping aktif tersedia. Cari produk atau sifat uji yang sesuai; tarif/metode Job belum ditautkan langsung." : ""}</span>}
              {selectedMapping ? (
                <div className="grid gap-2 rounded-lg border border-sky-100 bg-white p-3 sm:grid-cols-2">
                  {scopedMappingOptions.length === 1 && <span className="text-xs font-medium text-emerald-700 sm:col-span-2">{mappingScope.mode === "semantic" ? "Satu mapping cocok berdasarkan nama layanan Job." : mappingScope.mode === "linked" ? "Otomatis mengikuti tautan tarif/metode Job." : "Pilih mapping aktif yang sesuai dengan layanan Job."}</span>}
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Produk / perconto</span>
                    <span className="mt-1 block break-words text-sm font-semibold">{selectedMapping.bahan_produk}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Sifat yang diuji</span>
                    <span className="mt-1 block break-words text-sm font-semibold">{selectedMapping.nama_pengujian}</span>
                  </div>
                  {receiveTarget?.sumber === "RETAIL" && <>
                    {selectedKjlLine && <div className="min-w-0"><span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Metode uji dari KJL</span><span className="mt-1 block break-words text-sm font-medium">{selectedKjlLine.metode_uji_master?.nama || selectedKjlLine.metode_uji || selectedMapping.metode || "Metode tercatat di KJL"}</span></div>}
                    {selectedKjlLine && selectedKjlLine.analis_list?.length > 0 && <div className="min-w-0"><span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Analis rencana KJL</span><span className="mt-1 block break-words text-sm font-medium">{selectedKjlLine.analis_list.map((entry: AnyRow) => entry.analis?.nama).filter(Boolean).join(", ")}</span></div>}
                  </>}
                </div>
              ) : (
                <span className="text-xs font-normal text-muted-foreground">
                  {catalogQuery.isLoading ? "Memuat produk dan sifat uji dari Mapping Pengujian..." : catalogQuery.isError ? "Pilihan Mapping Pengujian gagal dimuat. Muat ulang halaman untuk mencoba lagi." : !scopedMappingOptions.length ? "Belum ada Mapping Pengujian aktif yang berisi produk dan sifat uji." : mappingScope.mode === "semantic" ? "Pilih mapping yang paling sesuai; daftar dicocokkan dari nama layanan karena relasi tarif/metode belum tercatat langsung." : mappingScope.mode === "search" ? "Mapping Pengujian aktif tersedia. Cari dan pilih produk/sifat yang sesuai karena tarif/metode Job belum terhubung langsung." : "Pilih salah satu perconto dan sifat uji yang tercantum pada Job ini."}
                </span>
              )}
            </div>
          </section>
        )}
        <section className="rounded-xl border p-4">
          <h4 className="font-medium">Detail penerimaan</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="grid content-start gap-1.5 text-sm font-medium">
              {receiptCatalogType === "ALAT" ? "Jumlah alat *" : "Jumlah perconto *"}
              <Input required type="number" min={receiptCatalogType === "ALAT" ? "1" : "0.001"} max={receiptCatalogType === "ALAT" ? "1" : undefined} step={receiptCatalogType === "ALAT" ? "1" : "0.001"} value={jumlah} onChange={(event) => setJumlah(event.target.value)} className="h-10" placeholder={receiptCatalogType === "ALAT" ? "Masukkan jumlah alat" : "Masukkan jumlah perconto"} />
            </label>
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Satuan *
              <SatuanSelect required value={satuan} onChange={setSatuan} className={selectControlClass} />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Tanggal penerimaan dicatat otomatis saat {receiptCatalogType === "ALAT" ? "alat" : "perconto"} disimpan.</p>
        </section>
        <div className="flex justify-end">
          <Button type="submit" disabled={busy === `perconto:${(receiveTarget ?? parent).parent_id ?? (receiveTarget ?? parent).id}` || (receiptCatalogType === "ALAT" ? !(receiveTarget?.sumber === "RETAIL" ? calibrationReceipt.kjl_item_id : masterPercontoId) : !mappingPengujianId)}>
            <PackageCheck className="mr-2 h-4 w-4" /> {receiptCatalogType === "ALAT" ? "Catat alat diterima" : "Catat perconto"}
          </Button>
        </div>
      </form>}
      {!receiveTarget && <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">Penerimaan baru hanya dapat dicatat pada Job yang masih berada di tahap teknis aktif. Riwayat perconto tetap ditampilkan di bawah.</p>}
      {samples.length > 0 && (
        <div className={`${compact ? "" : "mt-4"} space-y-3`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="font-semibold">{compact ? intakeItemLabel === "alat" ? "Alat yang tercatat" : intakeItemLabel === "alat / perconto" ? "Perconto dan alat yang tercatat" : "Perconto yang tercatat" : "Riwayat penerimaan"}</h3>
              <p className="text-xs text-muted-foreground">{samples.length} {intakeItemLabel}{compact ? ` - ${visibleSamples.length} ditampilkan` : ""}</p>
            </div>
            {compact && (
              <Input
                type="search"
                value={sampleSearch}
                onChange={(event) => setSampleSearch(event.target.value)}
                placeholder="Cari ID atau jenis perconto"
                aria-label="Cari ID atau jenis perconto"
                className="h-9 sm:max-w-xs"
              />
            )}
          </div>
          {visibleSamples.map((sample: AnyRow) => (
            <div key={sample.id} className={compact ? "space-y-2 rounded-lg border p-3" : "space-y-4 rounded-xl border p-4"}>
              <div className={`flex flex-col ${compact ? "gap-2" : "gap-4"} sm:flex-row sm:items-center`}>
              <div className={`${compact ? "flex h-12 w-12" : "flex h-28 w-28"} shrink-0 items-center justify-center rounded-lg border bg-white p-1.5`}>
                <QRCodeSVG id={`qr-${sample.id}`} value={sample.nomor_perconto} size={compact ? 40 : 96} level="M" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{sample.nomor_perconto}</p>
                  <StatusBadge status="PERCONTO_TERCATAT" label="Diterima PILT" />
                </div>
                <p className="mt-1 text-sm">
                  {sample.sifat_perconto} · {sample.jumlah} {sample.satuan}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {dateLabel(sample.tanggal_diterima)} · diterima {sample.penerima?.nama ?? "PILT"}
                </p>
                {sample.keterangan && !compact && <p className="mt-2 text-sm text-muted-foreground">{sample.keterangan}</p>}
              </div>
              <Button type="button" variant="outline" className={compact ? "h-8 px-3 text-xs" : undefined} onClick={() => printPercontoLabel(sample)}>
                Cetak label
              </Button>
              </div>
              {compact && <PercontoStatusDetails sample={sample} />}
            </div>
          ))}
          {visibleSamples.length === 0 && <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Tidak ada perconto yang cocok dengan pencarian.</p>}
        </div>
      )}
    </article>
  );
}

function PercontoStatusDetails({ sample, expanded = false }: { sample: AnyRow; expanded?: boolean }) {
  const handoffs: AnyRow[] = sample.serah_terima_lab_list ?? [];
  const waitingHandoffs = handoffs.filter((row) => row.status === "MENUNGGU_PENERIMAAN");
  const acceptedHandoffs = handoffs.filter((row) => ["DITERIMA", "DITERIMA_SEBAGIAN"].includes(row.status));
  const legacyDistributions: AnyRow[] = (sample.distribusi_list ?? []).filter((row: AnyRow) => !row.serah_terima_lab_id);
  const plans: AnyRow[] = sample.rencana_alokasi_list ?? [];
  const distributedRows = [
    ...handoffs.flatMap((row) => row.distribusi_perconto_list ?? []),
    ...legacyDistributions,
  ];
  const total = Number(sample.jumlah ?? 0);
  const plannedQuantity = plans.reduce((sum, row) => sum + Number(row.jumlah_rencana ?? 0), 0);
  const waitingQuantity = waitingHandoffs.reduce((sum, row) => sum + Number(row.jumlah_dikirim ?? 0), 0);
  const acceptedQuantity = acceptedHandoffs.reduce((sum, row) => sum + Number(row.jumlah_diterima ?? 0), 0);
  const sentQuantity = handoffs.filter((row) => row.status !== "DITOLAK").reduce((sum, row) => sum + Number(row.jumlah_dikirim ?? 0), 0);
  const distributedQuantity = distributedRows.reduce((sum, row) => sum + Number(row.jumlah ?? 0), 0);
  const legacyQuantity = legacyDistributions.reduce((sum, row) => sum + Number(row.jumlah ?? 0), 0);
  const availableQuantity = Math.max(0, total - waitingQuantity - acceptedQuantity - legacyQuantity);
  const planRemainder = Math.max(0, plannedQuantity - waitingQuantity - acceptedQuantity - legacyQuantity);
  const acceptedByAnalyst = distributedRows
    .filter((row) => row.status === "DITERIMA")
    .reduce((sum, row) => sum + Number(row.jumlah ?? 0), 0);
  const waitingForAnalyst = Math.max(0, distributedQuantity - acceptedByAnalyst);
  const analystCount = new Set(distributedRows.map((row) => row.tugas_id).filter(Boolean)).size;
  type FlowState = "done" | "partial" | "current" | "waiting" | "planned" | "blocked";
  const steps: { title: string; detail: string; status: string; state: FlowState }[] = [
    {
      title: "PILT menerima",
      detail: `${total} ${sample.satuan} · ${dateLabel(sample.tanggal_diterima)}`,
      status: "Diterima",
      state: "done",
    },
    {
      title: "Alokasi ke Job",
      detail: plans.length
        ? `${plans.length} Job · ${plannedQuantity} ${sample.satuan}`
        : "Belum ada rencana alokasi untuk Job",
      status: plans.length ? "Direncanakan" : "Belum dialokasikan",
      state: plans.length ? "planned" : "waiting",
    },
    {
      title: "Serah-terima ke Lab",
      detail: waitingQuantity > 0
        ? `${sentQuantity} ${sample.satuan} dikirim · ${waitingQuantity} menunggu Lab · ${acceptedQuantity} diterima`
        : acceptedQuantity > 0
          ? `${sentQuantity} ${sample.satuan} dikirim · ${acceptedQuantity} diterima Lab · ${planRemainder} dari rencana belum diterima`
          : handoffs.some((row) => row.status === "DITOLAK")
            ? "Serah-terima ditolak; perlu dikirim ulang"
            : plans.length
              ? `${plannedQuantity} ${sample.satuan} direncanakan · ${availableQuantity} ${sample.satuan} masih di PILT`
              : "Belum ada pergerakan ke Laboratorium",
      status: waitingQuantity > 0
        ? "Menunggu konfirmasi Lab"
        : acceptedQuantity > 0
          ? planRemainder > 0 ? "Sebagian diterima" : "Diterima Lab"
          : handoffs.some((row) => row.status === "DITOLAK")
            ? "Perlu serah ulang"
            : plans.length ? "Perlu diserahkan" : "Belum dikirim",
      state: waitingQuantity > 0
        ? acceptedQuantity > 0 ? "partial" : "current"
        : acceptedQuantity > 0
          ? planRemainder > 0 ? "partial" : "done"
          : handoffs.some((row) => row.status === "DITOLAK") || plans.length ? "current" : "waiting",
    },
    {
      title: "Distribusi ke Analis",
      detail: distributedQuantity > 0
        ? `${distributedQuantity} ${sample.satuan} · ${analystCount || distributedRows.length} tugas Analis${waitingForAnalyst > 0 ? ` · ${waitingForAnalyst} menunggu konfirmasi` : ""}`
        : acceptedQuantity > 0
          ? `${acceptedQuantity} ${sample.satuan} tersedia di Laboratorium`
          : waitingQuantity > 0
          ? "Menunggu Laboratorium mengonfirmasi perconto diterima."
            : "Belum ada perconto yang tersedia di Laboratorium",
      status: distributedQuantity > 0
        ? waitingForAnalyst > 0 ? "Menunggu konfirmasi Analis" : "Diterima Analis"
        : acceptedQuantity > 0
          ? "Siap didistribusikan"
          : waitingQuantity > 0
            ? "Menunggu penerimaan Lab"
            : "Belum dimulai",
      state: distributedQuantity > 0
        ? waitingForAnalyst > 0 ? "partial" : "done"
        : acceptedQuantity > 0 ? "current" : waitingQuantity > 0 ? "blocked" : "waiting",
    },
  ];
  const stateStyle = {
    done: "border-emerald-200 bg-emerald-50 text-emerald-800",
    partial: "border-amber-200 bg-amber-50 text-amber-900",
    current: "border-sky-200 bg-sky-50 text-sky-900",
    waiting: "border-muted bg-muted/30 text-muted-foreground",
    planned: "border-indigo-200 bg-indigo-50 text-indigo-800",
    blocked: "border-rose-200 bg-rose-50 text-rose-800",
  };
  const stateTextStyle = {
    done: "text-emerald-800",
    partial: "text-amber-900",
    current: "text-sky-900",
    waiting: "text-muted-foreground",
    planned: "text-indigo-800",
    blocked: "text-rose-800",
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-1">
        {steps.map((step, index) => (
          <div key={step.title} className="relative min-w-0 pr-2">
            {index < steps.length - 1 && (
              <div className={`absolute left-6 right-0 top-3 hidden h-0.5 xl:block ${step.state === "done" ? "bg-emerald-300" : step.state === "planned" ? "bg-indigo-200" : "bg-border"}`} />
            )}
            <div className="relative flex h-6 items-center">
              <span className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${stateStyle[step.state]}`}>
                {step.state === "done" ? "✓" : index + 1}
              </span>
            </div>
            <p className="mt-1 min-h-8 text-xs font-semibold leading-4">{step.title}</p>
            <span className={`inline-flex max-w-full whitespace-normal rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${stateStyle[step.state]}`}>
              {step.status}
            </span>
            <p className={`mt-1 break-words text-[11px] leading-4 ${stateTextStyle[step.state]}`}>{step.detail}</p>
          </div>
        ))}
      </div>

      <details open={expanded} className="rounded-md border bg-background">
        <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-primary">
          {expanded ? "Pemakaian per Job, serah-terima, dan distribusi Analis" : `Rincian alokasi dan perpindahan (${plans.length} rencana Job, ${handoffs.length} serah-terima, ${distributedRows.length} distribusi)`}
        </summary>
        <div className="space-y-2 border-t p-3">
          {sample.keterangan && <p className="rounded-md bg-muted/20 p-2 text-xs text-muted-foreground">Catatan PILT: {sample.keterangan}</p>}
          {plans.length > 0 && (
            <div className="rounded-md bg-indigo-50/70 p-2.5">
              <p className="text-xs font-semibold text-indigo-950">Rencana penggunaan per Job</p>
              <div className="mt-1 space-y-1">
                {plans.map((plan) => {
                  const job = plan.proses?.job_proyek ?? plan.proses?.retail_job;
                  const name = job?.nama_job ?? job?.nama_pelanggan;
                  return (
                    <p key={plan.id} className="text-[11px] text-indigo-950">
                      {job?.nomor_job ? `Job ${job.nomor_job}` : "Job belum tercatat"}{name ? ` · ${name}` : ""} · {plan.jumlah_rencana} {plan.satuan} direncanakan
                    </p>
                  );
                })}
              </div>
            </div>
          )}
          {plans.length === 0 && handoffs.length === 0 && distributedRows.length === 0 && (
            <p className="rounded-md bg-muted/20 p-2.5 text-xs text-muted-foreground">Belum ada rencana alokasi atau perpindahan perconto untuk Job.</p>
          )}
          {handoffs.length ? handoffs.map((handoff) => {
            const job = handoff.proses?.job_proyek ?? handoff.proses?.retail_job;
            const jobName = job?.nama_job ?? job?.nama_pelanggan;
            const distributions: AnyRow[] = handoff.distribusi_perconto_list ?? [];
            return (
              <div key={handoff.id} className="rounded-md bg-muted/20 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold">
                    {job?.nomor_job ? `Job ${job.nomor_job}` : "Job belum tercatat"}{jobName ? ` - ${jobName}` : ""}
                  </p>
                <StatusBadge status={handoff.status} className="px-2 py-0.5 text-[10px]" />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Dikirim {handoff.jumlah_dikirim} {handoff.satuan}
                  {handoff.jumlah_diterima != null ? ` - diterima Lab ${handoff.jumlah_diterima} ${handoff.satuan}` : " - menunggu jumlah penerimaan Lab"}
                  {` - ${dateLabel(handoff.diserahkan_pada)}`}
                </p>
                {handoff.catatan_pengirim && <p className="mt-1 text-[11px] text-muted-foreground">Catatan: {handoff.catatan_pengirim}</p>}
                {handoff.catatan_penerima && <p className="mt-1 text-[11px] text-muted-foreground">Catatan Lab: {handoff.catatan_penerima}</p>}
                {distributions.length > 0 && (
                  <div className="mt-2 space-y-1 border-t pt-2">
                    {distributions.map((distribution) => (
                      <div key={distribution.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-muted-foreground">
                          {distribution.tugas?.nama_tugas ?? "Tugas Analis"} - {distribution.tugas?.analis?.nama ?? "Analis belum diketahui"} - {distribution.jumlah} {distribution.satuan}
                          {distribution.penerima?.nama ? ` - diterima ${distribution.penerima.nama}` : ""}
                        </span>
                        <StatusBadge status={distribution.status} className="px-2 py-0.5 text-[10px]" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }) : <p className="text-xs text-muted-foreground">Belum ada perconto yang diserahkan ke Job.</p>}
          {legacyDistributions.length > 0 && (
            <div className="rounded-md bg-muted/20 p-2.5">
              <p className="text-xs font-semibold">Distribusi tercatat</p>
              {legacyDistributions.map((distribution) => {
                const job = distribution.tugas?.proses?.job_proyek ?? distribution.tugas?.proses?.retail_job;
                return (
                  <div key={distribution.id} className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted-foreground">
                      {job?.nomor_job ? `Job ${job.nomor_job} · ` : "Job tidak tersedia di data lama · "}
                      {distribution.tugas?.nama_tugas ?? "Tugas Analis"} - {distribution.tugas?.analis?.nama ?? "Analis"} - {distribution.jumlah} {distribution.satuan}
                    </span>
                    <StatusBadge status={distribution.status} className="px-2 py-0.5 text-[10px]" />
                  </div>
                );
              })}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <Info label="Tersedia di PILT" value={`${availableQuantity} ${sample.satuan}`} />
            <Info label="Dibagikan ke Analis" value={`${distributedQuantity} ${sample.satuan}`} />
          </div>
        </div>
      </details>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/30 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-medium">{value}</p>
    </div>
  );
}

function StatusInfo({ label, status }: { label: string; status: unknown }) {
  return (
    <div className="rounded-xl border bg-white p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-2"><StatusBadge status={status} /></div>
    </div>
  );
}

function processReservations(sample: AnyRow) {
  const planned = new Map<string, number>();
  const committed = new Map<string, number>();
  for (const row of sample.rencana_alokasi_list ?? []) {
    planned.set(row.proses_id, (planned.get(row.proses_id) ?? 0) + Number(row.jumlah_rencana));
  }
  for (const row of sample.serah_terima_lab_list ?? []) {
    if (!row.proses_id) continue;
    const quantity = row.status === "MENUNGGU_PENERIMAAN"
      ? Number(row.jumlah_dikirim)
      : ["DITERIMA", "DITERIMA_SEBAGIAN"].includes(row.status)
        ? Number(row.jumlah_diterima ?? 0)
        : 0;
    committed.set(row.proses_id, (committed.get(row.proses_id) ?? 0) + quantity);
  }
  for (const row of sample.distribusi_list ?? []) {
    if (row.serah_terima_lab_id || !row.proses_id) continue;
    committed.set(row.proses_id, (committed.get(row.proses_id) ?? 0) + Number(row.jumlah));
  }
  return [...new Set([...planned.keys(), ...committed.keys()])].map((processId) => ({
    processId,
    quantity: Math.max(planned.get(processId) ?? 0, committed.get(processId) ?? 0),
  }));
}

function availableForJob(sample: AnyRow, processId?: string | null) {
  const reservedByOtherJobs = processReservations(sample)
    .filter((row) => row.processId !== processId)
    .reduce((total, row) => total + row.quantity, 0);
  return Math.max(0, Number(sample.jumlah) - reservedByOtherJobs);
}

function usedByJob(sample: AnyRow, processId?: string | null) {
  if (!processId) return 0;
  const handoffs = (sample.serah_terima_lab_list ?? []).reduce((total: number, row: AnyRow) => {
    if (row.proses_id !== processId) return total;
    if (row.status === "MENUNGGU_PENERIMAAN") return total + Number(row.jumlah_dikirim);
    if (["DITERIMA", "DITERIMA_SEBAGIAN"].includes(row.status)) return total + Number(row.jumlah_diterima ?? 0);
    return total;
  }, 0);
  const directDispatch = (sample.distribusi_list ?? [])
    .filter((row: AnyRow) => !row.serah_terima_lab_id && row.proses_id === processId)
    .reduce((total: number, row: AnyRow) => total + Number(row.jumlah), 0);
  return handoffs + directDispatch;
}

function jobCanSendPlannedPerconto(job: Job) {
  const processId = job.proses?.id;
  const samples: AnyRow[] = job.perconto_list ?? [];
  return (job.proses?.rencana_perconto_list ?? []).some((plan: AnyRow) => {
    const sample = samples.find((row) => row.id === plan.perconto_id);
    return sample && Number(plan.jumlah_rencana) > usedByJob(sample, processId) + 0.0005;
  });
}

function PercontoAllocationPlan({ job, busy, execute, readOnly = false }: { job: Job; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; readOnly?: boolean }) {
  const savedPlans: AnyRow[] = job.proses?.rencana_perconto_list ?? [];
  const savedSignature = JSON.stringify(savedPlans.map((row) => ({ perconto_id: row.perconto_id, jumlah_rencana: Number(row.jumlah_rencana) })));
  const [rows, setRows] = useState<Array<{ perconto_id: string; jumlah_rencana: string }>>(() =>
    savedPlans.map((row) => ({ perconto_id: row.perconto_id, jumlah_rencana: String(row.jumlah_rencana) })),
  );
  const [sampleId, setSampleId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const processId = job.proses?.id;
  const samples: AnyRow[] = job.perconto_list ?? [];
  const hasActiveTask = (job.proses?.tugas ?? []).some((task: AnyRow) => task.status !== "DITARIK");
  const canEdit = !readOnly && hasActiveTask;

  useEffect(() => {
    setRows(savedPlans.map((row) => ({ perconto_id: row.perconto_id, jumlah_rencana: String(row.jumlah_rencana) })));
  }, [job.id, savedSignature]);

  const selectedSample = samples.find((sample) => sample.id === sampleId);
  const selectedAvailable = selectedSample ? availableForJob(selectedSample, processId) : 0;
  const canAdd = Boolean(selectedSample) && Number(quantity) > 0 && Number(quantity) <= selectedAvailable && !rows.some((row) => row.perconto_id === sampleId);
  const currentSignature = JSON.stringify(rows.map((row) => ({ perconto_id: row.perconto_id, jumlah_rencana: Number(row.jumlah_rencana) })));
  const hasChanges = currentSignature !== savedSignature;
  const savingKey = `rencana-perconto:${job.id}`;

  function addSample(event: FormEvent) {
    event.preventDefault();
    if (!selectedSample || !canAdd) return;
    setRows((current) => [...current, { perconto_id: sampleId, jumlah_rencana: quantity }]);
    setSampleId("");
    setQuantity("1");
  }

  async function savePlan() {
    if (!canEdit) return;
    await execute(
      savingKey,
      () => requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/rencana-perconto`, {
        method: "PUT",
        body: JSON.stringify({ perconto_list: rows.map((row) => ({ perconto_id: row.perconto_id, jumlah_rencana: Number(row.jumlah_rencana) })) }),
      }),
      "Rencana perconto tersimpan. Stok dicadangkan untuk Job ini; serah-terima fisik belum dicatat.",
    );
  }

  return (
    <section id="alokasi-perconto" className="overflow-hidden rounded-xl border border-sky-200 bg-white">
      <div className="border-b bg-sky-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white">2</span>
          <h3 className="font-semibold text-slate-950">Alokasikan perconto ke Job</h3>
          {savedPlans.length > 0 ? <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">Tersimpan · {savedPlans.length} jenis</span> : <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">Belum disimpan</span>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Setelah minimal satu tugas Analis dibuat, tentukan berapa banyak dari stok order yang dipakai Job {job.nomor_job}. Alokasi mencadangkan stok; serah-terima fisik ke Laboratorium dicatat setelahnya.</p>
      </div>
      <div className="space-y-3 p-4">
      <div className="rounded-lg border bg-slate-50 px-3 py-2 text-sm">
        <p className="font-medium">{jobTitle(job)}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Alokasi ini membatasi jumlah yang nanti dapat diserahkan Laboratorium ke Analis.</p>
      </div>
      {!readOnly && !hasActiveTask && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Bagikan minimal satu tugas Analis pada langkah 1 terlebih dahulu. Setelah itu, rencana alokasi perconto dapat disimpan.</p>}
      {samples.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">PILT belum mencatat perconto pada order ini. Minta PILT mencatat penerimaan perconto terlebih dahulu.</p>
      ) : (
        <>
          {rows.length > 0 && (
            <div className="mt-3 divide-y rounded-lg border bg-background">
              {rows.map((row) => {
                const sample = samples.find((item) => item.id === row.perconto_id);
                const maxForJob = sample ? availableForJob(sample, processId) : Number(row.jumlah_rencana);
                return (
                  <div key={row.perconto_id} className="grid gap-3 p-3 sm:grid-cols-[1fr_10rem_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="font-medium">{sample?.nomor_perconto ?? "Perconto tidak ditemukan"} · {sample?.sifat_perconto ?? ""}</p>
                      <p className="text-xs text-muted-foreground">Untuk Job ini tersedia hingga {maxForJob} {sample?.satuan ?? ""}; sudah termasuk alokasi Job ini.</p>
                    </div>
                    {!canEdit ? (
                      <p className="text-sm">{row.jumlah_rencana} {sample?.satuan ?? "satuan"} direncanakan</p>
                    ) : (
                      <label className="grid gap-1 text-xs text-muted-foreground">
                        Jumlah yang dialokasikan ({sample?.satuan ?? "satuan"})
                        <Input type="number" min="0.001" step="0.001" max={maxForJob} value={row.jumlah_rencana} onChange={(event) => setRows((current) => current.map((item) => item.perconto_id === row.perconto_id ? { ...item, jumlah_rencana: event.target.value } : item))} className="h-9 px-2 text-foreground" />
                      </label>
                    )}
                    {canEdit && <Button type="button" variant="outline" onClick={() => setRows((current) => current.filter((item) => item.perconto_id !== row.perconto_id))}>Hapus</Button>}
                  </div>
                );
              })}
            </div>
          )}
          {readOnly && rows.length === 0 && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum ada rencana perconto untuk Job ini, dan tahap pembagian sudah terkunci sehingga alokasi baru tidak dapat dibuat.</p>
          )}
          {canEdit && <form onSubmit={addSample} className="mt-3 grid gap-3 rounded-lg border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
            <label className="grid gap-1 text-sm">
              Perconto dari stok order
              <select value={sampleId} onChange={(event) => { setSampleId(event.target.value); const selected = samples.find((item) => item.id === event.target.value); if (selected) setQuantity(String(Math.min(1, availableForJob(selected, processId)))); }} className={selectControlClass}>
                <option value="">Pilih perconto</option>
                {samples.map((sample) => {
                  const available = availableForJob(sample, processId);
                  const alreadyAdded = rows.some((row) => row.perconto_id === sample.id);
                  return <option key={sample.id} value={sample.id} disabled={available <= 0 || alreadyAdded}>{sample.nomor_perconto} · {sample.sifat_perconto} · tersedia {available} {sample.satuan}{alreadyAdded ? " · sudah direncanakan" : ""}</option>;
                })}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Jumlah untuk Job ini
              <Input type="number" min="0.001" step="0.001" max={selectedAvailable || undefined} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-10" />
            </label>
            <Button type="submit" variant="outline" disabled={!canAdd}>Tambahkan</Button>
          </form>}
          {canEdit ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">Stok yang dialokasikan untuk Job ini tidak bisa dialokasikan lagi ke Job lain.</p>
            <Button type="button" onClick={() => void savePlan()} disabled={!hasChanges || busy === savingKey || (rows.length === 0 && savedPlans.length === 0) || rows.some((row) => !Number(row.jumlah_rencana) || Number(row.jumlah_rencana) <= 0)}>
              {busy === savingKey ? "Menyimpan alokasi..." : savedPlans.length ? "Simpan perubahan alokasi" : "Simpan alokasi perconto"}
            </Button>
          </div> : rows.length > 0 ? <p className="mt-3 text-xs text-muted-foreground">Alokasi ditampilkan sebagai riwayat; pengeditan dikunci setelah tugas ditarik atau Job melewati tahap yang dapat diubah.</p> : null}
        </>
      )}
      </div>
    </section>
  );
}

function PjuLabHandoff({ job, busy, execute, readOnly = false }: { job: Job; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; readOnly?: boolean }) {
  const [sampleId, setSampleId] = useState("");
  const [laboratoryId, setLaboratoryId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const laboratoriesQuery = useQuery({
    queryKey: ["master-pengujian", "laboratorium", new Date().getFullYear(), job.unit?.id],
    queryFn: async () => requestHrisApi(`/api/master-pengujian/referensi?jenis=LABORATORIUM&tahun_periode=${new Date().getFullYear()}&page=1&limit=100`),
    staleTime: 60_000,
  });
  const laboratories = rowsOf(laboratoriesQuery.data).filter((lab) => !lab.unit_kerja_id || lab.unit_kerja_id === job.unit?.id);
  const samples = job.perconto_list ?? [];
  const handoffs: AnyRow[] = job.proses?.serah_terima_lab_list ?? [];
  const processId = job.proses?.id;
  const plannedRows: AnyRow[] = job.proses?.rencana_perconto_list ?? [];
  const selectedPlan = plannedRows.find((row) => row.perconto_id === sampleId);
  const selected = samples.find((sample) => sample.id === sampleId);
  const selectedAvailable = selectedPlan && selected
    ? Math.max(0, Number(selectedPlan.jumlah_rencana) - usedByJob(selected, processId))
    : 0;

  async function handoff(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    await execute(
      `serah-lab:${job.id}`,
      () =>
        requestHrisApi(`/api/pengujian/jobs/${job.sumber}/${job.id}/serah-terima-lab`, {
          method: "POST",
          body: JSON.stringify({
            perconto_id: sampleId,
            laboratorium_id: laboratoryId || undefined,
            jumlah_dikirim: Number(quantity),
            catatan: note,
          }),
        }),
      "Perconto masuk ke antrean penerimaan Laboratorium.",
    );
    setLaboratoryId("");
    setNote("");
  }

  return (
    <section className="rounded-xl border border-sky-200 bg-sky-50/40 p-4">
      <div>
        <h3 className="font-semibold">Serahkan perconto ke Laboratorium</h3>
        <p className="mt-1 text-sm text-muted-foreground">Kirim jumlah dari rencana yang sudah disimpan. Laboratorium tetap mencatat jumlah fisik yang diterima.</p>
      </div>
      {handoffs.length > 0 && (
        <div className="mt-3 divide-y rounded-lg border bg-white">
          {handoffs.map((row: AnyRow) => (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span>
                <strong>{row.perconto?.nomor_perconto}</strong> · {row.jumlah_dikirim} {row.satuan} diserahkan
                {row.jumlah_diterima != null && ` · ${row.jumlah_diterima} ${row.satuan} diterima Lab`}
              </span>
              <div className="flex items-center gap-2">
                {row.laboratorium?.nama && <span className="text-xs text-muted-foreground">Tujuan: {row.laboratorium.nama}</span>}
                <StatusBadge status={row.status} />
              </div>
            </div>
          ))}
        </div>
      )}
      {!plannedRows.length ? (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-muted-foreground">
          Simpan rencana alokasi perconto terlebih dahulu. <Link className="font-medium text-primary underline" href={jobDetailHref(job, "pembagian")}>Buka tahap Pembagian Tugas</Link>. Rencana belum mencatat barang diserahkan.
        </p>
      ) : readOnly ? <p className="mt-3 rounded-lg bg-white p-3 text-sm text-muted-foreground">Job sudah melewati tahap serah-terima aktif. Riwayat di atas tetap tersedia.</p> : <form onSubmit={handoff} className="mt-3 grid gap-3 rounded-lg border bg-white p-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(8rem,0.8fr)_minmax(9rem,1fr)_auto] xl:items-end">
        <label className="grid gap-1 text-sm">
          Perconto *
          <select required value={sampleId} onChange={(event) => {
            const nextId = event.target.value;
            setSampleId(nextId);
            const nextPlan = plannedRows.find((row) => row.perconto_id === nextId);
            const nextSample = samples.find((row) => row.id === nextId);
            const remaining = nextPlan && nextSample ? Math.max(0, Number(nextPlan.jumlah_rencana) - usedByJob(nextSample, processId)) : 0;
            setQuantity(String(Math.min(1, remaining)));
          }} className={selectControlClass}>
            <option value="">Pilih perconto</option>
            {plannedRows.map((plan: AnyRow) => {
              const sample = samples.find((item) => item.id === plan.perconto_id) ?? plan.perconto;
              const remaining = sample ? Math.max(0, Number(plan.jumlah_rencana) - usedByJob(sample, processId)) : 0;
              return <option key={plan.perconto_id} value={plan.perconto_id} disabled={remaining <= 0}>{sample?.nomor_perconto} · rencana {plan.jumlah_rencana} {plan.satuan} · sisa untuk diserahkan {remaining} {plan.satuan}</option>;
            })}
          </select>
        </label>
        {laboratories.length > 0 ? <label className="grid gap-1 text-sm">
          Laboratorium tujuan *
          <select required value={laboratoryId} onChange={(event) => setLaboratoryId(event.target.value)} className={selectControlClass}>
            <option value="">Pilih laboratorium</option>
            {laboratories.map((lab) => <option key={lab.id} value={lab.id}>{lab.kode} · {lab.nama}</option>)}
          </select>
        </label> : <p className="self-center text-xs text-muted-foreground">Belum ada master laboratorium aktif untuk periode ini; serah-terima mengikuti alur lama.</p>}
        <label className="grid gap-1 text-sm">
          Jumlah diserahkan *
          <Input required type="number" min="0.001" step="0.001" max={selectedAvailable} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-10" />
        </label>
        <label className="grid gap-1 text-sm">
          Catatan
          <Input maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="h-10" />
        </label>
        <Button type="submit" className="w-full xl:w-auto" disabled={!sampleId || (laboratories.length > 0 && !laboratoryId) || !selectedAvailable || Number(quantity) > Number(selectedAvailable) || busy === `serah-lab:${job.id}`}>
          <PackageCheck className="mr-2 h-4 w-4" /> Serahkan ke Lab
        </Button>
      </form>}
      {samples.length === 0 && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">PILT belum mencatat perconto untuk proyek/order ini.</p>}
    </section>
  );
}

function LabHandoffCard({ handoff, busy, execute, readOnly = false }: { handoff: AnyRow; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; readOnly?: boolean }) {
  const [receivedQuantity, setReceivedQuantity] = useState(String(handoff.jumlah_dikirim));
  const [note, setNote] = useState("");
  async function respond(keputusan: "TERIMA" | "TOLAK") {
    if (keputusan === "TOLAK" && !note.trim()) return;
    await execute(
      `terima-lab:${handoff.id}`,
      () =>
        requestHrisApi(`/api/pengujian/serah-terima-lab/${handoff.id}/respons`, {
          method: "POST",
          body: JSON.stringify({
            keputusan,
            ...(keputusan === "TERIMA" ? { jumlah_diterima: Number(receivedQuantity) } : {}),
            catatan: note,
          }),
        }),
      keputusan === "TERIMA" ? "Penerimaan perconto oleh Laboratorium dicatat." : "Perconto ditolak dan kembali ke antrean PJU/Kelompok.",
    );
  }
  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium">
            Penerimaan Laboratorium · {handoff.perconto?.nomor_perconto} · {handoff.perconto?.sifat_perconto}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Diserahkan {handoff.jumlah_dikirim} {handoff.satuan} oleh {handoff.pengirim?.nama ?? "PJU/Kelompok"} pada {dateLabel(handoff.diserahkan_pada)}.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Periksa jumlah fisik terlebih dahulu. Setelah diterima, stok ini tersedia untuk dibagikan Laboratorium kepada Analis.</p>
        </div>
        <StatusBadge status={handoff.status} />
      </div>
      {handoff.status === "MENUNGGU_PENERIMAAN" && !readOnly ? (
        <div className="mt-3 grid gap-3 rounded-lg border bg-white p-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto_auto] xl:items-end">
          <label className="grid gap-1 text-sm">
            Jumlah diterima ({handoff.satuan}) *
            <Input
              required
              type="number"
              min="0.001"
              step="0.001"
              max={Number(handoff.jumlah_dikirim)}
              value={receivedQuantity}
              onChange={(event) => setReceivedQuantity(event.target.value)}
              className="h-10"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Catatan / selisih
            <Input maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="h-10" />
          </label>
          <Button type="button" className="w-full xl:w-auto" disabled={busy === `terima-lab:${handoff.id}`} onClick={() => void respond("TERIMA")}>
            <Check className="mr-2 h-4 w-4" /> Konfirmasi diterima
          </Button>
          <Button type="button" className="w-full xl:w-auto" variant="outline" disabled={!note.trim() || busy === `terima-lab:${handoff.id}`} onClick={() => void respond("TOLAK")}>
            Tolak
          </Button>
        </div>
      ) : handoff.status === "MENUNGGU_PENERIMAAN" ? (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-muted-foreground">Serah-terima ini masih menunggu penerimaan. Aksi penerimaan tidak tersedia pada tahap ini; detailnya tetap tersimpan.</p>
      ) : handoff.status === "DITOLAK" ? (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm">
          Ditolak oleh {handoff.penerima?.nama ?? "Laboratorium"}
          {handoff.catatan_penerima ? ` · ${handoff.catatan_penerima}` : ""}
        </p>
      ) : (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm">
          Diterima {handoff.jumlah_diterima} {handoff.satuan}
          {handoff.penerima?.nama ? ` oleh ${handoff.penerima.nama}` : ""}
          {handoff.catatan_penerima ? ` · ${handoff.catatan_penerima}` : ""}
        </p>
      )}
    </section>
  );
}

function PercontoDispatch({ task, handoffs, busy, execute, readOnly = false }: { task: AnyRow; handoffs: AnyRow[]; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; readOnly?: boolean }) {
  const [handoffId, setHandoffId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const acceptedHandoffs = handoffs.filter((row) => ["DITERIMA", "DITERIMA_SEBAGIAN"].includes(row.status));
  const selected = acceptedHandoffs.find((row) => row.id === handoffId);
  const selectedAllocated = (selected?.distribusi_perconto_list ?? []).reduce((total: number, row: AnyRow) => total + Number(row.jumlah), 0);
  const selectedAvailable = selected ? Math.max(0, Number(selected.jumlah_diterima) - selectedAllocated) : undefined;
  async function dispatch(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    await execute(
      `distribusi:${task.id}`,
      () =>
        requestHrisApi(`/api/pengujian/tugas/${task.id}/distribusi-perconto`, {
          method: "POST",
          body: JSON.stringify({
            serah_terima_lab_id: handoffId,
            jumlah: Number(quantity),
            catatan: note,
          }),
        }),
      "Perconto dari stok Laboratorium dikirim untuk diterima Analis.",
    );
    setNote("");
  }
  const distributions: AnyRow[] = task.distribusi_perconto_list ?? [];
  return (
    <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Langkah Laboratorium · serahkan ke Analis</p>
          <h3 className="mt-1 font-semibold">{task.nama_tugas}</h3>
          <p className="mt-1 text-sm text-muted-foreground">Pilih stok yang sudah diterima, lalu catat jumlah yang dibagikan kepada {task.analis?.nama ?? "Analis"}. Analis akan mengonfirmasi penerimaan sebelum mulai bekerja.</p>
        </div>
        <StatusBadge status={task.status} />
      </div>
      {distributions.length > 0 && (
        <div className="mt-3 space-y-2">
          {distributions.map((distribution: AnyRow) => (
            <div key={distribution.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3 text-sm">
              <span>
                <strong>{distribution.perconto?.nomor_perconto}</strong> · {distribution.perconto?.sifat_perconto} · {distribution.jumlah} {distribution.satuan}
              </span>
              <StatusBadge status={distribution.status} />
            </div>
          ))}
        </div>
      )}
      {!readOnly && <form onSubmit={dispatch} className="mt-3 grid gap-3 rounded-lg border bg-white p-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(9rem,1fr)_minmax(10rem,1fr)_auto] xl:items-end">
        <label className="grid gap-1 text-sm">
          Stok perconto diterima Laboratorium *
          <select required value={handoffId} onChange={(event) => setHandoffId(event.target.value)} className={selectControlClass}>
            <option value="">Pilih serah-terima</option>
            {acceptedHandoffs.map((handoff: AnyRow) => {
              const allocated = (handoff.distribusi_perconto_list ?? []).reduce((total: number, row: AnyRow) => total + Number(row.jumlah), 0);
              const available = Math.max(0, Number(handoff.jumlah_diterima) - allocated);
              return (
                <option key={handoff.id} value={handoff.id} disabled={available <= 0}>
                  {handoff.perconto?.nomor_perconto} · {handoff.perconto?.sifat_perconto} · sisa {available} {handoff.satuan}
                </option>
              );
            })}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Jumlah diserahkan *
          <Input required type="number" min="0.001" step="0.001" max={selectedAvailable} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-10" />
        </label>
        <label className="grid gap-1 text-sm">
          Catatan
          <Input maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="h-10" />
        </label>
        <Button type="submit" className="w-full xl:w-auto" disabled={!handoffId || !Number(quantity) || Number(quantity) > Number(selectedAvailable ?? 0) || busy === `distribusi:${task.id}`}>
          <PackageCheck className="mr-2 h-4 w-4" /> Serahkan ke Analis
        </Button>
      </form>}
      {!readOnly && selected && <p className="mt-2 text-xs text-muted-foreground">Sisa stok terpilih: {selectedAvailable} {selected.satuan}. Setelah dikirim, Analis mengonfirmasi penerimaannya di tahap Kerjakan analisis.</p>}
      {readOnly && <p className="mt-3 text-sm text-muted-foreground">Distribusi ditampilkan sebagai riwayat; aksi baru dikunci setelah Job melewati tahap yang dapat diubah.</p>}
      {acceptedHandoffs.length === 0 && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Menunggu PJU/Kelompok menyerahkan perconto dan Laboratorium mengonfirmasi penerimaannya.</p>}
    </section>
  );
}

function TaskList({
  tasks,
  requiresSample = false,
  canWithdraw = false,
  busy = "",
  execute,
}: {
  tasks: AnyRow[];
  requiresSample?: boolean;
  canWithdraw?: boolean;
  busy?: string;
  execute?: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  if (!tasks.length) return <p className="text-sm text-muted-foreground">Belum ada tugas Analis yang dibagikan.</p>;
  return (
    <div className="divide-y rounded-xl border">
      {tasks.map((task) => (
        <div key={task.id} className="grid gap-2 p-3 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-center">
          <div>
            <p className="text-sm font-medium">{task.nama_tugas}</p>
            <p className="text-xs text-muted-foreground">
              {task.parameter_uji || "Parameter belum diisi"}
              {task.metode_uji ? ` · ${task.metode_uji}` : ""}
            </p>
            {(task.distribusi_perconto_list ?? []).length > 0 && (
              <div className="mt-2 space-y-1">
                {(task.distribusi_perconto_list as AnyRow[]).map((distribution) => (
                  <div key={distribution.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5">
                    <span className="text-xs text-muted-foreground">
                      {distribution.perconto?.nomor_perconto} · {distribution.jumlah} {distribution.satuan} · diserahkan {dateLabel(distribution.dikirim_pada)} oleh {distribution.pengirim?.nama ?? "Laboratorium"}
                      {distribution.penerima?.nama ? ` · diterima ${distribution.penerima.nama}` : ""}
                    </span>
                    <StatusBadge status={distribution.status} className="px-2 py-0.5 text-[10px]" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-sm">{task.analis?.nama ?? "Analis tidak diketahui"}</p>
          <div>
            <p className="text-sm text-muted-foreground">{requiresSample ? taskSampleQuantityLabel(task) : `${task.jumlah} ${task.satuan}`}</p>
            <div className="mt-1"><StatusBadge status={task.status} /></div>
          </div>
          {task.jumlah_dikerjakan != null && (
            <p className="text-xs text-emerald-700">
              Aktual: {task.jumlah_dikerjakan} {task.satuan_dikerjakan}
            </p>
          )}
          {task.file_hasil && (
            <a className="text-xs text-primary underline" href={uploadedFileUrl(task.file_hasil)} target="_blank" rel="noreferrer">
              Buka hasil
            </a>
          )}
          {canWithdraw && execute && task.status === "DITUGASKAN" && (
            <WithdrawTaskControl task={task} hasDistribution={(task.distribusi_perconto_list ?? []).length > 0} busy={busy} execute={execute} />
          )}
          {task.status === "DITARIK" && (
            <p className="mt-1 text-xs text-amber-800 md:col-span-4">
              Alasan penarikan: {task.alasan_penarikan || "Tidak tercatat"}
              {task.penarik?.nama ? ` - ditarik oleh ${task.penarik.nama}` : ""}
              {task.ditarik_pada ? ` - ${dateLabel(task.ditarik_pada)}` : ""}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function taskSampleQuantityLabel(task: AnyRow) {
  const distributions: AnyRow[] = task.distribusi_perconto_list ?? [];
  if (!distributions.length) return "Jumlah mengikuti distribusi perconto";
  const totals = new Map<string, number>();
  distributions.forEach((distribution) => {
    const unit = String(distribution.satuan || "Satuan tidak diketahui");
    totals.set(unit, (totals.get(unit) ?? 0) + Number(distribution.jumlah || 0));
  });
  return `Perconto: ${Array.from(totals, ([unit, amount]) => `${amount} ${unit}`).join(", ")}`;
}

function WithdrawTaskControl({
  task,
  hasDistribution,
  busy,
  execute,
}: {
  task: AnyRow;
  hasDistribution: boolean;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return;
    await execute(
      `tarik:${task.id}`,
      () => requestHrisApi(`/api/pengujian/tugas/${task.id}/tarik`, {
        method: "POST",
        body: JSON.stringify({ alasan: reason.trim() }),
      }),
      "Penugasan ditarik. Riwayat dan alasannya tetap tersimpan.",
    );
    setOpen(false);
    setReason("");
  }

  if (hasDistribution)
    return (
      <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 md:col-span-4">
        Perconto sudah dibagikan. Penugasan belum dapat ditarik sampai proses pengembalian perconto tersedia.
      </p>
    );

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen((value) => !value)}>
        <Undo2 className="mr-2 h-4 w-4" /> Tarik penugasan
      </Button>
      {open && (
        <form onSubmit={submit} className="grid gap-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 md:col-span-4 md:grid-cols-[1fr_auto] md:items-end">
          <label className="grid gap-1 text-sm">
            Alasan penarikan wajib diisi
            <textarea required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className={textareaControlClass} placeholder="Contoh: penugasan perlu dibagikan ulang karena perubahan parameter uji." />
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => { setOpen(false); setReason(""); }}>Batal</Button>
            <Button type="submit" disabled={!reason.trim() || busy === `tarik:${task.id}`}>
              {busy === `tarik:${task.id}` ? "Menarik..." : "Konfirmasi tarik"}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}

function retailTaskSamples(job: Job, task?: AnyRow): AnyRow[] {
  const samples = job.perconto_list ?? [];
  const ids: string[] = task?.retail_penugasan?.perconto_ids ?? [];
  return ids.length ? samples.filter((sample) => ids.includes(sample.id)) : samples;
}

function retailTaskLines(job: Job, task: AnyRow): AnyRow[] {
  return (job.nama_layanan_list ?? []).filter((line) => task.retail_job_item_id
    ? line.id === task.retail_job_item_id
    : (line.retail_job_alokasi?.id ?? null) === (task.retail_job_alokasi_id ?? null));
}

function RetailResultFiles({ task }: { task: AnyRow }) {
  const documents = Array.isArray(task.dokumen_hasil) && task.dokumen_hasil.length
    ? task.dokumen_hasil
    : task.file_hasil ? [{ path: task.file_hasil, name: "Buka file hasil uji" }] : [];
  return documents.length ? <section>
    <h4 className="mb-2 text-sm font-semibold">Dokumen hasil uji</h4>
    <ul className="space-y-1">
      {documents.map((file: AnyRow) => <li key={file.path} className="break-all text-sm">
        <a className="font-medium text-primary underline" href={uploadedFileUrl(file.path)} target="_blank" rel="noreferrer">{file.name}</a>
      </li>)}
    </ul>
  </section> : null;
}

function AnalystTask({
  task,
  requiresSample,
  legacyReceiptRecorded,
  retailJob,
  busy,
  execute,
  readOnly = false,
}: {
  task: AnyRow;
  requiresSample: boolean;
  legacyReceiptRecorded: boolean;
  retailJob?: Job;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
  readOnly?: boolean;
}) {
  const [result, setResult] = useState(task.hasil ?? "");
  const [file, setFile] = useState<File | null>(null);
  const distributions: AnyRow[] = task.distribusi_perconto_list ?? [];
  const acceptedDistributions = distributions.filter((row) => row.status === "DITERIMA");
  const pendingDistributions = distributions.filter((row) => row.status === "MENUNGGU_PENERIMAAN");
  const workUnit = task.satuan_dikerjakan ?? acceptedDistributions[0]?.satuan ?? distributions[0]?.satuan ?? task.satuan ?? "SAMPEL";
  const [workedQuantity, setWorkedQuantity] = useState(task.jumlah_dikerjakan == null ? "" : String(task.jumlah_dikerjakan));
  const acceptedQuantity = acceptedDistributions.filter((row) => String(row.satuan).toLocaleLowerCase("id-ID") === String(workUnit).toLocaleLowerCase("id-ID")).reduce((total, row) => total + Number(row.jumlah), 0);
  const maxWorkedQuantity = requiresSample ? acceptedQuantity || (legacyReceiptRecorded ? Number(task.jumlah) : 0) : Number(task.jumlah);
  const sampleReceiptReady = !requiresSample || (distributions.length > 0 && distributions.every((row) => row.status === "DITERIMA")) || (distributions.length === 0 && legacyReceiptRecorded);
  const analysisStarted = task.status === "DALAM_ANALISIS";

  const [retailFiles, setRetailFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState("");
  if (retailJob) {
    async function acceptRetailTask() {
      await execute(
        "mulai:" + task.id,
        () => requestHrisApi("/api/pengujian/tugas/" + task.id + "/mulai", { method: "POST" }),
        "Tugas diterima. Analis dapat mengunggah hasil setelah pekerjaan selesai.",
      );
    }
    async function submitRetail(event: FormEvent) {
      event.preventDefault();
      if (!retailFiles.length || uploadError) return;
      const form = new FormData();
      retailFiles.forEach((document) => form.append("file", document));
      await execute(
        "hasil:" + task.id,
        () => requestHrisApi("/api/pengujian/tugas/" + task.id + "/hasil", { method: "POST", body: form }),
        "Hasil Job dikirim ke Laboratorium untuk diperiksa.",
      );
    }
    const allocation = task.retail_job_alokasi ?? task.retail_job_item?.retail_job_alokasi;
    const canAccept = !readOnly && task.status === "DITUGASKAN";
    const canUpload = !readOnly && ["DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(task.status);
    return (
      <section className="space-y-4 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">{allocation?.nomor_job ?? retailJob.nomor_job}</p>
            <h3 className="font-semibold">{task.nama_tugas}</h3>
            {task.retail_penugasan?.laboratorium && <p className="text-sm text-muted-foreground">{task.retail_penugasan.laboratorium}</p>}
          </div>
          <StatusBadge status={task.status} />
        </div>
        <RetailKjlSummary lines={retailTaskLines(retailJob, task)} />
        {task.retail_penugasan && (
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Nomor batch", task.retail_penugasan.nomor_batch],
              ["Jumlah blending", task.retail_penugasan.jumlah_blending],
              ["Tanggal blending", task.retail_penugasan.tanggal_blending && dateLabel(task.retail_penugasan.tanggal_blending)],
              ["Tanggal sampling", task.retail_penugasan.tanggal_sampling && dateLabel(task.retail_penugasan.tanggal_sampling)],
            ].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        <RetailSampleList samples={retailTaskSamples(retailJob, task)} />
        {task.catatan_pemeriksa && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Catatan Laboratorium: {task.catatan_pemeriksa}</p>}
        <RetailResultFiles task={task} />
        {canAccept && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4"><div><p className="font-semibold text-sky-950">Tugas menunggu penerimaan Analis</p><p className="mt-1 text-sm text-sky-900">Terima tugas untuk mulai mengerjakan. Setelah diterima, form unggah hasil akan terbuka.</p></div><Button type="button" disabled={busy === "mulai:" + task.id} onClick={() => void acceptRetailTask()}>{busy === "mulai:" + task.id ? "Memproses…" : "Terima tugas"}</Button></div>}
        {canUpload && (
          <form onSubmit={submitRetail} className="space-y-3 rounded-lg border bg-slate-50/60 p-4">
            <DocumentUploadField
              label="Unggah hasil analisis"
              accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={retailFiles}
              onChange={(selected) => {
                setRetailFiles(selected);
                const allowedExtensions = [".pdf", ".xlsx", ".xls", ".doc", ".docx", ".jpg", ".jpeg", ".png"];
                setUploadError(selected.length > 10
                  ? "Pilih maksimal 10 file."
                  : selected.some((document) => document.size > 10 * 1024 * 1024)
                    ? "Ukuran maksimal setiap file adalah 10 MB."
                    : selected.some((document) => !allowedExtensions.some((extension) => document.name.toLowerCase().endsWith(extension)))
                      ? "Format file harus PDF, Excel, Word, JPG, atau PNG."
                      : "");
              }}
              disabled={busy === "hasil:" + task.id}
              className="border-0 bg-transparent p-0 shadow-none"
            />
            <p className="text-xs text-muted-foreground">PDF, Excel, Word, JPG, atau PNG. Maksimal 10 file, masing-masing 10 MB.</p>
            {uploadError && <p role="alert" className="text-sm text-rose-700">{uploadError}</p>}
            <div className="flex justify-end">
              <Button type="submit" disabled={!retailFiles.length || Boolean(uploadError) || busy === "hasil:" + task.id}>Kirim ke Laboratorium</Button>
            </div>
          </form>
        )}
        <div className="border-t pt-3 text-xs text-muted-foreground">
          Ditugaskan {dateLabel(task.dibuat_pada)}{task.pembuat?.nama ? ` oleh ${task.pembuat.nama}` : ""}
          {task.diselesaikan_pada && <span> · Hasil dikirim {dateLabel(task.diselesaikan_pada)}</span>}
          {task.diperiksa_pada && <span> · Diperiksa {dateLabel(task.diperiksa_pada)}</span>}
        </div>
      </section>
    );
  }

  async function acknowledgeAll() {
    if (!pendingDistributions.length) return;
    await execute(
      "terima-perconto:" + task.id,
      () => Promise.all(pendingDistributions.map((distribution) => requestHrisApi("/api/pengujian/distribusi-perconto/" + distribution.id + "/terima", { method: "POST" }))),
      pendingDistributions.length + " serah-terima perconto dikonfirmasi.",
    );
  }
  async function start() {
    await execute(
      "mulai:" + task.id,
      () => requestHrisApi("/api/pengujian/tugas/" + task.id + "/mulai", { method: "POST" }),
      "Tugas analisis dimulai.",
    );
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const path = "/api/pengujian/tugas/" + task.id + "/hasil";
    await execute(
      "hasil:" + task.id,
      () =>
        file
          ? uploadHrisFile(path, file, {
              hasil: result,
              jumlah_dikerjakan: workedQuantity,
              satuan_dikerjakan: workUnit,
            })
          : requestHrisApi(path, {
              method: "POST",
              body: JSON.stringify({
                hasil: result,
                jumlah_dikerjakan: Number(workedQuantity),
                satuan_dikerjakan: workUnit,
              }),
            }),
      "Hasil dikirim ke antrean pemeriksaan Laboratorium.",
    );
  }

  if (readOnly || !["DITUGASKAN", "DALAM_ANALISIS", "PERLU_PERBAIKAN"].includes(task.status)) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tugas Analis</p>
            <h3 className="mt-1 font-semibold">{task.nama_tugas}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{task.parameter_uji || "Parameter tidak dicantumkan"}{task.metode_uji ? " · " + task.metode_uji : ""}</p>
          </div>
          <StatusBadge status={task.status} />
        </div>
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          {task.status === "DISETUJUI_LAB"
            ? "Pemeriksaan Laboratorium selesai; hasil menunggu validasi Ketua Kelompok."
            : task.status === "DISETUJUI_KETUA"
              ? "Selesai: hasil telah disetujui Laboratorium dan Ketua Kelompok."
            : task.status === "MENUNGGU_PEMERIKSAAN_LAB"
              ? "Hasil sudah dikirim Analis. Berikutnya Laboratorium memeriksa hasil."
              : task.status === "DITARIK"
                ? "Penugasan ini ditarik; riwayat tetap tersimpan."
                : task.hasil
                  ? "Hasil sudah dikirim dan menunggu pemeriksaan Laboratorium."
                  : "Job telah melewati tahap analisis yang dapat diedit; tugas ditampilkan sebagai riwayat."}
        </p>
        {task.hasil && <p className="mt-3 whitespace-pre-wrap rounded-lg border bg-white p-3 text-sm">{task.hasil}</p>}
        {task.jumlah_dikerjakan != null && <p className="mt-2 text-sm text-muted-foreground">Jumlah aktual dikerjakan: {task.jumlah_dikerjakan} {task.satuan_dikerjakan}</p>}
        {task.file_hasil && <a className="mt-2 inline-flex text-sm text-primary underline" href={uploadedFileUrl(task.file_hasil)} target="_blank" rel="noreferrer">Buka lampiran hasil</a>}
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tugas Analis</p>
          <h3 className="mt-1 font-semibold">{task.nama_tugas}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {task.parameter_uji || "Parameter tidak dicantumkan"}
            {task.metode_uji ? " · " + task.metode_uji : ""}
            {requiresSample ? " · Jumlah mengikuti perconto yang diterima" : " · Target " + task.jumlah + " " + task.satuan}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <StatusBadge status={task.status} />
          {task.status === "DITUGASKAN" && (sampleReceiptReady
            ? <StatusBadge status="SIAP_DIKERJAKAN" label="Siap dikerjakan" />
            : <StatusBadge status="MENUNGGU_PERCONTO" label={pendingDistributions.length ? "Menunggu konfirmasi perconto" : "Menunggu perconto dari Lab"} />)}
        </div>
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-3" aria-label="Tahapan tugas Analis">
        <li className={"rounded-lg border p-3 text-sm " + (!requiresSample || sampleReceiptReady ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70")}>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Langkah 1</span>
          <span className="mt-1 block font-medium">{requiresSample ? "Terima perconto" : "Konfirmasi tugas"}</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {!requiresSample ? "Tidak memerlukan perconto" : sampleReceiptReady ? "Selesai" : pendingDistributions.length ? pendingDistributions.length + " perconto menunggu konfirmasi" : "Menunggu Laboratorium mengirim perconto"}
          </span>
        </li>
        <li className={"rounded-lg border p-3 text-sm " + (analysisStarted ? "border-emerald-200 bg-emerald-50/70" : "border-slate-200 bg-slate-50")}>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Langkah 2</span>
          <span className="mt-1 block font-medium">Mulai analisis</span>
          <span className="mt-1 block text-xs text-muted-foreground">{analysisStarted ? "Sedang dikerjakan" : sampleReceiptReady ? "Siap dimulai" : "Aktif setelah perconto diterima"}</span>
        </li>
        <li className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Langkah 3</span>
          <span className="mt-1 block font-medium">Kirim hasil ke Laboratorium</span>
          <span className="mt-1 block text-xs text-muted-foreground">{task.hasil ? "Menunggu pemeriksaan Laboratorium" : "Kirim setelah pekerjaan selesai"}</span>
        </li>
      </ol>

      {requiresSample && (
        <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/50 p-3 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-sky-950">1. Terima perconto dari Laboratorium</p>
              <p className="mt-1 text-xs leading-5 text-sky-900/80">Cocokkan nomor dan jumlah fisik. Setelah dikonfirmasi, langkah berikutnya adalah memulai analisis.</p>
            </div>
            {pendingDistributions.length > 0 && !readOnly && (
              <Button type="button" size="sm" disabled={busy === "terima-perconto:" + task.id} onClick={() => void acknowledgeAll()}>
                <Check className="mr-2 h-4 w-4" /> Konfirmasi {pendingDistributions.length} perconto diterima
              </Button>
            )}
          </div>
          {distributions.length > 0 ? (
            <div className="mt-2 space-y-2">
              {distributions.map((distribution: AnyRow) => (
                <div key={distribution.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-white p-2 text-sm">
                  <span><strong>{distribution.perconto?.nomor_perconto}</strong> · {distribution.perconto?.sifat_perconto} · {distribution.jumlah} {distribution.satuan}</span>
                  <StatusBadge status={distribution.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-amber-800">{legacyReceiptRecorded ? "Tanda terima lama tercatat. Riwayat distribusi fisik belum tersedia untuk data ini." : "Laboratorium belum menyerahkan perconto ke tugas ini."}</p>
          )}
        </div>
      )}

      {task.catatan_pemeriksa && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Catatan Laboratorium: {task.catatan_pemeriksa}</p>}

      {task.status === "DITUGASKAN" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-3">
          <p className="text-sm text-sky-950">{sampleReceiptReady ? "Perconto siap. Tekan tombol untuk mulai mencatat pekerjaan analisis." : "Konfirmasi penerimaan semua perconto terlebih dahulu. Tombol mulai akan aktif setelahnya."}</p>
          <Button type="button" disabled={!sampleReceiptReady || busy === "mulai:" + task.id} onClick={() => void start()}>
            <Beaker className="mr-2 h-4 w-4" /> Mulai analisis
          </Button>
        </div>
      )}
      {task.status === "PERLU_PERBAIKAN" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-950">Laboratorium meminta perbaikan. Tinjau catatan di atas, lalu mulai ulang agar hasil dapat diperbarui.</p>
          <Button type="button" variant="outline" disabled={busy === "mulai:" + task.id} onClick={() => void start()}><Beaker className="mr-2 h-4 w-4" /> Mulai perbaikan</Button>
        </div>
      )}

      {analysisStarted && (
        <form onSubmit={submit} className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/30 p-3 sm:p-4">
          <div className="mb-3">
            <p className="text-sm font-semibold text-emerald-950">Catat pekerjaan analisis</p>
            <p className="mt-1 text-xs text-emerald-900/80">Isi jumlah aktual dan ringkasan hasil. Setelah dikirim, hasil masuk ke Laboratorium untuk diperiksa.</p>
          </div>
          <label className="grid max-w-sm gap-1 text-sm">
            Jumlah yang benar-benar dikerjakan *
            <Input required type="number" min="0.001" step="0.001" max={maxWorkedQuantity || undefined} value={workedQuantity} onChange={(event) => setWorkedQuantity(event.target.value)} className="h-10 bg-white" aria-describedby={"worked-quantity-help-" + task.id} />
            <span id={"worked-quantity-help-" + task.id} className="text-xs text-muted-foreground">Satuan {workUnit}. Maksimal {maxWorkedQuantity || 0} {workUnit} sesuai jumlah yang diterima atau ditugaskan.</span>
          </label>
          <label className="mt-3 grid gap-1 text-sm">
            Catatan hasil / ringkasan analisis *
            <textarea required minLength={2} maxLength={10000} value={result} onChange={(event) => setResult(event.target.value)} rows={3} className={textareaControlClass + " bg-white"} placeholder="Tuliskan ringkasan pekerjaan atau hasil analisis." />
          </label>
          <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
            <DocumentUploadField label="Lampiran hasil (PDF, Excel, Word, atau gambar)" accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png" value={file} onChange={setFile} disabled={busy === "hasil:" + task.id} className="min-w-0 border-0 bg-transparent p-0 shadow-none" />
            <Button type="submit" className="w-full xl:w-auto" disabled={busy === "hasil:" + task.id}><FileText className="mr-2 h-4 w-4" /> Kirim hasil ke Laboratorium</Button>
          </div>
        </form>
      )}
    </section>
  );
}
function LabTaskReview({ task, retailJob, busy, execute, readOnly = false }: { task: AnyRow; retailJob?: Job; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; readOnly?: boolean }) {
  const [note, setNote] = useState("");
  const [revisionNote, setRevisionNote] = useState("");
  async function review(decision: "SETUJU" | "PERLU_PERBAIKAN") {
    await execute(
      `review:${task.id}`,
      () =>
        requestHrisApi(`/api/pengujian/tugas/${task.id}/verifikasi`, {
          method: "POST",
          body: JSON.stringify({ keputusan: decision, catatan: retailJob && decision === "PERLU_PERBAIKAN" ? revisionNote : note }),
        }),
      decision === "SETUJU" ? "Hasil tugas disetujui." : "Hasil tugas dikembalikan kepada Analis.",
    );
  }
  if (retailJob) {
    return (
      <section className="space-y-4 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <div><h3 className="font-semibold">{task.nama_tugas}</h3><p className="text-sm text-muted-foreground">{task.analis?.nama ?? "Analis"} · {dateLabel(task.diselesaikan_pada)}</p></div>
          <StatusBadge status={task.status} />
        </div>
        <RetailValidationChecklist task={task} />
        <RetailSampleList samples={retailTaskSamples(retailJob, task)} />
        <RetailResultFiles task={task} />
        {!readOnly ? <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50/60 p-4">
            <label className="grid gap-2 text-sm font-medium">Catatan revisi untuk Analis
              <textarea maxLength={1000} rows={3} className={textareaControlClass} value={revisionNote} onChange={(event) => setRevisionNote(event.target.value)} />
            </label>
            <Button type="button" variant="outline" disabled={!revisionNote.trim() || busy === `review:${task.id}`} onClick={() => void review("PERLU_PERBAIKAN")}>Kembalikan ke Analis</Button>
          </div>
          <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
            <label className="grid gap-2 text-sm font-medium">Catatan verifikasi Lab (opsional)
              <textarea maxLength={1000} rows={3} className={textareaControlClass} value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <Button type="button" disabled={busy === `review:${task.id}`} onClick={() => void review("SETUJU")}>Verifikasi hasil Job</Button>
          </div>
        </div> : <>
          {task.catatan_pemeriksa && <p className="text-sm text-muted-foreground">Catatan Lab: {task.catatan_pemeriksa}</p>}
        </>}
      </section>
    );
  }
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Langkah Laboratorium · periksa hasil Analis</p>
          <h3 className="font-medium">
            {task.nama_tugas} · {task.analis?.nama}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {task.parameter_uji || "Parameter uji"} · {task.metode_uji || "Metode belum dicantumkan"}
          </p>
        </div>
        <StatusBadge status={task.status} />
      </div>
      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm">{task.hasil || "Analis belum menambahkan ringkasan hasil."}</p>
      {task.jumlah_dikerjakan != null && (
        <p className="mt-2 rounded-lg bg-white p-3 text-sm">
          Jumlah aktual dikerjakan:{" "}
          <strong>
            {task.jumlah_dikerjakan} {task.satuan_dikerjakan}
          </strong>
        </p>
      )}
      {task.file_hasil && (
        <a className="mt-2 inline-flex text-sm text-primary underline" href={uploadedFileUrl(task.file_hasil)} target="_blank" rel="noreferrer">
          Buka lampiran hasil
        </a>
      )}
      {readOnly ? (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-muted-foreground">
          {task.status === "DISETUJUI_KETUA" ? "Hasil ini telah disetujui Laboratorium dan Ketua Kelompok." : task.status === "DISETUJUI_LAB" ? "Hasil ini telah disetujui Laboratorium dan menunggu validasi Ketua Kelompok." : task.status === "PERLU_PERBAIKAN" ? "Hasil dikembalikan kepada Analis untuk diperbaiki." : "Riwayat pemeriksaan tugas."}
          {task.catatan_pemeriksa ? ` Catatan: ${task.catatan_pemeriksa}` : ""}
        </p>
      ) : <>
      <p className="mt-3 rounded-lg border border-violet-200 bg-white p-3 text-sm text-slate-700">Setujui bila hasil dan lampiran sesuai. Jika perlu revisi, isi catatan agar Analis tahu bagian yang harus diperbaiki. Setelah disetujui Laboratorium, hasil menunggu validasi Ketua Kelompok. LHU baru dapat disusun setelah semua tugas disetujui Ketua.</p>
      <label className="mt-3 grid gap-1 text-sm">
        Catatan pemeriksaan
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} className={textareaControlClass} placeholder="Wajib diisi jika dikembalikan." />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" disabled={busy === `review:${task.id}`} onClick={() => void review("SETUJU")}>
          <Check className="mr-2 h-4 w-4" />
          Setujui hasil
        </Button>
        <Button type="button" variant="outline" disabled={!note.trim() || busy === `review:${task.id}`} onClick={() => void review("PERLU_PERBAIKAN")}>
          Kembalikan untuk perbaikan
        </Button>
      </div>
      </>}
    </div>
  );
}

function RetailValidationChecklist({ task }: { task: AnyRow }) {
  const approvedByLab = ["DISETUJUI_LAB", "DISETUJUI_KETUA"].includes(task.status);
  const approvedByKetua = task.status === "DISETUJUI_KETUA";
  const needsRevision = task.status === "PERLU_PERBAIKAN";
  const analystSubmitted = Boolean(task.diselesaikan_pada || task.hasil || task.file_hasil || (Array.isArray(task.dokumen_hasil) && task.dokumen_hasil.length)) || approvedByLab;
  const validations: Array<{ label: string; done: boolean; status: string; person?: string | null; date?: unknown }> = [
    {
      label: "Hasil Analis",
      done: analystSubmitted && !needsRevision,
      status: needsRevision ? "Perlu perbaikan" : analystSubmitted ? "Dikirim" : "Menunggu Analis",
      person: task.analis?.nama,
      date: task.diselesaikan_pada,
    },
    {
      label: "Pemeriksaan Laboratorium",
      done: approvedByLab,
      status: approvedByLab ? "Disetujui" : needsRevision ? "Menunggu hasil perbaikan" : "Menunggu pemeriksaan Lab",
      person: task.pemeriksa?.nama,
      date: task.diperiksa_pada,
    },
    {
      label: "Validasi Ketua Kelompok",
      done: approvedByKetua,
      status: approvedByKetua ? "Disetujui" : approvedByLab ? "Menunggu Ketua Kelompok" : "Belum dapat dimulai",
    },
  ];
  return <section aria-label="Checklist validasi hasil" className="rounded-xl border bg-slate-50/70 p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-semibold">Checklist proses dan validasi</h4>
      <span className="text-xs text-muted-foreground">{validations.filter((item) => item.done).length} dari {validations.length} tahap selesai</span>
    </div>
    <ol className="grid gap-2 md:grid-cols-3">
      {validations.map((item, index) => <li key={item.label} className={`rounded-lg border bg-white p-3 ${item.done ? "border-emerald-200" : "border-slate-200"}`}>
        <div className="flex items-start gap-2.5">
          <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
            {item.done ? <Check className="size-3.5" /> : <span className="text-[10px] font-semibold">{index + 1}</span>}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{item.label}</p>
            <p className={`mt-1 text-xs ${item.done ? "text-emerald-700" : "text-amber-700"}`}>{item.status}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.person ?? (item.done ? item.label : "Belum dilakukan")}{item.done && item.date ? ` · ${dateLabel(item.date)}` : ""}</p>
          </div>
        </div>
      </li>)}
    </ol>
  </section>;
}

function GroupResultReview({ task, busy, execute, canReview }: {
  task: AnyRow;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
  canReview: boolean;
}) {
  const [note, setNote] = useState("");
  const approved = task.status === "DISETUJUI_KETUA";
  async function decide(keputusan: "SETUJU" | "PERLU_PERBAIKAN") {
    if (keputusan === "PERLU_PERBAIKAN" && !note.trim()) return;
    await execute(`ketua:${task.id}`, () => requestHrisApi(`/api/pengujian/tugas/${task.id}/verifikasi`, {
      method: "POST",
      body: JSON.stringify({ keputusan, ...(note.trim() ? { catatan: note.trim() } : {}) }),
    }), keputusan === "SETUJU" ? "Hasil Job disetujui Ketua Kelompok." : "Hasil dikembalikan kepada Analis untuk diperbaiki.");
    setNote("");
  }
  return <section className="space-y-4 rounded-xl border border-sky-200 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Validasi hasil Job · Ketua Kelompok</p><h3 className="mt-1 font-semibold">{task.nama_tugas}</h3><p className="mt-1 text-sm text-muted-foreground">Analis: {task.analis?.nama ?? "Belum tercatat"} · Pemeriksaan Laboratorium sudah selesai</p><p className="mt-1 text-xs text-muted-foreground">{[task.parameter_uji, task.metode_uji].filter(Boolean).join(" · ") || "Parameter dan metode belum dicatat"}</p></div>
      <StatusBadge status={task.status} label={approved ? "Disetujui Ketua Kelompok" : "Menunggu Ketua Kelompok"} />
    </div>
    <RetailValidationChecklist task={task} />
    <div className="space-y-2"><h4 className="text-sm font-semibold">Hasil teknis Analis</h4><p className="whitespace-pre-wrap rounded-lg border bg-slate-50 p-3 text-sm">{task.hasil || "Analis belum menambahkan ringkasan hasil."}</p><RetailResultFiles task={task} /></div>
    {approved ? <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Validasi Ketua selesai. LHU dapat disusun setelah seluruh tugas aktif pada Job ini disetujui.</p> : canReview ? <>
      <label className="grid gap-2 text-sm font-medium">Catatan pemeriksaan<textarea rows={3} maxLength={1000} className={textareaControlClass} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Wajib diisi jika hasil perlu diperbaiki." /></label>
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={!note.trim() || busy === `ketua:${task.id}`} onClick={() => void decide("PERLU_PERBAIKAN")}>Kembalikan ke Analis</Button><Button type="button" disabled={busy === `ketua:${task.id}`} onClick={() => void decide("SETUJU")}><Check className="mr-2 size-4" />Setujui hasil Job</Button></div>
    </> : <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-950">Validasi ini menunggu Ketua Kelompok. Setelah disetujui, tugas menjadi prasyarat penyusunan LHU.</p>}
  </section>;
}

function RetailGroupResultReview({ job, task, busy, execute, canReview }: {
  job: Job; task: AnyRow; busy: string; execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>; canReview: boolean;
}) {
  const [note, setNote] = useState("");
  const approved = task.status === "DISETUJUI_KETUA";
  async function decide(keputusan: "SETUJU" | "PERLU_PERBAIKAN") {
    await execute(`ketua:${task.id}`, () => requestHrisApi(`/api/pengujian/tugas/${task.id}/verifikasi`, {
      method: "POST", body: JSON.stringify({ keputusan, catatan: note }),
    }), keputusan === "SETUJU" ? "Hasil Job disetujui. Laboratorium dapat menyusun LHU." : "Hasil dikembalikan kepada Analis untuk diperbaiki.");
  }
  return <section className="space-y-4 rounded-xl border border-sky-200 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-medium text-sky-800">Verifikasi hasil Job - Ketua Kelompok</p><h3 className="mt-1 font-semibold">{task.nama_tugas}</h3><p className="mt-1 text-sm text-muted-foreground">Analis: {task.analis?.nama ?? "Belum tercatat"} - Hasil telah disetujui Laboratorium</p></div><StatusBadge status={approved ? "DISETUJUI" : "MENUNGGU_KETUA_KELOMPOK"} label={approved ? "Hasil disetujui Ketua" : "Menunggu Ketua Kelompok"} /></div>
    <RetailKjlSummary lines={retailTaskLines(job, task)} />
    <RetailValidationChecklist task={task} />
    <RetailSampleList samples={retailTaskSamples(job, task)} /><RetailResultFiles task={task} />
    {approved ? <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Hasil Job ini sudah disetujui Ketua Kelompok. Form penyusunan LHU tersedia di bawah setelah seluruh tugas pada alokasi ini disetujui.</p> : canReview ? <>
      <label className="grid gap-2 text-sm font-medium">Catatan pemeriksaan<textarea rows={3} maxLength={1000} className={textareaControlClass} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Wajib diisi jika hasil perlu diperbaiki." /></label>
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={!note.trim() || busy === `ketua:${task.id}`} onClick={() => void decide("PERLU_PERBAIKAN")}>Kembalikan ke Analis</Button><Button type="button" disabled={busy === `ketua:${task.id}`} onClick={() => void decide("SETUJU")}>Setujui hasil Job</Button></div>
    </> : <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-950">Ketua Kelompok memeriksa hasil Job di halaman ini sebelum Laboratorium menyusun LHU.</p>}
  </section>;
}

function ReportReview({
  evidence,
  job,
  currentUserId,
  currentUserRole,
  busy,
  execute,
}: {
  evidence: AnyRow;
  job: Job;
  currentUserId: string;
  currentUserRole: string;
  busy: string;
  execute: (key: string, action: () => Promise<unknown>, message: string) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const isUploader = evidence.diunggah_oleh_id === currentUserId && currentUserRole !== "superadmin";
  const isAwaitingReview = ["MENUNGGU_KETUA_KELOMPOK", "MENUNGGU_L1"].includes(evidence.status);
  const roleCanReview = isAwaitingReview && (currentUserRole === "superadmin" || (evidence.status === "MENUNGGU_KETUA_KELOMPOK" && currentUserRole === "ketua_kelompok") || (evidence.status === "MENUNGGU_L1" && currentUserRole === "koordinator"));
  const canReview = roleCanReview && !jobIsTerminal(job);
  const stage = evidence.status === "MENUNGGU_KETUA_KELOMPOK" ? "checkpoint Ketua Kelompok" : evidence.status === "MENUNGGU_L1" ? "review final Koordinator" : evidence.status === "FINAL_VERIFIED" ? "verifikasi selesai" : evidence.status === "PERLU_REVISI" ? "dikembalikan untuk revisi" : "riwayat verifikasi";
  async function review(decision: "SETUJU" | "PERLU_REVISI") {
    const path = job.sumber === "PROYEK" ? `/api/proyek/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi` : `/api/retail/jobs/${job.id}/bukti-hasil/${evidence.id}/verifikasi`;
    await execute(
      `verifikasi:${evidence.id}`,
      () =>
        requestHrisApi(path, {
          method: "POST",
          body: JSON.stringify({ keputusan: decision, catatan: note }),
        }),
      decision === "SETUJU" ? `Laporan diteruskan dari ${stage}.` : "Laporan dikembalikan untuk revisi.",
    );
  }
  return (
    <section className="mt-5 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            {evidence.jenis_laporan} {evidence.nomor_laporan} · v{evidence.versi}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Antrean: {stage} · diunggah {dateLabel(evidence.diunggah_pada)} oleh {evidence.pengunggah?.nama ?? "Laboratorium"}
          </p>
          {evidence.jenis_laporan === "LHU" && evidence.verifikator_koordinator?.nama && (
            <p className="mt-1 text-xs text-muted-foreground">Koordinator tujuan verifikasi: {evidence.verifikator_koordinator.nama}{evidence.verifikator_koordinator.unit_kerja?.nama_unit ? ` · ${evidence.verifikator_koordinator.unit_kerja.nama_unit}` : ""}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={evidence.status} />
          {evidence.file_path ? (
            <Link className="rounded-lg border bg-white px-3 py-2 text-sm font-medium text-primary hover:underline" href={`/dashboard/pengujian/laporan/${job.sumber.toLowerCase()}/${job.id}/${evidence.id}`}>
              {evidence.jenis_laporan === "LHU" ? "Lihat Laporan" : "Lihat Dokumen"}
            </Link>
          ) : null}
        </div>
      </div>
      {canReview && !isUploader ? <label className="mt-4 grid gap-1 text-sm">
        Catatan reviewer
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="Wajib diisi jika laporan perlu revisi." className={textareaControlClass} />
      </label> : null}
      {isUploader && roleCanReview ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Anda mengunggah laporan ini. Gunakan akun reviewer lain untuk melanjutkan verifikasi; Superadmin dapat melanjutkan dengan akun ini.</p>
      ) : canReview ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" disabled={busy === `verifikasi:${evidence.id}`} onClick={() => void review("SETUJU")}>
            <Check className="mr-2 h-4 w-4" />
            Setujui laporan
          </Button>
          <Button type="button" variant="outline" disabled={!note.trim() || busy === `verifikasi:${evidence.id}`} onClick={() => void review("PERLU_REVISI")}>
            Minta revisi
          </Button>
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-muted-foreground">Status ini ditampilkan sebagai riwayat. Aksi verifikasi hanya tersedia saat laporan berada pada tahap yang menjadi kewenangan role aktif.</p>
      )}
    </section>
  );
}

function JobDetail({ job }: { job: Job }) {
  const tasks: AnyRow[] = job.proses?.tugas ?? [];
  const samples: AnyRow[] = job.perconto_list ?? [];
  const reportHistory: AnyRow[] = job.riwayat_laporan?.length ? job.riwayat_laporan : job.laporan_terakhir ? [job.laporan_terakhir] : [];
  const latestReport = job.laporan_terakhir;

  return (
    <section className="space-y-5">
      {Boolean(job.nama_layanan_list?.length) && (
        <section className="rounded-xl border p-4">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-950">Rincian layanan dalam permohonan</h3>
              <p className="mt-1 text-xs text-muted-foreground">Jenis pekerjaan dan parameter yang diminta pelanggan.</p>
            </div>
            <span className="rounded-full border bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">{job.nama_layanan_list!.length} layanan</span>
          </div>
          <div className="divide-y rounded-lg border">
            {job.nama_layanan_list!.map((service: AnyRow) => (
              <div key={service.id} className="flex flex-col gap-2 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{service.nama_layanan}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {service.parameter_uji || "Parameter belum dicatat"}
                    {service.metode_uji ? " · " + service.metode_uji : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">{service.jumlah} {service.satuan}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {needsPhysicalReceipt(job) && (
        <section className="rounded-xl border p-4">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-950">{job.kategori_job === "KALIBRASI" ? "Alat eksternal yang diterima" : "Perconto proyek/order (stok induk)"}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{job.kategori_job === "KALIBRASI" ? "Alat milik pelanggan dicatat sebagai barang yang diterima untuk layanan kalibrasi, bukan inventaris Lemigas." : job.sumber === "RETAIL" ? "Perconto dicatat sekali di order dan dapat dipakai lintas Job. Tidak perlu membagi jumlah perconto untuk tiap Job." : "Satu perconto dapat dialokasikan ke beberapa Job. Buka kartu perconto untuk melihat Job, serah-terima, dan tugas Analis yang terkait."}</p>
            </div>
            <span className="rounded-full border bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">{samples.length} {job.kategori_job === "KALIBRASI" ? "alat eksternal" : "perconto"}</span>
          </div>
          {samples.length ? (
            <div className="space-y-2">
              {samples.map((sample: AnyRow) => {
                const allocations = job.proses?.id
                  ? (sample.rencana_alokasi_list ?? []).filter((plan: AnyRow) => (plan.proses_id ?? plan.proses?.id) === job.proses?.id)
                  : [];
                const allocatedQuantity = allocations.reduce((sum: number, plan: AnyRow) => sum + Number(plan.jumlah_rencana ?? 0), 0);
                const handoffs: AnyRow[] = sample.serah_terima_lab_list ?? [];
                const distributions: AnyRow[] = [
                  ...handoffs.flatMap((handoff) => handoff.distribusi_perconto_list ?? []),
                  ...(sample.distribusi_list ?? []).filter((distribution: AnyRow) => !distribution.serah_terima_lab_id),
                ];
                const linkedJobRows = [
                  ...(sample.rencana_alokasi_list ?? []).map((plan: AnyRow) => plan.proses?.job_proyek ?? plan.proses?.retail_job),
                  ...handoffs.map((handoff) => handoff.proses?.job_proyek ?? handoff.proses?.retail_job),
                  ...distributions.map((distribution) => distribution.tugas?.proses?.job_proyek ?? distribution.tugas?.proses?.retail_job),
                ].filter(Boolean);
                const linkedJobs = linkedJobRows.filter((linkedJob: AnyRow, index: number) =>
                  linkedJobRows.findIndex((candidate: AnyRow) => (candidate.id ?? candidate.nomor_job) === (linkedJob.id ?? linkedJob.nomor_job)) === index,
                );
                const retailGroups = [...new Map(tasks.flatMap((task) => {
                  const allocation = task.retail_job_alokasi;
                  if (!task.retail_penugasan?.perconto_ids?.includes(sample.id)) return [];
                  return [[allocation?.nomor_job ?? job.nomor_job, allocation?.nama_job ?? task.nama_tugas] as const];
                })).entries()];
                const linkedJobLabels = job.sumber === "RETAIL"
                  ? retailGroups.map(([number, name]) => `Job ${number} · ${name}`)
                  : linkedJobs.map((linkedJob: AnyRow) => `Job ${linkedJob.nomor_job ?? "-"}${linkedJob.nama_job || linkedJob.nama_pelanggan ? " · " + (linkedJob.nama_job ?? linkedJob.nama_pelanggan) : ""}`);
                return (
                  <details key={sample.id} className="group rounded-xl border bg-white shadow-sm">
                    <summary className={`list-none p-4 [&::-webkit-details-marker]:hidden ${job.sumber === "RETAIL" ? "cursor-default" : "cursor-pointer"}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">{sample.nomor_perconto}</p>
                            <StatusBadge status="TERCATAT" label="Diterima PILT" />
                          </div>
                          <p className="mt-1 text-sm">{sample.sifat_perconto} · total diterima {sample.jumlah} {sample.satuan}</p>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {linkedJobLabels.length ? `Terkait ${linkedJobLabels.join(", ")}` : "Belum ada penugasan terkait perconto ini."}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {job.kategori_job === "KALIBRASI" ? (
                            <span className="rounded-full border bg-violet-50 px-2.5 py-1 text-xs text-violet-800">Tertaut langsung ke Job kalibrasi</span>
                          ) : job.sumber === "RETAIL" ? <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs text-sky-800">Stok order · dapat dipakai lintas Job</span> : <>
                            <span className="rounded-full border bg-slate-50 px-2.5 py-1 text-xs text-slate-600">{allocations.length ? `${allocatedQuantity} ${sample.satuan} direncanakan untuk Job ini` : "Tidak direncanakan untuk Job ini"}</span>
                            <span className="rounded-full border bg-slate-50 px-2.5 py-1 text-xs text-slate-600">{handoffs.length} serah-terima · {distributions.length} distribusi ke Analis</span>
                          </>}
                          {job.sumber !== "RETAIL" && <span className="rounded-full border px-2.5 py-1 text-xs font-medium text-primary group-open:bg-sky-50">
                            <span className="group-open:hidden">Buka alur</span>
                            <span className="hidden group-open:inline">Tutup alur</span>
                          </span>}
                        </div>
                      </div>
                    </summary>
                    {job.sumber !== "RETAIL" && <div className="space-y-3 border-t bg-slate-50/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>Diterima {dateLabel(sample.tanggal_diterima)} oleh {sample.penerima?.nama ?? "PILT"}</span>
                        {sample.keterangan && <span>Catatan: {sample.keterangan}</span>}
                      </div>
                      <p className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs leading-5 text-sky-900">{job.kategori_job === "KALIBRASI" ? "Alat eksternal ini ditautkan ke Job kalibrasi agar Laboratorium dapat mengunggah sertifikat yang sesuai." : "Alur di bawah ini mengikuti perconto ini dari penerimaan PILT, alokasi ke Job, serah-terima ke Laboratorium, hingga distribusi kepada Analis."}</p>
                      <PercontoStatusDetails sample={sample} expanded />
                    </div>}
                  </details>
                );
              })}
            </div>
          ) : job.proses?.nomor_tanda_terima ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Data lama: tanda terima {job.proses.nomor_tanda_terima} tercatat pada {dateLabel(job.proses.tanggal_sampel_diterima)}. Rincian perconto terstruktur belum tersedia.
            </p>
          ) : (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Belum ada perconto yang diterima.</p>
          )}
        </section>
      )}

      {outputOfJob(job) !== "LHU" ? (
        <section className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
          <h3 className="font-semibold text-sky-950">Keluaran · {jobOutputLabel(outputOfJob(job))}</h3>
          <p className="mt-1 text-sm leading-6 text-sky-900">Keluaran ini tidak menunggu pembagian atau pemeriksaan tugas Analis. Dokumen diajukan ke Koordinator setelah jenis keluaran ditetapkan dan pekerjaan teknis siap.</p>
          {tasks.length > 0 && (
            <details className="mt-3 rounded-lg border border-sky-200 bg-white p-3">
              <summary className="cursor-pointer text-sm font-medium">Riwayat tugas dari alur sebelumnya ({tasks.length})</summary>
              <div className="mt-3"><TaskList tasks={tasks} requiresSample={false} /></div>
            </details>
          )}
        </section>
      ) : (
        <section className="rounded-xl border p-4">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-950">Tugas Analis untuk Job ini</h3>
              <p className="mt-1 text-xs text-muted-foreground">Setiap baris adalah pekerjaan yang ditugaskan ke Analis. Jika memakai sampel, perconto dan jumlah yang diserahkan ditampilkan pada tugasnya.</p>
            </div>
            <span className="rounded-full border bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">{tasks.length} tugas</span>
          </div>
          {tasks.length ? <TaskList tasks={tasks} requiresSample={Boolean(job.ada_sampel)} /> : <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Belum ada tugas Analis yang tercatat.</p>}
        </section>
      )}

      {outputOfJob(job) !== "SERTIFIKAT_KALIBRASI" && <section className="rounded-xl border p-4">
        <div className="mb-3">
          <h3 className="font-semibold text-slate-950">{jobOutputLabel(outputOfJob(job))} untuk Job ini</h3>
          <p className="mt-1 text-xs text-muted-foreground">Jenis dokumen ditentukan dari kategori pekerjaan dan jawaban sampel. Jika aturan belum pasti, keluaran tetap belum ditetapkan.</p>
        </div>
        {latestReport ? (
          <article className="rounded-xl border border-sky-200 bg-sky-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Laporan terbaru</p>
                <p className="mt-1 font-semibold text-slate-950">{latestReport.jenis_laporan} {latestReport.nomor_laporan} · versi {latestReport.versi}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={latestReport.status} />
                {latestReport.file_path ? (
                  <Link className="rounded-lg border bg-white px-3 py-2 text-sm font-medium text-primary hover:underline" href={`/dashboard/pengujian/laporan/${job.sumber.toLowerCase()}/${job.id}/${latestReport.id}`}>{latestReport.jenis_laporan === "LHU" ? "Lihat Laporan" : "Lihat Dokumen"}</Link>
                ) : null}
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Tanggal laporan {dateLabel(latestReport.tanggal_laporan)} · diunggah {dateLabel(latestReport.diunggah_pada)} oleh {latestReport.pengunggah?.nama ?? "—"}</p>
            {(latestReport.review_list ?? []).length ? (
              <ol className="mt-4 space-y-2">
                {(latestReport.review_list ?? []).map((review: AnyRow, index: number) => (
                  <li key={review.id ?? review.tahap} className="flex gap-3 rounded-lg border bg-white p-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-800">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">{statusLabel(review.tahap)}</p>
                        <StatusBadge status={review.keputusan} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{review.reviewer?.nama ?? "Reviewer"} · {dateLabel(review.direview_pada)}</p>
                      {review.catatan && <p className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-700">{review.catatan}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-3 rounded-lg border border-dashed bg-white p-3 text-sm text-muted-foreground">Belum ada catatan verifikasi untuk versi ini.</p>}
          </article>
        ) : <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Belum ada dokumen hasil yang diajukan.</p>}

        {reportHistory.length > 1 && (
          <div className="mt-4">
            <h4 className="mb-2 text-sm font-semibold text-slate-800">Versi laporan sebelumnya</h4>
            <div className="space-y-2">
              {reportHistory.slice(1).map((evidence: AnyRow) => (
                <article key={evidence.id} className="rounded-lg border bg-slate-50/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{evidence.jenis_laporan} {evidence.nomor_laporan} · versi {evidence.versi}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={evidence.status} />
                      {evidence.file_path ? (
                        <Link className="text-sm text-primary underline" href={`/dashboard/pengujian/laporan/${job.sumber.toLowerCase()}/${job.id}/${evidence.id}`}>{evidence.jenis_laporan === "LHU" ? "Lihat Laporan" : "Lihat Dokumen"}</Link>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Tanggal {dateLabel(evidence.tanggal_laporan)} · diunggah {dateLabel(evidence.diunggah_pada)} oleh {evidence.pengunggah?.nama ?? "—"}</p>
                  {(evidence.review_list ?? []).map((review: AnyRow) => (
                    <div key={review.id ?? review.tahap} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border bg-white p-2 text-xs">
                      <span className="font-medium">{statusLabel(review.tahap)} · {review.reviewer?.nama ?? "Reviewer"}</span>
                      <StatusBadge status={review.keputusan} className="px-2 py-0.5 text-[10px]" />
                      {review.catatan && <span className="basis-full text-muted-foreground">{review.catatan}</span>}
                    </div>
                  ))}
                </article>
              ))}
            </div>
          </div>
        )}
      </section>}
    </section>
  );
}
