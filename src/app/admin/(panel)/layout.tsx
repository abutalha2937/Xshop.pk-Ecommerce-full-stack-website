import Link from "next/link";
import { requireAdmin, adminLogoutAction } from "@/features/admin/auth";
import {
  LayoutDashboard, Package, FolderTree, ShoppingCart, Users, Ticket,
  FileText, Image, Settings, Star, Building2, RotateCcw, Store, LogOut, Menu, Puzzle,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/inventory", label: "Inventory", icon: Package },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/content", label: "Content & CMS", icon: FileText },
  { href: "/admin/banners", label: "Banners & Hero", icon: Image },
  { href: "/admin/corporate", label: "Corporate & RMA", icon: Building2 },
  { href: "/admin/integrations", label: "Integrations", icon: Puzzle },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen bg-brand-surface flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-brand-graphite text-white flex-col hidden md:flex sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-white/10">
          <Link href="/admin" className="font-display font-extrabold text-lg tracking-tight">
            XSHOP<span className="text-brand-red">.PK</span>
          </Link>
          <p className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wider">Admin Console</p>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:bg-white/10 hover:text-white transition"
            >
              <item.icon className="w-4 h-4" /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <Link href="/" className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:bg-white/10 hover:text-white transition">
            <Store className="w-4 h-4" /> View Storefront
          </Link>
          <form action={adminLogoutAction}>
            <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:bg-brand-red hover:text-white transition">
              <LogOut className="w-4 h-4" /> Sign Out ({admin.name})
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-brand-graphite text-white px-4 py-3 flex items-center justify-between">
        <Link href="/admin" className="font-display font-extrabold">XSHOP<span className="text-brand-red">.PK</span></Link>
        <form action={adminLogoutAction}><button className="text-xs font-bold text-gray-300">Sign out</button></form>
      </div>

      <div className="flex-1 min-w-0 md:pt-0 pt-14">
        {/* Mobile nav */}
        <div className="md:hidden bg-white border-b border-brand-border px-3 py-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-brand-surface border border-brand-border whitespace-nowrap">
              {item.label}
            </Link>
          ))}
        </div>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
