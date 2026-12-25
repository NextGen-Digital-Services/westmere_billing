import React from "react";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Award,
  TicketPercent,
  Package,
  MessageSquare,
  Wallet,
  BarChart3,
  UserCog,
  Bell,
  Settings,
} from "lucide-react";
import { ModuleKey } from "@/lib/types";

export interface NavItem {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  module: ModuleKey;
  children?: { label: string; href: string; module: ModuleKey }[];
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/app", icon: LayoutDashboard, module: "dashboard" },
  {
    label: "Billing & POS",
    icon: Receipt,
    module: "pos",
    children: [
      { label: "Create Invoice", href: "/app/pos", module: "pos" },
      { label: "All Invoices", href: "/app/invoices", module: "invoices" },
      { label: "Payments", href: "/app/payments", module: "payments" },
      { label: "Credit Notes", href: "/app/credit-notes", module: "credit_notes" },
    ],
  },
  {
    label: "Customers CRM",
    icon: Users,
    module: "customers",
    children: [
      { label: "All Customers", href: "/app/customers", module: "customers" },
      { label: "Customer Groups", href: "/app/customers/groups", module: "customers" },
      { label: "Customer Segments", href: "/app/customers/segments", module: "customers" },
      { label: "Scan QR Code", href: "/app/customers/scan", module: "customers" },
    ],
  },
  {
    label: "Loyalty & Rewards",
    icon: Award,
    module: "loyalty",
    children: [
      { label: "Loyalty Settings", href: "/app/loyalty", module: "loyalty" },
      { label: "Points Transactions", href: "/app/loyalty/transactions", module: "loyalty" },
      { label: "Redeem Points", href: "/app/loyalty/redeem", module: "loyalty" },
    ],
  },
  {
    label: "Coupons & Offers",
    icon: TicketPercent,
    module: "coupons",
    children: [
      { label: "Create Coupon", href: "/app/coupons/create", module: "coupons" },
      { label: "All Coupons", href: "/app/coupons", module: "coupons" },
      { label: "Coupon Analytics", href: "/app/coupons/analytics", module: "coupons" },
    ],
  },
  {
    label: "Products & Inventory",
    icon: Package,
    module: "products",
    children: [
      { label: "All Products", href: "/app/products", module: "products" },
      { label: "Categories", href: "/app/products/categories", module: "products" },
      { label: "Stock Management", href: "/app/products/stock", module: "products" },
      { label: "Suppliers", href: "/app/products/suppliers", module: "products" },
    ],
  },
  {
    label: "WhatsApp CRM",
    icon: MessageSquare,
    module: "whatsapp",
    children: [
      { label: "WhatsApp Chat", href: "/app/whatsapp/chat", module: "whatsapp" },
      { label: "Message Templates", href: "/app/whatsapp/templates", module: "whatsapp" },
      { label: "Campaigns", href: "/app/whatsapp/campaigns", module: "whatsapp" },
      { label: "Automations", href: "/app/whatsapp/automations", module: "whatsapp" },
      { label: "Message History", href: "/app/whatsapp/history", module: "whatsapp" },
    ],
  },
  {
    label: "Finance & Expenses",
    icon: Wallet,
    module: "finance",
    children: [
      { label: "Expenses", href: "/app/finance/expenses", module: "finance" },
      { label: "Payments Ledger", href: "/app/payments", module: "payments" },
      { label: "Cash Book", href: "/app/finance/cash-book", module: "finance" },
      { label: "Financial Reports", href: "/app/finance/reports", module: "finance" },
    ],
  },
  { label: "Reports & Analytics", href: "/app/reports", icon: BarChart3, module: "reports" },
  { label: "Employee Management", href: "/app/employees", icon: UserCog, module: "employees" },
  { label: "Notifications", href: "/app/notifications", icon: Bell, module: "notifications" },
  { label: "Settings", href: "/app/settings", icon: Settings, module: "settings" },
];
