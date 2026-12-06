import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth/members";
import { PageHeader } from "@/components/ui";
import { AddMemberForm, MemberRow, RequestRow } from "./AccessControls";

export default function AccessPage() {
  return (
    <>
      <PageHeader title="Access" />
      <Suspense fallback={<div className="p-8 text-[13px] text-muted">Loading…</div>}>
        <AccessContent />
      </Suspense>
    </>
  );
}

async function AccessContent() {
  const cu = await currentUser();
  if (cu?.member?.role !== "owner") redirect("/");

  const [requests, members] = await Promise.all([
    db.select().from(schema.accessRequests).where(eq(schema.accessRequests.status, "pending")).orderBy(desc(schema.accessRequests.createdAt)),
    db.select().from(schema.members).orderBy(schema.members.addedAt),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <section className="rounded-xl bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-semibold">Requests</h2>
          <span className="text-[12px] text-muted">{requests.length} pending</span>
        </div>
        {requests.length === 0 ? (
          <p className="px-4 py-6 text-[13px] text-faint">No one is waiting. People who aren&apos;t members can ask from the sign-in page.</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {requests.map((r) => (
              <RequestRow key={r.id} id={r.id} email={r.displayEmail} name={r.name} note={r.note} createdAt={r.createdAt.toISOString()} />
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-semibold">Members</h2>
          <span className="text-[12px] text-muted">{members.length} people can see the trip</span>
        </div>
        <ul className="divide-y divide-line-soft">
          {members.map((m) => (
            <MemberRow key={m.email} email={m.email} displayEmail={m.displayEmail} role={m.role} isMe={m.email === cu.member?.email} />
          ))}
        </ul>
        <div className="border-t border-line px-4 py-3">
          <AddMemberForm />
        </div>
      </section>
    </div>
  );
}
