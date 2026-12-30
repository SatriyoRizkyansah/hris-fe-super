import { formatRupiah } from "@/lib/hris/format";

function percentage(value: number, total: number) {
  return total > 0 ? `${((value / total) * 100).toFixed(2)}% dari nilai kontrak` : "Persentase tampil setelah nilai kontrak tersedia";
}

export function ProjectPendingValueSummary({
  contractValue,
  directCost,
  filledRoCount,
}: {
  contractValue: number;
  directCost: number;
  filledRoCount: number;
}) {
  const margin = contractValue - directCost;
  const values = [
    {
      label: "Nilai kontrak",
      value: contractValue,
      caption: "Nilai kontrak proyek",
      tone: "border-t-slate-500 text-slate-950",
      captionTone: "text-muted-foreground",
    },
    {
      label: "Direct Cost saat ini",
      value: directCost,
      caption: filledRoCount > 0
        ? `${filledRoCount} RO sudah diisi · ${percentage(directCost, contractValue)}`
        : "Belum ada plafon RO yang diisi",
      tone: "border-t-sky-600 text-sky-950",
      captionTone: "text-sky-800",
    },
    {
      label: "Margin saat ini",
      value: margin,
      caption: `${percentage(margin, contractValue)} · nilai kontrak dikurangi Direct Cost`,
      tone: margin < 0 ? "border-t-rose-600 text-rose-700" : "border-t-emerald-600 text-emerald-700",
      captionTone: margin < 0 ? "text-rose-700" : "text-emerald-800",
    },
  ];

  return (
    <section aria-labelledby="project-pending-value-title" className="space-y-3 rounded-lg border bg-white p-4 shadow-sm sm:p-5">
      <div>
        <h2 id="project-pending-value-title" className="text-sm font-semibold">Ringkasan nilai proyek</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Direct Cost dihitung dari plafon RO yang sudah diisi. Nilainya dapat berubah saat DPM lain melengkapi alokasinya; margin adalah sisa nilai kontrak setelah Direct Cost saat ini.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {values.map((item) => (
          <div key={item.label} className={`min-w-0 rounded-md border border-slate-200 border-t-2 bg-slate-50/60 p-3 ${item.tone}`}>
            <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
            <p className="mt-1.5 break-words text-lg font-bold tracking-tight tabular-nums sm:text-xl">{formatRupiah(item.value)}</p>
            <p className={`mt-1 text-[11px] leading-relaxed ${item.captionTone}`}>{item.caption}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
