"use client";

import { useMemo } from "react";
import { useDemoStore } from "../store/demoStore";
import { ModuleKey, ModulePermission, SpecialPermission } from "../types";
import {
  canAccessModule,
  canSpecial,
  resolveUserPermissions,
} from "../utils/permissions";

export function useAuth() {
  const hydrated = useDemoStore((s) => s._hasHydrated);
  const auth = useDemoStore((s) => s.auth);
  const companies = useDemoStore((s) => s.companies);
  const users = useDemoStore((s) => s.users);
  const roles = useDemoStore((s) => s.roles);
  const settingsList = useDemoStore((s) => s.settings);
  const subscriptions = useDemoStore((s) => s.subscriptions);
  const plans = useDemoStore((s) => s.subscriptionPlans);

  const company = useMemo(
    () => companies.find((c) => c.id === auth.activeCompanyId) ?? null,
    [companies, auth.activeCompanyId]
  );

  const user = useMemo(
    () =>
      users.find(
        (u) => u.id === auth.activeUserId && u.companyId === auth.activeCompanyId
      ) ?? null,
    [users, auth.activeUserId, auth.activeCompanyId]
  );

  const role = useMemo(
    () =>
      roles.find(
        (r) => r.id === user?.roleId && r.companyId === auth.activeCompanyId
      ) ?? null,
    [roles, user?.roleId, auth.activeCompanyId]
  );

  const settings = useMemo(
    () => settingsList.find((s) => s.companyId === auth.activeCompanyId) ?? null,
    [settingsList, auth.activeCompanyId]
  );

  const subscription = useMemo(
    () => subscriptions.find((s) => s.companyId === auth.activeCompanyId) ?? null,
    [subscriptions, auth.activeCompanyId]
  );

  const plan = useMemo(
    () => plans.find((p) => p.id === subscription?.planId) ?? plans[0] ?? null,
    [plans, subscription?.planId]
  );

  const permissions = useMemo(
    () => resolveUserPermissions(user, role),
    [user, role]
  );

  return {
    hydrated,
    isAuthenticated: Boolean(user && company),
    isSuperAdmin: auth.isSuperAdmin,
    superAdminEmail: auth.superAdminEmail,
    user,
    company,
    role,
    settings,
    subscription,
    plan,
    permissions,
    can: (module: ModuleKey, action: keyof ModulePermission = "view") =>
      canAccessModule(permissions, module, action),
    canSpecial: (key: SpecialPermission) => canSpecial(permissions, key),
  };
}
