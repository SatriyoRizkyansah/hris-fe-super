"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilterCombobox } from "@/components/ui/filter-combobox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiErrorMessage, bodyData, requestHrisApi } from "@/lib/hris/api";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";

export type ProjectClient = { id: string; nama: string; npwp?: string | null; alamat?: string | null };
type ClientForm = { nama: string; npwp: string; alamat: string };

function extractClients(value: unknown, depth = 0): ProjectClient[] {
  if (Array.isArray(value)) return value as ProjectClient[];
  if (!value || typeof value !== "object" || depth > 6) return [];
  const record = value as Record<string, unknown>;
  for (const key of ["items", "list", "results", "data"]) {
    if (record[key] !== undefined) {
      const rows = extractClients(record[key], depth + 1);
      if (rows.length || Array.isArray(record[key])) return rows;
    }
  }
  return [];
}

const emptyForm = (): ClientForm => ({ nama: "", npwp: "", alamat: "" });

export function ProjectClientField({
  clientId,
  name,
  label = "Nama klien",
  required = false,
  onSelect,
}: {
  clientId: string;
  name: string;
  label?: string;
  required?: boolean;
  onSelect: (client: ProjectClient | null) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [createdClients, setCreatedClients] = useState<ProjectClient[]>([]);
  const [formError, setFormError] = useState("");
  const clientsQuery = use_query({
    tag: "masterClient",
    method: "list",
    params: undefined,
    queryFn: async () => {
      setBrowserToken();
      return requestHrisApi("/api/master-client", { method: "GET" });
    },
  });
  const clients = useMemo(() => {
    const rows = [...createdClients, ...extractClients(clientsQuery.data)];
    return rows.filter((client, index) => rows.findIndex((row) => row.id === client.id) === index);
  }, [clientsQuery.data, createdClients]);
  const selectedClient = clients.find((client) => client.id === clientId) ?? null;
  const clientByName = !clientId && name.trim()
    ? clients.find((client) => client.nama.trim().toLocaleLowerCase("id-ID") === name.trim().toLocaleLowerCase("id-ID")) ?? null
    : null;

  useEffect(() => {
    if (!clientId && clientByName) onSelect(clientByName);
  }, [clientId, clientByName, onSelect]);

  const createClient = use_mutation<ProjectClient, Error, ClientForm>({
    tag: "masterClient",
    method: "create",
    invalidateKeys: [["api", "masterClient"]],
    mutationFn: async (body) => {
      setBrowserToken();
      const response = await requestHrisApi("/api/master-client", {
        method: "POST",
        body: JSON.stringify({ nama: body.nama.trim(), npwp: body.npwp.trim() || undefined, alamat: body.alamat.trim() || undefined }),
      });
      const client = bodyData<ProjectClient>(response);
      if (!client?.id) throw new Error("Data klien tidak diterima dari server.");
      return client;
    },
    successMessage: "Klien berhasil ditambahkan ke master klien.",
    onSuccess: (client) => {
      setCreatedClients((current) => [client, ...current]);
      onSelect(client);
      setForm(emptyForm());
      setFormError("");
      setCreateOpen(false);
    },
  });

  const options = [
    { value: "", label: "Pilih klien" },
    ...clients.map((client) => ({
      value: client.id,
      label: client.nama,
      badges: client.npwp ? [`NPWP ${client.npwp}`] : [],
    })),
  ];

  function submitNewClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.nama.trim()) {
      setFormError("Nama klien wajib diisi.");
      return;
    }
    setFormError("");
    createClient.mutate(form);
  }

  return (
    <div className="grid min-w-0 gap-1.5 text-sm font-medium">
      <div className="flex min-h-5 min-w-0 items-center justify-between gap-2">
        <Label className="min-w-0 leading-5">{label}{required ? " *" : ""}</Label>
        {!createOpen ? (
          <Button type="button" variant="ghost" size="sm" className="h-5 shrink-0 whitespace-nowrap px-1.5 text-xs" onClick={() => { setForm(emptyForm()); setFormError(""); setCreateOpen(true); }}>
            <Plus size={12} /> Tambah klien
          </Button>
        ) : null}
      </div>
      <FilterCombobox
        options={options}
        value={clientId || clientByName?.id || ""}
        onValueChange={(value) => onSelect(clients.find((client) => client.id === value) ?? null)}
        label="Cari klien"
      />
      {clientsQuery.isLoading ? <p className="text-xs font-normal text-muted-foreground">Memuat daftar klien…</p> : null}
      {clientsQuery.isError ? (
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-normal text-amber-900">
          <span className="min-w-0">{apiErrorMessage(clientsQuery.error, "Daftar klien belum dapat dimuat.")}</span>
          <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 bg-white" onClick={() => void clientsQuery.refetch()}><RotateCw size={13} /> Muat ulang</Button>
        </div>
      ) : null}
      {(selectedClient ?? clientByName) ? (
        <div className="grid gap-1 rounded-md border bg-muted/20 px-3 py-2 text-xs font-normal text-muted-foreground sm:grid-cols-2">
          <span><strong className="font-medium text-foreground">NPWP:</strong> {(selectedClient ?? clientByName)?.npwp || "Belum diisi"}</span>
          <span className="sm:col-span-2"><strong className="font-medium text-foreground">Alamat:</strong> {(selectedClient ?? clientByName)?.alamat || "Belum diisi"}</span>
        </div>
      ) : null}
      {createOpen ? (
        <form onSubmit={submitNewClient} className="mt-1 space-y-3 rounded-lg border border-dashed bg-muted/10 p-3">
          <div>
            <p className="text-sm font-semibold">Tambah master klien</p>
            <p className="mt-0.5 text-xs font-normal text-muted-foreground">Klien baru akan langsung tersimpan dan dipilih untuk proyek ini.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium">
              <span>Nama klien *</span>
              <Input autoFocus value={form.nama} onChange={(event) => setForm((current) => ({ ...current, nama: event.target.value }))} maxLength={200} />
            </label>
            <label className="grid gap-1.5 text-xs font-medium">
              <span>NPWP</span>
              <Input value={form.npwp} onChange={(event) => setForm((current) => ({ ...current, npwp: event.target.value }))} maxLength={40} />
            </label>
          </div>
          <label className="grid gap-1.5 text-xs font-medium">
            <span>Alamat</span>
              <textarea rows={2} value={form.alamat} onChange={(event) => setForm((current) => ({ ...current, alamat: event.target.value }))} maxLength={500} className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
          </label>
          {formError || createClient.isError ? <Alert variant="destructive"><AlertDescription>{formError || apiErrorMessage(createClient.error, "Klien gagal ditambahkan.")}</AlertDescription></Alert> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => { setCreateOpen(false); setFormError(""); }}>Batal</Button>
            <Button type="submit" size="sm" disabled={createClient.isPending}>{createClient.isPending ? "Menyimpan…" : "Simpan klien"}</Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
