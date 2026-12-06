"use client";

const satuanGroups = [
  { label: "Jumlah", options: ["Sampel", "Botol", "Buah"] },
  { label: "Massa", options: ["mg", "Gram", "kg"] },
  { label: "Volume", options: ["mL", "Liter"] },
] as const;
const layananGroup = { label: "Layanan", options: ["Paket"] } as const;

export const SATUAN_PERCONTO = satuanGroups.flatMap((group) => group.options);

export function SatuanSelect({
  value,
  onChange,
  required = false,
  allowPackage = false,
  className = "h-10 rounded-md border border-input bg-background px-3",
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  allowPackage?: boolean;
  className?: string;
}) {
  const groups = allowPackage ? [...satuanGroups, layananGroup] : satuanGroups;
  const availableValues = groups.flatMap((group) => group.options);
  const isLegacyValue = Boolean(value) && !availableValues.includes(value as (typeof availableValues)[number]);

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
      {groups.map((group) => (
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
