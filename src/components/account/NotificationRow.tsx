"use client";

import Link from "next/link";
import { markNotificationReadAction } from "@/features/account/actions";
import { Package, CreditCard, Truck, RotateCcw, Star, User, Dot } from "lucide-react";

const ICONS: Record<string, typeof Package> = {
  order: Package, payment: CreditCard, shipment: Truck,
  return: RotateCcw, refund: CreditCard, reward: Star, stock: Package, account: User,
};

export default function NotificationRow({ n }: { n: { id: string; type: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string } }) {
  const Icon = ICONS[n.type] ?? Dot;
  const inner = (
    <div className={`flex items-start gap-3 p-4 transition ${n.read ? "opacity-60" : "bg-brand-surface/40 hover:bg-brand-surface"}`}>
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${n.read ? "bg-brand-surface text-gray-400" : "bg-brand-red/10 text-brand-red"}`}>
        <Icon className="w-4 h-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${n.read ? "font-bold" : "font-extrabold"}`}>{n.title}</p>
        {n.body && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>}
        <p className="text-[10px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString("en-PK")}</p>
      </div>
      {!n.read && <span className="w-2 h-2 rounded-full bg-brand-red shrink-0 mt-1.5" />}
    </div>
  );

  async function mark() {
    if (!n.read) await markNotificationReadAction(n.id);
  }

  if (n.link) {
    return <Link href={n.link} onClick={mark}>{inner}</Link>;
  }
  return <button onClick={mark} className="w-full text-left">{inner}</button>;
}
