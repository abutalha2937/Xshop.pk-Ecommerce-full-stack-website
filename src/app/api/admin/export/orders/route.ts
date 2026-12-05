import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

const RANGES: Record<string, number> = { today: 0, yesterday: 1, "7d": 7, "30d": 30, "90d": 90, all: -1 };

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rangeKey = req.nextUrl.searchParams.get("range") ?? "7d";
  const days = RANGES[rangeKey] ?? 7;
  const where: { createdAt?: { gte?: Date; lt?: Date } } = {};
  if (days >= 0) {
    const start = new Date();
    if (days === 0) start.setHours(0, 0, 0, 0);
    else start.setTime(start.getTime() - days * 86400000);
    where.createdAt = { gte: start };
  }
  if (rangeKey === "yesterday") {
    const end = new Date(); end.setHours(0, 0, 0, 0);
    where.createdAt = { ...(where.createdAt ?? {}), lt: end };
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { items: true, customer: { select: { name: true, email: true, phone: true } } },
    take: 5000,
  });

  const header = ["Order #", "Date", "Customer", "Phone", "City", "Items", "Subtotal", "Discount", "Shipping", "Total", "Payment Method", "Payment Status", "Status", "Courier", "Tracking", "COD Collected", "COD Settled"];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt.toISOString().slice(0, 10),
    o.guestName ?? o.customer?.name ?? "",
    o.guestPhone ?? o.customer?.phone ?? "",
    o.city,
    o.items.reduce((s, i) => s + i.qty, 0),
    o.subtotal,
    o.discount,
    o.shipping,
    o.total,
    o.paymentMethod,
    o.paymentStatus,
    o.status,
    o.courier ?? "",
    o.trackingNumber ?? "",
    o.codCollectedAt ? "yes" : "",
    o.codSettledAt ? "yes" : "",
  ]);

  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${rangeKey}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
