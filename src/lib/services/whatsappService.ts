import { useDemoStore } from "../store/demoStore";
import {
  AutomationTrigger,
  Campaign,
  CampaignRecipient,
  Customer,
  WhatsAppAutomationLog,
  WhatsAppAutomationRule,
  WhatsAppMessage,
  WhatsAppTemplate,
} from "../types";
import { generateId } from "../utils/format";
import {
  assertPlanLimit,
  createAuditEntry,
  getCompanyPlan,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export function renderTemplateVariables(
  body: string,
  vars: Record<string, string | number | undefined>
): string {
  return body.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{{${key}}}`
  );
}

export const whatsappService = {
  async listTemplates(): Promise<WhatsAppTemplate[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .whatsappTemplates.filter((t) => t.companyId === companyId);
  },

  async createTemplate(input: {
    name: string;
    category: "utility" | "marketing";
    body: string;
  }): Promise<WhatsAppTemplate> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const now = new Date().toISOString();
    const tpl: WhatsAppTemplate = {
      id: generateId("tpl"),
      companyId,
      name: input.name.trim(),
      category: input.category,
      body: input.body.trim(),
      approvalStatus: "Pending",
      createdAt: now,
      updatedAt: now,
    };
    useDemoStore.getState().updateDb((db) => ({
      whatsappTemplates: [tpl, ...db.whatsappTemplates],
    }));
    return tpl;
  },

  async updateTemplate(
    id: string,
    patch: Partial<{ name: string; category: "utility" | "marketing"; body: string }>
  ): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      whatsappTemplates: db.whatsappTemplates.map((t) =>
        t.id === id && t.companyId === companyId
          ? { ...t, ...patch, updatedAt: new Date().toISOString() }
          : t
      ),
    }));
  },

  async submitForApproval(id: string): Promise<WhatsAppTemplate> {
    await simulateDelay(300, 450);
    const { companyId } = requireActiveTenant();
    const state = useDemoStore.getState();
    const tpl = state.whatsappTemplates.find(
      (t) => t.id === id && t.companyId === companyId
    );
    if (!tpl) throw new Error("Template not found.");
    const approved = tpl.body.length >= 15;
    const updated: WhatsAppTemplate = {
      ...tpl,
      approvalStatus: approved ? "Approved" : "Rejected",
      rejectionReason: approved
        ? undefined
        : "Template body too short for Meta Cloud API guidelines.",
      updatedAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      whatsappTemplates: db.whatsappTemplates.map((t) =>
        t.id === id ? updated : t
      ),
    }));
    return updated;
  },

  async deleteTemplate(id: string): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    useDemoStore.getState().updateDb((db) => ({
      whatsappTemplates: db.whatsappTemplates.filter(
        (t) => !(t.id === id && t.companyId === companyId)
      ),
    }));
  },

  async listMessages(): Promise<WhatsAppMessage[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .whatsappMessages.filter((m) => m.companyId === companyId);
  },

  /**
   * Shape matches future Meta WhatsApp Cloud API integration:
   * sendTemplate({ toPhone, templateId, variables, customerId, invoiceId })
   */
  async sendTemplate(params: {
    customerId: string;
    toPhone?: string;
    templateId: string;
    variables: Record<string, string | number | undefined>;
    invoiceId?: string;
    attachmentName?: string;
    campaignId?: string;
  }): Promise<WhatsAppMessage> {
    await simulateDelay(220, 380);
    const { companyId, company, user } = requireActiveTenant();
    const state = useDemoStore.getState();

    const companyMsgs = state.whatsappMessages.filter(
      (m) => m.companyId === companyId
    );
    assertPlanLimit(
      companyId,
      "maxWhatsappMessages",
      companyMsgs.length,
      "WhatsApp messages"
    );

    const customer = state.customers.find(
      (c) => c.id === params.customerId && c.companyId === companyId
    );
    if (!customer) throw new Error("Customer not found.");
    if (!customer.whatsappOptIn) {
      throw new Error(
        `${customer.name} has not opted in for WhatsApp messages. Enable opt-in on their profile first.`
      );
    }

    const template = state.whatsappTemplates.find(
      (t) => t.id === params.templateId && t.companyId === companyId
    );
    if (!template) throw new Error("WhatsApp template not found.");
    if (template.approvalStatus !== "Approved") {
      throw new Error(
        `Template "${template.name}" is ${template.approvalStatus}. Only Approved templates can be sent.`
      );
    }

    const phone = (params.toPhone || customer.whatsappNumber || customer.mobile).trim();
    const validPhone = /^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10));
    const renderedBody = renderTemplateVariables(template.body, {
      customer_name: customer.name,
      company_name: company.name,
      ...params.variables,
    });

    const now = new Date().toISOString();
    const msgId = generateId("wa");

    const message: WhatsAppMessage = {
      id: msgId,
      companyId,
      externalMessageId: `wamid.HBgMOTE${Date.now().toString().slice(-10)}`,
      customerId: customer.id,
      customerName: customer.name,
      toPhone: phone,
      templateId: template.id,
      templateName: template.name,
      renderedBody,
      attachmentName: params.attachmentName,
      invoiceId: params.invoiceId,
      campaignId: params.campaignId,
      status: validPhone ? "Sent" : "Failed",
      errorReason: validPhone
        ? undefined
        : "131026: Invalid Indian mobile number for WhatsApp delivery",
      sentAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      whatsappMessages: [message, ...db.whatsappMessages],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "WHATSAPP_SENT",
          entityType: "WhatsAppMessage",
          entityId: msgId,
          afterSummary: `${template.name} → ${customer.name} (${message.status})`,
        }),
        ...db.auditLogs,
      ],
    }));

    // Simulate realistic Meta Cloud API webhook progression: Sent -> Delivered -> Read
    if (validPhone) {
      setTimeout(() => {
        useDemoStore.getState().updateDb((db) => ({
          whatsappMessages: db.whatsappMessages.map((m) =>
            m.id === msgId
              ? { ...m, status: "Delivered", deliveredAt: new Date().toISOString() }
              : m
          ),
        }));
      }, 900);
      setTimeout(() => {
        useDemoStore.getState().updateDb((db) => ({
          whatsappMessages: db.whatsappMessages.map((m) =>
            m.id === msgId
              ? { ...m, status: "Read", readAt: new Date().toISOString() }
              : m
          ),
        }));
      }, 2200);
    }

    return message;
  },

  async sendDocument(params: {
    customerId: string;
    toPhone?: string;
    templateId: string;
    invoiceId: string;
    attachmentName: string;
    variables: Record<string, string | number | undefined>;
  }): Promise<WhatsAppMessage> {
    return this.sendTemplate(params);
  },

  async listCampaigns(): Promise<Campaign[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .campaigns.filter((c) => c.companyId === companyId);
  },

  async createCampaign(input: {
    name: string;
    templateId: string;
    audienceType: "all" | "group" | "segment" | "category";
    audienceValue: string;
    customerIds: string[];
    scheduledAt?: string;
    couponCode?: string;
  }): Promise<Campaign> {
    await simulateDelay(250, 400);
    const { companyId, company, user } = requireActiveTenant();
    const state = useDemoStore.getState();

    const plan = getCompanyPlan(companyId);
    if (plan && !plan.features.whatsappAutomation) {
      throw new Error(
        `Campaigns require Growth plan or higher (current: ${plan.name}).`
      );
    }

    const template = state.whatsappTemplates.find(
      (t) => t.id === input.templateId && t.companyId === companyId
    );
    if (!template) throw new Error("Template not found.");
    if (template.approvalStatus !== "Approved") {
      throw new Error("Only Approved templates can be used in campaigns.");
    }

    const targets = state.customers.filter(
      (c) => c.companyId === companyId && input.customerIds.includes(c.id)
    );
    const now = new Date().toISOString();
    const campaignId = generateId("camp");

    const recipients: CampaignRecipient[] = [];
    const createdMsgs: WhatsAppMessage[] = [];
    let sentCount = 0;
    let deliveredCount = 0;
    let readCount = 0;
    let failedCount = 0;

    targets.forEach((cust, idx) => {
      if (!cust.whatsappOptIn) {
        failedCount++;
        recipients.push({
          customerId: cust.id,
          customerName: cust.name,
          phone: cust.whatsappNumber,
          status: "Failed",
          errorReason: "Customer opted out of WhatsApp",
        });
        return;
      }
      sentCount++;
      const status = idx % 3 === 0 ? "Read" : "Delivered";
      if (status === "Read") {
        deliveredCount++;
        readCount++;
      } else {
        deliveredCount++;
      }
      recipients.push({
        customerId: cust.id,
        customerName: cust.name,
        phone: cust.whatsappNumber,
        status,
      });
      createdMsgs.push({
        id: generateId("wa"),
        companyId,
        externalMessageId: `wamid.camp.${campaignId}.${idx}`,
        customerId: cust.id,
        customerName: cust.name,
        toPhone: cust.whatsappNumber,
        templateId: template.id,
        templateName: template.name,
        renderedBody: renderTemplateVariables(template.body, {
          customer_name: cust.name,
          company_name: company.name,
          coupon_code: input.couponCode || "WELCOME100",
        }),
        campaignId,
        status: input.scheduledAt ? "Queued" : status,
        sentAt: now,
        deliveredAt: input.scheduledAt ? undefined : now,
        readAt: status === "Read" && !input.scheduledAt ? now : undefined,
      });
    });

    const campaign: Campaign = {
      id: campaignId,
      companyId,
      name: input.name.trim(),
      templateId: template.id,
      templateName: template.name,
      audienceType: input.audienceType,
      audienceValue: input.audienceValue,
      scheduledAt: input.scheduledAt,
      status: input.scheduledAt ? "scheduled" : "completed",
      totalRecipients: targets.length,
      sentCount,
      deliveredCount,
      readCount,
      failedCount,
      recipients,
      createdBy: user.name,
      createdAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      campaigns: [campaign, ...db.campaigns],
      whatsappMessages: [...createdMsgs, ...db.whatsappMessages],
    }));

    return campaign;
  },

  async listAutomations(): Promise<{
    rules: WhatsAppAutomationRule[];
    logs: WhatsAppAutomationLog[];
  }> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const state = useDemoStore.getState();
    return {
      rules: state.whatsappAutomations.filter((r) => r.companyId === companyId),
      logs: state.whatsappAutomationLogs.filter((l) => l.companyId === companyId),
    };
  },

  async toggleAutomation(
    ruleId: string,
    patch: Partial<{ enabled: boolean; templateId: string; frequencyLimitDays: number; requireOptIn: boolean }>
  ): Promise<void> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const plan = getCompanyPlan(companyId);
    if (patch.enabled && plan && !plan.features.whatsappAutomation) {
      throw new Error(
        `WhatsApp automations are not available on the ${plan.name} plan.`
      );
    }
    useDemoStore.getState().updateDb((db) => ({
      whatsappAutomations: db.whatsappAutomations.map((r) =>
        r.id === ruleId && r.companyId === companyId ? { ...r, ...patch } : r
      ),
    }));
  },

  async getServerConfig(): Promise<{
    businessName: string;
    senderNumber: string;
    senderDigits: string;
    businessAccountId: string;
    phoneNumberId: string;
    graphApiVersion: string;
    webhookConfigured: boolean;
    defaultReceivers: string[];
    mode: "live" | "demo";
    hasRealToken: boolean;
  }> {
    const res = await fetch("/api/whatsapp/config", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load WhatsApp server config.");
    const data = await res.json();
    return data.config;
  },

  async sendDirectChat(params: {
    recipients: string[];
    type?: "text" | "template";
    message?: string;
    templateName?: string;
    languageCode?: string;
    templateParameters?: string[];
  }): Promise<{
    ok: boolean;
    mode: "live" | "demo";
    senderNumber: string;
    businessName: string;
    successCount: number;
    failedCount: number;
    results: Array<{
      toPhone: string;
      toDigits: string;
      ok: boolean;
      mode: "live" | "demo";
      status: "Sent" | "Failed";
      externalMessageId: string;
      error?: string;
    }>;
  }> {
    const { companyId, user } = requireActiveTenant();
    const res = await fetch("/api/whatsapp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok && !Array.isArray(data.results)) {
      throw new Error(data.error || "Failed to send WhatsApp message.");
    }

    const now = new Date().toISOString();
    const results = (data.results ?? []) as Array<{
      toPhone: string;
      toDigits: string;
      ok: boolean;
      mode: "live" | "demo";
      status: "Sent" | "Failed";
      externalMessageId: string;
      error?: string;
    }>;

    const newMessages: WhatsAppMessage[] = results.map((r) => ({
      id: generateId("wa"),
      companyId,
      externalMessageId: r.externalMessageId,
      customerId: `direct_${r.toDigits}`,
      customerName: r.toPhone,
      toPhone: r.toPhone,
      templateName:
        params.type === "template"
          ? params.templateName || "Template"
          : "Direct Chat",
      renderedBody:
        params.type === "template"
          ? `[Template: ${params.templateName}] ${(params.templateParameters || []).join(" | ")}`
          : params.message || "",
      status: r.status,
      errorReason: r.error,
      sentAt: now,
    }));

    if (newMessages.length > 0) {
      useDemoStore.getState().updateDb((db) => ({
        whatsappMessages: [...newMessages, ...db.whatsappMessages],
        auditLogs: [
          createAuditEntry({
            companyId,
            actorUserId: user.id,
            actorName: user.name,
            actorRole: user.roleName,
            action: "WHATSAPP_CHAT_SENT",
            entityType: "WhatsAppMessage",
            entityId: newMessages[0].id,
            afterSummary: `${data.mode.toUpperCase()} → ${newMessages.length} receiver(s), ${data.successCount} sent`,
          }),
          ...db.auditLogs,
        ],
      }));
    }

    return data;
  },

  async testConnection(): Promise<{
    ok: boolean;
    latencyMs: number;
    message: string;
    mode?: "live" | "demo";
    senderNumber?: string;
    businessName?: string;
  }> {
    const { companyId, settings } = requireActiveTenant();
    const started = Date.now();
    try {
      const res = await fetch("/api/whatsapp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumberId: settings.whatsappConfig.phoneNumberId,
          businessAccountId: settings.whatsappConfig.businessAccountId,
        }),
      });
      const data = await res.json();
      const now = new Date().toISOString();
      useDemoStore.getState().updateDb((db) => ({
        settings: db.settings.map((s) =>
          s.companyId === companyId
            ? {
                ...s,
                whatsappConfig: {
                  ...s.whatsappConfig,
                  connected: Boolean(data.ok),
                  lastTestedAt: now,
                },
              }
            : s
        ),
      }));
      return {
        ok: Boolean(data.ok),
        latencyMs: data.latencyMs ?? Date.now() - started,
        message: data.message || (data.ok ? "Connected" : "Connection failed"),
        mode: data.mode,
        senderNumber: data.senderNumber,
        businessName: data.businessName,
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - started,
        message:
          err instanceof Error
            ? err.message
            : "Failed to contact /api/whatsapp/test",
      };
    }
  },

  /** Internal helper called by invoiceService/loyaltyService when events happen */
  fireAutomationSync(params: {
    companyId: string;
    companyName: string;
    trigger: AutomationTrigger;
    customer: Customer;
    variables: Record<string, string | number | undefined>;
    invoiceId?: string;
    attachmentName?: string;
  }): void {
    const state = useDemoStore.getState();
    const plan = getCompanyPlan(params.companyId);
    if (plan && !plan.features.whatsappAutomation) return;

    const rule = state.whatsappAutomations.find(
      (r) =>
        r.companyId === params.companyId &&
        r.trigger === params.trigger &&
        r.enabled
    );
    if (!rule) return;

    const now = new Date().toISOString();
    if (rule.requireOptIn && !params.customer.whatsappOptIn) {
      const log: WhatsAppAutomationLog = {
        id: generateId("walog"),
        companyId: params.companyId,
        ruleId: rule.id,
        trigger: params.trigger,
        customerId: params.customer.id,
        customerName: params.customer.name,
        status: "skipped_opt_out",
        detail: "Skipped because customer opted out of WhatsApp updates.",
        createdAt: now,
      };
      useDemoStore.getState().updateDb((db) => ({
        whatsappAutomationLogs: [log, ...db.whatsappAutomationLogs],
      }));
      return;
    }

    const template = state.whatsappTemplates.find(
      (t) => t.id === rule.templateId && t.companyId === params.companyId
    );
    if (!template || template.approvalStatus !== "Approved") return;

    const renderedBody = renderTemplateVariables(template.body, {
      customer_name: params.customer.name,
      company_name: params.companyName,
      ...params.variables,
    });

    const msg: WhatsAppMessage = {
      id: generateId("wa"),
      companyId: params.companyId,
      externalMessageId: `wamid.auto.${Date.now().toString(36)}`,
      customerId: params.customer.id,
      customerName: params.customer.name,
      toPhone: params.customer.whatsappNumber || params.customer.mobile,
      templateId: template.id,
      templateName: template.name,
      renderedBody,
      attachmentName: params.attachmentName,
      invoiceId: params.invoiceId,
      status: "Delivered",
      sentAt: now,
      deliveredAt: now,
    };

    const log: WhatsAppAutomationLog = {
      id: generateId("walog"),
      companyId: params.companyId,
      ruleId: rule.id,
      trigger: params.trigger,
      customerId: params.customer.id,
      customerName: params.customer.name,
      status: "sent",
      detail: `Sent "${template.name}" automatically`,
      createdAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      whatsappMessages: [msg, ...db.whatsappMessages],
      whatsappAutomationLogs: [log, ...db.whatsappAutomationLogs],
      whatsappAutomations: db.whatsappAutomations.map((r) =>
        r.id === rule.id
          ? { ...r, lastFiredAt: now, fireCount: r.fireCount + 1 }
          : r
      ),
    }));
  },
};
