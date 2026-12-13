import { useDemoStore } from "../store/demoStore";
import { roundMoney } from "../utils/format";
import { requireActiveTenant, simulateDelay } from "./serviceHelpers";

export interface DateRangeFilter {
  preset: "today" | "yesterday" | "week" | "month" | "year" | "all" | "custom";
  startDate?: string;
  endDate?: string;
}

export function resolveDateBounds(filter: DateRangeFilter): {
  start: string;
  end: string;
} {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const today = fmt(now);

  switch (filter.preset) {
    case "today":
      return { start: today, end: today };
    case "yesterday": {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const ys = fmt(y);
      return { start: ys, end: ys };
    }
    case "week": {
      const w = new Date(now);
      w.setDate(w.getDate() - 6);
      return { start: fmt(w), end: today };
    }
    case "month": {
      const m = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: fmt(m), end: today };
    }
    case "year": {
      const yr = new Date(now.getFullYear(), 0, 1);
      return { start: fmt(yr), end: today };
    }
    case "custom":
      return {
        start: filter.startDate || "2020-01-01",
        end: filter.endDate || today,
      };
    case "all":
    default:
      return { start: "2020-01-01", end: "2099-12-31" };
  }
}

export const reportService = {
  async getDashboardMetrics(filter: DateRangeFilter) {
    await simulateDelay(140, 240);
    const { companyId } = requireActiveTenant();
    const state = useDemoStore.getState();
    const { start, end } = resolveDateBounds(filter);
    const today = new Date().toISOString().slice(0, 10);
    const thisMonth = today.slice(0, 7);

    const allInvoices = state.invoices
      .filter((i) => i.companyId === companyId)
      .map((inv) => {
        if (
          (inv.status === "Unpaid" || inv.status === "Partially Paid") &&
          inv.pendingAmount > 0 &&
          inv.dueDate.slice(0, 10) < today
        ) {
          return { ...inv, status: "Overdue" as const };
        }
        return inv;
      });

    const filteredInvoices = allInvoices.filter((inv) => {
      const d = inv.invoiceDate.slice(0, 10);
      return d >= start && d <= end;
    });

    const activeFiltered = filteredInvoices.filter(
      (i) => i.status !== "Cancelled" && i.status !== "Draft" && i.status !== "Refunded"
    );

    const totalSales = roundMoney(
      activeFiltered.reduce((s, i) => s + i.grandTotal, 0)
    );
    const todaysSales = roundMoney(
      allInvoices
        .filter(
          (i) =>
            i.invoiceDate.slice(0, 10) === today &&
            i.status !== "Cancelled" &&
            i.status !== "Draft" &&
            i.status !== "Refunded"
        )
        .reduce((s, i) => s + i.grandTotal, 0)
    );
    const monthlyRevenue = roundMoney(
      allInvoices
        .filter(
          (i) =>
            i.invoiceDate.startsWith(thisMonth) &&
            i.status !== "Cancelled" &&
            i.status !== "Draft" &&
            i.status !== "Refunded"
        )
        .reduce((s, i) => s + i.grandTotal, 0)
    );

    const paidCount = filteredInvoices.filter((i) => i.status === "Paid").length;
    const pendingCount = filteredInvoices.filter(
      (i) => i.status === "Unpaid" || i.status === "Partially Paid"
    ).length;
    const overdueCount = filteredInvoices.filter(
      (i) => i.status === "Overdue"
    ).length;

    const customers = state.customers.filter((c) => c.companyId === companyId);
    const newCustomers = customers.filter(
      (c) => c.registrationDate >= start && c.registrationDate <= end
    ).length;
    const repeatCustomers = customers.filter((c) => c.totalInvoices > 1).length;

    const products = state.products.filter((p) => p.companyId === companyId);
    const lowStockProducts = products.filter(
      (p) => p.stock <= p.lowStockThreshold
    ).length;

    const loyTxs = state.loyaltyTransactions.filter(
      (t) =>
        t.companyId === companyId &&
        t.createdAt.slice(0, 10) >= start &&
        t.createdAt.slice(0, 10) <= end
    );
    const loyaltyIssued = loyTxs
      .filter((t) => t.pointsDelta > 0)
      .reduce((s, t) => s + t.pointsDelta, 0);
    const loyaltyRedeemed = loyTxs
      .filter((t) => t.type === "redeem")
      .reduce((s, t) => s + Math.abs(t.pointsDelta), 0);

    const activeCoupons = state.coupons.filter(
      (c) => c.companyId === companyId && c.status === "active"
    ).length;

    const expenses = state.expenses.filter(
      (e) =>
        e.companyId === companyId &&
        e.expenseDate >= start &&
        e.expenseDate <= end
    );
    const totalExpenses = roundMoney(
      expenses.reduce((s, e) => s + e.amount, 0)
    );
    const netRevenue = roundMoney(totalSales - totalExpenses);

    // Daily sales series (last 14 days within range or active days)
    const dailyMap = new Map<string, { date: string; sales: number; invoices: number }>();
    for (const inv of activeFiltered) {
      const d = inv.invoiceDate.slice(0, 10);
      const cur = dailyMap.get(d) ?? { date: d, sales: 0, invoices: 0 };
      cur.sales = roundMoney(cur.sales + inv.grandTotal);
      cur.invoices += 1;
      dailyMap.set(d, cur);
    }
    const dailySales = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    // Monthly sales & expenses (last 12 months)
    const monthlyMap = new Map<
      string,
      { month: string; revenue: number; expenses: number; profit: number }
    >();
    for (const inv of allInvoices) {
      if (inv.status === "Cancelled" || inv.status === "Draft" || inv.status === "Refunded") continue;
      const m = inv.invoiceDate.slice(0, 7);
      const cur = monthlyMap.get(m) ?? { month: m, revenue: 0, expenses: 0, profit: 0 };
      cur.revenue = roundMoney(cur.revenue + inv.grandTotal);
      monthlyMap.set(m, cur);
    }
    for (const exp of state.expenses.filter((e) => e.companyId === companyId)) {
      const m = exp.expenseDate.slice(0, 7);
      const cur = monthlyMap.get(m) ?? { month: m, revenue: 0, expenses: 0, profit: 0 };
      cur.expenses = roundMoney(cur.expenses + exp.amount);
      monthlyMap.set(m, cur);
    }
    const monthlySales = Array.from(monthlyMap.values())
      .map((x) => ({ ...x, profit: roundMoney(x.revenue - x.expenses) }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);

    // Top Selling Products
    const prodMap = new Map<
      string,
      { productId: string; name: string; sku: string; qty: number; revenue: number }
    >();
    for (const inv of activeFiltered) {
      for (const item of inv.items) {
        const cur = prodMap.get(item.productId) ?? {
          productId: item.productId,
          name: item.productName,
          sku: item.sku,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue = roundMoney(cur.revenue + item.lineTotal);
        prodMap.set(item.productId, cur);
      }
    }
    const topProducts = Array.from(prodMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    // Payment Summary by method
    const payments = state.payments.filter(
      (p) =>
        p.companyId === companyId &&
        p.status === "completed" &&
        p.paymentDate.slice(0, 10) >= start &&
        p.paymentDate.slice(0, 10) <= end
    );
    const payMap = new Map<string, number>();
    for (const p of payments) {
      payMap.set(p.method, roundMoney((payMap.get(p.method) ?? 0) + p.amount));
    }
    const paymentSummary = Array.from(payMap.entries()).map(([method, amount]) => ({
      method,
      amount,
    }));

    return {
      kpis: {
        totalSales,
        todaysSales,
        monthlyRevenue,
        totalInvoices: filteredInvoices.length,
        paidCount,
        pendingCount,
        overdueCount,
        totalCustomers: customers.length,
        newCustomers,
        repeatCustomers,
        totalProducts: products.length,
        lowStockProducts,
        loyaltyIssued,
        loyaltyRedeemed,
        activeCoupons,
        totalExpenses,
        netRevenue,
      },
      dailySales,
      monthlySales,
      topProducts,
      paymentSummary,
      recentTransactions: payments.slice(0, 6),
      recentCustomers: customers
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
      recentInvoices: filteredInvoices.slice(0, 6),
    };
  },

  async getReportData(reportType: string, startDate: string, endDate: string) {
    await simulateDelay(150, 260);
    const { companyId, company } = requireActiveTenant();
    const state = useDemoStore.getState();

    const invoices = state.invoices.filter(
      (i) =>
        i.companyId === companyId &&
        i.invoiceDate.slice(0, 10) >= startDate &&
        i.invoiceDate.slice(0, 10) <= endDate
    );
    const activeInvoices = invoices.filter(
      (i) => i.status !== "Cancelled" && i.status !== "Draft" && i.status !== "Refunded"
    );
    const payments = state.payments.filter(
      (p) =>
        p.companyId === companyId &&
        p.paymentDate.slice(0, 10) >= startDate &&
        p.paymentDate.slice(0, 10) <= endDate
    );
    const expenses = state.expenses.filter(
      (e) =>
        e.companyId === companyId &&
        e.expenseDate >= startDate &&
        e.expenseDate <= endDate
    );
    const customers = state.customers.filter((c) => c.companyId === companyId);
    const products = state.products.filter((p) => p.companyId === companyId);
    const loyaltyTxs = state.loyaltyTransactions.filter(
      (t) =>
        t.companyId === companyId &&
        t.createdAt.slice(0, 10) >= startDate &&
        t.createdAt.slice(0, 10) <= endDate
    );
    const redemptions = state.couponRedemptions.filter(
      (r) =>
        r.companyId === companyId &&
        r.redeemedAt.slice(0, 10) >= startDate &&
        r.redeemedAt.slice(0, 10) <= endDate
    );

    return {
      companyName: company.name,
      reportType,
      invoices,
      activeInvoices,
      payments,
      expenses,
      customers,
      products,
      loyaltyTxs,
      redemptions,
    };
  },
};
