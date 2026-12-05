"use client";

const satuanGroups = [
  { label: "Jumlah", options: ["Sampel", "Botol", "Buah"] },
  { label: "Massa", options: ["mg", "Gram", "kg"] },
  { label: "Volume", options: ["mL", "Liter"] },
] as const;

export const SATUAN_PERCONTO = satuanGroups.flatMap((group) => group.options);

export function SatuanSelect({
  value,
  onChange,
  required = false,
  className = "h-10 rounded-md border border-input bg-background px-3",
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}) {
  const isLegacyValue = Boolean(value) && !SATUAN_PERCONTO.includes(value as (typeof SATUAN_PERCONTO)[number]);

  return (
    <select
      required={required}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    >
      <option value="">Pilih satuan</option>
      {isLegacyValue && (
        <option value={value}>Data tersimpan: {value}</option>
      )}
      {satuanGroups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
