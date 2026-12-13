import { useDemoStore } from "../store/demoStore";
import {
  Customer,
  CustomerCategory,
  CustomerGroup,
  CustomerSegment,
  SegmentRule,
} from "../types";
import { generateId, generateSecureToken, isValidGstin } from "../utils/format";
import {
  assertPlanLimit,
  createAuditEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export interface CustomerInput {
  name: string;
  mobile: string;
  whatsappNumber?: string;
  whatsappOptIn?: boolean;
  email?: string;
  dob?: string;
  anniversary?: string;
  address: string;
  city: string;
  state: string;
  pincode?: string;
  gstin?: string;
  category?: CustomerCategory;
  manualCategoryOverride?: boolean;
  groupIds?: string[];
}

export function evaluateSegmentMatch(
  customer: Customer,
  rules: SegmentRule[],
  matchType: "all" | "any"
): boolean {
  if (rules.length === 0) return false;
  const now = new Date();
  const currentMonth = now.getMonth() + 1;

  const checkRule = (rule: SegmentRule): boolean => {
    let actual: number | string = 0;
    switch (rule.field) {
      case "totalSpent":
        actual = customer.totalSpent;
        break;
      case "totalInvoices":
        actual = customer.totalInvoices;
        break;
      case "pendingAmount":
        actual = customer.pendingAmount;
        break;
      case "inactiveDays": {
        if (!customer.lastPurchaseAt) return true;
        actual = Math.floor(
          (now.getTime() - new Date(customer.lastPurchaseAt).getTime()) / 86400000
        );
        break;
      }
      case "birthdayMonth": {
        if (!customer.dob) return false;
        actual = Number(customer.dob.split("-")[1] || 0);
        break;
      }
      case "category":
        actual = customer.category;
        break;
    }

    if (rule.field === "category") {
      return String(actual) === String(rule.value);
    }
    const numActual = Number(actual);
    const numTarget = Number(
      rule.field === "birthdayMonth" && !rule.value ? currentMonth : rule.value
    );
    switch (rule.operator) {
      case "gt":
        return numActual > numTarget;
      case "gte":
        return numActual >= numTarget;
      case "lt":
        return numActual < numTarget;
      case "lte":
        return numActual <= numTarget;
      case "eq":
        return numActual === numTarget;
    }
  };

  return matchType === "all" ? rules.every(checkRule) : rules.some(checkRule);
}

export const customerService = {
  async list(): Promise<Customer[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .customers.filter((c) => c.companyId === companyId);
  },

  async getById(id: string): Promise<Customer | null> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return (
      useDemoStore
        .getState()
        .customers.find((c) => c.id === id && c.companyId === companyId) ?? null
    );
  },

  async getByQrToken(token: string): Promise<Customer | null> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    // Enforce strict tenant isolation: token belonging to another company returns null
    return (
      useDemoStore
        .getState()
        .customers.find(
          (c) => c.qrToken === token && c.companyId === companyId
        ) ?? null
    );
  },

  async create(input: CustomerInput): Promise<Customer> {
    await simulateDelay();
    const { companyId, user, settings, company } = requireActiveTenant();
    const state = useDemoStore.getState();
    const companyCustomers = state.customers.filter(
      (c) => c.companyId === companyId
    );
    assertPlanLimit(
      companyId,
      "maxCustomers",
      companyCustomers.length,
      "customers"
    );

    if (input.gstin && !isValidGstin(input.gstin)) {
      throw new Error("Invalid GSTIN format.");
    }

    const now = new Date().toISOString();
    const customerId = generateId("cust");
    const prefix = settings.invoicePrefix || "CUS";
    const customerCode = `${prefix}-C${String(companyCustomers.length + 1).padStart(4, "0")}`;

    const customer: Customer = {
      id: customerId,
      companyId,
      customerCode,
      qrToken: `${companyId.slice(-4)}_${generateSecureToken(14)}`,
      name: input.name.trim(),
      mobile: input.mobile.trim(),
      whatsappNumber: (input.whatsappNumber || input.mobile).trim(),
      whatsappOptIn: input.whatsappOptIn ?? true,
      email: input.email?.trim() || undefined,
      dob: input.dob || undefined,
      anniversary: input.anniversary || undefined,
      address: input.address.trim(),
      city: input.city.trim(),
      state: input.state,
      pincode: input.pincode?.trim() || undefined,
      gstin: input.gstin?.trim().toUpperCase() || undefined,
      category: input.category ?? "New",
      manualCategoryOverride: input.manualCategoryOverride ?? false,
      groupIds: input.groupIds ?? [],
      totalPurchases: 0,
      totalSpent: 0,
      totalInvoices: 0,
      pendingAmount: 0,
      averageOrderValue: 0,
      registrationDate: now.slice(0, 10),
      notes: [],
      isActive: true,
      createdAt: now,
    };

    const welcomePts = settings.loyaltyRules.enabled
      ? settings.loyaltyRules.welcomeBonusPoints
      : 0;
    const loyAccId = generateId("loy");

    useDemoStore.getState().updateDb((db) => ({
      customers: [customer, ...db.customers],
      loyaltyAccounts: [
        {
          id: loyAccId,
          companyId,
          customerId,
          pointsBalance: welcomePts,
          totalEarned: welcomePts,
          totalRedeemed: 0,
          totalExpired: 0,
          updatedAt: now,
        },
        ...db.loyaltyAccounts,
      ],
      loyaltyTransactions:
        welcomePts > 0
          ? [
              {
                id: generateId("ltx"),
                companyId,
                loyaltyAccountId: loyAccId,
                customerId,
                customerName: customer.name,
                type: "bonus",
                pointsDelta: welcomePts,
                runningBalance: welcomePts,
                idempotencyKey: `welcome_${customerId}`,
                reason: "Welcome bonus on registration",
                createdBy: user.name,
                createdAt: now,
              },
              ...db.loyaltyTransactions,
            ]
          : db.loyaltyTransactions,
      companies: db.companies.map((c) =>
        c.id === companyId && !company.onboardingSteps.addedCustomer
          ? {
              ...c,
              onboardingSteps: { ...c.onboardingSteps, addedCustomer: true },
            }
          : c
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "CUSTOMER_CREATED",
          entityType: "Customer",
          entityId: customerId,
          afterSummary: `${customer.name} (${customer.mobile})`,
        }),
        ...db.auditLogs,
      ],
    }));

    return customer;
  },

  async update(id: string, patch: Partial<CustomerInput> & { isActive?: boolean }): Promise<Customer> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existing = state.customers.find(
      (c) => c.id === id && c.companyId === companyId
    );
    if (!existing) throw new Error("Customer not found.");
    if (patch.gstin && !isValidGstin(patch.gstin)) {
      throw new Error("Invalid GSTIN format.");
    }

    const updated: Customer = {
      ...existing,
      ...patch,
      gstin:
        patch.gstin !== undefined
          ? patch.gstin?.trim().toUpperCase() || undefined
          : existing.gstin,
    };

    useDemoStore.getState().updateDb((db) => ({
      customers: db.customers.map((c) => (c.id === id ? updated : c)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "CUSTOMER_UPDATED",
          entityType: "Customer",
          entityId: id,
          beforeSummary: existing.name,
          afterSummary: updated.name,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async deleteOrDeactivate(id: string): Promise<{ mode: "deleted" | "deactivated" }> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existing = state.customers.find(
      (c) => c.id === id && c.companyId === companyId
    );
    if (!existing) throw new Error("Customer not found.");

    const hasInvoices = state.invoices.some(
      (i) => i.customerId === id && i.companyId === companyId
    );

    if (hasInvoices) {
      useDemoStore.getState().updateDb((db) => ({
        customers: db.customers.map((c) =>
          c.id === id ? { ...c, isActive: false } : c
        ),
        auditLogs: [
          createAuditEntry({
            companyId,
            actorUserId: user.id,
            actorName: user.name,
            actorRole: user.roleName,
            action: "CUSTOMER_DEACTIVATED",
            entityType: "Customer",
            entityId: id,
            afterSummary: "Deactivated (has invoice history)",
          }),
          ...db.auditLogs,
        ],
      }));
      return { mode: "deactivated" };
    }

    useDemoStore.getState().updateDb((db) => ({
      customers: db.customers.filter((c) => c.id !== id),
      loyaltyAccounts: db.loyaltyAccounts.filter((a) => a.customerId !== id),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "CUSTOMER_DELETED",
          entityType: "Customer",
          entityId: id,
          beforeSummary: existing.name,
        }),
        ...db.auditLogs,
      ],
    }));
    return { mode: "deleted" };
  },

  async addNote(customerId: string, content: string): Promise<Customer> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .customers.find((c) => c.id === customerId && c.companyId === companyId);
    if (!existing) throw new Error("Customer not found.");
    const note = {
      id: generateId("note"),
      content: content.trim(),
      createdBy: user.name,
      createdAt: new Date().toISOString(),
    };
    const updated = { ...existing, notes: [note, ...existing.notes] };
    useDemoStore.getState().updateDb((db) => ({
      customers: db.customers.map((c) => (c.id === customerId ? updated : c)),
    }));
    return updated;
  },

  async updateNote(customerId: string, noteId: string, content: string): Promise<Customer> {
    await simulateDelay(100, 180);
    const { companyId } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .customers.find((c) => c.id === customerId && c.companyId === companyId);
    if (!existing) throw new Error("Customer not found.");
    const updated = {
      ...existing,
      notes: existing.notes.map((n) =>
        n.id === noteId ? { ...n, content: content.trim() } : n
      ),
    };
    useDemoStore.getState().updateDb((db) => ({
      customers: db.customers.map((c) => (c.id === customerId ? updated : c)),
    }));
    return updated;
  },

  async deleteNote(customerId: string, noteId: string): Promise<Customer> {
    await simulateDelay(100, 180);
    const { companyId } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .customers.find((c) => c.id === customerId && c.companyId === companyId);
    if (!existing) throw new Error("Customer not found.");
    const updated = {
      ...existing,
      notes: existing.notes.filter((n) => n.id !== noteId),
    };
    useDemoStore.getState().updateDb((db) => ({
      customers: db.customers.map((c) => (c.id === customerId ? updated : c)),
    }));
    return updated;
  },

  async listGroups(): Promise<CustomerGroup[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .customerGroups.filter((g) => g.companyId === companyId);
  },

  async createGroup(input: {
    name: string;
    description: string;
    color: string;
    memberIds: string[];
  }): Promise<CustomerGroup> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const group: CustomerGroup = {
      id: generateId("grp"),
      companyId,
      name: input.name.trim(),
      description: input.description.trim(),
      color: input.color,
      memberIds: input.memberIds,
      createdAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      customerGroups: [group, ...db.customerGroups],
      customers: db.customers.map((c) =>
        c.companyId === companyId && input.memberIds.includes(c.id)
          ? { ...c, groupIds: Array.from(new Set([...c.groupIds, group.id])) }
          : c
      ),
    }));
    return group;
  },

  async updateGroupMembers(groupId: string, memberIds: string[]): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      customerGroups: db.customerGroups.map((g) =>
        g.id === groupId && g.companyId === companyId ? { ...g, memberIds } : g
      ),
      customers: db.customers.map((c) => {
        if (c.companyId !== companyId) return c;
        const without = c.groupIds.filter((gid) => gid !== groupId);
        return memberIds.includes(c.id)
          ? { ...c, groupIds: [...without, groupId] }
          : { ...c, groupIds: without };
      }),
    }));
  },

  async deleteGroup(groupId: string): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      customerGroups: db.customerGroups.filter(
        (g) => !(g.id === groupId && g.companyId === companyId)
      ),
      customers: db.customers.map((c) =>
        c.companyId === companyId
          ? { ...c, groupIds: c.groupIds.filter((gid) => gid !== groupId) }
          : c
      ),
    }));
  },

  async listSegments(): Promise<CustomerSegment[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .customerSegments.filter((s) => s.companyId === companyId);
  },

  async createSegment(input: {
    name: string;
    description: string;
    matchType: "all" | "any";
    rules: SegmentRule[];
  }): Promise<CustomerSegment> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const segment: CustomerSegment = {
      id: generateId("seg"),
      companyId,
      name: input.name.trim(),
      description: input.description.trim(),
      matchType: input.matchType,
      rules: input.rules,
      createdAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      customerSegments: [segment, ...db.customerSegments],
    }));
    return segment;
  },

  async deleteSegment(segmentId: string): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      customerSegments: db.customerSegments.filter(
        (s) => !(s.id === segmentId && s.companyId === companyId)
      ),
    }));
  },

  async importCustomersCsv(
    rows: Partial<CustomerInput>[]
  ): Promise<{ imported: number; skipped: number }> {
    await simulateDelay(250, 400);
    let imported = 0;
    let skipped = 0;
    for (const row of rows) {
      if (!row.name || !row.mobile) {
        skipped++;
        continue;
      }
      try {
        await this.create({
          name: row.name,
          mobile: row.mobile,
          email: row.email,
          address: row.address || "India",
          city: row.city || "Mumbai",
          state: row.state || "Maharashtra",
          gstin: row.gstin,
          whatsappOptIn: true,
        });
        imported++;
      } catch {
        skipped++;
      }
    }
    return { imported, skipped };
  },
};
