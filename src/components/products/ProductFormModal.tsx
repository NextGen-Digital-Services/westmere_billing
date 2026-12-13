"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/lib/services/productService";
import { Product, ProductCategory, ProductVariant } from "@/lib/types";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

function ProductFormInner({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product?: Product | null;
  categories: ProductCategory[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [variants, setVariants] = useState<ProductVariant[]>(() => product?.variants ?? []);
  const [form, setForm] = useState(() =>
    product
      ? {
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          categoryId: product.categoryId,
          brand: product.brand,
          hsnCode: product.hsnCode,
          purchasePrice: product.purchasePrice,
          sellingPrice: product.sellingPrice,
          gstRate: product.gstRate,
          stock: product.stock,
          unit: product.unit,
          lowStockThreshold: product.lowStockThreshold,
          imageUrl: product.imageUrl || "",
          imageBase64: product.imageBase64 || "",
        }
      : {
          name: "",
          sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
          barcode: `890${Math.floor(1000000000 + Math.random() * 8999999999)}`,
          categoryId: categories[0]?.id || "",
          brand: "",
          hsnCode: "6205",
          purchasePrice: 500,
          sellingPrice: 999,
          gstRate: categories[0]?.gstRateDefault ?? 12,
          stock: 25,
          unit: "pcs",
          lowStockThreshold: 8,
          imageUrl: "",
          imageBase64: "",
        }
  );

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, imageBase64: String(reader.result || "") }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (product) {
        await productService.update(product.id, { ...form, variants });
        toast.success("Product updated");
      } else {
        await productService.create({ ...form, variants });
        toast.success("Product created");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Product Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Select label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="SKU" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} />
        <Input label="Barcode" required value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
        <Input label="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
        <Input label="HSN Code" value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} />
        <Input label="Purchase Price (₹)" type="number" min={0} value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })} />
        <Input label="Selling Price (₹)" type="number" min={0} value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} />
        <Select label="GST Rate (%)" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}>
          {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}% GST</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Stock" type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
          <Input label="Low Alert" type="number" min={0} value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })} />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 p-3 rounded border border-dashed border-[#D4CAB7] bg-[#FCFBF8]">
        <div className="flex items-center gap-3">
          {(form.imageBase64 || form.imageUrl) ? (
            <img src={form.imageBase64 || form.imageUrl} alt="Preview" className="w-12 h-12 rounded object-cover border" />
          ) : (
            <div className="w-12 h-12 rounded bg-[#F5F1E8] flex items-center justify-center"><Upload className="w-4 h-4 text-[#5B6472]" /></div>
          )}
          <div className="text-xs"><p className="font-semibold text-[#0B1F3A]">Product Image</p><p className="text-[#5B6472]">Upload custom photo</p></div>
        </div>
        <label className="px-3 py-1.5 rounded border border-[#D4CAB7] bg-white text-xs font-semibold cursor-pointer">
          Upload <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-[#475569]">Variants</span>
          <Button type="button" size="sm" variant="outline" onClick={() => setVariants((v) => [...v, { id: `v_${Date.now()}`, name: "Navy / M", sku: `${form.sku}-M`, barcode: `${form.barcode}1`, stock: 10, sellingPriceDelta: 0 }])}>
            <Plus className="w-3.5 h-3.5" /> Add Variant
          </Button>
        </div>
        {variants.map((v, idx) => (
          <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
            <input value={v.name} onChange={(e) => { const n = [...variants]; n[idx].name = e.target.value; setVariants(n); }} className="col-span-4 h-8 px-2 border rounded text-xs" />
            <input value={v.sku} onChange={(e) => { const n = [...variants]; n[idx].sku = e.target.value; setVariants(n); }} className="col-span-4 h-8 px-2 border rounded text-xs" />
            <input type="number" value={v.stock} onChange={(e) => { const n = [...variants]; n[idx].stock = Number(e.target.value); setVariants(n); }} className="col-span-3 h-8 px-2 border rounded text-xs" />
            <button type="button" onClick={() => setVariants(variants.filter((_, i) => i !== idx))} className="col-span-1 text-[#B91C1C] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE9DC]">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : product ? "Save Changes" : "Create Product"}</Button>
      </div>
    </form>
  );
}

export function ProductFormModal({
  open,
  onClose,
  product,
  categories,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
  categories: ProductCategory[];
  onSaved: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={product ? "Edit Product" : "Add New Product"} maxWidth="max-w-2xl">
      {open && <ProductFormInner key={product?.id ?? "new"} product={product} categories={categories} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}
