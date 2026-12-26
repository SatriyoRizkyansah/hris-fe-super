"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Row = Record<string, any>;
type Language = "id" | "en";

function display(value: unknown) {
  const text = String(value ?? "").trim();
  return text || "—";
}

function formatDate(value: unknown, language: Language) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function money(value: unknown, currency: "IDR" | "USD") {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat(currency === "IDR" ? "id-ID" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: currency === "IDR" ? 0 : 2,
    maximumFractionDigits: currency === "IDR" ? 0 : 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

const COPY = {
  id: {
    title: "KONTRAK PENGUJIAN",
    contractId: "ID Kontrak",
    name: "Nama Kontrak",
    customer: "Pelanggan",
    period: "Periode Kontrak",
    summary: "Ringkasan Kontrak",
    type: "JENIS KONTRAK",
    value: "NILAI KONTRAK",
    billingPart: "BAGIAN PENAGIHAN",
    dpm: "DPM HOST",
    kjl: "NO KJL",
    work: "NAMA PEKERJAAN",
    billingAddress: "ALAMAT PENAGIHAN",
    analysis: "Metode Analisis",
    no: "NO",
    analysisName: "ANALISIS",
    quantity: "QTY",
    parameter: "PARAMETER",
    price: "HARGA",
    total: "TOTAL",
    grandTotal: "Grand Total",
    needs: "Kebutuhan KJL",
    testMethod: "METODE UJI",
    performer: "PELAKSANA",
    signature: "PILT / Customer Service",
    unknownPerformer: "Belum ditetapkan pada saat kontrak dicetak.",
    contractTypes: { KONTRAK: "Kontrak", SO: "Service Order (SO)", WO: "Work Order (WO)", PO: "Purchase Order (PO)", LAIN_LAIN: "Lain-lain" } as Record<string, string>,
  },
  en: {
    title: "TESTING CONTRACT",
    contractId: "Contract ID",
    name: "Contract Name",
    customer: "Customer",
    period: "Contract Period",
    summary: "Contract Summary",
    type: "CONTRACT TYPE",
    value: "CONTRACT VALUE",
    billingPart: "BILLING PARTY",
    dpm: "HOST UNIT",
    kjl: "KJL NO.",
    work: "WORK NAME",
    billingAddress: "BILLING ADDRESS",
    analysis: "Analysis Details",
    no: "NO.",
    analysisName: "ANALYSIS",
    quantity: "QTY",
    parameter: "PARAMETER",
    price: "RATE",
    total: "TOTAL",
    grandTotal: "Grand Total",
    needs: "KJL Scope",
    testMethod: "TEST METHOD",
    performer: "PERFORMER",
    signature: "PILT / Customer Service",
    unknownPerformer: "Not assigned when this contract was printed.",
    contractTypes: { KONTRAK: "Contract", SO: "Service Order (SO)", WO: "Work Order (WO)", PO: "Purchase Order (PO)", LAIN_LAIN: "Other" } as Record<string, string>,
  },
};

export function RetailContractPrint({ job, contract, language }: { job: Row; contract: Row; language: Language }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const labels = COPY[language];
  const currency: "IDR" | "USD" = contract.mata_uang === "USD" ? "USD" : "IDR";
  const rate = Number(contract.kurs_kontrak ?? 0);
  const convert = (value: unknown) => currency === "USD" && rate > 0 ? Number(value ?? 0) / rate : Number(value ?? 0);
  const items: Row[] = Array.isArray(job.rincian_layanan) ? job.rincian_layanan : [];
  const methods: string[] = Array.from(new Set<string>(items.map((item: Row) => [item.parameter_uji, item.metode_uji].filter(Boolean).join(" — ")).filter(Boolean)));
  const scopes: string[] = Array.from(new Set<string>(items.map((item: Row) => String(item.path_layanan || item.nama_layanan || "").trim()).filter(Boolean)));
  const performers: string[] = Array.from(new Set<string>((job.pengujian_proses?.tugas ?? []).map((task: Row) => task.analis?.nama).filter(Boolean).map(String)));
  const contractType = labels.contractTypes[String(contract.jenis_kontrak ?? "KONTRAK")] ?? display(contract.jenis_kontrak);
  const hostUnit = contract.unit_host ?? job.unit_pelaksana ?? {};
  const hostText = [hostUnit.kode_dpm || hostUnit.kode_unit, hostUnit.nama_unit].filter(Boolean).join(" — ");
  const contractValue = currency === "USD" && contract.nilai_kontrak_valas != null
    ? Number(contract.nilai_kontrak_valas)
    : Number(contract.nilai_kontrak_idr ?? job.nilai_layanan ?? 0);
  const discount = Number(job.diskon_nominal ?? 0);
  const address = contract.client?.alamat_penagihan || contract.alamat_snapshot || job.alamat_pelanggan || job.client?.alamat;
  const billingParty = contract.bagian_penagihan || contract.nama_pelanggan_snapshot || job.client?.nama || job.nama_pelanggan;

  return createPortal(
    <div className="retail-contract-print-portal">
      <style jsx global>{`
        .retail-contract-print-portal { display: none; }
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          html, body { width: auto !important; height: auto !important; margin: 0 !important; overflow: visible !important; background: #fff !important; }
          body > *:not(.retail-contract-print-portal) { display: none !important; }
          body > .retail-contract-print-portal { display: block !important; position: static !important; width: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; color: #111827 !important; }
          .retail-contract-print { display: block !important; width: 100% !important; color: #111827 !important; font: 9pt/1.35 Arial, Helvetica, sans-serif !important; }
          .retail-contract-print * { box-sizing: border-box; }
          .retail-contract-print .contract-letterhead { display: grid; grid-template-columns: 31% 49% 20%; gap: 9px; align-items: center; min-height: 104px; padding-bottom: 7px; border-bottom: 2px solid #111827; }
          .retail-contract-print .contract-logo { display: block; width: 100%; max-width: 175px; max-height: 76px; object-fit: contain; object-position: left center; }
          .retail-contract-print .institution { font-size: 8pt; line-height: 1.25; }
          .retail-contract-print .institution strong { display: block; }
          .retail-contract-print .institution .institution-name { color: #263b79; font-size: 12pt; font-weight: 700; }
          .retail-contract-print .institution-address { margin-top: 5px; }
          .retail-contract-print .contact { font-size: 7.5pt; line-height: 1.55; overflow-wrap: anywhere; }
          .retail-contract-print .contract-title { margin: 20px 0 0; text-align: center; font-size: 13pt; font-weight: 700; text-decoration: underline; }
          .retail-contract-print .contract-number { margin: 4px 0 16px; text-align: center; font-size: 10pt; }
          .retail-contract-print .contract-meta { width: 100%; margin: 0 0 17px; border-collapse: collapse; }
          .retail-contract-print .contract-meta td { border: 0; padding: 3px 0; vertical-align: top; }
          .retail-contract-print .contract-meta .meta-label { width: 25%; font-weight: 700; }
          .retail-contract-print .section-title { margin: 12px 0 5px; font-size: 10pt; font-weight: 700; text-decoration: underline; }
          .retail-contract-print .contract-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
          .retail-contract-print .contract-table th, .retail-contract-print .contract-table td { border: 1px solid #56616e; padding: 5px 6px; vertical-align: top; overflow-wrap: anywhere; }
          .retail-contract-print .contract-table th { background: #dff1fa !important; text-align: center; font-size: 8pt; }
          .retail-contract-print .summary-table td { text-align: left; }
          .retail-contract-print .scope-box { border: 1px solid #b8cbe0; border-radius: 9px; padding: 10px 12px; break-inside: avoid; }
          .retail-contract-print .scope-path { font-weight: 700; }
          .retail-contract-print .scope-subtitle { margin-top: 7px; font-size: 8pt; font-weight: 700; }
          .retail-contract-print .scope-list { margin: 2px 0 0; padding-left: 16px; }
          .retail-contract-print .scope-list li { margin: 2px 0; }
          .retail-contract-print tr, .retail-contract-print .signature { break-inside: avoid; }
          .retail-contract-print thead { display: table-header-group; }
          .retail-contract-print .numeric { text-align: right; white-space: nowrap; }
          .retail-contract-print .center { text-align: center; }
          .retail-contract-print .grand-total td { font-weight: 700; }
          .retail-contract-print .signature { width: 235px; margin: 26px 0 0 7%; text-align: center; }
          .retail-contract-print .signature-date { margin-bottom: 7px; }
          .retail-contract-print .signature-role { margin-bottom: 56px; }
          .retail-contract-print .signature-line { width: 180px; margin: 0 auto; border-top: 1px solid #111827; }
        }
      `}</style>
      <article className="retail-contract-print" aria-hidden="true">
        <header className="contract-letterhead">
          <img className="contract-logo" src="/images/lemigas-esdm.png" alt="Lemigas — Kementerian ESDM" />
          <div className="institution">
            <strong>KEMENTERIAN ENERGI DAN SUMBER DAYA MINERAL</strong>
            <strong>REPUBLIK INDONESIA</strong>
            <strong>DIREKTORAT JENDERAL MINYAK DAN GAS BUMI</strong>
            <strong>BALAI BESAR PENGUJIAN MINYAK DAN GAS BUMI</strong>
            <strong className="institution-name">LEMIGAS</strong>
            <div className="institution-address">Jalan Ciledug Raya Kav. 109, Cipulir, Kebayoran Lama,<br />Jakarta Selatan 12230</div>
          </div>
          <div className="contact"><div>T. &nbsp;(021) 7394422</div><div>E. &nbsp;info.lemigas@esdm.go.id</div><div>W. &nbsp;www.esdm.go.id</div><div>&nbsp;&nbsp;&nbsp;&nbsp;www.lemigas.esdm.go.id</div></div>
        </header>

        <h1 className="contract-title">{labels.title}</h1>
        <div className="contract-number">{display(contract.nomor_kontrak)}</div>

        <table className="contract-meta"><tbody>
          <tr><td className="meta-label">{labels.contractId}</td><td>: {display(contract.id_kontrak)}</td></tr>
          <tr><td className="meta-label">{labels.name}</td><td>: {display(contract.nama_kontrak)}</td></tr>
          <tr><td className="meta-label">{labels.customer}</td><td>: {display(contract.nama_pelanggan_snapshot || job.client?.nama || job.nama_pelanggan)}</td></tr>
          <tr><td className="meta-label">{labels.period}</td><td>: {formatDate(contract.tanggal_mulai, language)} – {formatDate(contract.tanggal_selesai, language)}</td></tr>
        </tbody></table>

        <h2 className="section-title">{labels.summary}</h2>
        <table className="contract-table summary-table">
          <thead><tr><th>{labels.type}</th><th>{labels.value}</th><th>{labels.billingPart}</th></tr></thead>
          <tbody><tr><td>{contractType}</td><td>{money(contractValue, currency)}</td><td>{display(billingParty)}</td></tr></tbody>
          <thead><tr><th>{labels.dpm}</th><th>{labels.kjl}</th><th>{labels.work}</th></tr></thead>
          <tbody><tr><td>{display(hostText)}</td><td>{display(job.nomor_order_pilt || job.nomor_job)}</td><td>{display(job.nama_pekerjaan || contract.nama_kontrak)}</td></tr></tbody>
          <thead><tr><th colSpan={3}>{labels.billingAddress}</th></tr></thead>
          <tbody><tr><td colSpan={3}>{display(address)}</td></tr></tbody>
        </table>

        <h2 className="section-title">{labels.analysis}</h2>
        <table className="contract-table">
          <thead><tr><th style={{ width: "7%" }}>{labels.no}</th><th style={{ width: "34%" }}>{labels.analysisName}</th><th style={{ width: "10%" }}>{labels.quantity}</th><th style={{ width: "17%" }}>{labels.parameter}</th><th style={{ width: "16%" }}>{labels.price}</th><th style={{ width: "16%" }}>{labels.total}</th></tr></thead>
          <tbody>
            {items.map((item, index) => <tr key={item.id ?? index}>
              <td className="center">{index + 1}</td>
              <td>{display(item.nama_layanan)}</td>
              <td className="center">{display(item.jumlah)}{item.satuan ? ` ${item.satuan}` : ""}</td>
              <td>{display(item.parameter_uji)}</td>
              <td className="numeric">{money(convert(item.tarif), currency)}</td>
              <td className="numeric">{money(convert(item.subtotal), currency)}</td>
            </tr>)}
            {discount > 0 && <tr><td colSpan={5} className="numeric">{language === "id" ? "Diskon" : "Discount"}</td><td className="numeric">− {money(convert(discount), currency)}</td></tr>}
            <tr className="grand-total"><td colSpan={5} className="numeric">{labels.grandTotal}</td><td className="numeric">{money(contractValue, currency)}</td></tr>
          </tbody>
        </table>

        <h2 className="section-title">{labels.needs}</h2>
        <div className="scope-box">
          {scopes.length ? <ul className="scope-list">{scopes.map((scope) => <li className="scope-path" key={scope}>{scope}</li>)}</ul> : <div className="scope-path">{display(job.nama_pekerjaan || contract.nama_kontrak)}</div>}
          <div className="scope-subtitle">{labels.testMethod}</div>
          {methods.length ? <ul className="scope-list">{methods.map((method) => <li key={method}>{method}</li>)}</ul> : <div className="scope-list">—</div>}
          <div className="scope-subtitle">{labels.performer}</div>
          {performers.length ? <ul className="scope-list">{performers.map((person) => <li key={person}>{person}</li>)}</ul> : <div className="scope-list">{labels.unknownPerformer}</div>}
        </div>

        <footer className="signature">
          <div className="signature-date">Jakarta, {formatDate(contract.tanggal_kontrak, language)}</div>
          <div className="signature-role">{labels.signature}</div>
          <div className="signature-line" />
        </footer>
      </article>
    </div>,
    document.body,
  );
}
