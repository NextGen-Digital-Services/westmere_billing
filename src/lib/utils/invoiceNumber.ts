import { CompanySettings } from "../types";

export function getIndianFinancialYear(date = new Date(), startMonth = 4): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const fyStart = month >= startMonth ? year : year - 1;
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, "0");
  return `${fyStart}-${fyEndShort}`;
}

export function formatInvoiceNumber(
  settings: CompanySettings,
  sequenceNumber: number,
  date = new Date()
): string {
  const fy = getIndianFinancialYear(date, settings.financialYearStartMonth);
  const seq = String(sequenceNumber).padStart(4, "0");
  const format = settings.invoiceNumberFormat || "{PREFIX}/{FY}/{SEQ}";
  return format
    .replace("{PREFIX}", settings.invoicePrefix || "INV")
    .replace("{FY}", fy)
    .replace("{SEQ}", seq);
}
