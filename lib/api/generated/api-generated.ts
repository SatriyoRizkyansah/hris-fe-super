/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface LoginDto {
  /** @example "admin@lemigas.esdm.go.id" */
  email: string;
  /** @example "password123" */
  password: string;
}

export interface AksesItemDto {
  /** @example "eyJhbGciOiJI..." */
  token: string;
  /** @example "Keuangan Billing" */
  akses: string;
  /** @example "KEU_BILLING" */
  role: string;
}

export interface LoginUserDto {
  /** @example "012ace5b-e8fe-4411-8d05-deb79e2979ae" */
  id_pegawai: string;
  /** @example "Ahmad Fauzi" */
  nama: string;
  /** @example "https://example.com/photo.jpg" */
  foto: string;
  akses: AksesItemDto[];
}

export interface StandartResponse {
  /** @example 200 */
  status: number;
  /** @example "ok" */
  message: string;
}

export interface UnitKerjaRingkasDto {
  id: string;
  kode_unit: string;
  nama_unit: string;
  tipe_unit: string;
  parent_unit_id?: object | null;
  kepala_unit_nama?: object | null;
}

export interface PegawaiItemDto {
  id: string;
  nip_nik?: object | null;
  kode_personel?: object | null;
  nama: string;
  tipe_pegawai?: object | null;
  jabatan?: object | null;
  email?: object | null;
  telepon?: object | null;
  tanggal_mulai?: object | null;
  status_aktif: string;
  bidang_keahlian?: object | null;
  kontrak_mulai?: object | null;
  kontrak_selesai?: object | null;
  ta_kategori?: string;
  fungsi?: object | null;
  kode_fungsi?: object | null;
  nama_laboratorium?: object | null;
  status_kepegawaian?: object | null;
  unit_kerja?: UnitKerjaRingkasDto | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface PegawaiDetailDto {
  id: string;
  nip_nik?: object | null;
  kode_personel?: object | null;
  nama: string;
  tipe_pegawai?: object | null;
  jabatan?: object | null;
  email?: object | null;
  telepon?: object | null;
  tanggal_mulai?: object | null;
  status_aktif: string;
  bidang_keahlian?: object | null;
  kontrak_mulai?: object | null;
  kontrak_selesai?: object | null;
  ta_kategori?: string;
  fungsi?: object | null;
  kode_fungsi?: object | null;
  nama_laboratorium?: object | null;
  status_kepegawaian?: object | null;
  unit_kerja?: UnitKerjaRingkasDto | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface StandartResponseCreate {
  /** @example 201 */
  status: number;
  /** @example "created" */
  message: string;
}

export interface CreatePegawaiDto {
  /** @example "197001011990031001" */
  nip_nik?: object;
  /** @example "PERSONEL-001" */
  kode_personel?: object;
  /** @example "Budi Santoso" */
  nama: string;
  tipe_pegawai?: "PNS" | "ASN" | "OUTSOURCING" | "TA";
  /** @example "Analis Migas" */
  jabatan?: string;
  /** @example "budi@lemigas.esdm.go.id" */
  email?: string;
  /** @example "081234567890" */
  telepon?: string;
  /** @example "2024-01-01" */
  tanggal_mulai?: string;
  /** @default "AKTIF" */
  status_aktif?: "AKTIF" | "NONAKTIF";
  /** @example "Geofisika" */
  bidang_keahlian?: string;
  /** @example "2024-01-01" */
  kontrak_mulai?: string;
  /** @example "2026-12-31" */
  kontrak_selesai?: string;
  /**
   * Kategori TA: BIASA atau RO
   * @default "BIASA"
   */
  ta_kategori?: "BIASA" | "RO";
  unit_kerja_id?: object;
  fungsi?: object;
  kode_fungsi?: object;
  nama_laboratorium?: object;
  status_kepegawaian?: object;
}

export interface UpdatePegawaiDto {
  /** @example "Budi Santoso" */
  nama?: string;
  nip_nik?: object;
  kode_personel?: object;
  tipe_pegawai?: "PNS" | "ASN" | "OUTSOURCING" | "TA";
  /** @example "Analis Migas" */
  jabatan?: string;
  /** @example "budi@lemigas.esdm.go.id" */
  email?: string;
  /** @example "081234567890" */
  telepon?: string;
  status_aktif?: "AKTIF" | "NONAKTIF";
  /** @example "Geofisika" */
  bidang_keahlian?: string;
  /** @example "2024-01-01" */
  kontrak_mulai?: string;
  /** @example "2026-12-31" */
  kontrak_selesai?: string;
  ta_kategori?: "BIASA" | "RO";
  unit_kerja_id?: object;
  fungsi?: object;
  kode_fungsi?: object;
  nama_laboratorium?: object;
  status_kepegawaian?: object;
  tanggal_mulai?: object;
}

export interface UnitKerjaItemDto {
  is_kelompok_pengujian: boolean;
  id: string;
  identitas_unit_id?: object | null;
  nama_identitas?: object | null;
  kode_unit: string;
  tahun_periode?: object | null;
  program_nama?: "BU" | null;
  /** Kode DPM BLU */
  kode_dpm?: object | null;
  nama_unit: string;
  tipe_unit: string;
  parent_unit_id?: object | null;
  id_kepala_unit?: object | null;
  kepala_unit_nama?: object | null;
  deskripsi?: object | null;
  status_aktif: string;
  jumlah_pegawai_aktif?: number;
  jumlah_sub_unit?: number;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface UnitKerjaTreeNodeDto {
  id: string;
  identitas_unit_id?: object | null;
  kode_unit: string;
  tahun_periode?: object | null;
  program_nama?: "BU" | null;
  /** Kode DPM BLU */
  kode_dpm?: object | null;
  nama_unit: string;
  tipe_unit: string;
  kepala_unit_nama?: object | null;
  status_aktif: string;
  children?: UnitKerjaTreeNodeDto[];
}

export interface CreateUnitKerjaDto {
  /** Tampilkan unit ini sebagai kelompok pada master pengujian */
  is_kelompok_pengujian?: boolean;
  /** @example "KOOR-01" */
  kode_unit: string;
  /**
   * Alias/kode DPM bila digunakan
   * @example "DPMU"
   */
  kode_dpm?: string;
  /** Identitas unit yang sama lintas periode; kosongkan untuk unit baru */
  identitas_unit_id?: string;
  /**
   * Periode versi unit kerja
   * @example 2026
   */
  tahun_periode?: number;
  /** @example "BU" */
  program_nama?: "BU";
  /** @example "Koordinator Sumber Daya Manusia" */
  nama_unit: string;
  /** @example "KOORDINATOR" */
  tipe_unit: "KOORDINATOR" | "SUB_KOORDINATOR";
  /** Parent unit (wajib untuk SUB_KOORDINATOR) */
  id_parent_unit?: string;
  /** @example "Bertanggung jawab atas SDM" */
  deskripsi?: string;
}

export interface UpdateUnitKerjaDto {
  is_kelompok_pengujian?: boolean;
  /** @example "5.01.00" */
  kode_unit?: string;
  /**
   * Alias/kode DPM; null untuk mengosongkan
   * @example "DPMU"
   */
  kode_dpm?: object | null;
  /** Hubungkan versi ini ke identitas unit stabil yang sudah ada */
  identitas_unit_id?: string;
  nama_unit?: string;
  tipe_unit?: "KOORDINATOR" | "SUB_KOORDINATOR";
  id_parent_unit?: string;
  deskripsi?: string;
  status_aktif?: "DRAFT" | "AKTIF" | "NONAKTIF";
  program_nama?: "BU" | null;
}

export interface SalinPeriodeUnitKerjaDto {
  /** @example 2026 */
  tahun_sumber: number;
  /** @example 2027 */
  tahun_tujuan: number;
}

export interface JadwalkanPeriodeUnitKerjaDto {
  /** @example 2027 */
  tahun_periode: number;
}

export interface BatalkanJadwalPeriodeUnitKerjaDto {
  /** @example 2027 */
  tahun_periode: number;
}

export interface CreatePenugasanUnitKerjaDto {
  /** @default "KETUA" */
  peran?: "KETUA" | "ANGGOTA";
  jabatan_peran?: string;
  /** ID pegawai */
  pegawai_id: string;
  /**
   * Tanggal harus berada dalam tahun versi unit
   * @example "2027-01-01"
   */
  berlaku_mulai: string;
  /**
   * Tanggal harus berada dalam tahun versi unit
   * @example "2027-12-31"
   */
  berlaku_selesai?: string;
  catatan?: string;
}

export interface TutupPenugasanUnitKerjaDto {
  /** @example "2027-06-30" */
  berlaku_selesai: string;
}

export interface ProyekUnitDto {
  id: string;
  kode_unit: string;
  nama_unit: string;
  peran: "PENGUSUL" | "KOLABORATOR";
  /** Waktu unit DPM mengirim alokasi Job dan RO */
  alokasi_dikirim_pada?: object | null;
}

export interface ProyekRoAlokasiDto {
  id: string;
  job_proyek_id?: object | null;
  nomor_job?: object | null;
  nama_job?: object | null;
  kategori_job?:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE"
    | null;
  nama_ro?: object | null;
  mak_id?: object | null;
  mak?: Record<string, any> | null;
  id_unit_koordinator?: string;
  plafon?: number;
  no_kontrak?: object | null;
  pj?: object | null;
}

export interface ProyekJobDto {
  id: string;
  nomor_job: string;
  nama_job?: object | null;
  kategori_job?:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE"
    | null;
  /**
   * DPM pemilik Job; RO dalam Job mengikuti pemilik ini
   * @format uuid
   */
  unit_pemilik_id?: object | null;
  unit_pemilik?: Record<string, any> | null;
  ada_sampel?: object | null;
  termin_alokasi_list?: object[];
  /** Hak penyusunan dan pengajuan LHU/LHS Job */
  can_upload_bukti_hasil?: boolean;
  /** Hak checkpoint Ketua Kelompok Pengujian */
  can_checkpoint_bukti_hasil?: boolean;
  /** Hak review teknis L1 oleh Koordinator */
  can_review_l1_bukti_hasil?: boolean;
  /** Hak persetujuan final L2 oleh Pimpinan */
  can_review_l2_bukti_hasil?: boolean;
  status_pelaksanaan?: string;
  /** Riwayat versi dan verifikasi LHU/LHS Job */
  bukti_hasil_list?: object[];
  ro_list?: ProyekRoAlokasiDto[];
}

export interface ProyekItemDto {
  id: string;
  /** Nomor order awal dari PILT untuk proyek */
  nomor_order_pilt?: object | null;
  nama_proyek: string;
  pakai_alokasi_job_termin?: boolean;
  tahun_fiscal: number;
  sumber_pendanaan?: object | null;
  nama_client?: object | null;
  client_id?: object | null;
  client?: object | null;
  no_kontrak?: object | null;
  /** @default "KONTRAK" */
  jenis_kontrak?: "KONTRAK" | "SO" | "WO" | "PO" | "LAIN_LAIN";
  id_kontrak?: object | null;
  unit_terlibat?: ProyekUnitDto[];
  job_list?: ProyekJobDto[];
  ro_list?: ProyekRoAlokasiDto[];
  file_sk?: object | null;
  file_rab?: object | null;
  file_notulen?: object | null;
  file_bast?: object | null;
  selesai_oleh_id?: object | null;
  selesai_pada?: object | null;
  /** @example 1000000000 */
  nilai_kontrak?: number;
  /** @example 750000000 */
  total_direct_cost?: number;
  /** @example 250000000 */
  total_margin?: number;
  status_proyek:
    | "MENUNGGU_ALOKASI_DPM"
    | "MENUNGGU_VALIDASI_LAYANAN"
    | "MENUNGGU_VALIDASI_UMUM"
    | "MENUNGGU_NOTULEN"
    | "MENUNGGU_VALIDASI_PIMPINAN"
    | "PERLU_REVISI_LAYANAN"
    | "PERLU_REVISI_UMUM"
    | "PERLU_REVISI_PIMPINAN"
    | "DISETUJUI_PIMPINAN"
    | "SELESAI"
    | "DITOLAK_LAYANAN"
    | "DITOLAK_UMUM"
    | "DITOLAK_PIMPINAN";
  catatan_validasi?: object | null;
  catatan_layanan?: object | null;
  divalidasi_layanan_pada?: object | null;
  divalidasi_layanan_oleh_id?: object | null;
  alur_proyek_version?: number;
  riwayat_revisi?: object[];
  diajukan_oleh_id?: object | null;
  /** Unit koordinator dari akun yang sedang melihat detail proyek */
  unit_akun_proyek_id?: object | null;
  nama_pengaju?: object | null;
  nama_unit_pengaju?: object | null;
  divalidasi_umum_pada?: object | null;
  divalidasi_pimpinan_pada?: object | null;
  jumlah_ro?: number;
  total_plafon_ro?: number;
  /** Posisi kas RO gabungan (penerimaan kas dikurangi realisasi) */
  total_saldo_ro?: number;
  total_penerimaan_kas_ro?: number;
  total_realisasi_ro?: number;
  total_komitmen_ro?: number;
  total_sisa_hak_belanja_ro?: number;
  /** Tanggal mulai kontrak proyek, diwariskan oleh seluruh RO */
  mulai_kontrak?: object | null;
  /** Tanggal akhir kontrak proyek, diwariskan oleh seluruh RO */
  berakhir_kontrak?: object | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface ProyekKjlLayananDto {
  metode_uji_id?: string;
  tarif_retail_id: string;
  /** @min 1 */
  jumlah: number;
}

export interface SaveProyekKjlDto {
  rincian: ProyekKjlLayananDto[];
  kirim: boolean;
}

export interface ReviewProyekKjlDto {
  keputusan: "SETUJUI" | "REVISI";
  catatan?: string;
}

export interface CreateProyekDraftDto {
  /**
   * Nama klien legacy; sistem akan menghubungkannya ke master client
   * @example "PT Contoh Migas Indonesia"
   */
  nama_client?: string;
  /** ID klien dari master client */
  client_id?: string;
  /** DPM utama yang akan mengisi data proyek dan alokasi RO */
  unit_pengusul_id: string;
  /** ID reservasi nomor order lama (opsional; nomor baru dibuat atomik saat draft disimpan) */
  nomor_order_reservasi_id?: string;
}

export interface RoInputDto {
  /** ID RO untuk mempertahankan data saat revisi */
  id?: string;
  /** ID Master MAK untuk RO */
  mak_id: string;
  /** @example 500000000 */
  plafon: number;
  /** @example "KONTRAK/2026/001" */
  no_kontrak?: string;
  /** @example "Budi Santoso" */
  pj?: string;
}

export interface JobProyekInputDto {
  /** ID Job untuk mempertahankan data saat revisi */
  id?: string;
  /** ID reservasi nomor Job otomatis untuk Job baru */
  nomor_job_reservasi_id?: string;
  /** @example "Pengujian Rheology" */
  nama_job: string;
  kategori_job:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  /** Apakah pekerjaan memakai sampel fisik; tidak berlaku untuk Kajian desk job, Kalibrasi, dan Tenaga Ahli */
  ada_sampel?: object | null;
  /** Keluaran Job jika tidak dapat ditentukan dari jenis pekerjaan dan jalur sampel */
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** DPM pemilik Job */
  unit_pemilik_id?: string;
  /**
   * Bagian nilai kontrak netto yang dialokasikan ke Job
   * @example 400000000
   */
  nilai_alokasi?: number;
  /** Alokasi RO milik Job ini */
  ro_list?: RoInputDto[];
}

export interface TerminInputDto {
  /** ID termin untuk mempertahankan data saat revisi */
  id?: string;
  /** @example 1 */
  nomor_termin: number;
  /**
   * Persentase dari nilai kontrak
   * @example 50
   */
  persentase: number;
}

export interface UpdateProyekDto {
  nama_proyek?: string;
  /** Klien dari master client */
  client_id?: object | null;
  /** @example 2026 */
  tahun_fiscal?: number;
  /** Reservasi No. Kontrak dari sistem (opsional; nomor baru dapat dibuat saat submit). */
  no_kontrak_reservasi_id?: string;
  /**
   * Tanggal mulai kontrak proyek
   * @example "2026-01-01"
   */
  mulai_kontrak?: string;
  /**
   * Tanggal akhir kontrak proyek
   * @example "2026-12-31"
   */
  berakhir_kontrak?: string;
  sumber_pendanaan?: string;
  nama_client?: string;
  /** Nomor pada dokumen kontrak proyek */
  no_kontrak?: string;
  jenis_kontrak?: "KONTRAK" | "SO" | "WO" | "PO" | "LAIN_LAIN";
  /** Unit pengusul proyek */
  unit_pengusul_id?: string;
  /** Unit koordinator kolaborator proyek */
  unit_kolaborasi_ids?: string[];
  /** @example 1000000000 */
  nilai_kontrak?: number;
  /** @default "IDR" */
  mata_uang_kontrak?: "IDR" | "USD";
  /**
   * Nilai kontrak dalam USD bila mata uang kontrak USD.
   * @example 100000
   */
  nilai_kontrak_valas?: number;
  /**
   * Kurs kontrak tetap ke IDR.
   * @example 15800
   */
  kurs_kontrak?: number;
  /** @example 750000000 */
  total_direct_cost?: number;
  /** @example 250000000 */
  total_margin?: number;
  /** Penggantian lengkap Job dan alokasi RO saat revisi proyek */
  job_list?: JobProyekInputDto[];
  /** Penggantian lengkap rencana termin saat revisi proyek */
  termin_list?: TerminInputDto[];
}

export interface JobProyekNumberReservationDto {
  /** @format uuid */
  id: string;
  /** @example "JOB/5.04.00.6.03/2026110001" */
  nomor_job: string;
}

export interface JobProyekNumberReservationRequestDto {
  /**
   * Unit pemilik Job yang dipakai pada nomor resmi JLT.
   * @format uuid
   */
  unit_pemilik_id: string;
}

export interface ProyekContractNumberReservationDto {
  /** @format uuid */
  id: string;
  /** @example "202600007" */
  id_kontrak: string;
}

export interface ProyekOrderNumberReservationDto {
  /** @format uuid */
  id: string;
  /** @example "202600001" */
  nomor_order: string;
}

export interface DpmProjectInfoDto {
  /** @example "Pengujian Rheology" */
  nama_proyek: string;
  /** @default "KONTRAK" */
  jenis_kontrak?: "KONTRAK" | "SO" | "WO" | "PO" | "LAIN_LAIN";
  /** Kontrak induk/payung lain pada klien yang sama */
  kontrak_induk_id?: object;
  /** Reservasi nomor kontrak yang dibuat otomatis oleh sistem */
  no_kontrak_reservasi_id?: string;
  /**
   * Nomor kontrak, SO, WO, atau PO pada dokumen pelanggan.
   * @example "097338377492"
   */
  no_kontrak: string;
  /**
   * Tanggal yang tercantum pada dokumen kontrak.
   * @example "2026-01-01"
   */
  tanggal_kontrak?: string;
  /** @example "2026-01-01" */
  mulai_kontrak?: string;
  /** @example "2026-12-31" */
  berakhir_kontrak?: string;
  /** @example 1000000000 */
  nilai_kontrak: number;
  /** @default "IDR" */
  mata_uang_kontrak?: "IDR" | "USD";
  /**
   * Nilai kontrak dalam USD bila mata uang kontrak USD.
   * @example 100000
   */
  nilai_kontrak_valas?: number;
  /**
   * Kurs kontrak tetap ke IDR yang menjadi dasar alokasi Job dan RO.
   * @example 15800
   */
  kurs_kontrak?: number;
  /** Rencana termin; total persentase harus 100% */
  termin_list: TerminInputDto[];
}

export interface JobTerminAllocationInputDto {
  /** @example 1 */
  nomor_termin: number;
  /**
   * Nominal netto Job pada termin tersebut, dalam IDR
   * @example 250000000
   */
  nilai_alokasi: number;
}

export interface DpmRoAllocationInputDto {
  /** ID Master MAK untuk RO */
  mak_id: string;
  /** @example 500000000 */
  plafon: number;
}

export interface UnitJobAllocationDto {
  /** Job yang sudah dibuat dalam proyek ini untuk alokasi RO split */
  job_proyek_id?: string;
  /** Reservasi nomor Job untuk Job baru */
  nomor_job_reservasi_id?: string;
  /** @example "Pengujian Rheology" */
  nama_job?: string;
  kategori_job?:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  /** DPM pemilik Job; hanya ditentukan DPM utama */
  unit_pemilik_id?: string;
  /**
   * Alokasi nilai kontrak netto untuk Job; hanya ditentukan DPM utama
   * @example 400000000
   */
  nilai_alokasi?: number;
  /** Apakah pekerjaan Job menggunakan sampel; menentukan jalur LHU (ya) atau LHS (tidak) pada acuan JLT */
  ada_sampel?: object;
  /** Keluaran teknis Job jika belum dapat disimpulkan otomatis */
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** Alokasi nominal Job ke setiap termin; wajib dikirim DPM utama pada mode mapping Job–Termin */
  termin_alokasi_list?: JobTerminAllocationInputDto[];
  /** Rincian RO yang otomatis mengikuti DPM pemilik Job */
  ro_list?: DpmRoAllocationInputDto[];
}

export interface SaveProyekUnitAllocationDto {
  /** Diisi Superadmin saat menginput alokasi atas nama DPM */
  unit_kerja_id?: string;
  /** DPM kolaborator yang ditambahkan oleh DPM utama proyek */
  unit_kolaborasi_ids?: string[];
  /** Data kontrak dan nilai proyek yang diisi oleh DPM utama */
  informasi_proyek?: DpmProjectInfoDto;
  job_list: UnitJobAllocationDto[];
}

export interface SubmitDpmAllocationsDto {
  /**
   * Direct Cost yang dihitung dari pilihan di form proyek; harus sama dengan total plafon seluruh RO
   * @example 750000000
   */
  total_direct_cost?: number;
}

export interface ProyekValidationDto {
  /**
   * True untuk setujui, false untuk tolak
   * @example true
   */
  disetujui: boolean;
  /**
   * True untuk mengembalikan pengajuan agar diperbaiki, bukan menolak
   * @example false
   */
  minta_revisi?: boolean;
  /** @example "Dokumen sudah sesuai" */
  catatan?: string;
}

export interface CreateActiveRevisionNewRoDto {
  /**
   * Isi untuk Job yang sudah ada di proyek.
   * @format uuid
   */
  job_proyek_id?: string;
  /** client_key dari Job baru yang didefinisikan pada paket revisi. */
  job_revisi_key?: string;
  /** @format uuid */
  mak_id: string;
  /** @min 1 */
  plafon_diajukan: number;
}

export interface CreateActiveRevisionJobDto {
  /** @maxLength 80 */
  client_key: string;
  /**
   * Kosongkan jika ini Job baru.
   * @format uuid
   */
  job_proyek_id?: string;
  /** @format uuid */
  unit_pemilik_id: string;
  /** @maxLength 200 */
  nama_job: string;
  kategori_job:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  ada_sampel?: object | null;
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** @min 1 */
  nilai_alokasi: number;
}

export interface CreateActiveRoRevisionDto {
  /**
   * Nilai kontrak baru. Alokasi seluruh Job setelah revisi harus sama dengan nilai ini.
   * @min 1
   */
  nilai_kontrak_baru?: number;
  /** @maxItems 100 */
  ro_ids?: string[];
  /** @maxItems 50 */
  ro_baru?: CreateActiveRevisionNewRoDto[];
  /** @maxItems 100 */
  job_perubahan?: CreateActiveRevisionJobDto[];
  /** Tanggal kontrak baru. Hanya boleh lebih akhir dari tanggal aktif. */
  berakhir_kontrak_baru?: string;
  /**
   * @minLength 10
   * @maxLength 1000
   */
  alasan: string;
}

export interface ReviewActiveRoRevisionDto {
  disetujui: boolean;
  /** @maxLength 1000 */
  catatan?: string;
}

export interface SubmitActiveRoRevisionRoDto {
  /**
   * Nilai 0 hanya jika nonaktifkan=true dan RO belum memiliki transaksi.
   * @min 0
   * @example 125000000
   */
  plafon_baru: number;
  /** Tandai RO untuk dinonaktifkan; hanya diperbolehkan bila belum ada ledger, realisasi, atau reservasi aktif. */
  nonaktifkan?: boolean;
}

export interface SubmitActiveRevisionJobDto {
  /** @maxLength 200 */
  nama_job: string;
  kategori_job:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  ada_sampel?: object | null;
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** @min 1 */
  nilai_alokasi: number;
}

export type UploadJobEvidenceDto = object;

export type ReviewJobEvidenceDto = object;

export type ReviewCalibrationCertificateDto = object;

export interface RoBalanceDto {
  pagu_disetujui: number;
  realisasi: number;
  komitmen_aktif: number;
  sisa_dapat_direservasi: number;
  penerimaan_kas: number;
  posisi_kas: number;
  saldo_talangan: number;
  persentase_pagu: number;
  status_pagu: string;
}

export interface RoItemDto {
  id: string;
  kode_ro: string;
  nama_ro: string;
  tahun_fiscal: number;
  total_plafon: number;
  total_terpakai?: number;
  sisa_saldo?: number;
  balance?: RoBalanceDto;
  status_pencairan?: "BELUM_CAIR" | "SEBAGIAN_CAIR" | "CAIR";
  termin_cair_count?: number;
  termin_sebagian_count?: number;
  termin_total_count?: number;
  id_proyek?: object | null;
  nama_proyek?: object | null;
  nama_kontrak?: object | null;
  id_unit_koordinator?: object | null;
  nama_unit_koordinator?: object | null;
  /** Pengguna memiliki akses ke detail keuangan RO ini */
  can_access_detail?: boolean;
  id_mak?: object | null;
  mak_id?: object | null;
  kode_mak?: object | null;
  nama_mak?: object | null;
  tipe_akun_mak?: object | null;
  parent_ro_id?: object | null;
  ro_asal_id?: object | null;
  no_kontrak?: object | null;
  nomor_job?: object | null;
  job_proyek_id?: object | null;
  nama_job?: object | null;
  kategori_job?:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE"
    | null;
  job_proyek?: object | null;
  /** Jumlah RO proyek yang memakai nomor Job sama */
  jumlah_ro_split_nomor_job?: number;
  unit_kolaborasi?: object[];
  pj?: object | null;
  file_rab?: object | null;
  status_ro?: string;
  /** Jumlah revisi RO aktif yang telah diterapkan */
  revisi_ke?: number;
  /** Tanggal mulai kontrak proyek yang menaungi RO */
  mulai_kontrak?: object | null;
  /** Tanggal akhir kontrak proyek yang menaungi RO */
  berakhir_kontrak?: object | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface RoTransaksiItemDto {
  id: string;
  ro_id: string;
  nama_kegiatan: string;
  no_kuitansi?: object | null;
  /** @format date-time */
  tanggal: string;
  debit: number;
  kredit: number;
  keterangan?: object | null;
  /** @format date-time */
  created_at: string;
}

export interface RoDetailDto {
  id: string;
  kode_ro: string;
  nama_ro: string;
  tahun_fiscal: number;
  total_plafon: number;
  total_terpakai?: number;
  sisa_saldo?: number;
  /** Ringkasan hak belanja dan posisi kas RO */
  balance?: RoBalanceDto;
  status_pencairan?: "BELUM_CAIR" | "SEBAGIAN_CAIR" | "CAIR";
  termin_cair_count?: number;
  termin_sebagian_count?: number;
  termin_total_count?: number;
  id_proyek?: object | null;
  nama_proyek?: object | null;
  nama_kontrak?: object | null;
  id_unit_koordinator?: object | null;
  nama_unit_koordinator?: object | null;
  /** Pengguna memiliki akses ke detail keuangan RO ini */
  can_access_detail?: boolean;
  id_mak?: object | null;
  mak_id?: object | null;
  kode_mak?: object | null;
  nama_mak?: object | null;
  tipe_akun_mak?: object | null;
  parent_ro_id?: object | null;
  ro_asal_id?: object | null;
  no_kontrak?: object | null;
  nomor_job?: object | null;
  job_proyek_id?: object | null;
  nama_job?: object | null;
  kategori_job?:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE"
    | null;
  job_proyek?: object | null;
  /** Jumlah RO proyek yang memakai nomor Job sama */
  jumlah_ro_split_nomor_job?: number;
  unit_kolaborasi?: object[];
  pj?: object | null;
  file_rab?: object | null;
  status_ro?: string;
  /** Jumlah revisi RO aktif yang telah diterapkan */
  revisi_ke?: number;
  /** Tanggal mulai kontrak proyek yang menaungi RO */
  mulai_kontrak?: object | null;
  /** Tanggal akhir kontrak proyek yang menaungi RO */
  berakhir_kontrak?: object | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
  transaksi_list: RoTransaksiItemDto[];
  total_debit: number;
  total_kredit: number;
  saldo_ledger: number;
}

export interface CreateRoDto {
  /** ID Master MAK */
  id_mak: string;
  /** ID proyek sumber RO */
  id_proyek: string;
  /** ID unit koordinator pemilik RO */
  id_unit_koordinator: string;
  /** @example 2026 */
  tahun_fiscal: number;
  /**
   * Total plafon Rupiah (integer)
   * @example 500000000
   */
  total_plafon: number;
  /** Gunakan Job yang sudah ada pada proyek ini untuk menambah alokasi RO split */
  job_proyek_id?: string;
  /**
   * Wajib diisi jika RO membuat Job baru
   * @example "Pengujian Rheology"
   */
  nama_job?: string;
  /** Wajib diisi jika RO membuat Job baru */
  kategori_job?:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  /** Jawaban penggunaan sampel bila kategori Job meminta informasi ini */
  ada_sampel?: boolean | null;
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** ID reservasi nomor Job otomatis untuk Job baru */
  nomor_job_reservasi_id?: string;
  /** @example "KONTRAK/2026/001" */
  no_kontrak?: string;
  /** Unit kerja lain yang terlibat pada RO ini */
  unit_kolaborasi_ids?: string[];
  /** @example "Budi Santoso" */
  pj?: string;
  /** @default "AKTIF" */
  status_ro?: "AKTIF" | "NONAKTIF" | "SELESAI";
}

export interface UpdateRoDto {
  /** ID Master MAK */
  id_mak?: string;
  total_plafon?: number;
  no_kontrak?: string;
  /** Unit kerja lain yang terlibat pada RO ini */
  unit_kolaborasi_ids?: string[];
  pj?: string;
  status_ro?: "AKTIF" | "NONAKTIF" | "SELESAI";
}

export interface CreateRoTransaksiDto {
  /** @example "Beli ATK" */
  nama_kegiatan: string;
  /** @example "KWT-001" */
  no_kuitansi?: string;
  /** @example "2026-01-15" */
  tanggal: string;
  /** @example 1500000 */
  debit?: number;
  /** @example 10000000 */
  kredit?: number;
  keterangan?: string;
}

export interface UpdateRoTransaksiDto {
  nama_kegiatan?: string;
  no_kuitansi?: string;
  tanggal?: string;
  debit?: number;
  kredit?: number;
  keterangan?: string;
}

export interface DanaOperasionalItemDto {
  id: string;
  tahun_fiscal: number;
  total_plafon: number;
  total_terpakai?: number;
  sisa_saldo?: number;
  id_unit_koordinator?: object | null;
  nama_unit_koordinator?: object | null;
  kategori_kamar?:
    | "P1_PNS_NON_PNS"
    | "P2_KP3"
    | "OPS_KANTOR"
    | "OPS_KP3"
    | "MULOS_SPI"
    | "LAINNYA";
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface CreateDanaOperasionalDto {
  /** ID unit koordinator pemilik dana operasional */
  id_unit_koordinator: string;
  /** @example 2026 */
  tahun_fiscal: number;
  /**
   * Total plafon dana operasional Rupiah (integer)
   * @example 200000000
   */
  total_plafon: number;
  /**
   * Kategori kamar wallet
   * @example "LAINNYA"
   */
  kategori_kamar?:
    | "P1_PNS_NON_PNS"
    | "P2_KP3"
    | "OPS_KANTOR"
    | "OPS_KP3"
    | "MULOS_SPI"
    | "LAINNYA";
}

export interface UpdateDanaOperasionalDto {
  /**
   * Total plafon baru Rupiah (integer)
   * @example 250000000
   */
  total_plafon?: number;
}

export interface CreateDanaTransaksiDto {
  /** @example "Beli ATK" */
  nama_kegiatan: string;
  /** @example "KWT-001" */
  no_kuitansi?: string;
  /** @example "2026-01-15" */
  tanggal: string;
  /** @example 1500000 */
  debit?: number;
  /** @example 10000000 */
  kredit?: number;
  keterangan?: string;
}

export interface UpdateDanaTransaksiDto {
  nama_kegiatan?: string;
  no_kuitansi?: string;
  tanggal?: string;
  debit?: number;
  kredit?: number;
  keterangan?: string;
}

export interface UserItemDto {
  id: string;
  email: string;
  nama: string;
  role: string;
  nama_role?: object | null;
  /** @example ["SUPERADMIN","KEU_PENGUJI"] */
  roles: any[][];
  roles_detail?: any[][];
  id_unit_kerja?: object | null;
  nama_unit_kerja?: object | null;
  status: string;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface CreateUserDto {
  /** @example "koordinator.sdm@lemigas.esdm.go.id" */
  email: string;
  /** @example "Koordinator SDM" */
  nama: string;
  /**
   * @minLength 6
   * @example "password123"
   */
  password: string;
  /** @example "KOORDINATOR" */
  role:
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT_CS"
    | "PILT_MANAGER_OPERASIONAL"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_PENGUJI"
    | "KEU_SUBKOOR"
    | "KEU_KASUBAG"
    | "KEPALA_BAGIAN_UMUM"
    | "RO_VERIFIKATOR_TEKNIS"
    | "PIMPINAN"
    | "SPI";
  /** Role tambahan selain role default */
  roles?: (
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT_CS"
    | "PILT_MANAGER_OPERASIONAL"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_PENGUJI"
    | "KEU_SUBKOOR"
    | "KEU_KASUBAG"
    | "KEPALA_BAGIAN_UMUM"
    | "RO_VERIFIKATOR_TEKNIS"
    | "PIMPINAN"
    | "SPI"
  )[];
  /** Unit kerja (koordinator unit aktif) */
  id_unit_kerja?: string;
  /** @default "AKTIF" */
  status?: "AKTIF" | "NONAKTIF";
}

export interface UpdateUserDto {
  nama?: string;
  /** @minLength 6 */
  password?: string;
  /** Role default */
  role?:
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT_CS"
    | "PILT_MANAGER_OPERASIONAL"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_PENGUJI"
    | "KEU_SUBKOOR"
    | "KEU_KASUBAG"
    | "KEPALA_BAGIAN_UMUM"
    | "RO_VERIFIKATOR_TEKNIS"
    | "PIMPINAN"
    | "SPI";
  /** Daftar role (termasuk default). Jika diisi, akan sync UserRole */
  roles?: (
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT_CS"
    | "PILT_MANAGER_OPERASIONAL"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_PENGUJI"
    | "KEU_SUBKOOR"
    | "KEU_KASUBAG"
    | "KEPALA_BAGIAN_UMUM"
    | "RO_VERIFIKATOR_TEKNIS"
    | "PIMPINAN"
    | "SPI"
  )[];
  id_unit_kerja?: string;
  status?: "AKTIF" | "NONAKTIF";
}

export type DistributeMarginDto = object;

export type DistribusiMarginSimpleDto = object;

export interface UpdatePengaturanMarginDto {
  /** @example "P1 PNS & Non PNS" */
  nama_kamar?: string;
  /**
   * Persentase 0-100
   * @example 48
   */
  persentase?: number;
  /** Unit koordinator pemilik wallet */
  unit_kerja_id?: string;
}

export interface CreateMasterMakDto {
  /**
   * Kode MAK angka
   * @example "525111"
   */
  kode_mak: string;
  /** @example "Belanja Gaji dan Tunjangan" */
  nama_mak: string;
  /** @example "BELANJA" */
  tipe_akun: "BELANJA" | "PENDAPATAN";
}

export interface UpdateMasterMakDto {
  /** @example "525111" */
  kode_mak?: string;
  /** @example "Belanja Gaji dan Tunjangan" */
  nama_mak?: string;
  tipe_akun?: "BELANJA" | "PENDAPATAN";
  /** @example true */
  status_aktif?: boolean;
}

export interface CreatePengajuanBelanjaDto {
  ro_id: string;
  /** @example "Pembelian bahan pengujian" */
  nama_kegiatan: string;
  /** @example "KWT-001" */
  no_kuitansi?: string;
  /** @example "2026-10-26" */
  tanggal: string;
  /** @example 1500000 */
  jumlah: number;
  /** @default "BELANJA_LANGSUNG" */
  jenis?: "BELANJA_LANGSUNG" | "PANJAR_PERJALANAN";
  /** Referensi permintaan PBJ untuk pencairan belanja langsung. */
  permintaan_pbj_id?: string;
  keterangan?: string;
}

export interface ReviewPengajuanBelanjaDto {
  disetujui: boolean;
  catatan?: string;
}

export interface ReviewPanjarDto {
  disetujui: boolean;
  catatan?: string;
}

export interface PermintaanPbjItemDto {
  /** @example "Pengadaan bahan kimia pengujian" */
  uraian: string;
  spesifikasi?: string;
  /** @example 2 */
  kuantitas: number;
  /** @example "Paket" */
  satuan: string;
  /** @example 1500000 */
  harga_satuan: number;
}

export interface CreatePermintaanPbjDto {
  ro_id: string;
  jenis: "BARANG" | "JASA";
  /** @example "Pengadaan bahan pengujian" */
  nama_kebutuhan: string;
  /** @example "2026-12-08" */
  tanggal: string;
  item_list: PermintaanPbjItemDto[];
  catatan?: string;
  status?: "TERCATAT" | "PROSES_PENGADAAN" | "SPK_TERSEDIA" | "SELESAI";
  nomor_ppb_ppj?: string;
  sistem_pengadaan?: string;
  external_id?: string;
  nomor_spk?: string;
  /** @example "2026-12-08" */
  tanggal_spk?: string;
  nama_penyedia?: string;
}

export interface UpdatePermintaanPbjDto {
  status?:
    | "TERCATAT"
    | "PROSES_PENGADAAN"
    | "SPK_TERSEDIA"
    | "SELESAI"
    | "DIBATALKAN";
  nomor_ppb_ppj?: string;
  sistem_pengadaan?: string;
  external_id?: string;
  nomor_spk?: string;
  /** @example "2026-12-08" */
  tanggal_spk?: string;
  nilai_spk?: number;
  nama_penyedia?: string;
  catatan?: string;
}

export interface InvoiceJobAllocationInputDto {
  /** Job dalam proyek yang ditagih */
  job_proyek_id: string;
  /**
   * Nilai netto yang dialokasikan ke Job ini
   * @example 60000000
   */
  nilai_netto: number;
}

export interface CreateInvoiceDto {
  jenis: "PROYEK" | "RETAIL";
  termin_id?: string;
  retail_job_id?: string;
  /** Nilai netto yang ditagihkan dari satu atau beberapa Job pada termin proyek. */
  job_allocations?: InvoiceJobAllocationInputDto[];
  /**
   * Nomor invoice resmi JLTv2. Bila kosong, sistem membuatnya otomatis.
   * @example "INV/2026/11/0002"
   */
  nomor_invoice?: string;
  /**
   * Kode program yang dicatat sebagai metadata invoice.
   * @example "5.09"
   */
  kode_program?: string;
  /** @example "202600002" */
  no_kwitansi?: string;
  /**
   * Tarif PPN (%) untuk perhitungan DPP nilai lain 11/12.
   * @default 12
   * @example 12
   */
  tarif_ppn?: number;
  /** @example "2026-10-26" */
  tanggal_terbit: string;
  /** @example "2026-11-25" */
  tanggal_jatuh_tempo?: string;
}

export interface AlokasiPenerimaanInputDto {
  /** RO / kode program tujuan alokasi */
  ro_id?: string;
  /** MAK / MAP penerimaan (tipe PENDAPATAN) */
  mak_id?: string;
  /** @example "5.07.11.4.99" */
  kode_program?: string;
  /** Nominal netto yang dialokasikan */
  nominal: number;
  keterangan?: string;
}

export interface BayarInvoiceDto {
  mutasi_bank_id: string;
  nominal: number;
  /** Nominal valas bruto yang diterima, wajib untuk invoice USD. */
  nominal_valas?: number;
  /** Kurs realisasi IDR per satu unit valas saat penerimaan invoice USD. */
  kurs_realisasi?: number;
  /** Izinkan selisih kurang bayar ditanggung sebagai nilai_kurang_bayar invoice (mis. potongan PPN / biaya administrasi Rp 2.900). */
  izinkan_selisih?: object;
  /** Alokasi manual untuk invoice retail atau invoice proyek lama tanpa alokasi Job. Invoice proyek dengan alokasi Job selalu dibagi otomatis mengikuti sisa tagihan Job. */
  alokasi?: AlokasiPenerimaanInputDto[];
  catatan?: string;
}

export interface PostingBatchInvoiceDto {
  /**
   * Nomor bukti posting lunas dari sistem akuntansi (JLT/GLT). Bila kosong sistem membuat nomor internal otomatis.
   * @example "JLT/2026/11/000123"
   */
  no_posting?: string;
  /**
   * Tanggal posting. Default: hari ini.
   * @example "2026-11-19"
   */
  tanggal_posting?: string;
  catatan?: string;
  /** Daftar id invoice yang akan diposting lunas. */
  invoice_ids: string[];
}

export interface PostingInvoiceDto {
  /**
   * Nomor bukti posting lunas dari sistem akuntansi (JLT/GLT). Bila kosong sistem membuat nomor internal otomatis.
   * @example "JLT/2026/11/000123"
   */
  no_posting?: string;
  /**
   * Tanggal posting. Default: hari ini.
   * @example "2026-11-19"
   */
  tanggal_posting?: string;
  catatan?: string;
}

export interface SelesaikanSelisihInvoiceDto {
  jenis: "KURANG" | "LEBIH";
  /** Nominal yang diselesaikan. Default: seluruh selisih tercatat. */
  nominal?: number;
  /** @example "Kurang bayar Rp 2.900 tidak ditagih sesuai surat pernyataan." */
  alasan: string;
  /** @example "SP/001/KEU/2026" */
  nomor_bukti?: string;
}

export interface BatalkanInvoiceDto {
  /** @example "Salah input nominal invoice" */
  alasan_pembatalan: string;
}

export interface InvoiceRequestJobInputDto {
  /** Job yang akan ditagihkan */
  job_proyek_id: string;
}

export interface SubmitInvoiceRequestDto {
  /** Proyek sumber tagihan */
  proyek_id: string;
  /** Termin kontrak yang dikurangi oleh invoice ini */
  termin_id: string;
  /** Daftar Job untuk dibagi rata sampai menghabiskan sisa termin; nominal dihitung server. */
  job_list: InvoiceRequestJobInputDto[];
  catatan_pemohon?: string;
}

export interface InvoiceCorrectionBodyDto {
  /** @example "Mohon perbaiki data penerima." */
  catatan_billing: string;
}

export interface InvoiceProformaDto {
  /**
   * Kurs pajak ke IDR; wajib bila kontrak USD.
   * @example 15800
   */
  kurs_pajak?: number;
  /** @example "2026-12-02" */
  tanggal_kurs_pajak?: string;
  /**
   * @default 12
   * @example 12
   */
  tarif_ppn?: number;
  catatan_billing?: string;
}

export interface IssueRequestedInvoiceDto {
  /** @example "2026-12-02" */
  tanggal_terbit: string;
  /** @example "2027-01-01" */
  tanggal_jatuh_tempo?: string;
  /** @example "5.09" */
  kode_program?: string;
  /** @default "TERMIN" */
  skema_pembayaran?: "LUNAS" | "TERMIN";
}

export interface SubmitRetailInvoiceRequestDto {
  /** Catatan PJU Admin untuk Billing. */
  catatan_pemohon?: string;
}

export interface InvoiceRequestCorrectionDto {
  /** @example "Mohon perbaiki nama penerima invoice." */
  catatan_billing: string;
}

export interface BuatSuratPiutangDto {
  /** Satu konsep surat dibuat per invoice */
  invoice_ids: string[];
  /** @example "2026-12-08" */
  tanggal_surat?: string;
}

export interface TerbitkanSuratPiutangDto {
  /** Nomor surat resmi, bila sudah ditetapkan */
  nomor_surat?: string;
  catatan?: string;
}

export interface CreateRetailJobItemDto {
  nama_layanan: string;
  /** ID perconto/sampel sesuai tanda terima. */
  id_sampel?: string;
  parameter_uji?: string;
  metode_uji?: string;
  /** @default "Sampel" */
  satuan?: "Sampel" | "Botol" | "Buah" | "mg" | "Gram" | "kg" | "mL" | "Liter";
  /** @example 1 */
  jumlah: number;
  /**
   * Tarif per rincian bila dicatat. Nilai tagihan utama disimpan pada nilai layanan order.
   * @example 0
   */
  tarif?: number;
  catatan?: string;
}

export interface CreateRetailJobDto {
  /** Reservasi nomor order bersama untuk inisiasi Retail/Proyek. */
  nomor_order_reservasi_id?: string;
  unit_pelaksana_id: string;
  client_id: string;
  kategori_job:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  /** Keluaran Job bila tidak dapat ditentukan otomatis */
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  nomor_surat_permohonan?: string;
  /** Jawaban sampel hanya diisi untuk jenis pekerjaan yang relevan. Keluaran laporan ditentukan dari jenis pekerjaan dan aturan yang diketahui. */
  ada_sampel?: object;
  /**
   * Kolom kompatibilitas untuk data lama; penerimaan baru dicatat PILT setelah sampel tiba.
   * @example "TT/2026/001"
   */
  nomor_tanda_terima_perconto?: string;
  /** @example "2026-10-30" */
  tanggal_perconto_diterima?: string;
  /** @example "2026-10-30" */
  tanggal_permohonan: string;
  /** @example 250000 */
  nilai_layanan: number;
  /** Keterangan layanan atau sampel yang diuji. */
  detail_perconto?: string;
  /** Daftar sampel dan pengujian yang diterima. */
  rincian_layanan?: CreateRetailJobItemDto[];
}

export interface UpdateRetailJobDto {
  kategori_job?:
    | "STUDI"
    | "KALIBRASI"
    | "LABORATORIUM"
    | "TENAGA_AHLI"
    | "SPECIAL_CASE";
  jenis_bukti_hasil?:
    | "LHU"
    | "LHS"
    | "SERTIFIKAT_KALIBRASI"
    | "LAPORAN_TENAGA_AHLI"
    | "DOKUMEN_HASIL"
    | null;
  /** Jalur hasil pengujian; tidak dapat diubah setelah laporan diajukan. */
  ada_sampel?: object;
  nama_pelanggan?: string;
  alamat_pelanggan?: string;
  npwp_pelanggan?: string;
  nomor_surat_permohonan?: string;
  tanggal_permohonan?: string;
  nomor_tanda_terima_perconto?: string;
  detail_perconto?: string;
  tanggal_perconto_diterima?: string;
  nilai_layanan?: number;
  status?:
    | "PERMOHONAN_DITERIMA"
    | "PERCONTO_DITERIMA"
    | "PENGUJIAN"
    | "SELESAI"
    | "DIBATALKAN";
  catatan_unit?: string;
}

export interface ReserveRetailContractIdDto {
  /** @example "2026-12-15" */
  tanggal_kontrak: string;
}

export interface CreateRetailContractDto {
  /** Job Retail dengan KJL yang sudah disetujui Ketua Kelompok. */
  retail_job_id: string;
  /** ID arsip Retail yang sudah direservasi oleh sistem untuk ditampilkan di form. */
  id_kontrak_reservasi_id?: string;
  /** Nomor kontrak dari sequence bersama Proyek dan Retail. */
  no_kontrak_reservasi_id?: string;
  jenis_kontrak: "KONTRAK" | "SO" | "WO" | "PO" | "LAIN_LAIN";
  nama_kontrak: string;
  /** Pihak atau bagian penagihan yang dicantumkan pada kontrak. */
  bagian_penagihan?: string;
  /** Nomor kontrak sesuai dokumen kontrak yang akan dicetak. */
  nomor_kontrak: string;
  /** @example "2026-12-11" */
  tanggal_kontrak: string;
  /** @example "2026-12-11" */
  mulai_kontrak: string;
  /** @example "2027-01-10" */
  berakhir_kontrak: string;
  /** @default "IDR" */
  mata_uang_kontrak: "IDR" | "USD";
  /**
   * Kurs tetap IDR per USD. Wajib untuk kontrak USD.
   * @example 15800
   */
  kurs_kontrak?: number;
  /** ID kontrak induk/payung dari klien yang sama. */
  kontrak_induk_id?: string;
}

export interface SaveRetailContractDto {
  /** @default "KONTRAK" */
  jenis_kontrak?: "KONTRAK" | "SO" | "WO" | "PO" | "LAIN_LAIN";
  /** Nama kontrak yang ditampilkan pada daftar dan dokumen. */
  nama_kontrak?: string;
  /** Pihak atau bagian penagihan yang dicantumkan pada kontrak. */
  bagian_penagihan?: string;
  /** Nomor kontrak sesuai dokumen kontrak yang akan dicetak. */
  nomor_kontrak: string;
  /** @example "2026-12-11" */
  tanggal_kontrak: string;
  /** @example "2026-12-11" */
  mulai_kontrak: string;
  /** @example "2027-01-10" */
  berakhir_kontrak: string;
  /** @default "IDR" */
  mata_uang_kontrak: "IDR" | "USD";
  /**
   * Kurs tetap IDR per USD. Wajib untuk kontrak USD.
   * @example 15800
   */
  kurs_kontrak?: number;
  /** ID kontrak induk/payung dari klien yang sama. */
  kontrak_induk_id?: string;
}

export interface RetailQuoteItemDto {
  tarif_retail_id: string;
  /** Metode uji/analisis dari master yang dipilih Pemtek pada rincian penawaran. */
  metode_uji_id?: string;
  /** Rentang ukur yang dipilih Pemtek untuk layanan kalibrasi. */
  kalibrasi_rentang_ukur?: string[];
  /** Peralatan standar yang dipilih Pemtek untuk layanan kalibrasi. */
  kalibrasi_peralatan_standar?: string[];
  /** Acuan metode kalibrasi yang dipilih Pemtek. */
  kalibrasi_acuan_metode?: string[];
  /** Analis rencana pelaksana yang dipilih Pemtek pada rincian KJL. */
  analis_ids?: string[];
  /** @example 1 */
  jumlah: number;
  /** Wajib diisi jika tarif master memiliki rentang harga. */
  tarif_disepakati?: number;
  id_sampel?: string;
  catatan?: string;
}

export interface SubmitRetailQuoteDto {
  rincian: RetailQuoteItemDto[];
}

export interface RetailServiceItemDto {
  tarif_retail_id: string;
  /** @example 1 */
  jumlah: number;
  /** Wajib diisi jika tarif master memiliki rentang harga. */
  tarif_disepakati?: number;
  catatan?: string;
}

export interface SubmitRetailServicesDto {
  rincian: RetailServiceItemDto[];
}

export interface ReviewRetailQuoteDto {
  keputusan: "DISETUJUI" | "PERLU_PERBAIKAN" | "DITOLAK" | "SUBKONTRAK";
  catatan?: string;
  /** Nama pekerjaan/KJL yang ditetapkan Ketua Kelompok saat menyetujui penawaran. */
  nama_pekerjaan?: string;
  /** Diskon nominal dalam Rupiah yang dipotong dari total penawaran. */
  diskon_nominal?: number;
}

export interface RefundRetailAdvanceDto {
  alasan: string;
}

export interface VerifyRefundRetailAdvanceDto {
  catatan?: string;
}

export interface RetailRoLineDto {
  /** MAK yang menjadi pos belanja pada RO. */
  mak_id: string;
  /**
   * Pagu biaya internal untuk MAK ini dalam Rupiah.
   * @example 12500000
   */
  nilai_rencana: number;
}

export interface RetailDpmAllocationDto {
  /** Unit DPM pelaksana untuk pekerjaan ini. */
  unit_kerja_id: string;
  /** Nama pekerjaan yang dibagi dari kontrak. */
  nama_job: string;
  /** @default "BU" */
  program: "BU";
  /** @example "2026-12-16" */
  tanggal_mulai?: string;
  /** @example "2026-12-18" */
  tanggal_selesai?: string;
  /**
   * Bagian nilai layanan netto yang ditugaskan ke DPM ini.
   * @example 25000000
   */
  nilai_alokasi: number;
  /** ID rincian analisis/pengujian KJL yang ditangani Job ini. */
  retail_job_item_ids?: string[];
  /** Rencana MAK/RO yang diisi langsung oleh DPM pemilik Job saat pembagian disimpan. */
  ro_list?: RetailRoLineDto[];
  /** Pemetaan ID rincian KJL ke ID perconto yang sudah diterima. */
  sample_mapping?: string[];
}

export interface SaveRetailRoPlanDto {
  /** Pembagian habis nilai kontrak ke satu atau beberapa Job retail; setiap Job mempunyai DPM, program, dan rencana biaya RO sendiri. */
  alokasi_dpm: RetailDpmAllocationDto[];
}

export interface SaveRetailAllocationRoDto {
  /** Opsional: MAK dan pagu RO yang disusun DPM untuk Job Retail yang telah dibentuk. */
  ro_list: RetailRoLineDto[];
}

export interface ReviewRetailRoPlanDto {
  /** Setujui rencana RO atau kembalikan kepada DPM untuk diperbaiki. */
  disetujui: boolean;
  /** True untuk meminta revisi; false bersama disetujui=false berarti menolak pengajuan. */
  minta_revisi?: boolean;
  /** Wajib diisi bila rencana dikembalikan untuk perbaikan. */
  catatan?: string;
}

export interface CreateRetailExpenseDto {
  nama_kegiatan: string;
  no_kuitansi?: string;
  tanggal: string;
  /** @example 350000 */
  jumlah: number;
  keterangan?: string;
}

export interface ReviewRetailExpenseDto {
  disetujui: boolean;
  catatan?: string;
}

export interface CreateBukuKasDto {
  /** @example "2025-02-01" */
  tanggal: string;
  /** @example "P 2025000368" */
  no_slip?: string;
  /** @example "PT Contoh Jaya" */
  penerima?: string;
  /** @example "Pembayaran tagihan listrik gedung" */
  uraian: string;
  /** @example "Bulan Februari 2025" */
  keterangan?: string;
  /**
   * Penerimaan (kas masuk)
   * @example 0
   */
  debit?: number;
  /**
   * Pengeluaran (kas keluar)
   * @example 1500000
   */
  kredit?: number;
  /**
   * Satu transaksi boleh tampil di beberapa buku
   * @example ["KAS_UMUM","BANK"]
   */
  buku: ("KAS_UMUM" | "BANK" | "PANJAR" | "PAJAK")[];
  /**
   * Pungutan PPN (buku pajak)
   * @example 150000
   */
  pajak_ppn?: number;
  /** @example 0 */
  pajak_pph_21?: number;
  /** @example 0 */
  pajak_pph_22?: number;
  /** @example 0 */
  pajak_pph_23?: number;
  /** @example 0 */
  pajak_pph_4?: number;
  /** Kaitkan ke transaksi dana operasional */
  dana_transaksi_id?: string;
  /** Kaitkan ke transaksi RO */
  ro_transaksi_id?: string;
  /** @example "/uploads/dokumen/bukti.pdf" */
  dokumen_file?: string;
}

export interface UpdateBukuKasDto {
  /** @example "2025-02-01" */
  tanggal?: string;
  no_slip?: string;
  penerima?: string;
  uraian?: string;
  keterangan?: string;
  debit?: number;
  kredit?: number;
  buku?: ("KAS_UMUM" | "BANK" | "PANJAR" | "PAJAK")[];
  pajak_ppn?: number;
  pajak_pph_21?: number;
  pajak_pph_22?: number;
  pajak_pph_23?: number;
  pajak_pph_4?: number;
  dokumen_file?: string;
}

export interface SaldoAwalItemDto {
  /** @example "KAS_UMUM" */
  buku: "KAS_UMUM" | "BANK" | "PANJAR" | "PAJAK";
  /** @example 1918348208 */
  nominal: number;
}

export interface SetSaldoAwalBukuKasDto {
  /** @example 2025 */
  tahun_fiscal: number;
  items: SaldoAwalItemDto[];
}

export interface TarikBukuKasDto {
  /** @example 2025 */
  tahun_fiscal: number;
  /**
   * Kosong berarti seluruh tahun
   * @example 2
   */
  bulan?: number;
}

export interface CreateMasterClientDto {
  /** @example "PT Contoh Migas Indonesia" */
  nama: string;
  /** @example "01.234.567.8-901.000" */
  npwp?: string;
  /** @example "Jl. Contoh No. 1, Jakarta" */
  alamat?: string;
  tipe_pelanggan?:
    | "PERORANGAN"
    | "PERUSAHAAN_LUAR_NEGERI"
    | "PERUSAHAAN_DALAM_NEGERI"
    | "INSTANSI_PEMERINTAHAN_KESDM"
    | "INSTANSI_PEMERINTAHAN_LUAR_KESDM";
  /** @example "Jl. NPWP No. 1, Jakarta" */
  alamat_npwp?: string;
  /** @example "Jl. Tagihan No. 1, Jakarta" */
  alamat_penagihan?: string;
  /** @example "Budi Santoso" */
  contact_person?: string;
  /** @example "021-123456" */
  telepon?: string;
  /** @example "021-123457" */
  fax?: string;
}

export interface UpdateMasterClientDto {
  /** @example "PT Contoh Migas Indonesia" */
  nama?: string;
  /** @example "01.234.567.8-901.000" */
  npwp?: object | null;
  /** @example "Jl. Contoh No. 1, Jakarta" */
  alamat?: object | null;
  tipe_pelanggan?:
    | "PERORANGAN"
    | "PERUSAHAAN_LUAR_NEGERI"
    | "PERUSAHAAN_DALAM_NEGERI"
    | "INSTANSI_PEMERINTAHAN_KESDM"
    | "INSTANSI_PEMERINTAHAN_LUAR_KESDM"
    | null;
  alamat_npwp?: object | null;
  alamat_penagihan?: object | null;
  contact_person?: object | null;
  telepon?: object | null;
  fax?: object | null;
  /**
   * Aktifkan atau nonaktifkan klien
   * @example true
   */
  status_aktif?: boolean;
}

export type TerimaPercontoDto = object;

export type SerahTerimaPercontoLabDto = object;

export type SimpanRencanaAlokasiPercontoDto = object;

export type KonfirmasiPercontoLabDto = object;

export type DistribusiPercontoDto = object;

export type BuatTugasPengujianDto = object;

export type PersiapanJobRetailLabDto = object;

export type TarikTugasPengujianDto = object;

export type ReviewTugasPengujianDto = object;

export type ProyekRoReviewDto = object;

export type Object = object;

export interface KatalogLayananNodeDto {
  /** @example "JASA BLENDING" */
  nama: string;
  jenis: "KELOMPOK" | "LAYANAN";
  parent_id?: object | null;
}

export interface UpdateKatalogLayananNodeDto {
  nama?: string;
  status_aktif?: boolean;
}

export interface MasterPengujianDto {
  jenis:
    | "KELOMPOK"
    | "LABORATORIUM"
    | "PERCONTO"
    | "METODE_UJI"
    | "TARIF"
    | "PP_TARIF"
    | "MAPPING_PENGUJIAN";
  kode?: string;
  nama?: string;
  sifat?: string;
  jenis_perconto?: "PERCONTO" | "ALAT";
  tahun_periode?: number;
  status?: "DRAFT" | "NONAKTIF" | "AKTIF";
  unit_kerja_id?: object;
  kelompok_id?: object;
  deskripsi?: string;
  satuan?: string;
  kategori?: string;
  parameter_uji?: string;
  metode_uji?: string;
  metode_uji_id?: object;
  pp_tarif_id?: object;
  perconto_id?: object;
  tarif_retail_id?: object;
  tarif?: number;
  harga_min?: object;
  harga_max?: object;
  waktu?: object;
  waktu_deskripsi?: object;
  waktu_min_hari?: object;
  waktu_max_hari?: object;
  tahun_berlaku?: number;
  dokumen?: string;
  bidang?: string;
  kelompok_layanan?: string;
  jasa_laboratorium?: string;
  bahan_produk?: string;
  nama_pengujian?: string;
  metode?: string;
  /** @default false */
  status_aktif?: boolean;
}

export interface MapAnalisisRootUnitDto {
  /** @example "JASA LABORATORIUM EKSPLORASI" */
  root?: string;
  /** ID kelompok katalog yang unitnya akan dipetakan. */
  node_id?: string;
  /** @example 2026 */
  tahun_periode: number;
  /** Kosongkan untuk melepas pemetaan unit. */
  unit_kerja_id?: object | null;
}

export interface KelompokAnggotaDto {
  user_id?: string;
  pegawai_id?: string;
  peran: "KETUA" | "ANGGOTA";
}

export interface UpdateKelompokAnggotaDto {
  peran?: "KETUA" | "ANGGOTA";
  aktif?: boolean;
}

export interface CreateJenisPenyewaanDto {
  kode: string;
  nama: string;
  urutan?: object;
}

export interface StatusAktifPenyewaanDto {
  status_aktif: "AKTIF" | "NONAKTIF";
}

export interface CreateLayananPenyewaanDto {
  jenis_pelayanan_id: string;
  kode: string;
  nama: string;
  satuan: string;
  tarif_normal: number;
}

export interface TerminPenyewaanDto {
  nomor_termin: number;
  persentase: number;
  jatuh_tempo?: string;
  syarat_tagihan?: string;
}

export interface CreateKontrakPenyewaanDto {
  client_id: string;
  unit_host_id: string;
  jenis_pelayanan_id: string;
  layanan_id: string;
  nama_kontrak: string;
  nomor_kontrak: string;
  tanggal_mulai_kontrak: string;
  tanggal_selesai_kontrak: string;
  tanggal_penyewaan: string;
  tarif_dikenakan: number;
  kebutuhan: number;
  /** Kategori tarif pada formulir JLT; nilai batas yang terlihat belum menjadi aturan perhitungan otomatis. */
  kategori_tarif?: string;
  persentase_batas_tarif?: number;
  mode_tagihan: "SEKALIGUS" | "TERMIN";
  /** Path hasil upload melalui endpoint upload-kontrak. */
  file_kontrak_path: string;
  referensi_kontrak_payung?: string;
  catatan?: string;
  termin_list?: TerminPenyewaanDto[];
}

export interface ReviewKontrakPenyewaanDto {
  keputusan: "DISETUJUI" | "DITOLAK";
  catatan?: string;
}

export interface SubmitTagihanPenyewaanDto {
  termin_id: string;
  catatan_pemohon?: string;
}

export interface ProformaPenyewaanDto {
  tarif_ppn?: object;
  catatan_billing?: string;
}

export interface IssueInvoicePenyewaanDto {
  tanggal_terbit: string;
  tanggal_jatuh_tempo?: string;
  /** @default "TERMIN" */
  skema_pembayaran?: "LUNAS" | "TERMIN";
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title HRIS LEMIGAS API
 * @version 1.0
 * @contact
 *
 * Dokumentasi API Keuangan LEMIGAS - Pengelolaan proyek, pengujian, pegawai, unit kerja, RO, dan dana operasional
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  app = {
    /**
     * No description
     *
     * @tags App
     * @name AppControllerGetHello
     * @request GET:/
     */
    appControllerGetHello: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/`,
        method: "GET",
        ...params,
      }),
  };
  health = {
    /**
     * No description
     *
     * @tags Health
     * @name HealthCheck
     * @summary api health check
     * @request GET:/api/health
     */
    healthCheck: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/health`,
        method: "GET",
        ...params,
      }),
  };
  auth = {
    /**
     * No description
     *
     * @tags Auth
     * @name LoginUser
     * @summary Login user dan dapatkan JWT token
     * @request POST:/api/auth/login
     */
    loginUser: (data: LoginDto, params: RequestParams = {}) =>
      this.request<LoginUserDto, any>({
        path: `/api/auth/login`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Auth
     * @name GetCurrentUser
     * @summary Dapatkan data user dari token JWT
     * @request GET:/api/auth/me
     * @secure
     */
    getCurrentUser: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/auth/me`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  masterPegawai = {
    /**
     * No description
     *
     * @tags Master - Pegawai
     * @name PegawaiGetGetDataControllerGetData
     * @summary Get daftar pegawai (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/pegawai
     * @secure
     */
    pegawaiGetGetDataControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        tipe_pegawai?: "PNS" | "ASN" | "OUTSOURCING" | "TA";
        status_aktif?: "AKTIF" | "NONAKTIF";
        /** Filter id unit kerja */
        id_unit_kerja?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: PegawaiItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/pegawai`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Pegawai
     * @name PegawaiPostControllerCreate
     * @summary Tambah pegawai (Superadmin)
     * @request POST:/api/pegawai
     * @secure
     */
    pegawaiPostControllerCreate: (
      data: CreatePegawaiDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: PegawaiItemDto;
        },
        void
      >({
        path: `/api/pegawai`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Pegawai
     * @name PegawaiGetGetDetailControllerGetDetail
     * @summary Get detail pegawai (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/pegawai/{id}
     * @secure
     */
    pegawaiGetGetDetailControllerGetDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: PegawaiDetailDto;
        },
        void
      >({
        path: `/api/pegawai/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Pegawai
     * @name PegawaiPutControllerUpdate
     * @summary Update pegawai (Superadmin)
     * @request PUT:/api/pegawai/{id}
     * @secure
     */
    pegawaiPutControllerUpdate: (
      id: string,
      data: UpdatePegawaiDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: PegawaiItemDto;
        },
        void
      >({
        path: `/api/pegawai/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Pegawai
     * @name PegawaiDeleteControllerRemove
     * @summary Nonaktifkan pegawai (Superadmin)
     * @request DELETE:/api/pegawai/{id}
     * @secure
     */
    pegawaiDeleteControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/pegawai/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  masterUnitKerja = {
    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaGetGetDataControllerGetData
     * @summary Get daftar unit kerja (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/unit-kerja
     * @secure
     */
    unitKerjaGetGetDataControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /**
         * Periode versi organisasi
         * @example 2026
         */
        tahun_periode?: number;
        tipe_unit?: "KOORDINATOR" | "SUB_KOORDINATOR";
        /** Mengambil daftar unit koordinator untuk kolaborasi proyek */
        konteks?: "PROYEK_KOLABORASI";
        /** Filter parent unit */
        id_parent_unit?: string;
        /** Filter status versi unit; SEMUA hanya untuk Superadmin */
        status_aktif?: "AKTIF" | "NONAKTIF" | "DRAFT" | "SEMUA";
        /** Tampilkan seluruh periode; hanya untuk layar master Superadmin */
        semua_periode?: "true";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: UnitKerjaItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/unit-kerja`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPostControllerCreate
     * @summary Tambah unit kerja (Superadmin)
     * @request POST:/api/unit-kerja
     * @secure
     */
    unitKerjaPostControllerCreate: (
      data: CreateUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: UnitKerjaItemDto;
        },
        void
      >({
        path: `/api/unit-kerja`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaGetProjectCollaboratorsControllerGetProjectCollaborators
     * @summary Get unit koordinator untuk kolaborasi proyek (Superadmin, PILT - Customer Service, Koordinator, Subkoordinator)
     * @request GET:/api/unit-kerja/kolaborator-proyek
     * @secure
     */
    unitKerjaGetProjectCollaboratorsControllerGetProjectCollaborators: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /**
         * Periode versi organisasi
         * @example 2026
         */
        tahun_periode?: number;
        tipe_unit?: "KOORDINATOR" | "SUB_KOORDINATOR";
        /** Mengambil daftar unit koordinator untuk kolaborasi proyek */
        konteks?: "PROYEK_KOLABORASI";
        /** Filter parent unit */
        id_parent_unit?: string;
        /** Filter status versi unit; SEMUA hanya untuk Superadmin */
        status_aktif?: "AKTIF" | "NONAKTIF" | "DRAFT" | "SEMUA";
        /** Tampilkan seluruh periode; hanya untuk layar master Superadmin */
        semua_periode?: "true";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: UnitKerjaItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/unit-kerja/kolaborator-proyek`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaGetGetTreeControllerGetTree
     * @summary Get struktur organisasi (tree) (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/unit-kerja/tree
     * @secure
     */
    unitKerjaGetGetTreeControllerGetTree: (params: RequestParams = {}) =>
      this.request<
        StandartResponse & {
          data?: UnitKerjaTreeNodeDto;
        },
        void
      >({
        path: `/api/unit-kerja/tree`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPutControllerUpdate
     * @summary Update unit kerja (Superadmin)
     * @request PUT:/api/unit-kerja/{id}
     * @secure
     */
    unitKerjaPutControllerUpdate: (
      id: string,
      data: UpdateUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: UnitKerjaItemDto;
        },
        void
      >({
        path: `/api/unit-kerja/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaDeleteControllerRemove
     * @summary Nonaktifkan unit kerja (Superadmin)
     * @request DELETE:/api/unit-kerja/{id}
     * @secure
     */
    unitKerjaDeleteControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/unit-kerja/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPeriodControllerCopyPeriod
     * @summary Siapkan versi unit untuk periode baru (Superadmin)
     * @request POST:/api/unit-kerja/periode/salin
     * @secure
     */
    unitKerjaPeriodControllerCopyPeriod: (
      data: SalinPeriodeUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/periode/salin`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPeriodControllerListPeriods
     * @summary Lihat jadwal periode unit kerja (Superadmin)
     * @request GET:/api/unit-kerja/periode
     * @secure
     */
    unitKerjaPeriodControllerListPeriods: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/unit-kerja/periode`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPeriodControllerSchedulePeriod
     * @summary Jadwalkan berlakunya periode unit kerja (Superadmin)
     * @request POST:/api/unit-kerja/periode/jadwalkan
     * @secure
     */
    unitKerjaPeriodControllerSchedulePeriod: (
      data: JadwalkanPeriodeUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/periode/jadwalkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Unit Kerja
     * @name UnitKerjaPeriodControllerCancelSchedule
     * @summary Batalkan jadwal periode unit kerja (Superadmin)
     * @request POST:/api/unit-kerja/periode/batalkan
     * @secure
     */
    unitKerjaPeriodControllerCancelSchedule: (
      data: BatalkanJadwalPeriodeUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/periode/batalkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterPenugasanUnitKerja = {
    /**
     * No description
     *
     * @tags Master - Penugasan Unit Kerja
     * @name UnitKerjaAssignmentControllerList
     * @summary Lihat riwayat penugasan unit (Superadmin)
     * @request GET:/api/unit-kerja/{id}/penugasan
     * @secure
     */
    unitKerjaAssignmentControllerList: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/${id}/penugasan`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Penugasan Unit Kerja
     * @name UnitKerjaAssignmentControllerCreate
     * @summary Catat penugasan unit kerja (Superadmin)
     * @request POST:/api/unit-kerja/{id}/penugasan
     * @secure
     */
    unitKerjaAssignmentControllerCreate: (
      id: string,
      data: CreatePenugasanUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/${id}/penugasan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Penugasan Unit Kerja
     * @name UnitKerjaAssignmentControllerClose
     * @summary Akhiri penugasan unit kerja (Superadmin)
     * @request PATCH:/api/unit-kerja/penugasan/{assignmentId}/tutup
     * @secure
     */
    unitKerjaAssignmentControllerClose: (
      assignmentId: string,
      data: TutupPenugasanUnitKerjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/unit-kerja/penugasan/${assignmentId}/tutup`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterProyek = {
    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetDataControllerGetData
     * @summary Get daftar proyek (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Manager Operasional PILT, Keuangan - Billing, Keuangan - Penguji, Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan, Laboratorium, Ketua Kelompok Pengujian, Admin Pembagian Job (PJU))
     * @request GET:/api/proyek
     * @secure
     */
    proyekGetDataControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @example 2026 */
        tahun_fiscal?: number;
        /** Filter proyek berdasarkan unit koordinator RO */
        id_unit_koordinator?: string;
        status_proyek?:
          | "MENUNGGU_ALOKASI_DPM"
          | "MENUNGGU_VALIDASI_LAYANAN"
          | "MENUNGGU_NOTULEN"
          | "MENUNGGU_VALIDASI_UMUM"
          | "MENUNGGU_VALIDASI_PIMPINAN"
          | "PERLU_REVISI_LAYANAN"
          | "PERLU_REVISI_UMUM"
          | "PERLU_REVISI_PIMPINAN"
          | "DISETUJUI_PIMPINAN"
          | "SELESAI"
          | "DITOLAK_LAYANAN"
          | "DITOLAK_UMUM"
          | "DITOLAK_PIMPINAN";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/proyek`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekCreateControllerCreate
     * @summary Inisiasi proyek dengan nomor order PILT (Superadmin, PILT - Customer Service, Manager Operasional PILT, Koordinator, Subkoordinator)
     * @request POST:/api/proyek
     * @secure
     */
    proyekCreateControllerCreate: (
      data: CreateProyekDraftDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetTerminQueueControllerGetTerminQueue
     * @summary Get antrean termin proyek untuk Billing dan Keuangan (Legacy) (Superadmin, Keuangan - Billing)
     * @request GET:/api/proyek/termin-queue
     * @secure
     */
    proyekGetTerminQueueControllerGetTerminQueue: (
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/termin-queue`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetDetailControllerGetDetail
     * @summary Get detail proyek (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU), Keuangan - Penguji, Keuangan - Penguji, Pimpinan, Laboratorium, Ketua Kelompok Pengujian)
     * @request GET:/api/proyek/{id}
     * @secure
     */
    proyekGetDetailControllerGetDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekUpdateControllerUpdate
     * @summary Update proyek atau kirim revisi yang diminta pemeriksa (Superadmin, Koordinator)
     * @request PUT:/api/proyek/{id}
     * @secure
     */
    proyekUpdateControllerUpdate: (
      id: string,
      data: UpdateProyekDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekRemoveControllerRemove
     * @summary Hapus proyek (Superadmin)
     * @request DELETE:/api/proyek/{id}
     * @secure
     */
    proyekRemoveControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/proyek/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetTerminControllerGetTermin
     * @summary Get daftar termin proyek (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/proyek/{id}/termin
     * @secure
     */
    proyekGetTerminControllerGetTermin: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        {
          /** @example 200 */
          status?: number;
          message?: string;
          data?: Record<string, any>[];
        },
        any
      >({
        path: `/api/proyek/${id}/termin`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetDistribusiControllerGetDistribusi
     * @summary Get distribusi margin proyek (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/proyek/{id}/distribusi
     * @secure
     */
    proyekGetDistribusiControllerGetDistribusi: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/distribusi`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetContractReferencesControllerGetReferences
     * @summary Get referensi kontrak induk proyek (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU), Verifikator RO Teknis, Kepala Bagian Umum, Keuangan - Penguji, Pimpinan, Laboratorium, Ketua Kelompok Pengujian)
     * @request GET:/api/proyek/{id}/kontrak/referensi
     * @secure
     */
    proyekGetContractReferencesControllerGetReferences: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/kontrak/referensi`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekReserveJobNumberControllerReserve
     * @summary Siapkan nomor Job otomatis (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/job-number/reserve
     * @secure
     */
    proyekReserveJobNumberControllerReserve: (
      data: JobProyekNumberReservationRequestDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: JobProyekNumberReservationDto;
        },
        void
      >({
        path: `/api/proyek/job-number/reserve`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekReserveContractNumberControllerReserveShared
     * @summary Menyiapkan nomor kontrak bersama untuk order Proyek atau Retail (Superadmin, PILT - Customer Service, Manager Operasional PILT, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/contract-number/reserve
     * @secure
     */
    proyekReserveContractNumberControllerReserveShared: (
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: ProyekContractNumberReservationDto;
        },
        void
      >({
        path: `/api/proyek/contract-number/reserve`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekReserveContractNumberControllerReserve
     * @summary DPM utama menyiapkan nomor kontrak proyek otomatis (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/contract-number/reserve
     * @secure
     */
    proyekReserveContractNumberControllerReserve: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: ProyekContractNumberReservationDto;
        },
        void
      >({
        path: `/api/proyek/${id}/contract-number/reserve`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekReserveOrderNumberControllerReserve
     * @summary Siapkan preview nomor order untuk inisiasi PILT (Superadmin, PILT - Customer Service, Manager Operasional PILT, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/order-number/reserve
     * @secure
     */
    proyekReserveOrderNumberControllerReserve: (params: RequestParams = {}) =>
      this.request<
        StandartResponseCreate & {
          data?: ProyekOrderNumberReservationDto;
        },
        void
      >({
        path: `/api/proyek/order-number/reserve`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekSaveUnitAllocationControllerSave
     * @summary Kirim alokasi Job dan RO unit DPM (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU))
     * @request PUT:/api/proyek/{id}/alokasi-unit
     * @secure
     */
    proyekSaveUnitAllocationControllerSave: (
      id: string,
      data: SaveProyekUnitAllocationDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: object;
        },
        void
      >({
        path: `/api/proyek/${id}/alokasi-unit`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekSubmitAfterAllocationsControllerSubmit
     * @summary Kirim proyek ke pemeriksaan setelah alokasi DPM lengkap (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/kirim-validasi
     * @secure
     */
    proyekSubmitAfterAllocationsControllerSubmit: (
      id: string,
      data: SubmitDpmAllocationsDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: object;
        },
        void
      >({
        path: `/api/proyek/${id}/kirim-validasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekUploadSkControllerUploadSk
     * @summary Upload kontrak proyek (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/sk
     * @secure
     */
    proyekUploadSkControllerUploadSk: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/sk`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekUploadRabControllerUploadRab
     * @summary Upload RAB proyek (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/rab
     * @secure
     */
    proyekUploadRabControllerUploadRab: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/rab`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekUploadNotulenControllerUploadNotulen
     * @summary Upload notulen proyek (Superadmin, Koordinator)
     * @request POST:/api/proyek/{id}/notulen
     * @secure
     */
    proyekUploadNotulenControllerUploadNotulen: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/notulen`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekUploadBastControllerUploadBast
     * @summary Upload BAST dan selesaikan proyek (Superadmin, Koordinator)
     * @request POST:/api/proyek/{id}/bast
     * @secure
     */
    proyekUploadBastControllerUploadBast: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/bast`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekValidasiLayananControllerValidasiLayanan
     * @summary Validasi teknis proyek (Superadmin, Verifikator RO Teknis)
     * @request POST:/api/proyek/{id}/validasi-layanan
     * @secure
     */
    proyekValidasiLayananControllerValidasiLayanan: (
      id: string,
      data: ProyekValidationDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek/${id}/validasi-layanan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekValidasiUmumControllerValidasiUmum
     * @summary Validasi Kepala Bagian Umum proyek (Superadmin, Kepala Bagian Umum)
     * @request POST:/api/proyek/{id}/validasi-umum
     * @secure
     */
    proyekValidasiUmumControllerValidasiUmum: (
      id: string,
      data: ProyekValidationDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek/${id}/validasi-umum`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekValidasiPimpinanControllerValidasiPimpinan
     * @summary Validasi Pimpinan proyek (Superadmin, Pimpinan)
     * @request POST:/api/proyek/{id}/validasi-pimpinan
     * @secure
     */
    proyekValidasiPimpinanControllerValidasiPimpinan: (
      id: string,
      data: ProyekValidationDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: ProyekItemDto;
        },
        void
      >({
        path: `/api/proyek/${id}/validasi-pimpinan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionCreateControllerCreate
     * @summary Buat paket revisi proyek berjalan oleh DPM host/pemilik proyek atau Super Admin (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/revisi-ro-aktif
     * @secure
     */
    activeRoRevisionCreateControllerCreate: (
      id: string,
      data: CreateActiveRoRevisionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionMinutesControllerUpload
     * @summary Unggah notulen revisi RO aktif (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/notulen
     * @secure
     */
    activeRoRevisionMinutesControllerUpload: (
      id: string,
      revisionId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/notulen`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionQueueControllerGetQueue
     * @summary Daftar antrean revisi RO aktif (Superadmin, Koordinator, Subkoordinator, Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/proyek/revisi-ro-aktif/antrean
     * @secure
     */
    activeRoRevisionQueueControllerGetQueue: (
      query?: {
        status?:
          | "MENUNGGU_ALOKASI_DPM"
          | "MENUNGGU_VALIDASI_LAYANAN"
          | "MENUNGGU_NOTULEN"
          | "MENUNGGU_VALIDASI_UMUM"
          | "MENUNGGU_VALIDASI_PIMPINAN"
          | "DISETUJUI"
          | "DITOLAK";
        query?: string;
        /**
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * @min 1
         * @max 100
         * @default 20
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/revisi-ro-aktif/antrean`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionReviewLayananControllerReview
     * @summary Validasi revisi RO aktif oleh Verifikator RO Teknis (Superadmin, Verifikator RO Teknis)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/validasi-layanan
     * @secure
     */
    activeRoRevisionReviewLayananControllerReview: (
      id: string,
      revisionId: string,
      data: ReviewActiveRoRevisionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/validasi-layanan`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionReviewUmumControllerReview
     * @summary Validasi revisi RO aktif oleh Kepala Bagian Umum (Superadmin, Kepala Bagian Umum)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/validasi-umum
     * @secure
     */
    activeRoRevisionReviewUmumControllerReview: (
      id: string,
      revisionId: string,
      data: ReviewActiveRoRevisionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/validasi-umum`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionReviewPimpinanControllerReview
     * @summary Persetujuan Pimpinan revisi RO aktif (Superadmin, Pimpinan)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/validasi-pimpinan
     * @secure
     */
    activeRoRevisionReviewPimpinanControllerReview: (
      id: string,
      revisionId: string,
      data: ReviewActiveRoRevisionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/validasi-pimpinan`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionSubmitControllerSubmit
     * @summary Kirim revisi RO oleh DPM pemilik (Superadmin, Koordinator, Subkoordinator)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/ro/{roId}
     * @secure
     */
    activeRoRevisionSubmitControllerSubmit: (
      id: string,
      revisionId: string,
      roId: string,
      data: SubmitActiveRoRevisionRoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/ro/${roId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionSubmitNewControllerSubmit
     * @summary Konfirmasi usulan RO baru oleh DPM pemilik (Superadmin, Koordinator, Subkoordinator)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/ro-baru/{detailId}
     * @secure
     */
    activeRoRevisionSubmitNewControllerSubmit: (
      id: string,
      revisionId: string,
      detailId: string,
      data: SubmitActiveRoRevisionRoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/ro-baru/${detailId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ActiveRoRevisionSubmitJobControllerSubmit
     * @summary Konfirmasi alokasi Job revisi oleh DPM pemilik (Superadmin, Koordinator, Subkoordinator)
     * @request PATCH:/api/proyek/{id}/revisi-ro-aktif/{revisionId}/job/{detailId}
     * @secure
     */
    activeRoRevisionSubmitJobControllerSubmit: (
      id: string,
      revisionId: string,
      detailId: string,
      data: SubmitActiveRevisionJobDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/revisi-ro-aktif/${revisionId}/job/${detailId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name JobEvidenceControllerUpload
     * @summary Simpan draft atau ajukan dokumen hasil Job sesuai keluaran yang ditetapkan (Superadmin, Laboratorium, Ketua Kelompok Pengujian)
     * @request POST:/api/proyek/jobs/{jobId}/bukti-hasil
     * @secure
     */
    jobEvidenceControllerUpload: (
      jobId: string,
      data: {
        /**
         * Wajib untuk keluaran selain LHU.
         * @format binary
         */
        file?: File;
        /** @format date */
        tanggal_laporan: string;
        /**
         * Nomor pada dokumen eksternal; LHU memakai nomor sistem.
         * @maxLength 100
         */
        nomor_laporan?: string;
        /** @maxLength 1000 */
        catatan_pengaju?: string;
        /**
         * Wajib untuk LHU.
         * @format uuid
         */
        verifikator_koordinator_id?: string;
        /** true menyimpan draf; false mengajukan draf tersimpan untuk verifikasi. */
        simpan_draft?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/jobs/${jobId}/bukti-hasil`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name JobEvidenceControllerPreview
     * @summary Pratinjau PDF LHU sebelum diajukan (Superadmin, Laboratorium)
     * @request POST:/api/proyek/jobs/{jobId}/bukti-hasil/preview
     * @secure
     */
    jobEvidenceControllerPreview: (
      jobId: string,
      data: UploadJobEvidenceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/jobs/${jobId}/bukti-hasil/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Proyek
     * @name JobEvidenceControllerReview
     * @summary Checkpoint Ketua Kelompok, review L1 Koordinator, atau final L2 Pimpinan (Superadmin, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request POST:/api/proyek/jobs/{jobId}/bukti-hasil/{evidenceId}/verifikasi
     * @secure
     */
    jobEvidenceControllerReview: (
      jobId: string,
      evidenceId: string,
      data: ReviewJobEvidenceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/jobs/${jobId}/bukti-hasil/${evidenceId}/verifikasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  proyekKjl = {
    /**
     * No description
     *
     * @tags Proyek KJL
     * @name ProyekKjlControllerQueue
     * @summary Antrean KJL Non Retail sesuai tahap dan role (Superadmin, PILT - Customer Service, Pemtek (PILT), Ketua Kelompok Pengujian)
     * @request GET:/api/proyek-kjl
     * @secure
     */
    proyekKjlControllerQueue: (
      query: {
        tahap: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek-kjl`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Proyek KJL
     * @name ProyekKjlControllerSave
     * @summary Susun KJL Non Retail melalui PILT (Superadmin, PILT - Customer Service, Pemtek (PILT))
     * @request POST:/api/proyek-kjl/{jobId}/{tahap}
     * @secure
     */
    proyekKjlControllerSave: (
      jobId: string,
      tahap: string,
      data: SaveProyekKjlDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek-kjl/${jobId}/${tahap}`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Proyek KJL
     * @name ProyekKjlControllerReview
     * @summary Validasi KJL Non Retail oleh Ketua Kelompok (Superadmin, Ketua Kelompok Pengujian)
     * @request POST:/api/proyek-kjl/{jobId}/validasi/ketua
     * @secure
     */
    proyekKjlControllerReview: (
      jobId: string,
      data: ReviewProyekKjlDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek-kjl/${jobId}/validasi/ketua`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  kontrakProyek = {
    /**
     * No description
     *
     * @tags Kontrak Proyek
     * @name ProyekContractControllerListCandidates
     * @summary Melihat order Proyek yang menunggu pencatatan kontrak DPM (Superadmin, Koordinator, Subkoordinator)
     * @request GET:/api/proyek/kontrak/calon
     * @secure
     */
    proyekContractControllerListCandidates: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/proyek/kontrak/calon`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Kontrak Proyek
     * @name ProyekContractControllerSave
     * @summary DPM utama mencatat atau memperbarui kontrak Proyek sebelum alokasi Job dan RO (Superadmin, Koordinator, Subkoordinator)
     * @request PUT:/api/proyek/{id}/kontrak
     * @secure
     */
    proyekContractControllerSave: (
      id: string,
      data: DpmProjectInfoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/kontrak`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  pengujianSertifikatKalibrasi = {
    /**
     * No description
     *
     * @tags Pengujian - Sertifikat Kalibrasi
     * @name JobCalibrationCertificateControllerList
     * @summary Daftar sertifikat kalibrasi per alat eksternal pada Job (Superadmin, Laboratorium, Ketua Kelompok Pengujian, Koordinator, Pimpinan, Admin Pembagian Job (PJU), PILT - Customer Service, Petugas Penerimaan Sampel (PILT))
     * @request GET:/api/pengujian/jobs/{source}/{jobId}/sertifikat-kalibrasi
     * @secure
     */
    jobCalibrationCertificateControllerList: (
      source: string,
      jobId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/sertifikat-kalibrasi`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian - Sertifikat Kalibrasi
     * @name JobCalibrationCertificateControllerUpload
     * @summary Unggah sertifikat kalibrasi untuk alat pelanggan (Superadmin, Laboratorium)
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/sertifikat-kalibrasi
     * @secure
     */
    jobCalibrationCertificateControllerUpload: (
      source: string,
      jobId: string,
      data: {
        /**
         * Opsional untuk kompatibilitas; PDF sertifikat dibuat oleh sistem.
         * @format binary
         */
        file?: File;
        /** @format uuid */
        perconto_id: string;
        kode: string;
        no_kode_alat?: string;
        nama_alat: string;
        merek_pabrik?: string;
        tipe_nomor_seri?: string;
        kelas_kapasitas?: string;
        skala_terkecil?: string;
        lain_lain?: string;
        nama_pemilik: string;
        alamat_pemilik?: string;
        telepon_pemilik?: string;
        fax_pemilik?: string;
        email_pemilik?: string;
        /** @format date */
        tanggal_terbit?: string;
        catatan_pengaju?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/sertifikat-kalibrasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian - Sertifikat Kalibrasi
     * @name JobCalibrationCertificateControllerReview
     * @summary Verifikasi sertifikat kalibrasi Ketua Kelompok, Koordinator, dan Kepala Balai (Superadmin, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/sertifikat-kalibrasi/{certificateId}/verifikasi
     * @secure
     */
    jobCalibrationCertificateControllerReview: (
      source: string,
      jobId: string,
      certificateId: string,
      data: ReviewCalibrationCertificateDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/sertifikat-kalibrasi/${certificateId}/verifikasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterRo = {
    /**
     * No description
     *
     * @tags Master - RO
     * @name RoGetDataControllerGetData
     * @summary Get daftar RO (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/ro
     * @secure
     */
    roGetDataControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** Paginate seluruh RO dalam satu Nomor Job sebagai satu grup */
        group_by_job?: "true" | "false";
        /** Filter proyek */
        id_proyek?: string;
        /** Filter unit koordinator */
        id_unit_koordinator?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: RoItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/ro`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoCreateControllerCreate
     * @summary Tambah RO (Superadmin)
     * @request POST:/api/ro
     * @secure
     */
    roCreateControllerCreate: (data: CreateRoDto, params: RequestParams = {}) =>
      this.request<
        StandartResponseCreate & {
          data?: RoItemDto;
        },
        void
      >({
        path: `/api/ro`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoGetDetailControllerGetDetail
     * @summary Get detail RO (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/ro/{id}
     * @secure
     */
    roGetDetailControllerGetDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        StandartResponse & {
          data?: RoDetailDto;
        },
        void
      >({
        path: `/api/ro/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoUpdateControllerUpdate
     * @summary Update RO (Superadmin, Koordinator)
     * @request PUT:/api/ro/{id}
     * @secure
     */
    roUpdateControllerUpdate: (
      id: string,
      data: UpdateRoDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: RoItemDto;
        },
        void
      >({
        path: `/api/ro/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoRemoveControllerRemove
     * @summary Hapus RO (Superadmin)
     * @request DELETE:/api/ro/{id}
     * @secure
     */
    roRemoveControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/ro/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoCarryoverSilpaControllerCarryoverSilpa
     * @summary Bawa saldo RO ke tahun fiskal berikutnya sebagai SILPA proyek (Superadmin)
     * @request POST:/api/ro/{id}/silpa
     * @secure
     */
    roCarryoverSilpaControllerCarryoverSilpa: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/ro/${id}/silpa`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoGetLedgerControllerGetLedger
     * @summary Get ledger RO (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji)
     * @request GET:/api/ro/{id}/ledger
     * @secure
     */
    roGetLedgerControllerGetLedger: (id: string, params: RequestParams = {}) =>
      this.request<
        StandartResponse & {
          data?: object;
        },
        void
      >({
        path: `/api/ro/${id}/ledger`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO
     * @name RoUploadRabControllerUploadRab
     * @summary Upload RAB RO (Superadmin, Koordinator)
     * @request POST:/api/ro/{id}/rab
     * @secure
     */
    roUploadRabControllerUploadRab: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/ro/${id}/rab`,
        method: "POST",
        secure: true,
        ...params,
      }),
  };
  masterRoTransaksi = {
    /**
     * No description
     *
     * @tags Master - RO Transaksi
     * @name RoTransaksiListControllerList
     * @summary List transaksi RO (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/ro/{id}/transaksi
     * @secure
     */
    roTransaksiListControllerList: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/ro/${id}/transaksi`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO Transaksi
     * @name RoTransaksiCreateControllerCreate
     * @summary Tambah transaksi RO (Superadmin, Bendahara Pengeluaran)
     * @request POST:/api/ro/{id}/transaksi
     * @secure
     */
    roTransaksiCreateControllerCreate: (
      id: string,
      data: CreateRoTransaksiDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/ro/${id}/transaksi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO Transaksi
     * @name RoTransaksiUpdateControllerUpdate
     * @summary Update transaksi RO (Superadmin, Bendahara Pengeluaran)
     * @request PUT:/api/ro/{id}/transaksi/{tid}
     * @secure
     */
    roTransaksiUpdateControllerUpdate: (
      id: string,
      tid: string,
      data: UpdateRoTransaksiDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/ro/${id}/transaksi/${tid}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO Transaksi
     * @name RoTransaksiRemoveControllerRemove
     * @summary Hapus transaksi RO (Superadmin, Bendahara Pengeluaran)
     * @request DELETE:/api/ro/{id}/transaksi/{tid}
     * @secure
     */
    roTransaksiRemoveControllerRemove: (
      id: string,
      tid: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/ro/${id}/transaksi/${tid}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - RO Transaksi
     * @name RoTransaksiUploadDocumentControllerUploadDocument
     * @summary Unggah bukti transaksi RO (Superadmin, Koordinator)
     * @request POST:/api/ro/{id}/transaksi/{tid}/dokumen
     * @secure
     */
    roTransaksiUploadDocumentControllerUploadDocument: (
      id: string,
      tid: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/ro/${id}/transaksi/${tid}/dokumen`,
        method: "POST",
        secure: true,
        ...params,
      }),
  };
  masterDanaOperasional = {
    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalGetDataControllerGetData
     * @summary Get daftar dana operasional (Superadmin, Koordinator, Keuangan - Penguji, Bendahara Pendapatan, Keuangan - Penguji)
     * @request GET:/api/dana-operasional
     * @secure
     */
    danaOperasionalGetDataControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** Filter unit koordinator */
        id_unit_koordinator?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
        /** Filter kategori kamar */
        kategori_kamar?:
          | "P1_PNS_NON_PNS"
          | "P2_KP3"
          | "OPS_KANTOR"
          | "OPS_KP3"
          | "MULOS_SPI"
          | "LAINNYA";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: DanaOperasionalItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/dana-operasional`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalCreateControllerCreate
     * @summary Tambah dana operasional (Superadmin)
     * @request POST:/api/dana-operasional
     * @secure
     */
    danaOperasionalCreateControllerCreate: (
      data: CreateDanaOperasionalDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: DanaOperasionalItemDto;
        },
        void
      >({
        path: `/api/dana-operasional`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalGetDetailControllerGetDetail
     * @summary Get detail dana operasional (Superadmin, Koordinator, Keuangan - Penguji, Bendahara Pendapatan, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/dana-operasional/{id}
     * @secure
     */
    danaOperasionalGetDetailControllerGetDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: DanaOperasionalItemDto;
        },
        void
      >({
        path: `/api/dana-operasional/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalUpdateControllerUpdate
     * @summary Update dana operasional (Superadmin)
     * @request PUT:/api/dana-operasional/{id}
     * @secure
     */
    danaOperasionalUpdateControllerUpdate: (
      id: string,
      data: UpdateDanaOperasionalDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: DanaOperasionalItemDto;
        },
        void
      >({
        path: `/api/dana-operasional/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalRemoveControllerRemove
     * @summary Hapus dana operasional (Superadmin)
     * @request DELETE:/api/dana-operasional/{id}
     * @secure
     */
    danaOperasionalRemoveControllerRemove: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, void>({
        path: `/api/dana-operasional/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Operasional
     * @name DanaOperasionalGetLedgerControllerGetLedger
     * @summary Get ledger Dana Operasional (Superadmin, Koordinator, Keuangan - Penguji, Bendahara Pendapatan, Keuangan - Penguji)
     * @request GET:/api/dana-operasional/{id}/ledger
     * @secure
     */
    danaOperasionalGetLedgerControllerGetLedger: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: object;
        },
        void
      >({
        path: `/api/dana-operasional/${id}/ledger`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
  masterDanaTransaksi = {
    /**
     * No description
     *
     * @tags Master - Dana Transaksi
     * @name DanaTransaksiListControllerList
     * @summary List transaksi dana (Superadmin, Koordinator, Keuangan - Penguji, Keuangan - Penguji)
     * @request GET:/api/dana-operasional/{id}/transaksi
     * @secure
     */
    danaTransaksiListControllerList: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/dana-operasional/${id}/transaksi`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Transaksi
     * @name DanaTransaksiCreateControllerCreate
     * @summary Tambah transaksi dana (Superadmin, Koordinator, Keuangan - Penguji)
     * @request POST:/api/dana-operasional/{id}/transaksi
     * @secure
     */
    danaTransaksiCreateControllerCreate: (
      id: string,
      data: CreateDanaTransaksiDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dana-operasional/${id}/transaksi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Transaksi
     * @name DanaTransaksiUpdateControllerUpdate
     * @summary Update transaksi dana (Superadmin, Koordinator, Keuangan - Penguji)
     * @request PUT:/api/dana-operasional/{id}/transaksi/{tid}
     * @secure
     */
    danaTransaksiUpdateControllerUpdate: (
      tid: string,
      id: string,
      data: UpdateDanaTransaksiDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dana-operasional/${id}/transaksi/${tid}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Transaksi
     * @name DanaTransaksiRemoveControllerRemove
     * @summary Hapus transaksi dana (Superadmin, Koordinator, Keuangan - Penguji)
     * @request DELETE:/api/dana-operasional/{id}/transaksi/{tid}
     * @secure
     */
    danaTransaksiRemoveControllerRemove: (
      tid: string,
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dana-operasional/${id}/transaksi/${tid}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Dana Transaksi
     * @name DanaTransaksiUploadDocumentControllerUploadDocument
     * @summary Unggah bukti transaksi dana (Superadmin, Koordinator, Keuangan - Penguji)
     * @request POST:/api/dana-operasional/{id}/transaksi/{tid}/dokumen
     * @secure
     */
    danaTransaksiUploadDocumentControllerUploadDocument: (
      id: string,
      tid: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dana-operasional/${id}/transaksi/${tid}/dokumen`,
        method: "POST",
        secure: true,
        ...params,
      }),
  };
  dashboard = {
    /**
     * No description
     *
     * @tags Dashboard
     * @name DashboardGetSuperadminDashboardControllerGetSuperadminDashboard
     * @summary Dashboard keuangan (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan)
     * @request GET:/api/dashboard/superadmin
     * @secure
     */
    dashboardGetSuperadminDashboardControllerGetSuperadminDashboard: (
      query?: {
        /** @example 2026 */
        tahun?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dashboard/superadmin`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Dashboard
     * @name DashboardGetMonevControllerGetMonev
     * @summary Monev Keuangan - Penguji (Superadmin, Keuangan - Penguji)
     * @request GET:/api/dashboard/monev
     * @secure
     */
    dashboardGetMonevControllerGetMonev: (
      query?: {
        /** @example 2026 */
        tahun?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dashboard/monev`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Dashboard
     * @name DashboardGetKoordinatorUnitDashboardControllerGetKoordinatorUnitDashboard
     * @summary Dashboard koordinator untuk unit miliknya (Superadmin, Koordinator)
     * @request GET:/api/dashboard/koordinator-unit
     * @secure
     */
    dashboardGetKoordinatorUnitDashboardControllerGetKoordinatorUnitDashboard: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /** UUID unit koordinator (wajib untuk Superadmin) */
        id_unit_koordinator?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/dashboard/koordinator-unit`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),
  };
  users = {
    /**
     * No description
     *
     * @tags Users
     * @name UsersGetControllerGetData
     * @summary Get daftar user (Superadmin)
     * @request GET:/api/users
     * @secure
     */
    usersGetControllerGetData: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        role?:
          | "SUPERADMIN"
          | "KOORDINATOR"
          | "SUBKOOR"
          | "PILT_CS"
          | "PILT_MANAGER_OPERASIONAL"
          | "PILT_PENERIMAAN_SAMPEL"
          | "PILT_PEMTEK"
          | "PILT_KASIR"
          | "PJU_ADMIN"
          | "LABORATORIUM"
          | "ANALIS"
          | "KETUA_KELOMPOK"
          | "KARYAWAN"
          | "KEU_BILLING"
          | "KEU_BENDAHARA_PENGELUARAN"
          | "KEU_BENDAHARA_PENDAPATAN"
          | "KEU_PENGUJI"
          | "KEU_SUBKOOR"
          | "KEU_KASUBAG"
          | "KEPALA_BAGIAN_UMUM"
          | "RO_VERIFIKATOR_TEKNIS"
          | "PIMPINAN"
          | "SPI";
        status?: "AKTIF" | "NONAKTIF";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: UserItemDto[];
          pagination?: {
            /** @example 10 */
            limit?: number;
            /** @example 1 */
            page?: number;
            /** @example 1 */
            total_pages?: number;
            /** @example 1 */
            total_datas?: number;
          };
        },
        void
      >({
        path: `/api/users`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Users
     * @name UsersPostControllerCreate
     * @summary Buat user baru (Superadmin)
     * @request POST:/api/users
     * @secure
     */
    usersPostControllerCreate: (
      data: CreateUserDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponseCreate & {
          data?: UserItemDto;
        },
        void
      >({
        path: `/api/users`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Users
     * @name UsersPutControllerUpdate
     * @summary Update user (Superadmin)
     * @request PUT:/api/users/{id}
     * @secure
     */
    usersPutControllerUpdate: (
      id: string,
      data: UpdateUserDto,
      params: RequestParams = {},
    ) =>
      this.request<
        StandartResponse & {
          data?: UserItemDto;
        },
        void
      >({
        path: `/api/users/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  myProfile = {
    /**
     * No description
     *
     * @tags My Profile
     * @name MyProfileGetProfileControllerGetProfile
     * @summary Profil saya (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Keuangan - Penguji, Pimpinan, Satuan Pengawasan Intern (SPI), Karyawan)
     * @request GET:/api/my/profile
     * @secure
     */
    myProfileGetProfileControllerGetProfile: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/my/profile`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  file = {
    /**
     * No description
     *
     * @tags File
     * @name FileControllerGetFile
     * @request GET:/api/uploaded/{path}
     */
    fileControllerGetFile: (
      path: string,
      query: {
        inline: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/uploaded/${path}`,
        method: "GET",
        query: query,
        ...params,
      }),
  };
  finance = {
    /**
     * No description
     *
     * @tags Finance
     * @name FinanceDistributeControllerDistribute
     * @summary Distribusi margin otomatis (Superadmin)
     * @request POST:/api/finance/distribute-margin
     * @secure
     */
    financeDistributeControllerDistribute: (
      data: DistributeMarginDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/finance/distribute-margin`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Finance
     * @name FinanceDistribusiMarginControllerDistribusiMargin
     * @summary Distribusi margin testing (Superadmin)
     * @request POST:/api/finance/distribusi-margin
     * @secure
     */
    financeDistribusiMarginControllerDistribusiMargin: (
      data: DistribusiMarginSimpleDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/finance/distribusi-margin`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  sumberDana = {
    /**
     * No description
     *
     * @tags Sumber Dana
     * @name SumberDanaControllerGetAvailable
     * @summary Get available funding sources scoped by unit (Superadmin, Koordinator, Keuangan - Penguji)
     * @request GET:/api/sumber-dana/available
     * @secure
     */
    sumberDanaControllerGetAvailable: (
      query?: {
        /** Filter by unit_kerja_id (koordinator scope) */
        unit_kerja_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/sumber-dana/available`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),
  };
  masterPengaturanMargin = {
    /**
     * No description
     *
     * @tags Master - Pengaturan Margin
     * @name PengaturanMarginGetDataControllerGetData
     * @summary Get daftar pengaturan margin (Superadmin, Koordinator, Keuangan - Penguji, Pimpinan)
     * @request GET:/api/pengaturan-margin
     * @secure
     */
    pengaturanMarginGetDataControllerGetData: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pengaturan-margin`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Pengaturan Margin
     * @name PengaturanMarginUpdateControllerUpdate
     * @summary Update pengaturan margin (Superadmin)
     * @request PUT:/api/pengaturan-margin/{id}
     * @secure
     */
    pengaturanMarginUpdateControllerUpdate: (
      id: string,
      data: UpdatePengaturanMarginDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengaturan-margin/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterMak = {
    /**
     * No description
     *
     * @tags Master - MAK
     * @name MasterMakFindAllControllerFindAll
     * @summary Get daftar MAK (Superadmin, Subkoordinator Keuangan, Koordinator, Subkoordinator)
     * @request GET:/api/master-mak
     * @secure
     */
    masterMakFindAllControllerFindAll: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/master-mak`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - MAK
     * @name MasterMakCreateControllerCreate
     * @summary Buat MAK (Superadmin, Subkoordinator Keuangan)
     * @request POST:/api/master-mak
     * @secure
     */
    masterMakCreateControllerCreate: (
      data: CreateMasterMakDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-mak`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - MAK
     * @name MasterMakFindOneControllerFindOne
     * @summary Get detail MAK (Superadmin, Subkoordinator Keuangan)
     * @request GET:/api/master-mak/{id}
     * @secure
     */
    masterMakFindOneControllerFindOne: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-mak/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - MAK
     * @name MasterMakUpdateControllerUpdate
     * @summary Ubah MAK (Superadmin, Subkoordinator Keuangan)
     * @request PUT:/api/master-mak/{id}
     * @secure
     */
    masterMakUpdateControllerUpdate: (
      id: string,
      data: UpdateMasterMakDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-mak/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - MAK
     * @name MasterMakRemoveControllerRemove
     * @summary Hapus MAK (Superadmin)
     * @request DELETE:/api/master-mak/{id}
     * @secure
     */
    masterMakRemoveControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/master-mak/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  keuanganPengajuanBelanja = {
    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaListControllerList
     * @summary Daftar pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pengajuan-belanja
     * @secure
     */
    pengajuanBelanjaListControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        jenis_sumber?: "PROYEK" | "LAYANAN_RETAIL";
        ro_id?: string;
        status?: string;
        id_proyek?: string;
        id_unit_koordinator?: string;
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaCreateControllerCreate
     * @summary Ajukan belanja (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/pengajuan-belanja
     * @secure
     */
    pengajuanBelanjaCreateControllerCreate: (
      data: CreatePengajuanBelanjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaFilterOptionsControllerFilterOptions
     * @summary Opsi filter pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pengajuan-belanja/filter-options
     * @secure
     */
    pengajuanBelanjaFilterOptionsControllerFilterOptions: (
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/filter-options`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaReviewContextControllerReviewContext
     * @summary Konteks finansial untuk review Keuangan - Penguji (Superadmin, Keuangan - Penguji, Koordinator, Subkoordinator, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum)
     * @request GET:/api/pengajuan-belanja/{id}/review-context
     * @secure
     */
    pengajuanBelanjaReviewContextControllerReviewContext: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/review-context`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaDetailControllerGetDetail
     * @summary Detail pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pengajuan-belanja/{id}
     * @secure
     */
    pengajuanBelanjaDetailControllerGetDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaReviewControllerReview
     * @summary Review Keuangan - Penguji (Superadmin, Keuangan - Penguji)
     * @request POST:/api/pengajuan-belanja/{id}/review
     * @secure
     */
    pengajuanBelanjaReviewControllerReview: (
      id: string,
      data: ReviewPengajuanBelanjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/review`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaBayarControllerBayar
     * @summary Bayar pengajuan belanja (Superadmin, Bendahara Pengeluaran)
     * @request POST:/api/pengajuan-belanja/{id}/bayar
     * @secure
     */
    pengajuanBelanjaBayarControllerBayar: (
      id: string,
      data: {
        /**
         * Opsional. Kosongkan agar sistem membuat nomor otomatis (tahun + 6 digit urutan, mis. 2026000001).
         * @maxLength 100
         */
        nomor_pembayaran?: string;
        /** @format date */
        tanggal_bayar: string;
        /** @maxLength 500 */
        catatan?: string;
        /**
         * Bukti pembayaran PDF, maksimal 10 MB
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/bayar`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaValidasiKeuanganControllerValidate
     * @summary Validasi pengajuan oleh Subkoordinator Keuangan (Superadmin, Subkoordinator Keuangan)
     * @request POST:/api/pengajuan-belanja/{id}/validasi-keuangan
     * @secure
     */
    pengajuanBelanjaValidasiKeuanganControllerValidate: (
      id: string,
      data: ReviewPengajuanBelanjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/validasi-keuangan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaValidasiKabagControllerValidate
     * @summary Validasi pengajuan oleh Kepala Bagian Umum (Superadmin, Kepala Bagian Umum)
     * @request POST:/api/pengajuan-belanja/{id}/validasi-kabag
     * @secure
     */
    pengajuanBelanjaValidasiKabagControllerValidate: (
      id: string,
      data: ReviewPengajuanBelanjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/validasi-kabag`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PengajuanBelanjaValidasiKasubagControllerValidate
     * @summary Validasi pengajuan oleh Kasubag Keuangan (Superadmin, Kasubag Keuangan)
     * @request POST:/api/pengajuan-belanja/{id}/validasi-kasubag
     * @secure
     */
    pengajuanBelanjaValidasiKasubagControllerValidate: (
      id: string,
      data: ReviewPengajuanBelanjaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/validasi-kasubag`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Belanja
     * @name PanjarDompetControllerList
     * @summary Daftar kamar sumber pembayaran (Superadmin, Bendahara Pengeluaran)
     * @request GET:/api/pengajuan-belanja/{id}/sumber-dana
     * @secure
     */
    panjarDompetControllerList: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/sumber-dana`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  keuanganPanjarPerjalanan = {
    /**
     * No description
     *
     * @tags Keuangan - Panjar Perjalanan
     * @name PanjarPertanggungjawabanControllerSubmit
     * @summary Ajukan pertanggungjawaban panjar (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/pengajuan-belanja/{id}/panjar/pertanggungjawaban
     * @secure
     */
    panjarPertanggungjawabanControllerSubmit: (
      id: string,
      data: {
        /** @min 0 */
        jumlah_realisasi: number;
        /** @min 0 */
        jumlah_pengembalian: number;
        /** @maxLength 500 */
        catatan?: string;
        /**
         * Dokumen pertanggungjawaban panjar PDF, maksimal 10 MB
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/panjar/pertanggungjawaban`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Panjar Perjalanan
     * @name PanjarReviewControllerReview
     * @summary Validasi pertanggungjawaban panjar oleh Keuangan - Penguji (Superadmin, Keuangan - Penguji)
     * @request POST:/api/pengajuan-belanja/{id}/panjar/review
     * @secure
     */
    panjarReviewControllerReview: (
      id: string,
      data: ReviewPanjarDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/panjar/review`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Panjar Perjalanan
     * @name PanjarPengembalianControllerReceive
     * @summary Catat penerimaan pengembalian panjar (Superadmin, Bendahara Pengeluaran)
     * @request POST:/api/pengajuan-belanja/{id}/panjar/pengembalian
     * @secure
     */
    panjarPengembalianControllerReceive: (
      id: string,
      data: {
        /** @maxLength 100 */
        nomor_penerimaan: string;
        /** @format date */
        tanggal_diterima: string;
        /** @format uuid */
        dana_tujuan_id: string;
        /** @maxLength 500 */
        catatan?: string;
        /**
         * Bukti penerimaan pengembalian PDF, maksimal 10 MB
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/panjar/pengembalian`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Panjar Perjalanan
     * @name PanjarDanaTambahanControllerBayar
     * @summary Cairkan dana tambahan panjar (Superadmin, Bendahara Pengeluaran)
     * @request POST:/api/pengajuan-belanja/{id}/panjar/dana-tambahan
     * @secure
     */
    panjarDanaTambahanControllerBayar: (
      id: string,
      data: {
        /**
         * Opsional. Kosongkan agar sistem membuat nomor otomatis (tahun + 6 digit urutan, mis. 2026000001).
         * @maxLength 100
         */
        nomor_pembayaran?: string;
        /** @format date */
        tanggal_bayar: string;
        /** @format uuid */
        dana_sumber_id: string;
        /** @maxLength 500 */
        catatan?: string;
        /**
         * Bukti pembayaran dana tambahan PDF, maksimal 10 MB
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengajuan-belanja/${id}/panjar/dana-tambahan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Panjar Perjalanan
     * @name PembayaranPreviewNumberControllerPreviewNumber
     * @summary Pratinjau nomor pembayaran (Superadmin, Bendahara Pengeluaran)
     * @request GET:/api/keuangan/pembayaran/nomor-preview
     * @secure
     */
    pembayaranPreviewNumberControllerPreviewNumber: (
      query?: {
        /**
         * Tanggal pembayaran yang direncanakan. Menentukan prefix tahun nomor.
         * @example "2026-10-26"
         */
        tanggal?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pembayaran/nomor-preview`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),
  };
  keuanganPermintaanPbj = {
    /**
     * No description
     *
     * @tags Keuangan - Permintaan PBJ
     * @name PermintaanPbjControllerList
     * @summary Daftar permintaan PBJ (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pbj
     * @secure
     */
    permintaanPbjControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        ro_id?: string;
        status?:
          | "TERCATAT"
          | "PROSES_PENGADAAN"
          | "SPK_TERSEDIA"
          | "SELESAI"
          | "DIBATALKAN";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pbj`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Permintaan PBJ
     * @name PermintaanPbjControllerCreate
     * @summary Catat permintaan PBJ (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/pbj
     * @secure
     */
    permintaanPbjControllerCreate: (
      data: CreatePermintaanPbjDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pbj`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Permintaan PBJ
     * @name PermintaanPbjControllerGet
     * @summary Detail permintaan PBJ (Superadmin, Koordinator, Subkoordinator, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pbj/{id}
     * @secure
     */
    permintaanPbjControllerGet: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pbj/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Permintaan PBJ
     * @name PermintaanPbjControllerUpdate
     * @summary Perbarui referensi permintaan PBJ (Superadmin, Koordinator, Subkoordinator)
     * @request PATCH:/api/pbj/{id}
     * @secure
     */
    permintaanPbjControllerUpdate: (
      id: string,
      data: UpdatePermintaanPbjDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pbj/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Permintaan PBJ
     * @name PermintaanPbjControllerUploadDocument
     * @summary Unggah dokumen permintaan PBJ (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/pbj/{id}/dokumen
     * @secure
     */
    permintaanPbjControllerUploadDocument: (
      id: string,
      data: {
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pbj/${id}/dokumen`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),
  };
  keuanganInvoiceDanSettlement = {
    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceListControllerList
     * @summary Daftar invoice (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/keuangan/invoice
     * @secure
     */
    invoiceListControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        status?: string;
        /** Filter jenis invoice */
        jenis?: string;
        /** Filter diposting / belum diposting */
        diposting?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceCreateInvoiceControllerCreateInvoice
     * @summary Terbitkan invoice (Superadmin, Keuangan - Billing)
     * @request POST:/api/keuangan/invoice
     * @secure
     */
    invoiceCreateInvoiceControllerCreateInvoice: (
      data: CreateInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceSummaryControllerSummary
     * @summary Rekap validasi penerimaan invoice (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/keuangan/invoice/summary
     * @secure
     */
    invoiceSummaryControllerSummary: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12. Kosong = seluruh tahun.
         * @example 11
         */
        bulan?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/summary`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceDetailControllerDetail
     * @summary Detail invoice (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/keuangan/invoice/detail/{id}
     * @secure
     */
    invoiceDetailControllerDetail: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/detail/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceTitipanPpnControllerTitipanPpn
     * @summary Saldo PPN titipan penerimaan (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/keuangan/invoice/ppn-titipan
     * @secure
     */
    invoiceTitipanPpnControllerTitipanPpn: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12. Kosong = seluruh tahun.
         * @example 11
         */
        bulan?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/ppn-titipan`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoicePreviewNumberControllerPreviewNumber
     * @summary Pratinjau nomor invoice (Superadmin, Keuangan - Billing)
     * @request GET:/api/keuangan/invoice/nomor-preview
     * @secure
     */
    invoicePreviewNumberControllerPreviewNumber: (
      query: {
        jenis: "PROYEK" | "RETAIL";
        /** Termin proyek (untuk jenis PROYEK). */
        termin_id?: string;
        /** Retail job (untuk jenis RETAIL). */
        retail_job_id?: string;
        /**
         * Kode program untuk generator nomor invoice (16 digit) dan kwitansi.
         * @example "5.09"
         */
        kode_program?: string;
        /**
         * Tanggal terbit rencana; menentukan periode urutan (YYMM).
         * @example "2026-10-26"
         */
        tanggal_terbit?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/nomor-preview`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceCreateMutasiControllerCreateMutasi
     * @summary Catat mutasi bank (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/keuangan/mutasi-bank
     * @secure
     */
    invoiceCreateMutasiControllerCreateMutasi: (
      data: {
        /** @format date */
        tanggal_transaksi: string;
        nominal: number;
        referensi_bank: string;
        nama_pengirim?: string;
        keterangan?: string;
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/mutasi-bank`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name MutasiBankListControllerList
     * @summary Daftar mutasi bank (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/keuangan/mutasi-bank
     * @secure
     */
    mutasiBankListControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        status?: string;
        /** @example "2026-11-01" */
        tanggal_dari?: string;
        /** @example "2026-11-30" */
        tanggal_sampai?: string;
        /** Hanya mutasi yang belum dicocokkan penuh */
        belum_dicocokkan?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/mutasi-bank`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceBayarControllerBayar
     * @summary Validasi pembayaran invoice (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/keuangan/invoice/{id}/bayar
     * @secure
     */
    invoiceBayarControllerBayar: (
      id: string,
      data: BayarInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/${id}/bayar`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoicePostingControllerSiapPosting
     * @summary Daftar invoice siap diposting lunas (Superadmin, Manager Operasional PILT)
     * @request GET:/api/keuangan/invoice/siap-posting
     * @secure
     */
    invoicePostingControllerSiapPosting: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12. Kosong = seluruh tahun.
         * @example 11
         */
        bulan?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/siap-posting`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoicePostingControllerPostingBatch
     * @summary Posting lunas batch invoice (Superadmin, Manager Operasional PILT)
     * @request POST:/api/keuangan/invoice/posting-batch
     * @secure
     */
    invoicePostingControllerPostingBatch: (
      data: PostingBatchInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/posting-batch`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoicePostingControllerPosting
     * @summary Posting lunas invoice (Superadmin, Manager Operasional PILT)
     * @request POST:/api/keuangan/invoice/{id}/posting
     * @secure
     */
    invoicePostingControllerPosting: (
      id: string,
      data: PostingInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/${id}/posting`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoicePostingControllerSelesaikanSelisih
     * @summary Selesaikan selisih penerimaan invoice (Superadmin, Manager Operasional PILT)
     * @request POST:/api/keuangan/invoice/{id}/selisih
     * @secure
     */
    invoicePostingControllerSelesaikanSelisih: (
      id: string,
      data: SelesaikanSelisihInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/${id}/selisih`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceCancelControllerBatal
     * @summary Batalkan invoice (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/keuangan/invoice/{id}/batal
     * @secure
     */
    invoiceCancelControllerBatal: (
      id: string,
      data: BatalkanInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice/${id}/batal`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  keuanganLaporanBendaharaPenerimaan = {
    /**
     * No description
     *
     * @tags Keuangan - Laporan Bendahara Penerimaan
     * @name InvoiceReportControllerSptj
     * @summary SPTJ Penerimaan (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
     * @request GET:/api/keuangan/laporan/sptj
     * @secure
     */
    invoiceReportControllerSptj: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12.
         * @example 10
         */
        bulan?: number;
        /**
         * 1-4. Diabaikan jika bulan diisi.
         * @example 4
         */
        triwulan?: number;
        /**
         * Filter kode program (opsional).
         * @example "5.09"
         */
        kode_program?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/laporan/sptj`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Laporan Bendahara Penerimaan
     * @name InvoiceReportControllerExportSptj
     * @summary Export SPTJ Penerimaan (Excel) (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
     * @request GET:/api/keuangan/laporan/sptj/export
     * @secure
     */
    invoiceReportControllerExportSptj: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12.
         * @example 10
         */
        bulan?: number;
        /**
         * 1-4. Diabaikan jika bulan diisi.
         * @example 4
         */
        triwulan?: number;
        /**
         * Filter kode program (opsional).
         * @example "5.09"
         */
        kode_program?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/laporan/sptj/export`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Laporan Bendahara Penerimaan
     * @name InvoiceReportControllerRealisasi
     * @summary Laporan Realisasi Penerimaan per MAK (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
     * @request GET:/api/keuangan/laporan/realisasi-penerimaan
     * @secure
     */
    invoiceReportControllerRealisasi: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12.
         * @example 10
         */
        bulan?: number;
        /**
         * 1-4. Diabaikan jika bulan diisi.
         * @example 4
         */
        triwulan?: number;
        /**
         * Filter kode program (opsional).
         * @example "5.09"
         */
        kode_program?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/laporan/realisasi-penerimaan`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Laporan Bendahara Penerimaan
     * @name InvoiceReportControllerExportRealisasi
     * @summary Export Laporan Realisasi Penerimaan (Excel) (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
     * @request GET:/api/keuangan/laporan/realisasi-penerimaan/export
     * @secure
     */
    invoiceReportControllerExportRealisasi: (
      query?: {
        /** @example 2026 */
        tahun?: number;
        /**
         * 1-12.
         * @example 10
         */
        bulan?: number;
        /**
         * 1-4. Diabaikan jika bulan diisi.
         * @example 4
         */
        triwulan?: number;
        /**
         * Filter kode program (opsional).
         * @example "5.09"
         */
        kode_program?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/laporan/realisasi-penerimaan/export`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Laporan Bendahara Penerimaan
     * @name InvoiceReportControllerMapPendapatan
     * @summary Daftar MAP penerimaan (Superadmin, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
     * @request GET:/api/keuangan/laporan/map-pendapatan
     * @secure
     */
    invoiceReportControllerMapPendapatan: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/keuangan/laporan/map-pendapatan`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  keuanganPengajuanInvoiceJob = {
    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestCreateControllerCreate
     * @summary Ajukan invoice untuk Job proyek (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU))
     * @request POST:/api/keuangan/pengajuan-invoice
     * @secure
     */
    invoiceRequestCreateControllerCreate: (
      data: SubmitInvoiceRequestDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestListControllerList
     * @summary Daftar pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU), Keuangan - Penguji, Keuangan - Billing)
     * @request GET:/api/keuangan/pengajuan-invoice
     * @secure
     */
    invoiceRequestListControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        status?: string;
        /** Batasi daftar pengajuan ke satu proyek. */
        proyek_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestDetailControllerDetail
     * @summary Detail pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU), Keuangan - Penguji, Keuangan - Billing)
     * @request GET:/api/keuangan/pengajuan-invoice/{id}
     * @secure
     */
    invoiceRequestDetailControllerDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestCorrectionControllerCorrection
     * @summary Kembalikan pengajuan invoice untuk perbaikan (Superadmin, Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice/{id}/perbaikan
     * @secure
     */
    invoiceRequestCorrectionControllerCorrection: (
      id: string,
      data: InvoiceCorrectionBodyDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/perbaikan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestResubmitControllerResubmit
     * @summary Kirim ulang perbaikan pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU))
     * @request PUT:/api/keuangan/pengajuan-invoice/{id}/kirim-ulang
     * @secure
     */
    invoiceRequestResubmitControllerResubmit: (
      id: string,
      data: SubmitInvoiceRequestDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/kirim-ulang`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestDraftProformaControllerPrepare
     * @summary Billing menyiapkan draft proforma dan mengirimkannya ke validasi berjenjang (Superadmin, Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice/{id}/draft-proforma
     * @secure
     */
    invoiceRequestDraftProformaControllerPrepare: (
      id: string,
      data: InvoiceProformaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/draft-proforma`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestIssueControllerIssue
     * @summary Penguji menerbitkan invoice resmi dari proforma Job (Superadmin, Keuangan - Penguji)
     * @request POST:/api/keuangan/pengajuan-invoice/{id}/terbitkan
     * @secure
     */
    invoiceRequestIssueControllerIssue: (
      id: string,
      data: IssueRequestedInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/terbitkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestProjectOptionsControllerOptions
     * @summary Lihat Job dan termin yang dapat diajukan invoice (Superadmin, Koordinator, Subkoordinator, Admin Pembagian Job (PJU))
     * @request GET:/api/keuangan/pengajuan-invoice/proyek/{id}/options
     * @secure
     */
    invoiceRequestProjectOptionsControllerOptions: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/proyek/${id}/options`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  keuanganPengajuanProformaRetail = {
    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerSubmit
     * @summary PJU Admin mengajukan proforma untuk Retail Job yang sudah selesai teknis (Superadmin, Admin Pembagian Job (PJU))
     * @request POST:/api/keuangan/pengajuan-invoice-retail/job/{jobId}
     * @secure
     */
    retailInvoiceRequestControllerSubmit: (
      jobId: string,
      data: SubmitRetailInvoiceRequestDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/job/${jobId}`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerList
     * @summary Antrean pengajuan proforma Retail untuk PJU Admin, Billing, dan Penguji (Superadmin, Admin Pembagian Job (PJU), Keuangan - Billing, Keuangan - Penguji)
     * @request GET:/api/keuangan/pengajuan-invoice-retail
     * @secure
     */
    retailInvoiceRequestControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        status?: string;
        /** Batasi daftar pengajuan ke satu proyek. */
        proyek_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerDetail
     * @summary Detail pengajuan proforma Retail (Superadmin, Admin Pembagian Job (PJU), Keuangan - Billing, Keuangan - Penguji)
     * @request GET:/api/keuangan/pengajuan-invoice-retail/{id}
     * @secure
     */
    retailInvoiceRequestControllerDetail: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerCorrection
     * @summary Billing mengembalikan pengajuan proforma Retail untuk perbaikan (Superadmin, Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/perbaikan
     * @secure
     */
    retailInvoiceRequestControllerCorrection: (
      id: string,
      data: InvoiceRequestCorrectionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/perbaikan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerResubmit
     * @summary PJU Admin mengirim ulang perbaikan pengajuan proforma Retail (Superadmin, Admin Pembagian Job (PJU))
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/kirim-ulang
     * @secure
     */
    retailInvoiceRequestControllerResubmit: (
      id: string,
      data: SubmitRetailInvoiceRequestDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/kirim-ulang`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerPrepareProforma
     * @summary Billing menyiapkan draft proforma Retail untuk validasi berjenjang (Superadmin, Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/draft-proforma
     * @secure
     */
    retailInvoiceRequestControllerPrepareProforma: (
      id: string,
      data: InvoiceProformaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/draft-proforma`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Proforma Retail
     * @name RetailInvoiceRequestControllerIssueInvoice
     * @summary Penguji menerbitkan invoice akhir Retail setelah validasi dan merekonsiliasi uang muka (Superadmin, Keuangan - Penguji)
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/terbitkan
     * @secure
     */
    retailInvoiceRequestControllerIssueInvoice: (
      id: string,
      data: IssueRequestedInvoiceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/terbitkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  keuanganPiutang = {
    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerList
     * @summary Daftar tagihan piutang aktif (Superadmin, Bendahara Pendapatan)
     * @request GET:/api/piutang
     * @secure
     */
    piutangControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        jatuh_tempo?: "TERLAMBAT" | "BELUM_JATUH_TEMPO" | "TANPA_JATUH_TEMPO";
        sumber?: "PROYEK" | "RETAIL" | "PENYEWAAN";
        status_surat?: "TANPA_SURAT" | "KONSEP" | "DITERBITKAN";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/piutang`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerSummary
     * @summary Ringkasan piutang aktif (Superadmin, Bendahara Pendapatan)
     * @request GET:/api/piutang/ringkasan
     * @secure
     */
    piutangControllerSummary: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/piutang/ringkasan`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerLetters
     * @summary Daftar konsep dan riwayat surat piutang (Superadmin, Bendahara Pendapatan)
     * @request GET:/api/piutang/surat
     * @secure
     */
    piutangControllerLetters: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        tahap?: "PIUTANG_1" | "PIUTANG_2" | "PIUTANG_3";
        status?: "KONSEP" | "DITERBITKAN";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/piutang/surat`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerCreateLetters
     * @summary Buat konsep surat piutang per invoice (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/piutang/surat
     * @secure
     */
    piutangControllerCreateLetters: (
      data: BuatSuratPiutangDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/piutang/surat`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerDetail
     * @summary Detail tagihan dan riwayat surat piutang (Superadmin, Bendahara Pendapatan)
     * @request GET:/api/piutang/{invoiceId}
     * @secure
     */
    piutangControllerDetail: (invoiceId: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/piutang/${invoiceId}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Piutang
     * @name PiutangControllerMarkIssued
     * @summary Tandai surat piutang telah diterbitkan (Superadmin, Bendahara Pendapatan)
     * @request PATCH:/api/piutang/surat/{id}/terbitkan
     * @secure
     */
    piutangControllerMarkIssued: (
      id: string,
      data: TerbitkanSuratPiutangDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/piutang/surat/${id}/terbitkan`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  keuanganFakturPajak = {
    /**
     * No description
     *
     * @tags Keuangan - Faktur Pajak
     * @name InvoiceTaxControllerList
     * @summary Daftar Faktur Pajak invoice (Superadmin, Keuangan - Billing)
     * @request GET:/api/keuangan/faktur-pajak
     * @secure
     */
    invoiceTaxControllerList: (
      query: {
        q: string;
        status: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/faktur-pajak`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Faktur Pajak
     * @name InvoiceTaxControllerRecordBeforeInvoice
     * @summary Mencatat Faktur Pajak setelah konfirmasi proforma dan sebelum invoice resmi (Superadmin, Keuangan - Billing)
     * @request PATCH:/api/keuangan/faktur-pajak/pengajuan/{sourceType}/{sourceId}
     * @secure
     */
    invoiceTaxControllerRecordBeforeInvoice: (
      sourceType: string,
      sourceId: string,
      data: {
        status_faktur_pajak: "TERBIT" | "TIDAK_DIPERLUKAN";
        /** @format date */
        tanggal_faktur_pajak?: string;
        /** @example "04002600420989765" */
        nsfp?: string;
        alasan_faktur_tidak_diperlukan?: string;
        /**
         * PDF faktur pajak, maksimal 10 MB
         * @format binary
         */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/faktur-pajak/pengajuan/${sourceType}/${sourceId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Faktur Pajak
     * @name InvoiceTaxControllerRecord
     * @summary Mencatat atau memperbarui Faktur Pajak invoice (Superadmin, Keuangan - Billing)
     * @request PATCH:/api/keuangan/faktur-pajak/{invoiceId}
     * @secure
     */
    invoiceTaxControllerRecord: (
      invoiceId: string,
      data: {
        status_faktur_pajak: "TERBIT" | "TIDAK_DIPERLUKAN";
        /** @format date */
        tanggal_faktur_pajak?: string;
        /** @example "04002600420989765" */
        nsfp?: string;
        alasan_faktur_tidak_diperlukan?: string;
        /**
         * PDF faktur pajak, maksimal 10 MB
         * @format binary
         */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/faktur-pajak/${invoiceId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),
  };
  keuanganVerifikasiInvoice = {
    /**
     * No description
     *
     * @tags Keuangan - Verifikasi Invoice
     * @name InvoiceCheckpointControllerList
     * @summary Antrean verifikasi keuangan dan operasional invoice (Superadmin, Keuangan - Penguji, Keuangan - Billing, Subkoordinator Keuangan, Kepala Bagian Umum, Bendahara Pendapatan, Admin Pembagian Job (PJU), Manager Operasional PILT)
     * @request GET:/api/keuangan/invoice-checkpoint
     * @secure
     */
    invoiceCheckpointControllerList: (
      query?: {
        /** @default "MENUNGGU" */
        status?: "MENUNGGU" | "DISETUJUI" | "DIKEMBALIKAN" | "SEMUA";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice-checkpoint`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Verifikasi Invoice
     * @name InvoiceCheckpointControllerDecide
     * @summary Memproses checkpoint verifikasi invoice (Superadmin, Keuangan - Penguji, Keuangan - Billing, Subkoordinator Keuangan, Kepala Bagian Umum, Bendahara Pendapatan, Admin Pembagian Job (PJU), Manager Operasional PILT)
     * @request PATCH:/api/keuangan/invoice-checkpoint/{id}
     * @secure
     */
    invoiceCheckpointControllerDecide: (
      id: string,
      data: {
        keputusan: "DISETUJUI" | "DIKEMBALIKAN";
        catatan?: string;
        /**
         * Lampiran konfirmasi opsional, PDF/JPG/PNG maksimal 10MB
         * @format binary
         */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/invoice-checkpoint/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),
  };
  layananRetailNonRo = {
    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailUnitsControllerUnits
     * @summary Daftar unit pelaksana retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/units
     * @secure
     */
    retailUnitsControllerUnits: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/retail/units`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListJobsControllerListJobs
     * @summary Daftar job layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/jobs
     * @secure
     */
    retailListJobsControllerListJobs: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailCreateJobControllerCreateJob
     * @summary Inisiasi order layanan retail melalui PILT (Superadmin, PILT - Customer Service, Manager Operasional PILT)
     * @request POST:/api/retail/jobs
     * @secure
     */
    retailCreateJobControllerCreateJob: (
      data: CreateRetailJobDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListJobsControllerListKjlRequirements
     * @summary Daftar spesifikasi dan kesiapan KJL Retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/kebutuhan-kjl
     * @secure
     */
    retailListJobsControllerListKjlRequirements: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kebutuhan-kjl`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListJobsControllerListKjlValidationQueue
     * @summary Antrean KJL yang menunggu validasi Ketua Kelompok (Superadmin, Ketua Kelompok Pengujian)
     * @request GET:/api/retail/antrean-validasi-kjl
     * @secure
     */
    retailListJobsControllerListKjlValidationQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/antrean-validasi-kjl`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListJobsControllerListRoValidationQueue
     * @summary Antrean validasi rencana RO Retail sesuai urutan role (Superadmin, Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/retail/antrean-validasi-ro
     * @secure
     */
    retailListJobsControllerListRoValidationQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/antrean-validasi-ro`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListJobsControllerListAdvancePaymentQueue
     * @summary Antrean pembayaran uang muka yang dicatat Kasir PILT (Superadmin, Kasir PILT)
     * @request GET:/api/retail/antrean-pembayaran-dimuka
     * @secure
     */
    retailListJobsControllerListAdvancePaymentQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/antrean-pembayaran-dimuka`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailGetJobControllerGetJob
     * @summary Detail job layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/jobs/{id}
     * @secure
     */
    retailGetJobControllerGetJob: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailUpdateJobControllerUpdateJob
     * @summary Perbarui job dan status layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request PATCH:/api/retail/jobs/{id}
     * @secure
     */
    retailUpdateJobControllerUpdateJob: (
      id: string,
      data: UpdateRetailJobDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailSummaryControllerSummary
     * @summary Ringkasan tagihan dan penerimaan layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/summary
     * @secure
     */
    retailSummaryControllerSummary: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/retail/summary`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailUploadJobDocumentControllerUploadJobDocument
     * @summary Unggah dokumen job retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/documents/{jenis}
     * @secure
     */
    retailUploadJobDocumentControllerUploadJobDocument: (
      id: string,
      jenis: string,
      data: {
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/documents/${jenis}`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailRecordLhuHandoverControllerRecordLhuHandover
     * @summary Catat serah terima LHU layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/serah-terima-lhu
     * @secure
     */
    retailRecordLhuHandoverControllerRecordLhuHandover: (
      id: string,
      data: {
        /** @format binary */
        file: File;
        /** @format date */
        tanggal_serah_terima: string;
        /** @maxLength 200 */
        nama_penerima: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/serah-terima-lhu`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailRecordLhuHandoverControllerRecordResultHandover
     * @summary Catat serah terima LHU/LHS layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/serah-terima-hasil
     * @secure
     */
    retailRecordLhuHandoverControllerRecordResultHandover: (
      id: string,
      data: {
        /** @format binary */
        file: File;
        /** @format date */
        tanggal_serah_terima: string;
        /** @maxLength 200 */
        nama_penerima: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/serah-terima-hasil`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailJobEvidenceControllerUpload
     * @summary Simpan draft atau ajukan dokumen hasil Retail sesuai keluaran Job (Superadmin, Laboratorium, Ketua Kelompok Pengujian)
     * @request POST:/api/retail/jobs/{jobId}/bukti-hasil
     * @secure
     */
    retailJobEvidenceControllerUpload: (
      jobId: string,
      data: {
        /**
         * Wajib untuk keluaran selain LHU.
         * @format binary
         */
        file?: File;
        /** @format date */
        tanggal_laporan: string;
        /**
         * Nomor pada dokumen eksternal; LHU memakai nomor sistem.
         * @maxLength 100
         */
        nomor_laporan?: string;
        /** @maxLength 1000 */
        catatan_pengaju?: string;
        /**
         * Wajib untuk LHU.
         * @format uuid
         */
        verifikator_koordinator_id?: string;
        /** true menyimpan draf; false mengajukan draf tersimpan untuk verifikasi. */
        simpan_draft?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${jobId}/bukti-hasil`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailJobEvidenceControllerPreview
     * @summary Pratinjau PDF LHU Retail sebelum diajukan (Superadmin, Laboratorium)
     * @request POST:/api/retail/jobs/{jobId}/bukti-hasil/preview
     * @secure
     */
    retailJobEvidenceControllerPreview: (
      jobId: string,
      data: UploadJobEvidenceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${jobId}/bukti-hasil/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailJobEvidenceControllerReview
     * @summary Review dokumen hasil Retail sesuai alur keluarannya (Superadmin, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request POST:/api/retail/jobs/{jobId}/bukti-hasil/{evidenceId}/verifikasi
     * @secure
     */
    retailJobEvidenceControllerReview: (
      jobId: string,
      evidenceId: string,
      data: ReviewJobEvidenceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${jobId}/bukti-hasil/${evidenceId}/verifikasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailListExpensesControllerListExpenses
     * @summary Daftar pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/pengajuan-belanja
     * @secure
     */
    retailListExpensesControllerListExpenses: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailCreateExpenseControllerCreateExpense
     * @summary Ajukan belanja layanan retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/pengajuan-belanja
     * @secure
     */
    retailCreateExpenseControllerCreateExpense: (
      id: string,
      data: CreateRetailExpenseDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/pengajuan-belanja`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailReviewExpenseControllerReviewExpense
     * @summary Review pengajuan belanja retail (Superadmin, Keuangan - Penguji)
     * @request POST:/api/retail/pengajuan-belanja/{id}/review
     * @secure
     */
    retailReviewExpenseControllerReviewExpense: (
      id: string,
      data: ReviewRetailExpenseDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/review`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailUploadExpenseDocumentControllerUploadExpenseDocument
     * @summary Unggah dokumen pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/pengajuan-belanja/{id}/dokumen
     * @secure
     */
    retailUploadExpenseDocumentControllerUploadExpenseDocument: (
      id: string,
      data: {
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/dokumen`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailCancelExpenseControllerCancelExpense
     * @summary Batalkan pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service)
     * @request POST:/api/retail/pengajuan-belanja/{id}/batal
     * @secure
     */
    retailCancelExpenseControllerCancelExpense: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/batal`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailPayExpenseControllerPayExpense
     * @summary Bayar pengajuan belanja retail (Superadmin, Bendahara Pengeluaran)
     * @request POST:/api/retail/pengajuan-belanja/{id}/bayar
     * @secure
     */
    retailPayExpenseControllerPayExpense: (
      id: string,
      data: {
        /** Opsional. Kosongkan agar sistem membuat nomor otomatis (tahun + 6 digit urutan, mis. 2026000001). */
        nomor_pembayaran?: string;
        /** @format date */
        tanggal_bayar: string;
        catatan?: string;
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/bayar`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailValidasiKeuanganControllerValidate
     * @summary Validasi pengajuan retail oleh Subkoordinator Keuangan (Superadmin, Subkoordinator Keuangan)
     * @request POST:/api/retail/pengajuan-belanja/{id}/validasi-keuangan
     * @secure
     */
    retailValidasiKeuanganControllerValidate: (
      id: string,
      data: ReviewRetailExpenseDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/validasi-keuangan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail Non-RO
     * @name RetailValidasiKabagControllerValidate
     * @summary Validasi pengajuan retail oleh Kepala Bagian Umum (Superadmin, Kepala Bagian Umum)
     * @request POST:/api/retail/pengajuan-belanja/{id}/validasi-kabag
     * @secure
     */
    retailValidasiKabagControllerValidate: (
      id: string,
      data: ReviewRetailExpenseDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pengajuan-belanja/${id}/validasi-kabag`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  layananRetail = {
    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerListContracts
     * @summary Melihat daftar kontrak proyek dan Retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/kontrak
     * @secure
     */
    retailCommercialControllerListContracts: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        sumber?: "PROYEK" | "RETAIL";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerCreateContract
     * @summary PILT Customer Service mencatat kontrak Retail setelah KJL disetujui (Superadmin, PILT - Customer Service)
     * @request POST:/api/retail/kontrak
     * @secure
     */
    retailCommercialControllerCreateContract: (
      data: CreateRetailContractDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerListContractCandidates
     * @summary Memilih KJL Retail yang siap dibuatkan kontrak (Superadmin, PILT - Customer Service)
     * @request GET:/api/retail/kontrak/calon
     * @secure
     */
    retailCommercialControllerListContractCandidates: (
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak/calon`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerReserveContractId
     * @summary Menyiapkan ID arsip kontrak Retail untuk ditampilkan pada form (Superadmin, PILT - Customer Service)
     * @request POST:/api/retail/kontrak/id-reservasi
     * @secure
     */
    retailCommercialControllerReserveContractId: (
      data: ReserveRetailContractIdDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak/id-reservasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerListContractReferences
     * @summary Melihat kontrak induk milik klien yang sama (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/kontrak/referensi
     * @secure
     */
    retailCommercialControllerListContractReferences: (
      query: {
        /** ID Master Client untuk menyaring kontrak induk. */
        client_id: string;
        /** ID kontrak saat ini yang tidak ditampilkan sebagai calon induk. */
        exclude_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak/referensi`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerGetContract
     * @summary Melihat detail kontrak proyek dan Retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/kontrak/{id}
     * @secure
     */
    retailCommercialControllerGetContract: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerUpdateContract
     * @summary PILT Customer Service memperbarui kontrak sebelum pembayaran dimuka (Superadmin, PILT - Customer Service)
     * @request PATCH:/api/retail/kontrak/{id}
     * @secure
     */
    retailCommercialControllerUpdateContract: (
      id: string,
      data: SaveRetailContractDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/kontrak/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerListTariffs
     * @summary Lihat master tarif retail aktif (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Verifikator RO Teknis, Pemtek (PILT), Kasir PILT, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Manager Operasional PILT)
     * @request GET:/api/retail/tarif
     * @secure
     */
    retailCommercialControllerListTariffs: (
      query: {
        query: string;
        include_inactive: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/tarif`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerSubmitQuote
     * @summary Pemtek melengkapi metode, kelompok pengujian, dan pelaksana pada layanan Retail (Superadmin, Pemtek (PILT))
     * @request POST:/api/retail/jobs/{id}/penawaran-teknis
     * @secure
     */
    retailCommercialControllerSubmitQuote: (
      id: string,
      data: SubmitRetailQuoteDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/penawaran-teknis`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerSubmitServices
     * @summary PILT Customer Service memilih layanan dan tarif KJL untuk diteruskan ke Pemtek (Superadmin, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/layanan-kjl
     * @secure
     */
    retailCommercialControllerSubmitServices: (
      id: string,
      data: SubmitRetailServicesDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/layanan-kjl`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerReviewQuote
     * @summary Ketua Kelompok memvalidasi penawaran retail (Superadmin, Ketua Kelompok Pengujian)
     * @request POST:/api/retail/jobs/{id}/validasi-teknis
     * @secure
     */
    retailCommercialControllerReviewQuote: (
      id: string,
      data: ReviewRetailQuoteDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/validasi-teknis`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerSaveContract
     * @summary PILT Customer Service mencatat kontrak setelah Ketua Kelompok menyetujui KJL (Superadmin, PILT - Customer Service)
     * @request POST:/api/retail/jobs/{id}/kontrak
     * @secure
     */
    retailCommercialControllerSaveContract: (
      id: string,
      data: SaveRetailContractDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/kontrak`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerRecordAdvance
     * @summary Kasir PILT mencatat penerimaan uang muka retail non-VA (Superadmin, Kasir PILT)
     * @request POST:/api/retail/jobs/{id}/pembayaran-dimuka
     * @secure
     */
    retailCommercialControllerRecordAdvance: (
      id: string,
      data: {
        /** @format binary */
        file: File;
        /** @format date */
        tanggal: string;
        metode: "TRANSFER" | "EDC";
        nominal_bruto: number;
        referensi?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/pembayaran-dimuka`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerRequestRefund
     * @summary Kasir PILT mengajukan refund pembayaran retail (Superadmin, Kasir PILT)
     * @request POST:/api/retail/pembayaran-dimuka/{id}/refund
     * @secure
     */
    retailCommercialControllerRequestRefund: (
      id: string,
      data: RefundRetailAdvanceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pembayaran-dimuka/${id}/refund`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail
     * @name RetailCommercialControllerVerifyRefund
     * @summary Bendahara Penerimaan memvalidasi refund retail (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/retail/pembayaran-dimuka/{id}/refund/verifikasi
     * @secure
     */
    retailCommercialControllerVerifyRefund: (
      id: string,
      data: VerifyRefundRetailAdvanceDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pembayaran-dimuka/${id}/refund/verifikasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  layananRetailPembagianDpmDanRo = {
    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerGetPlan
     * @summary Melihat pembagian Job Retail dan proses validasi RO (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/retail/jobs/{id}/rencana-ro
     * @secure
     */
    retailRoPlanControllerGetPlan: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerSavePlan
     * @summary DPM menyusun pembagian nilai Job Retail dan RO/MAK (Superadmin, Koordinator, Subkoordinator)
     * @request PUT:/api/retail/jobs/{id}/rencana-ro
     * @secure
     */
    retailRoPlanControllerSavePlan: (
      id: string,
      data: SaveRetailRoPlanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerDpmOptions
     * @summary Memilih DPM untuk pembagian Job Retail (Superadmin, Koordinator, Subkoordinator)
     * @request GET:/api/retail/jobs/{id}/rencana-ro/dpm-options
     * @secure
     */
    retailRoPlanControllerDpmOptions: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/dpm-options`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerStartPlan
     * @summary Mengaktifkan pembagian untuk Job Retail lama yang belum memiliki RO atau belanja (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/mulai
     * @secure
     */
    retailRoPlanControllerStartPlan: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/mulai`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerSubmitPlan
     * @summary Pengaju menyelesaikan pembagian Job atau mengirim RO saja ke validasi jika RO dibuat (Superadmin, Admin Pembagian Job (PJU), PILT - Customer Service, Koordinator, Subkoordinator)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/kirim
     * @secure
     */
    retailRoPlanControllerSubmitPlan: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/kirim`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerSaveAllocationRo
     * @summary DPM mengisi RO/MAK untuk Job yang ditugaskan kepadanya (Superadmin, Koordinator, Subkoordinator)
     * @request PUT:/api/retail/jobs/{id}/rencana-ro/alokasi/{allocationId}
     * @secure
     */
    retailRoPlanControllerSaveAllocationRo: (
      id: string,
      allocationId: string,
      data: SaveRetailAllocationRoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/alokasi/${allocationId}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerSubmitAllocationRo
     * @summary DPM mengonfirmasi pembagian Job yang menjadi tanggung jawabnya; bukan tahap persetujuan (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/alokasi/{allocationId}/kirim
     * @secure
     */
    retailRoPlanControllerSubmitAllocationRo: (
      id: string,
      allocationId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/alokasi/${allocationId}/kirim`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerReviewTechnical
     * @summary Verifikator RO Teknis memeriksa rencana Retail (Superadmin, Verifikator RO Teknis)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/validasi-layanan
     * @secure
     */
    retailRoPlanControllerReviewTechnical: (
      id: string,
      data: ReviewRetailRoPlanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/validasi-layanan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerReviewGeneral
     * @summary Kepala Bagian Umum memeriksa rencana Retail (Superadmin, Kepala Bagian Umum)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/validasi-umum
     * @secure
     */
    retailRoPlanControllerReviewGeneral: (
      id: string,
      data: ReviewRetailRoPlanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/validasi-umum`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian DPM dan RO
     * @name RetailRoPlanControllerReviewLeadership
     * @summary Pimpinan menyetujui rencana Retail (Superadmin, Pimpinan)
     * @request POST:/api/retail/jobs/{id}/rencana-ro/validasi-pimpinan
     * @secure
     */
    retailRoPlanControllerReviewLeadership: (
      id: string,
      data: ReviewRetailRoPlanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/jobs/${id}/rencana-ro/validasi-pimpinan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  layananRetailPembagianPekerjaan = {
    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian Pekerjaan
     * @name RetailContractWorkControllerList
     * @summary Melihat daftar kontrak dan pekerjaan Retail yang dibagi dari kontrak (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/retail/pembagian-pekerjaan
     * @secure
     */
    retailContractWorkControllerList: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        /** @default "BELUM_DIVALIDASI" */
        status_validasi_kjl?: "BELUM_DIVALIDASI" | "SUDAH_DIVALIDASI" | "SEMUA";
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
          | "MENUNGGU_PILT_CS"
          | "MENUNGGU_PEMTEK"
          | "MENUNGGU_KETUA_KELOMPOK"
          | "PERLU_PERBAIKAN"
          | "DISETUJUI"
          | "DITOLAK"
          | "SUBKONTRAK";
        status_pembayaran_dimuka?:
          | "TIDAK_BERLAKU"
          | "BELUM_DIBAYAR"
          | "SEBAGIAN"
          | "LUNAS"
          | "REFUND_DIAJUKAN"
          | "REFUND_SEBAGIAN"
          | "REFUND_SELESAI";
        /** @default "BELUM_DICATAT" */
        filter_pencatatan_dimuka?: "BELUM_DICATAT" | "SUDAH_DICATAT" | "SEMUA";
        status_invoice?: "DRAFT" | "DITERBITKAN" | "LUNAS" | "DIBATALKAN";
        unit_pelaksana_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pembagian-pekerjaan`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Layanan Retail - Pembagian Pekerjaan
     * @name RetailContractWorkControllerDetail
     * @summary Melihat rincian pembagian Job dan RO pada kontrak Retail (Superadmin, Koordinator, Subkoordinator, PILT - Customer Service, Admin Pembagian Job (PJU), Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/retail/pembagian-pekerjaan/{contractId}
     * @secure
     */
    retailContractWorkControllerDetail: (
      contractId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/pembagian-pekerjaan/${contractId}`,
        method: "GET",
        secure: true,
        ...params,
      }),
  };
  pembukuanBukuKas = {
    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasListControllerList
     * @summary Daftar baris buku kas Bendahara Pengeluaran (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request GET:/api/pembukuan
     * @secure
     */
    bukuKasListControllerList: (
      query?: {
        /** @example "KAS_UMUM" */
        buku?: "KAS_UMUM" | "BANK" | "PANJAR" | "PAJAK";
        /** @example 2025 */
        tahun_fiscal?: number;
        /**
         * 1-12, kosong berarti satu tahun
         * @example 2
         */
        bulan?: number;
        /** @example "bayar listrik" */
        cari?: string;
        /**
         * @default 1
         * @example 1
         */
        page?: number;
        /**
         * @default 50
         * @example 50
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasCreateControllerCreate
     * @summary Tambah baris buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request POST:/api/pembukuan
     * @secure
     */
    bukuKasCreateControllerCreate: (
      data: CreateBukuKasDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasListControllerDetail
     * @summary Detail baris buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request GET:/api/pembukuan/detail/{id}
     * @secure
     */
    bukuKasListControllerDetail: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pembukuan/detail/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasRekapControllerRekap
     * @summary Rekap bulanan buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request GET:/api/pembukuan/rekap
     * @secure
     */
    bukuKasRekapControllerRekap: (
      query?: {
        /** @example 2025 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan/rekap`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasUpdateControllerUpdate
     * @summary Ubah baris buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request PATCH:/api/pembukuan/{id}
     * @secure
     */
    bukuKasUpdateControllerUpdate: (
      id: string,
      data: UpdateBukuKasDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasRemoveControllerRemove
     * @summary Hapus baris buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request DELETE:/api/pembukuan/{id}
     * @secure
     */
    bukuKasRemoveControllerRemove: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pembukuan/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasSaldoTarikControllerSetSaldoAwal
     * @summary Simpan saldo awal buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request POST:/api/pembukuan/saldo-awal
     * @secure
     */
    bukuKasSaldoTarikControllerSetSaldoAwal: (
      data: SetSaldoAwalBukuKasDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan/saldo-awal`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pembukuan - Buku Kas
     * @name BukuKasSaldoTarikControllerTarik
     * @summary Tarik transaksi arus kas keuangan ke buku kas (Superadmin, Bendahara Pengeluaran, Bendahara Pendapatan)
     * @request POST:/api/pembukuan/tarik-arus-kas
     * @secure
     */
    bukuKasSaldoTarikControllerTarik: (
      data: TarikBukuKasDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pembukuan/tarik-arus-kas`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterKlien = {
    /**
     * No description
     *
     * @tags Master - Klien
     * @name MasterClientFindAllControllerFindAll
     * @summary Get daftar klien proyek (Superadmin, PILT - Customer Service, Koordinator, Subkoordinator, Keuangan - Penguji, Keuangan - Billing, Bendahara Pendapatan, Bendahara Pengeluaran, Pimpinan, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/master-client
     * @secure
     */
    masterClientFindAllControllerFindAll: (
      query?: {
        /** Sertakan klien nonaktif untuk pengelolaan master */
        include_nonaktif?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-client`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Klien
     * @name MasterClientCreateControllerCreate
     * @summary Tambah klien proyek (Superadmin, PILT - Customer Service, Koordinator, Subkoordinator)
     * @request POST:/api/master-client
     * @secure
     */
    masterClientCreateControllerCreate: (
      data: CreateMasterClientDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-client`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Klien
     * @name MasterClientUpdateControllerUpdate
     * @summary Ubah atau ubah status klien (Superadmin, Koordinator, Subkoordinator)
     * @request PUT:/api/master-client/{id}
     * @secure
     */
    masterClientUpdateControllerUpdate: (
      id: string,
      data: UpdateMasterClientDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-client/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  pengujian = {
    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListJobs
     * @summary Antrean kerja Job Proyek dan Retail (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/jobs
     * @secure
     */
    pengujianControllerListJobs: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListWorkspaceJobs
     * @summary Daftar terpadu Job Proyek dan Retail (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan, Subkoordinator, Manager Operasional PILT, Pemtek (PILT), Kasir PILT, Keuangan - Billing, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - Penguji, Subkoordinator Keuangan, Kasubag Keuangan, Kepala Bagian Umum, Verifikator RO Teknis, Satuan Pengawasan Intern (SPI))
     * @request GET:/api/pengujian/workspace-jobs
     * @secure
     */
    pengujianControllerListWorkspaceJobs: (
      query: {
        query: string;
        sumber: string;
        page: string;
        limit: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/workspace-jobs`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListQueue
     * @summary Antrean Pengujian dengan filter dan pagination (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/antrean
     * @secure
     */
    pengujianControllerListQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/antrean`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListQueueUnits
     * @summary Pilihan unit untuk filter antrean Pengujian (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/unit-filter
     * @secure
     */
    pengujianControllerListQueueUnits: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pengujian/unit-filter`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerGetJobDetail
     * @summary Detail Job untuk antrean dan tindakan Pengujian (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/jobs/{source}/{jobId}
     * @secure
     */
    pengujianControllerGetJobDetail: (
      source: string,
      jobId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerMarkLhsReady
     * @summary Tandai pekerjaan teknis siap disusun menjadi LHS (Superadmin, Ketua Kelompok Pengujian)
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/siap-disusun-lhs
     * @secure
     */
    pengujianControllerMarkLhsReady: (
      source: string,
      jobId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/siap-disusun-lhs`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListReportVerifiers
     * @summary Pilihan Koordinator yang dapat memverifikasi LHU Job (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/jobs/{source}/{jobId}/verifikator-koordinator
     * @secure
     */
    pengujianControllerListReportVerifiers: (
      source: string,
      jobId: string,
      query: {
        alokasi: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/verifikator-koordinator`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListRetailLaboratories
     * @summary Laboratorium tujuan untuk Job Retail (Superadmin, Admin Pembagian Job (PJU), Ketua Kelompok Pengujian, Laboratorium)
     * @request GET:/api/pengujian/jobs/RETAIL/{jobId}/laboratorium
     * @secure
     */
    pengujianControllerListRetailLaboratories: (
      jobId: string,
      query: {
        alokasi: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/RETAIL/${jobId}/laboratorium`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerListAnalysts
     * @summary Daftar Analis untuk pembagian tugas (Superadmin, Admin Pembagian Job (PJU), Laboratorium, Pemtek (PILT), Ketua Kelompok Pengujian)
     * @request GET:/api/pengujian/analis
     * @secure
     */
    pengujianControllerListAnalysts: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/pengujian/analis`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerGetPerconto
     * @summary Detail penerimaan dan distribusi perconto (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
     * @request GET:/api/pengujian/perconto/{percontoId}
     * @secure
     */
    pengujianControllerGetPerconto: (
      percontoId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/perconto/${percontoId}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerReceivePerconto
     * @summary Catat perconto baru pada proyek/kontrak atau order Retail (Superadmin, PILT - Customer Service, Petugas Penerimaan Sampel (PILT))
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/perconto
     * @secure
     */
    pengujianControllerReceivePerconto: (
      source: string,
      jobId: string,
      data: TerimaPercontoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/perconto`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerHandoffPercontoToLab
     * @summary Serahkan perconto dari PJU/Kelompok kepada Laboratorium (Superadmin, Admin Pembagian Job (PJU), Ketua Kelompok Pengujian)
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/serah-terima-lab
     * @secure
     */
    pengujianControllerHandoffPercontoToLab: (
      source: string,
      jobId: string,
      data: SerahTerimaPercontoLabDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/serah-terima-lab`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerSavePercontoPlan
     * @summary Simpan rencana alokasi perconto untuk Job (Superadmin, Admin Pembagian Job (PJU), Laboratorium)
     * @request PUT:/api/pengujian/jobs/{source}/{jobId}/rencana-perconto
     * @secure
     */
    pengujianControllerSavePercontoPlan: (
      source: string,
      jobId: string,
      data: SimpanRencanaAlokasiPercontoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/rencana-perconto`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerRespondLabHandoff
     * @summary Konfirmasi atau tolak penerimaan perconto oleh Laboratorium (Superadmin, Laboratorium)
     * @request POST:/api/pengujian/serah-terima-lab/{handoffId}/respons
     * @secure
     */
    pengujianControllerRespondLabHandoff: (
      handoffId: string,
      data: KonfirmasiPercontoLabDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/serah-terima-lab/${handoffId}/respons`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerDistributePerconto
     * @summary Distribusikan perconto kepada Analis (Superadmin, Laboratorium)
     * @request POST:/api/pengujian/tugas/{taskId}/distribusi-perconto
     * @secure
     */
    pengujianControllerDistributePerconto: (
      taskId: string,
      data: DistribusiPercontoDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/distribusi-perconto`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerAcknowledgePerconto
     * @summary Konfirmasi penerimaan perconto oleh Analis (Superadmin, Analis)
     * @request POST:/api/pengujian/distribusi-perconto/{distributionId}/terima
     * @secure
     */
    pengujianControllerAcknowledgePerconto: (
      distributionId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/distribusi-perconto/${distributionId}/terima`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerCreateTask
     * @summary Bagikan tugas pengujian kepada Analis (Superadmin, Admin Pembagian Job (PJU), Laboratorium, Ketua Kelompok Pengujian)
     * @request POST:/api/pengujian/jobs/{source}/{jobId}/tugas
     * @secure
     */
    pengujianControllerCreateTask: (
      source: string,
      jobId: string,
      data: BuatTugasPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/jobs/${source}/${jobId}/tugas`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerSendRetailTaskToAnalyst
     * @summary Laboratorium mencatat persiapan Job Retail lalu meneruskannya kepada Analis (Superadmin, Laboratorium)
     * @request POST:/api/pengujian/tugas/{taskId}/retail-kirim-analis
     * @secure
     */
    pengujianControllerSendRetailTaskToAnalyst: (
      taskId: string,
      data: PersiapanJobRetailLabDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/retail-kirim-analis`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerWithdrawTask
     * @summary Tarik penugasan Analis yang belum dimulai (Superadmin, Admin Pembagian Job (PJU), Laboratorium, Ketua Kelompok Pengujian)
     * @request POST:/api/pengujian/tugas/{taskId}/tarik
     * @secure
     */
    pengujianControllerWithdrawTask: (
      taskId: string,
      data: TarikTugasPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/tarik`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerSubmitResult
     * @summary Kirim hasil kerja Analis (Superadmin, Analis)
     * @request POST:/api/pengujian/tugas/{taskId}/hasil
     * @secure
     */
    pengujianControllerSubmitResult: (
      taskId: string,
      data: {
        /** @maxLength 10000 */
        hasil?: string;
        /** @min 0.001 */
        jumlah_dikerjakan?: number;
        /** @maxLength 40 */
        satuan_dikerjakan?: string;
        /** @format binary */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/hasil`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerStartTask
     * @summary Mulai pengerjaan tugas oleh Analis (Superadmin, Analis)
     * @request POST:/api/pengujian/tugas/{taskId}/mulai
     * @secure
     */
    pengujianControllerStartTask: (
      taskId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/mulai`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Pengujian
     * @name PengujianControllerReviewTask
     * @summary Verifikasi hasil Job oleh Lab atau Ketua Kelompok sesuai tahap (Superadmin, Laboratorium, Ketua Kelompok Pengujian)
     * @request POST:/api/pengujian/tugas/{taskId}/verifikasi
     * @secure
     */
    pengujianControllerReviewTask: (
      taskId: string,
      data: ReviewTugasPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/pengujian/tugas/${taskId}/verifikasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  proyekRo = {
    /**
     * No description
     *
     * @tags Proyek & RO
     * @name ProyekRoValidationControllerQueue
     * @summary Antrean validasi RO Proyek dan Retail (Superadmin, Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request GET:/api/proyek-ro/antrean-validasi
     * @secure
     */
    proyekRoValidationControllerQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek-ro/antrean-validasi`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Proyek & RO
     * @name ProyekRoValidationControllerReview
     * @summary Validasi paket RO Proyek atau Retail pada tahap yang sedang berjalan (Superadmin, Verifikator RO Teknis, Kepala Bagian Umum, Pimpinan)
     * @request POST:/api/proyek-ro/{source}/{id}/validasi/{stage}
     * @secure
     */
    proyekRoValidationControllerReview: (
      source: string,
      id: string,
      stage: string,
      data: ProyekRoReviewDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek-ro/${source}/${id}/validasi/${stage}`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  masterReferensiPengujian = {
    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerFindAll
     * @summary Lihat master referensi pengujian aktif (Superadmin, PILT - Customer Service, Pemtek (PILT), Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Ketua Kelompok Pengujian)
     * @request GET:/api/master-pengujian/referensi
     * @secure
     */
    masterPengujianControllerFindAll: (
      query: {
        jenis:
          | "KELOMPOK"
          | "LABORATORIUM"
          | "PERCONTO"
          | "METODE_UJI"
          | "TARIF"
          | "PP_TARIF"
          | "MAPPING_PENGUJIAN";
        query?: string;
        /** @example 2026 */
        tahun_periode?: number;
        /** @default false */
        include_nonaktif?: boolean;
        /** @default 1 */
        page?: Object;
        /**
         * @max 100
         * @default 10
         */
        limit?: Object;
        status?: "AKTIF" | "NONAKTIF" | "DRAFT";
        unit_kerja_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/referensi`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerCreate
     * @summary Tambah master referensi pengujian (Superadmin)
     * @request POST:/api/master-pengujian/referensi
     * @secure
     */
    masterPengujianControllerCreate: (
      data: MasterPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/referensi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerPilihanPerconto
     * @summary Melihat pilihan produk dan sifat uji untuk KJL dan penerimaan perconto (Superadmin, Pemtek (PILT), PILT - Customer Service, Petugas Penerimaan Sampel (PILT))
     * @request GET:/api/master-pengujian/pilihan-perconto
     * @secure
     */
    masterPengujianControllerPilihanPerconto: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/master-pengujian/pilihan-perconto`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerKatalogAnalisis
     * @summary Menelusuri katalog analisis dan tarif (Superadmin)
     * @request GET:/api/master-pengujian/katalog-analisis
     * @secure
     */
    masterPengujianControllerKatalogAnalisis: (
      query?: {
        /** @example 2026 */
        tahun_periode?: number;
        /** @default "AKTIF" */
        status?: "AKTIF" | "NONAKTIF" | "SEMUA";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerCreateKatalogNode
     * @summary Menambah kelompok atau layanan pada katalog analisis (Superadmin)
     * @request POST:/api/master-pengujian/katalog-analisis/nodes
     * @secure
     */
    masterPengujianControllerCreateKatalogNode: (
      data: KatalogLayananNodeDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis/nodes`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerUpdateKatalogNode
     * @summary Mengubah nama atau status layanan pada katalog analisis (Superadmin)
     * @request PUT:/api/master-pengujian/katalog-analisis/nodes/{id}
     * @secure
     */
    masterPengujianControllerUpdateKatalogNode: (
      id: string,
      data: UpdateKatalogLayananNodeDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis/nodes/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerDeleteKatalogNode
     * @summary Menghapus node katalog yang belum digunakan (Superadmin)
     * @request DELETE:/api/master-pengujian/katalog-analisis/nodes/{id}
     * @secure
     */
    masterPengujianControllerDeleteKatalogNode: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis/nodes/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerCreateKatalogTarif
     * @summary Menambah tarif pada layanan katalog (Superadmin)
     * @request POST:/api/master-pengujian/katalog-analisis/nodes/{id}/tarif
     * @secure
     */
    masterPengujianControllerCreateKatalogTarif: (
      id: string,
      data: MasterPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis/nodes/${id}/tarif`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerMapAnalisisRootUnit
     * @summary Memetakan unit kerja pada kelompok katalog analisis (Superadmin)
     * @request PUT:/api/master-pengujian/katalog-analisis/pemetaan-unit
     * @secure
     */
    masterPengujianControllerMapAnalisisRootUnit: (
      data: MapAnalisisRootUnitDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/katalog-analisis/pemetaan-unit`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerListPersonel
     * @summary Melihat personel yang dapat ditetapkan ke kelompok pengujian (Superadmin)
     * @request GET:/api/master-pengujian/personel
     * @secure
     */
    masterPengujianControllerListPersonel: (
      query: {
        query: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/personel`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerUpdate
     * @summary Ubah master referensi pengujian (Superadmin)
     * @request PUT:/api/master-pengujian/referensi/{id}
     * @secure
     */
    masterPengujianControllerUpdate: (
      id: string,
      data: MasterPengujianDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/referensi/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerAddMember
     * @summary Menetapkan ketua atau anggota kelompok pengujian (Superadmin)
     * @request POST:/api/master-pengujian/kelompok/{id}/anggota
     * @secure
     */
    masterPengujianControllerAddMember: (
      id: string,
      data: KelompokAnggotaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/kelompok/${id}/anggota`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerUpdateMember
     * @summary Mengubah atau menonaktifkan anggota kelompok pengujian (Superadmin)
     * @request PATCH:/api/master-pengujian/kelompok/{id}/anggota/{anggotaId}
     * @secure
     */
    masterPengujianControllerUpdateMember: (
      id: string,
      anggotaId: string,
      data: UpdateKelompokAnggotaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-pengujian/kelompok/${id}/anggota/${anggotaId}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  keuanganPenyewaan = {
    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerOptions
     * @summary Memuat master dan referensi untuk Penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU), Superadmin, Keuangan - Billing, Bendahara Pendapatan, Kasir PILT, Ketua Kelompok Pengujian)
     * @request GET:/api/penyewaan/options
     * @secure
     */
    penyewaanControllerOptions: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/penyewaan/options`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerUploadContract
     * @summary Mengunggah dokumen kontrak penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU))
     * @request POST:/api/penyewaan/upload-kontrak
     * @secure
     */
    penyewaanControllerUploadContract: (
      data: {
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/upload-kontrak`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerCreateJenis
     * @summary Menambah jenis pelayanan penyewaan (Superadmin)
     * @request POST:/api/penyewaan/master/jenis
     * @secure
     */
    penyewaanControllerCreateJenis: (
      data: CreateJenisPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/jenis`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerUpdateJenis
     * @summary Mengubah jenis pelayanan penyewaan (Superadmin)
     * @request PUT:/api/penyewaan/master/jenis/{id}
     * @secure
     */
    penyewaanControllerUpdateJenis: (
      id: string,
      data: CreateJenisPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/jenis/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerSetJenisStatus
     * @summary Mengaktifkan atau menonaktifkan jenis pelayanan penyewaan (Superadmin)
     * @request PATCH:/api/penyewaan/master/jenis/{id}/status
     * @secure
     */
    penyewaanControllerSetJenisStatus: (
      id: string,
      data: StatusAktifPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/jenis/${id}/status`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerCreateLayanan
     * @summary Menambah layanan penyewaan (Superadmin)
     * @request POST:/api/penyewaan/master/layanan
     * @secure
     */
    penyewaanControllerCreateLayanan: (
      data: CreateLayananPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/layanan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerUpdateLayanan
     * @summary Mengubah layanan penyewaan (Superadmin)
     * @request PUT:/api/penyewaan/master/layanan/{id}
     * @secure
     */
    penyewaanControllerUpdateLayanan: (
      id: string,
      data: CreateLayananPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/layanan/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerSetLayananStatus
     * @summary Mengaktifkan atau menonaktifkan layanan penyewaan (Superadmin)
     * @request PATCH:/api/penyewaan/master/layanan/{id}/status
     * @secure
     */
    penyewaanControllerSetLayananStatus: (
      id: string,
      data: StatusAktifPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/master/layanan/${id}/status`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerListContracts
     * @summary Melihat daftar kontrak penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU), Superadmin, Keuangan - Billing, Bendahara Pendapatan, Kasir PILT, Ketua Kelompok Pengujian)
     * @request GET:/api/penyewaan/kontrak
     * @secure
     */
    penyewaanControllerListContracts: (
      query?: {
        query?: string;
        status?:
          | "DRAFT"
          | "AKTIF"
          | "SELESAI"
          | "DIBATALKAN"
          | "DIAJUKAN"
          | "PERLU_PERBAIKAN"
          | "PROFORMA_TERBIT"
          | "INVOICE_TERBIT"
          | "DITERBITKAN"
          | "SEBAGIAN_DIBAYAR"
          | "MENUNGGU_VERIFIKASI_OPERASIONAL"
          | "LUNAS";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerCreateContract
     * @summary Mencatat kontrak penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU))
     * @request POST:/api/penyewaan/kontrak
     * @secure
     */
    penyewaanControllerCreateContract: (
      data: CreateKontrakPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerReviewContract
     * @summary Menyetujui atau menolak kontrak Penyewaan (Superadmin, Ketua Kelompok Pengujian)
     * @request POST:/api/penyewaan/kontrak/{id}/validasi
     * @secure
     */
    penyewaanControllerReviewContract: (
      id: string,
      data: ReviewKontrakPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak/${id}/validasi`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerRecordContractAdvance
     * @summary Mencatat pembayaran dimuka setelah kontrak disetujui Ketua Kelompok (Superadmin, Kasir PILT)
     * @request POST:/api/penyewaan/kontrak/{id}/penerimaan-dimuka
     * @secure
     */
    penyewaanControllerRecordContractAdvance: (
      id: string,
      data: {
        metode?: "TRANSFER" | "EDC";
        /** @format date */
        tanggal_transaksi: string;
        /** @min 1 */
        nominal: number;
        referensi_bank: string;
        nama_pengirim?: string;
        keterangan?: string;
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak/${id}/penerimaan-dimuka`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerCompleteContract
     * @summary Menandai penggunaan kontrak Penyewaan selesai (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU))
     * @request POST:/api/penyewaan/kontrak/{id}/selesai
     * @secure
     */
    penyewaanControllerCompleteContract: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak/${id}/selesai`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerDetailContract
     * @summary Melihat detail kontrak penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU), Superadmin, Keuangan - Billing, Bendahara Pendapatan, Kasir PILT, Ketua Kelompok Pengujian)
     * @request GET:/api/penyewaan/kontrak/{id}
     * @secure
     */
    penyewaanControllerDetailContract: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerSubmitInvoiceRequest
     * @summary Mengajukan tagihan kontrak penyewaan ke Billing (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU))
     * @request POST:/api/penyewaan/kontrak/{id}/pengajuan-invoice
     * @secure
     */
    penyewaanControllerSubmitInvoiceRequest: (
      id: string,
      data: SubmitTagihanPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/kontrak/${id}/pengajuan-invoice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerListInvoiceRequests
     * @summary Melihat antrean tagihan penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU), Superadmin, Keuangan - Billing, Keuangan - Penguji, Bendahara Pendapatan)
     * @request GET:/api/penyewaan/pengajuan-invoice
     * @secure
     */
    penyewaanControllerListInvoiceRequests: (
      query?: {
        query?: string;
        status?:
          | "DRAFT"
          | "AKTIF"
          | "SELESAI"
          | "DIBATALKAN"
          | "DIAJUKAN"
          | "PERLU_PERBAIKAN"
          | "PROFORMA_TERBIT"
          | "INVOICE_TERBIT"
          | "DITERBITKAN"
          | "SEBAGIAN_DIBAYAR"
          | "MENUNGGU_VERIFIKASI_OPERASIONAL"
          | "LUNAS";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerPrepareInvoiceProforma
     * @summary Menyiapkan draft proforma Penyewaan untuk validasi berjenjang (Superadmin, Keuangan - Billing)
     * @request POST:/api/penyewaan/pengajuan-invoice/{id}/draft-proforma
     * @secure
     */
    penyewaanControllerPrepareInvoiceProforma: (
      id: string,
      data: ProformaPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice/${id}/draft-proforma`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerResubmitInvoiceRequest
     * @summary Mengirim ulang perbaikan pengajuan tagihan Penyewaan (Superadmin, PILT - Customer Service, Pemtek (PILT), Admin Pembagian Job (PJU))
     * @request PUT:/api/penyewaan/pengajuan-invoice/{id}/kirim-ulang
     * @secure
     */
    penyewaanControllerResubmitInvoiceRequest: (
      id: string,
      data: SubmitTagihanPenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice/${id}/kirim-ulang`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerRecordAdvance
     * @summary Mencatat penerimaan uang muka Penyewaan dari mutasi bank (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/penyewaan/pengajuan-invoice/{id}/penerimaan-dimuka
     * @secure
     */
    penyewaanControllerRecordAdvance: (
      id: string,
      data: {
        /** @format date */
        tanggal_transaksi: string;
        /** @min 1 */
        nominal: number;
        referensi_bank: string;
        nama_pengirim?: string;
        keterangan?: string;
        /** @format binary */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice/${id}/penerimaan-dimuka`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerReconcileAdvance
     * @summary Merekonsiliasi uang muka Penyewaan ke invoice akhir (Superadmin, Bendahara Pendapatan)
     * @request POST:/api/penyewaan/pengajuan-invoice/{id}/rekonsiliasi-dimuka
     * @secure
     */
    penyewaanControllerReconcileAdvance: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice/${id}/rekonsiliasi-dimuka`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Penyewaan
     * @name PenyewaanControllerIssueInvoice
     * @summary Penguji menerbitkan invoice resmi Penyewaan (Superadmin, Keuangan - Penguji)
     * @request POST:/api/penyewaan/pengajuan-invoice/{id}/terbitkan
     * @secure
     */
    penyewaanControllerIssueInvoice: (
      id: string,
      data: IssueInvoicePenyewaanDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/penyewaan/pengajuan-invoice/${id}/terbitkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
}
