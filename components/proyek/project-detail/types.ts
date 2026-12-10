import type { ProyekItemDto } from "@/lib/api/generated/api-generated";
import type { JobDraft } from "@/components/proyek/project-form.types";
import type { JenisBuktiHasilJob } from "@/lib/pengujian/job-workflow";

export type ProjectDetailRow = Record<string, unknown>;
export type ProjectRevisionRow = {
  id: string;
  nomor_revisi: number;
  tahap: string;
  alasan: string;
  diminta_oleh_id: string;
  diminta_pada: string;
  diajukan_ulang_oleh_id?: string | null;
  diajukan_ulang_pada?: string | null;
};
export type ProjectExtensionRow = {
  id: string;
  berakhir_sk_sebelumnya: string;
  berakhir_sk_baru: string;
  alasan: string;
  file_dokumen: string;
  status: string;
  diajukan_pada: string;
  diajukan_oleh?: { nama?: string } | null;
  diperiksa_pada?: string | null;
  diperiksa_oleh?: { nama?: string } | null;
  catatan_pemeriksa?: string | null;
};
export type ActiveRoRevisionStatus =
  | "MENUNGGU_ALOKASI_DPM"
  | "MENUNGGU_VALIDASI_LAYANAN"
  | "MENUNGGU_NOTULEN"
  | "MENUNGGU_VALIDASI_UMUM"
  | "MENUNGGU_VALIDASI_PIMPINAN"
  | "DISETUJUI"
  | "DITOLAK";
export type ActiveRoRevisionRow = {
  id: string;
  nomor_revisi: number;
  alasan: string;
  status: ActiveRoRevisionStatus;
  diajukan_pada: string;
  diajukan_oleh_id?: string;
  divalidasi_layanan_pada?: string | null;
  catatan_layanan?: string | null;
  file_notulen?: string | null;
  notulen_diunggah_pada?: string | null;
  divalidasi_umum_pada?: string | null;
  catatan_umum?: string | null;
  divalidasi_pimpinan_pada?: string | null;
  catatan_pimpinan?: string | null;
  diterapkan_pada?: string | null;
  nilai_kontrak_sebelum?: number | string | null;
  nilai_kontrak_diajukan?: number | string | null;
  berakhir_kontrak_sebelum?: string | null;
  berakhir_kontrak_diajukan?: string | null;
  ro_revisi_list: ActiveRoRevisionDetailRow[];
  ro_baru_list: ActiveRoRevisionNewRoRow[];
  job_revisi_list?: ActiveRoRevisionJobRow[];
};
export type ActiveRoRevisionJobRow = {
  id: string;
  client_key: string;
  job_proyek_id?: string | null;
  is_baru: boolean;
  unit_pemilik_id: string;
  nama_job_sebelum?: string | null;
  kategori_job_sebelum?: JobDraft["kategori_job"] | null;
  ada_sampel_sebelum?: boolean | null;
  jenis_bukti_sebelum?: JenisBuktiHasilJob | null;
  nilai_alokasi_sebelum?: number | string | null;
  nama_job_diajukan: string;
  kategori_job_diajukan: JobDraft["kategori_job"];
  ada_sampel_diajukan?: boolean | null;
  jenis_bukti_diajukan?: JenisBuktiHasilJob | null;
  nilai_alokasi_diajukan: number | string;
  diajukan_pada?: string | null;
  can_revise_active?: boolean;
  job_proyek?: { id: string; nomor_job: string; nama_job?: string | null } | null;
  unit_pemilik?: { id: string; kode_unit?: string; nama_unit?: string } | null;
};
export type ActiveRoRevisionNewRoRow = {
  id: string;
  job_proyek_id?: string | null;
  job_revisi_id?: string | null;
  unit_koordinator_id: string;
  mak_id: string;
  plafon_diajukan: number | string;
  unit_kolaborasi_ids?: string[];
  diajukan_oleh_id?: string | null;
  diajukan_pada?: string | null;
  can_revise_active?: boolean;
  job_proyek?: {
    id: string;
    nomor_job: string;
    nama_job?: string | null;
    nilai_alokasi?: number | string | null;
    unit_pemilik_id?: string | null;
    unit_pemilik?: { id: string; kode_unit?: string; nama_unit?: string } | null;
  } | null;
  job_revisi?: {
    id: string;
    client_key: string;
    is_baru: boolean;
    nama_job_diajukan: string;
    nilai_alokasi_diajukan: number | string;
    unit_pemilik?: { id: string; kode_unit?: string; nama_unit?: string } | null;
  } | null;
  unit_koordinator?: { id: string; kode_unit?: string; nama_unit?: string } | null;
  mak?: { id?: string; kode_mak?: string; nama_mak?: string } | null;
};
export type ActiveRoRevisionDetailRow = {
  id: string;
  ro_id: string;
  nomor_revisi_ro: number;
  plafon_sebelum: number | string;
  plafon_diajukan: number | string;
  nonaktifkan?: boolean;
  diajukan_oleh_id?: string | null;
  diajukan_pada?: string | null;
  ro: {
    id: string;
    kode_ro: string;
    nama_ro: string;
    can_revise_active?: boolean;
    mak?: { id?: string; kode_mak?: string; nama_mak?: string } | null;
    job_proyek?: { id: string; nomor_job: string; nama_job?: string | null } | null;
    unit_koordinator?: { id: string; kode_unit?: string; nama_unit?: string } | null;
  };
};
export type ProjectDetail = Omit<ProyekItemDto, "nama_client" | "client_id" | "client" | "job_list" | "ro_list" | "riwayat_revisi" | "status_proyek" | "unit_terlibat"> & {
  status_proyek: string;
  mata_uang_kontrak?: "IDR" | "USD";
  nilai_kontrak_valas?: number | string | null;
  kurs_kontrak?: number | string | null;
  can_create_revisi_aktif?: boolean;
  nama_client?: string | null;
  client_id?: string | null;
  client?: { id: string; nama: string; npwp?: string | null; alamat?: string | null } | null;
  nomor_order_pilt?: string | null;
  unit_akun_proyek_id?: string | null;
  file_bast?: string | null;
  pakai_alokasi_job_termin?: boolean;
  selesai_oleh_id?: string | null;
  selesai_pada?: string | null;
  perpanjangan_list?: ProjectExtensionRow[];
  revisi_aktif_list?: ActiveRoRevisionRow[];
  alur_proyek_version?: number;
  riwayat_revisi?: ProjectRevisionRow[];
  catatan_layanan?: string | null;
  divalidasi_layanan_pada?: string | null;
  job_list?: Array<{
    id: string;
    nomor_job: string;
    nama_job?: string | null;
    kategori_job?: JobDraft["kategori_job"] | null;
    ada_sampel?: boolean | null;
    jenis_bukti_hasil?: JobDraft["jenis_bukti_hasil"];
    status_pelaksanaan?: "BELUM_DIMULAI" | "DALAM_PENGUJIAN" | "MENUNGGU_VERIFIKASI_HASIL" | "SELESAI_TEKNIS";
    unit_pemilik_id?: string | null;
    unit_pemilik?: { id: string; kode_unit?: string; nama_unit?: string } | null;
    nilai_alokasi?: number | null;
    can_upload_bukti_hasil?: boolean;
    can_checkpoint_bukti_hasil?: boolean;
    can_review_l1_bukti_hasil?: boolean;
    can_review_l2_bukti_hasil?: boolean;
    bukti_hasil_list?: Array<{
      id: string;
      versi: number;
      jenis_laporan: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL";
      nomor_laporan: string;
      tanggal_laporan: string;
      status: "MENUNGGU_KETUA_KELOMPOK" | "MENUNGGU_L1" | "MENUNGGU_L2" | "FINAL_VERIFIED" | "PERLU_REVISI";
      file_path: string;
      catatan_pengaju?: string | null;
      diunggah_pada: string;
      diunggah_oleh?: { id: string; nama: string } | null;
      review_list?: Array<{
        tahap: "CHECKPOINT" | "L1" | "L2";
        keputusan: "SETUJU" | "PERLU_REVISI";
        catatan?: string | null;
        direview_pada: string;
        reviewer?: { id: string; nama: string } | null;
        role_reviewer: string;
      }>;
    }>;
    termin_alokasi_list?: Array<{
      termin_id: string;
      nomor_termin: number;
      nilai_alokasi: number | string;
    }>;
    ringkasan_keuangan?: {
      nilai_alokasi?: number | null;
      direct_cost?: number;
      margin?: number | null;
      persentase_margin?: number | null;
      ditagihkan?: number;
      diterima?: number;
      piutang?: number;
    };
    ro_list: Array<{
      id: string;
      nama_ro: string;
      mak_id?: string | null;
      mak?: { id?: string; kode_mak?: string; nama_mak?: string } | null;
      id_unit_koordinator: string;
      plafon: number;
      no_kontrak?: string | null;
      pj?: string | null;
      unit_penanggung_jawab_id?: string | null;
      unit_kolaborasi_ids?: string[];
    }>;
  }>;
  ro_list?: Array<{
    id: string;
    job_proyek_id?: string | null;
    nomor_job?: string | null;
    nama_job?: string | null;
    kategori_job?: JobDraft["kategori_job"] | null;
    ada_sampel?: boolean | null;
    jenis_bukti_hasil?: JobDraft["jenis_bukti_hasil"];
    nama_ro: string;
    mak_id?: string | null;
    mak?: { id?: string; kode_mak?: string; nama_mak?: string } | null;
    id_unit_koordinator: string;
    plafon: number;
    status_ro?: string;
    revisi_ke?: number;
    can_revise_active?: boolean;
    no_kontrak?: string | null;
    pj?: string | null;
    unit_penanggung_jawab_id?: string | null;
    unit_kolaborasi_ids?: string[];
  }>;
  mulai_kontrak?: string | null;
  berakhir_kontrak?: string | null;
  termin_list?: Array<{
    id: string;
    nomor_termin: number;
    persentase: number;
    nilai_termin: number;
    nilai_terbit?: number;
    nilai_dibayar?: number;
    sisa_kuota?: number;
    status?: string;
    has_invoice?: boolean;
    invoice_list?: Array<{
      id: string;
      nomor_invoice?: string;
      status: string;
      nominal: number;
      nominal_dibayar: number;
      alokasi_job_list?: Array<{
        nilai_netto: number;
        job_proyek?: { nomor_job?: string; nama_job?: string | null };
      }>;
    }>;
  }>;
  unit_terlibat?: Array<{
    id: string;
    kode_unit?: string;
    peran?: string;
    nama_unit?: string;
    alokasi_dikirim_pada?: string | null;
  }>;
};
