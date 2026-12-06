import Link from "next/link";
import { ArrowRight, BedDouble, MapPin } from "lucide-react";
import { fmt, tripDays } from "@/lib/trip";
import { getTrip } from "@/lib/data";
import { Attachments, StatusSelect } from "@/components/interactive";
import { AddEventButton, DeleteEventButton, EditEventButton, MoveEventButtons, type DayOption } from "@/components/AddEvent";
import { KindIcon, PageHeader, Stat, cityColor } from "@/components/ui";

export default async function ItineraryPage() {
  const trip = await getTrip();
  const { budget, events, stays, attachments } = trip;
  const days = tripDays(trip);
  if (!days.length) return <PageHeader title="Itinerary" />;
  const toBook = events.filter((e) => e.status === "to-book");
  const total = budget.reduce((s, b) => s + b.amount, 0);
  const dayOptions: DayOption[] = days.map((d) => ({
    date: d.date,
    label: `Day ${d.index} · ${fmt(d.date, { weekday: "short", month: "short", day: "numeric" })}`,
    near: d.stay ? { lat: d.stay.place.lat, lng: d.stay.place.lng } : undefined,
  }));

  return (
    <>
      <PageHeader title="Itinerary">
        <span className="hidden text-[13px] text-muted sm:inline">
          {fmt(days[0].date, { month: "short", day: "numeric" })} – {fmt(days.at(-1)!.date, { month: "short", day: "numeric", year: "numeric" })}
        </span>
        <AddEventButton days={dayOptions} variant="header" />
      </PageHeader>

      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6 md:py-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Days" value={days.length} sub={`${days.length - 1} nights`} />
          <Stat label="Stays booked" value={`${stays.filter((s) => s.status === "booked").length}/${stays.length}`} sub={[...new Set(stays.map((s) => s.bookedVia))].map((v) => `${stays.filter((s) => s.bookedVia === v).length} ${v}`).join(" · ")} />
          <Stat label="Still to book" value={<span className="text-ice-text">{toBook.length}</span>} sub="parking, food, extras" />
          <Stat label="Budget" value={`$${Math.round(total).toLocaleString()}`} sub="per person" />
        </div>

        {toBook.length > 0 && (
          <section className="mt-6 rounded-xl bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-semibold">Needs booking</h2>
              <span className="text-[12px] text-muted">{toBook.length} items</span>
            </div>
            <ul className="divide-y divide-line-soft">
              {toBook.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                  <KindIcon kind={e.kind} />
                  <span className="font-medium">{e.title}</span>
                  <span className="hidden truncate text-[13px] text-muted sm:inline">{e.notes}</span>
                  <span className="ml-auto shrink-0 text-[13px] tabular-nums text-muted">
                    {fmt(e.date, { month: "short", day: "numeric" })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6 overflow-hidden rounded-xl bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-semibold">Day by day</h2>
            <Link href="/map" className="flex items-center gap-1 text-[13px] font-medium text-ice-text hover:text-ice-strong">
              Open map <ArrowRight size={14} />
            </Link>
          </div>

          <ol>
            {days.map((day, i) => {
              const newSegment = i === 0 || days[i - 1].stay?.id !== day.stay?.id;
              return (
                <li key={day.date}>
                  {newSegment && day.stay && (
                    <div className="flex items-center gap-2 border-y border-line bg-canvas px-4 py-2 text-[12px] font-medium text-ink-2 first:border-t-0">
                      <span className="size-2 rounded-full" style={{ background: cityColor[day.stay.city] }} />
                      {day.stay.city}
                      <span className="text-faint">·</span>
                      <BedDouble size={13} className="text-muted" />
                      <span className="truncate">{day.stay.name}</span>
                      <span className="hidden shrink-0 text-faint sm:inline">via {day.stay.bookedVia}</span>
                    </div>
                  )}
                  <div className="group grid grid-cols-1 gap-2 border-b border-line-soft px-4 py-3 transition-colors hover:bg-hover/60 sm:grid-cols-[96px_1fr] sm:gap-3">
                    {/* Phone: the date is a one-line heading above the day's events. */}
                    <Link href={`/map?day=${day.index}`} className="flex items-baseline gap-2 sm:hidden">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-faint">Day {day.index}</span>
                      <span className="font-semibold">{fmt(day.date, { weekday: "short", month: "short", day: "numeric" })}</span>
                      <span className="ml-auto text-[12px] font-medium text-ice-text">Map</span>
                    </Link>
                    <Link href={`/map?day=${day.index}`} className="hidden pt-0.5 sm:block">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-faint">Day {day.index}</div>
                      <div className="display text-[18px] font-semibold leading-tight">
                        {fmt(day.date, { month: "short", day: "numeric" })}
                      </div>
                      <div className="text-[12px] text-muted">{fmt(day.date, { weekday: "long" })}</div>
                    </Link>

                    <div className="flex min-w-0 flex-col gap-1.5">
                      {day.events.length === 0 && (
                        <div className="flex h-9 items-center rounded-md border border-dashed border-line px-3 text-[13px] text-faint">
                          Free day. Nothing planned yet.
                        </div>
                      )}
                      {day.events.map((e, ei) => (
                        <div key={e.id} className="group/ev flex min-w-0 items-start gap-3 sm:items-center">
                          <KindIcon kind={e.kind} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <span className="font-medium sm:truncate">{e.title}</span>
                              {e.time && <span className="shrink-0 text-[12px] text-muted">{e.time}</span>}
                            </div>
                            {(e.place || e.notes) && (
                              <div className="flex items-center gap-1 truncate text-[12px] text-muted">
                                {e.place && e.kind !== "stay" && (
                                  <>
                                    <MapPin size={11} className="shrink-0" />
                                    <span className="truncate">{e.to ? `${e.place.name} → ${e.to.name}` : e.place.name}</span>
                                  </>
                                )}
                                {e.notes && e.kind !== "stay" && <span className="hidden truncate text-faint lg:inline">· {e.notes}</span>}
                              </div>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              {e.kind !== "stay" && <Attachments eventId={e.id} items={attachments.filter((a) => a.eventId === e.id)} />}
                              <EditEventButton days={dayOptions} event={e} />
                              <MoveEventButtons id={e.id} first={ei === 0} last={ei === day.events.length - 1} />
                              <DeleteEventButton id={e.id} />
                            </div>
                          </div>
                          <StatusSelect eventId={e.id} status={e.status} />
                        </div>
                      ))}
                      <AddEventButton days={dayOptions} date={day.date} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </>
  );
}
