"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { couponService } from "@/lib/services/couponService";
import { productService } from "@/lib/services/productService";
import { customerService } from "@/lib/services/customerService";
import { CouponType, CustomerGroup, Product, ProductCategory } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const COUPON_TYPES: { value: CouponType; label: string }[] = [
  { value: "percentage", label: "Percentage Discount (%)" },
  { value: "flat", label: "Flat Amount Off (₹)" },
  { value: "free_shipping", label: "Free Shipping" },
  { value: "bogo", label: "Buy 1 Get 1 Free (BOGO)" },
  { value: "buy_x_get_y", label: "Buy X Get Y Free" },
  { value: "first_purchase", label: "First Purchase Only" },
  { value: "category_discount", label: "Category Specific Discount" },
  { value: "product_discount", label: "Product Specific Discount" },
  { value: "tiered_spend", label: "Tiered Spend Discount" },
  { value: "cashback_points", label: "Bonus Loyalty Points Cashback" },
];

export default function CreateCouponPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [groups, setGroups] = useState<CustomerGroup[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    return {
      name: "",
      code: "",
      description: "",
      type: "percentage" as CouponType,
      value: 10,
      buyQuantity: 2,
      getQuantity: 1,
      tierThreshold: 5000,
      minPurchase: 999,
      maxDiscount: 500,
      startDate: today,
      expiryDate: nextMonth,
      totalLimit: 200,
      perCustomerLimit: 1,
      applicableCategoryIds: [] as string[],
      applicableProductIds: [] as string[],
      applicableGroupIds: [] as string[],
    };
  });

  useEffect(() => {
    Promise.all([
      productService.listCategories(),
      productService.list(),
      customerService.listGroups(),
    ]).then(([c, p, g]) => {
      setCategories(c);
      setProducts(p);
      setGroups(g);
    });
  }, []);

  const autoGenerateCode = () => {
    setForm((f) => ({
      ...f,
      code: `SAVE${Math.floor(100 + Math.random() * 899)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await couponService.create({ ...form, status: "active" });
      toast.success(`Coupon ${form.code.toUpperCase()} created!`);
      router.push("/app/coupons");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create coupon");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Create Coupon / Offer" subtitle="Supports all 10 promotional rule engines with product, category & group scoping" />

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Campaign / Offer Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Monsoon Privilege 15%" />
              <div className="flex gap-2 items-end">
                <Input label="Coupon Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="MONSOON15" />
                <Button type="button" variant="outline" onClick={autoGenerateCode}><Sparkles className="w-3.5 h-3.5" /> Auto</Button>
              </div>
              <Select label="Coupon Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CouponType })}>
                {COUPON_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
              <Input label={form.type === "flat" ? "Flat Discount (₹)" : form.type === "cashback_points" ? "Bonus Points" : "Discount Value (%)"} type="number" min={0} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
              <Input label="Minimum Purchase (₹)" type="number" min={0} value={form.minPurchase} onChange={(e) => setForm({ ...form, minPurchase: Number(e.target.value) })} />
              <Input label="Max Discount Cap (₹)" type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} />
              <Input label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
              <Input label="Total Usage Limit" type="number" min={1} value={form.totalLimit} onChange={(e) => setForm({ ...form, totalLimit: Number(e.target.value) })} />
              <Input label="Per-Customer Limit" type="number" min={1} value={form.perCustomerLimit} onChange={(e) => setForm({ ...form, perCustomerLimit: Number(e.target.value) })} />
            </div>

            {form.type === "buy_x_get_y" && (
              <div className="grid grid-cols-2 gap-3">
                <Input label="Buy Quantity (X)" type="number" min={1} value={form.buyQuantity} onChange={(e) => setForm({ ...form, buyQuantity: Number(e.target.value) })} />
                <Input label="Get Free Quantity (Y)" type="number" min={1} value={form.getQuantity} onChange={(e) => setForm({ ...form, getQuantity: Number(e.target.value) })} />
              </div>
            )}

            {form.type === "tiered_spend" && (
              <Input label="Tier Threshold Spend (₹)" type="number" min={0} value={form.tierThreshold} onChange={(e) => setForm({ ...form, tierThreshold: Number(e.target.value) })} />
            )}

            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="border border-[#E2DACB] rounded p-2.5 max-h-36 overflow-y-auto space-y-1">
                <p className="font-semibold text-[#0B1F3A]">Restrict Categories</p>
                {categories.map((c) => (
                  <label key={c.id} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={form.applicableCategoryIds.includes(c.id)} onChange={(e) => setForm({ ...form, applicableCategoryIds: e.target.checked ? [...form.applicableCategoryIds, c.id] : form.applicableCategoryIds.filter((id) => id !== c.id) })} />
                    <span className="truncate">{c.name}</span>
                  </label>
                ))}
              </div>
              <div className="border border-[#E2DACB] rounded p-2.5 max-h-36 overflow-y-auto space-y-1">
                <p className="font-semibold text-[#0B1F3A]">Restrict Customer Groups</p>
                {groups.map((g) => (
                  <label key={g.id} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={form.applicableGroupIds.includes(g.id)} onChange={(e) => setForm({ ...form, applicableGroupIds: e.target.checked ? [...form.applicableGroupIds, g.id] : form.applicableGroupIds.filter((id) => id !== g.id) })} />
                    <span className="truncate">{g.name}</span>
                  </label>
                ))}
              </div>
              <div className="border border-[#E2DACB] rounded p-2.5 max-h-36 overflow-y-auto space-y-1">
                <p className="font-semibold text-[#0B1F3A]">Restrict Products</p>
                {products.slice(0, 15).map((p) => (
                  <label key={p.id} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={form.applicableProductIds.includes(p.id)} onChange={(e) => setForm({ ...form, applicableProductIds: e.target.checked ? [...form.applicableProductIds, p.id] : form.applicableProductIds.filter((id) => id !== p.id) })} />
                    <span className="truncate">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.push("/app/coupons")}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Create Coupon"}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
