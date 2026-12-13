"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Upload, Wallet } from "lucide-react";
import { toast } from "sonner";
import { expenseService } from "@/lib/services/expenseService";
import { Expense, ExpenseCategory, PaymentMethod } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";

const CATS: ExpenseCategory[] = [
  "Rent & Utilities", "Salaries & Wages", "Inventory Purchase",
  "Marketing & Ads", "Logistics & Shipping", "Software & SaaS",
  "Maintenance & Repairs", "Miscellaneous",
];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: CATS[0],
    vendorName: "",
    amount: 0,
    gstAmount: 0,
    paymentMethod: "Bank Transfer" as PaymentMethod,
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: "",
    attachmentBase64: "",
    attachmentName: "",
  });

  const load = async () => setExpenses(await expenseService.list());
  useEffect(() => {
    expenseService.list().then(setExpenses);
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, attachmentBase64: String(reader.result || ""), attachmentName: file.name }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await expenseService.create(form);
    toast.success("Expense logged");
    setOpen(false);
    load();
  };

  const filtered = expenses.filter((ex) => {
    const q = search.trim().toLowerCase();
    return !q || ex.title.toLowerCase().includes(q) || ex.vendorName.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q);
  });

  const columns: ColumnDef<Expense>[] = [
    { key: "date", header: "Date", sortable: true, sortValue: (e) => e.expenseDate, render: (e) => <span className="text-xs text-[#5B6472]">{e.expenseDate}</span> },
    { key: "title", header: "Expense", render: (e) => <div><p className="font-semibold text-[#0B1F3A]">{e.title}</p><p className="text-xs text-[#5B6472]">{e.vendorName}</p></div> },
    { key: "cat", header: "Category", render: (e) => <Badge tone="neutral">{e.category}</Badge> },
    { key: "amt", header: "Amount", sortable: true, sortValue: (e) => e.amount, render: (e) => <span className="font-semibold tabular-nums">{formatINR(e.amount)}</span> },
    { key: "gst", header: "Input GST", render: (e) => <span className="text-xs tabular-nums">{formatINR(e.gstAmount)}</span> },
    {
      key: "actions",
      header: "",
      render: (e) => (
        <button type="button" onClick={async () => { await expenseService.delete(e.id); toast.success("Expense deleted"); load(); }} className="text-[#B91C1C] cursor-pointer">
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Business Expenses"
        subtitle="Track vendor bills, input GST credits, and cash outflows"
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Expense</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(e) => e.id}
        searchPlaceholder="Search expense title, vendor or category..."
        searchValue={search}
        onSearchChange={setSearch}
        emptyState={<EmptyState icon={Wallet} title="No expenses logged" description="Add store rent, payroll, or vendor bills to compute net profit." />}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Record Business Expense">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input label="Expense Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}>
              {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Input label="Vendor Name" required value={form.vendorName} onChange={(e) => setForm({ ...form, vendorName: e.target.value })} />
            <Input label="Amount (₹)" type="number" min={0} required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
            <Input label="Input GST (₹)" type="number" min={0} value={form.gstAmount} onChange={(e) => setForm({ ...form, gstAmount: Number(e.target.value) })} />
            <Select label="Payment Method" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}>
              {["Bank Transfer", "Cash", "UPI", "Credit Card"].map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
            <Input label="Date" type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#0B1F3A] p-2.5 border border-dashed rounded cursor-pointer">
            <Upload className="w-4 h-4" />
            {form.attachmentName || "Attach Receipt Image / PDF (Optional)"}
            <input type="file" className="hidden" onChange={handleFile} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
