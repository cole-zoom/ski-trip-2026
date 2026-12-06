import { Clock, Hash, MapPin, Phone, Receipt } from "lucide-react";
import { fmt, nights } from "@/lib/trip";
import { getTrip } from "@/lib/data";
import { Attachments } from "@/components/interactive";
import { PageHeader, StatusPill, cityColor } from "@/components/ui";
import { AddStayButton, EditStayButton } from "@/components/StayDialog";

export default async function StaysPage() {
  const { stays, attachments } = await getTrip();
  return (
    <>
      <PageHeader title="Stay">
        <AddStayButton />
      </PageHeader>
      {stays.length === 0 && <p className="mx-auto w-full max-w-5xl px-4 py-8 text-[13px] text-muted md:px-6">No stays yet. Hit “Add stay”.</p>}
      <div className="mx-auto grid w-full max-w-5xl gap-3 px-4 py-6 md:grid-cols-2 md:px-6 md:py-8">
        {stays.map((s) => {
          const maps = `https://www.google.com/maps/search/?api=1&query=${s.place.lat},${s.place.lng}`;
          return (
            <article key={s.id} className="flex flex-col rounded-xl bg-white shadow-card">
              <header className="flex items-start gap-3 border-b border-line px-4 py-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: cityColor[s.city] }} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">{s.name}</h2>
                  <div className="text-[12px] text-muted">
                    {s.city} · {s.type === "hotel" ? "Hotel" : "Airbnb"} via {s.bookedVia}
                  </div>
                </div>
                <StatusPill status={s.status} />
              </header>

              <div className="grid grid-cols-2 border-b border-line-soft text-[13px]">
                <div className="border-r border-line-soft px-4 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-faint">Check in</div>
                  <div className="font-medium">{fmt(s.checkIn, { weekday: "short", month: "short", day: "numeric" })}</div>
                  {s.checkInTime && <div className="text-[12px] text-muted">{s.checkInTime}</div>}
                </div>
                <div className="px-4 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-faint">Check out</div>
                  <div className="font-medium">{fmt(s.checkOut, { weekday: "short", month: "short", day: "numeric" })}</div>
                  {s.checkOutTime && <div className="text-[12px] text-muted">{s.checkOutTime}</div>}
                </div>
              </div>

              <dl className="flex flex-1 flex-col gap-2 px-4 py-3 text-[13px]">
                {s.address && (
                  <Row icon={MapPin}>
                    <a href={maps} target="_blank" rel="noreferrer" className="hover:text-ice-text">
                      {s.address}
                    </a>
                  </Row>
                )}
                {s.confirmation && <Row icon={Hash}><span className="font-medium tabular-nums">{s.confirmation}</span></Row>}
                <Row icon={Clock}>{nights(s)} {nights(s) === 1 ? "night" : "nights"}</Row>
                {s.price && <Row icon={Receipt}>{s.price} total</Row>}
                {s.phone && (
                  <Row icon={Phone}>
                    <a href={`tel:${s.phone.split(" (")[0].replace(/\s/g, "")}`} className="hover:text-ice-text">
                      {s.phone}
                    </a>
                  </Row>
                )}
                {s.notes && <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-muted">{s.notes}</p>}
              </dl>

              <footer className="flex flex-wrap items-center gap-1 border-t border-line-soft px-4 py-2.5">
                <Attachments stayId={s.id} items={attachments.filter((a) => a.stayId === s.id)} />
                <span className="ml-auto">
                  <EditStayButton stay={s} />
                </span>
              </footer>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Row({ icon: Icon, children }: { icon: React.ComponentType<{ size?: number; className?: string }>; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={14} className="mt-0.5 shrink-0 text-faint" />
      <dd className="min-w-0 text-ink-2">{children}</dd>
    </div>
  );
}
