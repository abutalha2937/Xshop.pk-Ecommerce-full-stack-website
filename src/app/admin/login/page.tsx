import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Admin Login" };

export default async function AdminLoginPage() {
  const settings = await getSettings();
  return (
    <div className="min-h-screen relative overflow-hidden bg-[#0d0f14] flex items-center justify-center px-4">
      {/* Animated backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[34rem] h-[34rem] rounded-full bg-brand-red/25 blur-[120px] animate-login-orb" />
        <div className="absolute -bottom-40 -right-24 w-[30rem] h-[30rem] rounded-full bg-orange-500/20 blur-[120px] animate-login-orb-slow" />
        <div className="absolute top-1/3 right-1/4 w-72 h-72 rounded-full bg-brand-graphite-light/40 blur-[100px] animate-login-orb" />
        {/* Drifting grid overlay */}
        <div
          className="absolute inset-0 animate-login-grid opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        {/* Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(13,15,20,0.85)_100%)]" />
      </div>

      <div className="relative z-10 w-full flex flex-col items-center">
        <AdminLoginForm logo={settings.storeLogo?.trim() || "/uploads/logo-transparent.png"} storeName={settings.storeName?.trim() || "XSHOP.PK"} />
        <p className="mt-8 text-[11px] font-bold tracking-[0.25em] uppercase text-white/30">
          XSHOP.PK — Admin Console
        </p>
      </div>
    </div>
  );
}
