"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DataTableFilters, type TableFilter as ReusableTableFilter } from "@/components/table/DataTableFilters";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { EmptyData } from "@/components/loading/EmptyData";

type Column<T> = {
  key: string;
  header: string;
  render: (row: T, index: number) => ReactNode;
  className?: string;
  filterable?: boolean;
};

type FilterOption = { label: string; value: string };
type TableFilter<T> = { field: keyof T | string; label: string; options: FilterOption[] };
type DataTableProps<T> = {
  columns: Column<T>[];
  title?: string;
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  pageSize?: number;
  rowsPerPageOptions?: number[];
  emptyMessage?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  hideSearch?: boolean;
  hidePagination?: boolean;
  filterField?: keyof T | string;
  filterOptions?: FilterOption[];
  defaultFilterValue?: string;
  filterLabel?: string;
  filters?: TableFilter<T>[];
  filterLayout?: "standard" | "balanced-4-3";
  groupBy?: (row: T) => string;
  groupHeader?: (rows: T[]) => ReactNode;
  filterValues?: Record<string, string>;
  toolbarActions?: ReactNode;
  /** Extra classes for pages that need a fixed, compact table layout. */
  tableClassName?: string;
  /** Extra classes for pages that provide their own table card. */
  tableContainerClassName?: string;
  remoteSearch?: boolean;
  onFilterChange?: (field: string, value: string) => void;
  pagination?: { page: number; pageSize: number; total: number; totalPages?: number; onPageChange: (page: number) => void; onPageSizeChange: (pageSize: number) => void };
};

const ALL_FILTER_VALUE = "__all";

/** Reusable client-side table with legacy FE search, filter and pagination layout. */
export function DataTable<T>({
  columns,
  title,
  rows,
  rowKey,
  pageSize: initialPageSize = 10,
  rowsPerPageOptions = [5, 10, 25],
  emptyMessage = "Belum ada data.",
  searchPlaceholder = "Cari data…",
  searchValue,
  onSearchChange,
  hideSearch = false,
  hidePagination = false,
  filterField,
  filterOptions = [],
  defaultFilterValue = ALL_FILTER_VALUE,
  filterLabel = "Status",
  filters = [],
  filterLayout = "standard",
  groupBy,
  groupHeader,
  filterValues: controlledFilterValues,
  toolbarActions,
  tableClassName,
  tableContainerClassName,
  remoteSearch = false,
  onFilterChange,
  pagination,
}: DataTableProps<T>) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(initialPageSize);
  const [localSearch, setLocalSearch] = useState("");
  const legacyFilter: TableFilter<T>[] = filterField && filterOptions.length ? [{ field: filterField, label: filterLabel, options: filterOptions }] : [];
  const activeFilters = filters.length ? filters : legacyFilter;
  const [localFilterValues, setLocalFilterValues] = useState<Record<string, string>>(() => Object.fromEntries(activeFilters.map((filter) => [String(filter.field), filter.field === filterField ? defaultFilterValue : ALL_FILTER_VALUE])));
  const filterValues = controlledFilterValues ?? localFilterValues;
  const activeSearch = searchValue ?? localSearch;
  const hasActiveFilters = activeFilters.some((filter) => (filterValues[String(filter.field)] ?? ALL_FILTER_VALUE) !== ALL_FILTER_VALUE);
  const remotePagination = Boolean(pagination);

  useEffect(() => {
    if (!remotePagination) setPage(0);
  }, [activeSearch, filterValues, rowsPerPage, remotePagination]);

  const filteredRows = useMemo(() => {
    if (remoteSearch || remotePagination) return rows;
    const query = activeSearch.trim().toLocaleLowerCase("id-ID");
    return rows.filter((row) => {
      if (
        activeFilters.some((filter) => {
          const selected = filterValues[String(filter.field)] ?? ALL_FILTER_VALUE;
          return selected !== ALL_FILTER_VALUE && String(row[filter.field as keyof T] ?? "") !== selected;
        })
      )
        return false;
      if (!query) return true;
      return columns
        .filter((column) => column.filterable !== false)
        .some((column) =>
          String(row[column.key as keyof T] ?? "")
            .toLocaleLowerCase("id-ID")
            .includes(query),
        );
    });
  }, [activeSearch, activeFilters, columns, filterValues, remoteSearch, remotePagination, rows]);
  const pageCount = Math.max(1, pagination?.totalPages ?? Math.ceil(filteredRows.length / rowsPerPage));
  const safePage = pagination ? Math.max(0, pagination.page - 1) : Math.min(page, pageCount - 1);
  const pageRows = useMemo(() => (pagination ? filteredRows : filteredRows.slice(safePage * rowsPerPage, (safePage + 1) * rowsPerPage)), [filteredRows, pagination, safePage, rowsPerPage]);
  const rowGroups = useMemo(() => {
    if (!groupBy) return [{ key: "__all", rows: pageRows }];
    const grouped = new Map<string, T[]>();
    for (const row of pageRows) {
      const key = groupBy(row);
      grouped.set(key, [...(grouped.get(key) ?? []), row]);
    }
    return grouped.size ? Array.from(grouped, ([key, groupedRows]) => ({ key, rows: groupedRows })) : [{ key: "__empty", rows: [] as T[] }];
  }, [groupBy, pageRows]);
  const totalRows = pagination?.total ?? filteredRows.length;
  const startItem = totalRows ? safePage * (pagination?.pageSize ?? rowsPerPage) + 1 : 0;
  const endItem = Math.min(safePage * (pagination?.pageSize ?? rowsPerPage) + pageRows.length, totalRows);

  function updateSearch(value: string) {
    setLocalSearch(value);
    onSearchChange?.(value);
    setPage(0);
  }
  function resetFilters() {
    const resetValues = Object.fromEntries(activeFilters.map((filter) => [String(filter.field), ALL_FILTER_VALUE]));
    setLocalFilterValues(resetValues);
    for (const [field, value] of Object.entries(resetValues)) onFilterChange?.(field, value);
    updateSearch("");
  }

  return (
    <section className="space-y-5" aria-label="Data">
      {!hideSearch ? <DataTableToolbar title={title} searchValue={activeSearch} searchPlaceholder={searchPlaceholder} onSearchChange={updateSearch} actions={toolbarActions} /> : null}
      {activeFilters.length > 0 ? (
        <DataTableFilters
          filters={activeFilters.map((filter) => ({ ...filter, field: String(filter.field) })) as ReusableTableFilter[]}
          values={filterValues}
          onChange={(field, value) => {
            setLocalFilterValues((current) => ({ ...current, [field]: value }));
            onFilterChange?.(field, value);
            setPage(0);
          }}
          onReset={resetFilters}
          layout={filterLayout}
        />
      ) : null}
      <div className={groupBy ? "space-y-4" : `overflow-hidden rounded-xl border border-border bg-background shadow-sm ${tableContainerClassName ?? ""}`}>
        {rowGroups.map((group) => (
          <div key={group.key} className={groupBy ? `overflow-hidden rounded-xl border border-border bg-background shadow-sm ${tableContainerClassName ?? ""}` : ""}>
            {groupBy && group.rows.length > 0 ? groupHeader?.(group.rows) : null}
            <div className="w-full overflow-x-auto">
              <Table className={`min-w-[45rem] ${tableClassName ?? ""}`}>
                <TableHeader>
                  <TableRow>
                    {columns.map((column) => (
                      <TableHead className={column.className} key={column.key} scope="col">
                        {column.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.rows.length ? (
                    group.rows.map((row, index) => (
                      <TableRow key={rowKey(row, safePage * rowsPerPage + index)}>
                        {columns.map((column) => (
                          <TableCell className={column.className} key={column.key}>
                            {column.render(row, safePage * rowsPerPage + index)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="p-4">
                        <EmptyData label={activeSearch || hasActiveFilters ? "Tidak ada hasil yang cocok." : emptyMessage} className="min-h-44 border-0 shadow-none" />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        ))}
        {!hidePagination && (
          <div className={`flex flex-col gap-3 border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between ${groupBy ? "rounded-xl border" : "border-t"}`}>
            <div className="flex items-center gap-2">
              <span>Baris per halaman</span>
              <Select value={String(pagination?.pageSize ?? rowsPerPage)} onValueChange={(value) => value && (pagination ? pagination.onPageSizeChange(Number(value)) : setRowsPerPage(Number(value)))}>
                <SelectTrigger size="sm" aria-label="Jumlah baris per halaman" className="w-[4.5rem] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...new Set([...rowsPerPageOptions, rowsPerPage])]
                    .sort((a, b) => a - b)
                    .map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span>
                {startItem}–{endItem} dari {totalRows}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon-sm" type="button" disabled={safePage === 0} onClick={() => (pagination ? pagination.onPageChange(safePage) : setPage((value) => Math.max(0, value - 1)))} aria-label="Halaman sebelumnya">
                  <ChevronLeft size={16} aria-hidden="true" />
                </Button>
                <span className="min-w-11 text-center" aria-live="polite">
                  {safePage + 1} / {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  type="button"
                  disabled={safePage + 1 >= pageCount}
                  onClick={() => (pagination ? pagination.onPageChange(safePage + 2) : setPage((value) => Math.min(pageCount - 1, value + 1)))}
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
