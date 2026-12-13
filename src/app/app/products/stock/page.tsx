"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/lib/services/productService";
import { Product, StockMovement, StockMovementType, Supplier } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function StockManagementPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState<StockMovementType>("purchase_in");
  const [quantity, setQuantity] = useState(10);
  const [supplierId, setSupplierId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [p, m, s] = await Promise.all([
      productService.list(),
      productService.listStockMovements(),
      productService.listSuppliers(),
    ]);
    setProducts(p);
    setMovements(m);
    setSuppliers(s);
    if (p.length && !productId) setProductId(p[0].id);
  };

  useEffect(() => {
    Promise.all([
      productService.list(),
      productService.listStockMovements(),
      productService.listSuppliers(),
    ]).then(([p, m, s]) => {
      setProducts(p);
      setMovements(m);
      setSuppliers(s);
      if (p.length) setProductId((prev) => prev || p[0].id);
    });
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !reason.trim()) {
      toast.error("Select product and provide a reason.");
      return;
    }
    setSaving(true);
    try {
      await productService.adjustStock({
        productId,
        type,
        quantity,
        reason,
        supplierId: type === "purchase_in" ? supplierId || undefined : undefined,
      });
      toast.success("Stock updated and ledger recorded");
      setReason("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock Management & Ledger"
        subtitle="Record Stock In, Stock Out, supplier deliveries, and inspect full movement history"
      />

      <div className="grid lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>Stock Adjustment / Purchase In</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleAdjust} className="space-y-3">
              <Select label="Product" value={productId} onChange={(e) => setProductId(e.target.value)}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Movement Type" value={type} onChange={(e) => setType(e.target.value as StockMovementType)}>
                  <option value="purchase_in">Purchase Stock In</option>
                  <option value="adjustment_in">Adjustment (+)</option>
                  <option value="adjustment_out">Adjustment (-)</option>
                </Select>
                <Input label="Quantity" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
              </div>
              {type === "purchase_in" && (
                <Select label="Supplier (Optional)" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">-- Direct Purchase --</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              )}
              <Input label="Reason / Reference" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="PO #412 restock or damaged stock write-off" />
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Updating..." : "Record Stock Movement"}</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Low Stock Alerts ({lowStock.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 max-h-80 overflow-y-auto divide-y divide-[#EFE9DC]">
            {lowStock.map((p) => (
              <div key={p.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">{p.name}</p>
                  <p className="text-xs text-[#5B6472]">{p.sku} • Threshold: {p.lowStockThreshold}</p>
                </div>
                <Badge tone="danger">{p.stock} {p.unit} left</Badge>
              </div>
            ))}
            {lowStock.length === 0 && <p className="p-5 text-sm text-[#5B6472]">All products are well stocked.</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Stock Movement History</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DACB] bg-[#F8F5EE] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Delta</th>
                <th className="px-4 py-2.5">Balance</th>
                <th className="px-4 py-2.5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {movements.slice(0, 40).map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 text-xs text-[#5B6472]">{m.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-2.5 font-medium text-[#0B1F3A]">{m.productName}</td>
                  <td className="px-4 py-2.5"><Badge tone="neutral">{m.type}</Badge></td>
                  <td className="px-4 py-2.5 font-semibold">
                    <span className={`inline-flex items-center gap-1 ${m.quantityDelta >= 0 ? "text-[#166534]" : "text-[#B91C1C]"}`}>
                      {m.quantityDelta >= 0 ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                      {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{m.newStock}</td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
