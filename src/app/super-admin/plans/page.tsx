"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/lib/services/adminService";
import { SubscriptionPlan } from "@/lib/types";
import { generateId } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";

export default function SuperAdminPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);

  const load = async () => {
    const res = await adminService.getPlatformOverview();
    setPlans(res.plans);
  };

  useEffect(() => {
    adminService.getPlatformOverview().then((res) => setPlans(res.plans));
  }, []);

  const openNew = () => {
    setEditing({
      id: generateId("plan"),
      tier: "ENTERPRISE",
      name: "Custom Tier",
      monthlyPriceInr: 2999,
      annualPriceInr: 29990,
      description: "Custom plan limits",
      limits: {
        maxUsers: 50,
        maxInvoicesPerMonth: 15000,
        maxCustomers: 25000,
        maxProducts: 15000,
        maxStorageMb: 10240,
        maxWhatsappMessages: 25000,
      },
      features: {
        whatsappAutomation: true,
        loyaltyProgram: true,
        advancedReports: true,
        customBranding: true,
        multiBranch: true,
        apiAccess: true,
      },
      isActive: true,
      createdAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await adminService.savePlan(editing);
    toast.success(`Saved ${editing.name} plan (enforced live in tenant apps)`);
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscription Plans & Limits"
        subtitle="Configure pricing, usage quotas, and feature flags enforced in tenant apps"
        actions={<Button size="sm" onClick={openNew}><Plus className="w-3.5 h-3.5" /> Add Plan</Button>}
      />

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <Badge tone="gold">{p.tier}</Badge>
                  <h3 className="text-lg font-bold text-[#0B1F3A] mt-1.5">{p.name}</h3>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setEditing(JSON.parse(JSON.stringify(p)))}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </div>
              <p className="text-2xl font-bold text-[#0B1F3A]">
                ₹{p.monthlyPriceInr.toLocaleString("en-IN")}
                <span className="text-xs font-normal text-[#5B6472]">/mo</span>
              </p>
              <p className="text-xs text-[#5B6472]">{p.description}</p>
              <div className="pt-2 border-t border-[#EFE9DC] text-xs space-y-1 text-[#475569]">
                <p>Users: <strong>{p.limits.maxUsers}</strong></p>
                <p>Products: <strong>{p.limits.maxProducts}</strong></p>
                <p>Customers: <strong>{p.limits.maxCustomers}</strong></p>
                <p>Invoices/mo: <strong>{p.limits.maxInvoicesPerMonth}</strong></p>
                <p>WhatsApp msgs: <strong>{p.limits.maxWhatsappMessages}</strong></p>
                <p>WhatsApp Automation: <strong>{p.features.whatsappAutomation ? "Yes" : "No"}</strong></p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Configure Plan & Limits" maxWidth="max-w-xl">
        {editing && (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Plan Name" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              <Input label="Monthly Price (₹)" type="number" value={editing.monthlyPriceInr} onChange={(e) => setEditing({ ...editing, monthlyPriceInr: Number(e.target.value) })} />
              <Input label="Max Users" type="number" value={editing.limits.maxUsers} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxUsers: Number(e.target.value) } })} />
              <Input label="Max Products" type="number" value={editing.limits.maxProducts} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxProducts: Number(e.target.value) } })} />
              <Input label="Max Customers" type="number" value={editing.limits.maxCustomers} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxCustomers: Number(e.target.value) } })} />
              <Input label="Max Invoices / Month" type="number" value={editing.limits.maxInvoicesPerMonth} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxInvoicesPerMonth: Number(e.target.value) } })} />
              <Input label="Max WhatsApp Msgs" type="number" value={editing.limits.maxWhatsappMessages} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxWhatsappMessages: Number(e.target.value) } })} />
              <Input label="Max Storage (MB)" type="number" value={editing.limits.maxStorageMb} onChange={(e) => setEditing({ ...editing, limits: { ...editing.limits, maxStorageMb: Number(e.target.value) } })} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.features.whatsappAutomation}
                onChange={(e) => setEditing({ ...editing, features: { ...editing.features, whatsappAutomation: e.target.checked } })}
              />
              Enable WhatsApp Campaigns & Automations
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save Plan</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
