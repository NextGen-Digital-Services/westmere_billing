"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  Receipt,
  Repeat,
  TicketPercent,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { formatCompactINR } from "@/lib/utils/format";

export interface KpiSummary {
  totalSales: number;
  todaysSales: number;
  monthlyRevenue: number;
  totalInvoices: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  totalCustomers: number;
  newCustomers: number;
  repeatCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
  loyaltyIssued: number;
  loyaltyRedeemed: number;
  activeCoupons: number;
  totalExpenses: number;
  netRevenue: number;
}

export function DashboardKpiGrid({ kpis }: { kpis: KpiSummary }) {
  const cards = [
    { label: "Total Sales", value: formatCompactINR(kpis.totalSales), href: "/app/invoices", icon: IndianRupee, accent: "navy" },
    { label: "Today's Sales", value: formatCompactINR(kpis.todaysSales), href: "/app/invoices", icon: TrendingUp, accent: "gold" },
    { label: "Monthly Revenue", value: formatCompactINR(kpis.monthlyRevenue), href: "/app/reports", icon: Wallet, accent: "navy" },
    { label: "Net Revenue", value: formatCompactINR(kpis.netRevenue), href: "/app/finance/reports", icon: TrendingUp, accent: kpis.netRevenue >= 0 ? "success" : "danger" },
    { label: "Total Expenses", value: formatCompactINR(kpis.totalExpenses), href: "/app/finance/expenses", icon: Wallet, accent: "warning" },
    { label: "Total Invoices", value: String(kpis.totalInvoices), href: "/app/invoices", icon: Receipt, accent: "navy" },
    { label: "Paid Invoices", value: String(kpis.paidCount), href: "/app/invoices?status=Paid", icon: CheckCircle2, accent: "success" },
    { label: "Pending Invoices", value: String(kpis.pendingCount), href: "/app/invoices?status=Unpaid", icon: Clock, accent: "warning" },
    { label: "Overdue Invoices", value: String(kpis.overdueCount), href: "/app/invoices?status=Overdue", icon: AlertTriangle, accent: "danger" },
    { label: "Total Customers", value: String(kpis.totalCustomers), href: "/app/customers", icon: Users, accent: "navy" },
    { label: "New Customers", value: String(kpis.newCustomers), href: "/app/customers", icon: UserPlus, accent: "gold" },
    { label: "Repeat Customers", value: String(kpis.repeatCustomers), href: "/app/customers", icon: Repeat, accent: "success" },
    { label: "Total Products", value: String(kpis.totalProducts), href: "/app/products", icon: Package, accent: "navy" },
    { label: "Low Stock Alerts", value: String(kpis.lowStockProducts), href: "/app/products/stock", icon: AlertTriangle, accent: "danger" },
    { label: "Points Issued", value: kpis.loyaltyIssued.toLocaleString("en-IN"), href: "/app/loyalty/transactions", icon: Award, accent: "gold" },
    { label: "Points Redeemed", value: kpis.loyaltyRedeemed.toLocaleString("en-IN"), href: "/app/loyalty/transactions", icon: Award, accent: "navy" },
    { label: "Active Coupons", value: String(kpis.activeCoupons), href: "/app/coupons", icon: TicketPercent, accent: "success" },
  ];

  const iconBg: Record<string, string> = {
    navy: "bg-[#0B1F3A] text-white",
    gold: "bg-[#F7F0DE] text-[#8A6719]",
    success: "bg-[#ECFDF3] text-[#166534]",
    warning: "bg-[#FEF7EC] text-[#B45309]",
    danger: "bg-[#FEF2F2] text-[#B91C1C]",
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Link
            key={c.label}
            href={c.href}
            className="bg-white border border-[#E2DACB] rounded-lg p-3.5 hover:border-[#C9A24B] transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B6472] leading-tight">
                {c.label}
              </span>
              <span className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${iconBg[c.accent]}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-lg font-bold text-[#0B1F3A] tabular-nums">
              {c.value}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
