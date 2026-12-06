"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { APIProvider } from "@vis.gl/react-google-maps";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { addStay, deleteStay, updateStay, type StayInput } from "@/app/actions";
import { STATUSES, type City, type Place, type Stay, type Status } from "@/lib/trip";
import { FIELD, LABEL, PlaceSearch, Sheet, SheetFooter } from "./AddEvent";
import { StatusPill } from "./ui";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
const CITIES: City[] = ["Tremblant", "Montreal", "Toronto"];

export function AddStayButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-8 items-center gap-1 rounded-md bg-ice-light px-2.5 text-[13px] font-medium text-ice-strong hover:bg-ice-light-hover">
        <Plus size={14} /> Add stay
      </button>
      {open && <StayDialog onClose={() => setOpen(false)} />}
    </>
  );
}

export function EditStayButton({ stay }: { stay: Stay }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted hover:bg-hover hover:text-ink">
        <Pencil size={12} /> Edit
      </button>
      {open && <StayDialog stay={stay} onClose={() => setOpen(false)} />}
    </>
  );
}

function StayDialog({ stay, onClose }: { stay?: Stay; onClose: () => void }) {
  const [f, setF] = useState<StayInput>({
    name: stay?.name ?? "",
    city: stay?.city ?? "Tremblant",
    type: stay?.type ?? "hotel",
    bookedVia: stay?.bookedVia ?? "",
    checkIn: stay?.checkIn ?? "2027-01-04",
    checkOut: stay?.checkOut ?? "2027-01-06",
    status: stay?.status ?? "booked",
    place: stay?.place ?? null,
    confirmation: stay?.confirmation ?? "",
    url: stay?.url ?? "",
    address: stay?.address ?? "",
    checkInTime: stay?.checkInTime ?? "",
    checkOutTime: stay?.checkOutTime ?? "",
    price: stay?.price ?? "",
    phone: stay?.phone ?? "",
    notes: stay?.notes ?? "",
  });
  const set = <K extends keyof StayInput>(k: K, v: StayInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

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
      const res = stay ? await updateStay(stay.id, f) : await addStay(f);
      if (res && "error" in res) setError(res.error ?? "Couldn't save");
      else onClose();
    });
  };

  const text = (k: keyof StayInput, label: string, placeholder = "") => (
    <div>
      <label className={LABEL}>{label}</label>
      <input value={(f[k] as string) ?? ""} onChange={(e) => set(k, e.target.value as never)} placeholder={placeholder} className={FIELD} />
    </div>
  );

  const del = stay ? (
    confirmDelete ? (
      <button type="button" onClick={() => start(async () => { await deleteStay(stay.id); onClose(); })} className="flex h-9 items-center gap-1 rounded-md bg-ice-soft px-3 text-[13px] font-medium text-ice-strong">
        {pending ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Really delete?
      </button>
    ) : (
      <button type="button" onClick={() => setConfirmDelete(true)} className="grid size-9 place-items-center rounded-md text-faint hover:bg-hover hover:text-ink" title="Delete stay">
        <Trash2 size={15} />
      </button>
    )
  ) : undefined;

  return createPortal(
    <Sheet title={stay ? "Edit stay" : "Add a stay"} onClose={onClose} onSubmit={submit}>
      <div className="flex flex-col gap-3 overflow-y-auto px-4 py-3">
        {text("name", "Name", "e.g. Lodge de la Montagne")}

        {KEY ? (
          <APIProvider apiKey={KEY} language="en" region="CA">
            <PlaceSearch label="On the map" value={f.place} onChange={(p: Place | null) => set("place", p)} placeholder="Search the hotel or address" />
          </APIProvider>
        ) : (
          <p className="text-[12px] text-faint">Place search is off (no Google key).</p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={LABEL}>Area</label>
            <select value={f.city} onChange={(e) => set("city", e.target.value as City)} className={FIELD}>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Type</label>
            <select value={f.type} onChange={(e) => set("type", e.target.value as "hotel" | "airbnb")} className={FIELD}>
              <option value="hotel">Hotel / condo</option>
              <option value="airbnb">Airbnb</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={LABEL}>Check in</label>
            <input type="date" value={f.checkIn} onChange={(e) => set("checkIn", e.target.value)} className={FIELD} />
          </div>
          <div>
            <label className={LABEL}>Check out</label>
            <input type="date" value={f.checkOut} onChange={(e) => set("checkOut", e.target.value)} className={FIELD} />
          </div>
          {text("checkInTime", "Check-in time", "from 4:00 PM")}
          {text("checkOutTime", "Check-out time", "by 11:00 AM")}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {text("bookedVia", "Booked via", "Tremblant.ca")}
          {text("confirmation", "Confirmation #")}
          {text("price", "Price", "CA$678.30")}
          {text("phone", "Phone")}
        </div>
        {text("address", "Address")}

        <div>
          <span className={LABEL}>Status</span>
          <div className="flex flex-wrap gap-1.5">
            {STATUSES.map((s: Status) => (
              <button type="button" key={s} onClick={() => set("status", s)} className={`rounded-md p-0.5 ring-2 ${f.status === s ? "ring-ice-light-hover" : "ring-transparent"}`}>
                <StatusPill status={s} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={LABEL}>Notes</label>
          <textarea value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} placeholder="Parking, wifi, hot tub hours…" className={`${FIELD} h-auto py-2`} />
        </div>

        {error && <p className="text-[13px] text-ice-strong">{error}</p>}
      </div>
      <SheetFooter onClose={onClose} pending={pending} label={stay ? "Save" : "Add"} extra={del} />
    </Sheet>,
    document.body,
  );
}
