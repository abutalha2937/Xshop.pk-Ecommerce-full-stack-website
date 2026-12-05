import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import AuthForms from "@/components/account/AuthForms";

export const metadata = { title: "Sign In" };

export default async function LoginPage() {
  if (await getCustomerSession()) redirect("/account");
  const settings = await getSettings();
  return <AuthForms logo={settings.storeLogo?.trim() || undefined} storeName={settings.storeName?.trim() || "XSHOP.PK"} />;
}
