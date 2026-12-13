"use client";

import React, { useEffect, useState } from "react";
import { Eye, Lock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/lib/services/adminService";
import { Company, DataAccessRequest, Subscription, SubscriptionPlan } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Snapshot = Awaited<ReturnType<typeof adminService.getAuditedCompanySnapshot>>;

export default function SuperAdminCompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [accessRequests, setAccessRequests] = useState<DataAccessRequest[]>([]);

  const [accessTarget, setAccessTarget] = useState<Company | null>(null);
  const [reason, setReason] = useState("");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [planTarget, setPlanTarget] = useState<Company | null>(null);
  const [planId, setPlanId] = useState("");
  const [trialExtendDays, setTrialExtendDays] = useState(14);

  const load = async () => {
    const res = await adminService.getPlatformOverview();
    setCompanies(res.companies);
    setSubs(res.subscriptions);
    setPlans(res.plans);
    setAccessRequests(res.accessRequests);
    if (res.plans.length && !planId) setPlanId(res.plans[0].id);
  };

  useEffect(() => {
    adminService.getPlatformOverview().then((res) => {
      setCompanies(res.companies);
      setSubs(res.subscriptions);
      setPlans(res.plans);
      setAccessRequests(res.accessRequests);
      if (res.plans.length) setPlanId((prev) => prev || res.plans[0].id);
    });
  }, []);

  const handleStatus = async (c: Company, status: Company["status"]) => {
    await adminService.setCompanyStatus(c.id, status);
    toast.success(`${c.name} marked ${status}`);
    load();
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessTarget) return;
    try {
      await adminService.requestCompanyDataAccess(accessTarget.id, reason);
      const snap = await adminService.getAuditedCompanySnapshot(accessTarget.id);
      setSnapshot(snap);
      setAccessTarget(null);
      setReason("");
      toast.success("Audited 30-min access window granted");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const activeGrants = accessRequests.filter(
    (r) => r.status === "active" && r.expiresAt > new Date().toISOString()
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Companies & Privacy Governance"
        subtitle="Manage tenant lifecycle, plans, and audited privacy access requests"
      />

      {activeGrants.map((g) => (
        <div key={g.id} className="p-3.5 rounded-lg bg-[#FEF7EC] border border-[#B45309] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 font-semibold text-[#B45309]">
            <ShieldAlert className="w-4 h-4" />
            AUDITED ACCESS ACTIVE for {g.companyName} — Reason: &ldquo;{g.reason}&rdquo; (Expires {g.expiresAt.slice(11, 16)} UTC)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={async () => setSnapshot(await adminService.getAuditedCompanySnapshot(g.companyId))}
            >
              View Snapshot
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => { await adminService.revokeDataAccess(g.id); setSnapshot(null); load(); }}
            >
              Revoke Access
            </Button>
          </div>
        </div>
      ))}

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Company</th>
                <th className="px-4 py-2.5">Owner</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Storage</th>
                <th className="px-4 py-2.5 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {companies.map((c) => {
                const sub = subs.find((s) => s.companyId === c.id);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">{c.name}</p>
                      <p className="text-[#5B6472]">{c.city}, {c.state}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{c.ownerName}</p>
                      <p className="text-[#5B6472]">{c.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="gold">{sub?.tier || "STARTER"}</Badge>
                      <p className="text-[10px] text-[#5B6472] mt-0.5">Ends {sub?.endDate}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={c.status === "active" ? "success" : c.status === "trial" ? "gold" : "danger"}>
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{c.storageUsedMb} MB</td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => { setPlanTarget(c); if (sub) setPlanId(sub.planId); }}>
                        Plan / Trial
                      </Button>
                      {c.status === "suspended" ? (
                        <Button size="sm" onClick={() => handleStatus(c, "active")}>Activate</Button>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => handleStatus(c, "suspended")}>Suspend</Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setAccessTarget(c)} title="Requires audited Access Request">
                        <Lock className="w-3.5 h-3.5 mr-1" /> Inspect Data
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal open={Boolean(accessTarget)} onClose={() => setAccessTarget(null)} title={`Privacy Access Request — ${accessTarget?.name}`}>
        <form onSubmit={handleRequestAccess} className="space-y-3.5">
          <div className="p-3 rounded bg-[#FEF7EC] border border-[#FDE68A] text-xs text-[#B45309]">
            Super Admin cannot view tenant financial data by default. Submitting this form logs a permanent audit entry and opens a 30-minute read window.
          </div>
          <Input label="Mandatory Audit Reason" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Customer requested GST reconciliation check (Ticket #102)" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAccessTarget(null)}>Cancel</Button>
            <Button type="submit"><Eye className="w-3.5 h-3.5" /> Request Audited Access</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(snapshot)} onClose={() => setSnapshot(null)} title={`Audited Tenant Snapshot — ${snapshot?.grant.companyName}`}>
        {snapshot && (
          <div className="space-y-3 text-xs">
            <p className="text-[#5B6472]">Audit ID: <span className="font-mono">{snapshot.grant.id}</span></p>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded bg-[#FAF7F0] border"><p>Customers</p><p className="text-lg font-bold text-[#0B1F3A]">{snapshot.customerCount}</p></div>
              <div className="p-3 rounded bg-[#FAF7F0] border"><p>Invoices</p><p className="text-lg font-bold text-[#0B1F3A]">{snapshot.invoiceCount}</p></div>
              <div className="p-3 rounded bg-[#FAF7F0] border"><p>Total Sales</p><p className="text-lg font-bold text-[#166534]">{formatINR(snapshot.totalSales, false)}</p></div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(planTarget)} onClose={() => setPlanTarget(null)} title={`Manage Plan & Trial — ${planTarget?.name}`}>
        <div className="space-y-3">
          <Select label="Subscription Plan" value={planId} onChange={(e) => setPlanId(e.target.value)}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.monthlyPriceInr}/mo)</option>)}
          </Select>
          <Input label="Set Expiry / Extend Trial (Days)" type="number" min={1} value={trialExtendDays} onChange={(e) => setTrialExtendDays(Number(e.target.value))} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPlanTarget(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!planTarget) return;
                await adminService.changeCompanyPlan(planTarget.id, planId, trialExtendDays);
                toast.success("Plan & validity updated");
                setPlanTarget(null);
                load();
              }}
            >
              Save Plan
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
