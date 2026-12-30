export function BillingIdentityCell({ name, customer, jobs = [], kjl }: { name?: string | null; customer?: string | null; jobs?: Array<string | null | undefined>; kjl?: string | null }) {
  const numbers = [...new Set(jobs.filter((value): value is string => Boolean(value?.trim())))];
  return <div className="min-w-[16rem] max-w-md space-y-1">
    <p className="break-words font-semibold">{name?.trim() || "Nama pekerjaan belum tercatat"}</p>
    <p className="break-words text-sm text-muted-foreground">{customer?.trim() || "Pelanggan belum tercatat"}</p>
    {numbers.length > 0 && <p className="break-words text-xs text-muted-foreground"><span className="font-medium">Job:</span> {numbers.join(", ")}</p>}
    {kjl && <p className="text-xs text-muted-foreground"><span className="font-medium">KJL:</span> {kjl}</p>}
  </div>;
}
