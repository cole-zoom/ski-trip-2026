"use client";

import { Peak } from "@/components/Peak";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BedDouble, CalendarDays, Map, Menu, ShoppingCart, Wallet } from "lucide-react";

const nav = [
  { href: "/", label: "Itinerary", icon: CalendarDays },
  { href: "/map", label: "Map", icon: Map },
  { href: "/stays", label: "Stay", icon: BedDouble },
  { href: "/groceries", label: "Groceries", icon: ShoppingCart },
  { href: "/budget", label: "Budget", icon: Wallet },
];

export function Sidebar({ toBook, account }: { toBook: number; account?: React.ReactNode }) {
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
        <div className="px-2.5 pt-1 pb-2 text-[12px] text-muted">Toronto → Montreal → Tremblant</div>
        {account}
      </div>
    </aside>
  );
}

/** Phone: app-style bottom tab bar. "More" opens a sheet with the account (Access, sign out). */
export function MobileTabBar({ toBook, account }: { toBook: number; account?: React.ReactNode }) {
  const path = usePathname();
  // The sheet remembers which page it was opened on, so navigating (e.g. to Access) closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const more = openOn === path;
  const setMore = (open: boolean) => setOpenOn(open ? path : null);

  return (
    <>
      {more && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-0 bg-ink/20" />
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white px-3 pt-3 pb-[calc(var(--tabbar-h)_+_8px)] shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line" />
            <div className="flex items-center gap-2.5 px-2.5 pb-3">
              <Peak size={24} />
              <div>
                <div className="font-semibold">Tremblant 2027</div>
                <div className="text-[12px] text-muted">Toronto → Montreal → Tremblant</div>
              </div>
            </div>
            {account}
          </div>
        </div>
      )}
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
        <button onClick={() => setMore(!more)} className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${more || path.startsWith("/access") ? "text-ice-strong" : "text-muted"}`}>
          <Menu size={21} strokeWidth={1.7} />
          More
        </button>
      </nav>
    </>
  );
}
