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
  id: string;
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
  /** @example "KOOR-01" */
  kode_unit: string;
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
  /** ID pegawai kepala unit */
  id_kepala_unit?: string;
  /** @example "Bertanggung jawab atas SDM" */
  deskripsi?: string;
}

export interface UpdateUnitKerjaDto {
  nama_unit?: string;
  tipe_unit?: "KOORDINATOR" | "SUB_KOORDINATOR";
  id_parent_unit?: string;
  id_kepala_unit?: string;
  deskripsi?: string;
  status_aktif?: "AKTIF" | "NONAKTIF";
  program_nama?: "BU" | null;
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
    | "TENAGA_AHLI" | "SPECIAL_CASE"
    | null;
  nama_ro?: object | null;
  mak_id?: object | null;
  mak?: Record<string, any> | null;
  id_unit_koordinator?: string;
  plafon?: number;
  no_kontrak?: object | null;
  pj?: object | null;
  /** ID unit DPM penanggung jawab RO */
  unit_penanggung_jawab_id?: object | null;
  unit_kolaborasi_ids?: string[];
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
    | "TENAGA_AHLI" | "SPECIAL_CASE"
    | null;
  ada_sampel?: boolean | null;
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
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

export interface ProyekExtensionItemDto {
  id: string;
  /** @format date-time */
  berakhir_sk_sebelumnya: string;
  /** @format date-time */
  berakhir_sk_baru: string;
  alasan: string;
  file_dokumen: string;
  status: "DIAJUKAN" | "DISETUJUI_KARWAS" | "DITOLAK_KARWAS";
  /** @format date-time */
  diajukan_pada: string;
  diajukan_oleh?: object | null;
  diperiksa_pada?: object | null;
  diperiksa_oleh?: object | null;
  catatan_pemeriksa?: object | null;
}

export interface ProyekItemDto {
  id: string;
  /** Nomor order awal dari PILT untuk proyek */
  nomor_order_pilt?: object | null;
  nama_proyek: string;
  pakai_alokasi_job_termin?: boolean;
  tahun_fiscal: number;
  sumber_pendanaan?: object | null;
  pj_1?: object | null;
  pj_2?: object | null;
  nama_client?: object | null;
  client_id?: object | null;
  client?: object | null;
  no_kontrak?: object | null;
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
  perpanjangan_list?: ProyekExtensionItemDto[];
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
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
  /** ID reservasi preview nomor order yang disiapkan server */
  nomor_order_reservasi_id: string;
}

export interface RoInputDto {
  /** ID RO untuk mempertahankan data saat revisi */
  id?: string;
  /** ID Master MAK untuk RO */
  mak_id: string;
  /** ID unit koordinator pemilik RO */
  id_unit_koordinator: string;
  /** @example 500000000 */
  plafon: number;
  /** @example "KONTRAK/2026/001" */
  no_kontrak?: string;
  /** Unit kerja lain yang terlibat pada RO ini */
  unit_kolaborasi_ids?: string[];
  /** @example "Budi Santoso" */
  pj?: string;
  /** ID unit DPM yang bertanggung jawab atas RO */
  unit_penanggung_jawab_id?: string;
}

export interface JobProyekInputDto {
  /** ID Job untuk mempertahankan data saat revisi */
  id?: string;
  /** ID reservasi nomor Job otomatis untuk Job baru */
  nomor_job_reservasi_id?: string;
  /** @example "Pengujian Rheology" */
  nama_job: string;
  kategori_job:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI" | "SPECIAL_CASE";
  /** Apakah pekerjaan menggunakan sampel, jika relevan untuk kategori Job. */
  ada_sampel?: boolean | null;
  /** Keluaran Job bila belum dapat ditentukan otomatis. */
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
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
  pj_1?: string;
  pj_2?: string;
  nama_client?: string;
  /** Nomor kontrak proyek yang dibuat otomatis */
  no_kontrak?: string;
  /** Unit pengusul proyek */
  unit_pengusul_id?: string;
  /** Unit koordinator kolaborator proyek */
  unit_kolaborasi_ids?: string[];
  /** @example 1000000000 */
  nilai_kontrak?: number;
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
  /** @example "2026110001" */
  nomor_job: string;
}

export interface ProyekContractNumberReservationDto {
  /** @format uuid */
  id: string;
  /** @example "202602694" */
  no_kontrak: string;
}

export interface ProyekOrderNumberReservationDto {
  /** @format uuid */
  id: string;
  /** @example "20260001" */
  nomor_order: string;
}

export interface DpmProjectInfoDto {
  /** @example "Pengujian Rheology" */
  nama_proyek: string;
  /** Reservasi nomor kontrak yang dibuat oleh sistem */
  no_kontrak_reservasi_id?: string;
  /** @example "2026-01-01" */
  mulai_kontrak?: string;
  /** @example "2026-12-31" */
  berakhir_kontrak?: string;
  /** @example "Nama Penanggung Jawab 1" */
  pj_1?: string;
  /** @example "Nama Penanggung Jawab 2" */
  pj_2?: string;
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

export interface UnitJobAllocationDto {
  /** Job yang sudah dibuat dalam proyek ini untuk alokasi RO split */
  job_proyek_id?: string;
  /** Reservasi nomor Job untuk Job baru */
  nomor_job_reservasi_id?: string;
  /** @example "Pengujian Rheology" */
  nama_job?: string;
  kategori_job?:
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI" | "SPECIAL_CASE";
  /** DPM pemilik Job; hanya ditentukan DPM utama */
  unit_pemilik_id?: string;
  /**
   * Alokasi nilai kontrak netto untuk Job; hanya ditentukan DPM utama
   * @example 400000000
   */
  nilai_alokasi?: number;
  /** Apakah pekerjaan Job menggunakan sampel; menentukan jalur LHU (ya) atau LHS (tidak) pada acuan JLT */
  ada_sampel?: boolean | null;
  /** Keluaran Job bila belum dapat ditentukan otomatis. */
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
  /** Alokasi nominal Job ke setiap termin; wajib dikirim DPM utama pada mode mapping Job–Termin */
  termin_alokasi_list?: JobTerminAllocationInputDto[];
  /** RO milik DPM yang mengirim alokasi; kosong untuk Job yang dimiliki DPM lain */
  ro_list?: RoInputDto[];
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

export interface CreateProyekExtensionDto {
  /**
   * Tanggal akhir SK baru
   * @example "2027-03-31"
   */
  berakhir_sk_baru: string;
  /** @example "Pekerjaan pengujian belum selesai dan mendapat persetujuan perpanjangan dari klien." */
  alasan: string;
}

export interface ReviewProyekExtensionDto {
  disetujui: boolean;
  /** @maxLength 1000 */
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
  unit_koordinator_id: string;
  /** @format uuid */
  mak_id: string;
  /** @min 1 */
  plafon_diajukan: number;
  unit_kolaborasi_ids?: string[];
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
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI" | "SPECIAL_CASE";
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
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI" | "SPECIAL_CASE";
  /** @min 1 */
  nilai_alokasi: number;
}

export type ReviewJobEvidenceDto = object;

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
    | "TENAGA_AHLI" | "SPECIAL_CASE"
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
    | "TENAGA_AHLI" | "SPECIAL_CASE"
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
    | "LABORATORIUM"
    | "STUDI"
    | "KAJIAN"
    | "DOMINAN_LAB"
    | "DOMINAN_STUDI"
    | "KALIBRASI"
    | "TENAGA_AHLI" | "SPECIAL_CASE";
  ada_sampel?: boolean | null;
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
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
  id_rekening?: object | null;
  rekening_id?: object | null;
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
  /** ID rekening fisik sumber saldo dana */
  id_rekening?: string;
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
  /** ID rekening fisik sumber saldo dana */
  id_rekening?: string;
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
  /** @example ["SUPERADMIN","KEUANGAN"] */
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
    | "PILT"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEUANGAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_KARWAS"
    | "PIMPINAN"
    | "SPI";
  /** Role tambahan selain role default */
  roles?: (
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEUANGAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_KARWAS"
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
    | "PILT"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEUANGAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_KARWAS"
    | "PIMPINAN"
    | "SPI";
  /** Daftar role (termasuk default). Jika diisi, akan sync UserRole */
  roles?: (
    | "SUPERADMIN"
    | "KOORDINATOR"
    | "SUBKOOR"
    | "PILT"
    | "PILT_PENERIMAAN_SAMPEL"
    | "PILT_PEMTEK"
    | "PILT_KASIR"
    | "PJU_ADMIN"
    | "LABORATORIUM"
    | "ANALIS"
    | "KETUA_KELOMPOK"
    | "KARYAWAN"
    | "KEUANGAN"
    | "KEU_BILLING"
    | "KEU_BENDAHARA"
    | "KEU_BENDAHARA_PENGELUARAN"
    | "KEU_BENDAHARA_PENDAPATAN"
    | "KEU_KARWAS"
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
  /** Master rekening tujuan distribusi margin */
  rekening_id?: string;
}

export interface CreateMasterRekeningDto {
  /** @example "Bank Mandiri" */
  nama_bank: string;
  /** @example "1010002727772" */
  nomor_rekening: string;
  /** @example "RPL 019 BLU LEMIGAS UNTUK OPS P." */
  nama_rekening: string;
}

export interface UpdateMasterRekeningDto {
  /** @example "Bank Mandiri" */
  nama_bank?: string;
  /** @example "1010002727772" */
  nomor_rekening?: string;
  /** @example "RPL 019 BLU LEMIGAS UNTUK OPS P." */
  nama_rekening?: string;
  /** @example true */
  status_aktif?: boolean;
}

export interface CreateRekonsiliasiBankDto {
  /** ID rekening fisik */
  rekening_id: string;
  /**
   * Saldo rekening koran dalam Rupiah
   * @example 106397603988
   */
  saldo_bank: number;
  /** @example "Pajak belum disetor" */
  keterangan?: string;
  /**
   * Default hari ini
   * @example "2026-10-10"
   */
  tanggal_rekonsiliasi?: string;
  /**
   * Default tahun dari tanggal rekonsiliasi
   * @example 2026
   */
  tahun_fiscal?: number;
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
   * Nomor referensi invoice (16 digit). Bila kosong, sistem membuat otomatis dari kode_program.
   * @example "8868050926100114"
   */
  nomor_invoice?: string;
  /**
   * Kode program untuk generator nomor invoice (16 digit) dan kwitansi.
   * @example "5.09"
   */
  kode_program?: string;
  /** @example "INV/5.09.00/26100114" */
  no_kwitansi?: string;
  /** @example "04002600420989765" */
  nsfp?: string;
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
  /**
   * Nilai netto Job dalam mata uang kontrak
   * @example 60000000
   */
  nilai_netto: number;
}

export interface SubmitInvoiceRequestDto {
  /** Proyek sumber tagihan */
  proyek_id: string;
  /** Termin kontrak yang dikurangi oleh invoice ini */
  termin_id: string;
  /** Satu pengajuan invoice hanya untuk satu Job. */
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

export interface SubmitRetailInvoiceRequestDto {
  /** Catatan PJU Admin untuk Billing. */
  catatan_pemohon?: string;
}

export interface InvoiceRequestCorrectionDto {
  /** @example "Mohon perbaiki nama penerima invoice." */
  catatan_billing: string;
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
  unit_pelaksana_id: string;
  client_id: string;
  kategori_job: "LABORATORIUM" | "STUDI" | "KAJIAN" | "DOMINAN_LAB" | "DOMINAN_STUDI" | "KALIBRASI" | "TENAGA_AHLI" | "SPECIAL_CASE";
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
  nomor_surat_permohonan?: string;
  /**
   * Pilih jalur hasil. Dengan sampel menghasilkan LHU; tanpa sampel menghasilkan LHS.
   * @default true
   */
  ada_sampel?: boolean | null;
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
  /** Jalur hasil pengujian; tidak dapat diubah setelah laporan diajukan. */
  kategori_job?: "LABORATORIUM" | "STUDI" | "KAJIAN" | "DOMINAN_LAB" | "DOMINAN_STUDI" | "KALIBRASI" | "TENAGA_AHLI" | "SPECIAL_CASE";
  jenis_bukti_hasil?: "LHU" | "LHS" | "SERTIFIKAT_KALIBRASI" | "LAPORAN_TENAGA_AHLI" | "DOKUMEN_HASIL" | null;
  ada_sampel?: boolean | null;
  nama_pelanggan?: string;
  alamat_pelanggan?: string;
  npwp_pelanggan?: string;
  referensi_kontrak?: string;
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

export interface RetailTariffDto {
  /** @example "KIMIA-001" */
  kode: string;
  nama_layanan: string;
  kategori?: string;
  parameter_uji?: string;
  metode_uji?: string;
  /**
   * Satuan tarif sumber; disimpan apa adanya.
   * @example "Per Permohonan"
   */
  satuan: string;
  /** @example 1250000 */
  tarif: number;
  /** Batas bawah tarif yang diperbolehkan untuk layanan berjangkau harga. */
  harga_min?: object;
  /** Batas atas tarif yang diperbolehkan untuk layanan berjangkau harga. */
  harga_max?: object;
  /** @example 2026 */
  tahun_periode?: number;
  /** @default true */
  status_aktif?: boolean;
}

export interface RetailQuoteItemDto {
  tarif_retail_id: string;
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

export interface ReviewRetailQuoteDto {
  keputusan: "DISETUJUI" | "PERLU_PERBAIKAN" | "DITOLAK" | "SUBKONTRAK";
  catatan?: string;
}

export interface RefundRetailAdvanceDto {
  alasan: string;
}

export interface VerifyRefundRetailAdvanceDto {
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

export type TarikTugasPengujianDto = object;

export type ReviewTugasPengujianDto = object;

export type Object = object;

export interface MapAnalisisRootUnitDto {
  /** @example "JASA LABORATORIUM EKSPLORASI" */
  root: string;
  /** @example 2026 */
  tahun_periode: number;
  /** Kosongkan untuk melepas pemetaan unit. */
  unit_kerja_id?: object | null;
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
  parent_id?: object;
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
  path_layanan?: string;
  /** @default false */
  status_aktif?: boolean;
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
     * @summary Get daftar pegawai (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Get detail pegawai (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Get daftar unit kerja (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Get unit koordinator untuk kolaborasi proyek (Superadmin, PILT / Front Office, Koordinator, Subkoordinator)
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
     * @summary Get struktur organisasi (tree) (Superadmin, Koordinator, Keuangan (Legacy))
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
  };
  masterProyek = {
    /**
     * No description
     *
     * @tags Master - Proyek
     * @name ProyekGetDataControllerGetData
     * @summary Get daftar proyek (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Keuangan (Legacy), Keuangan - KARWAS, Pimpinan, Laboratorium, Ketua Kelompok Pengujian)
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
     * @summary Inisiasi proyek dengan nomor order PILT (Superadmin, PILT / Front Office, Koordinator, Subkoordinator)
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
     * @summary Get antrean termin proyek untuk Billing dan Keuangan (Legacy) (Superadmin, Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Get detail proyek (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - KARWAS, Pimpinan, Laboratorium, Ketua Kelompok Pengujian)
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
     * @summary Get daftar termin proyek (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Pimpinan)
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
     * @summary Get distribusi margin proyek (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Pimpinan)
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
     * @name ProyekReserveJobNumberControllerReserve
     * @summary Siapkan nomor Job otomatis (Superadmin, Koordinator, Subkoordinator)
     * @request POST:/api/proyek/job-number/reserve
     * @secure
     */
    proyekReserveJobNumberControllerReserve: (params: RequestParams = {}) =>
      this.request<
        StandartResponseCreate & {
          data?: JobProyekNumberReservationDto;
        },
        void
      >({
        path: `/api/proyek/job-number/reserve`,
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
     * @summary Siapkan preview nomor order untuk inisiasi PILT (Superadmin, PILT / Front Office, Koordinator, Subkoordinator)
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
     * @summary Kirim alokasi Job dan RO unit DPM (Superadmin, Koordinator, Subkoordinator)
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
     * @summary Validasi Koordinator Layanan proyek (Superadmin, Koordinator)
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
     * @summary Validasi Bagian Umum proyek (Superadmin, Koordinator)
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
     * @name ProyekExtensionCreateControllerCreate
     * @summary Ajukan perpanjangan masa SK proyek (Superadmin, Koordinator)
     * @request POST:/api/proyek/{id}/perpanjangan
     * @secure
     */
    proyekExtensionCreateControllerCreate: (
      id: string,
      data: CreateProyekExtensionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/perpanjangan`,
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
     * @name ProyekExtensionReviewControllerReview
     * @summary Tinjau perpanjangan masa SK proyek (Superadmin, Keuangan - KARWAS)
     * @request PATCH:/api/proyek/{id}/perpanjangan/{perpanjanganId}/review
     * @secure
     */
    proyekExtensionReviewControllerReview: (
      id: string,
      perpanjanganId: string,
      data: ReviewProyekExtensionDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/${id}/perpanjangan/${perpanjanganId}/review`,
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
     * @name ProyekExtensionQueueControllerGetQueue
     * @summary Daftar antrean perpanjangan masa SK proyek (Superadmin, Keuangan - KARWAS)
     * @request GET:/api/proyek/perpanjangan/antrean
     * @secure
     */
    proyekExtensionQueueControllerGetQueue: (
      query?: {
        /** Pencarian / filter bebas */
        query?: string;
        /** @default 10 */
        limit?: number;
        /** @default 1 */
        page?: number;
        status?: "DIAJUKAN" | "DISETUJUI_KARWAS" | "DITOLAK_KARWAS";
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/proyek/perpanjangan/antrean`,
        method: "GET",
        query: query,
        secure: true,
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
     * @summary Daftar antrean revisi RO aktif (Superadmin, Koordinator, Subkoordinator, Pimpinan)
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
     * @summary Validasi revisi RO aktif Koordinator Layanan (Superadmin, Koordinator)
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
     * @summary Validasi revisi RO aktif Bagian Umum (Superadmin, Koordinator)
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
     * @summary Unggah LHU/LHS Job (Superadmin, Laboratorium)
     * @request POST:/api/proyek/jobs/{jobId}/bukti-hasil
     * @secure
     */
    jobEvidenceControllerUpload: (
      jobId: string,
      data: {
        /** @format binary */
        file: File;
        /** @format date */
        tanggal_laporan: string;
        /** @maxLength 1000 */
        catatan_pengaju?: string;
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
  masterRo = {
    /**
     * No description
     *
     * @tags Master - RO
     * @name RoGetDataControllerGetData
     * @summary Get daftar RO (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Pimpinan)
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
     * @summary Get detail RO (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Pimpinan)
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
     * @summary Get ledger RO (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy))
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
     * @summary List transaksi RO (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Get daftar dana operasional (Superadmin, Koordinator, Keuangan (Legacy), Keuangan - Bendahara, Keuangan - KARWAS)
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
     * @summary Get detail dana operasional (Superadmin, Koordinator, Keuangan (Legacy), Keuangan - Bendahara, Keuangan - KARWAS, Pimpinan)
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
     * @summary Get ledger Dana Operasional (Superadmin, Koordinator, Keuangan (Legacy), Keuangan - Bendahara, Keuangan - KARWAS)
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
     * @summary List transaksi dana (Superadmin, Koordinator, Keuangan (Legacy), Keuangan - KARWAS)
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
     * @summary Tambah transaksi dana (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Update transaksi dana (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Hapus transaksi dana (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Unggah bukti transaksi dana (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Dashboard keuangan (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Keuangan - KARWAS)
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
     * @summary Monev keuangan KARWAS (Superadmin, Keuangan - KARWAS)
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
          | "PILT"
          | "PILT_PENERIMAAN_SAMPEL"
          | "PILT_PEMTEK"
          | "PILT_KASIR"
          | "PJU_ADMIN"
          | "LABORATORIUM"
          | "ANALIS"
          | "KETUA_KELOMPOK"
          | "KARYAWAN"
          | "KEUANGAN"
          | "KEU_BILLING"
          | "KEU_BENDAHARA"
          | "KEU_BENDAHARA_PENGELUARAN"
          | "KEU_BENDAHARA_PENDAPATAN"
          | "KEU_KARWAS"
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
     * @summary Profil saya (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Keuangan - KARWAS, Pimpinan, Satuan Pengawasan Intern (SPI), Karyawan)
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
    fileControllerGetFile: (path: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/uploaded/${path}`,
        method: "GET",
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
     * @summary Get available funding sources scoped by unit (Superadmin, Koordinator, Keuangan (Legacy))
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
     * @summary Get daftar pengaturan margin (Superadmin, Koordinator, Keuangan (Legacy), Pimpinan)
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
  masterRekeningBank = {
    /**
     * No description
     *
     * @tags Master - Rekening Bank
     * @name MasterRekeningFindAllControllerFindAll
     * @summary Get daftar rekening bank (Superadmin, Koordinator, Keuangan (Legacy), Keuangan - Bendahara, Bendahara Pendapatan)
     * @request GET:/api/master-rekening
     * @secure
     */
    masterRekeningFindAllControllerFindAll: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/master-rekening`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Rekening Bank
     * @name MasterRekeningCreateControllerCreate
     * @summary Buat rekening bank (Superadmin, Keuangan (Legacy))
     * @request POST:/api/master-rekening
     * @secure
     */
    masterRekeningCreateControllerCreate: (
      data: CreateMasterRekeningDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-rekening`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Rekening Bank
     * @name MasterRekeningFindOneControllerFindOne
     * @summary Get detail rekening bank (Superadmin, Keuangan (Legacy), Keuangan - Bendahara, Bendahara Pendapatan)
     * @request GET:/api/master-rekening/{id}
     * @secure
     */
    masterRekeningFindOneControllerFindOne: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-rekening/${id}`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Rekening Bank
     * @name MasterRekeningUpdateControllerUpdate
     * @summary Ubah rekening bank (Superadmin, Keuangan (Legacy))
     * @request PUT:/api/master-rekening/{id}
     * @secure
     */
    masterRekeningUpdateControllerUpdate: (
      id: string,
      data: UpdateMasterRekeningDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-rekening/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Master - Rekening Bank
     * @name MasterRekeningRemoveControllerRemove
     * @summary Hapus rekening bank (Superadmin)
     * @request DELETE:/api/master-rekening/{id}
     * @secure
     */
    masterRekeningRemoveControllerRemove: (
      id: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/master-rekening/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  rekonsiliasiBank = {
    /**
     * No description
     *
     * @tags Rekonsiliasi Bank
     * @name RekonsiliasiBankGetSaldoSistemControllerGetSaldoSistem
     * @summary Hitung saldo kas virtual sistem (Superadmin, Keuangan (Legacy), Bendahara Pendapatan)
     * @request GET:/api/rekonsiliasi/saldo-sistem
     * @secure
     */
    rekonsiliasiBankGetSaldoSistemControllerGetSaldoSistem: (
      query?: {
        /** @example "uuid-rekening" */
        rekening_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/rekonsiliasi/saldo-sistem`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Rekonsiliasi Bank
     * @name RekonsiliasiBankFindAllControllerFindAll
     * @summary Get riwayat rekonsiliasi bank (Superadmin, Keuangan (Legacy), Bendahara Pendapatan)
     * @request GET:/api/rekonsiliasi
     * @secure
     */
    rekonsiliasiBankFindAllControllerFindAll: (
      query?: {
        /** @example "uuid-rekening" */
        rekening_id?: string;
        /** @example 2026 */
        tahun_fiscal?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/rekonsiliasi`,
        method: "GET",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Rekonsiliasi Bank
     * @name RekonsiliasiBankCreateControllerCreate
     * @summary Buat rekonsiliasi bank (Superadmin, Keuangan (Legacy), Bendahara Pendapatan)
     * @request POST:/api/rekonsiliasi
     * @secure
     */
    rekonsiliasiBankCreateControllerCreate: (
      data: CreateRekonsiliasiBankDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/rekonsiliasi`,
        method: "POST",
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
     * @summary Get daftar MAK (Superadmin, Keuangan (Legacy), Koordinator, Subkoordinator)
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
     * @summary Buat MAK (Superadmin, Keuangan (Legacy))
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
     * @summary Get detail MAK (Superadmin, Keuangan (Legacy))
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
     * @summary Ubah MAK (Superadmin, Keuangan (Legacy))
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
     * @summary Daftar pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - KARWAS, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Opsi filter pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - KARWAS, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Konteks finansial untuk review KARWAS (Superadmin, Keuangan - KARWAS, Keuangan (Legacy), Koordinator, Subkoordinator)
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
     * @summary Detail pengajuan belanja (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - KARWAS, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Review KARWAS (Superadmin, Keuangan - KARWAS)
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
     * @summary Validasi pengajuan oleh Subkoordinator unit Keuangan (Superadmin, Subkoordinator)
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
     * @summary Validasi pengajuan oleh Kabag (Superadmin, Keuangan (Legacy), Koordinator)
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
     * @summary Validasi pertanggungjawaban panjar oleh KARWAS (Superadmin, Keuangan - KARWAS)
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
  keuanganInvoiceDanSettlement = {
    /**
     * No description
     *
     * @tags Keuangan - Invoice dan Settlement
     * @name InvoiceListControllerList
     * @summary Daftar invoice (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
        /** Filter rekening bank termutasi */
        rekening_id?: string;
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
     * @summary Terbitkan invoice (Superadmin, Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Rekap validasi penerimaan invoice (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Detail invoice (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Saldo PPN titipan penerimaan (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Pratinjau nomor invoice (Superadmin, Keuangan (Legacy), Keuangan - Billing)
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
        /** @format uuid */
        rekening_id: string;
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
     * @summary Daftar mutasi bank (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI))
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
        rekening_id?: string;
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
     * @summary Daftar invoice siap diposting lunas (Superadmin, Keuangan (Legacy), Bendahara Pendapatan)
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
     * @summary Posting lunas batch invoice (Superadmin, Bendahara Pendapatan)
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
     * @summary Posting lunas invoice (Superadmin, Bendahara Pendapatan)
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
     * @summary Selesaikan selisih penerimaan invoice (Superadmin, Bendahara Pendapatan)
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
     * @summary SPTJ Penerimaan (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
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
     * @summary Export SPTJ Penerimaan (Excel) (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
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
     * @summary Laporan Realisasi Penerimaan per MAK (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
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
     * @summary Export Laporan Realisasi Penerimaan (Excel) (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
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
     * @summary Daftar MAP penerimaan (Superadmin, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Pimpinan, Satuan Pengawasan Intern (SPI), Bendahara Pendapatan)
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
     * @summary Ajukan invoice untuk Job proyek (Superadmin, Koordinator, Subkoordinator)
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
     * @summary Daftar pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Detail pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Kembalikan pengajuan invoice untuk perbaikan (Superadmin, Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Kirim ulang perbaikan pengajuan invoice Job (Superadmin, Koordinator, Subkoordinator)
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
     * @name InvoiceRequestProformaControllerIssueProforma
     * @summary Terbitkan proforma invoice Job (Superadmin, Keuangan (Legacy), Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice/{id}/proforma
     * @secure
     */
    invoiceRequestProformaControllerIssueProforma: (
      id: string,
      data: InvoiceProformaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/proforma`,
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
     * @summary Terbitkan invoice resmi dari proforma Job (Superadmin, Keuangan (Legacy), Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice/{id}/terbitkan
     * @secure
     */
    invoiceRequestIssueControllerIssue: (
      id: string,
      data: {
        /** @format date */
        tanggal_terbit: string;
        /** @format date */
        tanggal_jatuh_tempo?: string;
        status_faktur_pajak: "TERBIT" | "TIDAK_DIPERLUKAN";
        /** @example "04002600420989765" */
        nsfp?: string;
        alasan_faktur_tidak_diperlukan?: string;
        kode_program?: string;
        /**
         * PDF Faktur Pajak, wajib jika status TERBIT
         * @format binary
         */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice/${id}/terbitkan`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Keuangan - Pengajuan Invoice Job
     * @name InvoiceRequestProjectOptionsControllerOptions
     * @summary Lihat Job dan termin yang dapat diajukan invoice (Superadmin, Koordinator, Subkoordinator)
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
     * @summary Antrean pengajuan proforma Retail untuk PJU Admin dan Billing (Superadmin, Admin Pembagian Job (PJU), Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Detail pengajuan proforma Retail (Superadmin, Admin Pembagian Job (PJU), Keuangan (Legacy), Keuangan - Billing)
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
     * @summary Billing mengembalikan pengajuan proforma Retail untuk perbaikan (Superadmin, Keuangan (Legacy), Keuangan - Billing)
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
     * @name RetailInvoiceRequestControllerIssueProforma
     * @summary Billing menerbitkan proforma Retail (Superadmin, Keuangan (Legacy), Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/proforma
     * @secure
     */
    retailInvoiceRequestControllerIssueProforma: (
      id: string,
      data: InvoiceProformaDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/proforma`,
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
     * @summary Billing menerbitkan invoice akhir Retail dan merekonsiliasi uang muka (Superadmin, Keuangan (Legacy), Keuangan - Billing)
     * @request POST:/api/keuangan/pengajuan-invoice-retail/{id}/terbitkan
     * @secure
     */
    retailInvoiceRequestControllerIssueInvoice: (
      id: string,
      data: {
        /** @format date */
        tanggal_terbit: string;
        /** @format date */
        tanggal_jatuh_tempo?: string;
        status_faktur_pajak: "TERBIT" | "TIDAK_DIPERLUKAN";
        /** @example "04002600420989765" */
        nsfp?: string;
        alasan_faktur_tidak_diperlukan?: string;
        kode_program?: string;
        /**
         * PDF Faktur Pajak, wajib jika status TERBIT
         * @format binary
         */
        file?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/keuangan/pengajuan-invoice-retail/${id}/terbitkan`,
        method: "POST",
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
     * @summary Daftar unit pelaksana retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
     * @summary Daftar job layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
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
     * @summary Inisiasi order layanan retail melalui PILT (Superadmin, PILT / Front Office)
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
     * @name RetailGetJobControllerGetJob
     * @summary Detail job layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
     * @summary Perbarui job dan status layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Ringkasan tagihan dan penerimaan layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
     * @summary Unggah dokumen job retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Catat serah terima LHU layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Catat serah terima LHU/LHS layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Ajukan LHU/LHS retail untuk checkpoint dan verifikasi (Superadmin, Laboratorium)
     * @request POST:/api/retail/jobs/{jobId}/bukti-hasil
     * @secure
     */
    retailJobEvidenceControllerUpload: (
      jobId: string,
      data: {
        /** @format binary */
        file: File;
        /** @maxLength 100 */
        nomor_laporan: string;
        /** @format date */
        tanggal_laporan: string;
        /** @maxLength 1000 */
        catatan_pengaju?: string;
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
     * @name RetailJobEvidenceControllerReview
     * @summary Review LHU/LHS retail oleh Ketua Kelompok, Koordinator, atau Pimpinan (Superadmin, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @summary Daftar pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
        status?: string;
        status_validasi_teknis?:
          | "LEGACY"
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
     * @summary Ajukan belanja layanan retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Review pengajuan belanja retail (Superadmin, Keuangan - KARWAS)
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
     * @summary Unggah dokumen pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Batalkan pengajuan belanja retail (Superadmin, Koordinator, Subkoordinator, PILT / Front Office)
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
     * @summary Validasi pengajuan retail oleh Subkoordinator unit Keuangan (Superadmin, Subkoordinator)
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
     * @summary Validasi pengajuan retail oleh Kabag (Superadmin, Keuangan (Legacy), Koordinator)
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
     * @name RetailCommercialControllerListTariffs
     * @summary Lihat master tarif retail aktif (Superadmin, Koordinator, Subkoordinator, PILT / Front Office, Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Pimpinan, Pemtek (PILT), Kasir PILT, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS)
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
     * @name RetailCommercialControllerCreateTariff
     * @summary Tambah master tarif retail (Superadmin)
     * @request POST:/api/retail/tarif
     * @secure
     */
    retailCommercialControllerCreateTariff: (
      data: RetailTariffDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/tarif`,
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
     * @name RetailCommercialControllerUpdateTariff
     * @summary Ubah master tarif retail (Superadmin)
     * @request PATCH:/api/retail/tarif/{id}
     * @secure
     */
    retailCommercialControllerUpdateTariff: (
      id: string,
      data: RetailTariffDto,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/retail/tarif/${id}`,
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
     * @name RetailCommercialControllerSubmitQuote
     * @summary Pemtek menyusun penawaran retail dari master tarif (Superadmin, Pemtek (PILT))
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
     * @summary Get daftar klien proyek (Superadmin, PILT / Front Office, Koordinator, Subkoordinator, Keuangan (Legacy), Keuangan - Billing, Keuangan - Bendahara, Bendahara Pengeluaran, Bendahara Pendapatan, Keuangan - KARWAS, Pimpinan, Satuan Pengawasan Intern (SPI))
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
     * @summary Tambah klien proyek (Superadmin, PILT / Front Office, Koordinator, Subkoordinator)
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
     * @summary Antrean kerja Job Proyek dan Retail (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @name PengujianControllerListQueue
     * @summary Antrean Pengujian dengan filter dan pagination (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @summary Pilihan unit untuk filter antrean Pengujian (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @summary Detail Job untuk antrean dan tindakan Pengujian (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @name PengujianControllerListAnalysts
     * @summary Daftar Analis untuk pembagian tugas (Superadmin, Admin Pembagian Job (PJU), Laboratorium)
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
     * @summary Detail penerimaan dan distribusi perconto (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Analis, Ketua Kelompok Pengujian, Koordinator, Pimpinan)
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
     * @summary Catat perconto baru pada proyek/kontrak atau order Retail (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT))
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
     * @summary Bagikan tugas pengujian kepada Analis (Superadmin, Admin Pembagian Job (PJU), Laboratorium)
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
     * @name PengujianControllerWithdrawTask
     * @summary Tarik penugasan Analis yang belum dimulai (Superadmin, Admin Pembagian Job (PJU), Laboratorium)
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
        hasil: string;
        /** @min 0.001 */
        jumlah_dikerjakan: number;
        /** @maxLength 40 */
        satuan_dikerjakan: string;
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
     * @summary Periksa hasil tugas Analis (Superadmin, Laboratorium)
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
  masterReferensiPengujian = {
    /**
     * No description
     *
     * @tags Master - Referensi Pengujian
     * @name MasterPengujianControllerFindAll
     * @summary Lihat master referensi pengujian aktif (Superadmin, PILT / Front Office, Petugas Penerimaan Sampel (PILT), Admin Pembagian Job (PJU), Laboratorium, Ketua Kelompok Pengujian)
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
}
