"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: routes.dashboard, label: "Overview", exact: true },
  { href: routes.sdsLibrary, label: "SDS library", exact: false },
  { href: routes.orders, label: "Orders", exact: false },
  { href: routes.training, label: "Training", exact: false },
  { href: routes.bloodborne, label: "Bloodborne", exact: false, usOnly: true },
  { href: routes.readiness, label: "Inspection check", exact: false },
  { href: routes.teamAccess, label: "Team QR", exact: false },
  { href: routes.billing, label: "Billing", exact: false },
];

export function AppNav({ country }: { country: "US" | "CA" }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="App"
      className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {ITEMS.filter((item) => !("usOnly" in item && item.usOnly && country !== "US")).map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || (pathname.startsWith(`${item.href}/`) && !pathname.startsWith(routes.sdsScan));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              active ? "bg-brand-soft text-sky-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
