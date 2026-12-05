export const SESSION_COOKIE = "lemigas_session";
const ACCESS_STORAGE_KEY = "lemigas_accesses";

export const HRIS_ROLES = ["superadmin", "koordinator", "subkoor", "pilt", "pilt_penerimaan_sampel", "pju_admin", "laboratorium", "analis", "ketua_kelompok", "keuangan", "keu_billing", "keu_bendahara", "keu_bendahara_pengeluaran", "keu_bendahara_pendapatan", "keu_karwas", "pimpinan", "spi", "karyawan"] as const;
export type HrisRole = (typeof HRIS_ROLES)[number];
export function normalizeRole(value: string): HrisRole | null {
  const role = value
    .trim()
    .toLocaleLowerCase("id-ID")
    .replace(/[\s_-]+/g, "");
  const aliases: Record<string, HrisRole> = {
    superadmin: "superadmin",
    koordinator: "koordinator",
    subkoor: "subkoor",
    subkoordinator: "subkoor",
    pilt: "pilt",
    piltpenerimaansampel: "pilt_penerimaan_sampel",
    pjuadmin: "pju_admin",
    laboratorium: "laboratorium",
    analis: "analis",
    ketuakelompok: "ketua_kelompok",
    keuangan: "keuangan",
    keubilling: "keu_billing",
    keubendahara: "keu_bendahara",
    keubendaharapengeluaran: "keu_bendahara_pengeluaran",
    keubendaharapendapatan: "keu_bendahara_pendapatan",
    keukarwas: "keu_karwas",
    pimpinan: "pimpinan",
    spi: "spi",
    karyawan: "karyawan",
  };
  return aliases[role] ?? null;
}
export function roleHome(role: string): string {
  if (role === "pilt" || role === "pilt_penerimaan_sampel") return "/dashboard/pengujian/sampel";
  if (role === "pimpinan" || role === "keu_billing" || role === "keu_karwas") return "/dashboard/proyek";
  if (role === "laboratorium" || role === "ketua_kelompok") return "/dashboard/proyek";
  if (role === "keu_bendahara_pengeluaran") return "/dashboard/buku-kas";
  if (role === "keu_bendahara_pendapatan") return "/dashboard/invoice";
  if (role === "keuangan" || role === "keu_bendahara") return "/dashboard/termin";
  if (["subkoor", "spi", "karyawan"].includes(role)) return "/dashboard/profil";
  return "/dashboard";
}

export type User = { name: string; role: string; email: string; initials: string };
export type RoleAccess = { token: string; akses: string; role: HrisRole };
export type Session = { token: string; user: User; accesses?: RoleAccess[]; remember?: boolean };

export function setSession(token: string, user: Omit<User, "initials">, remember: boolean, accesses: RoleAccess[] = []) {
  const maxAge = remember ? `; max-age=${60 * 60 * 24 * 30}` : "";
  // Keep the cookie small enough for browsers and middleware; role JWTs can make
  // a multi-role session exceed the per-cookie size limit.
  try {
    window.localStorage.setItem(ACCESS_STORAGE_KEY, JSON.stringify(accesses));
  } catch {
    // Authentication should still work if browser storage is unavailable.
  }
  const session: Session = { token, user: { ...user, initials: makeInitials(user.name) }, accesses: [], remember };
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(JSON.stringify(session))}; path=/; samesite=lax${maxAge}`;
}

export function clearSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(ACCESS_STORAGE_KEY);
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function readStoredAccesses(): RoleAccess[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ACCESS_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((access): access is RoleAccess => Boolean(access && typeof access.token === "string" && typeof access.akses === "string" && typeof access.role === "string")) : [];
  } catch {
    return [];
  }
}

export function selectSessionRole(access: RoleAccess) {
  const cookie = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  const current = readSession(cookie);
  if (!current) return false;
  const session: Session = { ...current, token: access.token, user: { ...current.user, role: access.role }, accesses: [] };
  const maxAge = current.remember ? `; max-age=${60 * 60 * 24 * 30}` : "";
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(JSON.stringify(session))}; path=/; samesite=lax${maxAge}`;
  return true;
}

function makeInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase();
}

export function readSession(value: string | undefined): Session | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Partial<Session>;
    if (typeof parsed.token !== "string" || !parsed.user || typeof parsed.user.name !== "string") return null;
    const accesses = Array.isArray(parsed.accesses) ? parsed.accesses.filter((access): access is RoleAccess => Boolean(access && typeof access.token === "string" && typeof access.akses === "string" && typeof access.role === "string")) : [];
    return { token: parsed.token, accesses, remember: Boolean(parsed.remember), user: { ...parsed.user, initials: makeInitials(parsed.user.name), role: parsed.user.role || "staff", email: parsed.user.email || "" } };
  } catch {
    return null;
  }
}

export function userFromIdentity(value: string | undefined): User {
  const session = readSession(value);
  return session?.user ?? { name: "Pengguna", role: "staff", email: "", initials: "P" };
}
