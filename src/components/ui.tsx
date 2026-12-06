import { BedDouble, Car, MountainSnow, ShoppingCart, Sparkles, Utensils } from "lucide-react";
import type { EventKind, Status } from "@/lib/trip";
import { Peak } from "./Peak";

const statusStyle: Record<Status, { label: string; cls: string; dot: string }> = {
  booked: { label: "Booked", cls: "bg-[#e3f8ee] text-[#0d7a4e]", dot: "bg-[#00b86b]" },
  "to-book": { label: "To book", cls: "bg-ice-soft text-ice-strong", dot: "bg-ice" },
  idea: { label: "Idea", cls: "bg-[#fff3cc] text-[#8a5a00]", dot: "bg-[#f5b800]" },
  "no-booking": { label: "No booking", cls: "bg-line-soft text-ink-2", dot: "bg-faint" },
};

export function StatusPill({ status }: { status: Status }) {
  const s = statusStyle[status];
  return (
    <span className={`inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium ${s.cls}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const kindIcon = { drive: Car, ski: MountainSnow, activity: Sparkles, food: Utensils, shopping: ShoppingCart, stay: BedDouble };

export function KindIcon({ kind, className = "" }: { kind: EventKind; className?: string }) {
  const Icon = kindIcon[kind];
  return (
    <span className={`grid size-7 shrink-0 place-items-center rounded-md border border-line bg-white text-ink-2 ${className}`}>
      <Icon size={14} strokeWidth={1.8} />
    </span>
  );
}

export function PageHeader({ title, crumb, children }: { title: string; crumb?: string; children?: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 flex h-[calc(48px+env(safe-area-inset-top))] shrink-0 items-center gap-3 border-b border-line bg-white/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:h-14 md:px-6 md:pt-0">
        <div className="flex min-w-0 items-center gap-2 md:hidden">
          <Peak size={22} />
          <span className="truncate text-[16px] font-semibold">{title}</span>
        </div>
        <div className="hidden min-w-0 items-center gap-1.5 text-[14px] md:flex">
          <span className="text-muted">{crumb ?? "Tremblant 2027"}</span>
          <span className="text-faint">/</span>
          <span className="truncate font-semibold">{title}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </header>
    </>
  );
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-card">
      <div className="text-[12px] font-medium text-muted">{label}</div>
      <div className="display mt-1 text-[24px] font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-faint">{sub}</div>}
    </div>
  );
}

export const cityColor: Record<string, string> = {
  Toronto: "#ef4444",
  Montreal: "#9b69ff",
  Tremblant: "#0ea5e9",
  Travel: "#75777c",
};
