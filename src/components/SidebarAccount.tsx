import Link from "next/link";
import { eq } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth/members";
import { SignOutButton } from "./SignOutButton";

export async function SidebarAccount() {
  const cu = await currentUser();
  if (!cu) return null;
  const isOwner = cu.member?.role === "owner";
  const pending = isOwner
    ? (await db.select({ id: schema.accessRequests.id }).from(schema.accessRequests).where(eq(schema.accessRequests.status, "pending"))).length
    : 0;

  return (
    <div className="flex flex-col gap-1">
      {isOwner && (
        <Link href="/access" className="flex h-8 items-center gap-2.5 rounded-md px-2.5 font-medium text-ink-2 hover:bg-hover">
          <ShieldCheck size={16} strokeWidth={1.8} />
          Access
          {pending > 0 && (
            <span className="ml-auto rounded-full bg-ice-light px-1.5 text-[11px] font-semibold leading-[18px] text-ice-strong">{pending}</span>
          )}
        </Link>
      )}
      <div className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ice-soft text-[11px] font-semibold text-ice-strong uppercase">
          {(cu.user.name || cu.user.email)[0]}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2" title={cu.user.email}>
          {cu.user.email}
        </span>
        <SignOutButton />
      </div>
    </div>
  );
}
