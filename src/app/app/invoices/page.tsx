"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, Plus, Receipt } from "lucide-react";
import { invoiceService } from "@/lib/services/invoiceService";
import { Invoice, InvoiceStatus } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { exportToCSV, exportToExcel } from "@/lib/utils/export";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge, BadgeTone } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

const STATUS_TONE: Record<InvoiceStatus, BadgeTone> = {
  Paid: "success",
  "Partially Paid": "gold",
  Unpaid: "warning",
  Overdue: "danger",
  Draft: "neutral",
  Cancelled: "danger",
  Refunded: "neutral",
};

export default function InvoicesPage() {
  const { can } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("status") || "ALL";
    }
    return "ALL";
  });
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    invoiceService
      .list()
      .then(setInvoices)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;
      const d = inv.invoiceDate.slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerMobile.includes(q)
      );
    });
  }, [invoices, search, statusFilter, dateFrom, dateTo]);

  const handleExport = (kind: "csv" | "xlsx") => {
    const headers = ["Invoice #", "Date", "Customer", "Mobile", "Taxable", "GST", "Total", "Paid", "Pending", "Status"];
    const rows = filtered.map((i) => [
      i.invoiceNumber,
      i.invoiceDate.slice(0, 10),
      i.customerName,
      i.customerMobile,
      i.taxableTotal,
      i.cgstTotal + i.sgstTotal + i.igstTotal,
      i.grandTotal,
      i.paidAmount,
      i.pendingAmount,
      i.status,
    ]);
    if (kind === "csv") exportToCSV("invoices.csv", headers, rows);
    else exportToExcel("invoices.xlsx", "Invoices", headers, rows);
  };

  const columns: ColumnDef<Invoice>[] = [
    {
      key: "number",
      header: "Invoice #",
      sortable: true,
      sortValue: (i) => i.invoiceNumber,
      render: (i) => (
        <Link href={`/app/invoices/${i.id}`} className="font-semibold text-[#0B1F3A] hover:underline">
          {i.invoiceNumber}
          <p className="text-[11px] font-normal text-[#5B6472]">{i.invoiceDate.slice(0, 10)}</p>
        </Link>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      sortValue: (i) => i.customerName,
      render: (i) => (
        <div>
          <p className="font-medium text-[#0B1F3A]">{i.customerName}</p>
          <p className="text-xs text-[#5B6472]">{i.customerMobile}</p>
        </div>
      ),
    },
    {
      key: "total",
      header: "Grand Total",
      sortable: true,
      sortValue: (i) => i.grandTotal,
      render: (i) => <span className="font-semibold tabular-nums">{formatINR(i.grandTotal)}</span>,
    },
    {
      key: "pending",
      header: "Pending",
      render: (i) => (
        <span className={i.pendingAmount > 0 ? "text-[#B45309] font-semibold tabular-nums" : "text-[#64748B] tabular-nums"}>
          {formatINR(i.pendingAmount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (i) => <Badge tone={STATUS_TONE[i.status]}>{i.status}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      render: (i) => (
        <Link href={`/app/invoices/${i.id}`}>
          <Button size="sm" variant="outline"><Eye className="w-3.5 h-3.5" /> View</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Invoices"
        subtitle="Track GST invoices, overdue reminders, payments, and credit notes"
        actions={
          <>
            {can("invoices", "export") && (
              <>
                <Button variant="outline" size="sm" onClick={() => handleExport("csv")}><Download className="w-3.5 h-3.5" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}><Download className="w-3.5 h-3.5" /> Excel</Button>
              </>
            )}
            {can("pos", "create") && (
              <Link href="/app/pos"><Button size="sm"><Plus className="w-3.5 h-3.5" /> Create Invoice</Button></Link>
            )}
          </>
        }
      />

      {loading ? (
        <div className="bg-white border border-[#E2DACB] rounded-lg"><TableSkeleton /></div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(i) => i.id}
          searchPlaceholder="Search invoice #, customer or mobile..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-2.5 rounded border border-[#D4CAB7] bg-white text-xs font-medium"
              >
                <option value="ALL">All Statuses</option>
                {["Paid", "Partially Paid", "Unpaid", "Overdue", "Draft", "Cancelled", "Refunded"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-9 px-2 rounded border border-[#D4CAB7] text-xs" />
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-9 px-2 rounded border border-[#D4CAB7] text-xs" />
            </div>
          }
          emptyState={
            <EmptyState
              icon={Receipt}
              title="No invoices match filters"
              description="Adjust your search or create a new GST invoice on the POS screen."
            />
          }
        />
      )}
    </div>
  );
}
