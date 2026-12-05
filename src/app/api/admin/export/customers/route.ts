import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  void req;

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { orders: { select: { total: true, status: true } }, _count: { select: { orders: true } } },
    take: 10000,
  });

  const header = ["Name", "Phone", "Email", "Orders", "Lifetime Value", "Tags", "Blocked", "Joined"];
  const rows = customers.map((c) => {
    const ltv = c.orders.filter((o) => !["cancelled", "returned", "refunded", "failed_delivery"].includes(o.status)).reduce((s, o) => s + o.total, 0);
    return [c.name, c.phone, c.email ?? "", c._count.orders, ltv, c.tags ?? "", c.blocked ? "yes" : "no", c.createdAt.toISOString().slice(0, 10)];
  });

  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="customers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
