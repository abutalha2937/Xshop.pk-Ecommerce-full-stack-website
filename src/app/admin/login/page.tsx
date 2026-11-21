import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata = { title: "Admin Login" };

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-brand-surface flex items-center justify-center px-4">
      <AdminLoginForm />
    </div>
  );
}
