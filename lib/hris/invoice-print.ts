type InvoiceRow = Record<string, any>;

const ORGANIZATION = {
  name: "Balai Besar Pengujian Minyak dan Gas Bumi LEMIGAS",
  address: "Jalan Ciledug Raya Kav. 109, Cipulir, Kebayoran Lama, Jakarta Selatan 12230",
  phone: "(021) 7394422",
  email: "info.lemigas@esdm.go.id",
  websites: ["www.esdm.go.id", "www.lemigas.esdm.go.id"],
  bank: "Bank Mandiri",
  idrAccount: "101 000 2727 772",
  idrAccountName: "RPL 019 BLU LEMIGAS untuk OPS P",
  usdAccount: "101 001 2070 882",
  taxClause:
    "BLU LEMIGAS bukan Subjek PPh / Seluruh Penerimaan PNBP tidak dipotong PPh (UU PPh No. 36 Th. 2008 Pasal 2 ayat 3 butir b)",
  receiptClause: "Kwitansi ini sah jika sudah ada bukti pembayaran ke Rekening LEMIGAS",
  signerName: "Satria Adi Pradana, S.T., M.A.P.",
  signerRole: "Kepala Bagian Umum",
  signerNip: "199008262014021002",
} as const;

const asObject = (value: unknown): InvoiceRow =>
  value && typeof value === "object" ? (value as InvoiceRow) : {};
const asList = (value: unknown): InvoiceRow[] => (Array.isArray(value) ? (value as InvoiceRow[]) : []);
const text = (value: unknown, fallback = "—") => {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
};
const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const number = (value: unknown) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const formatDate = (value: unknown) => {
  if (!value) return "—";
  const raw = String(value);
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
};
const formatCurrency = (value: unknown, currency: string) =>
  new Intl.NumberFormat(currency === "USD" ? "en-US" : "id-ID", {
    style: "currency",
    currency: currency === "USD" ? "USD" : "IDR",
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  }).format(number(value));

function spellInteger(value: number): string {
  const words = [
    "nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas",
  ];
  if (value < 12) return words[value];
  if (value < 20) return `${spellInteger(value - 10)} belas`;
  if (value < 100) return `${spellInteger(Math.floor(value / 10))} puluh${value % 10 ? ` ${spellInteger(value % 10)}` : ""}`;
  if (value < 200) return `seratus${value - 100 ? ` ${spellInteger(value - 100)}` : ""}`;
  if (value < 1000) return `${spellInteger(Math.floor(value / 100))} ratus${value % 100 ? ` ${spellInteger(value % 100)}` : ""}`;
  if (value < 2000) return `seribu${value - 1000 ? ` ${spellInteger(value - 1000)}` : ""}`;
  if (value < 1_000_000) return `${spellInteger(Math.floor(value / 1000))} ribu${value % 1000 ? ` ${spellInteger(value % 1000)}` : ""}`;
  if (value < 1_000_000_000) return `${spellInteger(Math.floor(value / 1_000_000))} juta${value % 1_000_000 ? ` ${spellInteger(value % 1_000_000)}` : ""}`;
  if (value < 1_000_000_000_000) return `${spellInteger(Math.floor(value / 1_000_000_000))} miliar${value % 1_000_000_000 ? ` ${spellInteger(value % 1_000_000_000)}` : ""}`;
  return `${spellInteger(Math.floor(value / 1_000_000_000_000))} triliun${value % 1_000_000_000_000 ? ` ${spellInteger(value % 1_000_000_000_000)}` : ""}`;
}

function amountInWords(value: unknown, currency: string) {
  const amount = Math.max(0, number(value));
  const cents = Math.round(amount * 100);
  const integer = currency === "USD" ? Math.floor(cents / 100) : Math.round(amount);
  const decimals = currency === "USD" ? cents % 100 : 0;
  const currencyName = currency === "USD" ? "dolar Amerika Serikat" : "rupiah";
  const fraction = currency === "USD" && decimals > 0 ? ` ${spellInteger(decimals)} sen` : "";
  return `${spellInteger(integer)} ${currencyName}${fraction}`.toUpperCase();
}

function getInvoiceFacts(invoiceValue: InvoiceRow) {
  const invoice = asObject(invoiceValue);
  const retail = asObject(invoice.retail_job);
  const termin = asObject(invoice.termin);
  const project = asObject(termin.proyek);
  const contract = asObject(retail.kontrak ?? termin.kontrak ?? project.kontrak);
  const contractClient = asObject(contract.client ?? project.client);
  const retailClient = asObject(retail.client);
  const allocations = asList(invoice.alokasi_job_list);
  const retailItems = asList(retail.rincian_layanan);
  const currency = String(invoice.mata_uang ?? "IDR").toUpperCase() === "USD" ? "USD" : "IDR";
  const retailSource = String(invoice.jenis ?? "").toUpperCase() === "RETAIL" || Boolean(invoice.retail_job_id);
  const clientName = retailSource
    ? text(retail.nama_pelanggan ?? retailClient.nama ?? contract.nama_pelanggan_snapshot)
    : text(contract.nama_pelanggan_snapshot ?? contractClient.nama ?? project.nama_client);
  const clientAddress = retailSource
    ? text(retail.alamat_pelanggan ?? retailClient.alamat_penagihan ?? retailClient.alamat, "")
    : text(contract.alamat_snapshot ?? contractClient.alamat_penagihan ?? contractClient.alamat, "");
  const contractNumber = text(
    contract.nomor_kontrak ?? project.no_kontrak ?? retail.ro?.proyek?.no_kontrak,
    "Tidak dicantumkan",
  );
  const retailReport = asObject(asList(retail.bukti_hasil_list)[0]);

  const lines = retailSource
    ? retailItems.map((item, index) => ({
        number: index + 1,
        description: [item.nama_layanan, item.parameter_uji, item.metode_uji].filter(Boolean).join(" · "),
        reference: [
          item.id_sampel ? `Sampel ${item.id_sampel}` : "",
          index === 0 && retailReport.nomor_laporan ? `${text(retailReport.jenis_laporan, "Laporan")}: ${text(retailReport.nomor_laporan)}` : "",
        ].filter(Boolean).join(" · "),
        quantity: `${text(item.jumlah, "1")} ${text(item.satuan, "")}`.trim(),
        amount: number(item.subtotal),
      }))
    : allocations.map((allocation, index) => {
        const job = asObject(allocation.job_proyek);
        const owner = asObject(job.unit_pemilik);
        const report = asObject(asList(job.bukti_hasil_list)[0]);
        return {
          number: index + 1,
          description: [job.nomor_job, job.nama_job].filter(Boolean).join(" · ") || "Pekerjaan proyek",
          reference: [
            text(owner.nama_unit ?? owner.kode_unit, ""),
            report.nomor_laporan ? `${text(report.jenis_laporan, "Laporan")}: ${text(report.nomor_laporan)}` : "",
          ].filter(Boolean).join(" · "),
          quantity: "1 paket",
          amount: number(allocation.nilai_netto),
        };
      });

  const fallbackDescription = retailSource
    ? text(retail.nama_pekerjaan ?? retail.detail_perconto, "Jasa layanan Retail")
    : text(project.nama_proyek, "Jasa pekerjaan proyek");
  if (!lines.length) {
    const retailBaseValue = number(retail.nilai_sebelum_diskon) || number(invoice.nominal);
    lines.push({ number: 1, description: fallbackDescription, reference: "", quantity: "1 paket", amount: retailSource ? retailBaseValue : number(invoice.nominal) });
  }
  if (retailSource && number(retail.diskon_nominal) > 0 && (retailItems.length > 0 || number(retail.nilai_sebelum_diskon) > 0)) {
    lines.push({ number: 0, description: "Diskon disepakati", reference: "", quantity: "", amount: -number(retail.diskon_nominal) });
  }

  const netto = currency === "USD" ? number(invoice.nominal_valas) : number(invoice.netto ?? invoice.nominal);
  const dpp = currency === "USD" ? number(invoice.dpp_valas) : number(invoice.dpp);
  const ppn = currency === "USD" ? number(invoice.ppn_valas) : number(invoice.ppn);
  const gross = currency === "USD" ? number(invoice.bruto_valas) : number(invoice.bruto ?? invoice.nominal_bruto ?? invoice.nominal);
  const taxIncluded = Boolean(invoice.jenis_pajak) || gross !== netto;
  const payments = asList(invoice.pembayaran);
  const advances = asList(retail.pembayaran_dimuka);
  const receivedIdr = payments.reduce((sum, payment) => sum + number(payment.nominal) + number(payment.ppn_dititipkan), 0)
    + advances.reduce((sum, payment) => sum + number(payment.nominal_bruto), 0);
  const receivedUsd = payments.reduce((sum, payment) => sum + number(payment.nominal_valas), 0);
  const receiptAmount = currency === "USD"
    ? (receivedUsd || number(invoice.nominal_valas_dibayar) || gross)
    : (receivedIdr || (String(invoice.status) === "LUNAS" ? gross : 0));
  const paymentDate = payments
    .map((payment) => asObject(payment.mutasi_bank).tanggal_transaksi)
    .concat(advances.map((payment) => payment.tanggal))
    .filter(Boolean)
    .sort((a, b) => new Date(String(a)).getTime() - new Date(String(b)).getTime())
    .at(-1);
  const serviceDescription = retailSource
    ? text(retail.nama_pekerjaan ?? retailItems.map((item) => text(item.nama_layanan, "")).filter(Boolean).join(", "), fallbackDescription)
    : text(project.nama_proyek, fallbackDescription);

  return {
    invoice,
    retail,
    project,
    contract,
    currency,
    clientName,
    clientAddress,
    contractNumber,
    lines,
    serviceDescription,
    netto,
    dpp,
    ppn,
    gross,
    taxIncluded,
    receiptAmount,
    receiptDate: paymentDate || invoice.diterbitkan_pada || invoice.tanggal_terbit,
  };
}

function headerHtml() {
  return `<header class="letterhead">
    <div class="logo"><img src="${window.location.origin}/images/lemigas-esdm.png" alt="Kementerian ESDM" /></div>
    <div class="agency"><strong>KEMENTERIAN ENERGI DAN SUMBER DAYA MINERAL</strong><br/>REPUBLIK INDONESIA<br/><strong>DIREKTORAT JENDERAL MINYAK DAN GAS BUMI</strong><br/><strong>BALAI BESAR PENGUJIAN MINYAK DAN GAS BUMI</strong><br/><strong class="lemigas">LEMIGAS</strong><p>${escapeHtml(ORGANIZATION.address)}</p></div>
    <div class="contact"><div>T.&nbsp;&nbsp; ${escapeHtml(ORGANIZATION.phone)}</div><div>E.&nbsp;&nbsp; ${escapeHtml(ORGANIZATION.email)}</div>${ORGANIZATION.websites.map((site) => `<div>W.&nbsp; ${escapeHtml(site)}</div>`).join("")}</div>
  </header>`;
}

function lineRows(lines: ReturnType<typeof getInvoiceFacts>["lines"], currency: string) {
  return lines.map((line) => `<tr><td class="center">${line.number || ""}</td><td><strong>${escapeHtml(text(line.description))}</strong>${line.reference ? `<small>${escapeHtml(line.reference)}</small>` : ""}</td><td class="center">${escapeHtml(line.quantity)}</td><td class="money">${escapeHtml(formatCurrency(line.amount, currency))}</td></tr>`).join("");
}

function invoicePage(facts: ReturnType<typeof getInvoiceFacts>) {
  const { invoice, lines, currency, clientName, clientAddress, contractNumber, serviceDescription, netto, dpp, ppn, gross, taxIncluded } = facts;
  const issueDate = invoice.tanggal_terbit ?? invoice.diterbitkan_pada;
  const taxRows = taxIncluded
    ? `<tr><td>DPP</td><td class="money">${escapeHtml(formatCurrency(dpp, currency))}</td></tr><tr><td>PPN (${escapeHtml(invoice.tarif_ppn ?? 12)}%)</td><td class="money">${escapeHtml(formatCurrency(ppn, currency))}</td></tr>`
    : "";
  return `<section class="page invoice-page">${headerHtml()}
    <h1>INVOICE</h1><div class="document-number">${escapeHtml(text(invoice.nomor_invoice))}</div>
    <div class="invoice-meta"><div class="customer-meta">
      <div><strong>No. Kontrak</strong><span>:</span><span>${escapeHtml(contractNumber)}</span></div>
      <div><strong>Kepada</strong><span>:</span><span>${escapeHtml(clientName)}</span></div>
      <div><strong>Alamat</strong><span>:</span><span>${escapeHtml(text(clientAddress, "Tidak dicantumkan"))}</span></div>
    </div><div class="date-meta"><div><strong>Tanggal</strong><span>:</span><span>${escapeHtml(formatDate(issueDate))}</span></div>
      <div><strong>Jatuh Tempo</strong><span>:</span><span>${escapeHtml(formatDate(invoice.tanggal_jatuh_tempo))}</span></div>
    </div></div>
    <div class="section-title">Jasa yang Ditagihkan</div><div class="service-name">${escapeHtml(serviceDescription)}</div>
    <table class="items"><thead><tr><th>No.</th><th>Detail item tagihan</th><th>Jumlah</th><th class="money">Nilai</th></tr></thead><tbody>${lineRows(lines, currency)}</tbody></table>
    <table class="totals"><tbody><tr><td>Nilai Invoice (netto)</td><td class="money">${escapeHtml(formatCurrency(netto, currency))}</td></tr>${taxRows}<tr class="grand-total"><td>Total</td><td class="money">${escapeHtml(formatCurrency(gross, currency))}</td></tr></tbody></table>
    <div class="words"><strong>Terbilang</strong><span>:</span><strong>${escapeHtml(amountInWords(gross, currency))}</strong></div>
    <div class="signature"><div>${escapeHtml(`Jakarta, ${formatDate(issueDate)}`)}</div><div class="signatory"><strong>${escapeHtml(ORGANIZATION.signerName)}</strong><br/>${escapeHtml(ORGANIZATION.signerRole)}<br/>NIP. ${escapeHtml(ORGANIZATION.signerNip)}</div></div>
    <footer class="document-footer"><div class="bank-lines"><strong>1.</strong><span>Pembayaran melalui ${escapeHtml(ORGANIZATION.bank)}</span><span>${escapeHtml(ORGANIZATION.idrAccountName)}<br/>Rekening IDR: <strong>${escapeHtml(ORGANIZATION.idrAccount)}</strong><br/>Rekening USD: <strong>${escapeHtml(ORGANIZATION.usdAccount)}</strong></span></div><div class="tax-clause"><strong>2.</strong><span>${escapeHtml(ORGANIZATION.taxClause)}</span></div></footer>
  </section>`;
}

function receiptPage(facts: ReturnType<typeof getInvoiceFacts>) {
  const { invoice, lines, currency, clientName, clientAddress, receiptAmount, receiptDate } = facts;
  const paymentDescription = lines.map((line) => `${text(line.description)}${line.reference ? ` · ${line.reference}` : ""}`).join("; ");
  return `<section class="page receipt-page">${headerHtml()}
    <h1>KWITANSI</h1><div class="receipt-number">No. : <strong>${escapeHtml(text(invoice.no_kwitansi, "Nomor belum tersedia"))}</strong></div><div class="receipt-number invoice-reference">No. Invoice : <strong>${escapeHtml(text(invoice.nomor_invoice))}</strong></div>
    <div class="receipt-fields"><div><strong>Sudah Terima Dari</strong><span>:</span><span>${escapeHtml(clientName)}</span></div><div><strong>Alamat</strong><span>:</span><span>${escapeHtml(text(clientAddress, "Tidak dicantumkan"))}</span></div><div><strong>Terbilang</strong><span>:</span><strong>${escapeHtml(amountInWords(receiptAmount, currency))}</strong></div><div><strong>Untuk Pembayaran</strong><span>:</span><span>Invoice ${escapeHtml(text(invoice.nomor_invoice))}<small>${escapeHtml(paymentDescription)}</small></span></div></div>
    <table class="receipt-total"><tbody><tr><td>Nilai Pembayaran</td><td>:</td><td>${escapeHtml(currency === "USD" ? "USD" : "Rp")}</td><td class="money">${escapeHtml(currency === "USD" ? formatCurrency(receiptAmount, currency).replace("$", "").trim() : new Intl.NumberFormat("id-ID").format(receiptAmount))}</td></tr><tr class="grand-total"><td>Total</td><td>:</td><td>${escapeHtml(currency === "USD" ? "USD" : "Rp")}</td><td class="money">${escapeHtml(currency === "USD" ? formatCurrency(receiptAmount, currency).replace("$", "").trim() : new Intl.NumberFormat("id-ID").format(receiptAmount))}</td></tr></tbody></table>
    <div class="signature"><div>${escapeHtml(`Jakarta, ${formatDate(receiptDate)}`)}</div><div class="signatory"><strong>${escapeHtml(ORGANIZATION.signerName)}</strong><br/>${escapeHtml(ORGANIZATION.signerRole)}<br/>NIP. ${escapeHtml(ORGANIZATION.signerNip)}</div></div>
    <footer class="receipt-footer"><strong>Catatan:</strong> ${escapeHtml(ORGANIZATION.receiptClause)}</footer>
  </section>`;
}

function documentHtml(invoice: InvoiceRow, kind: "invoice" | "receipt" | "both") {
  const facts = getInvoiceFacts(invoice);
  const title = kind === "invoice" ? "Invoice" : kind === "receipt" ? "Kwitansi" : "Invoice dan Kwitansi";
  const body = kind === "invoice"
    ? invoicePage(facts)
    : kind === "receipt"
      ? receiptPage(facts)
      : `${invoicePage(facts)}${receiptPage(facts)}`;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${title} ${escapeHtml(text(invoice.nomor_invoice))}</title><style>
    @page{size:A4;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;color:#111827;font:10px Arial,Helvetica,sans-serif;line-height:1.45}.page{position:relative;min-height:273mm;padding:0 0 27mm;page-break-after:always}.page:last-child{page-break-after:auto}.letterhead{display:grid;grid-template-columns:30% 48% 22%;gap:10px;align-items:center;border-bottom:1.5px solid #334155;padding-bottom:12px}.logo img{display:block;max-width:100%;width:190px;height:78px;object-fit:contain;object-position:left center}.agency{font-size:9px;line-height:1.5}.agency .lemigas{font-size:15px;color:#1e3a8a}.agency p{margin:5px 0 0;font-size:8px}.contact{font-size:8px;line-height:1.8;overflow-wrap:anywhere}h1{font-size:16px;text-align:center;margin:19px 0 1px;text-decoration:underline}.document-number{text-align:center;font-weight:bold;font-size:11px;margin-bottom:19px}.invoice-meta{display:grid;grid-template-columns:1fr 36%;gap:18px;border-bottom:1px solid #475569;padding:0 2px 12px}.customer-meta>div,.date-meta>div{display:grid;grid-template-columns:110px 10px 1fr;gap:4px;margin:4px 0}.date-meta>div{grid-template-columns:72px 8px 1fr}.section-title{font-weight:bold;text-decoration:underline;margin:12px 0 4px}.service-name{font-weight:bold;margin-bottom:5px}.items{border-collapse:collapse;width:100%;font-size:8.5px}.items th{background:#e8eef5;text-align:left;padding:6px;border:1px solid #cbd5e1}.items td{border-bottom:1px solid #cbd5e1;padding:6px;vertical-align:top}.items th:first-child,.items td:first-child{width:28px}.items th:nth-child(3),.items td:nth-child(3){width:76px}.items th:last-child,.items td:last-child{width:112px}.items small,.receipt-fields small{display:block;margin-top:2px;color:#475569}.center{text-align:center}.money{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.totals{border-collapse:collapse;width:44%;margin:8px 0 8px auto;font-size:9px}.totals td{padding:3px 6px}.totals tr:last-child{border-top:1px solid #334155}.totals .grand-total{font-weight:bold}.words{display:grid;grid-template-columns:80px 10px 1fr;gap:4px;border-top:1px solid #64748b;padding:7px 2px;margin-top:8px}.signature{margin:14px 0 0 auto;width:220px;text-align:center;min-height:75px}.signatory{margin-top:36px}.signatory strong{text-decoration:underline}.document-footer{position:absolute;bottom:0;left:0;right:0;border:1px solid #475569;padding:7px 9px;font-size:8px}.bank-lines{display:grid;grid-template-columns:18px 38% 1fr;gap:6px;align-items:start;padding-bottom:4px}.tax-clause{display:grid;grid-template-columns:18px 1fr;gap:6px;border-top:1px solid #d1d5db;padding-top:4px}.receipt-number{text-align:center;font-size:10px}.invoice-reference{margin-bottom:20px}.receipt-fields>div{display:grid;grid-template-columns:138px 10px 1fr;gap:5px;margin:10px 0;align-items:start}.receipt-fields small{font-size:9px;color:#111827}.receipt-total{border-collapse:collapse;width:56%;margin-top:23px;font-size:10px}.receipt-total td{padding:4px 5px}.receipt-total td:first-child{width:120px}.receipt-total td:nth-child(2){width:12px}.receipt-total td:nth-child(3){width:36px}.receipt-total tr:last-child{border-top:1px solid #334155}.receipt-total .grand-total{font-weight:bold}.receipt-page .signature{margin-top:28px}.receipt-footer{position:absolute;bottom:0;left:0;right:38%;border:1px solid #475569;padding:8px;font-size:8px}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{break-after:page}.page:last-child{break-after:auto}}@media screen{body{background:#e5e7eb;padding:16px}.page{background:white;width:210mm;min-height:297mm;margin:0 auto 16px;padding:0 0 27mm;box-shadow:0 2px 12px #0002}}
  </style><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300));</script></head><body>${body}</body></html>`;
}

export function printInvoiceDocument(invoice: InvoiceRow, kind: "invoice" | "receipt" | "both") {
  if (typeof window === "undefined") return false;
  const printWindow = window.open("", "_blank", "width=1000,height=800");
  if (!printWindow) return false;
  printWindow.document.open();
  printWindow.document.write(documentHtml(invoice, kind));
  printWindow.document.close();
  return true;
}
