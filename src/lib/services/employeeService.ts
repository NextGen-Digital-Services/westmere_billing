import { useDemoStore } from "../store/demoStore";
import {
  AppNotification,
  AuditLog,
  Company,
  CompanySettings,
  PermissionSet,
  Role,
  RoleName,
  User,
} from "../types";
import { demoHashPassword, generateId } from "../utils/format";
import {
  assertPlanLimit,
  createAuditEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export const employeeService = {
  async listEmployees(): Promise<User[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .users.filter((u) => u.companyId === companyId);
  },

  async listRoles(): Promise<Role[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .roles.filter((r) => r.companyId === companyId);
  },

  async createEmployee(input: {
    name: string;
    email: string;
    mobile: string;
    password: string;
    roleName: RoleName;
  }): Promise<User> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();

    const companyUsers = state.users.filter((u) => u.companyId === companyId);
    assertPlanLimit(companyId, "maxUsers", companyUsers.length, "team users");

    const cleanEmail = input.email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error("This email is already registered.");
    }

    const role = state.roles.find(
      (r) => r.companyId === companyId && r.name === input.roleName
    );
    if (!role) throw new Error("Role not found.");

    const emp: User = {
      id: generateId("emp"),
      companyId,
      name: input.name.trim(),
      email: cleanEmail,
      mobile: input.mobile.trim(),
      passwordHash: demoHashPassword(input.password),
      roleId: role.id,
      roleName: role.name,
      isActive: true,
      isOwner: false,
      createdAt: new Date().toISOString(),
    };

    useDemoStore.getState().updateDb((db) => ({
      users: [emp, ...db.users],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "EMPLOYEE_CREATED",
          entityType: "User",
          entityId: emp.id,
          afterSummary: `${emp.name} (${emp.roleName})`,
        }),
        ...db.auditLogs,
      ],
    }));
    return emp;
  },

  async updateEmployee(
    id: string,
    patch: Partial<{
      name: string;
      mobile: string;
      roleName: RoleName;
      isActive: boolean;
      customPermissions: Partial<PermissionSet>;
    }>
  ): Promise<User> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existing = state.users.find(
      (u) => u.id === id && u.companyId === companyId
    );
    if (!existing) throw new Error("Employee not found.");
    if (existing.isOwner && patch.isActive === false) {
      throw new Error("Cannot deactivate the company owner.");
    }

    const role = patch.roleName
      ? state.roles.find(
          (r) => r.companyId === companyId && r.name === patch.roleName
        )
      : undefined;

    const updated: User = {
      ...existing,
      ...patch,
      roleId: role ? role.id : existing.roleId,
    };

    useDemoStore.getState().updateDb((db) => ({
      users: db.users.map((u) => (u.id === id ? updated : u)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "EMPLOYEE_UPDATED",
          entityType: "User",
          entityId: id,
          afterSummary: `${updated.name} • ${updated.roleName} • ${updated.isActive ? "Active" : "Inactive"}`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async updateRolePermissions(
    roleId: string,
    permissions: PermissionSet
  ): Promise<Role> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .roles.find((r) => r.id === roleId && r.companyId === companyId);
    if (!existing) throw new Error("Role not found.");

    const updated = { ...existing, permissions };
    useDemoStore.getState().updateDb((db) => ({
      roles: db.roles.map((r) => (r.id === roleId ? updated : r)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "ROLE_PERMISSIONS_UPDATED",
          entityType: "Role",
          entityId: roleId,
          afterSummary: `Updated permissions matrix for ${existing.name}`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async listActivityLogs(): Promise<AuditLog[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .auditLogs.filter((l) => l.companyId === companyId);
  },

  async listNotifications(): Promise<AppNotification[]> {
    await simulateDelay(100, 180);
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .notifications.filter((n) => n.companyId === companyId);
  },

  async markNotificationRead(id: string): Promise<void> {
    await simulateDelay(60, 120);
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      notifications: db.notifications.map((n) =>
        n.id === id && n.companyId === companyId ? { ...n, isRead: true } : n
      ),
    }));
  },

  async markAllNotificationsRead(): Promise<void> {
    await simulateDelay(100, 160);
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      notifications: db.notifications.map((n) =>
        n.companyId === companyId ? { ...n, isRead: true } : n
      ),
    }));
  },

  async clearNotifications(): Promise<void> {
    await simulateDelay(100, 160);
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      notifications: db.notifications.filter((n) => n.companyId !== companyId),
    }));
  },

  async updateCompanyProfile(patch: Partial<Company>): Promise<Company> {
    await simulateDelay();
    const { companyId, company, user } = requireActiveTenant();
    const updated = { ...company, ...patch };
    useDemoStore.getState().updateDb((db) => ({
      companies: db.companies.map((c) => (c.id === companyId ? updated : c)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "COMPANY_PROFILE_UPDATED",
          entityType: "Company",
          entityId: companyId,
          afterSummary: `Updated company profile (${updated.name})`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async updateSettings(patch: Partial<CompanySettings>): Promise<CompanySettings> {
    await simulateDelay();
    const { companyId, settings, user } = requireActiveTenant();
    const updated = { ...settings, ...patch };
    useDemoStore.getState().updateDb((db) => ({
      settings: db.settings.map((s) => (s.companyId === companyId ? updated : s)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "SETTINGS_UPDATED",
          entityType: "CompanySettings",
          entityId: settings.id,
          afterSummary: `Updated company configuration`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async upgradeSubscription(
    planId: string,
    billingCycle: "monthly" | "annual"
  ): Promise<void> {
    await simulateDelay(240, 380);
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const plan = state.subscriptionPlans.find((p) => p.id === planId);
    if (!plan) throw new Error("Plan not found.");

    const now = new Date().toISOString().slice(0, 10);
    const end = new Date(
      Date.now() + (billingCycle === "annual" ? 365 : 30) * 86400000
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
              status: "active",
              billingCycle,
              amountInr:
                billingCycle === "annual"
                  ? plan.annualPriceInr
                  : plan.monthlyPriceInr,
              startDate: now,
              endDate: end,
            }
          : s
      ),
      companies: db.companies.map((c) =>
        c.id === companyId ? { ...c, status: "active" } : c
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "SUBSCRIPTION_UPGRADED",
          entityType: "Subscription",
          entityId: companyId,
          afterSummary: `Switched to ${plan.name} (${billingCycle})`,
        }),
        ...db.auditLogs,
      ],
    }));
  },
};
