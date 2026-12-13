"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MessageSquare } from "lucide-react";
import { whatsappService } from "@/lib/services/whatsappService";
import { WhatsAppMessage } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function WhatsAppHistoryPage() {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    whatsappService.listMessages().then(setMessages).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.customerName.toLowerCase().includes(q) ||
        m.externalMessageId.toLowerCase().includes(q) ||
        m.templateName.toLowerCase().includes(q)
      );
    });
  }, [messages, search, statusFilter]);

  const columns: ColumnDef<WhatsAppMessage>[] = [
    { key: "date", header: "Sent At", render: (m) => <span className="text-xs text-[#5B6472]">{m.sentAt.slice(0, 16).replace("T", " ")}</span> },
    { key: "cust", header: "Recipient", render: (m) => <div><p className="font-semibold text-[#0B1F3A]">{m.customerName}</p><p className="text-xs text-[#5B6472]">{m.toPhone}</p></div> },
    { key: "tpl", header: "Template", render: (m) => <span className="text-xs font-medium">{m.templateName}</span> },
    { key: "id", header: "Meta Message ID", render: (m) => <span className="font-mono text-[11px] text-[#475569]">{m.externalMessageId}</span> },
    {
      key: "status",
      header: "Status",
      render: (m) => (
        <div>
          <Badge tone={m.status === "Failed" ? "danger" : m.status === "Read" ? "success" : "gold"}>{m.status}</Badge>
          {m.errorReason && <p className="text-[11px] text-[#B91C1C] mt-0.5">{m.errorReason}</p>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="WhatsApp Message History" subtitle="Demo Mode — simulated Meta Cloud API delivery & read receipts" />
      {loading ? (
        <div className="bg-white border border-[#E2DACB] rounded-lg"><TableSkeleton /></div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(m) => m.id}
          searchPlaceholder="Search recipient, message ID or template..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 px-3 rounded border border-[#D4CAB7] bg-white text-xs">
              <option value="ALL">All Statuses</option>
              {["Sent", "Delivered", "Read", "Queued", "Failed"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          }
          emptyState={<EmptyState icon={MessageSquare} title="No WhatsApp messages logged" description="Send an invoice on WhatsApp or run a campaign to see logs here." />}
        />
      )}
    </div>
  );
}
