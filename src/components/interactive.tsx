"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { FileText, Image as ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { deleteAttachment, setEventStatus, uploadAttachment } from "@/app/actions";
import { STATUSES, type Attachment, type Status } from "@/lib/trip";
import { StatusPill } from "./ui";

export function StatusSelect({ eventId, status }: { eventId: string; status: Status }) {
  const [open, setOpen] = useState(false);
  const [optimistic, setOptimistic] = useOptimistic(status);
  const [, start] = useTransition();

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="rounded-md transition-opacity hover:opacity-80" title="Change status">
        <StatusPill status={optimistic} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-30 mt-1 w-36 rounded-lg bg-white p-1 shadow-pop">
            {STATUSES.map((s) => (
              <button
                key={s}
                className="flex w-full items-center rounded-md px-1.5 py-1 hover:bg-hover"
                onClick={() => {
                  setOpen(false);
                  start(async () => {
                    setOptimistic(s);
                    await setEventStatus(eventId, s);
                  });
                }}
              >
                <StatusPill status={s} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Attachments({ items, eventId, stayId }: { items: Attachment[]; eventId?: string; stayId?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    if (eventId) fd.set("eventId", eventId);
    if (stayId) fd.set("stayId", stayId);
    setError(null);
    start(async () => {
      const res = await uploadAttachment(fd);
      if (res && "error" in res) setError(res.error ?? "Upload failed");
      if (input.current) input.current.value = "";
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((a) => (
        <span key={a.id} className="group/att inline-flex h-6 max-w-[180px] items-center gap-1 rounded-md border border-line bg-white pr-1 pl-1.5 text-[12px] text-ink-2">
          {a.contentType.startsWith("image/") ? <ImageIcon size={12} /> : <FileText size={12} />}
          <a href={`/api/files/${a.id}`} target="_blank" rel="noreferrer" className="truncate hover:text-ice-text">
            {a.filename}
          </a>
          <button
            onClick={() => start(() => deleteAttachment(a.id))}
            className="text-faint hover:text-ink md:hidden md:group-hover/att:block"
            title="Remove"
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <button
        onClick={() => input.current?.click()}
        disabled={pending}
        className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted hover:bg-hover hover:text-ink"
        title="Attach confirmation, receipt, ticket…"
      >
        {pending ? <Loader2 size={12} className="animate-spin" /> : <Paperclip size={12} />}
        {items.length === 0 && "Attach"}
      </button>
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      {error && <span className="text-[12px] text-ice-strong">{error}</span>}
    </div>
  );
}
