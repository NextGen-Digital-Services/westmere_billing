"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { Customer, CustomerCategory } from "@/lib/types";
import { INDIAN_STATES, isValidGstin } from "@/lib/utils/format";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const CATEGORIES: CustomerCategory[] = ["New", "Regular", "VIP", "Premium", "High Value", "Inactive"];

function CustomerFormInner({
  customer,
  onClose,
  onSaved,
}: {
  customer?: Customer | null;
  onClose: () => void;
  onSaved: (saved: Customer) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() =>
    customer
      ? {
          name: customer.name,
          mobile: customer.mobile,
          whatsappNumber: customer.whatsappNumber,
          whatsappOptIn: customer.whatsappOptIn,
          email: customer.email || "",
          dob: customer.dob || "",
          anniversary: customer.anniversary || "",
          address: customer.address,
          city: customer.city,
          state: customer.state,
          pincode: customer.pincode || "",
          gstin: customer.gstin || "",
          category: customer.category,
          manualCategoryOverride: Boolean(customer.manualCategoryOverride),
        }
      : {
          name: "",
          mobile: "",
          whatsappNumber: "",
          whatsappOptIn: true,
          email: "",
          dob: "",
          anniversary: "",
          address: "",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "",
          gstin: "",
          category: "New" as CustomerCategory,
          manualCategoryOverride: false,
        }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.mobile.trim()) {
      toast.error("Name and mobile number are required.");
      return;
    }
    if (form.gstin && !isValidGstin(form.gstin)) {
      toast.error("Invalid GSTIN format.");
      return;
    }
    setSaving(true);
    try {
      const saved = customer
        ? await customerService.update(customer.id, form)
        : await customerService.create(form);
      toast.success(customer ? "Customer updated" : "Customer added");
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Mobile Number" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
        <Input label="WhatsApp Number" value={form.whatsappNumber} placeholder="Same as mobile if blank" onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} />
        <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Date of Birth" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
        <Input label="Anniversary" type="date" value={form.anniversary} onChange={(e) => setForm({ ...form, anniversary: e.target.value })} />
      </div>
      <Input label="Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street / Locality" />
      <div className="grid sm:grid-cols-3 gap-3">
        <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <Select label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
          {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
        </Select>
        <Input label="GSTIN (Optional)" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} />
      </div>
      <div className="grid sm:grid-cols-2 gap-3 items-center pt-1">
        <Select label="Customer Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory, manualCategoryOverride: true })}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-xs font-medium text-[#0B1F3A] pt-4 cursor-pointer">
          <input type="checkbox" checked={form.whatsappOptIn} onChange={(e) => setForm({ ...form, whatsappOptIn: e.target.checked })} className="w-4 h-4 accent-[#0B1F3A]" />
          WhatsApp Opt-In Consent Granted
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE9DC]">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : customer ? "Save Changes" : "Create Customer"}</Button>
      </div>
    </form>
  );
}

export function CustomerFormModal({
  open,
  onClose,
  customer,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved: (saved: Customer) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={customer ? "Edit Customer" : "Add New Customer"} maxWidth="max-w-xl">
      {open && <CustomerFormInner key={customer?.id ?? "new"} customer={customer} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}
