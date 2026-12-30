"use client";

import { useRef, useState, type FormEvent } from "react";
import { Modal } from "@/components/modal/Modal";
import { use_query } from "@/lib/api/use_query";
import { ConfirmDialog } from "@/components/modal/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyData } from "@/components/loading/EmptyData";
import { useUserRoles, useUserWrite, userError, type UserRecord, type UserCommand, type UserRole } from "./user-api";
import type { CreateUserDto } from "@/lib/api/generated/api-generated";

export default function UserForm({ user, canManage, onClose, onSaved }: { user?: UserRecord; canManage: boolean; onClose: () => void; onSaved: () => void }) {
  const roles = useUserRoles();
  const vendors = use_query<{ data: Array<{ id: string; nama: string }> }, Error, Record<string, never>>({
    tag: "vendor",
    method: "vendorGetControllerFindAll",
    params: {},
    queryFn: async () => ({ data: [] }),
  });
  const write = useUserWrite();
  const lock = useRef(false);
  const [form, setForm] = useState({
    nama: user?.nama ?? "",
    email: user?.email ?? "",
    password: "",
    roleId: user?.role.id ?? "",
    roleIds: user?.roles?.length ? [...user.roles] : user?.role.id ? [user.role.id] : [],
    vendorId: user?.vendorId ?? "",
    unitKerja: user?.unitKerja ?? "",
    status: user?.status ?? "aktif",
  });
  const [command, setCommand] = useState<UserCommand | null>(null);
  const [error, setError] = useState("");
  const validRole = roles.isSuccess && Boolean(form.roleId) && form.roleIds.length > 0 && form.roleIds.includes(form.roleId) && form.roleIds.every((id) => roles.data.data.some((role) => role.id === id));
  const selectedRoles = roles.data?.data.filter((role) => form.roleIds.includes(role.id)) ?? [];
  const primaryRole = roles.data?.data.find((role) => role.id === form.roleId);
  const isVendorRole = selectedRoles.some((role) => role.kode.toUpperCase() === "VENDOR");
  const busy = write.isPending;
  function close() {
    if (!lock.current) onClose();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || lock.current || command) return;
    setError("");
    if (!form.nama.trim() || !form.email.trim() || !validRole || (isVendorRole && !form.vendorId) || (!user && !form.password) || (form.password && form.password.length < 6)) {
      setError(isVendorRole && !form.vendorId ? "Pilih vendor untuk akun role vendor." : "Lengkapi nama, email, role valid, dan password minimal 6 karakter.");
      return;
    }
    const status: "AKTIF" | "NONAKTIF" = form.status === "aktif" ? "AKTIF" : "NONAKTIF";
    const body = {
      nama: form.nama.trim(),
      email: form.email.trim(),
      role: primaryRole?.kode as CreateUserDto["role"],
      roles: selectedRoles.map((role) => role.kode as CreateUserDto["role"]),
      id_unit_kerja: form.unitKerja.trim() || undefined,
      status,
    };
    setCommand(
      user
        ? { kind: "update", id: user.id, body: { nama: body.nama, role: body.role, roles: body.roles, ...(form.password ? { password: form.password } : {}), id_unit_kerja: body.id_unit_kerja, status } }
        : { kind: "create", body: { ...body, password: form.password } },
    );
  }
  async function confirm() {
    if (!command || !canManage || lock.current || !validRole) return;
    lock.current = true;
    setError("");
    try {
      await write.mutateAsync(command);
      onSaved();
    } catch (failure) {
      setError(userError(failure));
      setCommand(null);
    } finally {
      lock.current = false;
    }
  }
  return (
    <>
      <Modal
        open={canManage}
        onClose={close}
        title={user ? "Ubah pengguna" : "Tambah pengguna"}
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={close}>
              Batal
            </Button>
            <Button type="submit" form="user-form" disabled={busy || !validRole || (isVendorRole && !form.vendorId) || Boolean(command)}>
              {busy ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={submit} className="grid gap-4">
          <fieldset disabled={busy || Boolean(command)} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="user-nama">Nama</Label>
              <Input id="user-nama" required maxLength={150} autoComplete="name" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-email">Email</Label>
              <Input id="user-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-password">{user ? "Password baru (opsional)" : "Password"}</Label>
              <Input id="user-password" type="password" required={!user} minLength={6} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <p className="text-xs">Minimal 6 karakter.{user ? " Kosongkan untuk mempertahankan password." : ""}</p>
            </div>
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="user-role">Peran pengguna</Label>
                {selectedRoles.length > 0 ? <span className="text-xs text-muted-foreground">{selectedRoles.length} dipilih</span> : null}
              </div>
              <fieldset id="user-role" disabled={!roles.isSuccess} className="grid min-w-0 gap-3 rounded-xl border bg-muted/10 p-3 sm:p-4">
                <legend className="sr-only">Pilih satu atau lebih peran</legend>
                {Object.entries(
                  (roles.data?.data ?? []).reduce<Record<string, UserRole[]>>((groups, role) => {
                    const group = role.grup ?? "Lainnya";
                    (groups[group] ??= []).push(role);
                    return groups;
                  }, {}),
                ).map(([group, groupedRoles]) => (
                  <section key={group} className="min-w-0 rounded-lg border bg-background p-3">
                    <h3 className="mb-2 border-b pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group}</h3>
                    <div className="grid min-w-0 gap-1 sm:grid-cols-2">
                      {groupedRoles.map((role) => (
                        <label key={role.id} className="grid min-w-0 grid-cols-[1rem_minmax(0,1fr)] items-start gap-2 rounded-md px-2 py-2 text-sm leading-5 hover:bg-muted/50">
                          <input
                            type="checkbox"
                            className="mt-1 size-4 shrink-0 accent-primary"
                            checked={form.roleIds.includes(role.id)}
                            onChange={(event) =>
                              setForm((current) => {
                                const roleIds = event.target.checked ? [...current.roleIds, role.id] : current.roleIds.filter((id) => id !== role.id);
                                return { ...current, roleIds, roleId: event.target.checked ? current.roleId || role.id : current.roleId === role.id ? (roleIds[0] ?? "") : current.roleId, vendorId: "" };
                              })
                            }
                          />
                          <span className="min-w-0">
                            <span className="block break-words font-medium text-foreground">{role.nama}</span>
                            <span className="mt-0.5 block break-all text-[10px] leading-4 text-muted-foreground">{role.kode}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
                {roles.isPending && <span className="text-sm text-muted-foreground">Memuat role…</span>}
              </fieldset>
              {roles.isError ? <EmptyData className="min-h-0 border-0 p-2 [&_.empty-pyramid]:hidden" label="Daftar peran belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" disabled={roles.isFetching} onClick={() => void roles.refetch()}>Coba lagi</Button>} /> : null}
              {roles.isSuccess && !roles.data.data.length ? <p role="alert">Backend belum menyediakan role. Penyimpanan diblokir.</p> : null}
            </div>
            {isVendorRole ? (
              <div className="grid gap-2">
                <Label htmlFor="user-vendor">Vendor</Label>
                <select
                  id="user-vendor"
                  required
                  disabled={!vendors.isSuccess}
                  className="h-9 w-full rounded-md border bg-background px-3 text-foreground"
                  value={form.vendorId}
                  onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
                >
                  <option value="">{vendors.isPending ? "Memuat vendor…" : "Pilih vendor"}</option>
                  {vendors.data?.data.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.nama}
                    </option>
                  ))}
                </select>
                {vendors.isError ? <EmptyData className="min-h-0 border-0 p-2 [&_.empty-pyramid]:hidden" label="Daftar vendor belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void vendors.refetch()}>Coba lagi</Button>} /> : null}
                {vendors.isSuccess && !vendors.data.data.length ? <p role="alert">Belum ada vendor. Buat vendor terlebih dahulu.</p> : null}
              </div>
            ) : null}
            {!isVendorRole ? (
              <div className="grid gap-2">
                <Label htmlFor="user-unit">Unit kerja</Label>
                <Input id="user-unit" maxLength={150} value={form.unitKerja} onChange={(e) => setForm({ ...form, unitKerja: e.target.value })} />
              </div>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="user-status">Status</Label>
              <select id="user-status" className="h-9 w-full rounded-md border bg-background px-3 text-foreground" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "aktif" | "nonaktif" })}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </fieldset>
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : null}
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(command) && canManage}
        onClose={() => {
          if (!lock.current) setCommand(null);
        }}
        onConfirm={() => void confirm()}
        busy={busy}
        title={user ? "Simpan perubahan pengguna?" : "Buat pengguna?"}
        confirmLabel="Ya, simpan"
        message={`Data akun ${form.email.trim()}, role, status, dan password yang diisi akan disimpan. Perubahan role atau status dapat mengubah akses pengguna.`}
      />
    </>
  );
}
