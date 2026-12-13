import { useDemoStore } from "../store/demoStore";
import {
  AppNotification,
  AuditLog,
  Company,
  CompanySettings,
  PlanLimits,
  SubscriptionPlan,
  User,
} from "../types";
import { generateId } from "../utils/format";

export function simulateDelay(minMs = 150, maxMs = 280): Promise<void> {
  const ms = minMs + Math.floor(Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function requireActiveTenant(): {
  companyId: string;
  user: User;
  company: Company;
  settings: CompanySettings;
} {
  const state = useDemoStore.getState();
  const { activeCompanyId, activeUserId } = state.auth;
  if (!activeCompanyId || !activeUserId) {
    throw new Error("Authentication required. Please sign in.");
  }
  const company = state.companies.find((c) => c.id === activeCompanyId);
  if (!company) {
    throw new Error("Company workspace not found.");
  }
  if (company.status === "suspended") {
    throw new Error("Account Suspended: Please contact platform support.");
  }
  const user = state.users.find(
    (u) => u.id === activeUserId && u.companyId === activeCompanyId
  );
  if (!user || !user.isActive) {
    throw new Error("User account is inactive or unauthorized.");
  }
  const settings = state.settings.find((s) => s.companyId === activeCompanyId);
  if (!settings) {
    throw new Error("Company settings missing.");
  }
  return { companyId: activeCompanyId, user, company, settings };
}

export function getCompanyPlan(companyId: string): SubscriptionPlan | undefined {
  const state = useDemoStore.getState();
  const sub = state.subscriptions.find((s) => s.companyId === companyId);
  if (!sub) return state.subscriptionPlans[0];
  return (
    state.subscriptionPlans.find((p) => p.id === sub.planId) ??
    state.subscriptionPlans[0]
  );
}

export function assertPlanLimit(
  companyId: string,
  limitKey: keyof PlanLimits,
  currentCount: number,
  resourceLabel: string
): void {
  const plan = getCompanyPlan(companyId);
  if (!plan) return;
  const maxAllowed = plan.limits[limitKey];
  if (currentCount >= maxAllowed) {
    throw new Error(
      `Plan limit reached (${currentCount}/${maxAllowed} ${resourceLabel} on ${plan.name} plan). Upgrade in Settings → Subscription.`
    );
  }
}

export function createAuditEntry(params: {
  companyId: string;
  actorUserId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeSummary?: string;
  afterSummary?: string;
}): AuditLog {
  return {
    id: generateId("audit"),
    ...params,
    createdAt: new Date().toISOString(),
  };
}

export function createNotificationEntry(params: {
  companyId: string;
  type: AppNotification["type"];
  title: string;
  message: string;
  link?: string;
}): AppNotification {
  return {
    id: generateId("notif"),
    ...params,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
}
