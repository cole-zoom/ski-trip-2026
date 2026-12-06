"use client";

import { Peak } from "@/components/Peak";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BedDouble, CalendarDays, Map, ShoppingCart, Wallet } from "lucide-react";

const nav = [
  { href: "/", label: "Itinerary", icon: CalendarDays },
  { href: "/map", label: "Map", icon: Map },
  { href: "/stays", label: "Stay", icon: BedDouble },
  { href: "/groceries", label: "Groceries", icon: ShoppingCart },
  { href: "/budget", label: "Budget", icon: Wallet },
];

export function Sidebar({ toBook }: { toBook: number }) {
  const path = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-white md:flex">
      <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
        <Peak size={26} />
        <span className="font-semibold">Tremblant 2027</span>
      </div>
      <nav className="flex flex-col gap-0.5 p-2">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 font-medium transition-colors ${
                active ? "bg-ice-soft text-ice-strong" : "text-ink-2 hover:bg-hover"
              }`}
            >
              <Icon size={16} strokeWidth={1.8} />
              {label}
              {label === "Itinerary" && toBook > 0 && (
                <span className="ml-auto rounded-full bg-ice-light px-1.5 text-[11px] font-semibold leading-[18px] text-ice-strong">
                  {toBook}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-line p-2">
        <div className="px-2.5 py-1 text-[12px] text-muted">Toronto → Montreal → Tremblant</div>
        <div className="px-2.5 pb-1 text-[12px] text-faint">Jan 4–6, 2027 · Cole, Brooklyn, Curtis</div>
      </div>
    </aside>
  );
}

/** Phone: app-style bottom tab bar. */
export function MobileTabBar({ toBook }: { toBook: number }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`relative flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-ice-strong" : "text-muted"}`}>
            <Icon size={21} strokeWidth={active ? 2.1 : 1.7} />
            {label}
            {label === "Itinerary" && toBook > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-2 rounded-full bg-ice px-1 text-[10px] leading-4 font-semibold text-white">{toBook}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
