"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Session = {
  id: string; sessionId: string; isNew: boolean; firstSeen: string; lastSeen: string;
  durationSec: number; pageCount: number; currentPage: string | null; landingPage: string | null;
  referrer: string | null; utmSource: string | null; utmCampaign: string | null;
  deviceType: string | null; browser: string | null; os: string | null;
  country: string | null; city: string | null;
  hasCart: boolean; inCheckout: boolean; ordered: boolean; consent: string; live: boolean;
};
type Data = { ok: boolean; stats: { liveNow: number; today: number; total: number; activeCarts: number; checkingOut: number; ordered: number }; sessions: Session[] };

function dur(sec: number) {
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`;
}

function refHost(url: string | null): string | null {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url.slice(0, 30); }
}

export default function VisitorsLive() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let dead = false;
    async function load() {
      try {
        const r = await fetch("/api/admin/visitors", { cache: "no-store" });
        const j = await r.json();
        if (!dead) { if (j.ok) setData(j); else setError(j.error ?? "Failed"); }
      } catch { if (!dead) setError("Failed to load"); }
    }
    load();
    const t = setInterval(load, 15_000);
    return () => { dead = true; clearInterval(t); };
  }, []);

  if (error) return <p className="text-sm font-bold text-red-600">{error}</p>;
  if (!data) return <p className="text-sm text-gray-400">Loading live visitors…</p>;

  const { stats, sessions } = data;
  const cards = [
    { label: "Live now", value: stats.liveNow, accent: stats.liveNow > 0 },
    { label: "Today", value: stats.today },
    { label: "Total sessions", value: stats.total },
    { label: "Active carts", value: stats.activeCarts },
    { label: "In checkout", value: stats.checkingOut },
    { label: "Ordered", value: stats.ordered },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {cards.map((c) => (
          <div key={c.label} className={`border rounded-2xl p-4 ${c.accent ? "bg-emerald-50 border-emerald-200" : "bg-white border-brand-border"}`}>
            <p className={`font-display font-extrabold text-2xl ${c.accent ? "text-emerald-700" : ""}`}>{c.value}</p>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-[9px] font-extrabold uppercase tracking-wider text-gray-400 border-b border-brand-border">
                <th className="p-3">Session</th><th className="p-3">Status</th><th className="p-3">Current page</th>
                <th className="p-3">Source</th><th className="p-3">Location</th><th className="p-3">Device</th><th className="p-3">Pages</th>
                <th className="p-3">Duration</th><th className="p-3">Last seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {sessions.map((s) => (
                <tr key={s.id} className={s.live ? "bg-emerald-50/40" : ""}>
                  <td className="p-3">
                    <Link href={`/admin/visitors/${s.id}`} className="font-mono font-bold text-brand-red hover:underline">{s.sessionId}…</Link>
                    <p className="text-[9px] text-gray-400">{s.isNew ? "new visitor" : "returning"}</p>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-col gap-0.5">
                      {s.live && <span className="text-emerald-600 font-extrabold text-[9px]">● LIVE</span>}
                      {s.ordered && <span className="text-[9px] font-bold text-emerald-700">ordered</span>}
                      {!s.ordered && s.inCheckout && <span className="text-[9px] font-bold text-blue-600">checkout</span>}
                      {!s.ordered && !s.inCheckout && s.hasCart && <span className="text-[9px] font-bold text-amber-600">has cart</span>}
                      {s.consent === "denied" && <span className="text-[9px] text-gray-400">consent off</span>}
                    </div>
                  </td>
                  <td className="p-3 max-w-40 truncate" title={s.currentPage ?? ""}>{s.currentPage ?? "—"}</td>
                  <td className="p-3">
                    {s.utmSource ? <span className="font-bold">{s.utmSource}</span> : refHost(s.referrer) ? <span className="font-bold">{refHost(s.referrer)}</span> : <span className="text-gray-400">direct</span>}
                    {s.utmCampaign && <p className="text-[9px] text-gray-400">{s.utmCampaign}</p>}
                  </td>
                  <td className="p-3">
                    {s.city || s.country ? (
                      <>
                        <span className="font-bold">{s.city ?? s.country}</span>
                        {s.city && s.country && <p className="text-[9px] text-gray-400">{s.country}</p>}
                      </>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="p-3">{s.deviceType ?? "—"}<p className="text-[9px] text-gray-400">{s.browser ?? ""} {s.os ?? ""}</p></td>
                  <td className="p-3 font-bold">{s.pageCount}</td>
                  <td className="p-3">{dur(s.durationSec)}</td>
                  <td className="p-3 text-gray-400">{new Date(s.lastSeen).toLocaleTimeString("en-PK")}</td>
                </tr>
              ))}
              {sessions.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-gray-400">No visitor sessions yet — open the storefront in another tab to see live data</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
