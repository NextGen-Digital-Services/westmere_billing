"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/lib/services/productService";
import { Supplier } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", contactPerson: "", mobile: "", email: "", gstin: "", address: "", city: "Mumbai" });

  const load = async () => setSuppliers(await productService.listSuppliers());
  useEffect(() => {
    productService.listSuppliers().then(setSuppliers);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await productService.createSupplier(form);
    toast.success("Supplier added");
    setOpen(false);
    setForm({ name: "", contactPerson: "", mobile: "", email: "", gstin: "", address: "", city: "Mumbai" });
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers & Purchase History"
        subtitle="Manage wholesale vendors and track stock-in bills"
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Supplier</Button>}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-5 space-y-2.5">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-[#0B1F3A]">{s.name}</h3>
                  <p className="text-xs text-[#5B6472]">{s.contactPerson} • {s.mobile}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => { await productService.deleteSupplier(s.id); toast.success("Supplier removed"); load(); }}
                  className="text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#475569]">{s.address}, {s.city}</p>
              {s.gstin && <p className="text-xs font-mono text-[#0B1F3A]">GSTIN: {s.gstin}</p>}
              <div className="pt-2 border-t border-[#EFE9DC] flex justify-between text-xs">
                <span className="text-[#5B6472]">Total Purchased</span>
                <span className="font-bold text-[#0B1F3A]">{formatINR(s.totalPurchased, false)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Supplier">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input label="Supplier Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Contact Person" required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            <Input label="Mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} />
            <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <Input label="Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
