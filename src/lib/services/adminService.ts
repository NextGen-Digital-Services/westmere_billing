import { useDemoStore } from "../store/demoStore";
import {
  Company,
  DataAccessRequest,
  SubscriptionPlan,
  SupportTicket,
} from "../types";
import { generateId } from "../utils/format";
import { createAuditEntry, simulateDelay } from "./serviceHelpers";

export const SUPER_ADMIN_DEMO_EMAIL = "superadmin@westmeresaas.in";
export const SUPER_ADMIN_DEMO_PASS = "Admin@2026";

function requireSuperAdmin(): string {
  const auth = useDemoStore.getState().auth;
  if (!auth.isSuperAdmin || !auth.superAdminEmail) {
    throw new Error("Super Admin authentication required.");
  }
  return auth.superAdminEmail;
}

export const adminService = {
  async loginSuperAdmin(email: string, password: string): Promise<void> {
    await simulateDelay(200, 320);
    if (
      email.trim().toLowerCase() !== SUPER_ADMIN_DEMO_EMAIL ||
      password !== SUPER_ADMIN_DEMO_PASS
    ) {
      throw new Error("Invalid Super Admin credentials.");
    }
    useDemoStore.getState().setAuth({
      isSuperAdmin: true,
      superAdminEmail: SUPER_ADMIN_DEMO_EMAIL,
      activeUserId: null,
      activeCompanyId: null,
    });
  },

  logoutSuperAdmin(): void {
    useDemoStore.getState().setAuth({
      isSuperAdmin: false,
      superAdminEmail: null,
    });
  },

  async getPlatformOverview() {
    await simulateDelay();
    requireSuperAdmin();
    const state = useDemoStore.getState();

    const activeCompanies = state.companies.filter((c) => c.status === "active").length;
    const trialCompanies = state.companies.filter((c) => c.status === "trial").length;
    const suspendedCompanies = state.companies.filter((c) => c.status === "suspended").length;

    const platformRevenue = state.subscriptions.reduce((sum, s) => {
      if (s.status === "suspended") return sum;
      return sum + s.amountInr;
    }, 0);

    const totalStorageMb = state.companies.reduce((s, c) => s + c.storageUsedMb, 0);

    return {
      totalCompanies: state.companies.length,
      activeCompanies,
      trialCompanies,
      suspendedCompanies,
      totalUsers: state.users.length,
      totalInvoices: state.invoices.length,
      platformRevenue,
      totalStorageMb,
      totalWhatsappMessages: state.whatsappMessages.length,
      companies: state.companies,
      subscriptions: state.subscriptions,
      plans: state.subscriptionPlans,
      tickets: state.supportTickets,
      auditLogs: state.auditLogs,
      accessRequests: state.dataAccessRequests,
    };
  },

  async setCompanyStatus(
    companyId: string,
    status: Company["status"]
  ): Promise<void> {
    await simulateDelay();
    const adminEmail = requireSuperAdmin();
    const comp = useDemoStore
      .getState()
      .companies.find((c) => c.id === companyId);
    if (!comp) throw new Error("Company not found.");

    useDemoStore.getState().updateDb((db) => ({
      companies: db.companies.map((c) =>
        c.id === companyId ? { ...c, status } : c
      ),
      subscriptions: db.subscriptions.map((s) =>
        s.companyId === companyId
          ? {
              ...s,
              status:
                status === "suspended"
                  ? "suspended"
                  : status === "trial"
                  ? "trial"
                  : "active",
            }
          : s
      ),
      auditLogs: [
        createAuditEntry({
          companyId: "PLATFORM",
          actorUserId: "super_admin",
          actorName: adminEmail,
          actorRole: "Super Admin",
          action: `COMPANY_${status.toUpperCase()}`,
          entityType: "Company",
          entityId: companyId,
          beforeSummary: comp.status,
          afterSummary: status,
        }),
        ...db.auditLogs,
      ],
    }));
  },

  async changeCompanyPlan(
    companyId: string,
    planId: string,
    trialDaysExtend?: number
  ): Promise<void> {
    await simulateDelay();
    const adminEmail = requireSuperAdmin();
    const state = useDemoStore.getState();
    const plan = state.subscriptionPlans.find((p) => p.id === planId);
    if (!plan) throw new Error("Plan not found.");

    const endDate = new Date(
      Date.now() + (trialDaysExtend ?? 30) * 86400000
    )
      .toISOString()
      .slice(0, 10);

    useDemoStore.getState().updateDb((db) => ({
      subscriptions: db.subscriptions.map((s) =>
        s.companyId === companyId
          ? {
              ...s,
              planId: plan.id,
              tier: plan.tier,
              amountInr: plan.monthlyPriceInr,
              endDate,
              trialEndsAt: trialDaysExtend ? endDate : s.trialEndsAt,
            }
          : s
      ),
      auditLogs: [
        createAuditEntry({
          companyId: "PLATFORM",
          actorUserId: "super_admin",
          actorName: adminEmail,
          actorRole: "Super Admin",
          action: "COMPANY_PLAN_CHANGED",
          entityType: "Subscription",
          entityId: companyId,
          afterSummary: `Plan set to ${plan.name}`,
        }),
        ...db.auditLogs,
      ],
    }));
  },

  async savePlan(plan: SubscriptionPlan): Promise<SubscriptionPlan> {
    await simulateDelay();
    const adminEmail = requireSuperAdmin();
    const exists = useDemoStore
      .getState()
      .subscriptionPlans.some((p) => p.id === plan.id);
    useDemoStore.getState().updateDb((db) => ({
      subscriptionPlans: exists
        ? db.subscriptionPlans.map((p) => (p.id === plan.id ? plan : p))
        : [...db.subscriptionPlans, plan],
      auditLogs: [
        createAuditEntry({
          companyId: "PLATFORM",
          actorUserId: "super_admin",
          actorName: adminEmail,
          actorRole: "Super Admin",
          action: exists ? "PLAN_UPDATED" : "PLAN_CREATED",
          entityType: "SubscriptionPlan",
          entityId: plan.id,
          afterSummary: `${plan.name} (₹${plan.monthlyPriceInr}/mo)`,
        }),
        ...db.auditLogs,
      ],
    }));
    return plan;
  },

  async replyTicket(
    ticketId: string,
    message: string,
    status: SupportTicket["status"]
  ): Promise<void> {
    await simulateDelay();
    requireSuperAdmin();
    const now = new Date().toISOString();
    useDemoStore.getState().updateDb((db) => ({
      supportTickets: db.supportTickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status,
              replies: [
                ...t.replies,
                { sender: "Platform Support", message: message.trim(), createdAt: now },
              ],
            }
          : t
      ),
    }));
  },

  /**
   * PRIVACY RULE: Super Admin cannot view a company's customer/financial records
   * without raising an audited, time-limited Access Request with a reason.
   */
  async requestCompanyDataAccess(
    companyId: string,
    reason: string
  ): Promise<DataAccessRequest> {
    await simulateDelay();
    const adminEmail = requireSuperAdmin();
    if (!reason.trim() || reason.trim().length < 8) {
      throw new Error("Please provide a clear audit reason (min 8 characters).");
    }
    const comp = useDemoStore
      .getState()
      .companies.find((c) => c.id === companyId);
    if (!comp) throw new Error("Company not found.");

    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 60000); // 30 minutes window

    const req: DataAccessRequest = {
      id: generateId("dar"),
      companyId,
      companyName: comp.name,
      requestedBy: adminEmail,
      reason: reason.trim(),
      status: "active",
      expiresAt: expires.toISOString(),
      createdAt: now.toISOString(),
    };

    useDemoStore.getState().updateDb((db) => ({
      dataAccessRequests: [req, ...db.dataAccessRequests],
      auditLogs: [
        createAuditEntry({
          companyId: "PLATFORM",
          actorUserId: "super_admin",
          actorName: adminEmail,
          actorRole: "Super Admin",
          action: "SENSITIVE_DATA_ACCESS_GRANTED",
          entityType: "Company",
          entityId: companyId,
          afterSummary: `Reason: ${reason.trim()} (expires in 30m)`,
        }),
        createAuditEntry({
          companyId,
          actorUserId: "super_admin",
          actorName: adminEmail,
          actorRole: "Super Admin",
          action: "ADMIN_ACCESS_REQUESTED",
          entityType: "DataAccessRequest",
          entityId: req.id,
          afterSummary: `Super Admin viewed internal summary: ${reason.trim()}`,
        }),
        ...db.auditLogs,
      ],
    }));

    return req;
  },

  async revokeDataAccess(requestId: string): Promise<void> {
    await simulateDelay(100, 180);
    requireSuperAdmin();
    useDemoStore.getState().updateDb((db) => ({
      dataAccessRequests: db.dataAccessRequests.map((r) =>
        r.id === requestId ? { ...r, status: "revoked" } : r
      ),
    }));
  },

  async getAuditedCompanySnapshot(companyId: string) {
    await simulateDelay();
    requireSuperAdmin();
    const state = useDemoStore.getState();
    const now = new Date().toISOString();
    const activeGrant = state.dataAccessRequests.find(
      (r) =>
        r.companyId === companyId &&
        r.status === "active" &&
        r.expiresAt > now
    );
    if (!activeGrant) {
      throw new Error("Active audited Access Request required to view tenant financial data.");
    }
    const invoices = state.invoices.filter((i) => i.companyId === companyId);
    const customers = state.customers.filter((c) => c.companyId === companyId);
    const totalSales = invoices
      .filter((i) => i.status !== "Cancelled" && i.status !== "Draft")
      .reduce((s, i) => s + i.grandTotal, 0);

    return {
      grant: activeGrant,
      customerCount: customers.length,
      invoiceCount: invoices.length,
      totalSales,
      recentInvoices: invoices.slice(0, 5),
    };
  },
};
