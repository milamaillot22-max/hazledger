"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

type NavKey = "overview" | "sds" | "ask" | "orders" | "training" | "bloodborne" | "readiness" | "teamQr" | "team" | "billing";

const ITEMS: { href: string; key: NavKey; exact: boolean; usOnly?: boolean }[] = [
  { href: routes.dashboard, key: "overview", exact: true },
  { href: routes.sdsLibrary, key: "sds", exact: false },
  { href: routes.ask, key: "ask", exact: false },
  { href: routes.orders, key: "orders", exact: false },
  { href: routes.training, key: "training", exact: false },
  { href: routes.bloodborne, key: "bloodborne", exact: false, usOnly: true },
  { href: routes.readiness, key: "readiness", exact: false },
  { href: routes.teamAccess, key: "teamQr", exact: false },
  { href: routes.team, key: "team", exact: false },
  { href: routes.billing, key: "billing", exact: false },
];

export function AppNav({ country, labels, navLabel }: { country: "US" | "CA"; labels: Record<NavKey, string>; navLabel: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={navLabel}
      className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {ITEMS.filter((item) => !(item.usOnly && country !== "US")).map((item) => {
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
            {labels[item.key]}
          </Link>
        );
      })}
    </nav>
  );
}
