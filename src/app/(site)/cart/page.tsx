import { getCartWithProducts } from "@/lib/cart";
import CartView, { type CartLine } from "@/components/cart/CartView";
import { ViewCartTrack } from "@/components/analytics/TrackEvents";
import { getSetting } from "@/lib/settings";

export const metadata = { title: "Shopping Cart" };

export default async function CartPage() {
  const [{ items }, threshold] = await Promise.all([
    getCartWithProducts(),
    getSetting("freeShippingThreshold", "3000").then(Number),
  ]);

  const lines: CartLine[] = items.map((i) => ({
    id: i.id,
    productId: i.productId,
    slug: i.product.slug,
    title: i.product.title,
    variantName: i.variant?.name ?? null,
    price: i.variant?.price ?? i.product.price,
    compareAtPrice: i.product.compareAtPrice,
    image: i.product.images[0]?.url ?? null,
    qty: i.qty,
    stock: i.variant ? i.variant.stock : i.product.stock,
  }));
  const subtotal = lines.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <>
      {lines.length > 0 && (
        <ViewCartTrack
          items={lines.map((l) => ({ id: l.productId, name: l.title, price: l.price, qty: l.qty, variant: l.variantName }))}
          value={subtotal}
        />
      )}
      <CartView items={lines} subtotal={subtotal} threshold={threshold} />
    </>
  );
}
