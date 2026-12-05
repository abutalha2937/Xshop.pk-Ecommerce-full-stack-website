// Role-based access control. Enforced SERVER-SIDE in admin actions via
// requireAdmin(permission) — never rely on hidden UI alone.

export const ADMIN_ROLES = [
  "admin", "manager", "order_manager", "inventory_manager", "marketing_manager", "accountant", "support", "staff",
] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

// Permission domains — "x.read" = view only, "x" = full manage
export const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  admin: ["*"], // super admin — everything incl. staff management
  manager: ["dashboard", "products", "categories", "orders", "customers", "inventory", "coupons", "reviews", "content", "banners", "corporate", "finance", "integrations", "settings", "reports", "shipments", "staff.read"],
  order_manager: ["dashboard", "orders", "shipments", "customers", "corporate", "reports"],
  inventory_manager: ["dashboard", "products", "categories", "inventory", "corporate"],
  marketing_manager: ["dashboard", "products.read", "orders.read", "customers", "coupons", "reviews", "content", "banners", "integrations", "reports"],
  accountant: ["dashboard", "orders.read", "finance", "reports", "customers.read"],
  support: ["dashboard", "orders.read", "customers", "corporate", "reviews"],
  staff: ["dashboard", "orders.read"],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Super Admin",
  manager: "Store Manager",
  order_manager: "Order Manager",
  inventory_manager: "Inventory Manager",
  marketing_manager: "Marketing Manager",
  accountant: "Accountant",
  support: "Customer Support",
  staff: "Staff",
};

// can("orders") matches "orders"; can("orders.read") also passes if user has "orders".
// If a staff member's extra perms contain "only", the role is ignored and ONLY
// the extra list applies — lets you give a staff member access to just one
// section. Super Admin ("*") is never restricted.
export function can(role: string, permission: string, extra?: string[] | null): boolean {
  const perms = ROLE_PERMISSIONS[role as AdminRole] ?? ROLE_PERMISSIONS.staff;
  if (perms.includes("*")) return true;
  if (extra?.includes("only")) {
    if (extra.includes(permission)) return true;
    if (permission.endsWith(".read") && extra.includes(permission.slice(0, -5))) return true;
    return false;
  }
  if (extra?.includes(permission)) return true;
  if (perms.includes(permission)) return true;
  // read permission satisfied by full manage permission
  if (permission.endsWith(".read") && perms.includes(permission.slice(0, -5))) return true;
  return false;
}
