"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { CURRENCIES, GROUP_SIZE, expenseCadPerPerson, type BudgetLine, type Currency, type Expense } from "@/lib/trip";
import { addBudgetLine, addExpense, deleteBudgetLine, deleteExpense, renameBudgetLine, setPlanned, updateExpense } from "./actions";

type View = "pp" | "group";
const GROUP = GROUP_SIZE; // travellers

const cad = (n: number) => `CA$${Math.round(n).toLocaleString()}`;
const original = (e: Expense) => {
  const sym = e.currency === "CAD" ? "CA$" : "US$";
  return `${sym}${e.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export function BudgetView({ budget, expenses }: { budget: BudgetLine[]; expenses: Expense[] }) {
  const [view, setView] = useState<View>("pp");
  // Planned is stored per person; an expense's group cost is its full CAD amount.
  const planned = (l: BudgetLine) => (view === "pp" ? l.amount : l.amount * GROUP);
  const spent = (e: Expense) => (view === "pp" ? expenseCadPerPerson(e) : e.amount * e.cadRate);

  const lineExpenses = (id: number) => expenses.filter((e) => e.budgetLineId === id);
  const totalPlanned = budget.reduce((s, l) => s + planned(l), 0);
  const totalBooked = expenses.reduce((s, e) => s + spent(e), 0);
  const left = totalPlanned - totalBooked;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted">All amounts in Canadian dollars.</p>
        <div className="flex rounded-md bg-line-soft p-0.5 text-[12px] font-medium">
          {(["pp", "group"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`h-7 rounded px-2.5 transition-colors ${view === v ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"}`}
            >
              {v === "pp" ? "Per person" : `For ${GROUP}`}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-xl bg-white p-4 shadow-card">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <Figure label="Planned" value={cad(totalPlanned)} />
          <Figure label="Booked so far" value={cad(totalBooked)} tone="ice" />
          <Figure label={left >= 0 ? "Left to spend" : "Over budget"} value={cad(Math.abs(left))} tone={left >= 0 ? undefined : "warn"} />
        </div>
        <Bar booked={totalBooked} planned={totalPlanned} className="mt-4" />
        <p className="mt-2 text-[12px] text-faint">The bars show how much of each planned amount is already booked.</p>
      </section>

      <section className="divide-y divide-line-soft rounded-xl bg-white shadow-card">
        {budget.map((l) => (
          <LineRow key={l.id} line={l} items={lineExpenses(l.id)} planned={planned(l)} spent={spent} view={view} />
        ))}
        <AddLine />
      </section>
    </div>
  );
}

function LineRow({ line, items, planned, spent, view }: { line: BudgetLine; items: Expense[]; planned: number; spent: (e: Expense) => number; view: View }) {
  const booked = items.reduce((s, e) => s + spent(e), 0);
  const [adding, setAdding] = useState(false);
  const over = booked > planned + 0.5;

  return (
    <div className="px-4 py-3.5">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
        <LineName line={line} hasExpenses={items.length > 0} />
        <span className="text-[13px] tabular-nums sm:ml-auto">
          <span className={over ? "font-semibold text-ice-strong" : "font-medium"}>{cad(booked)}</span>
          <span className="text-muted"> booked of </span>
          <PlannedEdit line={line} display={cad(planned)} />
        </span>
      </div>
      <Bar booked={booked} planned={planned} className="mt-2" />
      {over && <p className="mt-1 text-[12px] text-ice-strong">{cad(booked - planned)} over plan</p>}

      {items.length > 0 && (
        <ul className="mt-2.5 flex flex-col gap-1">
          {items.map((e) => (
            <ExpenseItem key={e.id} e={e} value={spent(e)} view={view} />
          ))}
        </ul>
      )}

      {adding ? (
        <AddExpenseForm lineId={line.id} onDone={() => setAdding(false)} />
      ) : (
        <button onClick={() => setAdding(true)} className="mt-2 flex h-6 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted hover:bg-hover hover:text-ink">
          <Plus size={12} /> Add expense
        </button>
      )}
    </div>
  );
}

function ExpenseItem({ e, value, view }: { e: Expense; value: number; view: View }) {
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <li>
        <ExpenseForm expense={e} onDone={() => setEditing(false)} />
      </li>
    );
  return (
    <li className="group flex items-center gap-2 rounded-md bg-canvas px-2.5 py-1.5 text-[13px]">
      <button onClick={() => setEditing(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left" title="Edit expense">
        <span className="min-w-0 flex-1 truncate">{e.label}</span>
        <span className="hidden shrink-0 text-[12px] text-faint sm:inline">
          {original(e)}
          {e.people > 1 ? ` for ${e.people}` : ""}
          {e.currency !== "CAD" ? ` @ ${e.cadRate.toFixed(3)}` : ""}
        </span>
        <span className="w-[76px] shrink-0 text-right font-medium tabular-nums">{cad(value)}</span>
        <span className="sr-only">{view === "pp" ? "per person" : `for ${GROUP}`}</span>
      </button>
      <button
        onClick={() => start(() => deleteExpense(e.id))}
        disabled={pending}
        className="grid size-6 shrink-0 place-items-center rounded text-faint hover:bg-line-soft hover:text-ink md:size-5 md:opacity-0 md:group-hover:opacity-100"
        title="Remove expense"
      >
        {pending ? <Loader2 size={11} className="animate-spin" /> : <X size={12} />}
      </button>
    </li>
  );
}

function LineName({ line, hasExpenses }: { line: BudgetLine; hasExpenses: boolean }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(line.item);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (!editing)
    return (
      <button onClick={() => setEditing(true)} className="group inline-flex items-center gap-1.5 text-left font-medium hover:text-ice-strong" title="Rename category">
        {line.item}
        <Pencil size={11} className="text-faint md:opacity-0 md:group-hover:opacity-100" />
      </button>
    );
  return (
    <form
      className="inline-flex flex-wrap items-center gap-1"
      onSubmit={(ev) => {
        ev.preventDefault();
        start(async () => {
          const res = await renameBudgetLine(line.id, name);
          if (!res || !("error" in res)) setEditing(false);
        });
      }}
    >
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-7 w-44 rounded-md border border-line px-1.5 text-[16px] outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft sm:text-[13px]" />
      <button className="grid size-7 place-items-center rounded-md bg-ice-light text-ice-strong hover:bg-ice-light-hover" title="Save">
        {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={13} />}
      </button>
      {confirm ? (
        <button type="button" onClick={() => start(() => deleteBudgetLine(line.id))} className="h-7 rounded-md bg-ice-soft px-2 text-[12px] font-medium text-ice-strong">
          Delete{hasExpenses ? " with its expenses" : ""}?
        </button>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="grid size-7 place-items-center rounded-md text-faint hover:bg-hover hover:text-ink" title="Delete category">
          <Trash2 size={13} />
        </button>
      )}
      <button type="button" onClick={() => { setEditing(false); setConfirm(false); }} className="grid size-7 place-items-center rounded-md text-muted hover:bg-hover" title="Cancel">
        <X size={13} />
      </button>
    </form>
  );
}

function AddLine() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = "h-8 rounded-md border border-line bg-white px-2 text-[16px] outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft sm:text-[13px]";
  if (!open)
    return (
      <div className="px-4 py-3">
        <button onClick={() => setOpen(true)} className="flex h-7 items-center gap-1 rounded-md px-1.5 text-[13px] font-medium text-muted hover:bg-hover hover:text-ink">
          <Plus size={13} /> Add category
        </button>
      </div>
    );
  return (
    <form
      className="flex flex-wrap items-center gap-1.5 px-4 py-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        setError(null);
        start(async () => {
          const res = await addBudgetLine(name, Number(amount || 0));
          if (res && "error" in res && res.error) setError(res.error);
          else {
            setName("");
            setAmount("");
            setOpen(false);
          }
        });
      }}
    >
      <input autoFocus placeholder="Category, e.g. Ski rentals" value={name} onChange={(e) => setName(e.target.value)} className={`${field} min-w-[160px] flex-1`} />
      <span className="text-[12px] text-muted">CA$</span>
      <input placeholder="Planned" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} w-24 text-right tabular-nums`} />
      <span className="text-[12px] text-muted">pp</span>
      <button disabled={pending} className="flex h-8 items-center gap-1 rounded-md bg-ice-light px-2.5 text-[13px] font-medium text-ice-strong hover:bg-ice-light-hover disabled:opacity-60">
        {pending ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Add
      </button>
      <button type="button" onClick={() => setOpen(false)} className="h-8 rounded-md px-2 text-[13px] text-muted hover:bg-hover">
        Cancel
      </button>
      {error && <p className="w-full text-[12px] text-ice-strong">{error}</p>}
    </form>
  );
}

function PlannedEdit({ line, display }: { line: BudgetLine; display: string }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(line.amount));
  const [pending, start] = useTransition();
  if (!editing)
    return (
      <button onClick={() => setEditing(true)} className="group inline-flex items-center gap-1 font-medium hover:text-ice-strong" title="Edit planned amount (per person)">
        {display} planned
        <Pencil size={11} className="text-faint group-hover:text-ice-strong" />
      </button>
    );
  return (
    <form
      className="inline-flex items-center gap-1"
      onSubmit={(ev) => {
        ev.preventDefault();
        start(async () => {
          const res = await setPlanned(line.id, Number(value));
          if (!res || !("error" in res)) setEditing(false);
        });
      }}
    >
      <span className="text-muted">CA$</span>
      <input
        autoFocus
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-7 w-20 rounded-md border border-line px-1.5 text-right text-[13px] tabular-nums outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft"
      />
      <span className="text-[12px] text-muted">pp</span>
      <button className="grid size-7 place-items-center rounded-md bg-ice-light text-ice-strong hover:bg-ice-light-hover" title="Save">
        {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={13} />}
      </button>
      <button type="button" onClick={() => setEditing(false)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-hover" title="Cancel">
        <X size={13} />
      </button>
    </form>
  );
}

function AddExpenseForm({ lineId, onDone }: { lineId: number; onDone: () => void }) {
  return <ExpenseForm lineId={lineId} onDone={onDone} />;
}

function ExpenseForm({ lineId, expense, onDone }: { lineId?: number; expense?: Expense; onDone: () => void }) {
  const [label, setLabel] = useState(expense?.label ?? "");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [currency, setCurrency] = useState<Currency>(expense?.currency ?? "CAD");
  const [people, setPeople] = useState(expense?.people ?? GROUP);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = "h-8 rounded-md border border-line bg-white px-2 text-[13px] outline-none focus:border-ice focus:ring-2 focus:ring-ice-soft";

  return (
    <form
      className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-canvas p-2"
      onSubmit={(ev) => {
        ev.preventDefault();
        setError(null);
        start(async () => {
          const input = { label, amount: Number(amount), currency, people };
          const res = expense ? await updateExpense(expense.id, input) : await addExpense({ lineId: lineId!, ...input });
          if (res && "error" in res && res.error) setError(res.error);
          else onDone();
        });
      }}
    >
      <input autoFocus placeholder="What was it?" value={label} onChange={(e) => setLabel(e.target.value)} className={`${field} min-w-[160px] flex-1`} />
      <input placeholder="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} w-24 text-right tabular-nums`} />
      <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={field}>
        {CURRENCIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <select value={people} onChange={(e) => setPeople(Number(e.target.value))} className={field} title="How many people this covers">
        {Array.from({ length: GROUP }, (_, i) => GROUP - i).map((n) => (
          <option key={n} value={n}>
            for {n}
          </option>
        ))}
      </select>
      <button disabled={pending} className="flex h-8 items-center gap-1 rounded-md bg-ice-light px-2.5 text-[13px] font-medium text-ice-strong hover:bg-ice-light-hover disabled:opacity-60">
        {pending ? <Loader2 size={13} className="animate-spin" /> : expense ? <Check size={13} /> : <Plus size={13} />} {expense ? "Save" : "Add"}
      </button>
      <button type="button" onClick={onDone} className="h-8 rounded-md px-2 text-[13px] text-muted hover:bg-hover">
        Cancel
      </button>
      {error && <p className="w-full text-[12px] text-ice-strong">{error}</p>}
      {currency !== "CAD" && !error && <p className="w-full text-[11px] text-faint">Converted to CAD at today&apos;s rate and saved with it.</p>}
    </form>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: "ice" | "warn" }) {
  return (
    <div>
      <div className="text-[12px] font-medium text-muted">{label}</div>
      <div className={`display mt-0.5 text-[18px] font-semibold sm:text-[22px] tabular-nums ${tone === "ice" ? "text-ice-text" : tone === "warn" ? "text-ice-strong" : ""}`}>{value}</div>
    </div>
  );
}

function Bar({ booked, planned, className = "" }: { booked: number; planned: number; className?: string }) {
  const pct = planned > 0 ? Math.min(100, (booked / planned) * 100) : booked > 0 ? 100 : 0;
  const over = booked > planned + 0.5;
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-line-soft ${className}`} title={`${Math.round(pct)}% of planned is booked`}>
      <div className={`h-full rounded-full ${over ? "bg-ice-strong" : "bg-ice"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
