import type { RoInputDto, TerminInputDto } from "@/lib/api/generated/api-generated";
import type { JenisBuktiHasilJob, KategoriJob as JobCategory } from "@/lib/pengujian/job-workflow";

export type ProjectForm = {
  nama_proyek: string;
  tahun_fiscal: string;
  mulai_kontrak: string;
  berakhir_kontrak: string;
  sumber_pendanaan: string;
  nama_client: string;
  client_id: string;
  no_kontrak: string;
  no_kontrak_reservasi_id?: string;
  nilai_kontrak: string;
  total_direct_cost: string;
  total_margin: string;
};

export type KategoriJob = JobCategory;
export type JobMetadataField = "nama_job" | "kategori_job" | "ada_sampel" | "jenis_bukti_hasil" | "unit_pemilik_id";

export type RoDraft = Omit<RoInputDto, "id_unit_koordinator" | "unit_kolaborasi_ids" | "unit_penanggung_jawab_id"> & {
  id?: string;
  key: string;
  plafonText: string;
  detailMode: "detail" | "later";
  no_kontrak: string;
  pj: string;
};

export type JobDraft = {
  id?: string;
  key: string;
  unit_pemilik_id?: string;
  /** Existing number is displayed read-only; new numbers are issued by the backend. */
  nomor_job?: string;
  nomor_job_reservasi_id?: string;
  nama_job: string;
  kategori_job: KategoriJob | "";
  ada_sampel: boolean | null;
  jenis_bukti_hasil: JenisBuktiHasilJob | "" | null;
  ros: RoDraft[];
};
export type TerminDraft = TerminInputDto & { id?: string; key: string; persentaseText: string };
