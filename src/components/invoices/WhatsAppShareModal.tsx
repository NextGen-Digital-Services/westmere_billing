"use client";

import React, { useEffect, useState } from "react";
import { FileText, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { whatsappService, renderTemplateVariables } from "@/lib/services/whatsappService";
import { customerService } from "@/lib/services/customerService";
import { Customer, Invoice, WhatsAppMessage, WhatsAppTemplate } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function WhatsAppShareModal({
  open,
  onClose,
  invoice,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
}) {
  const { company } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [templateId, setTemplateId] = useState("");
  const [phone, setPhone] = useState(invoice.customerMobile);
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState<WhatsAppMessage | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([
      customerService.getById(invoice.customerId),
      whatsappService.listTemplates(),
    ]).then(([c, tpls]) => {
      if (!active) return;
      setCustomer(c);
      if (c) setPhone(c.whatsappNumber || c.mobile);
      const approved = tpls.filter((t) => t.approvalStatus === "Approved");
      setTemplates(approved);
      const invTpl = approved.find((t) => t.name === "Invoice PDF") ?? approved[0];
      if (invTpl) setTemplateId(invTpl.id);
    });
    return () => { active = false; };
  }, [open, invoice.customerId]);

  const handleClose = () => {
    setSentMsg(null);
    onClose();
  };

  const selectedTpl = templates.find((t) => t.id === templateId);
  const previewText = selectedTpl
    ? renderTemplateVariables(selectedTpl.body, {
        customer_name: invoice.customerName,
        company_name: company?.name || "",
        invoice_number: invoice.invoiceNumber,
        invoice_amount: formatINR(invoice.grandTotal),
        pending_amount: formatINR(invoice.pendingAmount),
        loyalty_points: invoice.loyaltyPointsEarned,
      })
    : "";

  const handleSend = async () => {
    if (!selectedTpl) return;
    setSending(true);
    try {
      const msg = await whatsappService.sendDocument({
        customerId: invoice.customerId,
        toPhone: phone,
        templateId: selectedTpl.id,
        invoiceId: invoice.id,
        attachmentName: `${invoice.invoiceNumber}.pdf`,
        variables: {
          invoice_number: invoice.invoiceNumber,
          invoice_amount: formatINR(invoice.grandTotal),
          pending_amount: formatINR(invoice.pendingAmount),
          loyalty_points: invoice.loyaltyPointsEarned,
        },
      });
      setSentMsg(msg);
      toast.success("WhatsApp invoice sent (Demo simulation)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Share Invoice on WhatsApp" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="p-2.5 rounded bg-[#F7F0DE] border border-[#E4CE96] text-xs text-[#8A6719]">
          Demo Mode — connects to Meta WhatsApp Cloud API in Settings → WhatsApp API.
        </div>

        {customer && !customer.whatsappOptIn && (
          <div className="p-2.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            This customer has opted out of WhatsApp messages. Enable opt-in on their profile to send.
          </div>
        )}

        <Input label="Recipient WhatsApp Number" value={phone} onChange={(e) => setPhone(e.target.value)} />

        <Select label="Approved Template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.category})</option>)}
        </Select>

        <div className="p-3 rounded-md border border-[#E2DACB] bg-[#FCFBF8] space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
            <FileText className="w-4 h-4 text-[#C9A24B]" />
            Attachment: {invoice.invoiceNumber}.pdf
          </div>
          <p className="text-xs text-[#475569] whitespace-pre-wrap leading-relaxed">{previewText}</p>
        </div>

        {sentMsg && (
          <div className="p-3 rounded border border-[#BBF7D0] bg-[#ECFDF3] text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#166534] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Message Dispatched
              </span>
              <Badge tone="success">{sentMsg.status}</Badge>
            </div>
            <p className="font-mono text-[11px] text-[#475569]">ID: {sentMsg.externalMessageId}</p>
            <p className="text-[11px] text-[#475569]">Status progresses automatically in WhatsApp History (Sent → Delivered → Read).</p>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>Close</Button>
          <Button onClick={handleSend} disabled={sending || !customer?.whatsappOptIn}>
            <Send className="w-3.5 h-3.5" /> {sending ? "Uploading PDF & Sending..." : "Send on WhatsApp"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
