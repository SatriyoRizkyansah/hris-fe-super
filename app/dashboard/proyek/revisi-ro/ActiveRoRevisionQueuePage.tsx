"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Check, FileClock, LoaderCircle, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/table/DataTable";
import { EmptyData } from "@/components/loading/EmptyData";
import { StatusBadge } from "@/components/common/StatusBadge";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, type ApiEnvelope, requestHrisApi } from "@/lib/hris/api";
import { formatDate, formatRupiah, humanizeStatus } from "@/lib/hris/format";

type QueueRow = {
  id: string;
  nomor_revisi: number;
  alasan: string;
  status: string;
  diajukan_pada: string;
  proyek?: { id: string; no_kontrak?: string; nama_proyek?: string; status_proyek?: string } | null;
  ro_revisi_list: Array<{
    ro_id: string;
    plafon_sebelum: number | string;
    plafon_diajukan: number | string;
    diajukan_pada?: string | null;
    ro: {
      id: string;
      kode_ro: string;
      mak?: { kode_mak?: string; nama_mak?: string } | null;
      unit_koordinator?: { kode_unit?: string; nama_unit?: string } | null;
      job_proyek?: { nomor_job?: string; nama_job?: string | null } | null;
    };
  }>;
};
type QueueParams = { page: number; limit: number; query: string };

const statusTone = (status: string): "ok" | "warn" | "danger" | "neutral" =>
  status === "DISETUJUI" ? "ok" : status === "DITOLAK" ? "danger" : "warn";

function actionForStatus(status: string) {
  if (status === "MENUNGGU_ALOKASI_DPM") return { label: "Tinjau alokasi", icon: FileClock };
  if (status === "MENUNGGU_NOTULEN") return { label: "Unggah notulen", icon: Upload };
  if (status === "MENUNGGU_VALIDASI_LAYANAN" || status === "MENUNGGU_VALIDASI_UMUM" || status === "MENUNGGU_VALIDASI_PIMPINAN") {
    return { label: "Tinjau & validasi", icon: Check };
  }
  return { label: "Buka detail", icon: ArrowUpRight };
}

export default function ActiveRoRevisionQueuePage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const params = useMemo<QueueParams>(() => ({ page, limit: pageSize, query: search.trim() }), [page, pageSize, search]);
  const queue = use_query<ApiEnvelope<QueueRow[]>, Error, QueueParams>({
    tag: "masterProyek",
    method: "active-ro-revision-queue",
    params,
    queryFn: async ({ page: currentPage, limit, query }) => {
      setBrowserToken();
      const searchParams = new URLSearchParams({ page: String(currentPage), limit: String(limit) });
      if (query) searchParams.set("query", query);
      return requestHrisApi<ApiEnvelope<QueueRow[]>>(`/api/proyek/revisi-ro-aktif/antrean?${searchParams.toString()}`);
    },
  });
  const rows = queue.data?.data ?? [];
  const pagination = queue.data?.pagination;
  const columns = useMemo(() => [
    {
      key: "proyek",
      header: "PROYEK / KONTRAK",
      render: (row: QueueRow) => (
        <div className="min-w-48">
          <p className="font-medium">{row.proyek?.nama_proyek ?? "Proyek tidak tersedia"}</p>
          <p className="text-xs text-muted-foreground">{row.proyek?.no_kontrak ?? "Nomor kontrak tidak tersedia"}</p>
        </div>
      ),
    },
    {
      key: "ro",
      header: "RO DALAM PAKET",
      render: (row: QueueRow) => (
        <div className="min-w-52 space-y-1">
          {row.ro_revisi_list.map((detail) => (
            <p key={detail.ro_id} className="text-xs">
              <span className="font-medium">
                {detail.ro.mak?.kode_mak ?? detail.ro.kode_ro} · {detail.ro.mak?.nama_mak ?? "RO"}
              </span>
              <span className="block text-muted-foreground">
                {detail.ro.unit_koordinator?.nama_unit ?? "DPM tidak tersedia"}: {formatRupiah(Number(detail.plafon_sebelum))} → {formatRupiah(Number(detail.plafon_diajukan))}
              </span>
            </p>
          ))}
        </div>
      ),
    },
    {
      key: "diajukan",
      header: "PENGAJUAN",
      render: (row: QueueRow) => (
        <div>
          <StatusBadge status={statusTone(row.status)}>{humanizeStatus(row.status)}</StatusBadge>
          <p className="mt-1 text-xs text-muted-foreground">{formatDate(row.diajukan_pada)} · Revisi proyek {row.nomor_revisi}</p>
        </div>
      ),
    },
    {
      key: "aksi",
      header: "AKSI",
      className: "text-right",
      filterable: false,
      render: (row: QueueRow) => {
        if (!row.proyek?.id) return <span className="text-xs text-muted-foreground">Proyek tidak tersedia</span>;
        const action = actionForStatus(row.status);
        const ActionIcon = action.icon;
        return (
          <Link href={`/dashboard/proyek/${row.proyek.id}?revisi=${encodeURIComponent(row.id)}#revisi-proyek-berjalan`} className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 shadow-sm hover:bg-slate-50">
            <ActionIcon className="size-3.5" /> {action.label} <ArrowUpRight className="size-3.5" />
          </Link>
        );
      },
    },
  ], []);

  return (
    <div className="space-y-5">
      <Card className="border-slate-200 bg-gradient-to-r from-white to-sky-50/70 shadow-none">
        <CardContent className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">Management Proyek · Revisi RO</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Antrean Revisi Proyek Berjalan</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Setiap baris mewakili satu paket revisi proyek yang dapat mencakup satu atau beberapa RO. Persetujuan akhir Pimpinan menerapkan seluruh perubahan paket.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-lg border border-sky-200 bg-white/80 px-3 py-2 text-sm text-sky-950"><RefreshCw className="size-4" /><span>{pagination?.total_datas ?? rows.length} pengajuan</span></div>
        </CardContent>
      </Card>

      {queue.error ? (
        <EmptyData label={apiErrorMessage(queue.error, "Antrean revisi proyek belum dapat dimuat.")} action={<Button type="button" size="sm" variant="outline" onClick={() => void queue.refetch()}>Coba lagi</Button>} />
      ) : (
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-4 sm:p-5">
            <DataTable
              title="Daftar paket revisi proyek"
              columns={columns}
              rows={rows}
              rowKey={(row) => row.id}
              searchPlaceholder="Cari proyek, kontrak, RO, atau Job..."
              searchValue={search}
              onSearchChange={(value) => { setSearch(value); setPage(1); }}
              remoteSearch
              emptyMessage="Belum ada paket revisi proyek yang menunggu tindak lanjut Anda."
              pagination={{
                page,
                pageSize,
                total: pagination?.total_datas ?? 0,
                totalPages: pagination?.total_pages ?? 1,
                onPageChange: setPage,
                onPageSizeChange: (value) => { setPageSize(value); setPage(1); },
              }}
            />
            {queue.isLoading && <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" /> Memuat antrean...</div>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
