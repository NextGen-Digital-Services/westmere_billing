"use client";

import React, { useEffect, useState } from "react";
import { Award, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { customerService } from "@/lib/services/customerService";
import { useAuth } from "@/lib/hooks/useAuth";
import { Customer, LoyaltyAccount, LoyaltyRulesConfig } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function LoyaltySettingsPage() {
  const { settings } = useAuth();
  const [rules, setRules] = useState<LoyaltyRulesConfig | null>(() => settings?.loyaltyRules ?? null);
  const [accounts, setAccounts] = useState<LoyaltyAccount[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [adjCustId, setAdjCustId] = useState("");
  const [adjMode, setAdjMode] = useState<"add" | "deduct">("add");
  const [adjPts, setAdjPts] = useState(100);
  const [adjReason, setAdjReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [accs, custs] = await Promise.all([
      loyaltyService.listAccounts(),
      customerService.list(),
    ]);
    setAccounts(accs);
    setCustomers(custs);
    if (custs.length) setAdjCustId((prev) => prev || custs[0].id);
  };

  useEffect(() => {
    Promise.all([loyaltyService.listAccounts(), customerService.list()]).then(
      ([accs, custs]) => {
        setAccounts(accs);
        setCustomers(custs);
        if (custs.length) setAdjCustId((prev) => prev || custs[0].id);
      }
    );
  }, []);

  const totalOutstanding = accounts.reduce((s, a) => s + a.pointsBalance, 0);
  const totalEarned = accounts.reduce((s, a) => s + a.totalEarned, 0);
  const totalRedeemed = accounts.reduce((s, a) => s + a.totalRedeemed, 0);

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rules) return;
    setSaving(true);
    try {
      await loyaltyService.updateSettings(rules);
      toast.success("Loyalty rules updated");
    } finally {
      setSaving(false);
    }
  };

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loyaltyService.manualAdjust({
        customerId: adjCustId,
        mode: adjMode,
        points: adjPts,
        reason: adjReason,
      });
      toast.success("Loyalty points adjusted");
      setAdjReason("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Adjustment failed");
    }
  };

  const handleRunExpiry = async () => {
    const res = await loyaltyService.runExpiryJob();
    toast.success(
      res.pointsExpired > 0
        ? `Expired ${res.pointsExpired} points across ${res.expiredAccounts} accounts`
        : "No aged points eligible for expiry today"
    );
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Loyalty & Rewards Program"
        subtitle="Configure earn/redeem ratios, run expiry jobs, and post manual point adjustments"
        actions={
          <Button size="sm" variant="outline" onClick={handleRunExpiry}>
            <Clock className="w-3.5 h-3.5" /> Run Expiry Now
          </Button>
        }
      />

      <div className="grid sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs uppercase text-[#5B6472] font-semibold">Active Balance Pool</p><p className="text-2xl font-bold text-[#0B1F3A] mt-1">{totalOutstanding.toLocaleString("en-IN")} pts</p></div><Award className="w-7 h-7 text-[#C9A24B]" /></CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs uppercase text-[#5B6472] font-semibold">Lifetime Earned</p><p className="text-2xl font-bold text-[#166534] mt-1">{totalEarned.toLocaleString("en-IN")} pts</p></div><Sparkles className="w-7 h-7 text-[#166534]" /></CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs uppercase text-[#5B6472] font-semibold">Lifetime Redeemed</p><p className="text-2xl font-bold text-[#0B1F3A] mt-1">{totalRedeemed.toLocaleString("en-IN")} pts</p></div><Award className="w-7 h-7 text-[#0B1F3A]" /></CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {rules && (
          <Card className="lg:col-span-7">
            <CardHeader><CardTitle>Earn & Redemption Rules</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleSaveRules} className="space-y-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] cursor-pointer">
                  <input type="checkbox" checked={rules.enabled} onChange={(e) => setRules({ ...rules, enabled: e.target.checked })} className="w-4 h-4 accent-[#0B1F3A]" />
                  Enable Loyalty Program
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input label="₹ Spent per Earn Unit" type="number" min={1} value={rules.earnRupeesPerPoint} onChange={(e) => setRules({ ...rules, earnRupeesPerPoint: Number(e.target.value) })} />
                  <Input label="Points Awarded per Unit" type="number" min={1} value={rules.pointsPerUnitEarn} onChange={(e) => setRules({ ...rules, pointsPerUnitEarn: Number(e.target.value) })} />
                  <Input label="1 Point Value (₹)" type="number" step="0.1" min={0.1} value={rules.pointValueInr} onChange={(e) => setRules({ ...rules, pointValueInr: Number(e.target.value) })} />
                  <Input label="Points Expiry (Days)" type="number" min={1} value={rules.expiryDays} onChange={(e) => setRules({ ...rules, expiryDays: Number(e.target.value) })} />
                  <Input label="Welcome Bonus Points" type="number" min={0} value={rules.welcomeBonusPoints} onChange={(e) => setRules({ ...rules, welcomeBonusPoints: Number(e.target.value) })} />
                  <Input label="Birthday Bonus Points" type="number" min={0} value={rules.birthdayBonusPoints} onChange={(e) => setRules({ ...rules, birthdayBonusPoints: Number(e.target.value) })} />
                  <Input label="Min Redemption Points" type="number" min={0} value={rules.minRedemptionPoints} onChange={(e) => setRules({ ...rules, minRedemptionPoints: Number(e.target.value) })} />
                  <Input label="Max Points / Invoice" type="number" min={0} value={rules.maxRedemptionPointsPerInvoice} onChange={(e) => setRules({ ...rules, maxRedemptionPointsPerInvoice: Number(e.target.value) })} />
                  <Input label="Max Redemption (% of Bill)" type="number" min={1} max={100} value={rules.maxRedemptionPercentOfInvoice} onChange={(e) => setRules({ ...rules, maxRedemptionPercentOfInvoice: Number(e.target.value) })} />
                </div>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Loyalty Rules"}</Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>Manual Add / Deduct Points</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleManualAdjust} className="space-y-3">
              <Select label="Customer" value={adjCustId} onChange={(e) => setAdjCustId(e.target.value)}>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Action" value={adjMode} onChange={(e) => setAdjMode(e.target.value as "add" | "deduct")}>
                  <option value="add">Add Points (+)</option>
                  <option value="deduct">Deduct Points (-)</option>
                </Select>
                <Input label="Points" type="number" min={1} value={adjPts} onChange={(e) => setAdjPts(Number(e.target.value))} />
              </div>
              <Input label="Mandatory Reason" required value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder="Goodwill adjustment / Referral bonus" />
              <Button type="submit" variant="gold" className="w-full">Post Ledger Entry</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
