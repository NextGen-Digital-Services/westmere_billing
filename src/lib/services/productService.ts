import { useDemoStore } from "../store/demoStore";
import {
  Product,
  ProductCategory,
  ProductVariant,
  StockMovement,
  StockMovementType,
  Supplier,
} from "../types";
import { generateId } from "../utils/format";
import {
  assertPlanLimit,
  createAuditEntry,
  createNotificationEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export interface ProductInput {
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  brand: string;
  hsnCode: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate: number;
  stock: number;
  unit: string;
  lowStockThreshold: number;
  imageUrl?: string;
  imageBase64?: string;
  variants?: ProductVariant[];
}

export const productService = {
  async list(): Promise<Product[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .products.filter((p) => p.companyId === companyId);
  },

  async listCategories(): Promise<ProductCategory[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .categories.filter((c) => c.companyId === companyId);
  },

  async createCategory(input: {
    name: string;
    description: string;
    gstRateDefault: number;
  }): Promise<ProductCategory> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const cat: ProductCategory = {
      id: generateId("cat"),
      companyId,
      name: input.name.trim(),
      description: input.description.trim(),
      gstRateDefault: input.gstRateDefault,
      createdAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      categories: [cat, ...db.categories],
    }));
    return cat;
  },

  async updateCategory(
    id: string,
    patch: Partial<{ name: string; description: string; gstRateDefault: number }>
  ): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      categories: db.categories.map((c) =>
        c.id === id && c.companyId === companyId ? { ...c, ...patch } : c
      ),
    }));
  },

  async deleteCategory(id: string): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const inUse = useDemoStore
      .getState()
      .products.some((p) => p.companyId === companyId && p.categoryId === id);
    if (inUse) {
      throw new Error("Cannot delete category while products are assigned to it.");
    }
    useDemoStore.getState().updateDb((db) => ({
      categories: db.categories.filter(
        (c) => !(c.id === id && c.companyId === companyId)
      ),
    }));
  },

  async create(input: ProductInput): Promise<Product> {
    await simulateDelay();
    const { companyId, user, company } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existingProducts = state.products.filter(
      (p) => p.companyId === companyId
    );
    assertPlanLimit(companyId, "maxProducts", existingProducts.length, "products");

    if (
      existingProducts.some(
        (p) => p.sku.toLowerCase() === input.sku.trim().toLowerCase()
      )
    ) {
      throw new Error(`SKU "${input.sku}" already exists.`);
    }

    const cat = state.categories.find(
      (c) => c.id === input.categoryId && c.companyId === companyId
    );
    const now = new Date().toISOString();
    const productId = generateId("prod");

    const product: Product = {
      id: productId,
      companyId,
      name: input.name.trim(),
      sku: input.sku.trim().toUpperCase(),
      barcode: input.barcode.trim(),
      categoryId: input.categoryId,
      categoryName: cat?.name ?? "General",
      brand: input.brand.trim(),
      hsnCode: input.hsnCode.trim(),
      purchasePrice: Math.max(0, input.purchasePrice),
      sellingPrice: Math.max(0, input.sellingPrice),
      gstRate: input.gstRate,
      stock: Math.max(0, input.stock),
      unit: input.unit || "pcs",
      lowStockThreshold: Math.max(0, input.lowStockThreshold),
      imageUrl: input.imageUrl,
      imageBase64: input.imageBase64,
      variants: input.variants ?? [],
      isActive: true,
      createdAt: now,
    };

    const movement: StockMovement = {
      id: generateId("sm"),
      companyId,
      productId,
      productName: product.name,
      type: "purchase_in",
      quantityDelta: product.stock,
      previousStock: 0,
      newStock: product.stock,
      reason: "Initial product stock",
      createdBy: user.name,
      createdAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      products: [product, ...db.products],
      stockMovements: [movement, ...db.stockMovements],
      companies: db.companies.map((c) =>
        c.id === companyId && !company.onboardingSteps.addedProduct
          ? {
              ...c,
              onboardingSteps: { ...c.onboardingSteps, addedProduct: true },
            }
          : c
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "PRODUCT_CREATED",
          entityType: "Product",
          entityId: productId,
          afterSummary: `${product.name} (${product.sku})`,
        }),
        ...db.auditLogs,
      ],
    }));

    return product;
  },

  async update(id: string, patch: Partial<ProductInput> & { isActive?: boolean }): Promise<Product> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existing = state.products.find(
      (p) => p.id === id && p.companyId === companyId
    );
    if (!existing) throw new Error("Product not found.");

    const cat = patch.categoryId
      ? state.categories.find(
          (c) => c.id === patch.categoryId && c.companyId === companyId
        )
      : undefined;

    const updated: Product = {
      ...existing,
      ...patch,
      categoryName: cat ? cat.name : existing.categoryName,
    };

    useDemoStore.getState().updateDb((db) => ({
      products: db.products.map((p) => (p.id === id ? updated : p)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "PRODUCT_UPDATED",
          entityType: "Product",
          entityId: id,
          beforeSummary: `${existing.name} (₹${existing.sellingPrice})`,
          afterSummary: `${updated.name} (₹${updated.sellingPrice})`,
        }),
        ...db.auditLogs,
      ],
    }));

    return updated;
  },

  async adjustStock(params: {
    productId: string;
    type: StockMovementType;
    quantity: number;
    reason: string;
    supplierId?: string;
    referenceNumber?: string;
  }): Promise<Product> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const product = state.products.find(
      (p) => p.id === params.productId && p.companyId === companyId
    );
    if (!product) throw new Error("Product not found.");

    const isOut =
      params.type === "adjustment_out" || params.type === "sale";
    const delta = isOut ? -Math.abs(params.quantity) : Math.abs(params.quantity);
    const newStock = Math.max(0, product.stock + delta);
    const now = new Date().toISOString();

    const movement: StockMovement = {
      id: generateId("sm"),
      companyId,
      productId: product.id,
      productName: product.name,
      type: params.type,
      quantityDelta: newStock - product.stock,
      previousStock: product.stock,
      newStock,
      referenceNumber: params.referenceNumber,
      reason: params.reason.trim(),
      createdBy: user.name,
      createdAt: now,
    };

    const extraNotifs =
      newStock <= product.lowStockThreshold
        ? [
            createNotificationEntry({
              companyId,
              type: "low_stock",
              title: `Low stock: ${product.name}`,
              message: `Only ${newStock} ${product.unit} left (threshold: ${product.lowStockThreshold}).`,
              link: "/app/products/stock",
            }),
          ]
        : [];

    const purchaseVal = Math.abs(delta) * product.purchasePrice;

    useDemoStore.getState().updateDb((db) => ({
      products: db.products.map((p) =>
        p.id === product.id ? { ...p, stock: newStock } : p
      ),
      stockMovements: [movement, ...db.stockMovements],
      notifications: [...extraNotifs, ...db.notifications],
      suppliers: params.supplierId
        ? db.suppliers.map((s) =>
            s.id === params.supplierId && s.companyId === companyId
              ? {
                  ...s,
                  totalPurchased: s.totalPurchased + purchaseVal,
                  purchases: [
                    {
                      id: generateId("sp"),
                      supplierId: s.id,
                      billNumber: params.referenceNumber || `PO-${Date.now().toString().slice(-4)}`,
                      date: now.slice(0, 10),
                      totalAmount: purchaseVal,
                      itemsCount: Math.abs(delta),
                      notes: params.reason,
                    },
                    ...s.purchases,
                  ],
                }
              : s
          )
        : db.suppliers,
    }));

    return { ...product, stock: newStock };
  },

  async listStockMovements(): Promise<StockMovement[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .stockMovements.filter((m) => m.companyId === companyId);
  },

  async listSuppliers(): Promise<Supplier[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .suppliers.filter((s) => s.companyId === companyId);
  },

  async createSupplier(input: {
    name: string;
    contactPerson: string;
    mobile: string;
    email?: string;
    gstin?: string;
    address: string;
    city: string;
  }): Promise<Supplier> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const supplier: Supplier = {
      id: generateId("sup"),
      companyId,
      name: input.name.trim(),
      contactPerson: input.contactPerson.trim(),
      mobile: input.mobile.trim(),
      email: input.email?.trim() || undefined,
      gstin: input.gstin?.trim().toUpperCase() || undefined,
      address: input.address.trim(),
      city: input.city.trim(),
      totalPurchased: 0,
      purchases: [],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      suppliers: [supplier, ...db.suppliers],
    }));
    return supplier;
  },

  async deleteSupplier(id: string): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      suppliers: db.suppliers.filter(
        (s) => !(s.id === id && s.companyId === companyId)
      ),
    }));
  },

  async importProductsCsv(
    rows: Partial<ProductInput>[]
  ): Promise<{ imported: number; skipped: number }> {
    await simulateDelay(250, 400);
    const categories = await this.listCategories();
    const defaultCatId = categories[0]?.id ?? "";
    let imported = 0;
    let skipped = 0;
    for (const r of rows) {
      if (!r.name || !r.sku) {
        skipped++;
        continue;
      }
      try {
        await this.create({
          name: r.name,
          sku: r.sku,
          barcode: r.barcode || `890${Math.floor(1000000000 + Math.random() * 8999999999)}`,
          categoryId: r.categoryId || defaultCatId,
          brand: r.brand || "House Brand",
          hsnCode: r.hsnCode || "6205",
          purchasePrice: Number(r.purchasePrice || 400),
          sellingPrice: Number(r.sellingPrice || 899),
          gstRate: Number(r.gstRate ?? 12),
          stock: Number(r.stock ?? 20),
          unit: r.unit || "pcs",
          lowStockThreshold: Number(r.lowStockThreshold ?? 5),
        });
        imported++;
      } catch {
        skipped++;
      }
    }
    return { imported, skipped };
  },
};
