export type BusinessCategory =
  | "Retail & Department Store"
  | "Apparel & Fashion Boutique"
  | "Electronics & Appliances"
  | "Grocery & Supermarket"
  | "Pharmacy & Wellness"
  | "Jewellery & Accessories"
  | "Hardware & Home Decor"
  | "Salon & Personal Care";

export type PlanTier = "STARTER" | "GROWTH" | "BUSINESS" | "ENTERPRISE";

export type SubscriptionStatus = "active" | "trial" | "expired" | "suspended";

export interface PlanLimits {
  maxUsers: number;
  maxInvoicesPerMonth: number;
  maxCustomers: number;
  maxProducts: number;
  maxStorageMb: number;
  maxWhatsappMessages: number;
}

export interface PlanFeatureFlags {
  whatsappAutomation: boolean;
  loyaltyProgram: boolean;
  advancedReports: boolean;
  customBranding: boolean;
  multiBranch: boolean;
  apiAccess: boolean;
}

export interface SubscriptionPlan {
  id: string;
  tier: PlanTier;
  name: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  description: string;
  limits: PlanLimits;
  features: PlanFeatureFlags;
  isActive: boolean;
  createdAt: string;
}

export interface Subscription {
  id: string;
  companyId: string;
  planId: string;
  tier: PlanTier;
  status: SubscriptionStatus;
  billingCycle: "monthly" | "annual";
  amountInr: number;
  startDate: string;
  endDate: string;
  trialEndsAt?: string;
  autoRenew: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  mobile: string;
  category: BusinessCategory;
  gstin?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  logoBase64?: string;
  status: "active" | "suspended" | "trial";
  subscriptionId: string;
  storageUsedMb: number;
  onboardingCompleted: boolean;
  onboardingSteps: {
    addedProduct: boolean;
    addedCustomer: boolean;
    configuredLoyalty: boolean;
    createdInvoice: boolean;
  };
  createdAt: string;
}

export interface LoyaltyRulesConfig {
  enabled: boolean;
  earnRupeesPerPoint: number; // e.g., 100 INR spent = 1 point (or 10 INR = 1 point)
  pointsPerUnitEarn: number; // e.g., 1 point per earnRupeesPerPoint
  pointValueInr: number; // 1 point = ₹1
  welcomeBonusPoints: number;
  birthdayBonusPoints: number;
  anniversaryBonusPoints: number;
  referralBonusPoints: number;
  expiryDays: number;
  minRedemptionPoints: number;
  maxRedemptionPointsPerInvoice: number;
  maxRedemptionPercentOfInvoice: number;
}

export interface CompanySettings {
  id: string;
  companyId: string;
  invoicePrefix: string;
  invoiceNumberFormat: string; // e.g. "{PREFIX}/{FY}/{SEQ}"
  nextInvoiceNumber: number;
  invoiceFooter: string;
  paymentTerms: string;
  termsAndConditions: string;
  signatureBase64?: string;
  primaryColor: string;
  accentColor: string;
  gstEnabled: boolean;
  defaultGstRate: number;
  pricesIncludeTax: boolean;
  currencySymbol: string;
  currencyCode: string;
  financialYearStartMonth: number; // 4 = April
  loyaltyRules: LoyaltyRulesConfig;
  customerCategoryRules: {
    vipMinSpend: number;
    premiumMinSpend: number;
    highValueMinSpend: number;
    regularMinInvoices: number;
    inactiveDays: number;
  };
  whatsappConfig: {
    connected: boolean;
    phoneNumberId: string;
    businessAccountId: string;
    accessTokenMasked: string;
    webhookVerifyToken: string;
    lastTestedAt?: string;
  };
  emailConfig: {
    senderName: string;
    senderEmail: string;
    smtpConfigured: boolean;
  };
  notificationPrefs: {
    lowStockAlert: boolean;
    overdueInvoiceAlert: boolean;
    couponExpiringAlert: boolean;
    birthdayAlert: boolean;
    newPaymentAlert: boolean;
  };
  cashBookOpeningBalance: number;
}

export type RoleName =
  | "Owner"
  | "Admin"
  | "Manager"
  | "Accountant"
  | "Sales Staff"
  | "Cashier"
  | "Viewer";

export type ModuleKey =
  | "dashboard"
  | "pos"
  | "invoices"
  | "payments"
  | "credit_notes"
  | "customers"
  | "loyalty"
  | "coupons"
  | "products"
  | "whatsapp"
  | "finance"
  | "reports"
  | "employees"
  | "notifications"
  | "settings";

export type SpecialPermission =
  | "edit_price"
  | "cancel_invoice"
  | "give_discount"
  | "view_reports"
  | "manage_roles"
  | "export_data";

export interface ModulePermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
}

export interface PermissionSet {
  modules: Record<ModuleKey, ModulePermission>;
  special: Record<SpecialPermission, boolean>;
}

export interface Role {
  id: string;
  companyId: string;
  name: RoleName;
  description: string;
  permissions: PermissionSet;
  isSystem: boolean;
}

export interface Permission {
  id: string;
  companyId: string;
  key: string;
  label: string;
  module: ModuleKey;
}

export interface UserRole {
  id: string;
  companyId: string;
  userId: string;
  roleId: string;
  assignedAt: string;
}

export interface User {
  id: string;
  companyId: string;
  name: string;
  email: string;
  mobile: string;
  passwordHash: string;
  roleId: string;
  roleName: RoleName;
  customPermissions?: Partial<PermissionSet>;
  isActive: boolean;
  isOwner: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export type CustomerCategory =
  | "New"
  | "Regular"
  | "VIP"
  | "Premium"
  | "Inactive"
  | "High Value";

export interface CustomerNote {
  id: string;
  content: string;
  createdBy: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  companyId: string;
  customerCode: string; // e.g., CUST-0001
  qrToken: string; // non-guessable nanoid-style token
  name: string;
  mobile: string;
  whatsappNumber: string;
  whatsappOptIn: boolean;
  email?: string;
  dob?: string; // YYYY-MM-DD
  anniversary?: string; // YYYY-MM-DD
  address: string;
  city: string;
  state: string;
  pincode?: string;
  gstin?: string;
  category: CustomerCategory;
  manualCategoryOverride?: boolean;
  groupIds: string[];
  totalPurchases: number;
  totalSpent: number;
  totalInvoices: number;
  pendingAmount: number;
  averageOrderValue: number;
  lastPurchaseAt?: string;
  registrationDate: string;
  notes: CustomerNote[];
  isActive: boolean;
  createdAt: string;
}

export interface CustomerGroup {
  id: string;
  companyId: string;
  name: string;
  description: string;
  color: string;
  memberIds: string[];
  createdAt: string;
}

export type SegmentRuleField =
  | "totalSpent"
  | "totalInvoices"
  | "inactiveDays"
  | "birthdayMonth"
  | "category"
  | "pendingAmount";

export type SegmentOperator = "gt" | "lt" | "eq" | "gte" | "lte";

export interface SegmentRule {
  field: SegmentRuleField;
  operator: SegmentOperator;
  value: string | number;
}

export interface CustomerSegment {
  id: string;
  companyId: string;
  name: string;
  description: string;
  matchType: "all" | "any";
  rules: SegmentRule[];
  createdAt: string;
}

export interface ProductCategory {
  id: string;
  companyId: string;
  name: string;
  description: string;
  gstRateDefault: number;
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  name: string; // e.g., "Navy / M"
  sku: string;
  barcode: string;
  stock: number;
  sellingPriceDelta: number;
}

export interface Product {
  id: string;
  companyId: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  categoryName: string;
  brand: string;
  hsnCode: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate: number; // 0, 5, 12, 18, 28
  stock: number;
  unit: string; // pcs, kg, box, ltr, set
  lowStockThreshold: number;
  imageUrl?: string;
  imageBase64?: string;
  variants: ProductVariant[];
  isActive: boolean;
  createdAt: string;
}

export interface InventoryRecord {
  id: string;
  companyId: string;
  productId: string;
  variantId?: string;
  quantityOnHand: number;
  reservedQuantity: number;
  reorderLevel: number;
  updatedAt: string;
}

export type StockMovementType =
  | "sale"
  | "purchase_in"
  | "adjustment_in"
  | "adjustment_out"
  | "return_in"
  | "cancel_reversal";

export interface StockMovement {
  id: string;
  companyId: string;
  productId: string;
  productName: string;
  variantId?: string;
  type: StockMovementType;
  quantityDelta: number; // + or -
  previousStock: number;
  newStock: number;
  referenceId?: string;
  referenceNumber?: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export type InvoiceStatus =
  | "Draft"
  | "Unpaid"
  | "Partially Paid"
  | "Paid"
  | "Overdue"
  | "Cancelled"
  | "Refunded";

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  companyId: string;
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  taxableValue: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  lineTotal: number;
}

export type PaymentMethod =
  | "Cash"
  | "UPI"
  | "Debit Card"
  | "Credit Card"
  | "Bank Transfer"
  | "Cheque"
  | "Other";

export interface Invoice {
  id: string;
  companyId: string;
  invoiceNumber: string;
  idempotencyKey: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerGstin?: string;
  customerAddress: string;
  customerState: string;
  placeOfSupplyState: string;
  isInterState: boolean;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotal: number;
  itemDiscountTotal: number;
  invoiceDiscountType: "percentage" | "fixed";
  invoiceDiscountValue: number;
  invoiceDiscountAmount: number;
  couponId?: string;
  couponCode?: string;
  couponDiscount: number;
  loyaltyPointsRedeemed: number;
  loyaltyDiscount: number;
  loyaltyPointsEarned: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  shippingCharges: number;
  additionalCharges: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  pendingAmount: number;
  notes?: string;
  createdByUserId: string;
  createdByName: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  companyId: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  idempotencyKey: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
  status: "completed" | "reversed" | "refunded";
  paymentDate: string;
  createdBy: string;
  createdAt: string;
}

export interface CreditNoteItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  taxAmount: number;
  totalAmount: number;
}

export interface CreditNote {
  id: string;
  companyId: string;
  creditNoteNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  reason: string;
  items: CreditNoteItem[];
  restockItems: boolean;
  subtotal: number;
  taxTotal: number;
  totalRefundAmount: number;
  loyaltyPointsReversed: number;
  refundMethod: PaymentMethod;
  status: "issued" | "applied";
  createdBy: string;
  createdAt: string;
}

export type ExpenseCategory =
  | "Rent & Utilities"
  | "Salaries & Wages"
  | "Inventory Purchase"
  | "Marketing & Ads"
  | "Logistics & Shipping"
  | "Software & SaaS"
  | "Maintenance & Repairs"
  | "Miscellaneous";

export interface Expense {
  id: string;
  companyId: string;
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
  createdBy: string;
  createdAt: string;
}

export interface SupplierPurchase {
  id: string;
  supplierId: string;
  billNumber: string;
  date: string;
  totalAmount: number;
  itemsCount: number;
  notes?: string;
}

export interface Supplier {
  id: string;
  companyId: string;
  name: string;
  contactPerson: string;
  mobile: string;
  email?: string;
  gstin?: string;
  address: string;
  city: string;
  totalPurchased: number;
  purchases: SupplierPurchase[];
  isActive: boolean;
  createdAt: string;
}

export interface LoyaltyAccount {
  id: string;
  companyId: string;
  customerId: string;
  pointsBalance: number;
  totalEarned: number;
  totalRedeemed: number;
  totalExpired: number;
  updatedAt: string;
}

export type LoyaltyTransactionType =
  | "earn"
  | "redeem"
  | "bonus"
  | "manual_add"
  | "manual_deduct"
  | "reversal"
  | "expiry";

export interface LoyaltyTransaction {
  id: string;
  companyId: string;
  loyaltyAccountId: string;
  customerId: string;
  customerName: string;
  type: LoyaltyTransactionType;
  pointsDelta: number;
  runningBalance: number;
  invoiceId?: string;
  invoiceNumber?: string;
  idempotencyKey?: string;
  reason: string;
  expiresAt?: string;
  isExpired?: boolean;
  createdBy: string;
  createdAt: string;
}

export type CouponType =
  | "percentage"
  | "flat"
  | "free_shipping"
  | "bogo"
  | "buy_x_get_y"
  | "first_purchase"
  | "category_discount"
  | "product_discount"
  | "tiered_spend"
  | "cashback_points";

export interface Coupon {
  id: string;
  companyId: string;
  name: string;
  code: string;
  description: string;
  type: CouponType;
  value: number; // percentage or flat ₹ or bonus points
  buyQuantity?: number; // for buy_x_get_y
  getQuantity?: number; // for buy_x_get_y
  tierThreshold?: number; // for tiered_spend
  minPurchase: number;
  maxDiscount: number;
  startDate: string;
  expiryDate: string;
  totalLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  applicableGroupIds: string[];
  status: "active" | "inactive" | "archived" | "expired";
  createdAt: string;
}

export interface CouponRedemption {
  id: string;
  companyId: string;
  couponId: string;
  couponCode: string;
  customerId: string;
  customerName: string;
  invoiceId: string;
  invoiceNumber: string;
  idempotencyKey: string;
  discountAmount: number;
  redeemedAt: string;
  isReversed?: boolean;
}

export type WhatsAppTemplateCategory = "utility" | "marketing";
export type WhatsAppApprovalStatus = "Approved" | "Pending" | "Rejected";

export interface WhatsAppTemplate {
  id: string;
  companyId: string;
  name: string;
  category: WhatsAppTemplateCategory;
  body: string;
  approvalStatus: WhatsAppApprovalStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type WhatsAppMessageStatus = "Queued" | "Sent" | "Delivered" | "Read" | "Failed";

export interface WhatsAppMessage {
  id: string;
  companyId: string;
  externalMessageId: string;
  customerId: string;
  customerName: string;
  toPhone: string;
  templateId?: string;
  templateName: string;
  renderedBody: string;
  attachmentName?: string;
  invoiceId?: string;
  campaignId?: string;
  status: WhatsAppMessageStatus;
  errorReason?: string;
  sentAt: string;
  deliveredAt?: string;
  readAt?: string;
}

export interface CampaignRecipient {
  customerId: string;
  customerName: string;
  phone: string;
  status: WhatsAppMessageStatus;
  errorReason?: string;
}

export interface Campaign {
  id: string;
  companyId: string;
  name: string;
  templateId: string;
  templateName: string;
  audienceType: "all" | "group" | "segment" | "category";
  audienceValue: string;
  scheduledAt?: string;
  status: "completed" | "scheduled" | "sending";
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  recipients: CampaignRecipient[];
  createdBy: string;
  createdAt: string;
}

export type AutomationTrigger =
  | "new_invoice"
  | "payment_received"
  | "points_earned"
  | "birthday"
  | "inactive_60_days"
  | "invoice_overdue";

export interface WhatsAppAutomationRule {
  id: string;
  companyId: string;
  trigger: AutomationTrigger;
  label: string;
  description: string;
  templateId: string;
  enabled: boolean;
  frequencyLimitDays: number;
  requireOptIn: boolean;
  lastFiredAt?: string;
  fireCount: number;
}

export interface WhatsAppAutomationLog {
  id: string;
  companyId: string;
  ruleId: string;
  trigger: AutomationTrigger;
  customerId: string;
  customerName: string;
  status: "sent" | "skipped_opt_out" | "skipped_rate_limit" | "failed";
  detail: string;
  createdAt: string;
}

export interface CashBookEntry {
  id: string;
  companyId: string;
  date: string;
  type: "in" | "out";
  source: "invoice_payment" | "expense" | "manual";
  referenceId?: string;
  description: string;
  amount: number;
  createdBy: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  companyId: string;
  type: "low_stock" | "overdue" | "coupon_expiring" | "birthday" | "payment" | "automation" | "system";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  companyId: string; // "PLATFORM" for super-admin platform actions
  actorUserId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeSummary?: string;
  afterSummary?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  companyId: string;
  companyName: string;
  subject: string;
  category: "Billing" | "Technical" | "WhatsApp API" | "Plan Upgrade";
  priority: "Low" | "Medium" | "High";
  status: "Open" | "In Progress" | "Resolved";
  replies: {
    sender: string;
    message: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface DataAccessRequest {
  id: string;
  companyId: string;
  companyName: string;
  requestedBy: string;
  reason: string;
  status: "active" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  companyId: string;
  device: string;
  ip: string;
  startedAt: string;
  isCurrent: boolean;
}
