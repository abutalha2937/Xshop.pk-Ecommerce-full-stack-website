import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import AccountNav from "@/components/account/AccountNav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await getCustomerSession();
  if (!customer) redirect("/login");

  const unread = await prisma.customerNotification.count({
    where: { customerId: customer.id, readAt: null },
  });

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
        <AccountNav unread={unread} customerName={customer.name} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
