"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { invoiceService } from "@/lib/services/invoiceService";
import { expenseService } from "@/lib/services/expenseService";
import { Expense, Invoice } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function FinancialReportsPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    Promise.all([invoiceService.list(), expenseService.list()]).then(([i, e]) => {
      setInvoices(i);
      setExpenses(e);
    });
  }, []);

  const summary = useMemo(() => {
    const active = invoices.filter((i) => i.status !== "Cancelled" && i.status !== "Draft" && i.status !== "Refunded");
    const revenue = active.reduce((s, i) => s + i.grandTotal, 0);
    const cgst = active.reduce((s, i) => s + i.cgstTotal, 0);
    const sgst = active.reduce((s, i) => s + i.sgstTotal, 0);
    const igst = active.reduce((s, i) => s + i.igstTotal, 0);
    const outputGst = cgst + sgst + igst;
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const inputGst = expenses.reduce((s, e) => s + e.gstAmount, 0);

    // Accounts Receivable Ageing
    const refMs = new Date("2026-12-14T23:59:59.000Z").getTime();
    const buckets = { b0_30: 0, b31_60: 0, b61_90: 0, b90Plus: 0 };
    for (const inv of active) {
      if (inv.pendingAmount <= 0) continue;
      const days = Math.max(0, Math.floor((refMs - new Date(inv.dueDate).getTime()) / 86400000));
      if (days <= 30) buckets.b0_30 += inv.pendingAmount;
      else if (days <= 60) buckets.b31_60 += inv.pendingAmount;
      else if (days <= 90) buckets.b61_90 += inv.pendingAmount;
      else buckets.b90Plus += inv.pendingAmount;
    }

    return {
      revenue,
      totalExpenses,
      netProfit: revenue - totalExpenses,
      cgst,
      sgst,
      igst,
      outputGst,
      inputGst,
      netGstPayable: outputGst - inputGst,
      ageing: [
        { bucket: "0-30 Days", amount: buckets.b0_30 },
        { bucket: "31-60 Days", amount: buckets.b31_60 },
        { bucket: "61-90 Days", amount: buckets.b61_90 },
        { bucket: "90+ Days", amount: buckets.b90Plus },
      ],
    };
  }, [invoices, expenses]);

  return (
    <div className="space-y-5">
      <PageHeader title="Financial Reports & Tax Summary" subtitle="Profit & Loss, GST Liability (Output vs Input Credit), and Receivables Ageing" />

      <div className="grid sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Gross Revenue</p><p className="text-2xl font-bold text-[#0B1F3A] mt-1">{formatINR(summary.revenue, false)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Operating Expenses</p><p className="text-2xl font-bold text-[#B45309] mt-1">{formatINR(summary.totalExpenses, false)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Net Profit / Loss</p><p className={`text-2xl font-bold mt-1 ${summary.netProfit >= 0 ? "text-[#166534]" : "text-[#B91C1C]"}`}>{formatINR(summary.netProfit, false)}</p></CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>GST Tax Summary</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between"><span>CGST Collected</span><span className="font-semibold">{formatINR(summary.cgst)}</span></div>
            <div className="flex justify-between"><span>SGST Collected</span><span className="font-semibold">{formatINR(summary.sgst)}</span></div>
            <div className="flex justify-between"><span>IGST Collected</span><span className="font-semibold">{formatINR(summary.igst)}</span></div>
            <div className="flex justify-between pt-2 border-t border-[#EFE9DC]"><span>Total Output GST</span><span className="font-bold">{formatINR(summary.outputGst)}</span></div>
            <div className="flex justify-between text-[#166534]"><span>Less: Input Tax Credit (Expenses)</span><span>-{formatINR(summary.inputGst)}</span></div>
            <div className="flex justify-between pt-2 border-t border-[#D4CAB7] text-base font-bold text-[#0B1F3A]">
              <span>Net GST Payable</span><span>{formatINR(summary.netGstPayable)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Accounts Receivable Ageing</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.ageing}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0), false)} />
                <Bar dataKey="amount" fill="#C9A24B" name="Receivable (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
