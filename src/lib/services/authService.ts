import { useDemoStore } from "../store/demoStore";
import {
  BusinessCategory,
  Company,
  CompanySettings,
  PermissionSet,
  Role,
  User,
} from "../types";
import { demoHashPassword, generateId, isValidGstin } from "../utils/format";
import { resolveUserPermissions } from "../utils/permissions";
import {
  createDefaultRolesForCompany,
  createDefaultSettingsForCompany,
  createDefaultTemplatesForCompany,
  createDefaultAutomationsForCompany,
} from "../seed/companySeeder";
import { createAuditEntry, simulateDelay } from "./serviceHelpers";

export interface AuthContextPayload {
  user: User;
  company: Company;
  settings: CompanySettings;
  role: Role;
  permissions: PermissionSet;
}

export interface RegisterCompanyInput {
  companyName: string;
  ownerName: string;
  email: string;
  mobile: string;
  password: string;
  category: BusinessCategory;
  gstin?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  logoBase64?: string;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthContextPayload> {
    await simulateDelay(200, 350);
    const state = useDemoStore.getState();
    const cleanEmail = email.trim().toLowerCase();
    const hash = demoHashPassword(password);

    const user = state.users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.passwordHash === hash
    );
    if (!user) {
      throw new Error("Invalid email or password.");
    }
    if (!user.isActive) {
      throw new Error("Your employee account has been deactivated by the administrator.");
    }

    const company = state.companies.find((c) => c.id === user.companyId);
    if (!company) {
      throw new Error("Workspace not found.");
    }
    if (company.status === "suspended") {
      throw new Error(
        `Account Suspended: "${company.name}" is currently suspended. Contact platform support.`
      );
    }

    const settings = state.settings.find((s) => s.companyId === company.id);
    const role = state.roles.find(
      (r) => r.id === user.roleId && r.companyId === company.id
    );
    if (!settings || !role) {
      throw new Error("Workspace configuration incomplete.");
    }

    const now = new Date().toISOString();
    useDemoStore.getState().updateDb((db) => ({
      users: db.users.map((u) =>
        u.id === user.id ? { ...u, lastLoginAt: now } : u
      ),
      auditLogs: [
        createAuditEntry({
          companyId: company.id,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "USER_LOGIN",
          entityType: "User",
          entityId: user.id,
          afterSummary: `${user.name} (${user.roleName}) signed in`,
        }),
        ...db.auditLogs,
      ],
    }));

    const sessionId = generateId("sess");
    useDemoStore.getState().setAuth({
      activeUserId: user.id,
      activeCompanyId: company.id,
      isSuperAdmin: false,
      superAdminEmail: null,
      sessions: [
        {
          id: sessionId,
          userId: user.id,
          companyId: company.id,
          device: "Web Browser (Demo Session)",
          ip: "103.21.124.88",
          startedAt: now,
          isCurrent: true,
        },
        ...useDemoStore
          .getState()
          .auth.sessions.map((s) => ({ ...s, isCurrent: false }))
          .slice(0, 6),
      ],
    });

    return {
      user: { ...user, lastLoginAt: now },
      company,
      settings,
      role,
      permissions: resolveUserPermissions(user, role),
    };
  },

  async loginAsDemoCompany(
    companyId: "comp_royal" | "comp_urban" = "comp_royal",
    roleEmail?: string
  ): Promise<AuthContextPayload> {
    const email =
      roleEmail ??
      (companyId === "comp_royal"
        ? "owner@royalretail.in"
        : "owner@urbanthreads.in");
    return this.login(email, "Demo@123");
  },

  async registerCompany(input: RegisterCompanyInput): Promise<AuthContextPayload> {
    await simulateDelay(240, 380);
    const state = useDemoStore.getState();
    const cleanEmail = input.email.trim().toLowerCase();

    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }
    if (input.gstin && !isValidGstin(input.gstin)) {
      throw new Error("Invalid GSTIN format. Example: 27AABCR5055K1Z3");
    }

    const companyId = generateId("comp");
    const subId = generateId("sub");
    const prefix = input.companyName
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 3)
      .padEnd(3, "X");

    const now = new Date().toISOString();
    const trialEnd = new Date(Date.now() + 14 * 86400000)
      .toISOString()
      .slice(0, 10);

    const company: Company = {
      id: companyId,
      name: input.companyName.trim(),
      ownerName: input.ownerName.trim(),
      email: cleanEmail,
      mobile: input.mobile.trim(),
      category: input.category,
      gstin: input.gstin?.trim().toUpperCase() || undefined,
      address: input.address.trim(),
      city: input.city.trim(),
      state: input.state,
      pincode: input.pincode.trim(),
      logoBase64: input.logoBase64,
      status: "trial",
      subscriptionId: subId,
      storageUsedMb: 2,
      onboardingCompleted: false,
      onboardingSteps: {
        addedProduct: false,
        addedCustomer: false,
        configuredLoyalty: false,
        createdInvoice: false,
      },
      createdAt: now,
    };

    const roles = createDefaultRolesForCompany(companyId);
    const ownerRole = roles.find((r) => r.name === "Owner")!;
    const settings = createDefaultSettingsForCompany(companyId, prefix, 1);
    const templates = createDefaultTemplatesForCompany(companyId);
    const automations = createDefaultAutomationsForCompany(companyId, templates);

    const ownerUser: User = {
      id: generateId("user"),
      companyId,
      name: input.ownerName.trim(),
      email: cleanEmail,
      mobile: input.mobile.trim(),
      passwordHash: demoHashPassword(input.password),
      roleId: ownerRole.id,
      roleName: "Owner",
      isActive: true,
      isOwner: true,
      lastLoginAt: now,
      createdAt: now,
    };

    const starterPlan = state.subscriptionPlans.find((p) => p.tier === "STARTER")!;
    const subscription = {
      id: subId,
      companyId,
      planId: starterPlan.id,
      tier: "STARTER" as const,
      status: "trial" as const,
      billingCycle: "monthly" as const,
      amountInr: starterPlan.monthlyPriceInr,
      startDate: now.slice(0, 10),
      endDate: trialEnd,
      trialEndsAt: trialEnd,
      autoRenew: true,
      createdAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      companies: [company, ...db.companies],
      settings: [settings, ...db.settings],
      roles: [...roles, ...db.roles],
      users: [ownerUser, ...db.users],
      whatsappTemplates: [...templates, ...db.whatsappTemplates],
      whatsappAutomations: [...automations, ...db.whatsappAutomations],
      subscriptions: [subscription, ...db.subscriptions],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: ownerUser.id,
          actorName: ownerUser.name,
          actorRole: "Owner",
          action: "COMPANY_REGISTERED",
          entityType: "Company",
          entityId: companyId,
          afterSummary: `Registered isolated workspace ${company.name}`,
        }),
        ...db.auditLogs,
      ],
    }));

    useDemoStore.getState().setAuth({
      activeUserId: ownerUser.id,
      activeCompanyId: companyId,
      isSuperAdmin: false,
      superAdminEmail: null,
      sessions: [
        {
          id: generateId("sess"),
          userId: ownerUser.id,
          companyId,
          device: "Web Browser (New Registration)",
          ip: "103.21.124.88",
          startedAt: now,
          isCurrent: true,
        },
      ],
    });

    return {
      user: ownerUser,
      company,
      settings,
      role: ownerRole,
      permissions: resolveUserPermissions(ownerUser, ownerRole),
    };
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean; demoCode: string }> {
    await simulateDelay();
    const state = useDemoStore.getState();
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!exists) {
      throw new Error("No account found with that email address.");
    }
    return { sent: true, demoCode: "482910" };
  },

  async resetPassword(email: string, newPassword: string): Promise<void> {
    await simulateDelay();
    const clean = email.trim().toLowerCase();
    useDemoStore.getState().updateDb((db) => ({
      users: db.users.map((u) =>
        u.email.toLowerCase() === clean
          ? { ...u, passwordHash: demoHashPassword(newPassword) }
          : u
      ),
    }));
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await simulateDelay();
    const state = useDemoStore.getState();
    const user = state.users.find((u) => u.id === state.auth.activeUserId);
    if (!user) throw new Error("Not authenticated.");
    if (user.passwordHash !== demoHashPassword(currentPassword)) {
      throw new Error("Current password is incorrect.");
    }
    useDemoStore.getState().updateDb((db) => ({
      users: db.users.map((u) =>
        u.id === user.id ? { ...u, passwordHash: demoHashPassword(newPassword) } : u
      ),
    }));
  },

  logout(): void {
    useDemoStore.getState().setAuth({
      activeUserId: null,
      activeCompanyId: null,
      isSuperAdmin: false,
      superAdminEmail: null,
    });
  },

  getCurrentContext(): AuthContextPayload | null {
    const state = useDemoStore.getState();
    const { activeCompanyId, activeUserId } = state.auth;
    if (!activeCompanyId || !activeUserId) return null;
    const company = state.companies.find((c) => c.id === activeCompanyId);
    const user = state.users.find(
      (u) => u.id === activeUserId && u.companyId === activeCompanyId
    );
    const settings = state.settings.find((s) => s.companyId === activeCompanyId);
    const role = state.roles.find(
      (r) => r.id === user?.roleId && r.companyId === activeCompanyId
    );
    if (!company || !user || !settings || !role) return null;
    return {
      user,
      company,
      settings,
      role,
      permissions: resolveUserPermissions(user, role),
    };
  },
};
