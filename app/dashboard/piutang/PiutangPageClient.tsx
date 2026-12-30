"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  CircleAlert,
  FileClock,
  FileText,
  Printer,
  ReceiptText,
  RefreshCw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/modal/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/table";
import { apiErrorMessage, requestHrisApi } from "@/lib/hris/api";
import { formatDate, formatRupiah } from "@/lib/hris/format";
import { useCurrentUser } from "@/lib/api/hooks";

type Row = Record<string, any>;
type View = "tagihan" | "surat";
const today = () => new Date().toISOString().slice(0, 10);
const tahapLabels: Record<string, string> = {
  PIUTANG_1: "Piutang 1",
  PIUTANG_2: "Piutang 2",
  PIUTANG_3: "Piutang 3",
};
const dateText = (value: unknown) =>
  value ? formatDate(value) : "Belum ditetapkan";
const amountText = (amount: unknown, currency: string) =>
  currency === "USD"
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(Number(amount ?? 0))
    : formatRupiah(amount);
const rowsOf = (response: any): Row[] =>
  Array.isArray(response?.data) ? response.data : [];
const paginationOf = (response: any) => response?.pagination ?? {};
const stageLabel = (value?: string) =>
  value ? (tahapLabels[value] ?? value) : "Selesai tahap 3";

function safeText(value: unknown) {
  return String(value ?? "—").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}

function printConcept(letter: Row) {
  const popup = window.open("", "_blank", "width=900,height=700");
  if (!popup) return;
  const value = amountText(
    letter.nilai_snapshot ?? letter.sisa_tagihan_snapshot,
    letter.mata_uang ?? "IDR",
  );
  popup.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>Konsep ${safeText(stageLabel(letter.tahap))}</title><style>body{font:14px Arial,sans-serif;color:#111827;margin:48px;line-height:1.6}.draft{border:1px solid #b45309;color:#92400e;background:#fffbeb;padding:10px 14px;margin-bottom:28px;font-weight:bold}.head{text-align:center;border-bottom:1px solid #9ca3af;padding-bottom:16px;margin-bottom:26px}.head h1{font-size:18px;margin:0}.head p{margin:4px 0;color:#4b5563}.title{text-align:center;text-decoration:underline;font-weight:bold;margin:26px 0}.grid{display:grid;grid-template-columns:190px 1fr;gap:8px 14px}.value{font-weight:600}.body{margin-top:30px;text-align:justify}.sign{margin:60px 0 0 auto;width:260px;text-align:center}@media print{body{margin:24mm}.draft{color:#92400e}}</style></head><body><div class="draft">KONSEP SURAT — BELUM DITERBITKAN</div><header class="head"><h1>SURAT PENAGIHAN ${safeText(stageLabel(letter.tahap)).toUpperCase()}</h1><p>Format resmi dan penandatangan mengikuti ketentuan instansi.</p></header><div class="grid"><div>Nomor surat</div><div class="value">${safeText(letter.nomor_surat || "Belum ditetapkan")}</div><div>Tanggal konsep</div><div class="value">${safeText(dateText(letter.tanggal_surat))}</div><div>Nomor invoice</div><div class="value">${safeText(letter.nomor_invoice_snapshot)}</div><div>Pelanggan</div><div class="value">${safeText(letter.nama_pelanggan_snapshot)}</div><div>Alamat</div><div class="value">${safeText(letter.alamat_pelanggan_snapshot || "Belum tersedia")}</div><div>Pekerjaan</div><div class="value">${safeText(letter.nama_sumber_snapshot)}</div><div>Nomor kontrak</div><div class="value">${safeText(letter.nomor_kontrak_snapshot)}</div><div>Saldo saat konsep</div><div class="value">${safeText(value)}</div></div><p class="body">Dengan hormat,<br><br>Merujuk invoice tersebut di atas, kami mencatat masih terdapat tagihan yang belum lunas sampai tanggal konsep ini dibuat. Mohon agar tindak lanjut pembayaran dilakukan sesuai ketentuan yang berlaku. Nilai saldo di atas merupakan snapshot saat konsep surat dibuat dan perlu diperiksa kembali sebelum surat diterbitkan.</p><p>Demikian disampaikan. Terima kasih atas perhatian dan kerja samanya.</p><div class="sign">Pejabat berwenang<br><br><br><br>________________________</div><script>window.onload=()=>window.print()</script></body></html>`,
  );
  popup.document.close();
}

export default function PiutangPageClient() {
  const user = useCurrentUser();
  const role = String(user.data?.role ?? "").toLowerCase();
  const canManage =
    role === "superadmin" || role === "keu_bendahara_pendapatan";
  const [view, setView] = useState<View>("tagihan");
  const [rows, setRows] = useState<Row[]>([]);
  const [letters, setLetters] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Row>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [dueFilter, setDueFilter] = useState("__all");
  const [sourceFilter, setSourceFilter] = useState("__all");
  const [letterFilter, setLetterFilter] = useState("__all");
  const [stageFilter, setStageFilter] = useState("__all");
  const [letterStatusFilter, setLetterStatusFilter] = useState("__all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [letterDate, setLetterDate] = useState(today());
  const [creating, setCreating] = useState(false);
  const [issueTarget, setIssueTarget] = useState<Row | null>(null);
  const [letterNumber, setLetterNumber] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [detail, setDetail] = useState<Row | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const response: any = await requestHrisApi("/api/piutang/ringkasan");
      setSummary(response?.data ?? {});
    } catch {
      setSummary({});
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) params.set("query", search.trim());
      if (view === "tagihan") {
        if (dueFilter !== "__all") params.set("jatuh_tempo", dueFilter);
        if (sourceFilter !== "__all") params.set("sumber", sourceFilter);
        if (letterFilter !== "__all") params.set("status_surat", letterFilter);
        const response: any = await requestHrisApi(`/api/piutang?${params}`);
        setRows(rowsOf(response));
        const pagination = paginationOf(response);
        setTotal(Number(pagination.total_datas ?? 0));
        setTotalPages(Number(pagination.total_pages ?? 1));
      } else {
        if (stageFilter !== "__all") params.set("tahap", stageFilter);
        if (letterStatusFilter !== "__all")
          params.set("status", letterStatusFilter);
        const response: any = await requestHrisApi(
          `/api/piutang/surat?${params}`,
        );
        setLetters(rowsOf(response));
        const pagination = paginationOf(response);
        setTotal(Number(pagination.total_datas ?? 0));
        setTotalPages(Number(pagination.total_pages ?? 1));
      }
    } catch (cause) {
      setError(apiErrorMessage(cause, "Daftar piutang belum dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }, [
    dueFilter,
    letterFilter,
    letterStatusFilter,
    limit,
    page,
    search,
    sourceFilter,
    stageFilter,
    view,
  ]);

  useEffect(() => {
    void loadList();
  }, [loadList]);
  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);
  useEffect(() => {
    setSelectedIds([]);
    setPage(1);
  }, [
    view,
    dueFilter,
    sourceFilter,
    letterFilter,
    stageFilter,
    letterStatusFilter,
  ]);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedIds.includes(String(row.id))),
    [rows, selectedIds],
  );
  const eligibleRows = rows.filter((row) => row.dapat_dibuatkan_surat);

  async function createConcepts() {
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const response: any = await requestHrisApi("/api/piutang/surat", {
        method: "POST",
        body: JSON.stringify({
          invoice_ids: selectedRows.map((row) => String(row.id)),
          tanggal_surat: letterDate,
        }),
      });
      const count = Array.isArray(response?.data)
        ? response.data.length
        : selectedRows.length;
      setNotice(
        `${count} konsep surat dibuat. Setiap invoice mendapat surat tersendiri.`,
      );
      setCreateOpen(false);
      setSelectedIds([]);
      setView("surat");
      setPage(1);
      await Promise.all([loadList(), loadSummary()]);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Konsep surat gagal dibuat."));
    } finally {
      setCreating(false);
    }
  }

  async function issueLetter() {
    if (!issueTarget) return;
    setIssuing(true);
    setError("");
    setNotice("");
    try {
      await requestHrisApi(
        `/api/piutang/surat/${encodeURIComponent(String(issueTarget.id))}/terbitkan`,
        {
          method: "PATCH",
          body: JSON.stringify({
            nomor_surat: letterNumber.trim() || undefined,
          }),
        },
      );
      setNotice(`${stageLabel(issueTarget.tahap)} ditandai telah diterbitkan.`);
      setIssueTarget(null);
      setLetterNumber("");
      await Promise.all([loadList(), loadSummary()]);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Status surat gagal diperbarui."));
    } finally {
      setIssuing(false);
    }
  }

  async function openDetail(invoiceId: string) {
    try {
      const response: any = await requestHrisApi(
        `/api/piutang/${encodeURIComponent(invoiceId)}`,
      );
      setDetail(response?.data ?? null);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Detail invoice gagal dimuat."));
    }
  }

  const activeColumns = [
    {
      key: "pilih",
      header: "Pilih",
      className: "w-14",
      render: (row: Row) => (
        <input
          aria-label={`Pilih invoice ${row.nomor_invoice}`}
          type="checkbox"
          disabled={!canManage || !row.dapat_dibuatkan_surat}
          checked={selectedIds.includes(String(row.id))}
          onChange={(event) =>
            setSelectedIds((current) =>
              event.target.checked
                ? [...current, String(row.id)]
                : current.filter((id) => id !== String(row.id)),
            )
          }
          className="size-4 accent-primary"
        />
      ),
    },
    {
      key: "nomor_invoice",
      header: "Invoice / Pelanggan",
      render: (row: Row) => (
        <button
          type="button"
          onClick={() => void openDetail(String(row.id))}
          className="text-left"
        >
          <span className="font-semibold text-foreground hover:underline">
            {row.nomor_invoice}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {row.nama_pelanggan}
          </span>
        </button>
      ),
    },
    {
      key: "nama_sumber",
      header: "Proyek / Order",
      render: (row: Row) => (
        <span className="block max-w-64">
          <span className="block truncate">{row.nama_sumber}</span>
          <span className="text-xs text-muted-foreground">
            {row.nomor_kontrak ||
              (row.sumber === "RETAIL"
                ? "Retail"
                : "Nomor kontrak belum tersedia")}
          </span>
        </span>
      ),
    },
    {
      key: "tanggal_jatuh_tempo",
      header: "Jatuh tempo",
      render: (row: Row) => (
        <span className="whitespace-nowrap">
          {dateText(row.tanggal_jatuh_tempo)}
          {row.terlambat ? (
            <span className="mt-1 block text-xs font-medium text-destructive">
              Terlambat {row.hari_terlambat} hari
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "sisa_tagihan",
      header: "Sisa tagihan",
      render: (row: Row) => (
        <span className="whitespace-nowrap font-semibold tabular-nums">
          {amountText(row.sisa_tagihan, row.mata_uang)}
        </span>
      ),
    },
    {
      key: "surat",
      header: "Riwayat surat",
      render: (row: Row) => (
        <div className="flex flex-wrap gap-1">
          {(row.surat_piutang_list ?? []).length ? (
            row.surat_piutang_list.map((letter: Row) => (
              <StatusBadge
                key={letter.id}
                status={letter.status === "DITERBITKAN" ? "ok" : "warn"}
              >
                {stageLabel(letter.tahap)}
                {letter.status === "KONSEP" ? " · Konsep" : ""}
              </StatusBadge>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">Belum ada</span>
          )}
        </div>
      ),
    },
    {
      key: "aksi",
      header: "Tahap berikutnya",
      render: (row: Row) => (
        <span className="whitespace-nowrap">
          {row.tahap_berikutnya ? (
            <StatusBadge
              status={row.dapat_dibuatkan_surat ? "warn" : "neutral"}
            >
              {stageLabel(row.tahap_berikutnya)}
            </StatusBadge>
          ) : (
            <StatusBadge status="neutral">
              Menunggu tindakan / selesai
            </StatusBadge>
          )}
        </span>
      ),
    },
  ];

  const letterColumns = [
    {
      key: "tahap",
      header: "Tahap",
      render: (row: Row) => (
        <StatusBadge status={row.status === "DITERBITKAN" ? "ok" : "warn"}>
          {stageLabel(row.tahap)}
        </StatusBadge>
      ),
    },
    {
      key: "nomor_invoice_snapshot",
      header: "Invoice / Pelanggan",
      render: (row: Row) => (
        <>
          <span className="font-semibold">{row.nomor_invoice_snapshot}</span>
          <span className="block text-xs text-muted-foreground">
            {row.nama_pelanggan_snapshot}
          </span>
        </>
      ),
    },
    {
      key: "nama_sumber_snapshot",
      header: "Proyek / Order",
      render: (row: Row) => (
        <span className="block max-w-56 truncate">
          {row.nama_sumber_snapshot}
        </span>
      ),
    },
    {
      key: "nomor_surat",
      header: "Nomor surat",
      render: (row: Row) =>
        row.nomor_surat || (
          <span className="text-muted-foreground">Belum dicatat</span>
        ),
    },
    {
      key: "tanggal_surat",
      header: "Tanggal / saldo snapshot",
      render: (row: Row) => (
        <>
          <span>{dateText(row.tanggal_surat)}</span>
          <span className="block text-xs font-medium">
            {amountText(
              row.nilai_snapshot ?? row.sisa_tagihan_snapshot,
              row.mata_uang,
            )}
          </span>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: Row) => (
        <StatusBadge status={row.status === "DITERBITKAN" ? "ok" : "warn"}>
          {row.status === "DITERBITKAN" ? "Diterbitkan" : "Konsep"}
        </StatusBadge>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (row: Row) => (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={() => printConcept(row)}
          >
            <Printer /> Cetak konsep
          </Button>
          {canManage && row.status === "KONSEP" ? (
            <Button
              size="sm"
              type="button"
              onClick={() => {
                setIssueTarget(row);
                setLetterNumber(row.nomor_surat ?? "");
              }}
            >
              <Send /> Tandai terbit
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 p-4 sm:p-6">
      <Card className="bg-gradient-to-r from-background to-amber-50/60">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-amber-100 p-2.5 text-amber-800">
              <ReceiptText className="size-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Keuangan · Penerimaan
              </p>
              <h1 className="mt-1 text-xl font-semibold">
                Piutang & Surat Penagihan
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                Pantau invoice yang masih memiliki saldo, siapkan surat per
                invoice, lalu catat saat surat benar-benar diterbitkan.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void loadList();
              void loadSummary();
            }}
          >
            <RefreshCw /> Muat ulang
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [
            "Invoice belum lunas",
            summary.invoice_aktif ?? "—",
            FileText,
            "bg-blue-50 text-blue-700",
          ],
          [
            "Terlambat",
            summary.terlambat ?? "—",
            CircleAlert,
            "bg-red-50 text-red-700",
          ],
          [
            "Terlambat tanpa surat",
            summary.belum_ada_surat ?? "—",
            ReceiptText,
            "bg-amber-50 text-amber-800",
          ],
          [
            "Konsep menunggu terbit",
            summary.konsep_perlu_diterbitkan ?? "—",
            FileClock,
            "bg-violet-50 text-violet-700",
          ],
        ].map(([label, value, Icon, tone]: any) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3 px-4 py-4">
              <span className={`rounded-lg p-2.5 ${tone}`}>
                <Icon className="size-4" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-xl font-semibold tabular-nums">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2 border-b pb-3">
            <Button
              type="button"
              size="sm"
              variant={view === "tagihan" ? "default" : "outline"}
              onClick={() => setView("tagihan")}
            >
              Tagihan aktif
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "surat" ? "default" : "outline"}
              onClick={() => setView("surat")}
            >
              Surat & riwayat
            </Button>
            {view === "tagihan" && canManage ? (
              <Button
                className="ml-auto"
                type="button"
                disabled={!selectedRows.length}
                onClick={() => setCreateOpen(true)}
              >
                <FileText /> Buat konsep surat
                {selectedRows.length ? ` (${selectedRows.length})` : ""}
              </Button>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Cari invoice, pelanggan, proyek / kontrak
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Ketik kata kunci…"
              />
            </label>
            {view === "tagihan" ? (
              <>
                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                  Jatuh tempo
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={dueFilter}
                    onChange={(event) => setDueFilter(event.target.value)}
                  >
                    <option value="__all">Semua tagihan aktif</option>
                    <option value="TERLAMBAT">Terlambat</option>
                    <option value="BELUM_JATUH_TEMPO">Belum jatuh tempo</option>
                    <option value="TANPA_JATUH_TEMPO">Tanpa jatuh tempo</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                  Sumber invoice
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={sourceFilter}
                    onChange={(event) => setSourceFilter(event.target.value)}
                  >
                    <option value="__all">Semua sumber</option>
                    <option value="PROYEK">Proyek</option>
                    <option value="RETAIL">Retail</option>
                    <option value="PENYEWAAN">Penyewaan</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                  Riwayat surat
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={letterFilter}
                    onChange={(event) => setLetterFilter(event.target.value)}
                  >
                    <option value="__all">Semua</option>
                    <option value="TANPA_SURAT">Belum ada surat</option>
                    <option value="KONSEP">Ada konsep</option>
                    <option value="DITERBITKAN">Pernah diterbitkan</option>
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                  Tahap surat
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={stageFilter}
                    onChange={(event) => setStageFilter(event.target.value)}
                  >
                    <option value="__all">Semua tahap</option>
                    <option value="PIUTANG_1">Piutang 1</option>
                    <option value="PIUTANG_2">Piutang 2</option>
                    <option value="PIUTANG_3">Piutang 3</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-medium text-muted-foreground">
                  Status surat
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={letterStatusFilter}
                    onChange={(event) =>
                      setLetterStatusFilter(event.target.value)
                    }
                  >
                    <option value="__all">Semua status</option>
                    <option value="KONSEP">Konsep</option>
                    <option value="DITERBITKAN">Diterbitkan</option>
                  </select>
                </label>
              </>
            )}
          </div>
          {view === "tagihan" && canManage ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={
                    eligibleRows.length > 0 &&
                    eligibleRows.every((row) =>
                      selectedIds.includes(String(row.id)),
                    )
                  }
                  onChange={(event) =>
                    setSelectedIds(
                      event.target.checked
                        ? [
                            ...new Set([
                              ...selectedIds,
                              ...eligibleRows.map((row) => String(row.id)),
                            ]),
                          ]
                        : selectedIds.filter(
                            (id) =>
                              !eligibleRows.some(
                                (row) => String(row.id) === id,
                              ),
                          ),
                    )
                  }
                />
                Pilih invoice terlambat yang dapat dibuatkan surat pada halaman
                ini
              </label>
              <span className="ml-auto">
                Tahap surat berikutnya ditentukan per invoice dan berurutan
                Piutang 1 → 2 → 3.
              </span>
            </div>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          {notice ? (
            <p
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              {notice}
            </p>
          ) : null}
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Memuat daftar…
            </p>
          ) : view === "tagihan" ? (
            <DataTable
              rows={rows}
              columns={activeColumns}
              rowKey={(row) => String(row.id)}
              hideSearch
              remoteSearch
              emptyMessage="Belum ada invoice tertunggak yang sesuai filter."
              pagination={{
                page,
                pageSize: limit,
                total,
                totalPages,
                onPageChange: setPage,
                onPageSizeChange: (size) => {
                  setLimit(size);
                  setPage(1);
                },
              }}
            />
          ) : (
            <DataTable
              rows={letters}
              columns={letterColumns}
              rowKey={(row) => String(row.id)}
              hideSearch
              remoteSearch
              emptyMessage="Belum ada surat penagihan."
              pagination={{
                page,
                pageSize: limit,
                total,
                totalPages,
                onPageChange: setPage,
                onPageSizeChange: (size) => {
                  setLimit(size);
                  setPage(1);
                },
              }}
            />
          )}
        </CardContent>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat konsep surat penagihan"
        description="Sistem membuat satu konsep untuk setiap invoice yang dipilih. Invoice harus sudah melewati jatuh tempo."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={creating || !selectedRows.length}
              onClick={() => void createConcepts()}
            >
              <FileText />{" "}
              {creating ? "Membuat…" : `Buat ${selectedRows.length} konsep`}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block space-y-1 text-sm font-medium">
            Tanggal konsep
            <input
              type="date"
              className="h-9 w-full rounded-md border border-input bg-background px-3"
              value={letterDate}
              onChange={(event) => setLetterDate(event.target.value)}
            />
          </label>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-sm font-medium">
              Invoice yang dipilih ({selectedRows.length})
            </p>
            <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto text-sm">
              {selectedRows.map((row) => (
                <li key={row.id} className="flex justify-between gap-3">
                  <span>
                    {row.nomor_invoice} · {row.nama_pelanggan}
                  </span>
                  <span className="shrink-0 font-medium">
                    {stageLabel(row.tahap_berikutnya)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Nomor surat resmi dan format final dapat dicatat setelah konsep
            ditinjau. Konsep belum dihitung sebagai surat terbit dan tidak
            membuka tahap berikutnya.
          </p>
        </div>
      </Modal>

      <Modal
        open={Boolean(issueTarget)}
        onClose={() => setIssueTarget(null)}
        title="Tandai surat telah diterbitkan"
        description="Tahap berikutnya untuk invoice ini baru dapat dibuat setelah status surat ini diterbitkan."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIssueTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={issuing}
              onClick={() => void issueLetter()}
            >
              <Check /> {issuing ? "Menyimpan…" : "Konfirmasi terbit"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-muted/40 p-3 text-sm">
            <p className="font-semibold">
              {issueTarget?.nomor_invoice_snapshot} ·{" "}
              {stageLabel(issueTarget?.tahap)}
            </p>
            <p className="mt-1 text-muted-foreground">
              Saldo snapshot{" "}
              {amountText(
                issueTarget?.nilai_snapshot ??
                  issueTarget?.sisa_tagihan_snapshot,
                issueTarget?.mata_uang,
              )}
            </p>
          </div>
          <label className="block space-y-1 text-sm font-medium">
            Nomor surat resmi (opsional)
            <Input
              value={letterNumber}
              onChange={(event) => setLetterNumber(event.target.value)}
              placeholder="Isi nomor yang sudah ditetapkan"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Tanggal terbit dan petugas pencatat akan tersimpan otomatis. Nomor
            dapat dibiarkan kosong karena pola penomoran resmi belum
            dikonfirmasi.
          </p>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Detail tagihan piutang"
        description="Saldo tagihan, pembayaran yang sudah tercatat, dan riwayat surat untuk invoice ini."
        size="lg"
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={() => setDetail(null)}
          >
            Tutup
          </Button>
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">
                  Invoice / pelanggan
                </p>
                <p className="mt-1 font-semibold">{detail.nomor_invoice}</p>
                <p className="text-sm">{detail.nama_pelanggan}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Proyek / order</p>
                <p className="mt-1 font-semibold">{detail.nama_sumber}</p>
                <p className="text-sm">
                  {detail.nomor_kontrak ?? "Nomor kontrak belum tersedia"}
                </p>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Nilai invoice</p>
                <p className="mt-1 font-semibold">
                  {amountText(detail.nominal, detail.mata_uang)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Dibayar (netto):{" "}
                  {amountText(detail.nominal_dibayar, detail.mata_uang)}
                </p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-xs text-amber-800">Sisa tagihan</p>
                <p className="mt-1 font-semibold text-amber-950">
                  {amountText(detail.sisa_tagihan, detail.mata_uang)}
                </p>
                <p className="text-sm text-amber-900">
                  Jatuh tempo {dateText(detail.tanggal_jatuh_tempo)}
                </p>
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <h3 className="text-sm font-semibold">Surat penagihan</h3>
              {detail.surat_piutang_list?.length ? (
                <ul className="mt-2 divide-y">
                  {detail.surat_piutang_list.map((letter: Row) => (
                    <li
                      key={letter.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                    >
                      <span>
                        {stageLabel(letter.tahap)} ·{" "}
                        {dateText(letter.tanggal_surat)}
                        {letter.nomor_surat ? ` · ${letter.nomor_surat}` : ""}
                      </span>
                      <StatusBadge
                        status={letter.status === "DITERBITKAN" ? "ok" : "warn"}
                      >
                        {letter.status === "DITERBITKAN"
                          ? "Diterbitkan"
                          : "Konsep"}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Belum ada surat.
                </p>
              )}
            </div>
            <div className="rounded-lg border p-3">
              <h3 className="text-sm font-semibold">Pembayaran tervalidasi</h3>
              {detail.pembayaran?.length ? (
                <ul className="mt-2 divide-y">
                  {detail.pembayaran.map((payment: Row, index: number) => (
                    <li key={index} className="py-2 text-sm">
                      Pembayaran {index + 1}:{" "}
                      {amountText(
                        Number(payment.nominal) +
                          Number(payment.ppn_dititipkan ?? 0),
                        detail.mata_uang,
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Belum ada pembayaran tervalidasi.
                </p>
              )}
            </div>
          </div>
        ) : (
          <p>Memuat detail…</p>
        )}
      </Modal>
    </div>
  );
}
