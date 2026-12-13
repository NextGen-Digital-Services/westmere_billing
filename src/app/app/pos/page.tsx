"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { productService } from "@/lib/services/productService";
import { couponService } from "@/lib/services/couponService";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { invoiceService, SplitPaymentInput } from "@/lib/services/invoiceService";
import { useAuth } from "@/lib/hooks/useAuth";
import { Coupon, Customer, LoyaltyAccount, Product } from "@/lib/types";
import { calculateInvoiceTotals, InvoiceLineInput } from "@/lib/utils/gst";
import { validateLoyaltyRedemption } from "@/lib/utils/loyalty";
import { formatINR, generateId } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { PosProductCatalog } from "@/components/pos/PosProductCatalog";
import { PosCustomerBar } from "@/components/pos/PosCustomerBar";
import { PosCartTable } from "@/components/pos/PosCartTable";
import { PosCheckoutPanel } from "@/components/pos/PosCheckoutPanel";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";

export default function PosPage() {
  const router = useRouter();
  const { company, settings, canSpecial } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccount | null>(null);
  const [items, setItems] = useState<InvoiceLineInput[]>([]);
  const [placeOfSupplyState, setPlaceOfSupplyState] = useState(company?.state || "Maharashtra");
  const [invoiceDiscountType, setInvoiceDiscountType] = useState<"percentage" | "fixed">("fixed");
  const [invoiceDiscountValue, setInvoiceDiscountValue] = useState(0);
  const [shippingCharges, setShippingCharges] = useState(0);
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [payments, setPayments] = useState<SplitPaymentInput[]>([{ method: "UPI", amount: 0 }]);
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateId("pos"));
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);

  useEffect(() => {
    Promise.all([customerService.list(), productService.list(), couponService.list()]).then(([c, p, cp]) => {
      setCustomers(c);
      setProducts(p);
      setCoupons(cp.filter((x) => x.status === "active"));
      if (c.length > 0) {
        setSelectedCustomer(c[0]);
        setPlaceOfSupplyState(c[0].state);
        loyaltyService.getAccountByCustomer(c[0].id).then(setLoyaltyAccount);
      }
    });
  }, []);

  const handleSelectCustomer = (c: Customer) => {
    setSelectedCustomer(c);
    setPlaceOfSupplyState(c.state);
    loyaltyService.getAccountByCustomer(c.id).then(setLoyaltyAccount);
  };

  const addProduct = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: Math.min(product.stock, i.quantity + 1) } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          hsnCode: product.hsnCode,
          unit: product.unit,
          quantity: 1,
          unitPrice: product.sellingPrice,
          discountPercent: 0,
          gstRate: product.gstRate,
        },
      ];
    });
  };

  const preLoyaltyCalc = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        companyState: company?.state || "Maharashtra",
        placeOfSupplyState,
        pricesIncludeTax: Boolean(settings?.pricesIncludeTax),
        gstEnabled: settings?.gstEnabled ?? true,
        invoiceDiscountType,
        invoiceDiscountValue,
        couponDiscount,
        loyaltyDiscount: 0,
        shippingCharges,
        additionalCharges,
      }),
    [items, company?.state, placeOfSupplyState, settings, invoiceDiscountType, invoiceDiscountValue, couponDiscount, shippingCharges, additionalCharges]
  );

  const loyaltyCheck = useMemo(() => {
    if (!settings) return { valid: true, discountAmount: 0, maxAllowedPoints: 0 };
    return validateLoyaltyRedemption(loyaltyPoints, loyaltyAccount ?? undefined, preLoyaltyCalc.grandTotal, settings.loyaltyRules);
  }, [loyaltyPoints, loyaltyAccount, preLoyaltyCalc.grandTotal, settings]);

  const calc = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        companyState: company?.state || "Maharashtra",
        placeOfSupplyState,
        pricesIncludeTax: Boolean(settings?.pricesIncludeTax),
        gstEnabled: settings?.gstEnabled ?? true,
        invoiceDiscountType,
        invoiceDiscountValue,
        couponDiscount,
        loyaltyDiscount: loyaltyCheck.valid ? loyaltyCheck.discountAmount : 0,
        shippingCharges,
        additionalCharges,
      }),
    [items, company?.state, placeOfSupplyState, settings, invoiceDiscountType, invoiceDiscountValue, couponDiscount, loyaltyCheck, shippingCharges, additionalCharges]
  );

  const effectivePayments = useMemo(() => {
    if (payments.length === 1) {
      return [{ method: payments[0].method, amount: calc.grandTotal }];
    }
    return payments;
  }, [payments, calc.grandTotal]);

  const applyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponInput(code);
    const res = await couponService.validateForCart({
      code,
      customerId: selectedCustomer?.id,
      cartItems: items.map((l) => ({
        product: products.find((p) => p.id === l.productId)!,
        quantity: l.quantity,
        lineSubtotal: l.unitPrice * l.quantity,
      })),
      subtotal: items.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
      shippingCharges,
    });
    if (!res.valid) {
      setCouponError(res.error || "Invalid coupon");
      setAppliedCouponCode(null);
      setCouponDiscount(0);
    } else {
      setCouponError(null);
      setAppliedCouponCode(code);
      setCouponDiscount(res.discountAmount);
      toast.success(`Coupon ${code} applied!`);
    }
  };

  const handleSubmit = async (asDraft: boolean) => {
    if (!selectedCustomer) { toast.error("Select a customer first."); return; }
    if (items.length === 0) { toast.error("Add at least one product."); return; }
    if (submitting) return;
    setSubmitting(true);
    try {
      const inv = await invoiceService.create({
        idempotencyKey,
        customerId: selectedCustomer.id,
        placeOfSupplyState,
        dueDate,
        items,
        invoiceDiscountType,
        invoiceDiscountValue,
        couponCode: appliedCouponCode || undefined,
        loyaltyPointsToRedeem: loyaltyPoints,
        shippingCharges,
        additionalCharges,
        payments: effectivePayments,
        notes,
        saveAsDraft: asDraft,
      });
      toast.success(`Invoice ${inv.invoiceNumber} ${asDraft ? "saved as draft" : "completed!"}`);
      setIdempotencyKey(generateId("pos"));
      router.push(`/app/invoices/${inv.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create invoice");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F9") {
        e.preventDefault();
        handleSubmit(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Point of Sale & GST Billing" subtitle="Fast two-pane checkout with automatic CGST/SGST/IGST, coupons, loyalty & split payments" />

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-4">
          <PosCustomerBar
            customers={customers}
            selectedCustomer={selectedCustomer}
            loyaltyAccount={loyaltyAccount}
            activeCoupons={coupons}
            onSelectCustomer={handleSelectCustomer}
            onOpenNewCustomer={() => setNewCustomerOpen(true)}
            onApplyCouponQuick={(code) => applyCoupon(code)}
          />
          <PosProductCatalog products={products} onAddProduct={addProduct} />
          <PosCartTable
            items={items}
            canEditPrice={canSpecial("edit_price")}
            canGiveDiscount={canSpecial("give_discount")}
            onUpdateItem={(pid, patch) => setItems((prev) => prev.map((i) => (i.productId === pid ? { ...i, ...patch } : i)))}
            onRemoveItem={(pid) => setItems((prev) => prev.filter((i) => i.productId !== pid))}
          />
        </div>

        <div className="lg:col-span-5">
          <PosCheckoutPanel
            calc={calc}
            placeOfSupplyState={placeOfSupplyState}
            onChangePlaceOfSupply={setPlaceOfSupplyState}
            canGiveDiscount={canSpecial("give_discount")}
            invoiceDiscountType={invoiceDiscountType}
            invoiceDiscountValue={invoiceDiscountValue}
            onChangeInvoiceDiscount={(t, v) => { setInvoiceDiscountType(t); setInvoiceDiscountValue(v); }}
            shippingCharges={shippingCharges}
            additionalCharges={additionalCharges}
            onChangeCharges={(s, a) => { setShippingCharges(s); setAdditionalCharges(a); }}
            couponInput={couponInput}
            onChangeCouponInput={setCouponInput}
            appliedCouponCode={appliedCouponCode}
            couponDiscount={couponDiscount}
            couponError={couponError}
            onApplyCoupon={() => applyCoupon()}
            onClearCoupon={() => { setAppliedCouponCode(null); setCouponDiscount(0); setCouponInput(""); setCouponError(null); }}
            availablePoints={loyaltyAccount?.pointsBalance ?? 0}
            loyaltyPoints={loyaltyPoints}
            loyaltyDiscount={loyaltyCheck.discountAmount}
            loyaltyError={loyaltyCheck.valid ? null : loyaltyCheck.error || null}
            onChangeLoyaltyPoints={setLoyaltyPoints}
            payments={effectivePayments}
            onChangePayments={setPayments}
            dueDate={dueDate}
            onChangeDueDate={setDueDate}
            notes={notes}
            onChangeNotes={setNotes}
            submitting={submitting}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      {/* Mobile sticky summary bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 bg-[#0B1F3A] text-white px-4 py-2.5 flex items-center justify-between z-30">
        <div>
          <p className="text-[11px] text-[#C9A24B]">Grand Total ({items.length} items)</p>
          <p className="text-base font-bold">{formatINR(calc.grandTotal)}</p>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleSubmit(false)}
          className="px-4 py-2 rounded bg-[#C9A24B] text-[#0B1F3A] text-xs font-bold cursor-pointer"
        >
          Complete Bill
        </button>
      </div>

      <CustomerFormModal
        open={newCustomerOpen}
        onClose={() => setNewCustomerOpen(false)}
        onSaved={(saved) => {
          setCustomers((prev) => [saved, ...prev]);
          handleSelectCustomer(saved);
        }}
      />
    </div>
  );
}
