import { useDemoStore } from "../store/demoStore";
import {
  LoyaltyAccount,
  LoyaltyRulesConfig,
  LoyaltyTransaction,
} from "../types";
import { generateId } from "../utils/format";
import {
  createAuditEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export const loyaltyService = {
  async listAccounts(): Promise<LoyaltyAccount[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .loyaltyAccounts.filter((a) => a.companyId === companyId);
  },

  async getAccountByCustomer(customerId: string): Promise<LoyaltyAccount | null> {
    await simulateDelay(80, 150);
    const { companyId } = requireActiveTenant();
    return (
      useDemoStore
        .getState()
        .loyaltyAccounts.find(
          (a) => a.customerId === customerId && a.companyId === companyId
        ) ?? null
    );
  },

  async listTransactions(customerId?: string): Promise<LoyaltyTransaction[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .loyaltyTransactions.filter(
        (t) =>
          t.companyId === companyId &&
          (!customerId || t.customerId === customerId)
      );
  },

  async updateSettings(rules: LoyaltyRulesConfig): Promise<LoyaltyRulesConfig> {
    await simulateDelay();
    const { companyId, user, company } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      settings: db.settings.map((s) =>
        s.companyId === companyId ? { ...s, loyaltyRules: rules } : s
      ),
      companies: db.companies.map((c) =>
        c.id === companyId && !company.onboardingSteps.configuredLoyalty
          ? {
              ...c,
              onboardingSteps: {
                ...c.onboardingSteps,
                configuredLoyalty: true,
              },
            }
          : c
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "LOYALTY_RULES_UPDATED",
          entityType: "CompanySettings",
          entityId: companyId,
          afterSummary: `Earn ${rules.pointsPerUnitEarn} pts / ₹${rules.earnRupeesPerPoint}`,
        }),
        ...db.auditLogs,
      ],
    }));
    return rules;
  },

  async manualAdjust(params: {
    customerId: string;
    mode: "add" | "deduct";
    points: number;
    reason: string;
  }): Promise<LoyaltyAccount> {
    await simulateDelay();
    const { companyId, user, settings } = requireActiveTenant();
    if (!params.reason.trim()) {
      throw new Error("A reason is mandatory for manual point adjustments.");
    }
    const pts = Math.round(Math.abs(params.points));
    if (pts <= 0) throw new Error("Points must be greater than zero.");

    const state = useDemoStore.getState();
    const customer = state.customers.find(
      (c) => c.id === params.customerId && c.companyId === companyId
    );
    if (!customer) throw new Error("Customer not found.");

    let account = state.loyaltyAccounts.find(
      (a) => a.customerId === customer.id && a.companyId === companyId
    );
    const now = new Date().toISOString();
    if (!account) {
      account = {
        id: generateId("loy"),
        companyId,
        customerId: customer.id,
        pointsBalance: 0,
        totalEarned: 0,
        totalRedeemed: 0,
        totalExpired: 0,
        updatedAt: now,
      };
    }

    if (params.mode === "deduct" && account.pointsBalance < pts) {
      throw new Error(
        `Cannot deduct ${pts} points: balance is only ${account.pointsBalance}.`
      );
    }

    const delta = params.mode === "add" ? pts : -pts;
    const newBalance = account.pointsBalance + delta;
    const updatedAcc: LoyaltyAccount = {
      ...account,
      pointsBalance: newBalance,
      totalEarned:
        params.mode === "add" ? account.totalEarned + pts : account.totalEarned,
      totalRedeemed:
        params.mode === "deduct"
          ? account.totalRedeemed + pts
          : account.totalRedeemed,
      updatedAt: now,
    };

    const expDate = new Date(
      Date.now() + settings.loyaltyRules.expiryDays * 86400000
    )
      .toISOString()
      .slice(0, 10);

    const tx: LoyaltyTransaction = {
      id: generateId("ltx"),
      companyId,
      loyaltyAccountId: account.id,
      customerId: customer.id,
      customerName: customer.name,
      type: params.mode === "add" ? "manual_add" : "manual_deduct",
      pointsDelta: delta,
      runningBalance: newBalance,
      reason: params.reason.trim(),
      expiresAt: params.mode === "add" ? expDate : undefined,
      createdBy: user.name,
      createdAt: now,
    };

    const exists = state.loyaltyAccounts.some((a) => a.id === account!.id);
    useDemoStore.getState().updateDb((db) => ({
      loyaltyAccounts: exists
        ? db.loyaltyAccounts.map((a) => (a.id === account!.id ? updatedAcc : a))
        : [updatedAcc, ...db.loyaltyAccounts],
      loyaltyTransactions: [tx, ...db.loyaltyTransactions],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "LOYALTY_MANUAL_ADJUST",
          entityType: "LoyaltyAccount",
          entityId: account.id,
          afterSummary: `${customer.name}: ${delta > 0 ? "+" : ""}${delta} pts (${params.reason})`,
        }),
        ...db.auditLogs,
      ],
    }));

    return updatedAcc;
  },

  async redeemAsVoucher(params: {
    customerId: string;
    points: number;
  }): Promise<{ voucherCode: string; discountValue: number; newBalance: number }> {
    await simulateDelay();
    const { companyId, user, settings } = requireActiveTenant();
    const state = useDemoStore.getState();
    const customer = state.customers.find(
      (c) => c.id === params.customerId && c.companyId === companyId
    );
    if (!customer) throw new Error("Customer not found.");
    const account = state.loyaltyAccounts.find(
      (a) => a.customerId === customer.id && a.companyId === companyId
    );
    const pts = Math.round(params.points);
    if (!account || pts <= 0) throw new Error("Invalid redemption points.");
    if (pts < settings.loyaltyRules.minRedemptionPoints) {
      throw new Error(
        `Minimum ${settings.loyaltyRules.minRedemptionPoints} points required.`
      );
    }
    if (account.pointsBalance < pts) {
      throw new Error(
        `Insufficient balance (${account.pointsBalance} points available).`
      );
    }

    const discountValue = Math.round(pts * settings.loyaltyRules.pointValueInr);
    const voucherCode = `REW${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const now = new Date().toISOString();
    const newBalance = account.pointsBalance - pts;

    const tx: LoyaltyTransaction = {
      id: generateId("ltx"),
      companyId,
      loyaltyAccountId: account.id,
      customerId: customer.id,
      customerName: customer.name,
      type: "redeem",
      pointsDelta: -pts,
      runningBalance: newBalance,
      reason: `Redeemed into discount voucher ${voucherCode} (₹${discountValue})`,
      createdBy: user.name,
      createdAt: now,
    };

    const start = now.slice(0, 10);
    const expiry = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

    useDemoStore.getState().updateDb((db) => ({
      loyaltyAccounts: db.loyaltyAccounts.map((a) =>
        a.id === account.id
          ? {
              ...a,
              pointsBalance: newBalance,
              totalRedeemed: a.totalRedeemed + pts,
              updatedAt: now,
            }
          : a
      ),
      loyaltyTransactions: [tx, ...db.loyaltyTransactions],
      coupons: [
        {
          id: generateId("cpn"),
          companyId,
          name: `Loyalty Voucher (${customer.name})`,
          code: voucherCode,
          description: `Generated by redeeming ${pts} loyalty points`,
          type: "flat",
          value: discountValue,
          minPurchase: discountValue,
          maxDiscount: discountValue,
          startDate: start,
          expiryDate: expiry,
          totalLimit: 1,
          usedCount: 0,
          perCustomerLimit: 1,
          applicableProductIds: [],
          applicableCategoryIds: [],
          applicableGroupIds: [],
          status: "active",
          createdAt: now,
        },
        ...db.coupons,
      ],
    }));

    return { voucherCode, discountValue, newBalance };
  },

  async runExpiryJob(): Promise<{ expiredAccounts: number; pointsExpired: number }> {
    await simulateDelay(250, 400);
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const today = new Date().toISOString().slice(0, 10);
    const now = new Date().toISOString();

    const expirableTxs = state.loyaltyTransactions.filter(
      (t) =>
        t.companyId === companyId &&
        t.pointsDelta > 0 &&
        !t.isExpired &&
        t.expiresAt &&
        t.expiresAt < today
    );

    if (expirableTxs.length === 0) {
      return { expiredAccounts: 0, pointsExpired: 0 };
    }

    const byCustomer = new Map<string, number>();
    const expiredTxIds = new Set<string>();
    for (const tx of expirableTxs) {
      byCustomer.set(
        tx.customerId,
        (byCustomer.get(tx.customerId) ?? 0) + tx.pointsDelta
      );
      expiredTxIds.add(tx.id);
    }

    let totalPointsExpired = 0;
    let expiredAccounts = 0;
    const newLedgerEntries: LoyaltyTransaction[] = [];

    const updatedAccounts = state.loyaltyAccounts.map((acc) => {
      if (acc.companyId !== companyId) return acc;
      const toExpire = Math.min(
        acc.pointsBalance,
        byCustomer.get(acc.customerId) ?? 0
      );
      if (toExpire <= 0) return acc;
      expiredAccounts++;
      totalPointsExpired += toExpire;
      const newBalance = acc.pointsBalance - toExpire;
      const cust = state.customers.find((c) => c.id === acc.customerId);
      newLedgerEntries.push({
        id: generateId("ltx"),
        companyId,
        loyaltyAccountId: acc.id,
        customerId: acc.customerId,
        customerName: cust?.name ?? "Customer",
        type: "expiry",
        pointsDelta: -toExpire,
        runningBalance: newBalance,
        reason: "Scheduled expiry of aged loyalty points",
        createdBy: user.name,
        createdAt: now,
      });
      return {
        ...acc,
        pointsBalance: newBalance,
        totalExpired: acc.totalExpired + toExpire,
        updatedAt: now,
      };
    });

    useDemoStore.getState().updateDb((db) => ({
      loyaltyAccounts: updatedAccounts,
      loyaltyTransactions: [
        ...newLedgerEntries,
        ...db.loyaltyTransactions.map((t) =>
          expiredTxIds.has(t.id) ? { ...t, isExpired: true } : t
        ),
      ],
    }));

    return { expiredAccounts, pointsExpired: totalPointsExpired };
  },
};
