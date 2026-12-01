import type { ProyekItemDto } from "@/lib/api/generated/api-generated";
import type { JobDraft } from "@/components/proyek/project-form.types";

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
export type ProjectDetail = Omit<ProyekItemDto, "nama_client" | "client_id" | "client" | "job_list" | "ro_list" | "riwayat_revisi" | "status_proyek" | "unit_terlibat"> & {
  status_proyek: string;
  nama_client?: string | null;
  client_id?: string | null;
  client?: { id: string; nama: string; npwp?: string | null; alamat?: string | null } | null;
  nomor_order_pilt?: string | null;
  unit_akun_proyek_id?: string | null;
  file_bast?: string | null;
  selesai_oleh_id?: string | null;
  selesai_pada?: string | null;
  perpanjangan_list?: ProjectExtensionRow[];
  alur_proyek_version?: number;
  riwayat_revisi?: ProjectRevisionRow[];
  catatan_layanan?: string | null;
  divalidasi_layanan_pada?: string | null;
  job_list?: Array<{
    id: string;
    nomor_job: string;
    nama_job?: string | null;
    kategori_job?: JobDraft["kategori_job"] | null;
    unit_pemilik_id?: string | null;
    unit_pemilik?: { id: string; kode_unit?: string; nama_unit?: string } | null;
    nilai_alokasi?: number | null;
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
      rekening_id?: string | null;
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
    nama_ro: string;
    mak_id?: string | null;
    mak?: { id?: string; kode_mak?: string; nama_mak?: string } | null;
    id_unit_koordinator: string;
    rekening_id?: string | null;
    plafon: number;
    no_kontrak?: string | null;
    pj?: string | null;
    unit_penanggung_jawab_id?: string | null;
    unit_kolaborasi_ids?: string[];
  }>;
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
