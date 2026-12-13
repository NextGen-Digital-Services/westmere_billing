"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { invoiceService } from "@/lib/services/invoiceService";
import { Invoice, PaymentMethod } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function RecordPaymentModal({
  open,
  onClose,
  invoice,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState(invoice.pendingAmount);
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await invoiceService.recordPayment({ invoiceId: invoice.id, amount, method, reference });
      toast.success("Payment recorded");
      onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Record Payment — ${invoice.invoiceNumber}`}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <p className="text-xs text-[#5B6472]">Pending Balance: <strong>{formatINR(invoice.pendingAmount)}</strong></p>
        <Input label="Amount (₹)" type="number" step="0.01" max={invoice.pendingAmount} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {["UPI", "Cash", "Bank Transfer", "Credit Card", "Debit Card", "Cheque"].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
        <Input label="Reference / UTR" value={reference} onChange={(e) => setReference(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Record Payment"}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CreditNoteModal({
  open,
  onClose,
  invoice,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("Customer return / exchange");
  const [restock, setRestock] = useState(true);
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>("UPI");
  const [qtys, setQtys] = useState<Record<string, number>>(() =>
    Object.fromEntries(invoice.items.map((it) => [it.productId, it.quantity]))
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await invoiceService.createCreditNote({
        invoiceId: invoice.id,
        reason,
        restockItems: restock,
        refundMethod,
        itemQuantities: Object.entries(qtys).map(([productId, quantity]) => ({ productId, quantity })),
      });
      toast.success("Credit Note issued & balances updated");
      onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Issue Credit Note — ${invoice.invoiceNumber}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input label="Reason for Credit Note / Refund" required value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="space-y-2 border border-[#E2DACB] rounded p-3">
          <p className="text-xs font-semibold text-[#0B1F3A]">Return Quantities:</p>
          {invoice.items.map((it) => (
            <div key={it.id} className="flex items-center justify-between text-xs gap-3">
              <span className="truncate">{it.productName} (Max {it.quantity})</span>
              <input
                type="number"
                min={0}
                max={it.quantity}
                value={qtys[it.productId] ?? 0}
                onChange={(e) => setQtys({ ...qtys, [it.productId]: Math.min(it.quantity, Math.max(0, Number(e.target.value) || 0)) })}
                className="w-16 h-8 px-2 border rounded text-right"
              />
            </div>
          ))}
        </div>
        <Select label="Refund Method" value={refundMethod} onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)}>
          {["UPI", "Cash", "Bank Transfer", "Credit Card"].map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="accent-[#0B1F3A]" />
          Restock returned items back into inventory
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger" disabled={saving}>{saving ? "Issuing..." : "Issue Credit Note"}</Button>
        </div>
      </form>
    </Modal>
  );
}
