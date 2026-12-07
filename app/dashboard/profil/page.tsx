"use client";

import { browserApi } from "@/lib/api/browser-client";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_query } from "@/lib/api/use_query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { EmptyData } from "@/components/loading/EmptyData";

const body = (value: any) => value?.data?.data ?? value?.data ?? value;

export default function ProfilPage() {
  const profile = use_query({
    tag: "myProfile",
    method: "myProfileGetProfileControllerGetProfile",
    params: {},
    queryFn: async () => {
      setBrowserToken();
      return browserApi.myProfile.myProfileGetProfileControllerGetProfile() as any;
    },
  });
  const info = body(profile.data) ?? {};
  const account = info.user ?? {};
  const employee = info.pegawai ?? null;
  const unitName = employee?.unit_kerja?.nama_unit ?? account.unit_kerja?.nama_unit;
  const accountName = String(account.nama ?? "Pengguna");
  const initials = accountName.split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join("").toUpperCase() || "P";
  const employeeFields = employee ? [
    ["Kode personel", employee.kode_personel],
    ["NIP/NIK", employee.nip_nik],
    ["Jabatan", employee.jabatan],
    ["Unit kerja", unitName],
    ["Fungsi", employee.fungsi],
    ["Kode fungsi", employee.kode_fungsi],
    ["Laboratorium", employee.nama_laboratorium],
    ["Status kepegawaian", employee.status_kepegawaian],
    ["Tipe pegawai", employee.tipe_pegawai],
  ] : [];

  return (
    <section className="hris-page space-y-5" aria-labelledby="profile-title">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 id="profile-title" className="text-2xl font-bold">Profil Saya</h1>
          <p className="mt-1 text-sm text-muted-foreground">Informasi akun dan data personel yang tersedia.</p>
        </div>
        <Button variant="outline" onClick={() => void profile.refetch()}>Muat ulang</Button>
      </header>
      {profile.isError ? (
        <EmptyData label="Data profil belum dapat dimuat." action={<Button type="button" variant="outline" size="sm" onClick={() => void profile.refetch()}>Coba lagi</Button>} />
      ) : profile.isLoading ? (
        <p role="status">Memuat profil…</p>
      ) : (
        <div className="space-y-4">
          <Card className="overflow-hidden border-slate-200 bg-gradient-to-r from-white via-white to-amber-50/70">
            <CardContent className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-slate-900 text-xl font-bold tracking-wide text-amber-300 shadow-sm">{initials}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Akun aktif</p>
                <h2 className="mt-1 truncate text-xl font-bold tracking-tight text-slate-900">{accountName}</h2>
                <p className="mt-1 truncate text-sm text-muted-foreground">{account.email ?? "Email belum tersedia"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">{account.nama_role ?? account.role ?? "Role belum tersedia"}</span>
                {unitName && <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">{unitName}</span>}
                {employee?.status_aktif && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{employee.status_aktif}</span>}
              </div>
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Informasi Akun</CardTitle></CardHeader>
              <CardContent className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {[["Nama", account.nama], ["Email", account.email], ["Role", account.nama_role ?? account.role], ["Unit kerja akses", account.unit_kerja?.nama_unit]].map(([label, value]) => (
                  <div key={label} className="min-w-0 border-b border-border/70 pb-3">
                    <p className="text-xs font-medium text-muted-foreground">{label}</p>
                    <p className="mt-1 break-words text-sm font-semibold text-foreground">{value || "Belum tersedia"}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Data Personel</CardTitle></CardHeader>
              <CardContent>
                {employee ? (
                  <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    {employeeFields.map(([label, value]) => (
                      <div key={label} className="min-w-0 border-b border-border/70 pb-3">
                        <p className="text-xs font-medium text-muted-foreground">{label}</p>
                        <p className="mt-1 break-words text-sm font-semibold text-foreground">{value || "Belum tersedia"}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed bg-muted/20 p-4">
                    <p className="text-sm font-semibold">Akun belum tertaut ke data personel</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Informasi personel akan tampil setelah akun dihubungkan ke data Pegawai. Data akun dan hak akses tetap terpisah.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </section>
  );
}
