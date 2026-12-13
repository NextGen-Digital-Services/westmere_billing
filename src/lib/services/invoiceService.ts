import { useDemoStore } from "../store/demoStore";
import {
  CashBookEntry,
  CreditNote,
  CustomerCategory,
  Invoice,
  InvoiceStatus,
  LoyaltyTransaction,
  Payment,
  PaymentMethod,
  StockMovement,
} from "../types";
import { validateAndComputeCoupon } from "../utils/coupon";
import { generateId, roundMoney } from "../utils/format";
import { calculateInvoiceTotals, InvoiceLineInput } from "../utils/gst";
import { formatInvoiceNumber } from "../utils/invoiceNumber";
import {
  calculateLoyaltyPointsEarned,
  validateLoyaltyRedemption,
} from "../utils/loyalty";
import {
  assertPlanLimit,
  createAuditEntry,
  createNotificationEntry,
  requireActiveTenant,
  simulateDelay,
} from "./serviceHelpers";
import { whatsappService } from "./whatsappService";

export interface SplitPaymentInput {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface CreateInvoiceInput {
  idempotencyKey: string;
  customerId: string;
  placeOfSupplyState: string;
  invoiceDate?: string;
  dueDate: string;
  items: InvoiceLineInput[];
  invoiceDiscountType: "percentage" | "fixed";
  invoiceDiscountValue: number;
  couponCode?: string;
  loyaltyPointsToRedeem: number;
  shippingCharges: number;
  additionalCharges: number;
  payments: SplitPaymentInput[];
  notes?: string;
  saveAsDraft?: boolean;
}

export const invoiceService = {
  async list(): Promise<Invoice[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    const today = new Date().toISOString().slice(0, 10);
    // Compute overdue automatically if due date passed and pending > 0
    return useDemoStore
      .getState()
      .invoices.filter((i) => i.companyId === companyId)
      .map((inv) => {
        if (
          (inv.status === "Unpaid" || inv.status === "Partially Paid") &&
          inv.pendingAmount > 0 &&
          inv.dueDate.slice(0, 10) < today
        ) {
          return { ...inv, status: "Overdue" as InvoiceStatus };
        }
        return inv;
      });
  },

  async getById(id: string): Promise<Invoice | null> {
    await simulateDelay(100, 180);
    const { companyId } = requireActiveTenant();
    const inv = useDemoStore
      .getState()
      .invoices.find((i) => i.id === id && i.companyId === companyId);
    if (!inv) return null;
    const today = new Date().toISOString().slice(0, 10);
    if (
      (inv.status === "Unpaid" || inv.status === "Partially Paid") &&
      inv.pendingAmount > 0 &&
      inv.dueDate.slice(0, 10) < today
    ) {
      return { ...inv, status: "Overdue" };
    }
    return inv;
  },

  async listPayments(): Promise<Payment[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .payments.filter((p) => p.companyId === companyId);
  },

  async listCreditNotes(): Promise<CreditNote[]> {
    await simulateDelay();
    const { companyId } = requireActiveTenant();
    return useDemoStore
      .getState()
      .creditNotes.filter((cn) => cn.companyId === companyId);
  },

  async create(input: CreateInvoiceInput): Promise<Invoice> {
    await simulateDelay(240, 380);
    const { companyId, user, company, settings } = requireActiveTenant();
    const state = useDemoStore.getState();

    // 1. Duplicate-submit protection
    const duplicate = state.invoices.find(
      (i) =>
        i.companyId === companyId && i.idempotencyKey === input.idempotencyKey
    );
    if (duplicate) {
      return duplicate;
    }

    // 2. Plan monthly invoice limit check
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthCount = state.invoices.filter(
      (i) => i.companyId === companyId && i.invoiceDate.startsWith(thisMonth)
    ).length;
    assertPlanLimit(companyId, "maxInvoicesPerMonth", monthCount, "monthly invoices");

    // 3. Validate customer & line items
    const customer = state.customers.find(
      (c) => c.id === input.customerId && c.companyId === companyId
    );
    if (!customer) throw new Error("Please select a valid customer.");
    if (!input.items.length) throw new Error("Add at least one item to the bill.");

    const companyProducts = state.products.filter(
      (p) => p.companyId === companyId
    );
    for (const line of input.items) {
      if (line.quantity <= 0) {
        throw new Error(`Quantity for "${line.productName}" must be at least 1.`);
      }
      const prod = companyProducts.find((p) => p.id === line.productId);
      if (!prod) {
        throw new Error(`Product "${line.productName}" no longer exists.`);
      }
      if (!input.saveAsDraft && prod.stock < line.quantity) {
        throw new Error(
          `Insufficient stock for "${prod.name}" (available: ${prod.stock}).`
        );
      }
    }

    // 4. Server-side coupon validation & computation
    const rawLineSubtotal = input.items.reduce(
      (sum, l) => sum + l.unitPrice * l.quantity * (1 - (l.discountPercent || 0) / 100),
      0
    );
    let couponId: string | undefined;
    let couponCode: string | undefined;
    let couponDiscount = 0;
    let couponBonusPoints = 0;
    let effectiveShipping = Math.max(0, input.shippingCharges || 0);

    if (input.couponCode && input.couponCode.trim()) {
      const cartItems = input.items.map((l) => ({
        product: companyProducts.find((p) => p.id === l.productId)!,
        quantity: l.quantity,
        lineSubtotal: l.unitPrice * l.quantity,
      }));
      const couponCheck = validateAndComputeCoupon({
        code: input.couponCode,
        coupons: state.coupons.filter((c) => c.companyId === companyId),
        redemptions: state.couponRedemptions.filter(
          (r) => r.companyId === companyId
        ),
        customer,
        cartItems,
        subtotal: rawLineSubtotal,
        shippingCharges: effectiveShipping,
      });
      if (!couponCheck.valid) {
        throw new Error(couponCheck.error || "Invalid coupon.");
      }
      couponId = couponCheck.coupon?.id;
      couponCode = couponCheck.coupon?.code;
      couponBonusPoints = couponCheck.bonusPoints;
      if (couponCheck.waiveShipping) {
        effectiveShipping = 0;
      } else {
        couponDiscount = couponCheck.discountAmount;
      }
    }

    // 5. Server-side loyalty validation & computation
    const loyAccount = state.loyaltyAccounts.find(
      (a) => a.customerId === customer.id && a.companyId === companyId
    );
    let loyaltyDiscount = 0;
    const requestedPts = Math.max(0, Math.round(input.loyaltyPointsToRedeem || 0));

    if (requestedPts > 0) {
      const preLoyCalc = calculateInvoiceTotals({
        items: input.items,
        companyState: company.state,
        placeOfSupplyState: input.placeOfSupplyState || customer.state,
        pricesIncludeTax: settings.pricesIncludeTax,
        gstEnabled: settings.gstEnabled,
        invoiceDiscountType: input.invoiceDiscountType,
        invoiceDiscountValue: input.invoiceDiscountValue,
        couponDiscount,
        loyaltyDiscount: 0,
        shippingCharges: effectiveShipping,
        additionalCharges: input.additionalCharges,
      });
      const loyCheck = validateLoyaltyRedemption(
        requestedPts,
        loyAccount,
        preLoyCalc.grandTotal,
        settings.loyaltyRules
      );
      if (!loyCheck.valid) {
        throw new Error(loyCheck.error || "Invalid loyalty points redemption.");
      }
      loyaltyDiscount = loyCheck.discountAmount;
    }

    // 6. Authoritative GST & Grand Total calculation
    const calc = calculateInvoiceTotals({
      items: input.items,
      companyState: company.state,
      placeOfSupplyState: input.placeOfSupplyState || customer.state,
      pricesIncludeTax: settings.pricesIncludeTax,
      gstEnabled: settings.gstEnabled,
      invoiceDiscountType: input.invoiceDiscountType,
      invoiceDiscountValue: input.invoiceDiscountValue,
      couponDiscount,
      loyaltyDiscount,
      shippingCharges: effectiveShipping,
      additionalCharges: input.additionalCharges,
    });

    const now = new Date();
    const nowISO = now.toISOString();
    const invoiceId = generateId("inv");
    const seqNum = settings.nextInvoiceNumber;
    const invoiceNumber = formatInvoiceNumber(settings, seqNum, now);

    const validPayments = input.saveAsDraft
      ? []
      : input.payments.filter((p) => p.amount > 0);
    const paidAmount = roundMoney(
      Math.min(
        calc.grandTotal,
        validPayments.reduce((s, p) => s + p.amount, 0)
      )
    );
    const pendingAmount = roundMoney(Math.max(0, calc.grandTotal - paidAmount));

    let status: InvoiceStatus = "Unpaid";
    if (input.saveAsDraft) {
      status = "Draft";
    } else if (pendingAmount === 0) {
      status = "Paid";
    } else if (paidAmount > 0) {
      status = "Partially Paid";
    }

    const earnedPoints =
      !input.saveAsDraft
        ? calculateLoyaltyPointsEarned(
            calc.grandTotal,
            settings.loyaltyRules
          ) + couponBonusPoints
        : 0;

    const invoice: Invoice = {
      id: invoiceId,
      companyId,
      invoiceNumber,
      idempotencyKey: input.idempotencyKey,
      customerId: customer.id,
      customerName: customer.name,
      customerMobile: customer.mobile,
      customerGstin: customer.gstin,
      customerAddress: `${customer.address}, ${customer.city}`,
      customerState: customer.state,
      placeOfSupplyState: input.placeOfSupplyState || customer.state,
      isInterState: calc.isInterState,
      invoiceDate: input.invoiceDate || nowISO,
      dueDate: input.dueDate || nowISO,
      status,
      items: calc.items.map((item, idx) => ({
        ...item,
        id: `${invoiceId}_item_${idx + 1}`,
        invoiceId,
        companyId,
      })),
      subtotal: calc.subtotal,
      itemDiscountTotal: calc.itemDiscountTotal,
      invoiceDiscountType: input.invoiceDiscountType,
      invoiceDiscountValue: input.invoiceDiscountValue,
      invoiceDiscountAmount: calc.invoiceDiscountAmount,
      couponId,
      couponCode,
      couponDiscount,
      loyaltyPointsRedeemed: requestedPts,
      loyaltyDiscount,
      loyaltyPointsEarned: earnedPoints,
      taxableTotal: calc.taxableTotal,
      cgstTotal: calc.cgstTotal,
      sgstTotal: calc.sgstTotal,
      igstTotal: calc.igstTotal,
      shippingCharges: effectiveShipping,
      additionalCharges: Math.max(0, input.additionalCharges || 0),
      roundOff: calc.roundOff,
      grandTotal: calc.grandTotal,
      paidAmount,
      pendingAmount,
      notes: input.notes,
      createdByUserId: user.id,
      createdByName: user.name,
      createdAt: nowISO,
      updatedAt: nowISO,
    };

    // Atomic state update (all 9 side effects)
    const newPayments: Payment[] = validPayments.map((p, idx) => ({
      id: generateId("pay"),
      companyId,
      invoiceId,
      invoiceNumber,
      customerId: customer.id,
      customerName: customer.name,
      idempotencyKey: `${input.idempotencyKey}_pay_${idx}`,
      amount: roundMoney(p.amount),
      method: p.method,
      reference: p.reference,
      status: "completed",
      paymentDate: nowISO,
      createdBy: user.name,
      createdAt: nowISO,
    }));

    const newCashBookEntries: CashBookEntry[] = newPayments
      .filter((p) => p.method === "Cash")
      .map((p) => ({
        id: generateId("cb"),
        companyId,
        date: nowISO.slice(0, 10),
        type: "in",
        source: "invoice_payment",
        referenceId: p.id,
        description: `Cash receipt for ${invoiceNumber} (${customer.name})`,
        amount: p.amount,
        createdBy: user.name,
        createdAt: nowISO,
      }));

    const stockMovements: StockMovement[] = [];
    const lowStockNotifs: ReturnType<typeof createNotificationEntry>[] = [];

    const updatedProducts = state.products.map((prod) => {
      if (prod.companyId !== companyId || input.saveAsDraft) return prod;
      const qtySold = input.items
        .filter((l) => l.productId === prod.id)
        .reduce((s, l) => s + l.quantity, 0);
      if (qtySold <= 0) return prod;
      const newStock = Math.max(0, prod.stock - qtySold);
      stockMovements.push({
        id: generateId("sm"),
        companyId,
        productId: prod.id,
        productName: prod.name,
        type: "sale",
        quantityDelta: -qtySold,
        previousStock: prod.stock,
        newStock,
        referenceId: invoiceId,
        referenceNumber: invoiceNumber,
        reason: `Sold on ${invoiceNumber}`,
        createdBy: user.name,
        createdAt: nowISO,
      });
      if (newStock <= prod.lowStockThreshold) {
        lowStockNotifs.push(
          createNotificationEntry({
            companyId,
            type: "low_stock",
            title: `Low stock alert: ${prod.name}`,
            message: `${newStock} ${prod.unit} remaining after ${invoiceNumber}.`,
            link: "/app/products/stock",
          })
        );
      }
      return { ...prod, stock: newStock };
    });

    // Loyalty ledger updates (never double-credited via idempotencyKey)
    const newLoyTxs: LoyaltyTransaction[] = [];
    let updatedLoyAccounts = state.loyaltyAccounts;
    if (!input.saveAsDraft && (requestedPts > 0 || earnedPoints > 0)) {
      const acc = loyAccount ?? {
        id: generateId("loy"),
        companyId,
        customerId: customer.id,
        pointsBalance: 0,
        totalEarned: 0,
        totalRedeemed: 0,
        totalExpired: 0,
        updatedAt: nowISO,
      };
      let runningBal = acc.pointsBalance;
      if (requestedPts > 0) {
        runningBal = Math.max(0, runningBal - requestedPts);
        newLoyTxs.push({
          id: generateId("ltx"),
          companyId,
          loyaltyAccountId: acc.id,
          customerId: customer.id,
          customerName: customer.name,
          type: "redeem",
          pointsDelta: -requestedPts,
          runningBalance: runningBal,
          invoiceId,
          invoiceNumber,
          idempotencyKey: `redeem_${invoiceId}`,
          reason: `Redeemed on ${invoiceNumber}`,
          createdBy: user.name,
          createdAt: nowISO,
        });
      }
      if (earnedPoints > 0) {
        runningBal += earnedPoints;
        const expDate = new Date(
          Date.now() + settings.loyaltyRules.expiryDays * 86400000
        )
          .toISOString()
          .slice(0, 10);
        newLoyTxs.push({
          id: generateId("ltx"),
          companyId,
          loyaltyAccountId: acc.id,
          customerId: customer.id,
          customerName: customer.name,
          type: "earn",
          pointsDelta: earnedPoints,
          runningBalance: runningBal,
          invoiceId,
          invoiceNumber,
          idempotencyKey: `earn_${invoiceId}`,
          reason: `Earned on ${invoiceNumber}`,
          expiresAt: expDate,
          createdBy: user.name,
          createdAt: nowISO,
        });
      }
      const nextAcc = {
        ...acc,
        pointsBalance: runningBal,
        totalEarned: acc.totalEarned + earnedPoints,
        totalRedeemed: acc.totalRedeemed + requestedPts,
        updatedAt: nowISO,
      };
      updatedLoyAccounts = loyAccount
        ? state.loyaltyAccounts.map((a) => (a.id === acc.id ? nextAcc : a))
        : [nextAcc, ...state.loyaltyAccounts];
    }

    // Customer stats & auto-category upgrade
    const newTotalInvoices = input.saveAsDraft
      ? customer.totalInvoices
      : customer.totalInvoices + 1;
    const newTotalSpent = input.saveAsDraft
      ? customer.totalSpent
      : roundMoney(customer.totalSpent + calc.grandTotal);
    const newTotalPurchases = input.saveAsDraft
      ? customer.totalPurchases
      : customer.totalPurchases + input.items.reduce((s, l) => s + l.quantity, 0);
    const newPending = input.saveAsDraft
      ? customer.pendingAmount
      : roundMoney(customer.pendingAmount + pendingAmount);

    let nextCategory: CustomerCategory = customer.category;
    if (!customer.manualCategoryOverride && !input.saveAsDraft) {
      if (newTotalSpent >= settings.customerCategoryRules.premiumMinSpend) {
        nextCategory = "Premium";
      } else if (newTotalSpent >= settings.customerCategoryRules.vipMinSpend) {
        nextCategory = "VIP";
      } else if (newTotalSpent >= settings.customerCategoryRules.highValueMinSpend) {
        nextCategory = "High Value";
      } else if (
        newTotalInvoices >= settings.customerCategoryRules.regularMinInvoices
      ) {
        nextCategory = "Regular";
      }
    }

    useDemoStore.getState().updateDb((db) => ({
      invoices: [invoice, ...db.invoices],
      settings: db.settings.map((s) =>
        s.companyId === companyId
          ? { ...s, nextInvoiceNumber: seqNum + 1 }
          : s
      ),
      products: updatedProducts,
      stockMovements: [...stockMovements, ...db.stockMovements],
      payments: [...newPayments, ...db.payments],
      cashBookEntries: [...newCashBookEntries, ...db.cashBookEntries],
      loyaltyAccounts: updatedLoyAccounts,
      loyaltyTransactions: [...newLoyTxs, ...db.loyaltyTransactions],
      coupons:
        couponId && !input.saveAsDraft
          ? db.coupons.map((c) =>
              c.id === couponId ? { ...c, usedCount: c.usedCount + 1 } : c
            )
          : db.coupons,
      couponRedemptions:
        couponId && !input.saveAsDraft
          ? [
              {
                id: generateId("cr"),
                companyId,
                couponId,
                couponCode: couponCode!,
                customerId: customer.id,
                customerName: customer.name,
                invoiceId,
                invoiceNumber,
                idempotencyKey: `cr_${invoiceId}`,
                discountAmount: couponDiscount,
                redeemedAt: nowISO,
              },
              ...db.couponRedemptions,
            ]
          : db.couponRedemptions,
      customers: db.customers.map((c) =>
        c.id === customer.id
          ? {
              ...c,
              totalInvoices: newTotalInvoices,
              totalSpent: newTotalSpent,
              totalPurchases: newTotalPurchases,
              pendingAmount: newPending,
              averageOrderValue:
                newTotalInvoices > 0
                  ? roundMoney(newTotalSpent / newTotalInvoices)
                  : 0,
              lastPurchaseAt: input.saveAsDraft ? c.lastPurchaseAt : nowISO,
              category: nextCategory,
            }
          : c
      ),
      companies: db.companies.map((c) =>
        c.id === companyId && !company.onboardingSteps.createdInvoice
          ? {
              ...c,
              onboardingSteps: { ...c.onboardingSteps, createdInvoice: true },
            }
          : c
      ),
      notifications: [
        createNotificationEntry({
          companyId,
          type: "payment",
          title: `Invoice ${invoiceNumber} ${input.saveAsDraft ? "saved as draft" : "completed"}`,
          message: `${customer.name} • ₹${calc.grandTotal.toLocaleString("en-IN")} (${status})`,
          link: `/app/invoices/${invoiceId}`,
        }),
        ...lowStockNotifs,
        ...db.notifications,
      ],
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: input.saveAsDraft ? "INVOICE_DRAFT_SAVED" : "INVOICE_CREATED",
          entityType: "Invoice",
          entityId: invoiceId,
          afterSummary: `${invoiceNumber} • ₹${calc.grandTotal} • ${status}`,
        }),
        ...db.auditLogs,
      ],
    }));

    // 9. Fire WhatsApp automations when completed
    if (!input.saveAsDraft) {
      const updatedAcc = useDemoStore
        .getState()
        .loyaltyAccounts.find((a) => a.customerId === customer.id);
      whatsappService.fireAutomationSync({
        companyId,
        companyName: company.name,
        trigger: "new_invoice",
        customer,
        invoiceId,
        attachmentName: `${invoiceNumber}.pdf`,
        variables: {
          invoice_number: invoiceNumber,
          invoice_amount: `₹${calc.grandTotal.toLocaleString("en-IN")}`,
          pending_amount: `₹${pendingAmount.toLocaleString("en-IN")}`,
          loyalty_points: updatedAcc?.pointsBalance ?? 0,
        },
      });
      if (earnedPoints > 0) {
        whatsappService.fireAutomationSync({
          companyId,
          companyName: company.name,
          trigger: "points_earned",
          customer,
          invoiceId,
          variables: {
            invoice_number: invoiceNumber,
            loyalty_points: updatedAcc?.pointsBalance ?? 0,
          },
        });
      }
    }

    return invoice;
  },

  async recordPayment(params: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    reference?: string;
    notes?: string;
  }): Promise<Invoice> {
    await simulateDelay();
    const { companyId, user, company } = requireActiveTenant();
    const state = useDemoStore.getState();
    const invoice = state.invoices.find(
      (i) => i.id === params.invoiceId && i.companyId === companyId
    );
    if (!invoice) throw new Error("Invoice not found.");
    if (invoice.status === "Cancelled" || invoice.status === "Refunded") {
      throw new Error(`Cannot record payment on a ${invoice.status} invoice.`);
    }
    const payAmt = roundMoney(Math.min(invoice.pendingAmount, params.amount));
    if (payAmt <= 0) throw new Error("Payment amount must be greater than zero.");

    const now = new Date().toISOString();
    const payment: Payment = {
      id: generateId("pay"),
      companyId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      idempotencyKey: generateId("idem_pay"),
      amount: payAmt,
      method: params.method,
      reference: params.reference,
      notes: params.notes,
      status: "completed",
      paymentDate: now,
      createdBy: user.name,
      createdAt: now,
    };

    const newPaid = roundMoney(invoice.paidAmount + payAmt);
    const newPending = roundMoney(Math.max(0, invoice.grandTotal - newPaid));
    const newStatus: InvoiceStatus =
      newPending === 0 ? "Paid" : "Partially Paid";

    const updatedInvoice: Invoice = {
      ...invoice,
      paidAmount: newPaid,
      pendingAmount: newPending,
      status: newStatus,
      updatedAt: now,
    };

    const cbEntry: CashBookEntry[] =
      params.method === "Cash"
        ? [
            {
              id: generateId("cb"),
              companyId,
              date: now.slice(0, 10),
              type: "in",
              source: "invoice_payment",
              referenceId: payment.id,
              description: `Payment against ${invoice.invoiceNumber}`,
              amount: payAmt,
              createdBy: user.name,
              createdAt: now,
            },
          ]
        : [];

    useDemoStore.getState().updateDb((db) => ({
      invoices: db.invoices.map((i) =>
        i.id === invoice.id ? updatedInvoice : i
      ),
      payments: [payment, ...db.payments],
      cashBookEntries: [...cbEntry, ...db.cashBookEntries],
      customers: db.customers.map((c) =>
        c.id === invoice.customerId
          ? {
              ...c,
              pendingAmount: roundMoney(Math.max(0, c.pendingAmount - payAmt)),
            }
          : c
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "PAYMENT_RECORDED",
          entityType: "Payment",
          entityId: payment.id,
          afterSummary: `${invoice.invoiceNumber} • ₹${payAmt} via ${params.method}`,
        }),
        ...db.auditLogs,
      ],
    }));

    const customer = state.customers.find((c) => c.id === invoice.customerId);
    if (customer) {
      whatsappService.fireAutomationSync({
        companyId,
        companyName: company.name,
        trigger: "payment_received",
        customer,
        invoiceId: invoice.id,
        variables: {
          invoice_number: invoice.invoiceNumber,
          invoice_amount: `₹${invoice.grandTotal.toLocaleString("en-IN")}`,
          pending_amount: `₹${newPending.toLocaleString("en-IN")}`,
        },
      });
    }

    return updatedInvoice;
  },

  async cancelInvoice(invoiceId: string, reason: string): Promise<Invoice> {
    await simulateDelay(220, 360);
    const { companyId, user } = requireActiveTenant();
    const state = useDemoStore.getState();
    const invoice = state.invoices.find(
      (i) => i.id === invoiceId && i.companyId === companyId
    );
    if (!invoice) throw new Error("Invoice not found.");
    if (invoice.status === "Cancelled" || invoice.status === "Refunded") {
      throw new Error(`Invoice is already ${invoice.status}.`);
    }

    const now = new Date().toISOString();
    const wasDraft = invoice.status === "Draft";
    const reversalMovements: StockMovement[] = [];

    const updatedProducts = wasDraft
      ? state.products
      : state.products.map((prod) => {
          if (prod.companyId !== companyId) return prod;
          const qtyToRestore = invoice.items
            .filter((it) => it.productId === prod.id)
            .reduce((s, it) => s + it.quantity, 0);
          if (qtyToRestore <= 0) return prod;
          const newStock = prod.stock + qtyToRestore;
          reversalMovements.push({
            id: generateId("sm"),
            companyId,
            productId: prod.id,
            productName: prod.name,
            type: "cancel_reversal",
            quantityDelta: qtyToRestore,
            previousStock: prod.stock,
            newStock,
            referenceId: invoice.id,
            referenceNumber: invoice.invoiceNumber,
            reason: `Reversed on cancel of ${invoice.invoiceNumber}`,
            createdBy: user.name,
            createdAt: now,
          });
          return { ...prod, stock: newStock };
        });

    // Reverse loyalty earned & redeemed
    const loyReversals: LoyaltyTransaction[] = [];
    const acc = state.loyaltyAccounts.find(
      (a) => a.customerId === invoice.customerId && a.companyId === companyId
    );
    let updatedLoyAccs = state.loyaltyAccounts;
    if (!wasDraft && acc) {
      let bal = acc.pointsBalance;
      const netDelta =
        invoice.loyaltyPointsRedeemed - invoice.loyaltyPointsEarned;
      if (netDelta !== 0) {
        bal = Math.max(0, bal + netDelta);
        loyReversals.push({
          id: generateId("ltx"),
          companyId,
          loyaltyAccountId: acc.id,
          customerId: invoice.customerId,
          customerName: invoice.customerName,
          type: "reversal",
          pointsDelta: netDelta,
          runningBalance: bal,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          reason: `Reversal on cancellation of ${invoice.invoiceNumber}`,
          createdBy: user.name,
          createdAt: now,
        });
        updatedLoyAccs = state.loyaltyAccounts.map((a) =>
          a.id === acc.id ? { ...a, pointsBalance: bal, updatedAt: now } : a
        );
      }
    }

    const updatedInvoice: Invoice = {
      ...invoice,
      status: "Cancelled",
      pendingAmount: 0,
      cancelledAt: now,
      cancelReason: reason.trim() || "Cancelled by staff",
      updatedAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      invoices: db.invoices.map((i) =>
        i.id === invoice.id ? updatedInvoice : i
      ),
      products: updatedProducts,
      stockMovements: [...reversalMovements, ...db.stockMovements],
      payments: db.payments.map((p) =>
        p.invoiceId === invoice.id && p.companyId === companyId
          ? { ...p, status: "reversed" }
          : p
      ),
      loyaltyAccounts: updatedLoyAccs,
      loyaltyTransactions: [...loyReversals, ...db.loyaltyTransactions],
      couponRedemptions: db.couponRedemptions.map((r) =>
        r.invoiceId === invoice.id ? { ...r, isReversed: true } : r
      ),
      coupons: invoice.couponId
        ? db.coupons.map((c) =>
            c.id === invoice.couponId
              ? { ...c, usedCount: Math.max(0, c.usedCount - 1) }
              : c
          )
        : db.coupons,
      customers: wasDraft
        ? db.customers
        : db.customers.map((c) =>
            c.id === invoice.customerId
              ? {
                  ...c,
                  totalInvoices: Math.max(0, c.totalInvoices - 1),
                  totalSpent: roundMoney(
                    Math.max(0, c.totalSpent - invoice.grandTotal)
                  ),
                  pendingAmount: roundMoney(
                    Math.max(0, c.pendingAmount - invoice.pendingAmount)
                  ),
                }
              : c
          ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "INVOICE_CANCELLED",
          entityType: "Invoice",
          entityId: invoice.id,
          beforeSummary: `${invoice.invoiceNumber} (${invoice.status})`,
          afterSummary: `Cancelled: ${reason}`,
        }),
        ...db.auditLogs,
      ],
    }));

    return updatedInvoice;
  },

  async createCreditNote(params: {
    invoiceId: string;
    reason: string;
    restockItems: boolean;
    refundMethod: PaymentMethod;
    itemQuantities: { productId: string; quantity: number }[];
  }): Promise<CreditNote> {
    await simulateDelay(240, 380);
    const { companyId, user, settings } = requireActiveTenant();
    const state = useDemoStore.getState();
    const invoice = state.invoices.find(
      (i) => i.id === params.invoiceId && i.companyId === companyId
    );
    if (!invoice) throw new Error("Invoice not found.");
    if (invoice.status === "Cancelled" || invoice.status === "Draft") {
      throw new Error(`Cannot issue Credit Note for ${invoice.status} invoice.`);
    }

    const cnItems = params.itemQuantities
      .filter((q) => q.quantity > 0)
      .map((q) => {
        const invItem = invoice.items.find((it) => it.productId === q.productId);
        if (!invItem) throw new Error("Selected item not on invoice.");
        const qty = Math.min(invItem.quantity, q.quantity);
        const ratio = qty / invItem.quantity;
        const taxAmt = roundMoney(
          (invItem.cgstAmount + invItem.sgstAmount + invItem.igstAmount) * ratio
        );
        const totalAmt = roundMoney(invItem.lineTotal * ratio);
        return {
          productId: invItem.productId,
          productName: invItem.productName,
          sku: invItem.sku,
          quantity: qty,
          unitPrice: invItem.unitPrice,
          gstRate: invItem.gstRate,
          taxAmount: taxAmt,
          totalAmount: totalAmt,
        };
      });

    if (cnItems.length === 0) {
      throw new Error("Select at least one item quantity to refund.");
    }

    const totalRefundAmount = roundMoney(
      cnItems.reduce((s, it) => s + it.totalAmount, 0)
    );
    const taxTotal = roundMoney(
      cnItems.reduce((s, it) => s + it.taxAmount, 0)
    );
    const subtotal = roundMoney(totalRefundAmount - taxTotal);

    const existingCNs = state.creditNotes.filter(
      (cn) => cn.companyId === companyId
    );
    const cnNumber = `CN-${settings.invoicePrefix}-${String(existingCNs.length + 1).padStart(3, "0")}`;
    const now = new Date().toISOString();

    const loyaltyToReverse =
      invoice.grandTotal > 0
        ? Math.round(
            invoice.loyaltyPointsEarned *
              Math.min(1, totalRefundAmount / invoice.grandTotal)
          )
        : 0;

    const creditNote: CreditNote = {
      id: generateId("cn"),
      companyId,
      creditNoteNumber: cnNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      reason: params.reason.trim() || "Customer return",
      items: cnItems,
      restockItems: params.restockItems,
      subtotal,
      taxTotal,
      totalRefundAmount,
      loyaltyPointsReversed: loyaltyToReverse,
      refundMethod: params.refundMethod,
      status: "issued",
      createdBy: user.name,
      createdAt: now,
    };

    const restockMovements: StockMovement[] = [];
    const updatedProducts = params.restockItems
      ? state.products.map((prod) => {
          if (prod.companyId !== companyId) return prod;
          const qty = cnItems
            .filter((it) => it.productId === prod.id)
            .reduce((s, it) => s + it.quantity, 0);
          if (qty <= 0) return prod;
          const newStock = prod.stock + qty;
          restockMovements.push({
            id: generateId("sm"),
            companyId,
            productId: prod.id,
            productName: prod.name,
            type: "return_in",
            quantityDelta: qty,
            previousStock: prod.stock,
            newStock,
            referenceId: creditNote.id,
            referenceNumber: cnNumber,
            reason: `Returned via ${cnNumber}`,
            createdBy: user.name,
            createdAt: now,
          });
          return { ...prod, stock: newStock };
        })
      : state.products;

    const acc = state.loyaltyAccounts.find(
      (a) => a.customerId === invoice.customerId && a.companyId === companyId
    );
    const loyRevTxs: LoyaltyTransaction[] = [];
    let updatedAccs = state.loyaltyAccounts;
    if (acc && loyaltyToReverse > 0) {
      const actualReverse = Math.min(acc.pointsBalance, loyaltyToReverse);
      if (actualReverse > 0) {
        const nextBal = acc.pointsBalance - actualReverse;
        loyRevTxs.push({
          id: generateId("ltx"),
          companyId,
          loyaltyAccountId: acc.id,
          customerId: invoice.customerId,
          customerName: invoice.customerName,
          type: "reversal",
          pointsDelta: -actualReverse,
          runningBalance: nextBal,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          reason: `Points reversed on ${cnNumber}`,
          createdBy: user.name,
          createdAt: now,
        });
        updatedAccs = state.loyaltyAccounts.map((a) =>
          a.id === acc.id ? { ...a, pointsBalance: nextBal, updatedAt: now } : a
        );
      }
    }

    const isFullRefund = totalRefundAmount >= invoice.grandTotal - 1;

    useDemoStore.getState().updateDb((db) => ({
      creditNotes: [creditNote, ...db.creditNotes],
      products: updatedProducts,
      stockMovements: [...restockMovements, ...db.stockMovements],
      loyaltyAccounts: updatedAccs,
      loyaltyTransactions: [...loyRevTxs, ...db.loyaltyTransactions],
      invoices: db.invoices.map((i) =>
        i.id === invoice.id
          ? {
              ...i,
              status: isFullRefund ? "Refunded" : i.status,
              pendingAmount: roundMoney(
                Math.max(0, i.pendingAmount - totalRefundAmount)
              ),
              updatedAt: now,
            }
          : i
      ),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "CREDIT_NOTE_ISSUED",
          entityType: "CreditNote",
          entityId: creditNote.id,
          afterSummary: `${cnNumber} against ${invoice.invoiceNumber} (₹${totalRefundAmount})`,
        }),
        ...db.auditLogs,
      ],
    }));

    return creditNote;
  },

  async updateDraft(
    invoiceId: string,
    patch: {
      notes?: string;
      dueDate?: string;
      items?: InvoiceLineInput[];
      placeOfSupplyState?: string;
      finalize?: boolean;
    }
  ): Promise<Invoice> {
    await simulateDelay();
    const { companyId, user, company, settings } = requireActiveTenant();
    const state = useDemoStore.getState();
    const existing = state.invoices.find(
      (i) => i.id === invoiceId && i.companyId === companyId
    );
    if (!existing) throw new Error("Invoice not found.");
    if (existing.status !== "Draft" && existing.status !== "Unpaid") {
      throw new Error("Only Draft or Unpaid invoices can be edited.");
    }

    const lineInputs: InvoiceLineInput[] =
      patch.items ??
      existing.items.map((it) => ({
        productId: it.productId,
        variantId: it.variantId,
        productName: it.productName,
        sku: it.sku,
        hsnCode: it.hsnCode,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        discountPercent: it.discountPercent,
        gstRate: it.gstRate,
      }));

    const calc = calculateInvoiceTotals({
      items: lineInputs,
      companyState: company.state,
      placeOfSupplyState: patch.placeOfSupplyState || existing.placeOfSupplyState,
      pricesIncludeTax: settings.pricesIncludeTax,
      gstEnabled: settings.gstEnabled,
      invoiceDiscountType: existing.invoiceDiscountType,
      invoiceDiscountValue: existing.invoiceDiscountValue,
      couponDiscount: existing.couponDiscount,
      loyaltyDiscount: existing.loyaltyDiscount,
      shippingCharges: existing.shippingCharges,
      additionalCharges: existing.additionalCharges,
    });

    const now = new Date().toISOString();
    const updated: Invoice = {
      ...existing,
      notes: patch.notes !== undefined ? patch.notes : existing.notes,
      dueDate: patch.dueDate ?? existing.dueDate,
      placeOfSupplyState: patch.placeOfSupplyState ?? existing.placeOfSupplyState,
      isInterState: calc.isInterState,
      status: patch.finalize && existing.status === "Draft" ? "Unpaid" : existing.status,
      items: calc.items.map((item, idx) => ({
        ...item,
        id: `${existing.id}_item_${idx + 1}`,
        invoiceId: existing.id,
        companyId,
      })),
      subtotal: calc.subtotal,
      itemDiscountTotal: calc.itemDiscountTotal,
      taxableTotal: calc.taxableTotal,
      cgstTotal: calc.cgstTotal,
      sgstTotal: calc.sgstTotal,
      igstTotal: calc.igstTotal,
      roundOff: calc.roundOff,
      grandTotal: calc.grandTotal,
      pendingAmount: roundMoney(Math.max(0, calc.grandTotal - existing.paidAmount)),
      updatedAt: now,
    };

    useDemoStore.getState().updateDb((db) => ({
      invoices: db.invoices.map((i) => (i.id === invoiceId ? updated : i)),
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "INVOICE_EDITED",
          entityType: "Invoice",
          entityId: invoiceId,
          beforeSummary: `₹${existing.grandTotal} (${existing.status})`,
          afterSummary: `₹${updated.grandTotal} (${updated.status})`,
        }),
        ...db.auditLogs,
      ],
    }));
    return updated;
  },

  async sendEmailSimulated(invoiceId: string, toEmail: string): Promise<void> {
    await simulateDelay(200, 350);
    const { companyId, user } = requireActiveTenant();
    const inv = useDemoStore
      .getState()
      .invoices.find((i) => i.id === invoiceId && i.companyId === companyId);
    if (!inv) throw new Error("Invoice not found.");

    useDemoStore.getState().updateDb((db) => ({
      auditLogs: [
        createAuditEntry({
          companyId,
          actorUserId: user.id,
          actorName: user.name,
          actorRole: user.roleName,
          action: "INVOICE_EMAIL_SENT",
          entityType: "Invoice",
          entityId: invoiceId,
          afterSummary: `Simulated email sent to ${toEmail} with ${inv.invoiceNumber}.pdf`,
        }),
        ...db.auditLogs,
      ],
    }));
  },
};
