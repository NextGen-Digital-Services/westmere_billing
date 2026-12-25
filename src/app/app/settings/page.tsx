"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Wifi } from "lucide-react";
import { toast } from "sonner";
import { employeeService } from "@/lib/services/employeeService";
import { authService } from "@/lib/services/authService";
import { whatsappService } from "@/lib/services/whatsappService";
import { useDemoStore } from "@/lib/store/demoStore";
import { useAuth } from "@/lib/hooks/useAuth";
import { Company, CompanySettings } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/modal";
import { InvoiceTaxSettingsTab, ProfileSettingsTab } from "@/components/settings/SettingsForms";

type SettingsTab = "profile" | "invoice" | "whatsapp" | "security" | "subscription";

export default function SettingsPage() {
  const router = useRouter();
  const { company, settings, subscription, plan } = useAuth();
  const plans = useDemoStore((s) => s.subscriptionPlans);
  const productsCount = useDemoStore((s) => s.products.filter((p) => p.companyId === company?.id).length);
  const customersCount = useDemoStore((s) => s.customers.filter((c) => c.companyId === company?.id).length);
  const usersCount = useDemoStore((s) => s.users.filter((u) => u.companyId === company?.id).length);
  const sessions = useDemoStore((s) => s.auth.sessions);
  const resetDemoData = useDemoStore((s) => s.resetDemoData);

  const [tab, setTab] = useState<SettingsTab>("profile");
  const [companyForm, setCompanyForm] = useState<Company | null>(() => (company ? { ...company } : null));
  const [settingsForm, setSettingsForm] = useState<CompanySettings | null>(() => (settings ? { ...settings } : null));
  const [currPw, setCurrPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [resetOpen, setResetOpen] = useState(false);

  if (!companyForm || !settingsForm) return null;

  const saveCompany = async () => {
    await employeeService.updateCompanyProfile(companyForm);
    toast.success("Company profile & branding saved (reflects in UI & PDFs)");
  };

  const saveSettings = async () => {
    await employeeService.updateSettings(settingsForm);
    toast.success("Settings saved");
  };

  const testWa = async () => {
    await employeeService.updateSettings(settingsForm);
    const res = await whatsappService.testConnection();
    toast[res.ok ? "success" : "error"](`${res.message} (${res.latencyMs}ms)`);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.changePassword(currPw, newPw);
      toast.success("Password updated");
      setCurrPw("");
      setNewPw("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Workspace Settings"
        subtitle="Branding, GST invoice config, Meta WhatsApp Cloud API, security & subscription limits"
        actions={
          <Button size="sm" variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white border border-[#E2DACB] p-1.5 rounded-lg">
        {([
          ["profile", "Company & Branding"],
          ["invoice", "Invoice, Tax & Currency"],
          ["whatsapp", "WhatsApp & Email API"],
          ["security", "Security & Sessions"],
          ["subscription", "Subscription & Limits"],
        ] as [SettingsTab, string][]).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
              tab === k ? "bg-[#0B1F3A] text-white" : "text-[#5B6472] hover:text-[#0B1F3A]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          {tab === "profile" && (
            <ProfileSettingsTab companyForm={companyForm} setCompanyForm={setCompanyForm} onSave={saveCompany} />
          )}

          {tab === "invoice" && (
            <InvoiceTaxSettingsTab settingsForm={settingsForm} setSettingsForm={setSettingsForm} onSave={saveSettings} />
          )}

          {tab === "whatsapp" && (
            <div className="space-y-4">
              <div className="p-3 rounded bg-[#F7F0DE] border border-[#E4CE96] text-xs text-[#8A6719] space-y-1">
                <p>
                  <strong>Meta WhatsApp Cloud API Setup:</strong> Real API routes are connected at{" "}
                  <code className="font-mono bg-white/70 px-1 rounded">/api/whatsapp/send</code>,{" "}
                  <code className="font-mono bg-white/70 px-1 rounded">/api/whatsapp/test</code>, and{" "}
                  <code className="font-mono bg-white/70 px-1 rounded">/api/whatsapp/webhook</code>.
                </p>
                <p>
                  Set <code className="font-mono bg-white/70 px-1 rounded">WHATSAPP_ACCESS_TOKEN</code> in{" "}
                  <code className="font-mono bg-white/70 px-1 rounded">.env.local</code> and Vercel Environment Variables to switch from Demo Mode to Live sending.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input label="Phone Number ID" value={settingsForm.whatsappConfig.phoneNumberId} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappConfig: { ...settingsForm.whatsappConfig, phoneNumberId: e.target.value } })} />
                <Input label="Business Account ID (WABA)" value={settingsForm.whatsappConfig.businessAccountId} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappConfig: { ...settingsForm.whatsappConfig, businessAccountId: e.target.value } })} />
                <Input label="Access Token Status (Use .env)" value={settingsForm.whatsappConfig.accessTokenMasked} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappConfig: { ...settingsForm.whatsappConfig, accessTokenMasked: e.target.value } })} />
                <Input label="Webhook Verify Token" value={settingsForm.whatsappConfig.webhookVerifyToken} onChange={(e) => setSettingsForm({ ...settingsForm, whatsappConfig: { ...settingsForm.whatsappConfig, webhookVerifyToken: e.target.value } })} />
                <Input label="Email Sender Name (Simulated)" value={settingsForm.emailConfig.senderName} onChange={(e) => setSettingsForm({ ...settingsForm, emailConfig: { ...settingsForm.emailConfig, senderName: e.target.value } })} />
                <Input label="Email Sender Address" value={settingsForm.emailConfig.senderEmail} onChange={(e) => setSettingsForm({ ...settingsForm, emailConfig: { ...settingsForm.emailConfig, senderEmail: e.target.value } })} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={testWa}><Wifi className="w-3.5 h-3.5" /> Test Connection</Button>
                <Button onClick={saveSettings}>Save API Config</Button>
                <Button variant="gold" onClick={() => router.push("/app/whatsapp/chat")}>Open WhatsApp Chat</Button>
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-6">
              <form onSubmit={handlePasswordChange} className="space-y-3 max-w-sm">
                <h3 className="text-sm font-bold text-[#0B1F3A]">Change Password</h3>
                <Input label="Current Password" type="password" required value={currPw} onChange={(e) => setCurrPw(e.target.value)} />
                <Input label="New Password" type="password" required value={newPw} onChange={(e) => setNewPw(e.target.value)} />
                <Button type="submit" size="sm">Update Password</Button>
              </form>

              <div className="border-t border-[#EFE9DC] pt-4 space-y-2">
                <h3 className="text-sm font-bold text-[#0B1F3A]">Active Sessions</h3>
                {sessions.map((s) => (
                  <div key={s.id} className="p-3 rounded border border-[#E2DACB] flex justify-between text-xs">
                    <span>{s.device} • IP {s.ip}</span>
                    <Badge tone={s.isCurrent ? "success" : "neutral"}>{s.isCurrent ? "Current" : s.startedAt.slice(0, 10)}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "subscription" && plan && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#C9A24B] uppercase font-semibold">Current Plan</p>
                  <h3 className="text-xl font-bold">{plan.name} ({subscription?.billingCycle})</h3>
                  <p className="text-xs text-white/75">Valid until {subscription?.endDate}</p>
                </div>
                <Badge tone="gold">{subscription?.status}</Badge>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded border border-[#E2DACB]">
                  <p className="text-[#5B6472]">Products Used</p>
                  <p className="text-base font-bold text-[#0B1F3A]">{productsCount} / {plan.limits.maxProducts}</p>
                </div>
                <div className="p-3 rounded border border-[#E2DACB]">
                  <p className="text-[#5B6472]">Customers Used</p>
                  <p className="text-base font-bold text-[#0B1F3A]">{customersCount} / {plan.limits.maxCustomers}</p>
                </div>
                <div className="p-3 rounded border border-[#E2DACB]">
                  <p className="text-[#5B6472]">Team Users Used</p>
                  <p className="text-base font-bold text-[#0B1F3A]">{usersCount} / {plan.limits.maxUsers}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {plans.map((p) => (
                  <div key={p.id} className={`p-4 rounded-lg border ${p.id === plan.id ? "border-[#C9A24B] bg-[#FCFBF8]" : "border-[#E2DACB]"} space-y-2`}>
                    <p className="font-bold text-[#0B1F3A]">{p.name}</p>
                    <p className="text-lg font-bold text-[#8A6719]">₹{p.monthlyPriceInr}/mo</p>
                    <p className="text-[11px] text-[#5B6472]">{p.limits.maxProducts} products • {p.limits.maxUsers} users</p>
                    <Button
                      size="sm"
                      variant={p.id === plan.id ? "outline" : "primary"}
                      disabled={p.id === plan.id}
                      className="w-full"
                      onClick={async () => {
                        await employeeService.upgradeSubscription(p.id, "monthly");
                        toast.success(`Switched to ${p.name} plan`);
                      }}
                    >
                      {p.id === plan.id ? "Current Plan" : "Switch Plan"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        danger
        title="Reset Demo Data?"
        message="This restores Royal Retail Store, Urban Threads Boutique, and all 12 platform companies back to the original seeded demo state."
        confirmLabel="Reset Everything"
        onConfirm={() => {
          resetDemoData();
          toast.success("Demo database reset to initial state");
          setResetOpen(false);
          router.push("/login");
        }}
      />
    </div>
  );
}
