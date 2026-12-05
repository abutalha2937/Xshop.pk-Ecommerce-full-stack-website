"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AdminNavLink from "./AdminNavLink";
import AdminNavGroup from "./AdminNavGroup";
import { ADMIN_NAV } from "./admin-nav";
import { can } from "@/lib/permissions";

// Shopify-style accordion — only one group expanded at a time.
// Default follows the group containing the active page; manual toggles
// apply until the next navigation, then the active group re-takes over.
// Icons are resolved here (component refs can't cross the server boundary).
export default function AdminNavAccordion({
  role,
  extraPerms,
  onNavigate,
}: {
  role: string;
  extraPerms: string[] | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const allowed = (perm: string) => can(role, perm, extraPerms);
  const nav = ADMIN_NAV
    .map((item) => {
      if (!item.children) return allowed(item.perm) ? item : null;
      const children = item.children.filter((c) => allowed(c.perm));
      return children.length ? { ...item, children } : null;
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  const activeGroup =
    nav.find((i) => i.children?.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`)))?.label ?? null;
  const [toggled, setToggled] = useState<string | null>(null);
  useEffect(() => setToggled(null), [pathname]);
  const openLabel = toggled ?? activeGroup;

  return (
    <>
      {nav.map((item) =>
        item.children ? (
          <AdminNavGroup
            key={item.label}
            label={item.label}
            icon={<item.icon className="w-4 h-4" />}
            children={item.children}
            open={openLabel === item.label}
            onToggle={() => setToggled(openLabel === item.label ? "" : item.label)}
            onNavigate={onNavigate}
          />
        ) : (
          <AdminNavLink key={item.href} href={item.href!} label={item.label} icon={<item.icon className="w-4 h-4" />} onClick={onNavigate} />
        )
      )}
    </>
  );
}
