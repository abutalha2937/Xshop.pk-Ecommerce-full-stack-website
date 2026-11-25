import { prisma } from "@/lib/db";
import { getCartWithProducts } from "@/lib/cart";
import { getCustomerSession, getSessionToken } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import SiteHeader from "@/components/layout/SiteHeader";
import Footer from "@/components/layout/Footer";
import MobileDock from "@/components/layout/MobileDock";
import CartBadgeSync from "@/components/layout/CartBadgeSync";
import CartDrawerHost from "@/components/cart/CartDrawerHost";
import TrackingScripts from "@/components/analytics/TrackingScripts";

// Storefront chrome — header, footer, mobile dock, cart drawer, tracking.
// Routes outside this group (admin, api, login) render bare.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, menuItems, customer, { items }, wishlistCount] = await Promise.all([
    getSettings(),
    prisma.menuItem.findMany({
      where: { location: "header", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    getCustomerSession(),
    getCartWithProducts(),
    getSessionToken("wishlist").then(async (token) => {
      const cust = await getCustomerSession();
      if (!cust && !token) return 0;
      return prisma.wishlistItem.count({
        where: cust ? { customerId: cust.id } : { sessionToken: token },
      });
    }),
  ]);

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const cartTotal = items.reduce((s, i) => s + i.qty * (i.variant?.price ?? i.product.price), 0);

  return (
    <>
      <TrackingScripts />
      <CartBadgeSync count={cartCount} total={cartTotal} wishlistCount={wishlistCount} />
      <SiteHeader
        announcement={settings.announcementText ?? "Nationwide Cash on Delivery Across Pakistan • Free Shipping Over Rs. 3,000"}
        menu={menuItems.map((m) => ({ id: m.id, label: m.label, url: m.url }))}
        cartCount={cartCount}
        cartTotal={cartTotal}
        wishlistCount={wishlistCount}
        accountLabel={customer ? customer.name.split(" ")[0] : "Account"}
        whatsappNumber={settings.whatsappNumber ?? "923008492000"}
      />
      <main className="flex-1 min-h-[70vh] pb-24 lg:pb-0">{children}</main>
      <Footer />
      <MobileDock cartCount={cartCount} />
      <CartDrawerHost freeShippingThreshold={Number(settings.freeShippingThreshold ?? 3000)} />
    </>
  );
}
