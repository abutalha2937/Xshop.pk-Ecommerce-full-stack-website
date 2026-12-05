import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import Link from "next/link";
import { Search } from "lucide-react";

export const metadata = { title: "Search" };

// Global admin search — orders (number/phone/tracking), products (title/SKU),
// customers (name/phone/email), gift cards, suppliers, purchase orders.
export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("dashboard");
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const results = query.length >= 2 ? await runSearch(query) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Search</h1>
        <p className="text-sm text-gray-500">Orders, customers, products, SKUs, tracking numbers, gift cards</p>
      </div>

      <form action="/admin/search" method="get" className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input name="q" defaultValue={query} autoFocus placeholder="Order #, phone, tracking #, SKU, name…" className="w-full pl-9 pr-3 py-2.5 bg-white border border-brand-border rounded-xl text-sm" />
        </div>
        <button className="px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Search</button>
      </form>

      {query && query.length < 2 && <p className="text-sm text-gray-400">Type at least 2 characters.</p>}
      {results && <SearchResults r={results} />}
    </div>
  );
}

async function runSearch(q: string) {
  const [orders, products, customers, shipments, giftCards, pos] = await Promise.all([
    prisma.order.findMany({
      where: { OR: [
        { orderNumber: { contains: q } }, { guestPhone: { contains: q } }, { guestName: { contains: q } },
        { trackingNumber: { contains: q } }, { guestEmail: { contains: q } },
      ] },
      select: { id: true, orderNumber: true, guestName: true, guestPhone: true, total: true, status: true, city: true },
      take: 15,
    }),
    prisma.product.findMany({
      where: { OR: [{ title: { contains: q } }, { sku: { contains: q } }, { slug: { contains: q } }, { barcode: { contains: q } }] },
      select: { id: true, title: true, sku: true, price: true, stock: true, status: true },
      take: 15,
    }),
    prisma.customer.findMany({
      where: { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { email: { contains: q } }] },
      select: { id: true, name: true, phone: true, email: true },
      take: 15,
    }),
    prisma.shipment.findMany({
      where: { trackingNumber: { contains: q } },
      select: { id: true, orderId: true, courier: true, trackingNumber: true, status: true },
      take: 10,
    }),
    prisma.giftCard.findMany({
      where: { code: { contains: q } },
      select: { id: true, code: true, balance: true, disabledAt: true },
      take: 10,
    }),
    prisma.purchaseOrder.findMany({
      where: { OR: [{ poNumber: { contains: q } }, { supplier: { name: { contains: q } } }] },
      select: { id: true, poNumber: true, status: true, supplier: { select: { name: true } } },
      take: 10,
    }),
  ]);
  return { orders, products, customers, shipments, giftCards, pos };
}

function SearchResults({ r }: { r: Awaited<ReturnType<typeof runSearch>> }) {
  const empty = r.orders.length + r.products.length + r.customers.length + r.shipments.length + r.giftCards.length + r.pos.length === 0;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Section title={`Orders (${r.orders.length})`}>
        {r.orders.map((o) => (
          <Row key={o.id} href={`/admin/orders/${o.id}`} title={`${o.orderNumber} — ${formatPKR(o.total)}`} sub={`${o.guestName ?? "Guest"} · ${o.guestPhone} · ${o.city} · ${o.status}`} />
        ))}
      </Section>
      <Section title={`Products (${r.products.length})`}>
        {r.products.map((p) => (
          <Row key={p.id} href={`/admin/products/${p.id}`} title={p.title} sub={`SKU ${p.sku ?? "—"} · ${formatPKR(p.price)} · stock ${p.stock} · ${p.status}`} />
        ))}
      </Section>
      <Section title={`Customers (${r.customers.length})`}>
        {r.customers.map((c) => (
          <Row key={c.id} href={`/admin/customers/${c.id}`} title={c.name} sub={`${c.phone}${c.email ? ` · ${c.email}` : ""}`} />
        ))}
      </Section>
      <Section title={`Shipments (${r.shipments.length})`}>
        {r.shipments.map((s) => (
          <Row key={s.id} href={`/admin/orders/${s.orderId}`} title={s.trackingNumber ?? "—"} sub={`${s.courier} · ${s.status}`} />
        ))}
      </Section>
      <Section title={`Gift cards (${r.giftCards.length})`}>
        {r.giftCards.map((g) => (
          <Row key={g.id} href="/admin/gift-cards" title={g.code} sub={`balance ${formatPKR(g.balance)}${g.disabledAt ? " · disabled" : ""}`} />
        ))}
      </Section>
      <Section title={`Purchase orders (${r.pos.length})`}>
        {r.pos.map((p) => (
          <Row key={p.id} href="/admin/suppliers" title={p.poNumber} sub={`${p.supplier.name} · ${p.status}`} />
        ))}
      </Section>
      {empty && <p className="text-sm text-gray-400 lg:col-span-2">No results.</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-brand-border rounded-2xl overflow-hidden">
      <h2 className="font-display font-extrabold text-xs p-4 border-b border-brand-border uppercase tracking-wider">{title}</h2>
      <div className="divide-y divide-brand-border">{children}</div>
    </div>
  );
}

function Row({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link href={href} className="block px-4 py-2.5 hover:bg-brand-surface transition">
      <p className="text-xs font-extrabold">{title}</p>
      <p className="text-[10px] text-gray-500">{sub}</p>
    </Link>
  );
}
