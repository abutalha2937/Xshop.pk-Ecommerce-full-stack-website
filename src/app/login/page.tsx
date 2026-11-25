import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";
import AuthForms from "@/components/account/AuthForms";

export const metadata = { title: "Sign In" };

export default async function LoginPage() {
  if (await getCustomerSession()) redirect("/account");
  return <AuthForms />;
}
