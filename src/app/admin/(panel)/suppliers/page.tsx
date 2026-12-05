import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import SupplierManager from "@/components/admin/SupplierManager";

export const metadata = { title: "Suppliers" };

export default async function AdminSuppliersPage() {
  await requireAdmin("inventory");
  const [suppliers, products, pos] = await Promise.all([
    prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: { purchaseOrders: { select: { id: true } } },
    }),
    prisma.product.findMany({
      where: { status: "published" },
      orderBy: { title: "asc" },
      select: { id: true, title: true, sku: true, stock: true, costPrice: true },
    }),
    prisma.purchaseOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        supplier: { select: { name: true } },
        items: { include: { product: { select: { title: true } } } },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Suppliers &amp; Purchasing</h1>
        <p className="text-sm text-gray-500">Manage suppliers, purchase orders and receiving</p>
      </div>
      <SupplierManager
        suppliers={suppliers}
        products={products.map((p) => ({ id: p.id, name: p.title, sku: p.sku, stock: p.stock, costPrice: p.costPrice }))}
        pos={pos.map((p) => ({
          id: p.id,
          poNumber: p.poNumber,
          status: p.status,
          notes: p.notes,
          expectedAt: p.expectedAt ? p.expectedAt.toISOString() : null,
          supplier: p.supplier,
          items: p.items.map((i) => ({ id: i.id, qty: i.qty, receivedQty: i.receivedQty, unitCost: i.unitCost, product: { name: i.product.title } })),
        }))}
      />
    </div>
  );
}
