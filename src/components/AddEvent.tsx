"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { APIProvider, useMapsLibrary } from "@vis.gl/react-google-maps";
import { Check, ChevronDown, ChevronUp, Loader2, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { addEvent, deleteEvent, moveEvent, updateEvent } from "@/app/actions";
import { STATUSES, type EventKind, type Place, type Status, type TripEvent } from "@/lib/trip";
import { KindIcon, StatusPill } from "./ui";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
const KINDS: { kind: EventKind; label: string }[] = [
  { kind: "activity", label: "Activity" },
  { kind: "ski", label: "Ski" },
  { kind: "food", label: "Food" },
  { kind: "shopping", label: "Shopping" },
  { kind: "drive", label: "Drive" },
];

export interface DayOption {
  date: string;
  label: string; // "Day 2 · Tue, Jan 5"
  near?: { lat: number; lng: number }; // where we're staying, to bias place search
}

/** "+ Add" button that opens the add-event dialog for a given day (or lets you pick one). */
export function AddEventButton({ days, date, variant = "day" }: { days: DayOption[]; date?: string; variant?: "day" | "header" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "header" ? (
        <button onClick={() => setOpen(true)} className="flex h-8 items-center gap-1 rounded-md bg-ice-light px-2.5 text-[13px] font-medium text-ice-strong hover:bg-ice-light-hover">
          <Plus size={14} /> Add
        </button>
      ) : (
        <button onClick={() => setOpen(true)} className="flex h-7 w-fit items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted hover:bg-hover hover:text-ink">
          <Plus size={13} /> Add to this day
        </button>
      )}
      {open && <EventDialog days={days} initialDate={date ?? days[0]?.date} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Pencil button that opens the same dialog pre-filled, for editing every field of an event. */
export function EditEventButton({ days, event }: { days: DayOption[]; event: TripEvent }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted hover:bg-hover hover:text-ink" title="Edit">
        <Pencil size={12} /> Edit
      </button>
      {open && <EventDialog days={days} initialDate={event.date} event={event} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Up/down arrows to reorder an event within its day. */
export function MoveEventButtons({ id, first, last }: { id: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const btn = "grid size-6 place-items-center rounded-md text-faint hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <span className="inline-flex items-center">
      <button disabled={first || pending} onClick={() => start(() => moveEvent(id, "up"))} className={btn} title="Move up">
        <ChevronUp size={13} />
      </button>
      <button disabled={last || pending} onClick={() => start(() => moveEvent(id, "down"))} className={btn} title="Move down">
        <ChevronDown size={13} />
      </button>
    </span>
  );
}

function EventDialog({ days, initialDate, event, onClose }: { days: DayOption[]; initialDate: string; event?: TripEvent; onClose: () => void }) {
  const [date, setDate] = useState(initialDate);
  const [title, setTitle] = useState(event?.title ?? "");
  const [kind, setKind] = useState<EventKind>(event?.kind ?? "activity");
  const [status, setStatus] = useState<Status>(event?.status ?? "idea");
  const [time, setTime] = useState(event?.time ?? "");
  const [notes, setNotes] = useState(event?.notes ?? "");
  const [place, setPlace] = useState<Place | null>(event?.place ?? null);
  const [to, setTo] = useState<Place | null>(event?.to ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const near = days.find((d) => d.date === date)?.near;
  // Events from the seed can be "stay" (check-in markers); keep that kind selectable when editing one.
  const kinds = event && !KINDS.some((k) => k.kind === event.kind) ? [...KINDS, { kind: event.kind, label: "Stay" }] : KINDS;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    start(async () => {
      const input = { date, title, kind, status, time, notes, place, to };
      const res = event ? await updateEvent(event.id, input) : await addEvent(input);
      if (res && "error" in res) setError(res.error ?? "Couldn't save");
      else onClose();
    });
  };

  return createPortal(
    <Sheet title={event ? "Edit item" : "Add to itinerary"} onClose={onClose} onSubmit={submit}>
      <div className="flex flex-col gap-3 overflow-y-auto px-4 py-3">
        <div>
          <label className={LABEL}>What</label>
          <input autoFocus={!event} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Après at La Diable" className={FIELD} />
        </div>

        <div>
          <span className={LABEL}>Type</span>
          <div className="flex flex-wrap gap-1.5">
            {kinds.map((k) => (
              <button
                type="button"
                key={k.kind}
                onClick={() => setKind(k.kind)}
                className={`flex h-8 items-center gap-1.5 rounded-lg border pr-2.5 pl-1 text-[13px] font-medium ${kind === k.kind ? "border-ice-light-hover bg-ice-soft text-ice-strong" : "border-line text-ink-2 hover:bg-hover"}`}
              >
                <KindIcon kind={k.kind} className="size-6 border-0 bg-transparent" />
                {k.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_120px] gap-2">
          <div>
            <label className={LABEL}>Day</label>
            <select value={date} onChange={(e) => setDate(e.target.value)} className={FIELD}>
              {days.map((d) => (
                <option key={d.date} value={d.date}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>{kind === "drive" ? "Time / length" : "Time"}</label>
            <input value={time} onChange={(e) => setTime(e.target.value)} placeholder={kind === "drive" ? "~6h" : "6:00 PM"} className={FIELD} />
          </div>
        </div>

        {KEY ? (
          <APIProvider apiKey={KEY} language="en" region="CA">
            <PlaceSearch label={kind === "drive" ? "From" : "Where"} value={place} onChange={setPlace} near={near} />
            {kind === "drive" && <PlaceSearch label="To" value={to} onChange={setTo} near={near} />}
          </APIProvider>
        ) : (
          <p className="text-[12px] text-faint">Place search is off (no Google key).</p>
        )}

        <div>
          <span className={LABEL}>Status</span>
          <div className="flex flex-wrap gap-1.5">
            {STATUSES.map((s) => (
              <button type="button" key={s} onClick={() => setStatus(s)} className={`rounded-md p-0.5 ring-2 ${status === s ? "ring-ice-light-hover" : "ring-transparent"}`}>
                <StatusPill status={s} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={LABEL}>Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Tickets, tips, links…" className={`${FIELD} h-auto py-2`} />
        </div>

        {error && <p className="text-[13px] text-ice-strong">{error}</p>}
      </div>
      <SheetFooter onClose={onClose} pending={pending} label={event ? "Save" : "Add"} />
    </Sheet>,
    document.body,
  );
}

export const FIELD = "h-9 w-full rounded-md border border-line bg-white px-2.5 text-[16px] outline-none focus:border-ice sm:text-[14px] focus:ring-2 focus:ring-ice-soft";
export const LABEL = "mb-1 block text-[12px] font-medium text-muted";

/** Bottom sheet on phones, centered dialog on desktop. */
export function Sheet({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: (e: React.FormEvent) => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" onClick={onClose}>
      <div className="absolute inset-0 bg-ink/25" />
      <form onSubmit={onSubmit} onClick={(e) => e.stopPropagation()} className="relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-pop sm:max-w-md sm:rounded-2xl">
        <div className="flex items-center border-b border-line px-4 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="ml-auto grid size-8 place-items-center rounded-md text-muted hover:bg-hover" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {children}
      </form>
    </div>
  );
}

export function SheetFooter({ onClose, pending, label, extra }: { onClose: () => void; pending: boolean; label: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-t border-line px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      {extra}
      <button type="button" onClick={onClose} className="ml-auto h-9 rounded-md px-3 text-[14px] text-muted hover:bg-hover">
        Cancel
      </button>
      <button disabled={pending} className="flex h-9 items-center gap-1.5 rounded-md bg-ice-light px-4 text-[14px] font-medium text-ice-strong hover:bg-ice-light-hover disabled:opacity-60">
        {pending ? <Loader2 size={14} className="animate-spin" /> : label === "Add" ? <Plus size={14} /> : <Check size={14} />} {label}
      </button>
    </div>
  );
}

interface Suggestion {
  id: string;
  main: string;
  secondary: string;
  prediction: google.maps.places.PlacePrediction;
}

/** Google Places autocomplete (Places API New), biased to where we're staying that day. */
export function PlaceSearch({ label, value, onChange, near, placeholder = "Search places (optional)" }: { label: string; value: Place | null; onChange: (p: Place | null) => void; near?: { lat: number; lng: number }; placeholder?: string }) {
  const places = useMapsLibrary("places");
  const [input, setInput] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!places || input.trim().length < 2) return;
    let stale = false;
    const t = setTimeout(async () => {
      token.current ??= new places.AutocompleteSessionToken();
      setLoading(true);
      try {
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: token.current,
          includedRegionCodes: ["ca"],
          language: "en",
          ...(near ? { locationBias: { center: near, radius: 50000 } } : {}),
        });
        if (stale) return;
        setResults(
          suggestions.flatMap((s) =>
            s.placePrediction
              ? [{ id: s.placePrediction.placeId, main: s.placePrediction.mainText?.text ?? s.placePrediction.text.text, secondary: s.placePrediction.secondaryText?.text ?? "", prediction: s.placePrediction }]
              : [],
          ),
        );
      } catch {
        if (!stale) setResults([]);
      } finally {
        if (!stale) setLoading(false);
      }
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [input, places, near]);

  const pick = async (s: Suggestion) => {
    setResults([]);
    setInput("");
    const p = s.prediction.toPlace();
    await p.fetchFields({ fields: ["displayName", "location", "formattedAddress"] });
    token.current = null; // the session ends with fetchFields
    if (!p.location) return;
    const name = p.displayName ?? s.main;
    onChange({ name, lat: p.location.lat(), lng: p.location.lng(), query: p.formattedAddress ? `${name}, ${p.formattedAddress}` : name });
  };

  const field = "h-9 w-full rounded-md border border-line bg-white px-2.5 text-[16px] outline-none focus:border-ice sm:text-[14px] focus:ring-2 focus:ring-ice-soft";

  return (
    <div className="relative">
      <span className="mb-1 block text-[12px] font-medium text-muted">{label}</span>
      {value ? (
        <div className="flex h-9 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-[14px]">
          <MapPin size={14} className="shrink-0 text-ice-text" />
          <span className="min-w-0 flex-1 truncate">{value.name}</span>
          <button type="button" onClick={() => onChange(null)} className="grid size-6 place-items-center rounded text-muted hover:bg-hover" aria-label="Clear place">
            <X size={13} />
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={placeholder} className={`${field} pr-8`} />
            {loading && <Loader2 size={14} className="absolute top-2.5 right-2.5 animate-spin text-faint" />}
          </div>
          {input.trim().length >= 2 && results.length > 0 && (
            <ul className="absolute inset-x-0 z-10 mt-1 max-h-56 overflow-y-auto rounded-lg bg-white p-1 shadow-pop">
              {results.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => pick(s)} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-hover">
                    <MapPin size={13} className="mt-1 shrink-0 text-faint" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px]">{s.main}</span>
                      {s.secondary && <span className="block truncate text-[12px] text-muted">{s.secondary}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** Small trash button with a confirm step (no browser dialogs). */
export function DeleteEventButton({ id }: { id: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (confirm)
    return (
      <span className="inline-flex items-center gap-1">
        <button onClick={() => start(() => deleteEvent(id))} disabled={pending} className="inline-flex h-6 items-center gap-1 rounded-md bg-ice-soft px-1.5 text-[12px] font-medium text-ice-strong">
          {pending ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />} Delete
        </button>
        <button onClick={() => setConfirm(false)} className="h-6 rounded-md px-1.5 text-[12px] text-muted hover:bg-hover">
          Keep
        </button>
      </span>
    );
  return (
    <button onClick={() => setConfirm(true)} className="inline-flex h-6 items-center rounded-md px-1.5 text-faint hover:bg-hover hover:text-ink md:opacity-0 md:group-hover/ev:opacity-100" title="Delete">
      <Trash2 size={12} />
    </button>
  );
}
