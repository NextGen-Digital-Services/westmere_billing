"use client";

import React from "react";
import { InvoiceCalcResult } from "@/lib/utils/gst";
import { INDIAN_STATES, formatINR } from "@/lib/utils/format";
import { SplitPaymentInput } from "@/lib/services/invoiceService";
import { Button } from "@/components/ui/button";
import { PosPaymentsSection } from "./PosPaymentsSection";

export function PosCheckoutPanel({
  calc,
  placeOfSupplyState,
  onChangePlaceOfSupply,
  canGiveDiscount,
  invoiceDiscountType,
  invoiceDiscountValue,
  onChangeInvoiceDiscount,
  shippingCharges,
  additionalCharges,
  onChangeCharges,
  couponInput,
  onChangeCouponInput,
  appliedCouponCode,
  couponDiscount,
  couponError,
  onApplyCoupon,
  onClearCoupon,
  availablePoints,
  loyaltyPoints,
  loyaltyDiscount,
  loyaltyError,
  onChangeLoyaltyPoints,
  payments,
  onChangePayments,
  dueDate,
  onChangeDueDate,
  notes,
  onChangeNotes,
  submitting,
  onSubmit,
}: {
  calc: InvoiceCalcResult;
  placeOfSupplyState: string;
  onChangePlaceOfSupply: (s: string) => void;
  canGiveDiscount: boolean;
  invoiceDiscountType: "percentage" | "fixed";
  invoiceDiscountValue: number;
  onChangeInvoiceDiscount: (type: "percentage" | "fixed", val: number) => void;
  shippingCharges: number;
  additionalCharges: number;
  onChangeCharges: (shipping: number, additional: number) => void;
  couponInput: string;
  onChangeCouponInput: (v: string) => void;
  appliedCouponCode: string | null;
  couponDiscount: number;
  couponError: string | null;
  onApplyCoupon: () => void;
  onClearCoupon: () => void;
  availablePoints: number;
  loyaltyPoints: number;
  loyaltyDiscount: number;
  loyaltyError: string | null;
  onChangeLoyaltyPoints: (pts: number) => void;
  payments: SplitPaymentInput[];
  onChangePayments: (p: SplitPaymentInput[]) => void;
  dueDate: string;
  onChangeDueDate: (d: string) => void;
  notes: string;
  onChangeNotes: (n: string) => void;
  submitting: boolean;
  onSubmit: (asDraft: boolean) => void;
}) {
  return (
    <div className="bg-white border border-[#E2DACB] rounded-lg p-4 space-y-4">
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div>
          <label className="block font-semibold text-[#475569] mb-1">Place of Supply</label>
          <select value={placeOfSupplyState} onChange={(e) => onChangePlaceOfSupply(e.target.value)} className="w-full h-8 px-2 border border-[#D4CAB7] rounded">
            {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#475569] mb-1">Due Date</label>
          <input type="date" value={dueDate} onChange={(e) => onChangeDueDate(e.target.value)} className="w-full h-8 px-2 border border-[#D4CAB7] rounded" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <label className="block font-semibold text-[#475569] mb-1">Bill Discount</label>
          <div className="flex">
            <select disabled={!canGiveDiscount} value={invoiceDiscountType} onChange={(e) => onChangeInvoiceDiscount(e.target.value as "percentage" | "fixed", invoiceDiscountValue)} className="h-8 px-1 border border-[#D4CAB7] rounded-l bg-[#F8F5EE]">
              <option value="fixed">₹</option>
              <option value="percentage">%</option>
            </select>
            <input type="number" min={0} disabled={!canGiveDiscount} value={invoiceDiscountValue} onChange={(e) => onChangeInvoiceDiscount(invoiceDiscountType, Math.max(0, Number(e.target.value) || 0))} className="w-full h-8 px-2 border border-l-0 border-[#D4CAB7] rounded-r disabled:bg-[#F5F1E8]" />
          </div>
        </div>
        <div>
          <label className="block font-semibold text-[#475569] mb-1">Shipping (₹)</label>
          <input type="number" min={0} value={shippingCharges} onChange={(e) => onChangeCharges(Math.max(0, Number(e.target.value) || 0), additionalCharges)} className="w-full h-8 px-2 border border-[#D4CAB7] rounded" />
        </div>
        <div>
          <label className="block font-semibold text-[#475569] mb-1">Extra Fee (₹)</label>
          <input type="number" min={0} value={additionalCharges} onChange={(e) => onChangeCharges(shippingCharges, Math.max(0, Number(e.target.value) || 0))} className="w-full h-8 px-2 border border-[#D4CAB7] rounded" />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex gap-1.5">
          <input value={couponInput} onChange={(e) => onChangeCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code (e.g. WELCOME100)" className="flex-1 h-8 px-2.5 border border-[#D4CAB7] rounded text-xs font-mono" />
          {appliedCouponCode ? <Button size="sm" variant="outline" onClick={onClearCoupon}>Remove</Button> : <Button size="sm" variant="gold" onClick={onApplyCoupon}>Apply</Button>}
        </div>
        {appliedCouponCode && <p className="text-[11px] text-[#166534] font-medium">Applied {appliedCouponCode}: -{formatINR(couponDiscount)}</p>}
        {couponError && <p className="text-[11px] text-[#B91C1C]">{couponError}</p>}
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[#475569]">Redeem Loyalty (Avail: {availablePoints} pts)</span>
          <button type="button" onClick={() => onChangeLoyaltyPoints(availablePoints)} className="text-[#8A6719] font-semibold hover:underline cursor-pointer">Use Max</button>
        </div>
        <input type="number" min={0} max={availablePoints} value={loyaltyPoints} onChange={(e) => onChangeLoyaltyPoints(Math.max(0, Number(e.target.value) || 0))} className="w-full h-8 px-2.5 border border-[#D4CAB7] rounded text-xs" />
        {loyaltyError && <p className="text-[11px] text-[#B91C1C]">{loyaltyError}</p>}
      </div>

      <div className="bg-[#FAF7F0] border border-[#E2DACB] rounded-md p-3 space-y-1.5 text-xs">
        <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(calc.subtotal)}</span></div>
        <div className="flex justify-between text-[#166534]"><span>Discounts + Coupon + Loyalty</span><span>-{formatINR(calc.itemDiscountTotal + calc.invoiceDiscountAmount + couponDiscount + loyaltyDiscount)}</span></div>
        <div className="flex justify-between"><span>Taxable Value</span><span>{formatINR(calc.taxableTotal)}</span></div>
        {calc.isInterState ? (
          <div className="flex justify-between"><span>IGST (Inter-State)</span><span>{formatINR(calc.igstTotal)}</span></div>
        ) : (
          <>
            <div className="flex justify-between"><span>CGST (Intra-State)</span><span>{formatINR(calc.cgstTotal)}</span></div>
            <div className="flex justify-between"><span>SGST (Intra-State)</span><span>{formatINR(calc.sgstTotal)}</span></div>
          </>
        )}
        <div className="pt-2 border-t border-[#D4CAB7] flex justify-between text-base font-bold text-[#0B1F3A]">
          <span>Grand Total</span><span>{formatINR(calc.grandTotal)}</span>
        </div>
      </div>

      <PosPaymentsSection
        grandTotal={calc.grandTotal}
        payments={payments}
        onChangePayments={onChangePayments}
        notes={notes}
        onChangeNotes={onChangeNotes}
        submitting={submitting}
        onSubmit={onSubmit}
      />
    </div>
  );
}
