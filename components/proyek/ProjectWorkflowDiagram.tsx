"use client";

import {
  BriefcaseBusiness,
  ClipboardCheck,
  CheckCircle2,
  CirclePlay,
  FileClock,
  FileUp,
  RefreshCw,
  ShieldCheck,
  UsersRound,
  PackageCheck,
} from "lucide-react";
import {
  WorkflowDiagram,
  type WorkflowAction,
  type WorkflowStage,
} from "@/components/common/WorkflowDiagram";

export type ProjectWorkflowAction = WorkflowAction;

const stages: WorkflowStage[] = [
  {
    title: "Inisiasi proyek",
    owner: "PILT",
    icon: BriefcaseBusiness,
    color: "sky",
    summary: "Catat nomor order dan informasi induk proyek, lalu tentukan DPM yang terlibat.",
    result: "Menunggu alokasi DPM",
    next: "Proyek induk disiapkan dan setiap DPM yang terlibat mendapat bagian untuk diisi.",
  },
  {
    title: "Isi Job dan RO",
    owner: "UNIT DPM",
    icon: PackageCheck,
    color: "violet",
    summary: "Setiap DPM mengisi Job, MAK, plafon, dan RO yang menjadi tanggung jawabnya.",
    result: "Menunggu alokasi lengkap",
    next: "Setelah seluruh DPM mengirim alokasinya dan jumlah RO seimbang dengan direct cost, PILT meneruskan proyek ke pemeriksaan.",
  },
  {
    title: "Tinjau rencana proyek",
    owner: "KOORDINATOR LAYANAN",
    icon: ShieldCheck,
    color: "violet",
    summary: "Periksa ruang lingkup pekerjaan dan alokasi RO sebelum rapat.",
    result: "Menunggu pemeriksaan Koordinator Layanan",
    next: "Jika perlu perbaikan, pengajuan dikembalikan dengan alasan dan riwayat revisi.",
  },
  {
    title: "Rapat dan notulen",
    owner: "KOORDINATOR LAYANAN",
    icon: UsersRound,
    color: "amber",
    summary: "Catat hasil pembahasan dan unggah notulen resmi rapat proyek.",
    result: "Menunggu notulen",
    next: "Notulen meneruskan proyek ke pemeriksaan administrasi dan anggaran.",
  },
  {
    title: "Validasi anggaran",
    owner: "BAGIAN UMUM",
    icon: ClipboardCheck,
    color: "indigo",
    summary: "Tinjau kelengkapan administrasi, sumber dana, dan rencana biaya.",
    result: "Menunggu validasi Bagian Umum",
    next: "Jika sesuai, usulan diteruskan kepada Pimpinan untuk keputusan akhir.",
  },
  {
    title: "Persetujuan Pimpinan",
    owner: "PIMPINAN",
    icon: CheckCircle2,
    color: "emerald",
    summary: "Pimpinan meninjau usulan dan dokumen sebelum memberikan keputusan akhir.",
    result: "RO aktif setelah disetujui",
    next: "Setelah disetujui, RO aktif dan proyek masuk ke tahap pelaksanaan.",
  },
  {
    title: "Proyek berjalan",
    owner: "PEMILIK PROYEK",
    icon: CirclePlay,
    color: "emerald",
    summary: "Proyek mulai dijalankan setelah disetujui Pimpinan.",
    result: "Berjalan · DISETUJUI_PIMPINAN",
    next: "Pada tahap ini proyek berstatus DISETUJUI_PIMPINAN. RO aktif dan kegiatan berjalan sesuai rencana.",
  },
  {
    title: "Revisi RO berjalan",
    owner: "DPM / LAYANAN / UMUM / PIMPINAN",
    icon: RefreshCw,
    color: "amber",
    summary: "Ajukan dan periksa perubahan pagu RO setelah proyek berjalan.",
    result: "Pagu berubah setelah persetujuan Pimpinan",
    next: "Revisi RO aktif memiliki antrean dan riwayat tersendiri. Pagu baru diterapkan setelah pemeriksaan Layanan, notulen DPM, Bagian Umum, dan persetujuan Pimpinan.",
  },
  {
    title: "BAST & penyelesaian",
    owner: "PEMILIK PROYEK",
    icon: FileUp,
    color: "emerald",
    summary: "Unggah BAST untuk menandai pekerjaan proyek telah selesai.",
    result: "Selesai setelah BAST diunggah",
    next: "Setelah pekerjaan selesai, pemilik proyek mengunggah BAST di halaman detail. Status proyek kemudian menjadi SELESAI.",
  },
];

export function ProjectWorkflowDiagram({
  actions,
}: {
  actions: ProjectWorkflowAction[];
}) {
  return (
    <WorkflowDiagram
      title="Alur proyek"
      description="Tinjau tahapan, penanggung jawab, dan aksi yang tersedia untuk setiap proses."
      stages={stages}
      actions={actions}
      compact
      compactGridClassName="grid-cols-1 sm:grid-cols-3 2xl:grid-cols-3"
      footerNote="Pemeriksa dapat meminta revisi dengan alasan; setiap pengajuan ulang menyimpan riwayat. Status DISETUJUI_PIMPINAN berarti proyek berjalan; proyek selesai setelah BAST diunggah."
    />
  );
}
