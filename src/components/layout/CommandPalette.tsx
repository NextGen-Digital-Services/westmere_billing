"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Package, Search, User, X } from "lucide-react";
import { useDemoStore } from "@/lib/store/demoStore";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { company } = useAuth();
  const [query, setQuery] = useState("");

  const customers = useDemoStore((s) => s.customers);
  const products = useDemoStore((s) => s.products);
  const invoices = useDemoStore((s) => s.invoices);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const results = useMemo(() => {
    if (!company) return { custs: [], prods: [], invs: [] };
    const q = query.trim().toLowerCase();
    const cList = customers.filter((c) => c.companyId === company.id);
    const pList = products.filter((p) => p.companyId === company.id);
    const iList = invoices.filter((i) => i.companyId === company.id);

    if (!q) {
      return {
        custs: cList.slice(0, 3),
        prods: pList.slice(0, 3),
        invs: iList.slice(0, 3),
      };
    }

    return {
      custs: cList
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.mobile.includes(q) ||
            c.customerCode.toLowerCase().includes(q)
        )
        .slice(0, 4),
      prods: pList
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.barcode.includes(q)
        )
        .slice(0, 4),
      invs: iList
        .filter(
          (i) =>
            i.invoiceNumber.toLowerCase().includes(q) ||
            i.customerName.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [company, customers, products, invoices, query]);

  if (!open) return null;

  const go = (href: string) => {
    handleClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-start justify-center pt-20 p-4">
      <div className="w-full max-w-xl bg-white border border-[#D4CAB7] rounded-lg overflow-hidden">
        <div className="flex items-center px-3.5 border-b border-[#EFE9DC]">
          <Search className="w-4 h-4 text-[#64748B]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, products, SKU, barcode, or invoice #..."
            className="w-full h-11 px-3 text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-[#64748B] hover:text-[#0B1F3A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {results.custs.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Customers
              </p>
              {results.custs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => go(`/app/customers/${c.id}`)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#F5F1E8] text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm text-[#0B1F3A]">
                    <User className="w-3.5 h-3.5 text-[#C9A24B]" />
                    {c.name}
                  </span>
                  <span className="text-xs text-[#5B6472]">{c.mobile}</span>
                </button>
              ))}
            </div>
          )}

          {results.prods.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Products
              </p>
              {results.prods.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(`/app/products`)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#F5F1E8] text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm text-[#0B1F3A]">
                    <Package className="w-3.5 h-3.5 text-[#C9A24B]" />
                    {p.name}
                    <span className="text-xs text-[#64748B]">({p.sku})</span>
                  </span>
                  <span className="text-xs font-semibold text-[#0B1F3A]">
                    {formatINR(p.sellingPrice, false)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.invs.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Invoices
              </p>
              {results.invs.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => go(`/app/invoices/${inv.id}`)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#F5F1E8] text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm text-[#0B1F3A]">
                    <FileText className="w-3.5 h-3.5 text-[#C9A24B]" />
                    {inv.invoiceNumber} — {inv.customerName}
                  </span>
                  <span className="text-xs font-semibold text-[#0B1F3A]">
                    {formatINR(inv.grandTotal, false)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.custs.length === 0 &&
            results.prods.length === 0 &&
            results.invs.length === 0 && (
              <p className="text-center py-6 text-sm text-[#5B6472]">
                No matching records found.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
