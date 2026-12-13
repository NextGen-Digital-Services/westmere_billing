"use client";

import Link from "next/link";
import { Customer, Invoice, Payment } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function DashboardTables({
  topProducts,
  recentInvoices,
  recentTransactions,
  recentCustomers,
}: {
  topProducts: { productId: string; name: string; sku: string; qty: number; revenue: number }[];
  recentInvoices: Invoice[];
  recentTransactions: Payment[];
  recentCustomers: Customer[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Top Selling Products</CardTitle>
          <Link href="/app/products" className="text-xs font-semibold text-[#8A6719] hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-[#EFE9DC]">
            {topProducts.length === 0 ? (
              <p className="p-5 text-xs text-[#5B6472]">No product sales in selected range.</p>
            ) : (
              topProducts.map((p) => (
                <div key={p.productId} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#0B1F3A] truncate">{p.name}</p>
                    <p className="text-xs text-[#5B6472]">{p.sku} • {p.qty} sold</p>
                  </div>
                  <span className="font-semibold text-[#0B1F3A] tabular-nums">
                    {formatINR(p.revenue, false)}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Invoices</CardTitle>
          <Link href="/app/invoices" className="text-xs font-semibold text-[#8A6719] hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-[#EFE9DC]">
            {recentInvoices.length === 0 ? (
              <p className="p-5 text-xs text-[#5B6472]">No invoices in selected range.</p>
            ) : (
              recentInvoices.map((inv) => (
                <Link
                  key={inv.id}
                  href={`/app/invoices/${inv.id}`}
                  className="px-5 py-3 flex items-center justify-between text-sm hover:bg-[#FAF7F0]"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#0B1F3A]">{inv.invoiceNumber}</p>
                    <p className="text-xs text-[#5B6472] truncate">
                      {inv.customerName} • {inv.invoiceDate.slice(0, 10)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#0B1F3A] tabular-nums">
                      {formatINR(inv.grandTotal, false)}
                    </p>
                    <Badge
                      tone={
                        inv.status === "Paid"
                          ? "success"
                          : inv.status === "Overdue" || inv.status === "Cancelled"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <Link href="/app/payments" className="text-xs font-semibold text-[#8A6719] hover:underline">
            View ledger →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-[#EFE9DC]">
            {recentTransactions.length === 0 ? (
              <p className="p-5 text-xs text-[#5B6472]">No payment receipts in range.</p>
            ) : (
              recentTransactions.map((p) => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#0B1F3A]">{p.customerName}</p>
                    <p className="text-xs text-[#5B6472]">
                      {p.invoiceNumber} • {p.method}
                    </p>
                  </div>
                  <span className="font-semibold text-[#166534] tabular-nums">
                    +{formatINR(p.amount, false)}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Customers</CardTitle>
          <Link href="/app/customers" className="text-xs font-semibold text-[#8A6719] hover:underline">
            All customers →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-[#EFE9DC]">
            {recentCustomers.length === 0 ? (
              <p className="p-5 text-xs text-[#5B6472]">No customers yet.</p>
            ) : (
              recentCustomers.map((c) => (
                <Link
                  key={c.id}
                  href={`/app/customers/${c.id}`}
                  className="px-5 py-3 flex items-center justify-between text-sm hover:bg-[#FAF7F0]"
                >
                  <div>
                    <p className="font-medium text-[#0B1F3A]">{c.name}</p>
                    <p className="text-xs text-[#5B6472]">
                      {c.mobile} • {c.city}
                    </p>
                  </div>
                  <Badge tone="gold">{c.category}</Badge>
                </Link>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
