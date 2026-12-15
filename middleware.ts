import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "lemigas_session";
const roleAccess: Record<string, string[]> = {
  "/dashboard/pegawai": ["superadmin", "koordinator"],
  "/dashboard/unit-kerja": ["superadmin", "koordinator"],
  "/dashboard/proyek": ["superadmin", "pilt_cs", "pilt_manager_operasional", "koordinator", "subkoor", "keu_billing", "keu_penguji", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/termin": ["superadmin", "keu_billing"],
  "/dashboard/invoice": ["superadmin", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_bendahara_pengeluaran", "keu_subkoor", "kepala_bagian_umum", "pju_admin", "pilt_manager_operasional", "pimpinan", "spi"],
  "/dashboard/faktur-pajak": ["superadmin", "keu_billing"],
  "/dashboard/piutang": ["superadmin", "keu_bendahara_pendapatan"],
  "/dashboard/pengajuan-belanja": ["superadmin", "koordinator", "subkoor", "keu_bendahara_pengeluaran", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"],
  "/dashboard/pbj": ["superadmin", "koordinator", "subkoor", "keu_bendahara_pengeluaran", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"],
  "/dashboard/panjar": ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "keu_bendahara_pengeluaran", "pimpinan", "spi"],
  "/dashboard/ro": ["superadmin", "koordinator", "subkoor", "keu_penguji", "ro_verifikator_teknis", "kepala_bagian_umum"],
  "/dashboard/karwas": ["superadmin", "keu_penguji"],
  "/dashboard/dana-operasional": ["superadmin", "koordinator", "keu_penguji", "keu_subkoor", "keu_kasubag"],
  "/dashboard/rekening": ["superadmin", "keu_penguji", "keu_bendahara_pendapatan"],
  "/dashboard/mak": ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor"],
  "/dashboard/rekonsiliasi-bank": ["superadmin", "keu_penguji", "keu_bendahara_pendapatan"],
  "/dashboard/buku-kas": ["superadmin", "keu_bendahara_pengeluaran"],
  "/dashboard/pengguna": ["superadmin"],
  "/dashboard/pengaturan-margin": ["superadmin"],
  "/dashboard/profil": ["superadmin", "koordinator", "subkoor", "keu_billing", "keu_bendahara_pengeluaran", "keu_bendahara_pendapatan", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "ro_verifikator_teknis", "pilt_cs", "pilt_manager_operasional", "pimpinan", "spi", "karyawan"],
};
const protectedPrefixes = ["/dashboard", ...Object.keys(roleAccess)];
const roleHome = (role: string) =>
  role === "pimpinan" || role === "keu_penguji"
    ? "/dashboard/proyek"
    : role === "keu_billing"
      ? "/dashboard/termin"
      : role === "keu_bendahara_pengeluaran"
        ? "/dashboard/buku-kas"
        : role === "keu_bendahara_pendapatan"
          ? "/dashboard/invoice"
          : ["subkoor", "keu_subkoor", "keu_kasubag", "spi", "karyawan"].includes(role)
            ? "/dashboard/profil"
            : "/dashboard";

function readIdentity(cookie?: string): { role?: string } | null {
  if (!cookie) return null;
  try {
    const session = JSON.parse(decodeURIComponent(cookie));
    return typeof session?.token === "string" && typeof session?.user?.role === "string" ? session.user : null;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const identity = readIdentity(req.cookies.get(SESSION_COOKIE)?.value);
  const protectedPath = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (protectedPath && !identity) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (pathname === "/login" && identity) return NextResponse.redirect(new URL(roleHome(identity.role ?? ""), req.url));

  if (identity && protectedPath) {
    const match = Object.keys(roleAccess)
      .sort((a, b) => b.length - a.length)
      .find((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    const roles = match ? roleAccess[match] : undefined;
    if (roles && !roles.includes(identity.role ?? "")) return NextResponse.redirect(new URL(roleHome(identity.role ?? ""), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
