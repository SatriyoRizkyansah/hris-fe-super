"use client";

import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import { ArrowUpRight, Circle, CircleCheck, CircleDollarSign, CircleX, Clock3, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Modal, ModalDetailGrid, ModalDetailItem, ModalSection } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DocumentLinks } from "@/components/common/DocumentLinks";
import { MoneyFlow } from "@/components/common/MoneyFlow";
import { formatRupiah } from "@/lib/hris/format";
import { displaySafe } from "@/lib/hris/display-safe";

type Row = Record<string, any>;
type Step = { title: string; state: string; description: string };
type Props = {
  detailRequest: Row | null;
  setDetailRequest: Dispatch<SetStateAction<Row | null>>;
  detailStatus: string;
  detailSteps: Step[];
  retailDetailRequest: Row | null;
  setRetailDetailRequest: Dispatch<SetStateAction<Row | null>>;
  retailDetailStatus: string;
  retailDetailRejected: boolean;
  retailDetailCanceled: boolean;
  retailDetailPaid: boolean;
  retailDetailApproved: boolean;
  retailDetailSteps: Step[];
  retailDetailJob: Row;
  retailDetailDocuments: Array<{ label: string; path?: any }>;
  hasRetailDetailDocuments: boolean;
  canReview: boolean;
  canReviewKarwas: boolean;
  canReviewKeuangan: boolean;
  canReviewKabag: boolean;
  canPay: boolean;
  canSubmitPanjar: (request: Row | null) => boolean;
  canOwnPanjarRole: boolean;
  onStartPanjar: (request: Row) => void;
  retailReviewPending: boolean;
  reviewRetail: (approved: boolean) => void;
  retailReviewNote: string;
  setRetailReviewNote: Dispatch<SetStateAction<string>>;
  retailReviewError: string;
  onStartRetailPayment: (request: Row) => void;
  formatDateTime: (value: unknown) => string;
  statusLabels: Record<string, string>;
  statusTone: (status?: string) => "ok" | "warn" | "danger" | "neutral";
};

export function PurchaseRequestDetailModals(props: Props) {
  const {
    detailRequest,
    setDetailRequest,
    detailStatus,
    detailSteps,
    retailDetailRequest,
    setRetailDetailRequest,
    retailDetailStatus,
    retailDetailRejected,
    retailDetailCanceled,
    retailDetailPaid,
    retailDetailApproved,
    retailDetailSteps,
    retailDetailJob,
    retailDetailDocuments,
    hasRetailDetailDocuments,
    canReview,
    canReviewKarwas,
    canReviewKeuangan,
    canReviewKabag,
    canPay,
    canSubmitPanjar,
    canOwnPanjarRole,
    onStartPanjar,
    retailReviewPending,
    reviewRetail,
    retailReviewNote,
    setRetailReviewNote,
    retailReviewError,
    onStartRetailPayment,
    formatDateTime,
    statusLabels,
    statusTone,
  } = props;
  return (
    <>
      <Modal
        open={Boolean(detailRequest)}
        onClose={() => setDetailRequest(null)}
        title="Detail Pengajuan Belanja"
        description={detailRequest ? `${displaySafe(detailRequest.nomor_pengajuan, "Nomor belum tersedia")} · ${displaySafe(detailRequest.nama_kegiatan, "Pengajuan belanja")}` : undefined}
        size="lg"
        bodyClassName="space-y-4 bg-slate-50/60"
        footer={
          <Button variant="outline" onClick={() => setDetailRequest(null)}>
            Tutup
          </Button>
        }
      >
        {detailRequest && (
          <>
          {detailRequest.ro?.tipe_ro === "RETAIL" && (
            <Alert className="border-violet-200 bg-violet-50 text-violet-950">
              <AlertDescription>
                Belanja Retail menggunakan kas <strong>OPS_KANTOR</strong>. RO dan MAK tetap menjadi catatan alokasi serta otorisasi pekerjaannya.
              </AlertDescription>
            </Alert>
          )}
            <ModalSection title="Rincian pengajuan">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <p className="text-sm text-muted-foreground">Status saat ini</p>
                <StatusBadge status={statusTone(detailStatus)}>{statusLabels[detailStatus] ?? detailStatus}</StatusBadge>
              </div>
              <dl className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0 sm:gap-x-8">
                {[
                  ["Pemohon", displaySafe(detailRequest.pembuat?.nama)],
                  ["Jenis pengajuan", detailRequest.jenis === "PANJAR_PERJALANAN" ? "Panjar perjalanan" : "Belanja langsung"],
                  ["Tanggal pengajuan", formatDateTime(detailRequest.diajukan_pada ?? detailRequest.created_at)],
                  ["Nama kegiatan", displaySafe(detailRequest.nama_kegiatan)],
                  ["Nominal", formatRupiah(detailRequest.jumlah)],
                  ...(detailRequest.ro?.tipe_ro === "RETAIL"
                    ? [
                        ["Order / Job Retail", `${displaySafe(detailRequest.retail_job?.nomor_job ?? detailRequest.ro?.retail_job?.nomor_job, "Nomor Job belum tersedia")} · ${displaySafe(detailRequest.retail_job?.nama_pekerjaan ?? detailRequest.ro?.retail_job?.nama_pekerjaan ?? detailRequest.nama_kegiatan, "Retail")}`],
                        ["Sumber kas", `OPS_KANTOR · TA ${detailRequest.ro?.tahun_fiscal ?? "—"}`],
                        ["Saldo OPS_KANTOR tersedia", detailRequest.saldo_ops_tersedia == null ? "Wallet OPS_KANTOR belum tersedia" : formatRupiah(detailRequest.saldo_ops_tersedia)],
                      ]
                    : []),
                  ["Proyek", `${displaySafe(detailRequest.ro?.proyek?.no_kontrak, "Kontrak belum tercatat")} · ${displaySafe(detailRequest.ro?.proyek?.nama_proyek, "Nama proyek belum tersedia")}`],
                  ["RO", `${displaySafe(detailRequest.ro?.kode_ro, "RO")} · ${displaySafe(detailRequest.ro?.nama_ro, "Nama RO belum tersedia")}`],
                  ["Koordinator", displaySafe(detailRequest.ro?.unit_koordinator?.nama_unit)],
                  ["MAK", `${displaySafe(detailRequest.ro?.mak?.kode_mak, "MAK belum terhubung")} · ${displaySafe(detailRequest.ro?.mak?.nama_mak, "Nama MAK belum tersedia")}`],
                  // Panjar perjalanan tidak memakai nomor kuitansi.
                  ...(detailRequest.jenis === "PANJAR_PERJALANAN" ? [] : [["Nomor kuitansi", displaySafe(detailRequest.no_kuitansi, "Belum dicantumkan")]]),
                  ["Keterangan", displaySafe(detailRequest.keterangan, "Tidak ada keterangan tambahan."), "sm:col-span-2"],
                ].map(([label, value, className]) => (
                  <div key={String(label)} className={`min-w-0 py-3 sm:border-b ${className ?? ""}`}>
                    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                    <dd className={`mt-1 break-words text-sm ${label === "Nominal" ? "font-semibold tabular-nums text-foreground" : "text-foreground"}`}>
                      {value}
                      {label === "RO" && detailRequest.ro?.id && (
                        <Link href={`/dashboard/ro/${encodeURIComponent(String(detailRequest.ro.id))}`} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                          Lihat detail RO <ArrowUpRight size={13} />
                        </Link>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3">
                <DocumentLinks
                  documents={[
                    { label: "Bukti kuitansi", path: detailRequest.file_bukti },
                    { label: "Bukti pembayaran", path: detailRequest.pembayaran?.file_bukti },
                    { label: "RAB RO", path: detailRequest.ro?.file_rab },
                  ]}
                />
              </div>
            </ModalSection>

            {detailRequest.jenis !== "PANJAR_PERJALANAN" && detailRequest.permintaan_pbj && (
              <ModalSection title="Referensi PBJ / PPB / SPK" description="Referensi pengadaan ditautkan ke pencairan ini. Persetujuan pencairan tetap mengikuti alur Keuangan.">
                <ModalDetailGrid>
                  <ModalDetailItem label="Nomor PBJ internal" value={displaySafe(detailRequest.permintaan_pbj.nomor_internal, "Nomor belum tersedia")} />
                  <ModalDetailItem label="Nama kebutuhan" value={displaySafe(detailRequest.permintaan_pbj.nama_kebutuhan, "Kebutuhan tanpa nama")} />
                  <ModalDetailItem label="Nomor PPB / PPJ" value={displaySafe(detailRequest.permintaan_pbj.nomor_ppb_ppj, "Belum dicatat")} />
                  <ModalDetailItem label="SPK / Perikatan" value={detailRequest.permintaan_pbj.nomor_spk ? `${displaySafe(detailRequest.permintaan_pbj.nomor_spk, "Belum dicatat")} · ${formatRupiah(detailRequest.permintaan_pbj.nilai_spk ?? 0)}` : "Belum dicatat"} />
                </ModalDetailGrid>
                <Link href="/dashboard/pbj" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  Buka daftar PBJ <ArrowUpRight size={14} />
                </Link>
              </ModalSection>
            )}

            <ModalSection title="Progress pengajuan" description="Checklist tahapan dari pengajuan sampai pembayaran oleh Bendahara.">
              <ol className="space-y-0">
                {detailSteps.map((step, index) => {
                  const StepIcon = step.state === "done" ? CircleCheck : step.state === "rejected" ? CircleX : step.state === "active" ? Clock3 : Circle;
                  const iconClass =
                    step.state === "done"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : step.state === "rejected"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : step.state === "active"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white text-slate-400";
                  const stateLabel = step.state === "done" ? "Selesai" : step.state === "rejected" ? "Ditolak" : step.state === "active" ? "Sedang diproses" : step.state === "skipped" ? "Tidak dilanjutkan" : "Menunggu";
                  return (
                    <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < detailSteps.length - 1 && <span className="absolute left-4 top-8 bottom-0 w-px bg-border" aria-hidden="true" />}
                      <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border ${iconClass}`}>
                        <StepIcon size={16} />
                      </span>
                      <div className="min-w-0 flex-1 rounded-lg border bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold">{step.title}</h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${step.state === "done" ? "bg-emerald-50 text-emerald-700" : step.state === "rejected" ? "bg-red-50 text-red-700" : step.state === "active" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}
                          >
                            {stateLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.description}</p>
                        {index === 1 && detailRequest.catatan_pemeriksa && (
                          <p className="mt-2 rounded-md bg-muted/50 px-2.5 py-2 text-xs">
                            <strong>Catatan Keuangan - Penguji:</strong> {String(detailRequest.catatan_pemeriksa)}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </ModalSection>

            {detailRequest.pembayaran && (
              <ModalSection title="Rincian pembayaran" description="Alokasi dana operasional yang dicatat Bendahara.">
                <ModalDetailGrid>
                  <ModalDetailItem label="Nomor pembayaran" value={detailRequest.pembayaran.nomor_pembayaran} />
                  <ModalDetailItem label="Dibayar oleh" value={detailRequest.pembayaran.pembayar?.nama ?? "Bendahara"} />
                  <ModalDetailItem label="Tanggal bayar" value={formatDateTime(detailRequest.pembayaran.tanggal_bayar)} />
                  <ModalDetailItem label="Total dibayar" value={formatRupiah(detailRequest.pembayaran.nominal)} />
                </ModalDetailGrid>
                {Array.isArray(detailRequest.pembayaran.alokasi_list) && detailRequest.pembayaran.alokasi_list.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {detailRequest.pembayaran.alokasi_list.map((allocation: Row) => (
                      <div key={String(allocation.id)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm">
                        <span>
                          {String(allocation.dana_operasional?.kategori_kamar ?? "Dana operasional").replaceAll("_", " ")} · {String(allocation.dana_operasional?.unit_koordinator?.nama_unit ?? "Unit")}
                        </span>
                        <strong className="tabular-nums">{formatRupiah(allocation.nominal)}</strong>
                      </div>
                    ))}
                  </div>
                )}
                {detailRequest.pembayaran.catatan && <p className="mt-3 text-xs text-muted-foreground">Catatan Bendahara: {String(detailRequest.pembayaran.catatan)}</p>}
              </ModalSection>
            )}
            {detailRequest.panjar && (
              <ModalSection title="Panjar perjalanan" description="Keuangan - Penguji memeriksa pertanggungjawaban. Bendahara mencairkan dana tambahan atau mencatat pengembalian sisa ke kamar dana tujuan.">
                <ModalDetailGrid>
                  <ModalDetailItem label="Status" value={String(detailRequest.panjar.status ?? "—").replaceAll("_", " ")} />
                  <ModalDetailItem label="Kamar sumber" value={`${String(detailRequest.panjar.dana_sumber?.kategori_kamar ?? "—").replaceAll("_", " ")} · TA ${detailRequest.panjar.dana_sumber?.tahun_fiscal ?? "—"}`} />
                  <ModalDetailItem label="Panjar dibayarkan" value={formatRupiah(detailRequest.panjar.nominal)} />
                  <ModalDetailItem label="Realisasi dilaporkan" value={formatRupiah(detailRequest.panjar.jumlah_realisasi)} />
                  {Number(detailRequest.panjar.jumlah_kekurangan ?? 0) > 0 ? (
                    <ModalDetailItem label="Kekurangan (dana tambahan)" value={formatRupiah(detailRequest.panjar.jumlah_kekurangan)} />
                  ) : (
                    <ModalDetailItem label="Pengembalian disetujui" value={formatRupiah(detailRequest.panjar.jumlah_pengembalian)} />
                  )}
                  {detailRequest.panjar.pengembalian && <ModalDetailItem label="Kamar penerimaan" value={String(detailRequest.panjar.pengembalian.dana_tujuan?.kategori_kamar ?? "—").replaceAll("_", " ")} />}
                  {detailRequest.panjar.dana_tambahan_nomor && <ModalDetailItem label="Dana tambahan dicairkan" value={`${formatRupiah(detailRequest.panjar.dana_tambahan_nominal)} · ${String(detailRequest.panjar.dana_tambahan_nomor)}`} />}
                </ModalDetailGrid>
                {detailRequest.panjar.file_pertanggungjawaban && (
                  <div className="mt-3">
                    <DocumentLinks
                      documents={[
                        { label: "Bukti pertanggungjawaban", path: detailRequest.panjar.file_pertanggungjawaban },
                        ...(detailRequest.panjar.pengembalian?.file_bukti ? [{ label: "Bukti penerimaan pengembalian", path: detailRequest.panjar.pengembalian.file_bukti }] : []),
                      ]}
                    />
                  </div>
                )}
                {detailRequest.panjar.catatan_karwas && <p className="mt-2 text-xs text-muted-foreground">Catatan Keuangan - Penguji: {String(detailRequest.panjar.catatan_karwas)}</p>}
                {canSubmitPanjar(detailRequest) && ["DIBAYARKAN", "DITOLAK_KARWAS", "DITOLAK_KEUANGAN"].includes(String(detailRequest.panjar.status)) && (
                  <Button className="mt-3" onClick={() => onStartPanjar(detailRequest)}>
                    {detailRequest.panjar.status === "DIBAYARKAN" ? "Ajukan pertanggungjawaban" : "Perbaiki pertanggungjawaban"}
                  </Button>
                )}
                {!canSubmitPanjar(detailRequest) && canOwnPanjarRole && ["DIBAYARKAN", "DITOLAK_KARWAS", "DITOLAK_KEUANGAN"].includes(String(detailRequest.panjar.status)) && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Hanya pemohon <strong>{String(detailRequest.pembuat?.nama ?? "pengajuan ini")}</strong> yang dapat melaporkan pertanggungjawaban panjar ini.
                  </p>
                )}
                {canReviewKarwas && detailRequest.panjar.status === "DIAJUKAN_PERTANGGUNGJAWABAN" && (
                  <Button className="mt-3" onClick={() => onStartPanjar(detailRequest)}>
                    Tinjau pertanggungjawaban
                  </Button>
                )}
                {canPay && detailRequest.panjar.status === "MENUNGGU_DANA_TAMBAHAN" && (
                  <Button className="mt-3" onClick={() => onStartPanjar(detailRequest)}>
                    Cairkan dana tambahan
                  </Button>
                )}
                {canPay && detailRequest.panjar.status === "MENUNGGU_PENGEMBALIAN" && (
                  <Button className="mt-3" onClick={() => onStartPanjar(detailRequest)}>
                    Catat penerimaan pengembalian
                  </Button>
                )}
              </ModalSection>
            )}
          </>
        )}
      </Modal>
      <Modal
        open={Boolean(retailDetailRequest)}
        onClose={() => setRetailDetailRequest(null)}
        title="Detail Pengajuan Belanja Retail"
        description={retailDetailRequest ? `${displaySafe(retailDetailRequest.nomor_pengajuan, "Nomor belum tersedia")} · ${displaySafe(retailDetailRequest.nama_kegiatan, "Pengajuan belanja")}` : undefined}
        size="lg"
        bodyClassName="space-y-4 bg-slate-50/60"
        footer={
          <>
            {((canReviewKarwas && retailDetailStatus === "DIAJUKAN") || (canReviewKeuangan && retailDetailStatus === "DISETUJUI_KARWAS") || (canReviewKabag && retailDetailStatus === "DISETUJUI_KEUANGAN")) && (
              <>
                <Button variant="destructive" disabled={retailReviewPending} onClick={() => reviewRetail(false)}>
                  {retailReviewPending && <LoaderCircle className="animate-spin" size={15} />} Tolak
                </Button>
                <Button disabled={retailReviewPending} onClick={() => reviewRetail(true)}>
                  {retailReviewPending && <LoaderCircle className="animate-spin" size={15} />}{" "}
                  {retailDetailStatus === "DIAJUKAN" ? "Setujui & Reservasi OPS_KANTOR" : retailDetailStatus === "DISETUJUI_KARWAS" ? "Setujui Validasi Keuangan" : "Setujui sebagai Kabag"}
                </Button>
              </>
            )}
            {canPay && retailDetailStatus === "DISETUJUI_KABAG" && retailDetailRequest && (
              <Button onClick={() => onStartRetailPayment(retailDetailRequest)}>
                <CircleDollarSign size={15} /> Catat Pembayaran
              </Button>
            )}
            <Button variant="outline" onClick={() => setRetailDetailRequest(null)}>
              Tutup
            </Button>
          </>
        }
      >
        {retailDetailRequest && (
          <>
            <ModalSection title="Rincian pengajuan">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <p className="text-sm text-muted-foreground">Status saat ini</p>
                <StatusBadge status={statusTone(retailDetailStatus)}>{statusLabels[retailDetailStatus] ?? retailDetailStatus}</StatusBadge>
              </div>
              <dl className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0 sm:gap-x-8">
                {[
                  ["Nomor pengajuan", displaySafe(retailDetailRequest.nomor_pengajuan, "Nomor belum tersedia")],
                  ["Diajukan oleh", displaySafe(retailDetailRequest.pembuat?.nama)],
                  ["Tanggal pengajuan", formatDateTime(retailDetailRequest.diajukan_pada ?? retailDetailRequest.created_at)],
                  ["Tanggal kebutuhan", formatDateTime(retailDetailRequest.tanggal)],
                  ["Barang / kebutuhan", displaySafe(retailDetailRequest.nama_kegiatan)],
                  ["Nominal pengajuan", formatRupiah(retailDetailRequest.jumlah)],
                  ["Order retail", `${displaySafe(retailDetailJob.nomor_job, "Nomor Order belum tersedia")} · ${displaySafe(retailDetailJob.nama_pelanggan, "Klien belum tercatat")}`],
                  ["Unit pelaksana", displaySafe(retailDetailJob.unit_pelaksana?.nama_unit)],
                  ["Tanda terima perconto", displaySafe(retailDetailJob.nomor_tanda_terima_perconto, "Belum dicatat")],
                  ["Nomor LHU", displaySafe(retailDetailJob.nomor_lhu, "Belum dicatat")],
                  ["Sumber dana", `${retailDetailRequest.ops_kantor?.kategori_kamar ?? "OPS_KANTOR"} · TA ${retailDetailRequest.ops_kantor?.tahun_fiscal ?? retailDetailJob.tahun_fiscal ?? "—"}`],
                  ["Saldo OPS_KANTOR tersedia", retailDetailRequest.saldo_ops_tersedia == null ? "Saldo wallet belum dapat dibaca" : formatRupiah(retailDetailRequest.saldo_ops_tersedia)],
                  ["Nomor kuitansi", displaySafe(retailDetailRequest.no_kuitansi, "Belum dicantumkan")],
                  ["Keterangan", displaySafe(retailDetailRequest.keterangan, "Tidak ada keterangan tambahan."), "sm:col-span-2"],
                ].map(([label, value, className]) => (
                  <div key={String(label)} className={`min-w-0 py-3 sm:border-b ${className ?? ""}`}>
                    <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                    <dd className={`mt-1 break-words text-sm ${label === "Nominal pengajuan" || label === "Saldo OPS_KANTOR tersedia" ? "font-semibold tabular-nums text-foreground" : "text-foreground"}`}>{value}</dd>
                  </div>
                ))}
              </dl>
              {retailDetailRequest.catatan_pemeriksa && (
                <p className="mt-3 rounded-md bg-muted/50 px-3 py-2 text-xs leading-relaxed">
                  <strong>Catatan Keuangan - Penguji:</strong> {String(retailDetailRequest.catatan_pemeriksa)}
                </p>
              )}
            </ModalSection>

            <ModalSection
              title={retailDetailStatus === "DIAJUKAN" ? "Validasi Keuangan - Penguji" : retailDetailStatus === "DISETUJUI_KARWAS" ? "Validasi Keuangan" : retailDetailStatus === "DISETUJUI_KEUANGAN" ? "Persetujuan Kabag" : "Riwayat persetujuan"}
              description="Informasi dan catatan setiap tahap ditampilkan dengan format yang sama agar alur keputusan mudah ditinjau."
            >
              <div
                className={`rounded-lg border px-3.5 py-3 text-sm ${retailDetailRejected ? "border-red-200 bg-red-50 text-red-900" : retailDetailStatus === "DIAJUKAN" ? "border-amber-200 bg-amber-50 text-amber-950" : retailDetailCanceled ? "border-slate-200 bg-slate-50 text-slate-700" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}
              >
                <p className="font-semibold">
                  {retailDetailStatus === "DIAJUKAN"
                    ? "Menunggu pemeriksaan Keuangan - Penguji"
                    : retailDetailRejected
                      ? "Pengajuan ditolak Keuangan - Penguji"
                      : retailDetailCanceled
                        ? "Pengajuan dibatalkan"
                        : retailDetailPaid
                          ? "Validasi selesai · pembayaran tercatat"
                          : retailDetailStatus === "DISETUJUI_KARWAS"
                            ? "Disetujui Keuangan - Penguji · menunggu validasi Keuangan"
                            : retailDetailStatus === "DISETUJUI_KEUANGAN"
                              ? "Disetujui Keuangan · menunggu persetujuan Kabag"
                              : retailDetailStatus === "DISETUJUI_KABAG"
                                ? "Disetujui Kabag · menunggu pembayaran Bendahara Pengeluaran"
                                : "Proses pengajuan belanja"}
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {retailDetailStatus === "DIAJUKAN"
                    ? "Bendahara dapat memproses pembayaran setelah Keuangan - Penguji menyetujui pengajuan dan mereservasi saldo OPS_KANTOR."
                    : retailDetailRejected
                      ? `Ditolak${retailDetailRequest.pemeriksa?.nama ? ` oleh ${retailDetailRequest.pemeriksa.nama}` : ""} pada ${formatDateTime(retailDetailRequest.diperiksa_pada)}.`
                      : retailDetailCanceled
                        ? "Pengajuan ini tidak diteruskan ke proses pembayaran."
                        : retailDetailPaid
                          ? `Disetujui${retailDetailRequest.pemeriksa?.nama ? ` oleh ${retailDetailRequest.pemeriksa.nama}` : " oleh Keuangan - Penguji"} pada ${formatDateTime(retailDetailRequest.diperiksa_pada)}.`
                          : `Disetujui${retailDetailRequest.pemeriksa?.nama ? ` oleh ${retailDetailRequest.pemeriksa.nama}` : " oleh Keuangan - Penguji"} pada ${formatDateTime(retailDetailRequest.diperiksa_pada)}. Bendahara dapat melanjutkan pencatatan pembayaran.`}
                </p>
              </div>
              {((canReviewKarwas && retailDetailStatus === "DIAJUKAN") || (canReviewKeuangan && retailDetailStatus === "DISETUJUI_KARWAS") || (canReviewKabag && retailDetailStatus === "DISETUJUI_KEUANGAN")) && (
                <>
                  <label className="grid gap-1.5 text-sm">
                    {retailDetailStatus === "DIAJUKAN" ? "Catatan Keuangan - Penguji" : retailDetailStatus === "DISETUJUI_KARWAS" ? "Catatan validasi Keuangan" : "Catatan persetujuan Kabag"}
                    <span className="text-xs text-muted-foreground">Opsional saat menyetujui, wajib diisi jika menolak.</span>
                    <textarea
                      className="min-h-24 rounded-md border border-input bg-background px-3 py-2 text-sm"
                      maxLength={500}
                      value={retailReviewNote}
                      onChange={(event) => setRetailReviewNote(event.target.value)}
                      placeholder="Catatan pemeriksaan atau alasan penolakan"
                    />
                  </label>
                  {retailReviewError && (
                    <p role="alert" className="text-sm text-destructive">
                      {retailReviewError}
                    </p>
                  )}
                </>
              )}
            </ModalSection>

            <ModalSection title="Posisi dana OPS_KANTOR" description="Perkiraan saldo setelah pengajuan ini disetujui. Persetujuan Keuangan - Penguji akan mereservasi nominal pengajuan.">
              {retailDetailRequest.saldo_ops_tersedia == null ? (
                <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                  <AlertDescription>
                    Saldo wallet OPS_KANTOR untuk tahun fiskal order ini belum dapat dimuat. Periksa konfigurasi OPS_KANTOR dan wallet tahun fiskalnya sebelum menyetujui atau membayar pengajuan.
                  </AlertDescription>
                </Alert>
              ) : (
                <MoneyFlow
                  items={[
                    { label: "Saldo tersedia", amount: retailDetailRequest.saldo_ops_tersedia },
                    { label: "Pengajuan ini", amount: retailDetailRequest.jumlah, operator: "−", tone: "text-amber-700" },
                    {
                      label: "Sisa setelah pengajuan",
                      amount: Math.max(0, Number(retailDetailRequest.saldo_ops_tersedia) - Number(retailDetailRequest.jumlah ?? 0)),
                      operator: "=",
                      tone: Number(retailDetailRequest.saldo_ops_tersedia) < Number(retailDetailRequest.jumlah ?? 0) ? "text-rose-700" : "text-emerald-700",
                    },
                  ]}
                />
              )}
            </ModalSection>

            <ModalSection title="Progress pengajuan" description="Tahapan pemeriksaan dan pembayaran pengajuan belanja retail.">
              <ol className="space-y-0">
                {retailDetailSteps.map((step, index) => {
                  const StepIcon = step.state === "done" ? CircleCheck : step.state === "rejected" ? CircleX : step.state === "active" ? Clock3 : Circle;
                  const iconClass =
                    step.state === "done"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : step.state === "rejected"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : step.state === "active"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white text-slate-400";
                  const stateLabel = step.state === "done" ? "Selesai" : step.state === "rejected" ? "Ditolak" : step.state === "active" ? "Sedang diproses" : step.state === "skipped" ? "Tidak dilanjutkan" : "Menunggu";
                  return (
                    <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < retailDetailSteps.length - 1 && <span className="absolute left-4 top-8 bottom-0 w-px bg-border" aria-hidden="true" />}
                      <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border ${iconClass}`}>
                        <StepIcon size={16} />
                      </span>
                      <div className="min-w-0 flex-1 rounded-lg border bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold">{step.title}</h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${step.state === "done" ? "bg-emerald-50 text-emerald-700" : step.state === "rejected" ? "bg-red-50 text-red-700" : step.state === "active" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}
                          >
                            {stateLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </ModalSection>

            {retailDetailPaid && (
              <ModalSection title="Rincian pembayaran" description="Pembayaran pengajuan dicatat sebagai pengeluaran OPS_KANTOR.">
                <ModalDetailGrid>
                  <ModalDetailItem label="Nomor pembayaran" value={retailDetailRequest.nomor_pembayaran ?? "—"} />
                  <ModalDetailItem label="Dibayar oleh" value={retailDetailRequest.pembayar?.nama ?? "Bendahara"} />
                  <ModalDetailItem label="Tanggal bayar" value={formatDateTime(retailDetailRequest.tanggal_bayar)} />
                  <ModalDetailItem label="Nominal dibayar" value={formatRupiah(retailDetailRequest.jumlah)} />
                </ModalDetailGrid>
                {retailDetailRequest.catatan_pembayaran && <p className="mt-3 text-xs text-muted-foreground">Catatan Bendahara: {String(retailDetailRequest.catatan_pembayaran)}</p>}
              </ModalSection>
            )}

            <ModalSection title="Dokumen pendukung">{hasRetailDetailDocuments ? <DocumentLinks documents={retailDetailDocuments} /> : <p className="text-sm text-muted-foreground">Belum ada dokumen pendukung.</p>}</ModalSection>
          </>
        )}
      </Modal>
    </>
  );
}
