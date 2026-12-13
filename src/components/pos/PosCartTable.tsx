"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { InvoiceLineInput } from "@/lib/utils/gst";
import { formatINR } from "@/lib/utils/format";

export function PosCartTable({
  items,
  canEditPrice,
  canGiveDiscount,
  onUpdateItem,
  onRemoveItem,
}: {
  items: InvoiceLineInput[];
  canEditPrice: boolean;
  canGiveDiscount: boolean;
  onUpdateItem: (productId: string, patch: Partial<InvoiceLineInput>) => void;
  onRemoveItem: (productId: string) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="bg-white border border-dashed border-[#D4CAB7] rounded-lg p-8 text-center text-sm text-[#5B6472]">
        Select products from the catalog or scan a barcode to build this bill.
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E2DACB] rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[10px] uppercase tracking-wider text-[#475569]">
              <th className="px-3 py-2.5">Item</th>
              <th className="px-2 py-2.5 text-center">Qty</th>
              <th className="px-2 py-2.5 text-right">Rate (₹)</th>
              <th className="px-2 py-2.5 text-right">Disc %</th>
              <th className="px-3 py-2.5 text-right">Line Net</th>
              <th className="px-2 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DC]">
            {items.map((item) => {
              const net =
                item.unitPrice * item.quantity * (1 - (item.discountPercent || 0) / 100);
              return (
                <tr key={item.productId}>
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-[#0B1F3A]">{item.productName}</p>
                    <p className="text-[11px] text-[#5B6472]">
                      {item.sku} • GST {item.gstRate}%
                    </p>
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateItem(item.productId, {
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        className="w-6 h-6 rounded border border-[#D4CAB7] flex items-center justify-center hover:bg-[#F5F1E8] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateItem(item.productId, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-11 h-6 text-center border border-[#D4CAB7] rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateItem(item.productId, {
                            quantity: item.quantity + 1,
                          })
                        }
                        className="w-6 h-6 rounded border border-[#D4CAB7] flex items-center justify-center hover:bg-[#F5F1E8] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input
                      type="number"
                      min={0}
                      disabled={!canEditPrice}
                      value={item.unitPrice}
                      onChange={(e) =>
                        onUpdateItem(item.productId, {
                          unitPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      title={!canEditPrice ? "Your role cannot edit prices" : "Edit unit price"}
                      className="w-20 h-7 px-2 text-right border border-[#D4CAB7] rounded disabled:bg-[#F5F1E8]"
                    />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!canGiveDiscount}
                      value={item.discountPercent}
                      onChange={(e) =>
                        onUpdateItem(item.productId, {
                          discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-14 h-7 px-1.5 text-right border border-[#D4CAB7] rounded disabled:bg-[#F5F1E8]"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-[#0B1F3A] tabular-nums">
                    {formatINR(net, false)}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId)}
                      className="text-[#B91C1C] hover:opacity-75 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
