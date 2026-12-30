"use client";

import { HrisResourcePage } from "@/components/hris/HrisResourcePage";
export default function Page() {
  return (
    <HrisResourcePage
      title="Master MAK"
      description="Daftar mata anggaran kegiatan."
      group="masterMak"
      method="masterMakFindAllControllerFindAll"
      requestStyle="params"
      columns={[
        { key: "kode_mak", header: "Kode MAK" },
        { key: "nama_mak", header: "Nama MAK" },
        {
          key: "tipe_akun",
          header: "Tipe akun",
          render: (value) => {
            if (value === "BELANJA") return "Belanja";
            if (value === "PENDAPATAN") return "Pendapatan";
            return "—";
          },
        },
      ]}
      create={{
        method: "masterMakCreateControllerCreate",
        fields: [
          { name: "kode_mak", label: "Kode MAK", required: true },
          { name: "nama_mak", label: "Nama MAK", required: true },
          { name: "tipe_akun", label: "Tipe akun", required: true },
        ],
      }}
    />
  );
}
