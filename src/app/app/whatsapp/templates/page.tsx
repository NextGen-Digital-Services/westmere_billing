"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { renderTemplateVariables, whatsappService } from "@/lib/services/whatsappService";
import { useAuth } from "@/lib/hooks/useAuth";
import { WhatsAppTemplate } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const VARS = [
  "{{customer_name}}",
  "{{company_name}}",
  "{{invoice_number}}",
  "{{invoice_amount}}",
  "{{pending_amount}}",
  "{{loyalty_points}}",
  "{{coupon_code}}",
];

export default function WhatsAppTemplatesPage() {
  const { company } = useAuth();
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<"utility" | "marketing">("utility");
  const [body, setBody] = useState("Hello {{customer_name}}, your order at {{company_name}} is confirmed!");

  const load = async () => setTemplates(await whatsappService.listTemplates());
  useEffect(() => {
    whatsappService.listTemplates().then(setTemplates);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await whatsappService.createTemplate({ name, category, body });
    toast.success("Template created (Pending Meta approval)");
    setOpen(false);
    setName("");
    load();
  };

  const submitApproval = async (id: string) => {
    const res = await whatsappService.submitForApproval(id);
    toast[res.approvalStatus === "Approved" ? "success" : "error"](
      res.approvalStatus === "Approved"
        ? `Template "${res.name}" approved!`
        : res.rejectionReason || "Rejected"
    );
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="WhatsApp Message Templates"
        subtitle="Demo Mode — connect Meta WhatsApp Cloud API in Settings → WhatsApp API"
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" /> New Template</Button>}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((t) => (
          <Card key={t.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-[#0B1F3A]">{t.name}</h3>
                  <span className="text-[11px] uppercase text-[#5B6472]">{t.category}</span>
                </div>
                <Badge tone={t.approvalStatus === "Approved" ? "success" : t.approvalStatus === "Rejected" ? "danger" : "warning"}>
                  {t.approvalStatus}
                </Badge>
              </div>
              <p className="text-xs text-[#475569] bg-[#FAF7F0] p-2.5 rounded border border-[#E2DACB]">
                {renderTemplateVariables(t.body, {
                  customer_name: "Aarav Sharma",
                  company_name: company?.name || "Royal Retail Store",
                  invoice_number: "RRS/2026-27/0401",
                  invoice_amount: "₹4,250",
                  pending_amount: "₹0",
                  loyalty_points: 185,
                  coupon_code: "WELCOME100",
                })}
              </p>
              <div className="flex items-center justify-between pt-1">
                {t.approvalStatus !== "Approved" ? (
                  <Button size="sm" variant="gold" onClick={() => submitApproval(t.id)}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Submit for Approval
                  </Button>
                ) : (
                  <span className="text-[11px] text-[#166534] font-medium">Ready for Campaigns & Flows</span>
                )}
                <button
                  type="button"
                  onClick={async () => { await whatsappService.deleteTemplate(t.id); load(); }}
                  className="text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create WhatsApp Template" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Template Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as "utility" | "marketing")}>
            <option value="utility">Utility</option>
            <option value="marketing">Marketing</option>
          </Select>
          <Textarea label="Message Body" rows={4} required value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {VARS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBody((b) => `${b} ${v}`)}
                className="px-2 py-0.5 rounded bg-[#F7F0DE] border border-[#E4CE96] text-[11px] font-mono cursor-pointer"
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Template</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
