import Link from "next/link";
import { requireAdmin, adminLogoutAction } from "@/features/admin/auth";
import { Store, LogOut } from "lucide-react";
import AdminMobileNav from "@/components/admin/AdminMobileNav";
import AdminNavAccordion from "@/components/admin/AdminNavAccordion";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const extra = admin.permissions ? admin.permissions.split(",").map((p) => p.trim()).filter(Boolean) : null;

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
          <AdminNavAccordion role={admin.role} extraPerms={extra} />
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

      {/* Mobile top bar + drawer */}
      <AdminMobileNav adminName={admin.name} logoutAction={adminLogoutAction} role={admin.role} extraPerms={extra} />

      <div className="flex-1 min-w-0 md:pt-0 pt-14">
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
