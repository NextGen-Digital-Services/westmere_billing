"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, Pencil, Plus, QrCode, Trash2, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { Customer } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { exportToCSV, exportToExcel } from "@/lib/utils/export";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/modal";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";

export default function CustomersPage() {
  const { can } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setCustomers(await customerService.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    customerService.list().then(setCustomers).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (catFilter !== "ALL" && c.category !== catFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });
  }, [customers, search, catFilter]);

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = String(reader.result || "");
      const lines = text.split(/\r?\n/).filter(Boolean).slice(1);
      const rows = lines.map((line) => {
        const [name, mobile, email, city, state] = line.split(",").map((s) => s?.trim());
        return { name, mobile, email, city, state };
      });
      const res = await customerService.importCustomersCsv(rows);
      toast.success(`Imported ${res.imported} customers (${res.skipped} skipped)`);
      load();
    };
    reader.readAsText(file);
  };

  const handleExport = (type: "csv" | "xlsx") => {
    const headers = ["Code", "Name", "Mobile", "City", "State", "Category", "Invoices", "Total Spent", "Pending"];
    const rows = filtered.map((c) => [
      c.customerCode, c.name, c.mobile, c.city, c.state, c.category, c.totalInvoices, c.totalSpent, c.pendingAmount,
    ]);
    if (type === "csv") exportToCSV("customers.csv", headers, rows);
    else exportToExcel("customers.xlsx", "Customers", headers, rows);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await customerService.deleteOrDeactivate(deleteTarget.id);
    toast.success(
      res.mode === "deactivated"
        ? "Customer deactivated (has invoice history)"
        : "Customer deleted"
    );
    setDeleteTarget(null);
    load();
  };

  const columns: ColumnDef<Customer>[] = [
    {
      key: "name",
      header: "Customer",
      sortable: true,
      sortValue: (c) => c.name,
      render: (c) => (
        <div>
          <Link href={`/app/customers/${c.id}`} className="font-semibold text-[#0B1F3A] hover:underline">
            {c.name}
          </Link>
          <p className="text-xs text-[#5B6472]">{c.customerCode} • {c.mobile}</p>
        </div>
      ),
    },
    {
      key: "city",
      header: "Location",
      render: (c) => <span className="text-xs text-[#475569]">{c.city}, {c.state}</span>,
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      sortValue: (c) => c.category,
      render: (c) => (
        <Badge tone={c.category === "Premium" || c.category === "VIP" ? "gold" : c.category === "Inactive" ? "danger" : "neutral"}>
          {c.category}
        </Badge>
      ),
    },
    {
      key: "spent",
      header: "Total Spent",
      sortable: true,
      sortValue: (c) => c.totalSpent,
      render: (c) => <span className="font-semibold tabular-nums">{formatINR(c.totalSpent, false)}</span>,
    },
    {
      key: "pending",
      header: "Pending",
      render: (c) => (
        <span className={c.pendingAmount > 0 ? "text-[#B45309] font-semibold" : "text-[#64748B]"}>
          {formatINR(c.pendingAmount, false)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Link href={`/app/customers/${c.id}`}>
            <Button size="icon" variant="ghost" title="View profile"><Eye className="w-3.5 h-3.5" /></Button>
          </Link>
          {can("customers", "edit") && (
            <Button size="icon" variant="ghost" onClick={() => { setEditing(c); setModalOpen(true); }} title="Edit">
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          )}
          {can("customers", "delete") && (
            <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(c)} title="Delete">
              <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers CRM"
        subtitle="Manage customer profiles, loyalty tiers, QR passes, and WhatsApp consent"
        actions={
          <>
            <Link href="/app/customers/scan">
              <Button variant="outline" size="sm"><QrCode className="w-3.5 h-3.5" /> Scan QR</Button>
            </Link>
            {can("customers", "export") && (
              <>
                <Button variant="outline" size="sm" onClick={() => handleExport("csv")}><Download className="w-3.5 h-3.5" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}><Download className="w-3.5 h-3.5" /> Excel</Button>
              </>
            )}
            {can("customers", "create") && (
              <>
                <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#D4CAB7] bg-white text-xs font-medium text-[#0B1F3A] hover:bg-[#F5F1E8] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import CSV
                  <input type="file" accept=".csv" className="hidden" onChange={handleImportCsv} />
                </label>
                <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>
                  <Plus className="w-3.5 h-3.5" /> Add Customer
                </Button>
              </>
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
          keyExtractor={(c) => c.id}
          searchPlaceholder="Search name, mobile, code or city..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="h-9 px-3 rounded-md border border-[#D4CAB7] bg-white text-xs font-medium"
            >
              <option value="ALL">All Categories</option>
              {["New", "Regular", "VIP", "Premium", "High Value", "Inactive"].map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          }
          emptyState={
            <EmptyState
              icon={Users}
              title="No customers found"
              description="Add your first customer to start tracking loyalty points and invoices."
              action={can("customers", "create") ? <Button onClick={() => setModalOpen(true)}>Add Customer</Button> : undefined}
            />
          }
        />
      )}

      <CustomerFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={editing}
        onSaved={() => load()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        danger
        title="Remove Customer"
        message={`Are you sure you want to remove ${deleteTarget?.name}? Customers with existing invoices will be deactivated instead of deleted to preserve accounting records.`}
        confirmLabel="Confirm"
      />
    </div>
  );
}
