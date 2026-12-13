import {
  AppNotification,
  AuditLog,
  Campaign,
  CashBookEntry,
  Company,
  CompanySettings,
  Coupon,
  CouponRedemption,
  CreditNote,
  Customer,
  CustomerGroup,
  CustomerSegment,
  DataAccessRequest,
  Expense,
  InventoryRecord,
  Invoice,
  LoyaltyAccount,
  LoyaltyTransaction,
  Payment,
  PlanTier,
  Product,
  ProductCategory,
  Role,
  StockMovement,
  Subscription,
  SubscriptionPlan,
  Supplier,
  SupportTicket,
  User,
  WhatsAppAutomationLog,
  WhatsAppAutomationRule,
  WhatsAppMessage,
  WhatsAppTemplate,
} from "../types";
import { makeDateISO, makeDateStr } from "./catalogData";
import { generateRichCompanyBundle } from "./companySeeder";

export interface DemoDatabaseState {
  companies: Company[];
  settings: CompanySettings[];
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
  whatsappAutomationLogs: WhatsAppAutomationLog[];
  whatsappMessages: WhatsAppMessage[];
  campaigns: Campaign[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  subscriptionPlans: SubscriptionPlan[];
  subscriptions: Subscription[];
  supportTickets: SupportTicket[];
  dataAccessRequests: DataAccessRequest[];
}

export function buildSeedDatabase(): DemoDatabaseState {
  const subscriptionPlans: SubscriptionPlan[] = [
    {
      id: "plan_starter",
      tier: "STARTER",
      name: "Starter",
      monthlyPriceInr: 499,
      annualPriceInr: 4990,
      description: "Essential GST billing & inventory for solo storefronts",
      limits: {
        maxUsers: 3,
        maxInvoicesPerMonth: 250,
        maxCustomers: 300,
        maxProducts: 150,
        maxStorageMb: 250,
        maxWhatsappMessages: 200,
      },
      features: {
        whatsappAutomation: false,
        loyaltyProgram: true,
        advancedReports: false,
        customBranding: true,
        multiBranch: false,
        apiAccess: false,
      },
      isActive: true,
      createdAt: makeDateISO(400),
    },
    {
      id: "plan_growth",
      tier: "GROWTH",
      name: "Growth",
      monthlyPriceInr: 999,
      annualPriceInr: 9990,
      description: "Growing retail with loyalty, coupons & WhatsApp CRM",
      limits: {
        maxUsers: 8,
        maxInvoicesPerMonth: 1000,
        maxCustomers: 2000,
        maxProducts: 800,
        maxStorageMb: 1024,
        maxWhatsappMessages: 1500,
      },
      features: {
        whatsappAutomation: true,
        loyaltyProgram: true,
        advancedReports: true,
        customBranding: true,
        multiBranch: false,
        apiAccess: false,
      },
      isActive: true,
      createdAt: makeDateISO(400),
    },
    {
      id: "plan_business",
      tier: "BUSINESS",
      name: "Business",
      monthlyPriceInr: 1999,
      annualPriceInr: 19990,
      description: "High-volume multi-staff billing, analytics & full CRM",
      limits: {
        maxUsers: 25,
        maxInvoicesPerMonth: 5000,
        maxCustomers: 10000,
        maxProducts: 5000,
        maxStorageMb: 5120,
        maxWhatsappMessages: 10000,
      },
      features: {
        whatsappAutomation: true,
        loyaltyProgram: true,
        advancedReports: true,
        customBranding: true,
        multiBranch: true,
        apiAccess: true,
      },
      isActive: true,
      createdAt: makeDateISO(400),
    },
    {
      id: "plan_enterprise",
      tier: "ENTERPRISE",
      name: "Enterprise",
      monthlyPriceInr: 4999,
      annualPriceInr: 49990,
      description: "Custom enterprise limits, dedicated SLA & API access",
      limits: {
        maxUsers: 100,
        maxInvoicesPerMonth: 50000,
        maxCustomers: 100000,
        maxProducts: 50000,
        maxStorageMb: 50000,
        maxWhatsappMessages: 100000,
      },
      features: {
        whatsappAutomation: true,
        loyaltyProgram: true,
        advancedReports: true,
        customBranding: true,
        multiBranch: true,
        apiAccess: true,
      },
      isActive: true,
      createdAt: makeDateISO(400),
    },
  ];

  const royal = generateRichCompanyBundle({
    companyId: "comp_royal",
    companyName: "Royal Retail Store",
    ownerName: "Rajeshwar Singhania",
    ownerEmail: "owner@royalretail.in",
    ownerMobile: "9820012345",
    prefix: "RRS",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400050",
    gstin: "27AABCR5055K1Z3",
    subscriptionId: "sub_royal",
    seedNumber: 4219,
    productCount: 120,
    customerCount: 150,
    invoiceCount: 400,
  });

  const urban = generateRichCompanyBundle({
    companyId: "comp_urban",
    companyName: "Urban Threads Boutique",
    ownerName: "Ananya Krishnamurthy",
    ownerEmail: "owner@urbanthreads.in",
    ownerMobile: "9845098765",
    prefix: "UTB",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
    gstin: "29AABCU9281M1Z7",
    subscriptionId: "sub_urban",
    seedNumber: 8831,
    productCount: 24,
    customerCount: 22,
    invoiceCount: 38,
  });

  // 10 additional platform companies for Super Admin portfolio
  const extraCompanySpecs: {
    id: string;
    name: string;
    owner: string;
    email: string;
    mobile: string;
    city: string;
    state: string;
    tier: PlanTier;
    status: "active" | "suspended" | "trial";
    storage: number;
  }[] = [
    { id: "comp_3", name: "Malabar Gold & Silks", owner: "Harish Menon", email: "harish@malabarsilks.in", mobile: "9847011223", city: "Kochi", state: "Kerala", tier: "ENTERPRISE", status: "active", storage: 1240 },
    { id: "comp_4", name: "Deccan Electronics Hub", owner: "Srinivas Rao", email: "srinivas@deccanhub.in", mobile: "9849022334", city: "Hyderabad", state: "Telangana", tier: "BUSINESS", status: "active", storage: 620 },
    { id: "comp_5", name: "Jaipur Heritage Crafts", owner: "Devendra Rathore", email: "dev@jaipurcrafts.in", mobile: "9829033445", city: "Jaipur", state: "Rajasthan", tier: "GROWTH", status: "active", storage: 290 },
    { id: "comp_6", name: "Arogya Wellness Pharmacy", owner: "Dr. Kavita Iyer", email: "kavita@arogyapharm.in", mobile: "9840044556", city: "Chennai", state: "Tamil Nadu", tier: "GROWTH", status: "active", storage: 195 },
    { id: "comp_7", name: "Surat Loom & Zari House", owner: "Jignesh Patel", email: "jignesh@suratloom.in", mobile: "9825055667", city: "Surat", state: "Gujarat", tier: "STARTER", status: "trial", storage: 48 },
    { id: "comp_8", name: "Capital Books & Stationery", owner: "Manish Kapoor", email: "manish@capitalbooks.in", mobile: "9811066778", city: "New Delhi", state: "Delhi", tier: "STARTER", status: "active", storage: 112 },
    { id: "comp_9", name: "Sahyadri Organic Mart", owner: "Prashant Joshi", email: "prashant@sahyadriorganics.in", mobile: "9822077889", city: "Pune", state: "Maharashtra", tier: "GROWTH", status: "trial", storage: 76 },
    { id: "comp_10", name: "Nizam Pearl Atelier", owner: "Farhan Siddiqui", email: "farhan@nizamatelier.in", mobile: "9848088990", city: "Hyderabad", state: "Telangana", tier: "BUSINESS", status: "suspended", storage: 340 },
    { id: "comp_11", name: "Bengaluru Brew & Pantry", owner: "Ritika Hegde", email: "ritika@blrpantry.in", mobile: "9845099001", city: "Bengaluru", state: "Karnataka", tier: "STARTER", status: "active", storage: 64 },
    { id: "comp_12", name: "Chandigarh Luxe Salon", owner: "Simran Gill", email: "simran@chandigarhluxe.in", mobile: "9814010203", city: "Chandigarh", state: "Punjab", tier: "GROWTH", status: "active", storage: 155 },
  ];

  const extraCompanies: Company[] = extraCompanySpecs.map((c, idx) => ({
    id: c.id,
    name: c.name,
    ownerName: c.owner,
    email: c.email,
    mobile: c.mobile,
    category: "Retail & Department Store",
    gstin: `27AAACC${1000 + idx}K1Z2`,
    address: `Commercial Plaza ${idx + 10}`,
    city: c.city,
    state: c.state,
    pincode: "400001",
    status: c.status,
    subscriptionId: `sub_${c.id}`,
    storageUsedMb: c.storage,
    onboardingCompleted: true,
    onboardingSteps: {
      addedProduct: true,
      addedCustomer: true,
      configuredLoyalty: true,
      createdInvoice: true,
    },
    createdAt: makeDateISO(220 - idx * 14),
  }));

  const planByTier = (tier: PlanTier) =>
    subscriptionPlans.find((p) => p.tier === tier)!;

  const subscriptions: Subscription[] = [
    {
      id: "sub_royal",
      companyId: "comp_royal",
      planId: planByTier("BUSINESS").id,
      tier: "BUSINESS",
      status: "active",
      billingCycle: "annual",
      amountInr: 19990,
      startDate: makeDateStr(-120),
      endDate: makeDateStr(245),
      autoRenew: true,
      createdAt: makeDateISO(120),
    },
    {
      id: "sub_urban",
      companyId: "comp_urban",
      planId: planByTier("GROWTH").id,
      tier: "GROWTH",
      status: "active",
      billingCycle: "monthly",
      amountInr: 999,
      startDate: makeDateStr(-18),
      endDate: makeDateStr(12),
      autoRenew: true,
      createdAt: makeDateISO(180),
    },
    ...extraCompanySpecs.map((c, idx) => {
      const plan = planByTier(c.tier);
      return {
        id: `sub_${c.id}`,
        companyId: c.id,
        planId: plan.id,
        tier: c.tier,
        status: (c.status === "suspended"
          ? "suspended"
          : c.status === "trial"
          ? "trial"
          : "active") as Subscription["status"],
        billingCycle: (idx % 3 === 0 ? "annual" : "monthly") as "annual" | "monthly",
        amountInr: idx % 3 === 0 ? plan.annualPriceInr : plan.monthlyPriceInr,
        startDate: makeDateStr(-30 - idx * 5),
        endDate: makeDateStr(c.status === "trial" ? 10 : 180),
        trialEndsAt: c.status === "trial" ? makeDateStr(10) : undefined,
        autoRenew: c.status === "active",
        createdAt: makeDateISO(120 - idx * 8),
      };
    }),
  ];

  const auditLogs: AuditLog[] = [
    {
      id: "audit_1",
      companyId: "comp_royal",
      actorUserId: royal.users[0].id,
      actorName: royal.users[0].name,
      actorRole: "Owner",
      action: "COMPANY_INITIALIZED",
      entityType: "Company",
      entityId: "comp_royal",
      afterSummary: "Royal Retail Store workspace provisioned",
      createdAt: makeDateISO(30),
    },
    {
      id: "audit_2",
      companyId: "comp_royal",
      actorUserId: royal.users[1].id,
      actorName: royal.users[1].name,
      actorRole: "Admin",
      action: "COUPON_CREATED",
      entityType: "Coupon",
      entityId: royal.coupons[0].id,
      afterSummary: "Created coupon WELCOME100 (₹100 off min ₹999)",
      createdAt: makeDateISO(15),
    },
    {
      id: "audit_3",
      companyId: "PLATFORM",
      actorUserId: "super_admin",
      actorName: "Platform Super Admin",
      actorRole: "Super Admin",
      action: "COMPANY_SUSPENDED",
      entityType: "Company",
      entityId: "comp_10",
      beforeSummary: "Status: active",
      afterSummary: "Status: suspended (Payment overdue 45 days)",
      createdAt: makeDateISO(5),
    },
  ];

  const supportTickets: SupportTicket[] = [
    {
      id: "tkt_1",
      companyId: "comp_royal",
      companyName: "Royal Retail Store",
      subject: "Meta WhatsApp Cloud template approval verification",
      category: "WhatsApp API",
      priority: "Medium",
      status: "In Progress",
      replies: [
        {
          sender: "Rajeshwar Singhania",
          message: "Please confirm webhook status for our Bandra flagship store.",
          createdAt: makeDateISO(2),
        },
        {
          sender: "Platform Support",
          message: "Webhook verified; Promotional template is queued with Meta.",
          createdAt: makeDateISO(1),
        },
      ],
      createdAt: makeDateISO(2),
    },
    {
      id: "tkt_2",
      companyId: "comp_urban",
      companyName: "Urban Threads Boutique",
      subject: "Upgrade enquiry from Growth to Business tier",
      category: "Plan Upgrade",
      priority: "Low",
      status: "Open",
      replies: [
        {
          sender: "Ananya Krishnamurthy",
          message: "We are opening our second Indiranagar studio next month and need multi-branch support.",
          createdAt: makeDateISO(1),
        },
      ],
      createdAt: makeDateISO(1),
    },
    {
      id: "tkt_3",
      companyId: "comp_10",
      companyName: "Nizam Pearl Atelier",
      subject: "Billing reconciliation & reactivation request",
      category: "Billing",
      priority: "High",
      status: "Open",
      replies: [
        {
          sender: "Farhan Siddiqui",
          message: "NEFT settlement completed; kindly lift account suspension.",
          createdAt: makeDateISO(0),
        },
      ],
      createdAt: makeDateISO(0),
    },
  ];

  const dataAccessRequests: DataAccessRequest[] = [];

  return {
    companies: [royal.company, urban.company, ...extraCompanies],
    settings: [royal.settings, urban.settings],
    roles: [...royal.roles, ...urban.roles],
    users: [...royal.users, ...urban.users],
    categories: [...royal.categories, ...urban.categories],
    products: [...royal.products, ...urban.products],
    inventory: [...royal.inventory, ...urban.inventory],
    stockMovements: [...royal.stockMovements, ...urban.stockMovements],
    customers: [...royal.customers, ...urban.customers],
    customerGroups: [...royal.customerGroups, ...urban.customerGroups],
    customerSegments: [...royal.customerSegments, ...urban.customerSegments],
    loyaltyAccounts: [...royal.loyaltyAccounts, ...urban.loyaltyAccounts],
    loyaltyTransactions: [...royal.loyaltyTransactions, ...urban.loyaltyTransactions],
    coupons: [...royal.coupons, ...urban.coupons],
    couponRedemptions: [...royal.couponRedemptions, ...urban.couponRedemptions],
    invoices: [...royal.invoices, ...urban.invoices],
    payments: [...royal.payments, ...urban.payments],
    creditNotes: [...royal.creditNotes, ...urban.creditNotes],
    expenses: [...royal.expenses, ...urban.expenses],
    suppliers: [...royal.suppliers, ...urban.suppliers],
    cashBookEntries: [...royal.cashBookEntries, ...urban.cashBookEntries],
    whatsappTemplates: [...royal.whatsappTemplates, ...urban.whatsappTemplates],
    whatsappAutomations: [...royal.whatsappAutomations, ...urban.whatsappAutomations],
    whatsappAutomationLogs: [],
    whatsappMessages: [...royal.whatsappMessages, ...urban.whatsappMessages],
    campaigns: [...royal.campaigns, ...urban.campaigns],
    notifications: [...royal.notifications, ...urban.notifications],
    auditLogs,
    subscriptionPlans,
    subscriptions,
    supportTickets,
    dataAccessRequests,
  };
}
