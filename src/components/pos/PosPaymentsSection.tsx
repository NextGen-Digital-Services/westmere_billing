"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { PaymentMethod } from "@/lib/types";
import { SplitPaymentInput } from "@/lib/services/invoiceService";
import { formatINR } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";

const METHODS: PaymentMethod[] = [
  "UPI",
  "Cash",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "Cheque",
  "Other",
];

export function PosPaymentsSection({
  grandTotal,
  payments,
  onChangePayments,
  notes,
  onChangeNotes,
  submitting,
  onSubmit,
}: {
  grandTotal: number;
  payments: SplitPaymentInput[];
  onChangePayments: (p: SplitPaymentInput[]) => void;
  notes: string;
  onChangeNotes: (n: string) => void;
  submitting: boolean;
  onSubmit: (asDraft: boolean) => void;
}) {
  const paidTotal = payments.reduce((s, p) => s + (p.amount || 0), 0);
  const pending = Math.max(0, grandTotal - paidTotal);

  return (
    <>
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[#0B1F3A]">Payments (Split / Partial)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                onChangePayments([{ method: payments[0]?.method || "UPI", amount: grandTotal }])
              }
              className="text-[#8A6719] font-semibold hover:underline cursor-pointer"
            >
              Full Amount
            </button>
            <button
              type="button"
              onClick={() => onChangePayments([...payments, { method: "Cash", amount: 0 }])}
              className="text-[#0B1F3A] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Split
            </button>
          </div>
        </div>
        {payments.map((p, idx) => (
          <div key={idx} className="flex gap-1.5 items-center">
            <select
              value={p.method}
              onChange={(e) => {
                const next = [...payments];
                next[idx].method = e.target.value as PaymentMethod;
                onChangePayments(next);
              }}
              className="h-8 px-2 border border-[#D4CAB7] rounded text-xs"
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={p.amount}
              onChange={(e) => {
                const next = [...payments];
                next[idx].amount = Math.max(0, Number(e.target.value) || 0);
                onChangePayments(next);
              }}
              className="flex-1 h-8 px-2 border border-[#D4CAB7] rounded text-xs text-right"
            />
            {payments.length > 1 && (
              <button
                type="button"
                onClick={() => onChangePayments(payments.filter((_, i) => i !== idx))}
                className="text-[#B91C1C] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
        <div className="flex justify-between font-semibold text-xs pt-1">
          <span>Paid: {formatINR(paidTotal)}</span>
          <span className={pending > 0 ? "text-[#B45309]" : "text-[#166534]"}>
            Pending: {formatINR(pending)}
          </span>
        </div>
      </div>

      <input
        value={notes}
        onChange={(e) => onChangeNotes(e.target.value)}
        placeholder="Invoice notes (optional)..."
        className="w-full h-8 px-2.5 border border-[#D4CAB7] rounded text-xs"
      />

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button variant="outline" disabled={submitting} onClick={() => onSubmit(true)}>
          Save Draft
        </Button>
        <Button variant="gold" disabled={submitting} onClick={() => onSubmit(false)}>
          {submitting ? "Processing..." : "Complete Bill (F9)"}
        </Button>
      </div>
    </>
  );
}
