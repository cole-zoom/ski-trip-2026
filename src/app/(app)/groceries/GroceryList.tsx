"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import { MEALS, type GroceryItem, type GroceryMeal } from "@/lib/trip";
import { addGrocery, deleteGrocery, setGroceryChecked, updateGrocery } from "./actions";

export function GroceryList({ items }: { items: GroceryItem[] }) {
  // Show the meals that have items, plus breakfast + dinner (the condo meals) even when empty.
  const shown = MEALS.filter((m) => m.meal === "breakfast" || m.meal === "dinner" || items.some((i) => i.meal === m.meal));
  const done = items.filter((i) => i.checked).length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted">For the condo. Tick things off at the store; tap an item to edit it.</p>
        {items.length > 0 && (
          <span className="shrink-0 text-[13px] tabular-nums text-muted">
            {done}/{items.length} in the cart
          </span>
        )}
      </div>

      <AddForm />

      {shown.map(({ meal, label }) => {
        const list = items.filter((i) => i.meal === meal);
        return (
          <section key={meal} className="rounded-xl bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-semibold">{label}</h2>
              <span className="text-[12px] text-muted">{list.length ? `${list.filter((i) => !i.checked).length} left` : "Nothing yet"}</span>
            </div>
            {list.length > 0 ? (
              <ul className="divide-y divide-line-soft">
                {list.map((i) => (
                  <Row key={i.id} item={i} />
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-[13px] text-faint">Add something above.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Row({ item }: { item: GroceryItem }) {
  const [checked, setChecked] = useOptimistic(item.checked);
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  if (editing) return <EditRow item={item} onDone={() => setEditing(false)} />;
  return (
    <li className="group flex items-center gap-3 px-4 py-2.5">
      <button
        onClick={() =>
          start(async () => {
            setChecked(!checked);
            await setGroceryChecked(item.id, !checked);
          })
        }
        className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${checked ? "border-ice bg-ice text-white" : "border-line bg-white hover:border-ice"}`}
        aria-label={checked ? "Mark as not bought" : "Mark as bought"}
      >
        {checked && <Check size={13} strokeWidth={2.5} />}
      </button>
      <button onClick={() => setEditing(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left" title="Edit">
        <span className={`min-w-0 truncate ${checked ? "text-faint line-through" : "font-medium"}`}>{item.name}</span>
        {item.qty && <span className="shrink-0 text-[12px] text-muted">{item.qty}</span>}
        <Pencil size={11} className="shrink-0 text-faint md:opacity-0 md:group-hover:opacity-100" />
      </button>
      <button
        onClick={() => start(() => deleteGrocery(item.id))}
        disabled={pending}
        className="grid size-6 shrink-0 place-items-center rounded text-faint hover:bg-hover hover:text-ink md:opacity-0 md:group-hover:opacity-100"
        title="Remove"
      >
        {pending ? <Loader2 size={12} className="animate-spin" /> : <X size={13} />}
      </button>
    </li>
  );
}

function EditRow({ item, onDone }: { item: GroceryItem; onDone: () => void }) {
  const [name, setName] = useState(item.name);
  const [qty, setQty] = useState(item.qty ?? "");
  const [meal, setMeal] = useState<GroceryMeal>(item.meal);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = "h-8 rounded-md border border-line bg-white px-2 text-[16px] outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft sm:text-[13px]";
  return (
    <li className="bg-canvas px-4 py-2.5">
      <form
        className="flex flex-wrap items-center gap-1.5"
        onSubmit={(ev) => {
          ev.preventDefault();
          start(async () => {
            const res = await updateGrocery(item.id, { name, qty, meal });
            if (res && "error" in res && res.error) setError(res.error);
            else onDone();
          });
        }}
      >
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className={`${field} min-w-[140px] flex-1`} />
        <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" className={`${field} w-20`} />
        <select value={meal} onChange={(e) => setMeal(e.target.value as GroceryMeal)} className={field}>
          {MEALS.map((m) => (
            <option key={m.meal} value={m.meal}>
              {m.label}
            </option>
          ))}
        </select>
        <button disabled={pending} className="grid size-8 place-items-center rounded-md bg-ice-light text-ice-strong hover:bg-ice-light-hover" title="Save">
          {pending ? <Loader2 size={13} className="animate-spin" /> : <Check size={14} />}
        </button>
        <button type="button" onClick={onDone} className="grid size-8 place-items-center rounded-md text-muted hover:bg-hover" title="Cancel">
          <X size={14} />
        </button>
        {error && <p className="w-full text-[12px] text-ice-strong">{error}</p>}
      </form>
    </li>
  );
}

function AddForm() {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [meal, setMeal] = useState<GroceryMeal>("breakfast");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = "h-9 rounded-md border border-line bg-white px-2.5 text-[16px] outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft sm:text-[14px]";

  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-card"
      onSubmit={(ev) => {
        ev.preventDefault();
        setError(null);
        start(async () => {
          const res = await addGrocery({ name, meal, qty });
          if (res && "error" in res && res.error) setError(res.error);
          else {
            setName("");
            setQty("");
          }
        });
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add an item, e.g. bacon" className={`${field} min-w-[160px] flex-1`} />
      <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" className={`${field} w-20`} />
      <select value={meal} onChange={(e) => setMeal(e.target.value as GroceryMeal)} className={field}>
        {MEALS.map((m) => (
          <option key={m.meal} value={m.meal}>
            {m.label}
          </option>
        ))}
      </select>
      <button disabled={pending} className="flex h-9 items-center gap-1 rounded-md bg-ice-light px-3 text-[14px] font-medium text-ice-strong hover:bg-ice-light-hover disabled:opacity-60">
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add
      </button>
      {error && <p className="w-full text-[12px] text-ice-strong">{error}</p>}
    </form>
  );
}
