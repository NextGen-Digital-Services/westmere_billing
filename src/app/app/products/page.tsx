"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Barcode, Download, Package, Pencil, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/lib/services/productService";
import { Product, ProductCategory } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { exportToCSV, exportToExcel } from "@/lib/utils/export";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, ColumnDef } from "@/components/ui/data-table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductFormModal } from "@/components/products/ProductFormModal";
import { BarcodePreviewModal } from "@/components/products/BarcodePreviewModal";

export default function ProductsPage() {
  const { can } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        productService.list(),
        productService.listCategories(),
      ]);
      setProducts(p);
      setCategories(c);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([productService.list(), productService.listCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== "ALL" && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter]);

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const lines = String(reader.result || "").split(/\r?\n/).filter(Boolean).slice(1);
      const rows = lines.map((line) => {
        const [name, sku, brand, sellingPrice, gstRate, stock] = line.split(",").map((s) => s?.trim());
        return { name, sku, brand, sellingPrice: Number(sellingPrice), gstRate: Number(gstRate), stock: Number(stock) };
      });
      const res = await productService.importProductsCsv(rows);
      toast.success(`Imported ${res.imported} products (${res.skipped} skipped)`);
      load();
    };
    reader.readAsText(file);
  };

  const handleExport = (kind: "csv" | "xlsx") => {
    const headers = ["Name", "SKU", "Barcode", "Category", "Brand", "HSN", "Purchase", "Selling", "GST%", "Stock"];
    const rows = filtered.map((p) => [
      p.name, p.sku, p.barcode, p.categoryName, p.brand, p.hsnCode, p.purchasePrice, p.sellingPrice, p.gstRate, p.stock,
    ]);
    if (kind === "csv") exportToCSV("products.csv", headers, rows);
    else exportToExcel("products.xlsx", "Products", headers, rows);
  };

  const columns: ColumnDef<Product>[] = [
    {
      key: "name",
      header: "Product",
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div className="flex items-center gap-3">
          {(p.imageBase64 || p.imageUrl) ? (
            <img src={p.imageBase64 || p.imageUrl} alt={p.name} className="w-10 h-10 rounded object-cover border border-[#E2DACB] shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded bg-[#F5F1E8] flex items-center justify-center shrink-0"><Package className="w-4 h-4 text-[#5B6472]" /></div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-[#0B1F3A] truncate max-w-[240px]">{p.name}</p>
            <p className="text-xs text-[#5B6472]">{p.sku} • {p.brand}</p>
          </div>
        </div>
      ),
    },
    { key: "category", header: "Category", render: (p) => <span className="text-xs text-[#475569]">{p.categoryName}</span> },
    {
      key: "price",
      header: "Selling Price",
      sortable: true,
      sortValue: (p) => p.sellingPrice,
      render: (p) => (
        <div>
          <p className="font-semibold text-[#0B1F3A] tabular-nums">{formatINR(p.sellingPrice, false)}</p>
          <p className="text-[11px] text-[#5B6472]">GST {p.gstRate}% • HSN {p.hsnCode}</p>
        </div>
      ),
    },
    {
      key: "stock",
      header: "Stock",
      sortable: true,
      sortValue: (p) => p.stock,
      render: (p) => (
        <Badge tone={p.stock <= 0 ? "danger" : p.stock <= p.lowStockThreshold ? "warning" : "success"}>
          {p.stock} {p.unit}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) => (
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" title="Barcode label" onClick={() => setBarcodeProduct(p)}>
            <Barcode className="w-4 h-4" />
          </Button>
          {can("products", "edit") && (
            <Button size="icon" variant="ghost" title="Edit product" onClick={() => { setEditing(p); setModalOpen(true); }}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products & Inventory"
        subtitle="Catalog with GST rates, HSN codes, variants, and printable barcodes"
        actions={
          <>
            {can("products", "export") && (
              <>
                <Button variant="outline" size="sm" onClick={() => handleExport("csv")}><Download className="w-3.5 h-3.5" /> CSV</Button>
                <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}><Download className="w-3.5 h-3.5" /> Excel</Button>
              </>
            )}
            {can("products", "create") && (
              <>
                <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#D4CAB7] bg-white text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import CSV
                  <input type="file" accept=".csv" className="hidden" onChange={handleImportCsv} />
                </label>
                <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>
                  <Plus className="w-3.5 h-3.5" /> Add Product
                </Button>
              </>
            )}
          </>
        }
      />

      {loading ? (
        <div className="bg-white border border-[#E2DACB] rounded-lg"><TableSkeleton /></div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(p) => p.id}
          searchPlaceholder="Search product name, SKU, barcode or brand..."
          searchValue={search}
          onSearchChange={setSearch}
          filterSlot={
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="h-9 px-3 rounded-md border border-[#D4CAB7] bg-white text-xs font-medium"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          }
          emptyState={
            <EmptyState
              icon={Package}
              title="No products in catalog"
              description="Add products with HSN codes and GST slabs to start billing."
              action={can("products", "create") ? <Button onClick={() => setModalOpen(true)}>Add Product</Button> : undefined}
            />
          }
        />
      )}

      <ProductFormModal open={modalOpen} onClose={() => setModalOpen(false)} product={editing} categories={categories} onSaved={load} />
      <BarcodePreviewModal product={barcodeProduct} onClose={() => setBarcodeProduct(null)} />
    </div>
  );
}
