import {
  AppNotification,
  AutomationTrigger,
  Campaign,
  CashBookEntry,
  Company,
  CompanySettings,
  Coupon,
  CouponRedemption,
  CreditNote,
  Customer,
  CustomerCategory,
  CustomerGroup,
  CustomerSegment,
  Expense,
  ExpenseCategory,
  InventoryRecord,
  Invoice,
  InvoiceStatus,
  LoyaltyAccount,
  LoyaltyTransaction,
  Payment,
  PaymentMethod,
  Product,
  ProductCategory,
  Role,
  RoleName,
  StockMovement,
  Supplier,
  User,
  WhatsAppAutomationRule,
  WhatsAppMessage,
  WhatsAppTemplate,
} from "../types";
import { calculateInvoiceTotals } from "../utils/gst";
import { calculateLoyaltyPointsEarned } from "../utils/loyalty";
import { formatInvoiceNumber } from "../utils/invoiceNumber";
import { demoHashPassword, generateSecureToken, roundMoney } from "../utils/format";
import { getDefaultPermissionsForRole } from "../utils/permissions";
import {
  createSeededRandom,
  DEFAULT_WHATSAPP_TEMPLATES,
  INDIAN_CITIES,
  INDIAN_FIRST_NAMES,
  INDIAN_LAST_NAMES,
  makeDateISO,
  makeDateStr,
  ROYAL_CATEGORIES_SPEC,
  UNSPLASH_PRODUCT_IMAGES,
} from "./catalogData";

const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  Owner: "Full control across billing, settings, roles, and financials",
  Admin: "Manage operations, employees, CRM, and reports",
  Manager: "Manage store operations, inventory, invoices, and discounts",
  Accountant: "Manage payments, expenses, cash book, credit notes, and tax reports",
  "Sales Staff": "Create invoices, manage customers, and send WhatsApp updates",
  Cashier: "Operate POS billing, receive payments, and redeem loyalty",
  Viewer: "Read-only access to dashboards, catalogues, and reports",
};

export function createDefaultRolesForCompany(companyId: string): Role[] {
  const names: RoleName[] = [
    "Owner",
    "Admin",
    "Manager",
    "Accountant",
    "Sales Staff",
    "Cashier",
    "Viewer",
  ];
  return names.map((name, idx) => ({
    id: `${companyId}_role_${idx + 1}`,
    companyId,
    name,
    description: ROLE_DESCRIPTIONS[name],
    permissions: getDefaultPermissionsForRole(name),
    isSystem: true,
  }));
}

export function createDefaultSettingsForCompany(
  companyId: string,
  prefix: string,
  nextInvoiceNumber = 1
): CompanySettings {
  return {
    id: `${companyId}_settings`,
    companyId,
    invoicePrefix: prefix,
    invoiceNumberFormat: "{PREFIX}/{FY}/{SEQ}",
    nextInvoiceNumber,
    invoiceFooter: "Thank you for your patronage. Goods once sold can be exchanged within 7 days with original bill.",
    paymentTerms: "Payment due within 15 days of invoice date unless settled at POS.",
    termsAndConditions:
      "1. Subject to local jurisdiction. 2. GST charged as per prevailing HSN rates. 3. Original invoice required for credit notes.",
    primaryColor: "#0B1F3A",
    accentColor: "#C9A24B",
    gstEnabled: true,
    defaultGstRate: 18,
    pricesIncludeTax: false,
    currencySymbol: "₹",
    currencyCode: "INR",
    financialYearStartMonth: 4,
    loyaltyRules: {
      enabled: true,
      earnRupeesPerPoint: 100,
      pointsPerUnitEarn: 2,
      pointValueInr: 1,
      welcomeBonusPoints: 50,
      birthdayBonusPoints: 200,
      anniversaryBonusPoints: 150,
      referralBonusPoints: 100,
      expiryDays: 365,
      minRedemptionPoints: 50,
      maxRedemptionPointsPerInvoice: 2000,
      maxRedemptionPercentOfInvoice: 30,
    },
    customerCategoryRules: {
      vipMinSpend: 35000,
      premiumMinSpend: 75000,
      highValueMinSpend: 20000,
      regularMinInvoices: 3,
      inactiveDays: 60,
    },
    whatsappConfig: {
      connected: true,
      phoneNumberId: "1420877017785223",
      businessAccountId: "1196988869436189",
      accessTokenMasked: "Set in .env (WHATSAPP_ACCESS_TOKEN)",
      webhookVerifyToken: "nzxtgen_whatsapp_verify_2026",
      lastTestedAt: makeDateISO(1),
    },
    emailConfig: {
      senderName: prefix,
      senderEmail: `billing@${prefix.toLowerCase()}.in`,
      smtpConfigured: true,
    },
    notificationPrefs: {
      lowStockAlert: true,
      overdueInvoiceAlert: true,
      couponExpiringAlert: true,
      birthdayAlert: true,
      newPaymentAlert: true,
    },
    cashBookOpeningBalance: 45000,
  };
}

export function createDefaultTemplatesForCompany(
  companyId: string
): WhatsAppTemplate[] {
  const now = makeDateISO(30);
  return DEFAULT_WHATSAPP_TEMPLATES.map((t, idx) => ({
    ...t,
    id: `${companyId}_tpl_${idx + 1}`,
    companyId,
    createdAt: now,
    updatedAt: now,
  }));
}

export function createDefaultAutomationsForCompany(
  companyId: string,
  templates: WhatsAppTemplate[]
): WhatsAppAutomationRule[] {
  const findTpl = (name: string) =>
    templates.find((t) => t.name === name)?.id ?? templates[0]?.id ?? "";

  const specs: {
    trigger: AutomationTrigger;
    label: string;
    description: string;
    tplName: string;
    enabled: boolean;
    freq: number;
  }[] = [
    {
      trigger: "new_invoice",
      label: "New Invoice → Send Invoice PDF",
      description: "Automatically sends digital invoice summary when a bill is completed.",
      tplName: "Invoice PDF",
      enabled: true,
      freq: 0,
    },
    {
      trigger: "payment_received",
      label: "Payment Received → Confirmation",
      description: "Confirms receipt of partial or full payment immediately.",
      tplName: "Payment Confirmation",
      enabled: true,
      freq: 0,
    },
    {
      trigger: "points_earned",
      label: "Points Earned → Loyalty Alert",
      description: "Notifies customer of points credited and updated balance.",
      tplName: "Points Earned",
      enabled: true,
      freq: 1,
    },
    {
      trigger: "birthday",
      label: "Birthday → Gift Coupon",
      description: "Sends birthday greeting with an exclusive privilege coupon.",
      tplName: "Birthday Wishes",
      enabled: true,
      freq: 365,
    },
    {
      trigger: "inactive_60_days",
      label: "60 Days Inactive → Re-engagement",
      description: "Reaches out to dormant customers with a win-back offer.",
      tplName: "Follow-up",
      enabled: false,
      freq: 30,
    },
    {
      trigger: "invoice_overdue",
      label: "Overdue Invoice → Payment Reminder",
      description: "Sends a polite payment reminder when due date passes.",
      tplName: "Payment Reminder",
      enabled: true,
      freq: 7,
    },
  ];

  return specs.map((s, idx) => ({
    id: `${companyId}_auto_${idx + 1}`,
    companyId,
    trigger: s.trigger,
    label: s.label,
    description: s.description,
    templateId: findTpl(s.tplName),
    enabled: s.enabled,
    frequencyLimitDays: s.freq,
    requireOptIn: true,
    lastFiredAt: s.enabled ? makeDateISO(idx + 1) : undefined,
    fireCount: s.enabled ? 12 + idx * 4 : 0,
  }));
}

export interface RichCompanyBundle {
  company: Company;
  settings: CompanySettings;
  roles: Role[];
  users: User[];
  categories: ProductCategory[];
  products: Product[];
  inventory: InventoryRecord[];
  stockMovements: StockMovement[];
  customers: Customer[];
  customerGroups: CustomerGroup[];
  customerSegments: CustomerSegment[];
  loyaltyAccounts: LoyaltyAccount[];
  loyaltyTransactions: LoyaltyTransaction[];
  coupons: Coupon[];
  couponRedemptions: CouponRedemption[];
  invoices: Invoice[];
  payments: Payment[];
  creditNotes: CreditNote[];
  expenses: Expense[];
  suppliers: Supplier[];
  cashBookEntries: CashBookEntry[];
  whatsappTemplates: WhatsAppTemplate[];
  whatsappAutomations: WhatsAppAutomationRule[];
  whatsappMessages: WhatsAppMessage[];
  campaigns: Campaign[];
  notifications: AppNotification[];
}

export function generateRichCompanyBundle(opts: {
  companyId: string;
  companyName: string;
  ownerName: string;
  ownerEmail: string;
  ownerMobile: string;
  prefix: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  subscriptionId: string;
  seedNumber: number;
  productCount: number;
  customerCount: number;
  invoiceCount: number;
}): RichCompanyBundle {
  const rand = createSeededRandom(opts.seedNumber);
  const { companyId } = opts;

  const company: Company = {
    id: companyId,
    name: opts.companyName,
    ownerName: opts.ownerName,
    email: opts.ownerEmail,
    mobile: opts.ownerMobile,
    category:
      companyId === "comp_royal"
        ? "Retail & Department Store"
        : "Apparel & Fashion Boutique",
    gstin: opts.gstin,
    address:
      companyId === "comp_royal"
        ? "142 Linking Road, Bandra West"
        : "28 Indiranagar 100 Feet Road",
    city: opts.city,
    state: opts.state,
    pincode: opts.pincode,
    status: "active",
    subscriptionId: opts.subscriptionId,
    storageUsedMb: companyId === "comp_royal" ? 412 : 84,
    onboardingCompleted: true,
    onboardingSteps: {
      addedProduct: true,
      addedCustomer: true,
      configuredLoyalty: true,
      createdInvoice: true,
    },
    createdAt: makeDateISO(365),
  };

  const roles = createDefaultRolesForCompany(companyId);
  const settings = createDefaultSettingsForCompany(
    companyId,
    opts.prefix,
    opts.invoiceCount + 1
  );
  const roleByName = (rn: RoleName) => roles.find((r) => r.name === rn)!;

  // Users (6 employees across roles for Royal, 3 for Urban)
  const users: User[] = [
    {
      id: `${companyId}_user_owner`,
      companyId,
      name: opts.ownerName,
      email: opts.ownerEmail,
      mobile: opts.ownerMobile,
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Owner").id,
      roleName: "Owner",
      isActive: true,
      isOwner: true,
      lastLoginAt: makeDateISO(0),
      createdAt: makeDateISO(360),
    },
    {
      id: `${companyId}_user_admin`,
      companyId,
      name: companyId === "comp_royal" ? "Priya Deshmukh" : "Meera Nair",
      email:
        companyId === "comp_royal"
          ? "admin@royalretail.in"
          : "admin@urbanthreads.in",
      mobile: "9820112233",
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Admin").id,
      roleName: "Admin",
      isActive: true,
      isOwner: false,
      lastLoginAt: makeDateISO(1),
      createdAt: makeDateISO(340),
    },
    {
      id: `${companyId}_user_manager`,
      companyId,
      name: companyId === "comp_royal" ? "Vikram Kulkarni" : "Arjun Rao",
      email:
        companyId === "comp_royal"
          ? "manager@royalretail.in"
          : "manager@urbanthreads.in",
      mobile: "9820445566",
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Manager").id,
      roleName: "Manager",
      isActive: true,
      isOwner: false,
      lastLoginAt: makeDateISO(1),
      createdAt: makeDateISO(300),
    },
    {
      id: `${companyId}_user_accountant`,
      companyId,
      name: "Neha Joshi",
      email:
        companyId === "comp_royal"
          ? "accounts@royalretail.in"
          : "accounts@urbanthreads.in",
      mobile: "9820778899",
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Accountant").id,
      roleName: "Accountant",
      isActive: true,
      isOwner: false,
      lastLoginAt: makeDateISO(2),
      createdAt: makeDateISO(280),
    },
    {
      id: `${companyId}_user_sales`,
      companyId,
      name: "Rohan Mehta",
      email:
        companyId === "comp_royal"
          ? "sales@royalretail.in"
          : "sales@urbanthreads.in",
      mobile: "9819223344",
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Sales Staff").id,
      roleName: "Sales Staff",
      isActive: true,
      isOwner: false,
      lastLoginAt: makeDateISO(0),
      createdAt: makeDateISO(240),
    },
    {
      id: `${companyId}_user_cashier`,
      companyId,
      name: "Karan Verma",
      email:
        companyId === "comp_royal"
          ? "cashier@royalretail.in"
          : "cashier@urbanthreads.in",
      mobile: "9819556677",
      passwordHash: demoHashPassword("Demo@123"),
      roleId: roleByName("Cashier").id,
      roleName: "Cashier",
      isActive: true,
      isOwner: false,
      lastLoginAt: makeDateISO(0),
      createdAt: makeDateISO(200),
    },
  ];

  if (companyId !== "comp_royal") {
    users.splice(2, 2); // keep owner, admin, sales, cashier for company 2
  }

  // Categories & Products
  const categories: ProductCategory[] = ROYAL_CATEGORIES_SPEC.map((spec, idx) => ({
    id: `${companyId}_cat_${idx + 1}`,
    companyId,
    name: spec.name,
    description: `Curated ${spec.name.toLowerCase()} collection`,
    gstRateDefault: spec.gst,
    createdAt: makeDateISO(350),
  }));

  const products: Product[] = [];
  const inventory: InventoryRecord[] = [];
  const stockMovements: StockMovement[] = [];

  for (let i = 0; i < opts.productCount; i++) {
    const catIdx = i % ROYAL_CATEGORIES_SPEC.length;
    const spec = ROYAL_CATEGORIES_SPEC[catIdx];
    const cat = categories[catIdx];
    const itemIdx = Math.floor(i / ROYAL_CATEGORIES_SPEC.length) % spec.items.length;
    const baseName = spec.items[itemIdx];
    const brand = spec.brands[i % spec.brands.length];
    const imgs = UNSPLASH_PRODUCT_IMAGES[spec.name];
    const imageUrl = imgs[i % imgs.length];

    const sellingPrice = Math.round((499 + rand() * 5500) / 10) * 10;
    const purchasePrice = Math.round(sellingPrice * (0.58 + rand() * 0.14));
    const initialStock = i % 15 === 0 ? 4 : Math.floor(18 + rand() * 65);
    const lowStockThreshold = 8;
    const productId = `${companyId}_prod_${i + 1}`;
    const sku = `${opts.prefix}-${String(catIdx + 1).padStart(2, "0")}-${String(i + 1).padStart(3, "0")}`;
    const barcode = `890${String(1000000000 + opts.seedNumber * 1000 + i + 1).slice(0, 10)}`;

    const variants =
      i % 4 === 0
        ? [
            {
              id: `${productId}_v1`,
              name: "Standard / Classic",
              sku: `${sku}-STD`,
              barcode: `${barcode}1`,
              stock: Math.ceil(initialStock * 0.6),
              sellingPriceDelta: 0,
            },
            {
              id: `${productId}_v2`,
              name: "Reserve / Large",
              sku: `${sku}-LRG`,
              barcode: `${barcode}2`,
              stock: Math.floor(initialStock * 0.4),
              sellingPriceDelta: 200,
            },
          ]
        : [];

    products.push({
      id: productId,
      companyId,
      name: `${baseName}${i >= 120 ? ` Ed.${i}` : ""}`,
      sku,
      barcode,
      categoryId: cat.id,
      categoryName: cat.name,
      brand,
      hsnCode: spec.hsn,
      purchasePrice,
      sellingPrice,
      gstRate: spec.gst,
      stock: initialStock,
      unit: cat.name === "Gourmet & Pantry" ? "pack" : "pcs",
      lowStockThreshold,
      imageUrl,
      variants,
      isActive: true,
      createdAt: makeDateISO(340 - (i % 60)),
    });

    inventory.push({
      id: `${companyId}_inv_${i + 1}`,
      companyId,
      productId,
      quantityOnHand: initialStock,
      reservedQuantity: 0,
      reorderLevel: lowStockThreshold,
      updatedAt: makeDateISO(2),
    });

    stockMovements.push({
      id: `${companyId}_sm_init_${i + 1}`,
      companyId,
      productId,
      productName: baseName,
      type: "purchase_in",
      quantityDelta: initialStock,
      previousStock: 0,
      newStock: initialStock,
      referenceNumber: `PO-${opts.prefix}-${100 + i}`,
      reason: "Opening inventory stock-in",
      createdBy: opts.ownerName,
      createdAt: makeDateISO(330),
    });
  }

  // Customer Groups & Segments
  const customerGroups: CustomerGroup[] = [
    {
      id: `${companyId}_grp_1`,
      companyId,
      name: "Festive Privilege Club",
      description: "Early access shoppers for Diwali & Wedding season",
      color: "#C9A24B",
      memberIds: [],
      createdAt: makeDateISO(300),
    },
    {
      id: `${companyId}_grp_2`,
      companyId,
      name: "Corporate & B2B Buyers",
      description: "GST registered institutional clients",
      color: "#0B1F3A",
      memberIds: [],
      createdAt: makeDateISO(280),
    },
    {
      id: `${companyId}_grp_3`,
      companyId,
      name: "Gold Tier Repeat Shoppers",
      description: "High-retention loyal patrons",
      color: "#15803D",
      memberIds: [],
      createdAt: makeDateISO(250),
    },
  ];

  const customerSegments: CustomerSegment[] = [
    {
      id: `${companyId}_seg_1`,
      companyId,
      name: "High Spenders (> ₹30,000)",
      description: "Customers whose lifetime spend exceeds ₹30,000",
      matchType: "all",
      rules: [{ field: "totalSpent", operator: "gt", value: 30000 }],
      createdAt: makeDateISO(200),
    },
    {
      id: `${companyId}_seg_2`,
      companyId,
      name: "Dormant 60+ Days",
      description: "No purchase in the last 60 days",
      matchType: "all",
      rules: [{ field: "inactiveDays", operator: "gt", value: 60 }],
      createdAt: makeDateISO(180),
    },
    {
      id: `${companyId}_seg_3`,
      companyId,
      name: "December Birthdays",
      description: "Customers celebrating birthdays this month",
      matchType: "all",
      rules: [{ field: "birthdayMonth", operator: "eq", value: 12 }],
      createdAt: makeDateISO(150),
    },
  ];

  // Customers
  const customers: Customer[] = [];
  const loyaltyAccounts: LoyaltyAccount[] = [];
  const loyaltyTransactions: LoyaltyTransaction[] = [];

  for (let i = 0; i < opts.customerCount; i++) {
    const first = INDIAN_FIRST_NAMES[(i * 3 + Math.floor(rand() * 5)) % INDIAN_FIRST_NAMES.length];
    const last = INDIAN_LAST_NAMES[(i * 5 + Math.floor(rand() * 3)) % INDIAN_LAST_NAMES.length];
    const cityInfo = INDIAN_CITIES[i % INDIAN_CITIES.length];
    const mobile = `9${String(810000000 + opts.seedNumber * 1000 + i * 73).slice(0, 9)}`;
    const customerId = `${companyId}_cust_${i + 1}`;
    const isDecBirthday = i % 10 === 0;
    const birthMonth = isDecBirthday ? "12" : String((i % 11) + 1).padStart(2, "0");
    const birthDay = String(((i * 3) % 27) + 1).padStart(2, "0");
    const birthYear = 1978 + (i % 24);
    const annivMonth = String(((i + 4) % 12) + 1).padStart(2, "0");

    const groupIds: string[] = [];
    if (i % 5 === 0) {
      groupIds.push(customerGroups[0].id);
      customerGroups[0].memberIds.push(customerId);
    }
    if (i % 8 === 0) {
      groupIds.push(customerGroups[1].id);
      customerGroups[1].memberIds.push(customerId);
    }
    if (i % 4 === 0) {
      groupIds.push(customerGroups[2].id);
      customerGroups[2].memberIds.push(customerId);
    }

    const regDaysAgo = Math.floor(15 + rand() * 340);

    customers.push({
      id: customerId,
      companyId,
      customerCode: `${opts.prefix}-C${String(i + 1).padStart(4, "0")}`,
      qrToken: `${companyId.slice(-4)}_${generateSecureToken(14)}`,
      name: `${first} ${last}`,
      mobile,
      whatsappNumber: mobile,
      whatsappOptIn: i % 9 !== 0,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@example.in`,
      dob: `${birthYear}-${birthMonth}-${birthDay}`,
      anniversary: i % 3 === 0 ? `2018-${annivMonth}-${birthDay}` : undefined,
      address: `${12 + (i % 90)} Heritage Residency, ${cityInfo.city}`,
      city: cityInfo.city,
      state: cityInfo.state,
      pincode: cityInfo.pincode,
      gstin: i % 8 === 0 ? `27AAAC${String(1000 + i)}A1Z5` : undefined,
      category: "New",
      groupIds,
      totalPurchases: 0,
      totalSpent: 0,
      totalInvoices: 0,
      pendingAmount: 0,
      averageOrderValue: 0,
      registrationDate: makeDateStr(-regDaysAgo),
      notes:
        i < 5
          ? [
              {
                id: `${customerId}_note_1`,
                content: "Prefers WhatsApp invoice & gift-wrapped packaging.",
                createdBy: opts.ownerName,
                createdAt: makeDateISO(10),
              },
            ]
          : [],
      isActive: true,
      createdAt: makeDateISO(regDaysAgo),
    });

    const welcomePts = settings.loyaltyRules.welcomeBonusPoints;
    const accId = `${companyId}_loy_${i + 1}`;
    loyaltyAccounts.push({
      id: accId,
      companyId,
      customerId,
      pointsBalance: welcomePts,
      totalEarned: welcomePts,
      totalRedeemed: 0,
      totalExpired: 0,
      updatedAt: makeDateISO(regDaysAgo),
    });

    loyaltyTransactions.push({
      id: `${companyId}_ltx_welcome_${i + 1}`,
      companyId,
      loyaltyAccountId: accId,
      customerId,
      customerName: `${first} ${last}`,
      type: "bonus",
      pointsDelta: welcomePts,
      runningBalance: welcomePts,
      idempotencyKey: `welcome_${customerId}`,
      reason: "Welcome bonus on registration",
      expiresAt: makeDateStr(365 - regDaysAgo),
      createdBy: "System",
      createdAt: makeDateISO(regDaysAgo),
    });
  }

  // Coupons (including WELCOME100 and several other types)
  const coupons: Coupon[] = [
    {
      id: `${companyId}_cpn_1`,
      companyId,
      name: "Welcome ₹100 Off",
      code: "WELCOME100",
      description: "Flat ₹100 off on orders above ₹999 (once per customer)",
      type: "flat",
      value: 100,
      minPurchase: 999,
      maxDiscount: 100,
      startDate: makeDateStr(-30),
      expiryDate: makeDateStr(30),
      totalLimit: 500,
      usedCount: 0,
      perCustomerLimit: 1,
      applicableProductIds: [],
      applicableCategoryIds: [],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(30),
    },
    {
      id: `${companyId}_cpn_2`,
      companyId,
      name: "Festive 15% Privilege",
      code: "FESTIVE15",
      description: "15% off up to ₹1,500 on minimum order of ₹2,999",
      type: "percentage",
      value: 15,
      minPurchase: 2999,
      maxDiscount: 1500,
      startDate: makeDateStr(-90),
      expiryDate: makeDateStr(45),
      totalLimit: 300,
      usedCount: 0,
      perCustomerLimit: 3,
      applicableProductIds: [],
      applicableCategoryIds: [],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(90),
    },
    {
      id: `${companyId}_cpn_3`,
      companyId,
      name: "VIP Free Shipping",
      code: "FREESHIP",
      description: "Waives shipping charges on orders above ₹1,500",
      type: "free_shipping",
      value: 0,
      minPurchase: 1500,
      maxDiscount: 500,
      startDate: makeDateStr(-60),
      expiryDate: makeDateStr(60),
      totalLimit: 200,
      usedCount: 0,
      perCustomerLimit: 5,
      applicableProductIds: [],
      applicableCategoryIds: [],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(60),
    },
    {
      id: `${companyId}_cpn_4`,
      companyId,
      name: "Apparel BOGO",
      code: "STYLEBOGO",
      description: "Buy 1 Get 1 on Apparel & Kurtas",
      type: "bogo",
      value: 100,
      minPurchase: 1999,
      maxDiscount: 2500,
      startDate: makeDateStr(-20),
      expiryDate: makeDateStr(5),
      totalLimit: 100,
      usedCount: 0,
      perCustomerLimit: 2,
      applicableProductIds: [],
      applicableCategoryIds: [categories[0].id],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(20),
    },
    {
      id: `${companyId}_cpn_5`,
      companyId,
      name: "Tiered Gold Spend",
      code: "GOLDTIER20",
      description: "20% off when cart crosses ₹10,000",
      type: "tiered_spend",
      value: 20,
      tierThreshold: 10000,
      minPurchase: 5000,
      maxDiscount: 3500,
      startDate: makeDateStr(-40),
      expiryDate: makeDateStr(25),
      totalLimit: 150,
      usedCount: 0,
      perCustomerLimit: 2,
      applicableProductIds: [],
      applicableCategoryIds: [],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(40),
    },
    {
      id: `${companyId}_cpn_6`,
      companyId,
      name: "Bonus Loyalty Cashback",
      code: "POINTS250",
      description: "Earn 250 bonus loyalty points on ₹3,500+ spend",
      type: "cashback_points",
      value: 250,
      minPurchase: 3500,
      maxDiscount: 0,
      startDate: makeDateStr(-45),
      expiryDate: makeDateStr(40),
      totalLimit: 250,
      usedCount: 0,
      perCustomerLimit: 2,
      applicableProductIds: [],
      applicableCategoryIds: [],
      applicableGroupIds: [],
      status: "active",
      createdAt: makeDateISO(45),
    },
  ];

  // Invoices, Payments, Credit Notes, Coupon Redemptions, Stock & Loyalty Updates
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const creditNotes: CreditNote[] = [];
  const couponRedemptions: CouponRedemption[] = [];
  const paymentMethods: PaymentMethod[] = [
    "UPI",
    "Cash",
    "Credit Card",
    "Debit Card",
    "Bank Transfer",
  ];

  for (let i = 0; i < opts.invoiceCount; i++) {
    // Spread invoices across 360 days with more recent density
    const daysAgo =
      i > opts.invoiceCount - 14
        ? 0
        : i > opts.invoiceCount - 45
        ? Math.floor(rand() * 7)
        : Math.floor(rand() * 355);

    const invDateObj = new Date("2026-12-14T11:00:00.000Z");
    invDateObj.setUTCDate(invDateObj.getUTCDate() - daysAgo);
    const invDateISO = invDateObj.toISOString();
    const dueDateObj = new Date(invDateObj);
    dueDateObj.setUTCDate(dueDateObj.getUTCDate() + 15);

    // Pick customer (some customers are inactive: skip last 15% from recent 70 days)
    const custPool =
      daysAgo < 70 ? Math.floor(opts.customerCount * 0.85) : opts.customerCount;
    const customer = customers[Math.floor(rand() * custPool)];

    const lineCount = 1 + Math.floor(rand() * 3);
    const chosenProducts: Product[] = [];
    for (let k = 0; k < lineCount; k++) {
      const p = products[Math.floor(rand() * products.length)];
      if (!chosenProducts.some((cp) => cp.id === p.id)) {
        chosenProducts.push(p);
      }
    }

    const lineInputs = chosenProducts.map((p) => ({
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      hsnCode: p.hsnCode,
      unit: p.unit,
      quantity: 1 + Math.floor(rand() * 2),
      unitPrice: p.sellingPrice,
      discountPercent: rand() > 0.78 ? 5 : 0,
      gstRate: p.gstRate,
    }));

    // Coupon sometimes applied
    let appliedCoupon: Coupon | undefined;
    let couponDiscount = 0;
    const rawSubtotal = lineInputs.reduce(
      (s, l) => s + l.unitPrice * l.quantity,
      0
    );
    if (i % 7 === 0 && rawSubtotal >= 3000) {
      appliedCoupon = coupons[1]; // FESTIVE15
      couponDiscount = Math.min(1500, Math.round(rawSubtotal * 0.15));
    } else if (i % 13 === 0 && rawSubtotal >= 1000) {
      appliedCoupon = coupons[0]; // WELCOME100
      couponDiscount = 100;
    }

    const calc = calculateInvoiceTotals({
      items: lineInputs,
      companyState: company.state,
      placeOfSupplyState: customer.state,
      pricesIncludeTax: settings.pricesIncludeTax,
      gstEnabled: settings.gstEnabled,
      invoiceDiscountType: "fixed",
      invoiceDiscountValue: 0,
      couponDiscount,
      loyaltyDiscount: 0,
      shippingCharges: i % 9 === 0 ? 120 : 0,
      additionalCharges: 0,
    });

    // Determine status distribution
    let status: InvoiceStatus = "Paid";
    if (i % 29 === 0) status = "Draft";
    else if (i % 23 === 0) status = "Cancelled";
    else if (i % 27 === 0) status = "Refunded";
    else if (daysAgo > 20 && i % 16 === 0) status = "Overdue";
    else if (daysAgo <= 15 && i % 12 === 0) status = "Unpaid";
    else if (i % 11 === 0) status = "Partially Paid";

    let paidAmount = 0;
    if (status === "Paid" || status === "Refunded") {
      paidAmount = calc.grandTotal;
    } else if (status === "Partially Paid") {
      paidAmount = roundMoney(calc.grandTotal * 0.5);
    }

    const pendingAmount =
      status === "Cancelled" || status === "Draft" || status === "Refunded"
        ? 0
        : roundMoney(Math.max(0, calc.grandTotal - paidAmount));

    const seq = i + 1;
    const invoiceId = `${companyId}_inv_${seq}`;
    const invoiceNumber = formatInvoiceNumber(settings, seq, invDateObj);

    const acc = loyaltyAccounts.find((a) => a.customerId === customer.id)!;
    const earnedPoints =
      status === "Paid" || status === "Partially Paid"
        ? calculateLoyaltyPointsEarned(calc.grandTotal, settings.loyaltyRules)
        : 0;

    const invItems = calc.items.map((item, idx) => ({
      ...item,
      id: `${invoiceId}_item_${idx + 1}`,
      invoiceId,
      companyId,
    }));

    const creator = users[i % users.length];

    const invoice: Invoice = {
      id: invoiceId,
      companyId,
      invoiceNumber,
      idempotencyKey: `seed_inv_${invoiceId}`,
      customerId: customer.id,
      customerName: customer.name,
      customerMobile: customer.mobile,
      customerGstin: customer.gstin,
      customerAddress: `${customer.address}, ${customer.city}`,
      customerState: customer.state,
      placeOfSupplyState: customer.state,
      isInterState: calc.isInterState,
      invoiceDate: invDateISO,
      dueDate: dueDateObj.toISOString(),
      status,
      items: invItems,
      subtotal: calc.subtotal,
      itemDiscountTotal: calc.itemDiscountTotal,
      invoiceDiscountType: "fixed",
      invoiceDiscountValue: 0,
      invoiceDiscountAmount: calc.invoiceDiscountAmount,
      couponId: appliedCoupon?.id,
      couponCode: appliedCoupon?.code,
      couponDiscount,
      loyaltyPointsRedeemed: 0,
      loyaltyDiscount: 0,
      loyaltyPointsEarned: earnedPoints,
      taxableTotal: calc.taxableTotal,
      cgstTotal: calc.cgstTotal,
      sgstTotal: calc.sgstTotal,
      igstTotal: calc.igstTotal,
      shippingCharges: i % 9 === 0 ? 120 : 0,
      additionalCharges: 0,
      roundOff: calc.roundOff,
      grandTotal: calc.grandTotal,
      paidAmount,
      pendingAmount,
      notes: status === "Overdue" ? "Follow up requested via WhatsApp" : undefined,
      createdByUserId: creator.id,
      createdByName: creator.name,
      cancelledAt: status === "Cancelled" ? invDateISO : undefined,
      cancelReason: status === "Cancelled" ? "Customer changed order selection" : undefined,
      createdAt: invDateISO,
      updatedAt: invDateISO,
    };

    invoices.push(invoice);

    // Payments
    if (paidAmount > 0) {
      const method = paymentMethods[i % paymentMethods.length];
      payments.push({
        id: `${companyId}_pay_${seq}`,
        companyId,
        invoiceId,
        invoiceNumber,
        customerId: customer.id,
        customerName: customer.name,
        idempotencyKey: `seed_pay_${seq}`,
        amount: paidAmount,
        method,
        reference:
          method === "UPI"
            ? `UPI/${40001000 + seq}`
            : method === "Cash"
            ? undefined
            : `TXN-${9000 + seq}`,
        status: status === "Refunded" ? "refunded" : "completed",
        paymentDate: invDateISO,
        createdBy: creator.name,
        createdAt: invDateISO,
      });
    }

    // Credit Note if Refunded
    if (status === "Refunded") {
      creditNotes.push({
        id: `${companyId}_cn_${creditNotes.length + 1}`,
        companyId,
        creditNoteNumber: `CN-${opts.prefix}-${String(creditNotes.length + 1).padStart(3, "0")}`,
        invoiceId,
        invoiceNumber,
        customerId: customer.id,
        customerName: customer.name,
        reason: "Size exchange / product return within 7 days",
        items: invItems.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          sku: it.sku,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          gstRate: it.gstRate,
          taxAmount: roundMoney(it.cgstAmount + it.sgstAmount + it.igstAmount),
          totalAmount: it.lineTotal,
        })),
        restockItems: true,
        subtotal: calc.taxableTotal,
        taxTotal: calc.taxTotal,
        totalRefundAmount: calc.grandTotal,
        loyaltyPointsReversed: 0,
        refundMethod: "UPI",
        status: "issued",
        createdBy: creator.name,
        createdAt: invDateISO,
      });
    }

    // Coupon redemption
    if (appliedCoupon && status !== "Cancelled" && status !== "Draft") {
      appliedCoupon.usedCount += 1;
      couponRedemptions.push({
        id: `${companyId}_cr_${couponRedemptions.length + 1}`,
        companyId,
        couponId: appliedCoupon.id,
        couponCode: appliedCoupon.code,
        customerId: customer.id,
        customerName: customer.name,
        invoiceId,
        invoiceNumber,
        idempotencyKey: `seed_cr_${invoiceId}`,
        discountAmount: couponDiscount,
        redeemedAt: invDateISO,
      });
    }

    // Customer & Loyalty updates for active invoices
    if (status !== "Cancelled" && status !== "Draft" && status !== "Refunded") {
      customer.totalInvoices += 1;
      customer.totalPurchases += invItems.reduce((s, l) => s + l.quantity, 0);
      customer.totalSpent = roundMoney(customer.totalSpent + calc.grandTotal);
      customer.pendingAmount = roundMoney(customer.pendingAmount + pendingAmount);
      customer.averageOrderValue = roundMoney(
        customer.totalSpent / customer.totalInvoices
      );
      if (!customer.lastPurchaseAt || invDateISO > customer.lastPurchaseAt) {
        customer.lastPurchaseAt = invDateISO;
      }

      if (earnedPoints > 0) {
        acc.pointsBalance += earnedPoints;
        acc.totalEarned += earnedPoints;
        acc.updatedAt = invDateISO;
        loyaltyTransactions.push({
          id: `${companyId}_ltx_${seq}`,
          companyId,
          loyaltyAccountId: acc.id,
          customerId: customer.id,
          customerName: customer.name,
          type: "earn",
          pointsDelta: earnedPoints,
          runningBalance: acc.pointsBalance,
          invoiceId,
          invoiceNumber,
          idempotencyKey: `earn_${invoiceId}`,
          reason: `Earned on ${invoiceNumber}`,
          expiresAt: makeDateStr(365 - daysAgo),
          createdBy: creator.name,
          createdAt: invDateISO,
        });
      }
    }
  }

  // Sort invoices newest first & assign customer categories dynamically
  invoices.sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));
  const nowMs = new Date("2026-12-14T23:59:59.000Z").getTime();
  for (const c of customers) {
    const daysSinceLast = c.lastPurchaseAt
      ? Math.floor((nowMs - new Date(c.lastPurchaseAt).getTime()) / 86400000)
      : 999;
    let cat: CustomerCategory = "New";
    if (c.totalSpent >= settings.customerCategoryRules.premiumMinSpend) {
      cat = "Premium";
    } else if (c.totalSpent >= settings.customerCategoryRules.vipMinSpend) {
      cat = "VIP";
    } else if (c.totalSpent >= settings.customerCategoryRules.highValueMinSpend) {
      cat = "High Value";
    } else if (c.totalInvoices > 0 && daysSinceLast >= settings.customerCategoryRules.inactiveDays) {
      cat = "Inactive";
    } else if (c.totalInvoices >= settings.customerCategoryRules.regularMinInvoices) {
      cat = "Regular";
    }
    c.category = cat;
  }

  // Expenses & Suppliers
  const expenseCats: ExpenseCategory[] = [
    "Rent & Utilities",
    "Salaries & Wages",
    "Inventory Purchase",
    "Marketing & Ads",
    "Logistics & Shipping",
    "Software & SaaS",
    "Maintenance & Repairs",
  ];
  const expenses: Expense[] = Array.from(
    { length: companyId === "comp_royal" ? 28 : 10 },
    (_, idx) => {
      const cat = expenseCats[idx % expenseCats.length];
      const amt =
        cat === "Rent & Utilities"
          ? 42000
          : cat === "Salaries & Wages"
          ? 85000
          : Math.round((2200 + rand() * 14000) / 100) * 100;
      return {
        id: `${companyId}_exp_${idx + 1}`,
        companyId,
        title: `${cat} — ${["Store Flagship", "Monthly Settlement", "Vendor Bill", "Campaign Boost"][idx % 4]}`,
        category: cat,
        vendorName: [
          "Reliance Commercial Estates",
          "Payroll Run",
          "Arvind Textiles Wholesale",
          "Meta Ads India",
          "BlueDart Express",
          "Zoho & Cloud Ops",
        ][idx % 6],
        amount: amt,
        gstAmount: cat === "Salaries & Wages" ? 0 : roundMoney(amt * 0.18),
        paymentMethod: idx % 3 === 0 ? "Cash" : "Bank Transfer",
        expenseDate: makeDateStr(-idx * 10),
        notes: "Verified against voucher",
        createdBy: opts.ownerName,
        createdAt: makeDateISO(idx * 10),
      };
    }
  );

  const suppliers: Supplier[] = [
    {
      id: `${companyId}_sup_1`,
      companyId,
      name: "Arvind Heritage Mills Pvt Ltd",
      contactPerson: "Sureshbhai Patel",
      mobile: "9825011223",
      email: "dispatch@arvindmills.in",
      gstin: "24AABCA1234F1Z2",
      address: "Naroda Road Industrial Estate",
      city: "Ahmedabad",
      totalPurchased: 485000,
      purchases: [
        {
          id: `${companyId}_sp_1`,
          supplierId: `${companyId}_sup_1`,
          billNumber: "AHM/26-27/904",
          date: makeDateStr(-18),
          totalAmount: 145000,
          itemsCount: 120,
          notes: "Winter apparel restock",
        },
      ],
      isActive: true,
      createdAt: makeDateISO(200),
    },
    {
      id: `${companyId}_sup_2`,
      companyId,
      name: "Kolhapur Artisanal Leather Guild",
      contactPerson: "Prakash Sawant",
      mobile: "9823099887",
      email: "orders@kolhapurcraft.in",
      gstin: "27AADCK8891M1Z8",
      address: "19 Shivaji Udyam Nagar",
      city: "Kolhapur",
      totalPurchased: 224000,
      purchases: [
        {
          id: `${companyId}_sp_2`,
          supplierId: `${companyId}_sup_2`,
          billNumber: "KAL/26-27/311",
          date: makeDateStr(-29),
          totalAmount: 84000,
          itemsCount: 65,
          notes: "Festive footwear batch",
        },
      ],
      isActive: true,
      createdAt: makeDateISO(180),
    },
    {
      id: `${companyId}_sup_3`,
      companyId,
      name: "Deccan Lifestyle Distributors",
      contactPerson: "Rameshwar Reddy",
      mobile: "9849044556",
      email: "supply@deccanlifestyle.in",
      gstin: "36AAACD4412P1Z1",
      address: "Plot 44, Begumpet",
      city: "Hyderabad",
      totalPurchased: 318000,
      purchases: [],
      isActive: true,
      createdAt: makeDateISO(160),
    },
  ];

  // Cash Book entries derived from recent Cash payments & Cash expenses
  const cashBookEntries: CashBookEntry[] = [
    ...payments
      .filter((p) => p.method === "Cash")
      .slice(0, 15)
      .map((p) => ({
        id: `${companyId}_cb_in_${p.id}`,
        companyId,
        date: p.paymentDate.slice(0, 10),
        type: "in" as const,
        source: "invoice_payment" as const,
        referenceId: p.id,
        description: `Cash receipt for ${p.invoiceNumber} (${p.customerName})`,
        amount: p.amount,
        createdBy: p.createdBy,
        createdAt: p.createdAt,
      })),
    ...expenses
      .filter((e) => e.paymentMethod === "Cash")
      .map((e) => ({
        id: `${companyId}_cb_out_${e.id}`,
        companyId,
        date: e.expenseDate,
        type: "out" as const,
        source: "expense" as const,
        referenceId: e.id,
        description: `Cash expense: ${e.title}`,
        amount: e.amount,
        createdBy: e.createdBy,
        createdAt: e.createdAt,
      })),
  ];

  // WhatsApp Templates, Automations, Messages & Campaigns
  const whatsappTemplates = createDefaultTemplatesForCompany(companyId);
  const whatsappAutomations = createDefaultAutomationsForCompany(
    companyId,
    whatsappTemplates
  );

  const whatsappMessages: WhatsAppMessage[] = invoices.slice(0, 14).map((inv, idx) => ({
    id: `${companyId}_wa_${idx + 1}`,
    companyId,
    externalMessageId: `wamid.HBgMOTE5ODEyMzQ${1000 + idx}`,
    customerId: inv.customerId,
    customerName: inv.customerName,
    toPhone: inv.customerMobile,
    templateId: whatsappTemplates[0].id,
    templateName: idx % 5 === 0 ? "Payment Reminder" : "Invoice PDF",
    renderedBody: `Hello ${inv.customerName}, thank you for shopping at ${opts.companyName}. Invoice ${inv.invoiceNumber} for ₹${inv.grandTotal.toLocaleString("en-IN")} is attached.`,
    attachmentName: `${inv.invoiceNumber}.pdf`,
    invoiceId: inv.id,
    status:
      idx === 3
        ? "Failed"
        : idx % 3 === 0
        ? "Delivered"
        : idx % 2 === 0
        ? "Read"
        : "Sent",
    errorReason:
      idx === 3 ? "131026: Recipient number not registered on WhatsApp" : undefined,
    sentAt: inv.invoiceDate,
    deliveredAt: idx !== 3 ? inv.invoiceDate : undefined,
    readAt: idx % 2 === 0 && idx !== 3 ? inv.invoiceDate : undefined,
  }));

  const campaigns: Campaign[] = [
    {
      id: `${companyId}_camp_1`,
      companyId,
      name: "Winter Heritage Collection Launch",
      templateId: whatsappTemplates[6].id,
      templateName: "Coupon Delivery",
      audienceType: "category",
      audienceValue: "VIP",
      status: "completed",
      totalRecipients: 18,
      sentCount: 18,
      deliveredCount: 16,
      readCount: 13,
      failedCount: 2,
      recipients: customers.slice(0, 8).map((c, idx) => ({
        customerId: c.id,
        customerName: c.name,
        phone: c.whatsappNumber,
        status: idx === 5 ? "Failed" : idx % 2 === 0 ? "Read" : "Delivered",
        errorReason: idx === 5 ? "Customer opted out of marketing" : undefined,
      })),
      createdBy: opts.ownerName,
      createdAt: makeDateISO(7),
    },
  ];

  // Notifications
  const lowStockCount = products.filter(
    (p) => p.stock <= p.lowStockThreshold
  ).length;
  const overdueCount = invoices.filter((i) => i.status === "Overdue").length;
  const notifications: AppNotification[] = [
    {
      id: `${companyId}_notif_1`,
      companyId,
      type: "low_stock",
      title: `${lowStockCount} products running low on stock`,
      message: "Review Stock Management to restock items below threshold.",
      link: "/app/products/stock",
      isRead: false,
      createdAt: makeDateISO(0),
    },
    {
      id: `${companyId}_notif_2`,
      companyId,
      type: "overdue",
      title: `${overdueCount} overdue invoices awaiting payment`,
      message: "Send a WhatsApp payment reminder or record partial settlement.",
      link: "/app/invoices?status=Overdue",
      isRead: false,
      createdAt: makeDateISO(0),
    },
    {
      id: `${companyId}_notif_3`,
      companyId,
      type: "birthday",
      title: "Customer birthdays this month",
      message: "Send birthday privilege coupons via WhatsApp CRM.",
      link: "/app/whatsapp/automations",
      isRead: false,
      createdAt: makeDateISO(1),
    },
    {
      id: `${companyId}_notif_4`,
      companyId,
      type: "coupon_expiring",
      title: "STYLEBOGO expires in 5 days",
      message: "Apparel BOGO promotion is nearing expiry.",
      link: "/app/coupons",
      isRead: true,
      createdAt: makeDateISO(2),
    },
  ];

  return {
    company,
    settings,
    roles,
    users,
    categories,
    products,
    inventory,
    stockMovements,
    customers,
    customerGroups,
    customerSegments,
    loyaltyAccounts,
    loyaltyTransactions,
    coupons,
    couponRedemptions,
    invoices,
    payments,
    creditNotes,
    expenses,
    suppliers,
    cashBookEntries,
    whatsappTemplates,
    whatsappAutomations,
    whatsappMessages,
    campaigns,
    notifications,
  };
}
