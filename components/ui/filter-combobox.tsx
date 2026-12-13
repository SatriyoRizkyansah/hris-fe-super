"use client";

import * as React from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { cn } from "cn";

type FilterOption = { label: string; value: string; badges?: string[]; createValue?: string; disabled?: boolean };

type FilterComboboxProps = {
  options: FilterOption[];
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  invalid?: boolean;
  disabled?: boolean;
  createLabel?: (query: string) => string;
  onCreate?: (query: string) => void;
};

export function FilterCombobox({ options, value, onValueChange, label, invalid = false, disabled = false, createLabel, onCreate }: FilterComboboxProps) {
  const [query, setQuery] = React.useState("");
  const [createdSelection, setCreatedSelection] = React.useState<FilterOption | null>(null);
  const selectedOption = options.find((option) => option.value === value) ?? createdSelection;
  const normalizedQuery = query.trim();
  const matchesQuery = (option: FilterOption, text: string) => {
    const queryTokens = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("id-ID").match(/[\p{L}\p{N}]+/gu) ?? [];
    if (queryTokens.length === 0) return true;
    const words = [option.label, ...(option.badges ?? [])].join(" ").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("id-ID").match(/[\p{L}\p{N}]+/gu) ?? [];
    return queryTokens.every((token) => words.some((word) => word.startsWith(token) || word.includes(token)));
  };
  const optionMatchesQuery = normalizedQuery.length > 0 && options.some((option) => matchesQuery(option, normalizedQuery));
  const createOption = createLabel && onCreate && normalizedQuery && !optionMatchesQuery
    ? { label: createLabel(normalizedQuery), value: "__filter_combobox_create__", createValue: normalizedQuery, badges: ["Identitas baru"] }
    : null;
  const items = createOption ? [...options, createOption] : options;

  return (
    <Combobox.Root
      items={items}
      value={selectedOption}
      filter={(option, search) => matchesQuery(option, search)}
      onValueChange={(option) => {
        if (option?.createValue) {
          setCreatedSelection({ label: option.createValue, value: option.value, badges: ["Identitas baru"] });
          onCreate?.(option.createValue);
        } else if (option) {
          setCreatedSelection(null);
          onValueChange(option.value);
        }
        setQuery("");
      }}
      onInputValueChange={setQuery}
      itemToStringLabel={(option) => [option.label, ...(option.badges ?? [])].join(" ")}
      itemToStringValue={(option) => option.value}
      autoHighlight
    >
      <Combobox.Trigger
        aria-label={`Filter ${label.toLocaleLowerCase("id-ID")}`}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        className={`flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground outline-none transition-colors focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 ${invalid ? "border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500/30" : "border-input focus-visible:border-ring focus-visible:ring-ring/30"}`}
      >
        <Combobox.Value>
          {(selected) => (
            <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
              <span className="min-w-0 flex-1 truncate">{selected?.label ?? label}</span>
              {selected?.badges?.length ? (
                <>
                  <span className="max-w-32 truncate rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium leading-4 text-slate-600">{selected.badges[0]}</span>
                  {selected.badges.length > 1 && <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium leading-4 text-slate-600">+{selected.badges.length - 1}</span>}
                </>
              ) : null}
            </span>
          )}
        </Combobox.Value>
        <Combobox.Icon>
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Combobox.Icon>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner side="bottom" sideOffset={4} align="start" className="z-50 w-[var(--anchor-width)] min-w-0">
          <Combobox.Popup className="h-fit max-h-80 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md">
            <div className="border-b border-border p-1.5">
              <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-background px-2.5 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/30">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <Combobox.Input
                  aria-label={`Cari opsi ${label.toLocaleLowerCase("id-ID")}`}
                  placeholder="Search..."
                  className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-foreground outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-muted-foreground"
                />
              </div>
            </div>
            <Combobox.List className="h-fit max-h-64 overflow-y-auto p-1">
              {(option: FilterOption) => (
                <Combobox.Item
                  key={option.value}
                  value={option}
                  disabled={option.disabled}
                  className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 ${option.createValue ? "font-medium text-sky-800" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    {option.createValue && <Plus className="mr-2 inline h-4 w-4" aria-hidden="true" />}
                    <span className="block truncate">{option.label}</span>
                    {option.badges?.length ? (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {option.badges.slice(0, 2).map((badge) => <span key={badge} className="max-w-48 truncate rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium leading-4 text-slate-600">{badge}</span>)}
                        {option.badges.length > 2 && <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium leading-4 text-slate-600">+{option.badges.length - 2} info</span>}
                      </span>
                    ) : null}
                  </span>
                  <Combobox.ItemIndicator>
                    <Check className={cn("h-4 w-4", option.value === selectedOption?.value ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
