import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MapPin, Plus } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Saved Addresses" };

export default async function AddressesPage() {
  const customer = await getCustomerSession();
  if (!customer) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="font-extrabold text-lg">Sign in to manage addresses</p>
        <Link href="/account" className="mt-4 inline-block px-5 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Go to Account</Link>
      </div>
    );
  }
  const addresses = await prisma.address.findMany({ where: { customerId: customer.id } });

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl mb-6 flex items-center gap-2"><MapPin className="w-6 h-6 text-brand-red" /> Saved Addresses</h1>
      {addresses.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <p className="text-sm text-gray-500">No saved addresses yet. They&apos;ll be saved automatically from your orders.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {addresses.map((a) => (
            <div key={a.id} className="bg-white border border-brand-border rounded-2xl p-5 flex items-start justify-between">
              <div>
                <p className="font-extrabold text-sm">{a.label ?? "Address"} {a.isDefault && <span className="ml-2 text-[10px] bg-brand-red text-white px-2 py-0.5 rounded font-bold">DEFAULT</span>}</p>
                <p className="text-sm text-gray-600 mt-1">{a.name} • {a.phone}</p>
                <p className="text-sm text-gray-600">{a.address}{a.area ? `, ${a.area}` : ""}, {a.city}{a.landmark ? ` — ${a.landmark}` : ""}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
