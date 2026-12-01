"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Modal } from "@/components/modal/Modal";
import { DataTable } from "@/components/table/DataTable";
import { EmptyData } from "@/components/loading/EmptyData";
import { useCurrentUser, setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";
import { use_query } from "@/lib/api/use_query";
import { apiErrorMessage, bodyData, requestHrisApi } from "@/lib/hris/api";

type ClientRow = {
  id: string;
  nama: string;
  npwp?: string | null;
  alamat?: string | null;
  status_aktif: "AKTIF" | "NONAKTIF";
};
type ClientForm = { nama: string; npwp: string; alamat: string };
type UpdateVariables = { id: string; body: Partial<ClientForm> & { status_aktif?: boolean } };

const blankForm = (): ClientForm => ({ nama: "", npwp: "", alamat: "" });
const listKey = ["api", "masterClient"] as const;

export default function ClientMasterPage() {
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ClientRow | null>(null);
  const [form, setForm] = useState<ClientForm>(blankForm());
  const [formError, setFormError] = useState("");
  const canManage = ["superadmin", "koordinator", "subkoor"].includes(String(user.data?.role ?? "").toLowerCase());

  const list = use_query({
    tag: "masterClient",
    method: "listAll",
    params: undefined,
    queryFn: async () => {
      setBrowserToken();
      return requestHrisApi("/api/master-client?include_nonaktif=true", { method: "GET" });
    },
  });
  const create = use_mutation<ClientRow, Error, ClientForm>({
    tag: "masterClient",
    method: "create",
    invalidateKeys: [listKey],
    mutationFn: async (body) => {
      setBrowserToken();
      const response = await requestHrisApi("/api/master-client", {
        method: "POST",
        body: JSON.stringify({ nama: body.nama.trim(), npwp: body.npwp.trim() || undefined, alamat: body.alamat.trim() || undefined }),
      });
      const client = bodyData<ClientRow>(response);
      if (!client?.id) throw new Error("Data klien tidak diterima dari server.");
      return client;
    },
    successMessage: "Klien berhasil ditambahkan.",
    onSuccess: closeForm,
  });
  const update = use_mutation<ClientRow, Error, UpdateVariables>({
    tag: "masterClient",
    method: "update",
    invalidateKeys: [listKey],
    mutationFn: async ({ id, body }) => {
      setBrowserToken();
      const response = await requestHrisApi(`/api/master-client/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      const client = bodyData<ClientRow>(response);
      if (!client?.id) throw new Error("Data klien tidak diterima dari server.");
      return client;
    },
    successMessage: (_client, variables) => variables.body.status_aktif === undefined
      ? "Data klien berhasil diperbarui."
      : variables.body.status_aktif
        ? "Klien berhasil diaktifkan."
        : "Klien berhasil dinonaktifkan.",
    onSuccess: closeForm,
  });
  const changeStatus = use_mutation<ClientRow, Error, UpdateVariables>({
    tag: "masterClient",
    method: "changeStatus",
    invalidateKeys: [listKey],
    mutationFn: async ({ id, body }) => {
      setBrowserToken();
      const response = await requestHrisApi(`/api/master-client/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      const client = bodyData<ClientRow>(response);
      if (!client?.id) throw new Error("Data klien tidak diterima dari server.");
      return client;
    },
    successMessage: (_client, variables) => variables.body.status_aktif ? "Klien berhasil diaktifkan." : "Klien berhasil dinonaktifkan.",
  });

  const rows = bodyData<ClientRow[]>(list.data) ?? [];

  function closeForm() {
    setOpen(false);
    setSelected(null);
    setForm(blankForm());
    setFormError("");
  }

  function openCreate() {
    setSelected(null);
    setForm(blankForm());
    setFormError("");
    setOpen(true);
  }

  function openEdit(client: ClientRow) {
    setSelected(client);
    setForm({ nama: client.nama, npwp: client.npwp ?? "", alamat: client.alamat ?? "" });
    setFormError("");
    setOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.nama.trim()) {
      setFormError("Nama klien wajib diisi.");
      return;
    }
    setFormError("");
    if (selected) {
      update.mutate({ id: selected.id, body: { nama: form.nama.trim(), npwp: form.npwp.trim(), alamat: form.alamat.trim() } });
    } else {
      create.mutate(form);
    }
  }

  const saving = create.isPending || update.isPending;

  return (
    <section className="hris-page space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Master Klien</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola identitas klien yang digunakan pada data proyek. Klien yang tidak digunakan lagi dapat dinonaktifkan.</p>
        </div>
        {canManage ? <Button onClick={openCreate}><Plus size={16} /> Tambah Klien</Button> : null}
      </header>

      <Card>
        <CardContent className="pt-4">
          {list.isLoading ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">Memuat master klien...</p>
          ) : list.isError ? (
            <EmptyData label="Daftar klien belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()}>Coba lagi</Button>} />
          ) : (
            <DataTable<ClientRow>
              title="Daftar Klien"
              rows={rows}
              rowKey={(row) => row.id}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              searchPlaceholder="Cari nama, NPWP, atau alamat klien..."
              emptyMessage="Belum ada klien yang terdaftar."
              filters={[{ field: "status_aktif", label: "Status klien", options: [
                { label: "Aktif", value: "AKTIF" },
                { label: "Nonaktif", value: "NONAKTIF" },
              ] }]}
              columns={[
                { key: "nama", header: "Nama Klien", render: (row) => <span className="font-medium">{row.nama}</span> },
                { key: "npwp", header: "NPWP", render: (row) => row.npwp || "—" },
                { key: "alamat", header: "Alamat", render: (row) => <span className="block min-w-56 max-w-xl whitespace-normal">{row.alamat || "—"}</span> },
                { key: "status_aktif", header: "Status", render: (row) => (
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${row.status_aktif === "AKTIF" ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                    {row.status_aktif === "AKTIF" ? "Aktif" : "Nonaktif"}
                  </span>
                ) },
                { key: "actions", header: "Aksi", className: "whitespace-nowrap", filterable: false, render: (row) => canManage ? (
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(row)}>Ubah</Button>
                    <Button
                      type="button"
                      variant={row.status_aktif === "AKTIF" ? "destructive" : "outline"}
                      size="sm"
                      disabled={changeStatus.isPending}
                      className={row.status_aktif === "NONAKTIF" ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800" : undefined}
                      onClick={() => {
                        const activate = row.status_aktif !== "AKTIF";
                        if (!activate && !window.confirm(`Nonaktifkan klien ${row.nama}?`)) return;
                        changeStatus.mutate({ id: row.id, body: { status_aktif: activate } });
                      }}
                    >
                      {row.status_aktif === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                ) : "—" },
              ]}
            />
          )}
        </CardContent>
      </Card>

      <Modal
        open={open}
        onClose={() => !saving && closeForm()}
        title={selected ? "Ubah Klien" : "Tambah Klien"}
        description={selected ? "Perbarui nama, NPWP, atau alamat klien." : "Simpan identitas klien agar dapat dicari dan digunakan pada pengajuan proyek."}
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" disabled={saving} onClick={closeForm}>Batal</Button>
            <Button type="submit" form="master-client-form" disabled={saving}>{saving ? "Menyimpan..." : selected ? "Simpan Perubahan" : "Simpan Klien"}</Button>
          </>
        }
      >
        <form id="master-client-form" onSubmit={submit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Nama Klien *</span>
            <Input autoFocus required maxLength={200} value={form.nama} onChange={(event) => setForm((current) => ({ ...current, nama: event.target.value }))} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>NPWP</span>
            <Input maxLength={40} value={form.npwp} onChange={(event) => setForm((current) => ({ ...current, npwp: event.target.value }))} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Alamat</span>
            <textarea rows={3} maxLength={500} value={form.alamat} onChange={(event) => setForm((current) => ({ ...current, alamat: event.target.value }))} className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
          </label>
          {formError || create.isError || update.isError ? (
            <Alert variant="destructive"><AlertDescription>{formError || apiErrorMessage(selected ? update.error : create.error, "Data klien gagal disimpan.")}</AlertDescription></Alert>
          ) : null}
        </form>
      </Modal>
    </section>
  );
}
