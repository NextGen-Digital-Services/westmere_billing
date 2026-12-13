"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/lib/services/productService";
import { ProductCategory } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [gstRateDefault, setGstRateDefault] = useState(12);

  const load = async () => setCategories(await productService.listCategories());
  useEffect(() => {
    productService.listCategories().then(setCategories);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await productService.createCategory({ name, description, gstRateDefault });
    toast.success("Category created");
    setOpen(false);
    setName("");
    setDescription("");
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product Categories"
        subtitle="Configure default GST slabs and department classifications"
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Category</Button>}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-[#0B1F3A]">{c.name}</h3>
                <p className="text-xs text-[#5B6472] mt-1">{c.description}</p>
                <Badge tone="gold" className="mt-3">Default GST {c.gstRateDefault}%</Badge>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await productService.deleteCategory(c.id);
                    toast.success("Category removed");
                    load();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Cannot delete");
                  }
                }}
                className="text-[#B91C1C] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Category">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Category Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Select label="Default GST Rate" value={gstRateDefault} onChange={(e) => setGstRateDefault(Number(e.target.value))}>
            {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
          </Select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
