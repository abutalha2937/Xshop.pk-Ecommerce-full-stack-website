import { prisma } from "@/lib/db";
import { getSessionToken, ensureSessionToken } from "@/lib/auth";
import { getCustomerSession } from "@/lib/auth";

export async function getOrCreateCart() {
  const sessionToken = await ensureSessionToken("cart");
  const customer = await getCustomerSession();

  // merge guest cart into customer cart on login
  let cart = await prisma.cart.findUnique({
    where: { sessionToken },
    include: { items: true },
  });

  if (customer && cart) {
    const custCart = await prisma.cart.findFirst({
      where: { customerId: customer.id },
      include: { items: true },
    });
    if (custCart && custCart.id !== cart.id) {
      // merge items
      for (const item of cart.items) {
        const existing = custCart.items.find(
          (i) => i.productId === item.productId && i.variantId === item.variantId
        );
        if (existing) {
          await prisma.cartItem.update({
            where: { id: existing.id },
            data: { qty: existing.qty + item.qty },
          });
        } else {
          await prisma.cartItem.create({
            data: {
              cartId: custCart.id,
              productId: item.productId,
              variantId: item.variantId,
              qty: item.qty,
            },
          });
        }
      }
      await prisma.cart.delete({ where: { id: cart.id } });
      cart = await prisma.cart.findUnique({
        where: { id: custCart.id },
        include: { items: true },
      });
    } else if (!custCart) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { customerId: customer.id },
      });
    }
  }

  if (!cart) {
    cart = await prisma.cart.create({
      data: { sessionToken, customerId: customer?.id ?? null },
      include: { items: true },
    });
  }
  return cart;
}

// Read-only cart lookup for Server Components — never creates carts or cookies.
export async function getCartWithProducts() {
  const customer = await getCustomerSession();
  const token = await getSessionToken("cart");

  let cart = null;
  if (customer) {
    cart = await prisma.cart.findFirst({
      where: { customerId: customer.id },
      include: { items: true },
    });
  }
  if (!cart && token) {
    cart = await prisma.cart.findUnique({
      where: { sessionToken: token },
      include: { items: true },
    });
  }
  if (!cart) return { cart: null, items: [] };

  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          variants: true,
          category: true,
        },
      },
      variant: true,
    },
  });
  return { cart, items };
}
