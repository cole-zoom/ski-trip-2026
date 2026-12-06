"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import { addMember, approveRequest, denyRequest, removeMember } from "./actions";

export function RequestRow({ id, email, name, note, createdAt }: { id: string; email: string; name: string | null; note: string | null; createdAt: string }) {
  const [pending, start] = useTransition();
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Avatar label={name || email} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{name || email}</div>
        <div className="truncate text-[12px] text-muted">
          {name ? `${email} · ` : ""}
          {new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </div>
        {note && <p className="mt-1 text-[13px] text-ink-2">{note}</p>}
      </div>
      {pending ? (
        <Loader2 size={16} className="mt-1 animate-spin text-muted" />
      ) : (
        <div className="flex shrink-0 gap-1.5">
          <button onClick={() => start(() => denyRequest(id))} className="flex h-7 items-center gap-1 rounded-md border border-line px-2 text-[12px] font-medium text-ink-2 hover:bg-hover">
            <X size={13} /> Deny
          </button>
          <button onClick={() => start(() => approveRequest(id))} className="flex h-7 items-center gap-1 rounded-md bg-ice-light px-2 text-[12px] font-medium text-ice-strong hover:bg-ice-light-hover">
            <Check size={13} /> Approve
          </button>
        </div>
      )}
    </li>
  );
}

export function MemberRow({ email, displayEmail, role, isMe }: { email: string; displayEmail: string; role: string; isMe: boolean }) {
  const [pending, start] = useTransition();
  return (
    <li className="group flex items-center gap-3 px-4 py-2.5">
      <Avatar label={displayEmail} />
      <span className="min-w-0 flex-1 truncate">
        {displayEmail}
        {isMe && <span className="ml-1.5 text-[12px] text-faint">you</span>}
      </span>
      <span className={`rounded-md px-2 py-0.5 text-[12px] font-medium ${role === "owner" ? "bg-ice-soft text-ice-strong" : "bg-line-soft text-ink-2"}`}>
        {role === "owner" ? "Owner" : "Member"}
      </span>
      {role !== "owner" && (
        <button
          onClick={() => start(async () => void (await removeMember(email)))}
          disabled={pending}
          className="hidden h-7 items-center rounded-md px-2 text-[12px] text-muted group-hover:flex hover:bg-hover hover:text-ink"
        >
          {pending ? <Loader2 size={13} className="animate-spin" /> : "Remove"}
        </button>
      )}
    </li>
  );
}

export function AddMemberForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await addMember(email);
          if (res && "error" in res && res.error) setError(res.error);
          else {
            setEmail("");
            setError(null);
          }
        });
      }}
      className="flex items-center gap-2"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Add someone by email"
        className="h-8 min-w-0 flex-1 rounded-md border border-line px-2.5 text-[13px] outline-none placeholder:text-faint focus:border-ice focus:ring-2 focus:ring-ice-soft"
      />
      <button disabled={pending} className="flex h-8 items-center gap-1 rounded-md bg-ink px-2.5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-60">
        {pending ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Add
      </button>
      {error && <span className="text-[12px] text-ice-strong">{error}</span>}
    </form>
  );
}

function Avatar({ label }: { label: string }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-line-soft text-[12px] font-semibold text-ink-2 uppercase">{label[0]}</span>
  );
}
