import {
  ModuleKey,
  ModulePermission,
  PermissionSet,
  Role,
  RoleName,
  SpecialPermission,
  User,
} from "../types";

export const ALL_MODULES: { key: ModuleKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "pos", label: "POS / Create Invoice" },
  { key: "invoices", label: "All Invoices" },
  { key: "payments", label: "Payments" },
  { key: "credit_notes", label: "Credit Notes" },
  { key: "customers", label: "Customers CRM" },
  { key: "loyalty", label: "Loyalty & Rewards" },
  { key: "coupons", label: "Coupons & Offers" },
  { key: "products", label: "Products & Inventory" },
  { key: "whatsapp", label: "WhatsApp CRM" },
  { key: "finance", label: "Finance & Expenses" },
  { key: "reports", label: "Reports & Analytics" },
  { key: "employees", label: "Employees & Roles" },
  { key: "notifications", label: "Notifications" },
  { key: "settings", label: "Settings" },
];

export const SPECIAL_PERMISSION_LABELS: {
  key: SpecialPermission;
  label: string;
}[] = [
  { key: "edit_price", label: "Edit Item Price on POS" },
  { key: "cancel_invoice", label: "Cancel / Void Invoices" },
  { key: "give_discount", label: "Apply Manual Discounts" },
  { key: "view_reports", label: "View Business & Financial Reports" },
  { key: "manage_roles", label: "Manage Employee Roles & Permissions" },
  { key: "export_data", label: "Export PDF / Excel / CSV" },
];

const fullMod = (): ModulePermission => ({
  view: true,
  create: true,
  edit: true,
  delete: true,
  export: true,
});

const readOnlyMod = (): ModulePermission => ({
  view: true,
  create: false,
  edit: false,
  delete: false,
  export: false,
});

const noMod = (): ModulePermission => ({
  view: false,
  create: false,
  edit: false,
  delete: false,
  export: false,
});

function buildModules(
  overrides: Partial<Record<ModuleKey, ModulePermission>>,
  fallback: ModulePermission
): Record<ModuleKey, ModulePermission> {
  const result = {} as Record<ModuleKey, ModulePermission>;
  for (const m of ALL_MODULES) {
    result[m.key] = overrides[m.key] ? { ...overrides[m.key]! } : { ...fallback };
  }
  return result;
}

export function getDefaultPermissionsForRole(roleName: RoleName): PermissionSet {
  switch (roleName) {
    case "Owner":
      return {
        modules: buildModules({}, fullMod()),
        special: {
          edit_price: true,
          cancel_invoice: true,
          give_discount: true,
          view_reports: true,
          manage_roles: true,
          export_data: true,
        },
      };
    case "Admin":
      return {
        modules: buildModules(
          {
            settings: { view: true, create: true, edit: true, delete: false, export: true },
          },
          fullMod()
        ),
        special: {
          edit_price: true,
          cancel_invoice: true,
          give_discount: true,
          view_reports: true,
          manage_roles: true,
          export_data: true,
        },
      };
    case "Manager":
      return {
        modules: buildModules(
          {
            employees: readOnlyMod(),
            settings: noMod(),
          },
          { view: true, create: true, edit: true, delete: false, export: true }
        ),
        special: {
          edit_price: true,
          cancel_invoice: true,
          give_discount: true,
          view_reports: true,
          manage_roles: false,
          export_data: true,
        },
      };
    case "Accountant":
      return {
        modules: buildModules(
          {
            dashboard: readOnlyMod(),
            pos: noMod(),
            invoices: { view: true, create: false, edit: true, delete: false, export: true },
            payments: fullMod(),
            credit_notes: fullMod(),
            customers: readOnlyMod(),
            products: readOnlyMod(),
            loyalty: readOnlyMod(),
            coupons: readOnlyMod(),
            whatsapp: noMod(),
            finance: fullMod(),
            reports: { view: true, create: true, edit: false, delete: false, export: true },
            employees: noMod(),
            notifications: readOnlyMod(),
            settings: noMod(),
          },
          noMod()
        ),
        special: {
          edit_price: false,
          cancel_invoice: false,
          give_discount: false,
          view_reports: true,
          manage_roles: false,
          export_data: true,
        },
      };
    case "Sales Staff":
      return {
        modules: buildModules(
          {
            dashboard: readOnlyMod(),
            pos: { view: true, create: true, edit: true, delete: false, export: false },
            invoices: { view: true, create: true, edit: false, delete: false, export: false },
            payments: { view: true, create: true, edit: false, delete: false, export: false },
            credit_notes: readOnlyMod(),
            customers: { view: true, create: true, edit: true, delete: false, export: false },
            loyalty: { view: true, create: true, edit: false, delete: false, export: false },
            coupons: readOnlyMod(),
            products: readOnlyMod(),
            whatsapp: { view: true, create: true, edit: false, delete: false, export: false },
            finance: noMod(),
            reports: noMod(),
            employees: noMod(),
            notifications: readOnlyMod(),
            settings: noMod(),
          },
          noMod()
        ),
        special: {
          edit_price: false,
          cancel_invoice: false,
          give_discount: true,
          view_reports: false,
          manage_roles: false,
          export_data: false,
        },
      };
    case "Cashier":
      return {
        modules: buildModules(
          {
            dashboard: readOnlyMod(),
            pos: { view: true, create: true, edit: false, delete: false, export: false },
            invoices: { view: true, create: true, edit: false, delete: false, export: false },
            payments: { view: true, create: true, edit: false, delete: false, export: false },
            credit_notes: noMod(),
            customers: { view: true, create: true, edit: false, delete: false, export: false },
            loyalty: { view: true, create: true, edit: false, delete: false, export: false },
            coupons: readOnlyMod(),
            products: readOnlyMod(),
            whatsapp: noMod(),
            finance: noMod(),
            reports: noMod(),
            employees: noMod(),
            notifications: readOnlyMod(),
            settings: noMod(),
          },
          noMod()
        ),
        special: {
          edit_price: false,
          cancel_invoice: false,
          give_discount: false,
          view_reports: false,
          manage_roles: false,
          export_data: false,
        },
      };
    case "Viewer":
      return {
        modules: buildModules(
          {
            employees: noMod(),
            settings: noMod(),
          },
          readOnlyMod()
        ),
        special: {
          edit_price: false,
          cancel_invoice: false,
          give_discount: false,
          view_reports: true,
          manage_roles: false,
          export_data: false,
        },
      };
  }
}

export function resolveUserPermissions(user: User | null, role: Role | null): PermissionSet {
  const base = role
    ? role.permissions
    : getDefaultPermissionsForRole(user?.roleName ?? "Viewer");
  if (!user?.customPermissions) return base;

  return {
    modules: {
      ...base.modules,
      ...(user.customPermissions.modules ?? {}),
    },
    special: {
      ...base.special,
      ...(user.customPermissions.special ?? {}),
    },
  };
}

export function canAccessModule(
  perms: PermissionSet,
  module: ModuleKey,
  action: keyof ModulePermission = "view"
): boolean {
  return Boolean(perms.modules[module]?.[action]);
}

export function canSpecial(
  perms: PermissionSet,
  key: SpecialPermission
): boolean {
  return Boolean(perms.special[key]);
}
