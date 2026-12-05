import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

// Live-visitor JSON for the polling dashboard. Admin-only.
export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const now = Date.now();
  const fiveMin = new Date(now - 5 * 60_000);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [live, today, total, sessions] = await Promise.all([
    prisma.visitorSession.findMany({
      where: { lastSeen: { gte: fiveMin } },
      orderBy: { lastSeen: "desc" },
      take: 50,
    }),
    prisma.visitorSession.count({ where: { firstSeen: { gte: todayStart } } }),
    prisma.visitorSession.count(),
    prisma.visitorSession.findMany({ orderBy: { lastSeen: "desc" }, take: 60 }),
  ]);

  // "Returning" = sessions whose visitorId has an earlier session too
  const visitorIds = sessions.map((s) => s.visitorId).filter(Boolean) as string[];
  const firstByVisitor = visitorIds.length
    ? await prisma.visitorSession.groupBy({ by: ["visitorId"], _min: { firstSeen: true }, where: { visitorId: { in: visitorIds } } })
    : [];
  const firstMap = new Map(firstByVisitor.map((g) => [g.visitorId!, g._min.firstSeen?.getTime() ?? 0]));

  return NextResponse.json({
    ok: true,
    stats: {
      liveNow: live.length,
      today,
      total,
      activeCarts: live.filter((s) => s.hasCart).length,
      checkingOut: live.filter((s) => s.inCheckout).length,
      ordered: live.filter((s) => s.ordered).length,
    },
    sessions: sessions.map((s) => ({
      id: s.id,
      sessionId: s.sessionId.slice(0, 12),
      isNew: !s.visitorId || (firstMap.get(s.visitorId!) ?? 0) >= s.firstSeen.getTime(),
      firstSeen: s.firstSeen,
      lastSeen: s.lastSeen,
      durationSec: Math.round((s.lastSeen.getTime() - s.firstSeen.getTime()) / 1000),
      pageCount: s.pageCount,
      currentPage: s.currentPage,
      landingPage: s.landingPage,
      referrer: s.referrer,
      utmSource: s.utmSource,
      utmCampaign: s.utmCampaign,
      deviceType: s.deviceType,
      browser: s.browser,
      os: s.os,
      country: s.country,
      city: s.city,
      hasCart: s.hasCart,
      inCheckout: s.inCheckout,
      ordered: s.ordered,
      consent: s.consent,
      live: s.lastSeen.getTime() >= fiveMin.getTime(),
    })),
  });
}
