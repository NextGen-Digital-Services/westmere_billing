import { useDemoStore } from "../store/demoStore";
import { Coupon, CouponRedemption, CouponType } from "../types";
import { generateId } from "../utils/format";
import { validateAndComputeCoupon, CouponCartItem } from "../utils/coupon";
import {
  createAuditEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export interface CouponInput {
  name: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  buyQuantity?: number;
  getQuantity?: number;
  tierThreshold?: number;
  minPurchase: number;
  maxDiscount: number;
  startDate: string;
  expiryDate: string;
  totalLimit: number;
  perCustomerLimit: number;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  applicableGroupIds: string[];
  status: "active" | "inactive" | "archived" | "expired";
}

export const couponService = {
  async list(): Promise<Coupon[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .coupons.filter((c) => c.companyId === companyId);
  },

  async listRedemptions(): Promise<CouponRedemption[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .couponRedemptions.filter((r) => r.companyId === companyId);
  },

  async create(input: CouponInput): Promise<Coupon> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const code = input.code.trim().toUpperCase();
    if (!code) throw new Error("Coupon code is required.");

    const exists = useDemoStore
      .getState()
      .coupons.some(
        (c) => c.companyId === companyId && c.code.toUpperCase() === code
      );
    if (exists) {
      throw new Error(`Coupon code "${code}" already exists in your store.`);
    }

    const coupon: Coupon = {
      ...input,
      id: generateId("cpn"),
      companyId,
      code,
      usedCount: 0,
      createdAt: new Date().toISOString(),
    };

    useDemoStore.getState().updateDb((db) => ({
      coupons: [coupon, ...db.coupons],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "COUPON_CREATED",
          entityType: "Coupon",
          entityId: coupon.id,
          afterSummary: `${coupon.code} (${coupon.type})`,
        }),
        ...db.auditLogs,
      ],
    }));
    return coupon;
  },

  async update(id: string, patch: Partial<CouponInput>): Promise<Coupon> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .coupons.find((c) => c.id === id && c.companyId === companyId);
    if (!existing) throw new Error("Coupon not found.");
    const updated: Coupon = {
      ...existing,
      ...patch,
      code: patch.code ? patch.code.trim().toUpperCase() : existing.code,
    };
    useDemoStore.getState().updateDb((db) => ({
      coupons: db.coupons.map((c) => (c.id === id ? updated : c)),
    }));
    return updated;
  },

  async deleteOrArchive(id: string): Promise<{ mode: "deleted" | "archived" }> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const state = useDemoStore.getState();
    const coupon = state.coupons.find(
      (c) => c.id === id && c.companyId === companyId
    );
    if (!coupon) throw new Error("Coupon not found.");

    const hasRedemptions = state.couponRedemptions.some(
      (r) => r.couponId === id && r.companyId === companyId
    );
    if (hasRedemptions || coupon.usedCount > 0) {
      useDemoStore.getState().updateDb((db) => ({
        coupons: db.coupons.map((c) =>
          c.id === id ? { ...c, status: "archived" } : c
        ),
      }));
      return { mode: "archived" };
    }

    useDemoStore.getState().updateDb((db) => ({
      coupons: db.coupons.filter((c) => c.id !== id),
    }));
    return { mode: "deleted" };
  },

  async validateForCart(params: {
    code: string;
    customerId?: string;
    cartItems: CouponCartItem[];
    subtotal: number;
    shippingCharges: number;
  }) {
    await simulateDelay(120, 200);
    const { companyId } = requireActiveTenant();
    const state = useDemoStore.getState();
    const coupons = state.coupons.filter((c) => c.companyId === companyId);
    const redemptions = state.couponRedemptions.filter(
      (r) => r.companyId === companyId
    );
    const customer = params.customerId
      ? state.customers.find(
          (c) => c.id === params.customerId && c.companyId === companyId
        )
      : undefined;

    return validateAndComputeCoupon({
      code: params.code,
      coupons,
      redemptions,
      customer,
      cartItems: params.cartItems,
      subtotal: params.subtotal,
      shippingCharges: params.shippingCharges,
    });
  },
};
