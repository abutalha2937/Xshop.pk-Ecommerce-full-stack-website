import {
  LayoutDashboard, Package, ShoppingCart, Users, Banknote, ShieldCheck,
  Search, BarChart3, Megaphone, Globe, Settings, LifeBuoy,
} from "lucide-react";

export type AdminNavLeaf = { href: string; label: string; perm: string };
export type AdminNavItem = {
  href?: string;            // leaf links have href; groups don't
  label: string;
  icon: typeof LayoutDashboard;
  perm: string;
  children?: AdminNavLeaf[];
};

// Shopify-style grouped navigation — top-level items open collapsible
// sub-menus. Groups expand automatically when a child page is active.
export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Home", icon: LayoutDashboard, perm: "dashboard" },

  {
    label: "Orders", icon: ShoppingCart, perm: "orders.read",
    children: [
      { href: "/admin/orders", label: "All orders", perm: "orders.read" },
      { href: "/admin/drafts", label: "Drafts", perm: "orders" },
      { href: "/admin/abandoned", label: "Abandoned checkouts", perm: "reports" },
      { href: "/admin/corporate", label: "Returns & quotes", perm: "corporate" },
    ],
  },

  {
    label: "Products", icon: Package, perm: "products.read",
    children: [
      { href: "/admin/products", label: "All products", perm: "products.read" },
      { href: "/admin/categories", label: "Collections", perm: "categories" },
      { href: "/admin/inventory", label: "Inventory", perm: "inventory" },
      { href: "/admin/suppliers", label: "Purchase orders", perm: "inventory" },
      { href: "/admin/gift-cards", label: "Gift cards", perm: "finance" },
      { href: "/admin/reviews", label: "Reviews", perm: "reviews" },
    ],
  },

  { href: "/admin/customers", label: "Customers", icon: Users, perm: "customers" },

  { href: "/admin/support", label: "Support", icon: LifeBuoy, perm: "customers" },

  {
    label: "Finances", icon: Banknote, perm: "finance",
    children: [
      { href: "/admin/finance", label: "P&L & expenses", perm: "finance" },
      { href: "/admin/shipping", label: "COD & couriers", perm: "shipments" },
    ],
  },

  {
    label: "Analytics", icon: BarChart3, perm: "reports",
    children: [
      { href: "/admin/visitors", label: "Live visitors", perm: "reports" },
      { href: "/admin/funnel", label: "Conversion funnel", perm: "reports" },
      { href: "/admin/ads", label: "Ad performance", perm: "reports" },
      { href: "/admin/traffic", label: "Traffic sources", perm: "reports" },
      { href: "/admin/reports", label: "Reports", perm: "reports" },
    ],
  },

  {
    label: "Marketing", icon: Megaphone, perm: "integrations",
    children: [
      { href: "/admin/marketing", label: "Integrations", perm: "integrations" },
      { href: "/admin/coupons", label: "Discounts", perm: "coupons" },
      { href: "/admin/automation", label: "Automation", perm: "settings" },
    ],
  },

  {
    label: "Online Store", icon: Globe, perm: "content",
    children: [
      { href: "/admin/content", label: "Pages & CMS", perm: "content" },
      { href: "/admin/banners", label: "Banners & hero", perm: "banners" },
      { href: "/admin/media", label: "Media library", perm: "content" },
      { href: "/admin/integrations", label: "SEO & code", perm: "integrations" },
    ],
  },

  { href: "/admin/search", label: "Search", icon: Search, perm: "dashboard" },
  { href: "/admin/staff", label: "Staff & Access", icon: ShieldCheck, perm: "staff" },
  {
    label: "Settings", icon: Settings, perm: "settings",
    children: [
      { href: "/admin/settings", label: "General", perm: "settings" },
      { href: "/admin/settings/store", label: "Store & branding", perm: "settings" },
    ],
  },
];

// Flat helper — every leaf href → its permission (for layouts/filters).
export function flatNav(): AdminNavLeaf[] {
  const out: AdminNavLeaf[] = [];
  for (const item of ADMIN_NAV) {
    if (item.children) out.push(...item.children);
    else if (item.href) out.push({ href: item.href, label: item.label, perm: item.perm });
  }
  return out;
}
