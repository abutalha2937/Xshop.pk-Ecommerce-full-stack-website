import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { logoutAction, updateProfileAction } from "@/features/auth/actions";
import AuthForms from "@/components/account/AuthForms";
import { formatPKR } from "@/lib/utils";
import { Package, Heart, MapPin, LogOut } from "lucide-react";

export const metadata = { title: "My Account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl mb-2">Customer Account</h1>
        <p className="text-sm text-gray-500 mb-8">Sign in to view orders & wishlist â€” or keep shopping as a guest.</p>
        <AuthForms />
      </div>
    );
  }

  const { tab } = await searchParams;
  const activeTab = tab === "wishlist" ? "wishlist" : "orders";

  const [orders, wishlist] = await Promise.all([
    prisma.order.findMany({
      where: { customerId: customer.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.wishlistItem.findMany({
      where: { customerId: customer.id },
      include: { product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, category: true } } },
    }),
  ]);

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-brand-border mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase text-brand-red">Customer Portal</span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{customer.name}</h1>
          <p className="text-xs text-gray-500">{customer.email ?? ""} â€¢ {customer.phone}</p>
        </div>
        <form action={logoutAction}>
          <button className="px-4 py-2.5 bg-brand-surface border border-brand-border hover:bg-brand-red hover:text-white text-xs font-extrabold rounded-xl transition inline-flex items-center gap-1.5">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </form>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        <Link href="/account" className={`px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${activeTab === "orders" ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>
          <span className="inline-flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> My Orders ({orders.length})</span>
        </Link>
        <Link href="/account?tab=wishlist" className={`px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${activeTab === "wishlist" ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>
          <span className="inline-flex items-center gap-1.5"><Heart className="w-3.5 h-3.5" /> Wishlist ({wishlist.length})</span>
        </Link>
        <Link href="/account/addresses" className="px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap bg-brand-surface border border-brand-border inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" /> Addresses
        </Link>
      </div>

      {activeTab === "orders" ? (
        orders.length === 0 ? (
          <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
            <p className="font-extrabold">No orders yet</p>
            <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div key={o.id} className="p-5 rounded-2xl bg-white border border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="font-extrabold text-sm">{o.orderNumber}</span>
                  <span className="ml-2 px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-700 text-[11px] font-bold capitalize">{o.status.replace(/_/g, " ")}</span>
                  <p className="text-xs text-gray-600 mt-1">{o.items.map((i) => `${i.qty}Ã— ${i.title}`).join(", ")}</p>
                  <p className="text-xs font-bold mt-1">Total: {formatPKR(o.total)} â€¢ {o.createdAt.toLocaleDateString("en-PK")}</p>
                </div>
                <Link href={`/track-order?order=${o.orderNumber}&phone=${encodeURIComponent(o.guestPhone ?? customer.phone)}`} className="px-4 py-2 bg-brand-graphite hover:bg-brand-red text-white text-xs font-bold rounded-xl transition text-center">
                  Track Parcel
                </Link>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {wishlist.map((w) => (
            <div key={w.id} className="bg-white border border-brand-border rounded-2xl overflow-hidden">
              <Link href={`/product/${w.product.slug}`} className="block aspect-square bg-brand-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.product.images[0]?.url ?? ""} alt={w.product.title} className="w-full h-full object-cover" />
              </Link>
              <div className="p-3">
                <Link href={`/product/${w.product.slug}`} className="text-xs font-bold line-clamp-2 hover:text-brand-red">{w.product.title}</Link>
                <p className="text-sm font-extrabold mt-1">{formatPKR(w.product.price)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProfileCard defaultName={customer.name} defaultEmail={customer.email ?? ""} />
    </div>
  );
}

async function ProfileCard({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  return (
    <details className="mt-10 bg-white border border-brand-border rounded-3xl p-6 group">
      <summary className="font-display font-extrabold cursor-pointer list-none">Profile Settings</summary>
      <form action={async (fd: FormData) => { "use server"; await updateProfileAction(null, fd); }} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input name="name" defaultValue={defaultName} required className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <input name="email" type="email" defaultValue={defaultEmail} placeholder="Email" className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Save</button>
      </form>
    </details>
  );
}
