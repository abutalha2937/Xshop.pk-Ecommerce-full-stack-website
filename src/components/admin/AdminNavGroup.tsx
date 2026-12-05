"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

export default function AdminNavGroup({
  label,
  icon,
  children,
  open,
  onToggle,
  onNavigate,
}: {
  label: string;
  icon: React.ReactNode;
  children: { href: string; label: string }[];
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const childActive = children.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`));
  // When several children prefix-match (e.g. /admin/settings and
  // /admin/settings/store), only the most specific href is "active".
  const activeHref = children
    .filter((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
          childActive ? "text-white" : "text-gray-300 hover:bg-white/10 hover:text-white"
        }`}
      >
        {icon} <span className="flex-1 text-left">{label}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="ml-6 mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
          {children.map((c) => {
            const active = c.href === activeHref;
            return (
              <Link
                key={c.href}
                href={c.href}
                onClick={onNavigate}
                className={`block px-3 py-2 rounded-lg text-[11px] font-bold transition ${
                  active ? "bg-brand-red text-white" : "text-gray-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
