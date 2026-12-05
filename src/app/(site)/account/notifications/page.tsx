import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { Bell, CheckCheck } from "lucide-react";
import { markAllNotificationsReadAction } from "@/features/account/actions";
import NotificationRow from "@/components/account/NotificationRow";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const notifications = await prisma.customerNotification.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
          <Bell className="w-6 h-6 text-brand-red" /> Notifications
          {unread > 0 && <span className="px-2 py-0.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">{unread} new</span>}
        </h1>
        {unread > 0 && (
          <form action={async () => { "use server"; await markAllNotificationsReadAction(); }}>
            <button className="px-4 py-2 bg-brand-surface border border-brand-border hover:border-brand-red text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 transition">
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <Bell className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">No notifications yet</p>
          <p className="text-xs text-gray-500 mt-1">Order updates, shipment alerts and rewards will appear here.</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Continue Shopping</Link>
        </div>
      ) : (
        <div className="bg-white border border-brand-border rounded-3xl divide-y divide-brand-border overflow-hidden">
          {notifications.map((n) => <NotificationRow key={n.id} n={{ id: n.id, type: n.type, title: n.title, body: n.body, link: n.link, read: !!n.readAt, createdAt: n.createdAt.toISOString() }} />)}
        </div>
      )}
    </div>
  );
}
