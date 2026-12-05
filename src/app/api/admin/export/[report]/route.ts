import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csvResponse(name: string, header: string[], rows: (string | number)[][]) {
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

const RANGES: Record<string, number> = { today: 0, yesterday: 1, "7d": 7, "30d": 30, "90d": 90, all: -1 };

export async function GET(req: NextRequest, { params }: { params: Promise<{ report: string }> }) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { report } = await params;

  const days = RANGES[req.nextUrl.searchParams.get("range") ?? "30d"] ?? 30;
  const where: { createdAt?: { gte: Date } } = {};
  if (days >= 0) where.createdAt = { gte: new Date(Date.now() - days * 86400000) };

  switch (report) {
    case "products": {
      const items = await prisma.orderItem.groupBy({
        by: ["productId", "title"],
        _sum: { qty: true, price: true },
        where: { order: where },
        orderBy: { _sum: { qty: "desc" } },
        take: 1000,
      });
      return csvResponse("product-performance", ["Product", "Units sold", "Revenue (PKR)"],
        items.map((i) => [i.title, i._sum.qty ?? 0, i._sum.price ?? 0]));
    }
    case "categories": {
      const products = await prisma.product.findMany({
        include: { category: { select: { name: true } }, orderItems: { where: { order: where }, select: { qty: true, price: true } } },
      });
      const byCat = new Map<string, { units: number; revenue: number }>();
      for (const p of products) {
        const k = p.category?.name ?? "Uncategorized";
        const row = byCat.get(k) ?? { units: 0, revenue: 0 };
        for (const i of p.orderItems) { row.units += i.qty; row.revenue += i.qty * i.price; }
        if (row.units || row.revenue) byCat.set(k, row);
      }
      return csvResponse("category-performance", ["Category", "Units sold", "Revenue (PKR)"],
        [...byCat.entries()].sort((a, b) => b[1].revenue - a[1].revenue).map(([k, v]) => [k, v.units, v.revenue]));
    }
    case "inventory": {
      const products = await prisma.product.findMany({
        select: { title: true, sku: true, stock: true, price: true, costPrice: true, status: true },
        orderBy: { stock: "asc" }, take: 5000,
      });
      return csvResponse("inventory", ["Product", "SKU", "Stock", "Price", "Cost", "Stock value (cost)", "Status"],
        products.map((p) => [p.title, p.sku ?? "", p.stock, p.price, p.costPrice ?? "", p.stock * (p.costPrice ?? 0), p.status]));
    }
    case "stock-movement": {
      const logs = await prisma.inventoryLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 5000 });
      const titles = new Map((await prisma.product.findMany({ where: { id: { in: [...new Set(logs.map((l) => l.productId))] } }, select: { id: true, title: true } })).map((p) => [p.id, p.title]));
      return csvResponse("stock-movement", ["Date", "Product", "Change", "Reason", "Ref"],
        logs.map((l) => [l.createdAt.toISOString(), titles.get(l.productId) ?? l.productId, l.change, l.reason ?? "", `${l.refType ?? ""}${l.refId ? `:${l.refId}` : ""}`]));
    }
    case "discounts": {
      const coupons = await prisma.coupon.findMany({ orderBy: { usedCount: "desc" }, take: 1000 });
      return csvResponse("discounts", ["Code", "Type", "Value", "Min order", "Used", "Limit", "Active"],
        coupons.map((c) => [c.code, c.type, c.value, c.minOrder, c.usedCount, c.usageLimit ?? "", c.isActive ? "yes" : "no"]));
    }
    case "returns": {
      const rmas = await prisma.rmaRequest.findMany({ where, orderBy: { createdAt: "desc" }, take: 5000 });
      return csvResponse("returns", ["RMA #", "Order", "Name", "Phone", "Product", "Reason", "Resolution", "Status", "Created"],
        rmas.map((r) => [r.rmaNumber, r.orderNumber ?? "", r.name, r.phone, r.product ?? "", r.reason ?? "", r.resolution ?? "", r.status, r.createdAt.toISOString().slice(0, 10)]));
    }
    case "supplier-purchases": {
      const pos = await prisma.purchaseOrder.findMany({ where, include: { supplier: { select: { name: true } }, items: true }, take: 1000 });
      return csvResponse("supplier-purchases", ["PO #", "Supplier", "Status", "Items", "Units ordered", "Units received", "Cost", "Created"],
        pos.map((p) => [p.poNumber, p.supplier.name, p.status, p.items.length,
          p.items.reduce((s, i) => s + i.qty, 0), p.items.reduce((s, i) => s + i.receivedQty, 0),
          p.items.reduce((s, i) => s + i.qty * i.unitCost, 0), p.createdAt.toISOString().slice(0, 10)]));
    }
    case "payments": {
      const payments = await prisma.payment.findMany({ where, orderBy: { createdAt: "desc" }, take: 10000, include: { order: { select: { orderNumber: true } } } });
      return csvResponse("payments", ["Order #", "Method", "Amount", "Status", "Processed", "Created"],
        payments.map((p) => [p.order.orderNumber, p.method, p.amount, p.status, p.processedAt?.toISOString().slice(0, 10) ?? "", p.createdAt.toISOString().slice(0, 10)]));
    }
    case "rto": {
      const orders = await prisma.order.findMany({ where: { status: "returned", ...(where.createdAt ? { rtoAt: { gte: where.createdAt.gte } } : {}) }, take: 5000 });
      return csvResponse("rto", ["Order #", "Courier", "Tracking", "RTO date", "Charges", "Reason"],
        orders.map((o) => [o.orderNumber, o.courier ?? "", o.trackingNumber ?? "", o.rtoAt?.toISOString().slice(0, 10) ?? "", o.rtoCharges ?? "", o.rtoReason ?? ""]));
    }
    default:
      return NextResponse.json({ error: "Unknown report" }, { status: 404 });
  }
}
