import { reportService } from "@/lib/services/reportService";
import { formatINR } from "@/lib/utils/format";

export const REPORT_TYPES = [
  { key: "daily_sales", label: "Daily Sales" },
  { key: "weekly_sales", label: "Weekly Sales" },
  { key: "monthly_sales", label: "Monthly Sales" },
  { key: "yearly_sales", label: "Yearly Sales" },
  { key: "customer_purchase", label: "Customer Purchase" },
  { key: "product_sales", label: "Product Sales" },
  { key: "gst", label: "GST Report" },
  { key: "payment", label: "Payment Report" },
  { key: "pending_invoice", label: "Pending Invoices" },
  { key: "expense", label: "Expense Report" },
  { key: "loyalty", label: "Loyalty Points" },
  { key: "coupon", label: "Coupon Usage" },
  { key: "inventory", label: "Inventory Valuation" },
  { key: "pnl", label: "Profit & Loss" },
] as const;

export type ReportKey = (typeof REPORT_TYPES)[number]["key"];
export type RawReportData = Awaited<ReturnType<typeof reportService.getReportData>>;

export interface BuiltReportResult {
  headers: string[];
  rows: (string | number)[][];
  chart: { label: string; value: number }[];
  summary: [string, string][];
}

export function buildReportView(
  raw: RawReportData | null,
  reportKey: ReportKey
): BuiltReportResult {
  if (!raw) return { headers: [], rows: [], chart: [], summary: [] };

  switch (reportKey) {
    case "daily_sales":
    case "weekly_sales":
    case "monthly_sales":
    case "yearly_sales": {
      const map = new Map<string, { count: number; total: number; tax: number }>();
      for (const i of raw.activeInvoices) {
        const d = i.invoiceDate.slice(0, 10);
        const key =
          reportKey === "daily_sales"
            ? d
            : reportKey === "monthly_sales"
            ? d.slice(0, 7)
            : reportKey === "yearly_sales"
            ? d.slice(0, 4)
            : `${d.slice(0, 7)} W${Math.ceil(Number(d.slice(8, 10)) / 7)}`;
        const cur = map.get(key) ?? { count: 0, total: 0, tax: 0 };
        cur.count += 1;
        cur.total += i.grandTotal;
        cur.tax += i.cgstTotal + i.sgstTotal + i.igstTotal;
        map.set(key, cur);
      }
      const rows = Array.from(map.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, v]) => [k, v.count, Math.round(v.tax), Math.round(v.total)]);
      const total = raw.activeInvoices.reduce((s, i) => s + i.grandTotal, 0);
      return {
        headers: ["Period", "Invoices", "Total GST (₹)", "Sales (₹)"],
        rows,
        chart: rows.slice(-12).map((r) => ({ label: String(r[0]), value: Number(r[3]) })),
        summary: [
          ["Invoices", String(raw.activeInvoices.length)],
          ["Total Sales", formatINR(total, false)],
        ],
      };
    }
    case "customer_purchase": {
      const rows = raw.customers
        .slice()
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 50)
        .map((c) => [
          c.customerCode,
          c.name,
          c.category,
          c.totalInvoices,
          Math.round(c.totalSpent),
          Math.round(c.pendingAmount),
        ]);
      return {
        headers: ["Code", "Customer", "Category", "Invoices", "Spent (₹)", "Pending (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[1]).split(" ")[0], value: Number(r[4]) })),
        summary: [["Customers", String(raw.customers.length)]],
      };
    }
    case "product_sales": {
      const pMap = new Map<string, { name: string; sku: string; qty: number; rev: number }>();
      for (const inv of raw.activeInvoices) {
        for (const it of inv.items) {
          const cur = pMap.get(it.productId) ?? { name: it.productName, sku: it.sku, qty: 0, rev: 0 };
          cur.qty += it.quantity;
          cur.rev += it.lineTotal;
          pMap.set(it.productId, cur);
        }
      }
      const rows = Array.from(pMap.values())
        .sort((a, b) => b.rev - a.rev)
        .slice(0, 50)
        .map((p) => [p.sku, p.name, p.qty, Math.round(p.rev)]);
      return {
        headers: ["SKU", "Product", "Units Sold", "Revenue (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[0]), value: Number(r[3]) })),
        summary: [["Unique SKUs Sold", String(pMap.size)]],
      };
    }
    case "gst": {
      const rows = raw.activeInvoices
        .slice(0, 60)
        .map((i) => [
          i.invoiceNumber,
          i.invoiceDate.slice(0, 10),
          Math.round(i.taxableTotal),
          Math.round(i.cgstTotal),
          Math.round(i.sgstTotal),
          Math.round(i.igstTotal),
        ]);
      const sumTax = raw.activeInvoices.reduce((s, i) => s + i.cgstTotal + i.sgstTotal + i.igstTotal, 0);
      return {
        headers: ["Invoice #", "Date", "Taxable (₹)", "CGST", "SGST", "IGST"],
        rows,
        chart: [
          { label: "CGST", value: Math.round(raw.activeInvoices.reduce((s, i) => s + i.cgstTotal, 0)) },
          { label: "SGST", value: Math.round(raw.activeInvoices.reduce((s, i) => s + i.sgstTotal, 0)) },
          { label: "IGST", value: Math.round(raw.activeInvoices.reduce((s, i) => s + i.igstTotal, 0)) },
        ],
        summary: [["Total Output GST", formatINR(sumTax, false)]],
      };
    }
    case "payment": {
      const rows = raw.payments
        .slice(0, 60)
        .map((p) => [p.paymentDate.slice(0, 10), p.invoiceNumber, p.customerName, p.method, Math.round(p.amount), p.status]);
      const byMethod = new Map<string, number>();
      raw.payments.forEach((p) => byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + p.amount));
      return {
        headers: ["Date", "Invoice #", "Customer", "Method", "Amount (₹)", "Status"],
        rows,
        chart: Array.from(byMethod.entries()).map(([label, value]) => ({ label, value: Math.round(value) })),
        summary: [["Total Collected", formatINR(raw.payments.reduce((s, p) => s + p.amount, 0), false)]],
      };
    }
    case "pending_invoice": {
      const pending = raw.invoices.filter((i) => i.pendingAmount > 0 && i.status !== "Cancelled");
      const rows = pending.map((i) => [
        i.invoiceNumber,
        i.customerName,
        i.dueDate.slice(0, 10),
        i.status,
        Math.round(i.grandTotal),
        Math.round(i.pendingAmount),
      ]);
      return {
        headers: ["Invoice #", "Customer", "Due Date", "Status", "Total (₹)", "Pending (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[0]).slice(-4), value: Number(r[5]) })),
        summary: [["Pending Total", formatINR(pending.reduce((s, i) => s + i.pendingAmount, 0), false)]],
      };
    }
    case "expense": {
      const rows = raw.expenses.map((e) => [e.expenseDate, e.title, e.category, e.vendorName, Math.round(e.amount)]);
      return {
        headers: ["Date", "Title", "Category", "Vendor", "Amount (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[2]).split(" ")[0], value: Number(r[4]) })),
        summary: [["Total Expenses", formatINR(raw.expenses.reduce((s, e) => s + e.amount, 0), false)]],
      };
    }
    case "loyalty": {
      const rows = raw.loyaltyTxs
        .slice(0, 60)
        .map((t) => [t.createdAt.slice(0, 10), t.customerName, t.type, t.pointsDelta, t.runningBalance, t.reason]);
      return {
        headers: ["Date", "Customer", "Type", "Delta", "Balance", "Reason"],
        rows,
        chart: [
          { label: "Issued", value: raw.loyaltyTxs.filter((t) => t.pointsDelta > 0).reduce((s, t) => s + t.pointsDelta, 0) },
          { label: "Redeemed", value: raw.loyaltyTxs.filter((t) => t.type === "redeem").reduce((s, t) => s + Math.abs(t.pointsDelta), 0) },
        ],
        summary: [["Ledger Entries", String(raw.loyaltyTxs.length)]],
      };
    }
    case "coupon": {
      const rows = raw.redemptions.map((r) => [
        r.redeemedAt.slice(0, 10),
        r.couponCode,
        r.customerName,
        r.invoiceNumber,
        Math.round(r.discountAmount),
      ]);
      return {
        headers: ["Date", "Code", "Customer", "Invoice #", "Discount (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[1]), value: Number(r[4]) })),
        summary: [["Total Redemptions", String(raw.redemptions.length)]],
      };
    }
    case "inventory": {
      const rows = raw.products
        .slice(0, 60)
        .map((p) => [p.sku, p.name, p.categoryName, p.stock, p.purchasePrice, Math.round(p.stock * p.purchasePrice)]);
      const totalVal = raw.products.reduce((s, p) => s + p.stock * p.purchasePrice, 0);
      return {
        headers: ["SKU", "Product", "Category", "Stock", "Cost (₹)", "Stock Value (₹)"],
        rows,
        chart: rows.slice(0, 8).map((r) => ({ label: String(r[0]), value: Number(r[5]) })),
        summary: [["Inventory Cost Value", formatINR(totalVal, false)]],
      };
    }
    case "pnl": {
      const rev = raw.activeInvoices.reduce((s, i) => s + i.grandTotal, 0);
      const exp = raw.expenses.reduce((s, e) => s + e.amount, 0);
      return {
        headers: ["Line Item", "Amount (₹)"],
        rows: [
          ["Gross Sales Revenue", Math.round(rev)],
          ["Operating Expenses", Math.round(exp)],
          ["Net Profit / Loss", Math.round(rev - exp)],
        ],
        chart: [
          { label: "Revenue", value: Math.round(rev) },
          { label: "Expenses", value: Math.round(exp) },
          { label: "Net Profit", value: Math.round(rev - exp) },
        ],
        summary: [["Net Profit", formatINR(rev - exp, false)]],
      };
    }
  }
}
