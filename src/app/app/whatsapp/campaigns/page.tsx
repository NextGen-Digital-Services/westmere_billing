"use client";

import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { whatsappService } from "@/lib/services/whatsappService";
import { customerService, evaluateSegmentMatch } from "@/lib/services/customerService";
import { Campaign, Customer, CustomerGroup, CustomerSegment, WhatsAppTemplate } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function WhatsAppCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [groups, setGroups] = useState<CustomerGroup[]>([]);
  const [segments, setSegments] = useState<CustomerSegment[]>([]);

  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [audienceType, setAudienceType] = useState<"all" | "group" | "segment" | "category">("category");
  const [audienceValue, setAudienceValue] = useState("VIP");
  const [couponCode, setCouponCode] = useState("WELCOME100");
  const [scheduledAt, setScheduledAt] = useState("");
  const [sending, setSending] = useState(false);

  const load = async () => {
    const [camps, tpls, custs, grps, segs] = await Promise.all([
      whatsappService.listCampaigns(),
      whatsappService.listTemplates(),
      customerService.list(),
      customerService.listGroups(),
      customerService.listSegments(),
    ]);
    setCampaigns(camps);
    const approved = tpls.filter((t) => t.approvalStatus === "Approved");
    setTemplates(approved);
    if (approved.length && !templateId) setTemplateId(approved[0].id);
    setCustomers(custs);
    setGroups(grps);
    setSegments(segs);
  };

  useEffect(() => {
    Promise.all([
      whatsappService.listCampaigns(),
      whatsappService.listTemplates(),
      customerService.list(),
      customerService.listGroups(),
      customerService.listSegments(),
    ]).then(([camps, tpls, custs, grps, segs]) => {
      setCampaigns(camps);
      const approved = tpls.filter((t) => t.approvalStatus === "Approved");
      setTemplates(approved);
      if (approved.length) setTemplateId((prev) => prev || approved[0].id);
      setCustomers(custs);
      setGroups(grps);
      setSegments(segs);
    });
  }, []);

  const resolveAudienceIds = (): string[] => {
    if (audienceType === "all") return customers.map((c) => c.id);
    if (audienceType === "category") return customers.filter((c) => c.category === audienceValue).map((c) => c.id);
    if (audienceType === "group") return groups.find((g) => g.id === audienceValue)?.memberIds ?? [];
    if (audienceType === "segment") {
      const seg = segments.find((s) => s.id === audienceValue);
      return seg ? customers.filter((c) => evaluateSegmentMatch(c, seg.rules, seg.matchType)).map((c) => c.id) : [];
    }
    return [];
  };

  const targetIds = resolveAudienceIds();

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetIds.length) { toast.error("Selected audience has 0 customers."); return; }
    setSending(true);
    try {
      await whatsappService.createCampaign({
        name,
        templateId,
        audienceType,
        audienceValue,
        customerIds: targetIds,
        couponCode,
        scheduledAt: scheduledAt || undefined,
      });
      toast.success(scheduledAt ? "Campaign scheduled!" : "Campaign dispatched!");
      setName("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to launch");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="WhatsApp Broadcast Campaigns" subtitle="Demo Mode — segmented broadcasts respecting per-customer WhatsApp opt-in" />

      <div className="grid lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>Create Campaign</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleLaunch} className="space-y-3">
              <Input label="Campaign Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Year-End VIP Preview" />
              <Select label="Approved Template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
              <Select label="Audience Source" value={audienceType} onChange={(e) => {
                const v = e.target.value as "all" | "group" | "segment" | "category";
                setAudienceType(v);
                if (v === "category") setAudienceValue("VIP");
                if (v === "group" && groups[0]) setAudienceValue(groups[0].id);
                if (v === "segment" && segments[0]) setAudienceValue(segments[0].id);
              }}>
                <option value="category">Customer Category</option>
                <option value="group">Customer Group</option>
                <option value="segment">Dynamic Segment</option>
                <option value="all">All Customers</option>
              </Select>

              {audienceType === "category" && (
                <Select label="Category" value={audienceValue} onChange={(e) => setAudienceValue(e.target.value)}>
                  {["VIP", "Premium", "Regular", "High Value", "New", "Inactive"].map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              )}
              {audienceType === "group" && (
                <Select label="Group" value={audienceValue} onChange={(e) => setAudienceValue(e.target.value)}>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </Select>
              )}
              {audienceType === "segment" && (
                <Select label="Segment" value={audienceValue} onChange={(e) => setAudienceValue(e.target.value)}>
                  {segments.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              )}

              <Input label="Coupon Variable ({{coupon_code}})" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
              <Input label="Schedule For Later (Optional)" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
              <p className="text-xs text-[#5B6472]">Target audience size: <strong>{targetIds.length} customers</strong></p>
              <Button type="submit" variant="gold" className="w-full" disabled={sending}>
                <Send className="w-3.5 h-3.5" /> {sending ? "Dispatching..." : scheduledAt ? "Schedule Campaign" : "Send Now"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-3">
          {campaigns.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-[#0B1F3A]">{c.name}</h3>
                    <p className="text-xs text-[#5B6472]">Template: {c.templateName} • {c.createdAt.slice(0, 10)}</p>
                  </div>
                  <Badge tone={c.status === "completed" ? "success" : "gold"}>{c.status}</Badge>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center bg-[#FAF7F0] p-2.5 rounded border border-[#E2DACB] text-xs">
                  <div><p className="text-[#5B6472]">Targets</p><p className="font-bold text-[#0B1F3A]">{c.totalRecipients}</p></div>
                  <div><p className="text-[#5B6472]">Delivered</p><p className="font-bold text-[#166534]">{c.deliveredCount}</p></div>
                  <div><p className="text-[#5B6472]">Read</p><p className="font-bold text-[#0B1F3A]">{c.readCount}</p></div>
                  <div><p className="text-[#5B6472]">Failed/Opt-out</p><p className="font-bold text-[#B91C1C]">{c.failedCount}</p></div>
                </div>
                <div className="max-h-28 overflow-y-auto divide-y divide-[#EFE9DC] text-xs">
                  {c.recipients.slice(0, 6).map((r) => (
                    <div key={r.customerId} className="py-1.5 flex justify-between">
                      <span>{r.customerName} ({r.phone})</span>
                      <Badge tone={r.status === "Failed" ? "danger" : "success"}>{r.status}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
