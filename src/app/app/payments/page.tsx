"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Wallet } from "lucide-react";
import { invoiceService } from "@/lib/services/invoiceService";
import { Payment } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { exportToCSV, exportToExcel } from "@/lib/utils/export";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");

  useEffect(() => {
    invoiceService.listPayments().then(setPayments).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== "ALL" && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        (p.reference || "").toLowerCase().includes(q)
      );
    });
  }, [payments, search, methodFilter]);

  const handleExport = (kind: "csv" | "xlsx") => {
    const headers = ["Date", "Invoice #", "Customer", "Method", "Reference", "Amount", "Status"];
    const rows = filtered.map((p) => [
      p.paymentDate.slice(0, 10), p.invoiceNumber, p.customerName, p.method, p.reference || "-", p.amount, p.status,
    ]);
    if (kind === "csv") exportToCSV("payments.csv", headers, rows);
    else exportToExcel("payments.xlsx", "Payments", headers, rows);
  };

  const columns: ColumnDef<Payment>[] = [
    { key: "date", header: "Date", sortable: true, sortValue: (p) => p.paymentDate, render: (p) => <span className="text-xs text-[#5B6472]">{p.paymentDate.slice(0, 10)}</span> },
    { key: "inv", header: "Invoice #", render: (p) => <Link href={`/app/invoices/${p.invoiceId}`} className="font-semibold text-[#0B1F3A] hover:underline">{p.invoiceNumber}</Link> },
    { key: "cust", header: "Customer", render: (p) => p.customerName },
    { key: "method", header: "Method", render: (p) => <Badge tone="neutral">{p.method}</Badge> },
    { key: "amt", header: "Amount", sortable: true, sortValue: (p) => p.amount, render: (p) => <span className="font-semibold tabular-nums">{formatINR(p.amount)}</span> },
    { key: "status", header: "Status", render: (p) => <Badge tone={p.status === "completed" ? "success" : "danger"}>{p.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments Ledger"
        subtitle="All payment receipts, split tenders, and reversed/refunded entries"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => handleExport("csv")}><Download className="w-3.5 h-3.5" /> CSV</Button>
            <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}><Download className="w-3.5 h-3.5" /> Excel</Button>
          </>
        }
      />

      {loading ? (
        <div className="bg-white border border-[#E2DACB] rounded-lg"><TableSkeleton /></div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(p) => p.id}
          searchPlaceholder="Search invoice #, customer or UTR..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="h-9 px-3 rounded border border-[#D4CAB7] bg-white text-xs">
              <option value="ALL">All Methods</option>
              {["UPI", "Cash", "Credit Card", "Debit Card", "Bank Transfer", "Cheque"].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          }
          emptyState={<EmptyState icon={Wallet} title="No payments found" description="Payments collected from POS or invoices appear here." />}
        />
      )}
    </div>
  );
}
