"use client";

import Barcode from "react-barcode";
import { Printer } from "lucide-react";
import { Product } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export function BarcodePreviewModal({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  if (!product) return null;

  return (
    <Modal open={Boolean(product)} onClose={onClose} title="Printable Barcode Label" maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="border-2 border-dashed border-[#0B1F3A] rounded-lg p-5 bg-white text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
            {product.brand || "Retail Label"}
          </p>
          <p className="text-sm font-semibold text-[#0B1F3A]">{product.name}</p>
          <div className="flex justify-center py-1 overflow-x-auto">
            <Barcode value={product.barcode || product.sku} height={54} width={1.6} fontSize={12} />
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EFE9DC]">
            <span>SKU: {product.sku}</span>
            <span className="font-bold text-[#0B1F3A]">MRP {formatINR(product.sellingPrice, false)}</span>
          </div>
        </div>
        <div className="flex justify-end gap-2 no-print">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Label
          </Button>
        </div>
      </div>
    </Modal>
  );
}
