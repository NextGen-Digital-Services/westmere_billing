import { useDemoStore } from "../store/demoStore";
import { CashBookEntry, Expense, ExpenseCategory, PaymentMethod } from "../types";
import { generateId, roundMoney } from "../utils/format";
import {
  createAuditEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";

export interface ExpenseInput {
  title: string;
  category: ExpenseCategory;
  vendorName: string;
  amount: number;
  gstAmount: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  notes?: string;
  attachmentBase64?: string;
  attachmentName?: string;
}

export const expenseService = {
  async list(): Promise<Expense[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .expenses.filter((e) => e.companyId === companyId);
  },

  async create(input: ExpenseInput): Promise<Expense> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const now = new Date().toISOString();
    const expense: Expense = {
      ...input,
      id: generateId("exp"),
      companyId,
      title: input.title.trim(),
      vendorName: input.vendorName.trim(),
      amount: roundMoney(Math.max(0, input.amount)),
      gstAmount: roundMoney(Math.max(0, input.gstAmount)),
      createdBy: user.name,
      createdAt: now,
    };

    const cbEntry: CashBookEntry[] =
      expense.paymentMethod === "Cash"
        ? [
            {
              id: generateId("cb"),
              companyId,
              date: expense.expenseDate,
              type: "out",
              source: "expense",
              referenceId: expense.id,
              description: `Cash expense: ${expense.title}`,
              amount: expense.amount,
              createdBy: user.name,
              createdAt: now,
            },
          ]
        : [];

    useDemoStore.getState().updateDb((db) => ({
      expenses: [expense, ...db.expenses],
      cashBookEntries: [...cbEntry, ...db.cashBookEntries],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "EXPENSE_CREATED",
          entityType: "Expense",
          entityId: expense.id,
          afterSummary: `${expense.title} • ₹${expense.amount}`,
        }),
        ...db.auditLogs,
      ],
    }));
    return expense;
  },

  async update(id: string, patch: Partial<ExpenseInput>): Promise<Expense> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .expenses.find((e) => e.id === id && e.companyId === companyId);
    if (!existing) throw new Error("Expense not found.");

    const updated: Expense = { ...existing, ...patch };
    useDemoStore.getState().updateDb((db) => ({
      expenses: db.expenses.map((e) => (e.id === id ? updated : e)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "EXPENSE_UPDATED",
          entityType: "Expense",
          entityId: id,
          beforeSummary: `₹${existing.amount}`,
          afterSummary: `₹${updated.amount}`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async delete(id: string): Promise<void> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const existing = useDemoStore
      .getState()
      .expenses.find((e) => e.id === id && e.companyId === companyId);
    if (!existing) throw new Error("Expense not found.");

    useDemoStore.getState().updateDb((db) => ({
      expenses: db.expenses.filter((e) => e.id !== id),
      cashBookEntries: db.cashBookEntries.filter((c) => c.referenceId !== id),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "EXPENSE_DELETED",
          entityType: "Expense",
          entityId: id,
          beforeSummary: `${existing.title} (₹${existing.amount})`,
        }),
        ...db.auditLogs,
      ],
    }));
  },

  async listCashBook(): Promise<{
    openingBalance: number;
    entries: CashBookEntry[];
    closingBalance: number;
  }> {
    await simulateDelay();
    const { companyId, settings } = requireActiveTenant();
    const entries = useDemoStore
      .getState()
      .cashBookEntries.filter((c) => c.companyId === companyId)
      .sort((a, b) => b.date.localeCompare(a.date));

    const net = entries.reduce(
      (sum, e) => (e.type === "in" ? sum + e.amount : sum - e.amount),
      0
    );
    return {
      openingBalance: settings.cashBookOpeningBalance,
      entries,
      closingBalance: roundMoney(settings.cashBookOpeningBalance + net),
    };
  },

  async addCashBookEntry(input: {
    date: string;
    type: "in" | "out";
    description: string;
    amount: number;
  }): Promise<CashBookEntry> {
    await simulateDelay();
    const { companyId, user } = requireActiveTenant();
    const entry: CashBookEntry = {
      id: generateId("cb"),
      companyId,
      date: input.date,
      type: input.type,
      source: "manual",
      description: input.description.trim(),
      amount: roundMoney(Math.max(0, input.amount)),
      createdBy: user.name,
      createdAt: new Date().toISOString(),
    };
    useDemoStore.getState().updateDb((db) => ({
      cashBookEntries: [entry, ...db.cashBookEntries],
    }));
    return entry;
  },
};
