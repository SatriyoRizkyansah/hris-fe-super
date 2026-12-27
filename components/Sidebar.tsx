"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeftRight,
  Check,
  Gauge,
  PanelLeftClose,
  PanelLeftOpen,
  UsersRound,
  Building2,
  UserCircle,
  BriefcaseBusiness,
  Wallet,
  FileText,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  UserCog,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  ReceiptText,
  ExternalLink,
  HandCoins,
  PackageCheck,
  FlaskConical,
  ChevronDown,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/legacy-button";
import { LoadingCard } from "@/components/loading";
import { readStoredAccesses, selectSessionRole, type RoleAccess } from "@/lib/auth";
import { browserApi } from "@/lib/api/browser-client";
import { useCurrentUser } from "@/lib/api/hooks";

const all = ["superadmin", "koordinator", "subkoor", "pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel", "pilt_pemtek", "pilt_kasir", "pju_admin", "laboratorium", "analis", "ketua_kelompok", "keu_billing", "keu_bendahara_pengeluaran", "keu_bendahara_pendapatan", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "ro_verifikator_teknis", "pimpinan", "spi", "karyawan"];
const finance = ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor"];
const billing = ["superadmin", "keu_billing"];
const invoiceReaders = ["superadmin", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_bendahara_pengeluaran", "pilt_manager_operasional", "pimpinan", "spi"];
const coordinators = ["superadmin", "koordinator"];
const clientReaders = ["superadmin"];
const dashboardItem = { href: "/dashboard", label: "Dashboard", icon: Gauge, roles: all };
type SidebarItem = { href: string; label: string; icon: LucideIcon; roles: string[] };
type SidebarSubgroup = { title: string; items: SidebarItem[] };
type SidebarSection = { title: string; icon: LucideIcon; items?: SidebarItem[]; groups?: SidebarSubgroup[] };
const sections: SidebarSection[] = [
  {
    title: "Operasional",
    icon: BriefcaseBusiness,
    groups: [
      {
        title: "Proyek",
        items: [
          { href: "/dashboard/proyek", label: "Pembuatan & Pemantauan Proyek", icon: BriefcaseBusiness, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "koordinator", "subkoor", "keu_penguji", "keu_billing", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan", "laboratorium", "ketua_kelompok"] },
          { href: "/dashboard/proyek/validasi-ro", label: "Validasi RO", icon: ClipboardCheck, roles: ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"] },
          { href: "/dashboard/kontrak", label: "Kontrak", icon: FileText, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "ro_verifikator_teknis", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan"] },
          { href: "/dashboard/ro", label: "RO", icon: ClipboardCheck, roles: ["superadmin", "koordinator", "subkoor", "keu_penguji", "ro_verifikator_teknis", "kepala_bagian_umum"] },
          { href: "/dashboard/proyek/revisi-ro", label: "Revisi RO Berjalan", icon: FileClock, roles: ["superadmin", "koordinator", "subkoor", "pimpinan"] },
        ],
      },
      {
        title: "Permohonan & KJL",
        items: [
          { href: "/dashboard/retail", label: "Permohonan & KJL", icon: ClipboardCheck, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum"] },
          { href: "/dashboard/retail/susun-kjl", label: "Susun Layanan & Tarif KJL", icon: FileText, roles: ["superadmin", "pilt_cs"] },
          { href: "/dashboard/retail/verifikasi-kebutuhan-kjl", label: "Verifikasi Kebutuhan KJL", icon: FlaskConical, roles: ["superadmin", "pilt_pemtek"] },
          { href: "/dashboard/retail/validasi-kjl", label: "Validasi KJL", icon: ClipboardCheck, roles: ["superadmin", "ketua_kelompok"] },
          { href: "/dashboard/retail/pembayaran", label: "Pembayaran di Muka", icon: HandCoins, roles: ["superadmin", "pilt_kasir"] },
        ],
      },
    ],
    items: [
      { href: "/dashboard/penyewaan", label: "Penyewaan", icon: Building2, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pju_admin", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan"] },
    ],
  },
  {
    title: "Pengujian",
    icon: FlaskConical,
    groups: [
      {
        title: "Ringkasan & Perconto",
        items: [
          { href: "/dashboard/pengujian", label: "Ringkasan Pengujian", icon: Gauge, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel", "pju_admin", "laboratorium", "analis", "ketua_kelompok", "koordinator", "pimpinan"] },
          { href: "/dashboard/pengujian/sampel", label: "Penerimaan Perconto", icon: PackageCheck, roles: ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel"] },
        ],
      },
      {
        title: "Pelaksanaan Pengujian",
        items: [
          { href: "/dashboard/pengujian/pembagian", label: "Pembagian Job & Persiapan Perconto", icon: ClipboardCheck, roles: ["superadmin", "pju_admin", "laboratorium", "ketua_kelompok"] },
          { href: "/dashboard/pengujian/distribusi", label: "Pekerjaan & Validasi Job", icon: FlaskConical, roles: ["superadmin", "analis", "laboratorium", "ketua_kelompok"] },
        ],
      },
      {
        title: "Laporan Hasil",
        items: [
          { href: "/dashboard/pengujian/laboratorium/laporan/lhu", label: "Laporan Hasil Uji", icon: FileText, roles: ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"] },
          { href: "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi", label: "Sertifikat Kalibrasi", icon: ClipboardCheck, roles: ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pimpinan", "pilt_cs"] },
          { href: "/dashboard/pengujian/laboratorium/laporan/lhs", label: "Laporan Hasil Studi", icon: FileText, roles: ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"] },
          { href: "/dashboard/pengujian/laboratorium/laporan/penyerahan", label: "Penyerahan Dokumen", icon: PackageCheck, roles: ["superadmin", "pilt_cs", "koordinator", "subkoor"] },
        ],
      },
    ],
  },
  {
    title: "Keuangan",
    icon: Wallet,
    groups: [
      {
        title: "Belanja & Pengadaan",
        items: [
          { href: "/dashboard/pbj", label: "Permintaan PBJ", icon: ClipboardList, roles: ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_bendahara_pengeluaran", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"] },
          { href: "/dashboard/pengajuan-belanja", label: "Pengajuan Belanja / SLIP", icon: Wallet, roles: ["superadmin", "koordinator", "subkoor", "keu_bendahara_pengeluaran", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"] },
          { href: "/dashboard/panjar", label: "Panjar Perjalanan", icon: HandCoins, roles: ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "keu_bendahara_pengeluaran", "pimpinan", "spi"] },
          { href: "/dashboard/buku-kas", label: "Pembukuan (Buku Kas)", icon: BookOpen, roles: ["superadmin", "keu_bendahara_pengeluaran"] },
        ],
      },
      {
        title: "Pendapatan & Penagihan",
        items: [
          { href: "/dashboard/proforma", label: "Proforma & Tagihan", icon: FileText, roles: billing },
          { href: "/dashboard/proforma/penguji", label: "Draft & Penerbitan Penguji", icon: ClipboardCheck, roles: ["superadmin", "keu_penguji"] },
          { href: "/dashboard/proforma/penyewaan", label: "Tagihan Penyewaan", icon: Building2, roles: [...billing, "keu_penguji"] },
          { href: "/dashboard/proforma/validasi", label: "Validasi Proforma & Invoice", icon: ClipboardCheck, roles: ["superadmin", "keu_billing", "keu_subkoor", "kepala_bagian_umum", "keu_bendahara_pendapatan", "pju_admin", "pilt_manager_operasional"] },
          { href: "/dashboard/invoice", label: "Penerimaan Invoice", icon: FileText, roles: invoiceReaders },
          { href: "/dashboard/piutang", label: "Piutang & Surat Penagihan", icon: ReceiptText, roles: ["superadmin", "keu_bendahara_pendapatan"] },
        ],
      },
      {
        title: "Pajak & Pembukuan",
        items: [
          { href: "/dashboard/faktur-pajak", label: "Faktur Pajak", icon: ReceiptText, roles: billing },
        ],
      },
      {
        title: "Kas & Pengaturan",
        items: [
          { href: "/dashboard/dana-operasional", label: "Dana Operasional", icon: Wallet, roles: ["superadmin", "keu_penguji", "keu_subkoor", "keu_kasubag"] },
          { href: "/dashboard/pengaturan-margin", label: "Pengaturan Margin", icon: Settings, roles: ["superadmin"] },
        ],
      },
    ],
  },
  {
    title: "Monitoring",
    icon: ChartNoAxesCombined,
    items: [
      { href: "/dashboard/karwas", label: "Ringkasan", icon: Gauge, roles: ["superadmin", "keu_penguji"] },
      { href: "/dashboard/karwas/unit", label: "Kinerja Unit", icon: Building2, roles: ["superadmin", "keu_penguji"] },
      { href: "/dashboard/karwas/proyek", label: "Analisis Proyek", icon: BriefcaseBusiness, roles: ["superadmin", "keu_penguji"] },
      { href: "/dashboard/karwas/arus-kas", label: "Arus Kas & Piutang", icon: ChartNoAxesCombined, roles: ["superadmin", "keu_penguji"] },
    ],
  },
  {
    title: "Master Data",
    icon: Settings,
    groups: [{ title: "Master Referensi Pengujian", items: [
      { href: "/dashboard/master-pengujian/kelompok", label: "Kelompok Pengujian", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/laboratorium", label: "Laboratorium", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/perconto", label: "Jenis Perconto", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/metode-uji", label: "Metode Uji", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/tarif", label: "Tarif Layanan", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/dasar-tarif", label: "Dasar Tarif / PP", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/master-pengujian/mapping", label: "Mapping Pengujian", icon: FlaskConical, roles: ["superadmin"] },
    ] }],
    items: [
      { href: "/dashboard/unit-kerja", label: "Unit Kerja", icon: Building2, roles: coordinators },
      { href: "/dashboard/client", label: "Master Client", icon: UsersRound, roles: clientReaders },
      { href: "/dashboard/mak", label: "MAK", icon: FileText, roles: finance },
      { href: "/dashboard/katalog-analisis", label: "Katalog Layanan & Tarif", icon: FlaskConical, roles: ["superadmin"] },
      { href: "/dashboard/penyewaan/master", label: "Layanan Penyewaan", icon: Building2, roles: ["superadmin"] },
    ],
  },
  {
    title: "Organisasi & Akses",
    icon: UsersRound,
    items: [
      { href: "/dashboard/pegawai", label: "Pegawai", icon: UsersRound, roles: coordinators },
      { href: "/dashboard/pengguna", label: "Pengguna", icon: UserCog, roles: ["superadmin"] },
    ],
  },
];
const sectionItems = (section: SidebarSection) => [
  ...(section.items ?? []),
  ...(section.groups ?? []).flatMap((group) => group.items),
];
const routeMatches = (currentPath: string, href: string) =>
  currentPath === href || currentPath.startsWith(`${href}/`);

type Props = { collapsed: boolean; open: boolean; onToggle: () => void; role?: string; accesses?: RoleAccess[]; activeToken?: string };
const roleLabels: Record<string, string> = {
  superadmin: "Superadmin",
  koordinator: "Koordinator",
  subkoor: "Subkoordinator",
  pilt_cs: "PILT - Customer Service",
  pilt_manager_operasional: "Manager Operasional PILT",
  pilt_penerimaan_sampel: "Petugas Penerimaan Sampel (PILT)",
  pju_admin: "Admin Pembagian Job (PJU)",
  laboratorium: "Laboratorium",
  analis: "Analis",
  ketua_kelompok: "Ketua Kelompok Pengujian",
  pilt_pemtek: "Pemtek (PILT)",
  pilt_kasir: "Kasir PILT",
  keu_billing: "Keuangan Billing",
  keu_bendahara_pengeluaran: "Bendahara Pengeluaran",
  keu_bendahara_pendapatan: "Bendahara Pendapatan",
  keu_penguji: "Keuangan - Penguji",
  keu_subkoor: "Subkoordinator Keuangan",
  keu_kasubag: "Kasubag Keuangan",
  kepala_bagian_umum: "Kepala Bagian Umum",
  ro_verifikator_teknis: "Verifikator RO Teknis",
  pimpinan: "Pimpinan",
  spi: "SPI",
  karyawan: "Karyawan",
};
const allowedPath: Record<string, string[]> = {
  "/dashboard/pegawai": ["superadmin", "koordinator"],
  "/dashboard/unit-kerja": ["superadmin", "koordinator"],
  "/dashboard/proyek": ["superadmin", "pilt_cs", "pilt_manager_operasional", "koordinator", "subkoor", "keu_penguji", "keu_billing", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan", "laboratorium", "ketua_kelompok"],
  "/dashboard/retail/pembagian-pekerjaan": ["superadmin", "koordinator", "subkoor", "pilt_cs", "pju_admin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/proyek/validasi-ro": ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/kontrak/proyek": ["superadmin", "pilt_cs", "pilt_manager_operasional", "koordinator", "subkoor", "keu_penguji", "keu_billing", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/pengujian": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel", "pju_admin", "laboratorium", "analis", "ketua_kelompok", "koordinator", "pimpinan"],
  "/dashboard/pengujian/sampel": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel"],
  "/dashboard/pengujian/pembagian": ["superadmin", "pju_admin", "laboratorium", "ketua_kelompok"],
  "/dashboard/pengujian/distribusi": ["superadmin", "laboratorium", "analis", "ketua_kelompok"],
  "/dashboard/pengujian/serah-lab": ["superadmin", "pju_admin", "ketua_kelompok"],
  "/dashboard/pengujian/tugas-analis": ["superadmin", "analis"],
  "/dashboard/pengujian/laboratorium/perconto": ["superadmin", "laboratorium"],
  "/dashboard/pengujian/laboratorium": ["superadmin", "laboratorium"],
  "/dashboard/pengujian/laboratorium/laporan": ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"],
  "/dashboard/pengujian/laboratorium/laporan/lhu": ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"],
  "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi": ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pimpinan", "pilt_cs"],
  "/dashboard/pengujian/laboratorium/laporan/lhs": ["superadmin", "laboratorium", "ketua_kelompok", "koordinator", "pilt_cs"],
  "/dashboard/pengujian/laboratorium/laporan/penyerahan": ["superadmin", "pilt_cs", "koordinator", "subkoor"],
  "/dashboard/pengujian/verifikasi": ["superadmin", "ketua_kelompok", "koordinator", "pimpinan"],
  "/dashboard/client": clientReaders,
  "/dashboard/master-pengujian": ["superadmin"],
  "/dashboard/katalog-analisis": ["superadmin"],
  "/dashboard/proforma/penguji": ["superadmin", "keu_penguji"],
  "/dashboard/proforma/penyewaan": ["superadmin", "keu_billing", "keu_penguji"],
  "/dashboard/proforma/validasi": ["superadmin", "keu_billing", "keu_subkoor", "kepala_bagian_umum", "keu_bendahara_pendapatan", "pju_admin", "pilt_manager_operasional"],
  "/dashboard/proforma": ["superadmin", "keu_billing"],
  "/dashboard/invoice": invoiceReaders,
  "/dashboard/faktur-pajak": ["superadmin", "keu_billing"],
  "/dashboard/piutang": ["superadmin", "keu_bendahara_pendapatan"],
  "/dashboard/retail": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum"],
  "/dashboard/retail/susun-kjl": ["superadmin", "pilt_cs"],
  "/dashboard/retail/verifikasi-kebutuhan-kjl": ["superadmin", "pilt_pemtek"],
  "/dashboard/retail/validasi-kjl": ["superadmin", "ketua_kelompok"],
  "/dashboard/retail/validasi-ro": ["superadmin", "ro_verifikator_teknis", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/retail/pembayaran": ["superadmin", "pilt_kasir"],
  "/dashboard/kontrak": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "ro_verifikator_teknis", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan"],
  "/dashboard/kontrak-retail": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "ketua_kelompok", "laboratorium", "analis", "pju_admin", "koordinator", "subkoor", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum"],
  "/dashboard/penyewaan/master": ["superadmin"],
  "/dashboard/penyewaan": ["superadmin", "pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pju_admin", "keu_penguji", "keu_billing", "keu_bendahara_pendapatan"],
  "/dashboard/pengajuan-belanja": ["superadmin", "koordinator", "subkoor", "keu_bendahara_pengeluaran", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"],
  "/dashboard/pbj": ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_bendahara_pengeluaran", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "pimpinan", "spi"],
  "/dashboard/panjar": ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum", "keu_bendahara_pengeluaran", "pimpinan", "spi"],
  "/dashboard/ro": ["superadmin", "koordinator", "subkoor", "keu_penguji", "ro_verifikator_teknis", "kepala_bagian_umum"],
  "/dashboard/proyek/revisi-ro": ["superadmin", "koordinator", "subkoor", "pimpinan"],
  "/dashboard/karwas": ["superadmin", "keu_penguji"],
  "/dashboard/dana-operasional": ["superadmin", "keu_penguji", "keu_subkoor", "keu_kasubag"],
  "/dashboard/mak": ["superadmin", "koordinator", "subkoor", "keu_penguji", "keu_subkoor"],
  "/dashboard/buku-kas": ["superadmin", "keu_bendahara_pengeluaran"],
  "/dashboard/pengguna": ["superadmin"],
  "/dashboard/pengaturan-margin": ["superadmin"],
  "/dashboard/profil": all,
};
const homeForRole = (value: string) =>
  value === "pimpinan"
    ? "/dashboard/proyek"
    : value === "keu_penguji"
      ? "/dashboard/proforma/penguji"
      : value === "keu_billing"
        ? "/dashboard/proforma"
        : value === "keu_bendahara_pengeluaran"
          ? "/dashboard/buku-kas"
          : value === "keu_bendahara_pendapatan"
            ? "/dashboard/invoice"
            : ["pilt_cs", "pilt_manager_operasional", "pilt_penerimaan_sampel"].includes(value)
              ? "/dashboard/pengujian/sampel"
              : value === "pju_admin"
                ? "/dashboard/pengujian/pembagian"
                : value === "analis"
                  ? "/dashboard/pengujian/distribusi"
                  : value === "laboratorium"
                    ? "/dashboard/pengujian/distribusi"
                    : value === "ketua_kelompok"
                      ? "/dashboard/pengujian/laboratorium/laporan/lhu"
                      : "/dashboard";

export default function Sidebar({ collapsed, open, onToggle, role = "", accesses = [], activeToken = "" }: Props) {
  const pathname = usePathname() ?? "";
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const [hasHydrated, setHasHydrated] = useState(false);
  const [activePengujianDetailHref, setActivePengujianDetailHref] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedSubgroups, setExpandedSubgroups] = useState<string[]>([]);
  useEffect(() => setHasHydrated(true), []);
  useEffect(() => {
    const resolveActivePengujianRoute = () => {
      if (!pathname.startsWith("/dashboard/pengujian/job/")) {
        setActivePengujianDetailHref(null);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const returnPath = params.get("kembali")?.split("?")[0];
      const queuePathByStage: Record<string, string> = {
        sampel: "/dashboard/pengujian/sampel",
        pembagian: "/dashboard/pengujian/pembagian",
        "serah-lab": "/dashboard/pengujian/distribusi",
        "lab-perconto": "/dashboard/pengujian/distribusi",
        analis: "/dashboard/pengujian/distribusi",
        laboratorium: "/dashboard/pengujian/distribusi",
        laporan: "/dashboard/pengujian/laboratorium/laporan/lhu",
        lhu: "/dashboard/pengujian/laboratorium/laporan/lhu",
        lhs: "/dashboard/pengujian/laboratorium/laporan/lhs",
        sertifikat: "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi",
        penyerahan: "/dashboard/pengujian/laboratorium/laporan/penyerahan",
        verifikasi: "/dashboard/pengujian/laboratorium/laporan/lhu",
      };
      const reportPaths = [
        "/dashboard/pengujian/laboratorium/laporan/lhu",
        "/dashboard/pengujian/laboratorium/laporan/lhs",
        "/dashboard/pengujian/laboratorium/laporan/sertifikat-kalibrasi",
        "/dashboard/pengujian/laboratorium/laporan/penyerahan",
      ];
      const validReturnPath = [...Object.values(queuePathByStage), ...reportPaths].includes(returnPath ?? "") ? returnPath : null;
      setActivePengujianDetailHref(validReturnPath ?? queuePathByStage[params.get("stage") ?? ""] ?? "/dashboard/pengujian");
    };
    resolveActivePengujianRoute();
    window.addEventListener("popstate", resolveActivePengujianRoute);
    return () => window.removeEventListener("popstate", resolveActivePengujianRoute);
  }, [pathname]);
  useEffect(() => {
    const navigationPath = activePengujianDetailHref ?? pathname;
    const activeItem = sections
      .flatMap((section) => sectionItems(section).map((item) => ({ section, item })))
      .filter(({ item }) => routeMatches(navigationPath, item.href))
      .sort((a, b) => b.item.href.length - a.item.href.length)[0];
    setExpandedSection(activeItem?.section.title ?? null);
    const activeSubgroup = activeItem?.section.groups?.find((group) =>
      group.items.some((item) => item.href === activeItem.item.href),
    );
    if (activeSubgroup && activeItem) {
      const activeSubgroupKey = `${activeItem.section.title}::${activeSubgroup.title}`;
      setExpandedSubgroups((current) => current.includes(activeSubgroupKey) ? current : [...current, activeSubgroupKey]);
    }
  }, [pathname, activePengujianDetailHref, role]);
  const isGeneralCoordinator = hasHydrated && role === "koordinator" && currentUser.data?.unitKerjaKode === "5.01.00";
  const canViewRetail = hasHydrated && currentUser.data?.canViewRetail === true;
  const canSeeOperationalFunds = isGeneralCoordinator || ["superadmin", "keu_penguji", "keu_subkoor", "keu_kasubag"].includes(role);
  const [switching, setSwitching] = useState(false);
  const [accessPanelOpen, setAccessPanelOpen] = useState(false);
  const [storedAccesses, setStoredAccesses] = useState<RoleAccess[]>(accesses);
  const [accessPanelPosition, setAccessPanelPosition] = useState({ left: 12, mobile: false });
  const accessPanelRef = useRef<HTMLDivElement>(null);
  const accessCardRef = useRef<HTMLElement>(null);
  const accessButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const stored = readStoredAccesses();
    if (stored.length) setStoredAccesses(stored);
  }, []);
  const roleOptions = (storedAccesses.length ? storedAccesses : accesses).filter((access, index, list) => list.findIndex((item) => item.token === access.token) === index);
  const currentAccess = roleOptions.find((access) => access.token === activeToken) ?? roleOptions.find((access) => access.role === role);
  useEffect(() => {
    if (!accessPanelOpen) return;
    const updatePanelPosition = () => {
      const mobile = window.matchMedia("(max-width: 1023.98px)").matches;
      const anchor = accessButtonRef.current?.getBoundingClientRect();
      const panelWidth = Math.min(320, window.innerWidth - 24);
      const left = mobile || !anchor ? 12 : Math.max(12, Math.min(anchor.right + 12, window.innerWidth - panelWidth - 12));
      setAccessPanelPosition({ left, mobile });
    };
    updatePanelPosition();
    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);
    return () => {
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
    };
  }, [accessPanelOpen]);
  useEffect(() => {
    if (!accessPanelOpen) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !accessPanelRef.current?.contains(event.target) && !accessCardRef.current?.contains(event.target)) setAccessPanelOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccessPanelOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accessPanelOpen]);
  const canStayHere = (nextRole: string) => {
    const match = Object.keys(allowedPath)
      .sort((a, b) => b.length - a.length)
      .find((path) => pathname === path || pathname.startsWith(`${path}/`));
    if (match === "/dashboard/dana-operasional" && nextRole === "koordinator") return isGeneralCoordinator;
    if (match === "/dashboard/retail") {
      if (["superadmin", "keu_billing", "keu_bendahara_pengeluaran", "keu_penguji", "keu_subkoor", "keu_kasubag", "kepala_bagian_umum"].includes(nextRole)) return true;
      if (["pilt_cs", "pilt_manager_operasional", "pilt_pemtek", "pilt_kasir", "pju_admin", "laboratorium", "analis", "ketua_kelompok"].includes(nextRole) && Boolean(currentUser.data?.unitKerja)) return true;
      if (nextRole === "koordinator" && currentUser.data?.unitKerjaKode === "5.01.00") return true;
      return ["koordinator", "subkoor"].includes(nextRole) && currentUser.data?.role?.toLowerCase() !== "superadmin" && currentUser.data?.canManageRetail === true;
    }
    return !match || allowedPath[match].includes(nextRole);
  };
  function switchRole(nextToken: string | null) {
    if (!nextToken || switching) return;
    const access = roleOptions.find((item) => item.token === nextToken);
    if (!access || access.token === currentAccess?.token || !selectSessionRole(access)) return;
    setAccessPanelOpen(false);
    setSwitching(true);
    queryClient.clear();
    browserApi.setSecurityData(access.token);
    window.location.assign(canStayHere(access.role) ? pathname : homeForRole(access.role));
  }
  const navigationPath = activePengujianDetailHref ?? pathname;
  const isNavItemVisible = (item: SidebarItem) =>
    item.href === "/dashboard/dana-operasional"
      ? canSeeOperationalFunds
      : item.href === "/dashboard/retail"
        ? canViewRetail
        : item.roles.includes(role);
  const renderNavItem = (item: SidebarItem, visibleItems: SidebarItem[]) => {
    const visibleLabel = role === "keu_bendahara_pendapatan" && item.href === "/dashboard/invoice"
        ? "Penerimaan Invoice"
        : item.label;
    const hasMoreSpecificActiveRoute = visibleItems.some((other) =>
      other.href !== item.href && other.href.startsWith(`${item.href}/`) && routeMatches(navigationPath, other.href),
    );
    const active = (activePengujianDetailHref === item.href || routeMatches(navigationPath, item.href)) && !hasMoreSpecificActiveRoute;
    const Icon = item.icon;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          className="nav-link"
          aria-current={active ? "page" : undefined}
          title={collapsed ? visibleLabel : undefined}
          onClick={
            item.href === "/dashboard/dana-operasional"
              ? (event) => {
                  event.preventDefault();
                  window.location.assign(item.href);
                }
              : undefined
          }
        >
          <Icon size={20} aria-hidden="true" />
          <span className="nav-label">{visibleLabel}</span>
        </Link>
      </li>
    );
  };

  return (
    <aside className="sidebar-slot" data-open={open} data-collapsed={collapsed}>
      <nav className="sidebar" aria-label="Navigasi template">
        <div className="sidebar-menu">
          {dashboardItem.roles.includes(role) && (
            <ul className="nav mb-2">
              <li>
                <Link
                  href={dashboardItem.href}
                  className="nav-link"
                  aria-current={pathname === dashboardItem.href ? "page" : undefined}
                  title={collapsed ? dashboardItem.label : undefined}
                >
                  <dashboardItem.icon size={20} aria-hidden="true" />
                  <span className="nav-label">{dashboardItem.label}</span>
                </Link>
              </li>
            </ul>
          )}
          {sections.map((section) => {
            const visibleItems = (section.items ?? []).filter(isNavItemVisible);
            const visibleGroups = (section.groups ?? [])
              .map((group) => ({ ...group, items: group.items.filter(isNavItemVisible) }))
              .filter((group) => group.items.length > 0);
            const visibleSectionItems = [...visibleItems, ...visibleGroups.flatMap((group) => group.items)];
            if (visibleSectionItems.length === 0) return null;
            const isExpanded = expandedSection === section.title;
            const isSectionActive = visibleSectionItems.some((item) => routeMatches(navigationPath, item.href));
            const sectionId = `sidebar-${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
            return (
              <section key={section.title} className="sidebar-group">
                <button
                  type="button"
                  className="sidebar-group-trigger"
                  aria-expanded={isExpanded}
                  aria-controls={`${sectionId}-items`}
                  aria-current={isSectionActive ? "page" : undefined}
                  title={collapsed ? section.title : undefined}
                  onClick={() => setExpandedSection((current) => current === section.title ? null : section.title)}
                >
                  <section.icon size={17} aria-hidden="true" />
                  <span className="sidebar-group-label">{section.title}</span>
                  <ChevronDown className={`sidebar-group-chevron transition-transform ${isExpanded ? "rotate-180" : ""}`} size={14} aria-hidden="true" />
                </button>
                {isExpanded && <ul id={`${sectionId}-items`} className={`nav sidebar-group-items ${visibleGroups.length ? "sidebar-has-subgroups" : ""}`}>
                  {visibleGroups.map((group) => {
                    const subgroupKey = `${section.title}::${group.title}`;
                    const subgroupId = `${sectionId}-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                    const subgroupActive = group.items.some((item) => routeMatches(navigationPath, item.href));
                    const subgroupExpanded = collapsed || expandedSubgroups.includes(subgroupKey);
                    return (
                      <li key={subgroupKey} className="sidebar-subgroup">
                        <button
                          type="button"
                          className="sidebar-subgroup-trigger"
                          aria-expanded={subgroupExpanded}
                          aria-controls={`${subgroupId}-items`}
                          aria-current={subgroupActive ? "true" : undefined}
                          onClick={() => setExpandedSubgroups((current) => current.includes(subgroupKey) ? current.filter((key) => key !== subgroupKey) : [...current, subgroupKey])}
                        >
                          <span className="sidebar-subgroup-label">{group.title}</span>
                          <ChevronDown className={`sidebar-subgroup-chevron transition-transform ${subgroupExpanded ? "rotate-180" : ""}`} size={14} aria-hidden="true" />
                        </button>
                        {subgroupExpanded && (
                          <ul id={`${subgroupId}-items`} className="nav sidebar-subgroup-items">
                            {group.items.map((item) => renderNavItem(item, visibleSectionItems))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                  {visibleItems.map((item) => renderNavItem(item, visibleSectionItems))}
                </ul>}
              </section>
            );
          })}
        </div>

        <div className="sidebar-foot">
          {all.includes(role) && (
            <Link
              href="/dashboard/profil"
              className="nav-link"
              aria-current={pathname === "/dashboard/profil" ? "page" : undefined}
              title={collapsed ? "Profil Saya" : undefined}
            >
              <UserCircle size={20} aria-hidden="true" />
              <span className="nav-label">Profil Saya</span>
            </Link>
          )}
          {roleOptions.length > 0 && (
            <div ref={accessPanelRef} className="relative mb-2" aria-label="Ganti role">
              {!collapsed && <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-black/55">Akses aktif</p>}
              <button
                type="button"
                ref={accessButtonRef}
                className="flex h-auto min-h-11 w-full items-center gap-2 rounded-xl border border-black/10 bg-black/[0.06] px-2.5 py-1.5 text-left shadow-sm transition-colors hover:bg-black/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 disabled:opacity-60"
                aria-label="Buka pilihan akses"
                aria-expanded={accessPanelOpen}
                aria-controls="sidebar-access-panel"
                onClick={() => setAccessPanelOpen((isOpen) => !isOpen)}
                disabled={switching}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-black text-[#ffe466] shadow-sm">
                  <ArrowLeftRight size={16} />
                </span>
                {!collapsed && (
                  <span className="min-w-0 flex-1 py-0.5">
                    <span className="block truncate text-[13px] font-bold leading-[18px] text-black">{roleLabels[currentAccess?.role ?? role] ?? currentAccess?.role ?? role}</span>
                    <span className="block truncate text-[10px] font-medium leading-[14px] text-black/60">{roleOptions.length > 1 ? "Ganti akses" : "Satu akses tersedia"}</span>
                  </span>
                )}
              </button>
            </div>
          )}
          {switching && <LoadingCard label="Mengganti role…" />}
          {/* <Skyline className="sidebar-skyline" /> */}
          {/* <p className="sidebar-tagline">
            Energi untuk
            <br />
            Ketahanan Negeri
          </p> */}
          <Button type="button" variant="dark" size="sm" className="collapse-btn w-full" onClick={onToggle}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            <span className="nav-label only-desktop">{collapsed ? "Perbesar" : "Perkecil"}</span>
            <span className="only-mobile">Tutup</span>
          </Button>
        </div>
      </nav>
      {accessPanelOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <section
            ref={accessCardRef}
            id="sidebar-access-panel"
            className={`fixed ${accessPanelPosition.mobile ? "right-3 w-auto" : "w-72 sm:w-80"} max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl`}
            style={{ left: accessPanelPosition.left, bottom: 12, zIndex: 2147483000 }}
            aria-label="Semua hak akses"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Pilih akses</p>
                <p className="mt-0.5 text-xs text-slate-500">Pilih role untuk mengganti hak akses aktif.</p>
              </div>
              <button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Tutup pilihan akses" onClick={() => setAccessPanelOpen(false)}>
                <X size={16} />
              </button>
            </header>
            <div className="max-h-[min(65vh,28rem)] space-y-1 overflow-y-auto p-2">
              {roleOptions.map((access, index) => {
                const duplicateRole = roleOptions.filter((item) => item.role === access.role).length > 1;
                const active = access.token === currentAccess?.token;
                return (
                  <button
                    key={access.token}
                    type="button"
                    disabled={switching}
                    aria-current={active ? "true" : undefined}
                    onClick={() => switchRole(access.token)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors disabled:opacity-60 ${active ? "bg-amber-50 text-slate-950" : "hover:bg-slate-50"}`}
                  >
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${active ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"}`}>
                      <ArrowLeftRight size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{roleLabels[access.role] ?? access.role}</span>
                      {duplicateRole && <span className="block truncate text-xs text-slate-500">{access.akses || `Akses ${index + 1}`}</span>}
                    </span>
                    {active && <Check size={17} className="shrink-0 text-amber-700" />}
                  </button>
                );
              })}
            </div>
          </section>,
          document.body,
        )}
    </aside>
  );
}
