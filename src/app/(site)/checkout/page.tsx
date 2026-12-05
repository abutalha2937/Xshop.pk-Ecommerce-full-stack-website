import { redirect } from "next/navigation";
import { getCartWithProducts } from "@/lib/cart";
import { getCustomerSession } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { prisma } from "@/lib/db";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { BeginCheckoutTrack } from "@/components/analytics/TrackEvents";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [{ items }, customer] = await Promise.all([getCartWithProducts(), getCustomerSession()]);
  if (items.length === 0) redirect("/cart");

  const cities = await prisma.city.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  const threshold = Number(await getSetting("freeShippingThreshold", "3000"));
  const defaultFee = Number(await getSetting("defaultShippingFee", "250"));
  const walletEnabled = String(await getSetting("walletEnabled", "true")) === "true";

  const lines = items.map((i) => ({
    id: i.product.id,
    title: i.product.title,
    variantName: i.variant?.name ?? null,
    qty: i.qty,
    price: i.variant?.price ?? i.product.price,
  }));
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);

  // Estimated shipping/shown total — authoritative values computed at order placement
  const estCity = cities[0];
  const estShipping = subtotal >= threshold ? 0 : estCity?.fee ?? defaultFee;
  const total = subtotal + estShipping;

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <BeginCheckoutTrack items={lines.map((l) => ({ id: l.id, name: l.title, price: l.price, qty: l.qty, variant: l.variantName }))} value={total} />
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl mb-2">Pakistani 1-Page Checkout</h1>
      <p className="text-xs sm:text-sm text-gray-500 mb-6">Cash on Delivery • No account needed • Prices verified at order placement</p>
      <CheckoutForm
        lines={lines}
        subtotal={subtotal}
        discount={0}
        shipping={estShipping}
        total={total}
        cities={cities.map((c) => ({ name: c.name, days: c.days, courier: c.courier, fee: c.fee }))}
        defaultName={customer?.name ?? ""}
        defaultPhone={customer?.phone ?? ""}
        loggedIn={!!customer}
        storeCredit={walletEnabled ? (customer?.storeCredit ?? 0) : 0}
      />
    </div>
  );
}
