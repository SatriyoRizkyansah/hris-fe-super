"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Modal, ModalSection } from "@/components/modal/Modal";
import { DetailModal } from "@/components/modal/DetailModal";
import { ConfirmDialog } from "@/components/modal/ConfirmDialog";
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
  tipe_pelanggan?: string | null;
  alamat_npwp?: string | null;
  alamat_penagihan?: string | null;
  contact_person?: string | null;
  telepon?: string | null;
  fax?: string | null;
  status_aktif: "AKTIF" | "NONAKTIF";
};
type ClientForm = { nama: string; npwp: string; alamat: string; tipe_pelanggan: string; alamat_npwp: string; alamat_penagihan: string; contact_person: string; telepon: string; fax: string };
type UpdateVariables = { id: string; body: Partial<ClientForm> & { status_aktif?: boolean } };

const blankForm = (): ClientForm => ({ nama: "", npwp: "", alamat: "", tipe_pelanggan: "", alamat_npwp: "", alamat_penagihan: "", contact_person: "", telepon: "", fax: "" });
const listKey = ["api", "masterClient"] as const;

export default function ClientMasterPage() {
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailClient, setDetailClient] = useState<ClientRow | null>(null);
  const [statusConfirmation, setStatusConfirmation] = useState<{ client: ClientRow; activate: boolean } | null>(null);
  const [selected, setSelected] = useState<ClientRow | null>(null);
  const [form, setForm] = useState<ClientForm>(blankForm());
  const [formError, setFormError] = useState("");
  const [roleReady, setRoleReady] = useState(false);
  useEffect(() => setRoleReady(true), []);
  const canManage = roleReady && ["superadmin", "koordinator", "subkoor"].includes(String(user.data?.role ?? "").toLowerCase());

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
        body: JSON.stringify({ ...body, nama: body.nama.trim(), npwp: body.npwp.trim() || undefined, alamat: body.alamat.trim() || undefined, tipe_pelanggan: body.tipe_pelanggan || undefined, alamat_npwp: body.alamat_npwp.trim() || undefined, alamat_penagihan: body.alamat_penagihan.trim() || undefined, contact_person: body.contact_person.trim() || undefined, telepon: body.telepon.trim() || undefined, fax: body.fax.trim() || undefined }),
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
    setForm({ nama: client.nama, npwp: client.npwp ?? "", alamat: client.alamat ?? "", tipe_pelanggan: client.tipe_pelanggan ?? "", alamat_npwp: client.alamat_npwp ?? "", alamat_penagihan: client.alamat_penagihan ?? client.alamat ?? "", contact_person: client.contact_person ?? "", telepon: client.telepon ?? "", fax: client.fax ?? "" });
    setFormError("");
    setOpen(true);
  }

  function openDetail(client: ClientRow) {
    setDetailClient(client);
    setDetailOpen(true);
  }

  function closeDetail() {
    setDetailOpen(false);
    setDetailClient(null);
  }

  function editFromDetail() {
    if (!detailClient) return;
    const client = detailClient;
    closeDetail();
    openEdit(client);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.nama.trim()) {
      setFormError("Nama klien wajib diisi.");
      return;
    }
    setFormError("");
    if (selected) {
      update.mutate({ id: selected.id, body: { ...form, nama: form.nama.trim(), npwp: form.npwp.trim(), alamat: form.alamat.trim(), alamat_npwp: form.alamat_npwp.trim(), alamat_penagihan: form.alamat_penagihan.trim(), contact_person: form.contact_person.trim(), telepon: form.telepon.trim(), fax: form.fax.trim() } });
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
                { key: "actions", header: "Aksi", className: "whitespace-nowrap", filterable: false, render: (row) => (
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="outline" size="sm" onClick={() => openDetail(row)}><Eye size={14} /> Detail</Button>
                    {canManage && <Button type="button" variant="outline" size="sm" onClick={() => openEdit(row)}><Pencil size={14} /> Ubah</Button>}
                    {canManage && <Button
                      type="button"
                      variant={row.status_aktif === "AKTIF" ? "destructive" : "outline"}
                      size="sm"
                      disabled={changeStatus.isPending}
                      className={row.status_aktif === "NONAKTIF" ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800" : undefined}
                      onClick={() => {
                        const activate = row.status_aktif !== "AKTIF";
                        if (!activate) {
                          setStatusConfirmation({ client: row, activate });
                          return;
                        }
                        changeStatus.mutate({ id: row.id, body: { status_aktif: activate } });
                      }}
                    >
                      {row.status_aktif === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                    </Button>}
                  </div>
                ) },
              ]}
            />
          )}
        </CardContent>
      </Card>

      <DetailModal
        open={detailOpen && Boolean(detailClient)}
        onClose={closeDetail}
        title={detailClient?.nama ?? "Detail Klien"}
        description="Identitas dan informasi administrasi klien yang tersimpan di sistem."
        size="xl"
        sections={detailClient ? [
          {
            title: "Identitas klien",
            description: "Data ini menjadi referensi untuk Proyek, Retail, dan Penyewaan.",
            columns: 2,
            items: [
              { label: "Nama klien", value: detailClient.nama },
              { label: "Tipe klien", value: detailClient.tipe_pelanggan?.replaceAll("_", " ") || "Belum ditentukan" },
              { label: "NPWP", value: detailClient.npwp || "Belum dicatat" },
              { label: "Status", value: <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${detailClient.status_aktif === "AKTIF" ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{detailClient.status_aktif === "AKTIF" ? "Aktif" : "Nonaktif"}</span> },
            ],
          },
          {
            title: "Alamat",
            description: "Alamat utama, NPWP, dan penagihan.",
            columns: 2,
            items: [
              { label: "Alamat utama", value: detailClient.alamat || "Belum dicatat" },
              { label: "Alamat NPWP", value: detailClient.alamat_npwp || "Mengikuti alamat utama / belum dicatat" },
              { label: "Alamat penagihan", value: detailClient.alamat_penagihan || detailClient.alamat || "Belum dicatat" },
            ],
          },
          {
            title: "Narahubung",
            description: "Kontak klien untuk koordinasi layanan dan administrasi.",
            columns: 3,
            items: [
              { label: "Contact person", value: detailClient.contact_person || "Belum dicatat" },
              { label: "Telepon", value: detailClient.telepon || "Belum dicatat" },
              { label: "Fax", value: detailClient.fax || "Belum dicatat" },
            ],
          },
        ] : []}
        footer={<>
          <Button type="button" variant="outline" onClick={closeDetail}>Tutup</Button>
          {canManage && detailClient && <Button type="button" onClick={editFromDetail}><Pencil size={15} /> Ubah data</Button>}
        </>}
      />

      <Modal
        open={open}
        onClose={() => !saving && closeForm()}
        title={selected ? "Ubah Klien" : "Tambah Klien"}
        description={selected ? "Perbarui nama, NPWP, atau alamat klien." : "Simpan identitas klien agar dapat dicari dan digunakan pada pengajuan proyek."}
        size="xl"
        bodyClassName="space-y-4"
        footer={
          <>
            <Button type="button" variant="outline" disabled={saving} onClick={closeForm}>Batal</Button>
            <Button type="submit" form="master-client-form" disabled={saving}>{saving ? "Menyimpan..." : selected ? "Simpan Perubahan" : "Simpan Klien"}</Button>
          </>
        }
      >
        <form id="master-client-form" onSubmit={submit} className="space-y-4">
          <ModalSection title="Identitas klien" description="Nama dan klasifikasi klien untuk referensi transaksi.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2"><span>Nama klien *</span><Input autoFocus required maxLength={200} value={form.nama} onChange={(event) => setForm((current) => ({ ...current, nama: event.target.value }))} placeholder="Nama perorangan, badan usaha, atau instansi" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Tipe klien</span><select className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal" value={form.tipe_pelanggan} onChange={(event) => setForm((current) => ({ ...current, tipe_pelanggan: event.target.value }))}>
                <option value="">Belum ditentukan</option><option value="PERORANGAN">Perorangan</option><option value="PERUSAHAAN_LUAR_NEGERI">Perusahaan luar negeri</option><option value="PERUSAHAAN_DALAM_NEGERI">Perusahaan dalam negeri</option><option value="INSTANSI_PEMERINTAHAN_KESDM">Instansi pemerintah KESDM</option><option value="INSTANSI_PEMERINTAHAN_LUAR_KESDM">Instansi pemerintah luar KESDM</option>
              </select></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>NPWP</span><Input maxLength={40} value={form.npwp} onChange={(event) => setForm((current) => ({ ...current, npwp: event.target.value }))} placeholder="Nomor pokok wajib pajak" /></label>
            </div>
          </ModalSection>
          <ModalSection title="Alamat" description="Pisahkan alamat NPWP dan penagihan bila berbeda dari alamat utama.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Alamat utama</span><textarea rows={3} maxLength={500} value={form.alamat} onChange={(event) => setForm((current) => ({ ...current, alamat: event.target.value }))} placeholder="Alamat terdaftar klien" className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Alamat NPWP</span><textarea rows={3} maxLength={500} value={form.alamat_npwp} onChange={(event) => setForm((current) => ({ ...current, alamat_npwp: event.target.value }))} placeholder="Kosongkan bila sama dengan alamat utama" className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2"><span>Alamat penagihan</span><textarea rows={2} maxLength={500} value={form.alamat_penagihan} onChange={(event) => setForm((current) => ({ ...current, alamat_penagihan: event.target.value }))} placeholder="Kosongkan bila sama dengan alamat utama" className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></label>
            </div>
          </ModalSection>
          <ModalSection title="Narahubung" description="Kontak klien untuk koordinasi layanan dan administrasi.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Contact person</span><Input maxLength={200} value={form.contact_person} onChange={(event) => setForm((current) => ({ ...current, contact_person: event.target.value }))} placeholder="Nama narahubung" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Telepon</span><Input type="tel" maxLength={50} value={form.telepon} onChange={(event) => setForm((current) => ({ ...current, telepon: event.target.value }))} placeholder="Nomor telepon" /></label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium"><span>Fax</span><Input maxLength={50} value={form.fax} onChange={(event) => setForm((current) => ({ ...current, fax: event.target.value }))} placeholder="Nomor fax" /></label>
            </div>
          </ModalSection>
          {formError || create.isError || update.isError ? (
            <Alert variant="destructive"><AlertDescription>{formError || apiErrorMessage(selected ? update.error : create.error, "Data klien gagal disimpan.")}</AlertDescription></Alert>
          ) : null}
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(statusConfirmation)}
        onClose={() => setStatusConfirmation(null)}
        onConfirm={() => {
          if (!statusConfirmation) return;
          changeStatus.mutate({ id: statusConfirmation.client.id, body: { status_aktif: statusConfirmation.activate } });
          setStatusConfirmation(null);
        }}
        title="Nonaktifkan klien?"
        message={statusConfirmation ? `Klien “${statusConfirmation.client.nama}” tidak akan bisa dipilih untuk transaksi baru. Riwayat transaksi yang sudah ada tetap tersimpan.` : "Konfirmasi perubahan status klien."}
        confirmLabel="Nonaktifkan klien"
        busy={changeStatus.isPending}
      />
    </section>
  );
}
