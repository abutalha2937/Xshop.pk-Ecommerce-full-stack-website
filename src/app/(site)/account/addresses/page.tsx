import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { MapPin } from "lucide-react";
import AddressBook from "@/components/account/AddressBook";

export const metadata = { title: "My Addresses" };

export default async function AddressesPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const addresses = await prisma.address.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { id: "desc" }],
  });

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <MapPin className="w-6 h-6 text-brand-red" /> My Addresses
        <span className="text-sm font-bold text-gray-400">({addresses.length})</span>
      </h1>
      <AddressBook addresses={addresses.map((a) => ({
        id: a.id, label: a.label ?? "Home", name: a.name, phone: a.phone,
        city: a.city, area: a.area, address: a.address, landmark: a.landmark, isDefault: a.isDefault,
      }))} defaultPhone={customer.phone} defaultName={customer.name} />
    </div>
  );
}
