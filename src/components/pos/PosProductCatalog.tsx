"use client";

import React, { useMemo, useState } from "react";
import { Barcode, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Product } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";

export function PosProductCatalog({
  products,
  onAddProduct,
}: {
  products: Product[];
  onAddProduct: (product: Product) => void;
}) {
  const [search, setSearch] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.isActive)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [products, search]);

  const handleBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const match = products.find(
      (p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase()
    );
    if (!match) {
      toast.error(`No product found with barcode/SKU "${code}"`);
      return;
    }
    onAddProduct(match);
    setBarcodeInput("");
    toast.success(`Scanned: ${match.name}`);
  };

  return (
    <div className="bg-white border border-[#E2DACB] rounded-lg p-4 space-y-3">
      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, SKU or category..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D4CAB7] text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A24B]"
          />
        </div>

        <form onSubmit={handleBarcodeScan} className="relative flex gap-1.5">
          <div className="relative flex-1">
            <Barcode className="w-4 h-4 text-[#C9A24B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan barcode & press Enter..."
              className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D4CAB7] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C9A24B]"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-3 rounded-md bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
          >
            Scan
          </button>
        </form>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
        {filtered.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={p.stock <= 0}
            onClick={() => onAddProduct(p)}
            className="text-left p-2.5 rounded-md border border-[#E2DACB] hover:border-[#C9A24B] hover:bg-[#FAF7F0] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex flex-col justify-between gap-2 cursor-pointer"
          >
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-1">
                <span className="text-[10px] font-mono text-[#5B6472]">{p.sku}</span>
                <Badge tone={p.stock <= p.lowStockThreshold ? "warning" : "neutral"}>
                  {p.stock}
                </Badge>
              </div>
              <p className="text-xs font-semibold text-[#0B1F3A] line-clamp-2 leading-snug">
                {p.name}
              </p>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[#F0EAE0]">
              <span className="text-xs font-bold text-[#0B1F3A]">
                {formatINR(p.sellingPrice, false)}
              </span>
              <span className="w-5 h-5 rounded bg-[#F7F0DE] text-[#0B1F3A] flex items-center justify-center">
                <Plus className="w-3 h-3" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
