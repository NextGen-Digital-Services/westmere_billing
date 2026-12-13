"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Award } from "lucide-react";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { LoyaltyTransaction } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function LoyaltyTransactionsPage() {
  const [txs, setTxs] = useState<LoyaltyTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  useEffect(() => {
    loyaltyService.listTransactions().then(setTxs).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txs.filter((t) => {
      if (typeFilter !== "ALL" && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.customerName.toLowerCase().includes(q) ||
        t.reason.toLowerCase().includes(q) ||
        (t.invoiceNumber || "").toLowerCase().includes(q)
      );
    });
  }, [txs, search, typeFilter]);

  const columns: ColumnDef<LoyaltyTransaction>[] = [
    { key: "date", header: "Date", sortable: true, sortValue: (t) => t.createdAt, render: (t) => <span className="text-xs text-[#5B6472]">{t.createdAt.slice(0, 10)}</span> },
    { key: "cust", header: "Customer", render: (t) => <span className="font-semibold text-[#0B1F3A]">{t.customerName}</span> },
    { key: "type", header: "Type", render: (t) => <Badge tone={t.pointsDelta >= 0 ? "success" : "warning"}>{t.type}</Badge> },
    {
      key: "delta",
      header: "Points",
      render: (t) => (
        <span className={`font-bold tabular-nums ${t.pointsDelta >= 0 ? "text-[#166534]" : "text-[#B91C1C]"}`}>
          {t.pointsDelta > 0 ? `+${t.pointsDelta}` : t.pointsDelta}
        </span>
      ),
    },
    { key: "bal", header: "Running Balance", render: (t) => <span className="font-semibold tabular-nums">{t.runningBalance}</span> },
    { key: "reason", header: "Reason / Ref", render: (t) => <span className="text-xs text-[#475569]">{t.reason}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Loyalty Points Ledger" subtitle="Immutable audit history of earned, redeemed, expired, and reversed points" />
      {loading ? (
        <div className="bg-white border border-[#E2DACB] rounded-lg"><TableSkeleton /></div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(t) => t.id}
          searchPlaceholder="Search customer, invoice # or reason..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-9 px-3 rounded border border-[#D4CAB7] bg-white text-xs">
              <option value="ALL">All Types</option>
              {["earn", "redeem", "bonus", "manual_add", "manual_deduct", "reversal", "expiry"].map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          }
          emptyState={<EmptyState icon={Award} title="No loyalty transactions" description="Transactions appear automatically when bills are completed." />}
        />
      )}
    </div>
  );
}
