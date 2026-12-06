"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { APIProvider, InfoWindow, Map, Marker, useApiIsLoaded } from "@vis.gl/react-google-maps";
import { ArrowRight, ArrowUpRight, BedDouble, Car, ChevronLeft, ChevronRight, Footprints } from "lucide-react";
import { cityOf, dayRoute, estimateLegMinutes, fmt, fmtMinutes, legUrl, tripDays, type Place, type Trip } from "@/lib/trip";
import { cityColor } from "./ui";

// Google Maps Embed API: free, draws Google's own driving/walking routes. Embeds take a single
// origin->destination, so a day is shown one leg at a time. Key is referrer-restricted to this site.
const EMBED_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
type Mode = "driving" | "walking";
const ll = (p: Place) => `${p.lat},${p.lng}`;
// Prefer the place's search text: bare coordinates reverse-geocode to the nearest building
// (e.g. an office block next to the hotel), which also leaves the place card empty.
const loc = (p: Place) => p.query ?? ll(p);
const LOCALE = { language: "en", region: "CA" }; // English labels, Canada-biased lookups
const embedDirections = (a: Place, b: Place, mode: Mode) =>
  `https://www.google.com/maps/embed/v1/directions?${new URLSearchParams({ key: EMBED_KEY ?? "", origin: loc(a), destination: loc(b), mode, ...LOCALE })}`;
// Place mode needs something Google can resolve to a place card: a bare "lat,lng" shows
// "Place info couldn't load". Use the stay's street address when we have one.
const embedPlace = (query: string) => `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({ key: EMBED_KEY ?? "", q: query, zoom: "15", ...LOCALE })}`;

interface Pin {
  place: Place;
  label: string;
  color: string;
  kind: "stop" | "stay";
}

export function TripMap({ trip, initialDay }: { trip: Trip; initialDay: number }) {
  const days = useMemo(() => tripDays(trip), [trip]);
  const [selected, setSelected] = useState(initialDay); // 0 = whole trip
  const [leg, setLeg] = useState(0);
  const [mode, setMode] = useState<Mode>("driving");

  const day = days.find((d) => d.index === selected);
  const placeQuery = (p: Place) => p.query ?? trip.stays.find((s) => s.place.name === p.name)?.address ?? `${p.name} ${ll(p)}`;
  const isStay = (p: Place) => trip.stays.some((s) => s.place.name === p.name);
  const route = useMemo(() => (day ? dayRoute(day, days) : []), [day, days]);
  const legMinutes = route.slice(0, -1).map((p, i) => estimateLegMinutes(p, route[i + 1], trip.events, mode));
  const dayMinutes = legMinutes.reduce((a, b) => a + b, 0);

  // Phone: keep the selected day chip in view in the horizontal strip.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>("[data-active]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [selected]);

  const select = (i: number) => {
    setSelected(i);
    setLeg(0);
    const url = new URL(window.location.href);
    if (i) url.searchParams.set("day", String(i));
    else url.searchParams.delete("day");
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      {/* Phone: days as a swipeable strip so the map gets the screen. */}
      <div ref={strip} className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-line bg-white px-3 py-2 [scrollbar-width:none] md:hidden">
        <DayChip active={selected === 0} onClick={() => select(0)} top="All" bottom="trip" color="#1c1d1f" />
        {days.map((d) => (
          <DayChip
            key={d.date}
            active={selected === d.index}
            onClick={() => select(d.index)}
            top={`Day ${d.index}`}
            bottom={fmt(d.date, { weekday: "short", day: "numeric" })}
            color={cityColor[d.city]}
          />
        ))}
      </div>

      <aside className="hidden shrink-0 flex-col border-r border-line bg-white md:flex md:w-80">
        <div className="overflow-y-auto p-2">
          <DayButton active={selected === 0} onClick={() => select(0)} title="Whole trip" sub="All stays and stops" color="#1c1d1f" />
          {days.map((d) => (
            <DayButton
              key={d.date}
              active={selected === d.index}
              onClick={() => select(d.index)}
              title={`Day ${d.index} · ${fmt(d.date, { weekday: "short", month: "short", day: "numeric" })}`}
              sub={d.events.filter((e) => e.kind !== "stay").map((e) => e.title).join(", ") || "Free day"}
              color={cityColor[d.city]}
            />
          ))}
        </div>
      </aside>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {day && (
          <div className="flex shrink-0 flex-col gap-2 border-b border-line bg-white px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold">Day {day.index}</span>
              <span className="text-[12px] text-muted">
                {route.length > 1 ? (
                  <>
                    {route.length - 1} legs · <span className="font-medium text-ink-2">≈ {fmtMinutes(dayMinutes)}</span> {mode === "driving" ? "on the road" : "on foot"}
                    <span className="hidden text-faint sm:inline"> (rough estimate)</span>
                  </>
                ) : (
                  "No travel planned"
                )}
              </span>
              <div className="ml-auto flex rounded-md bg-line-soft p-0.5 text-[12px] font-medium">
                {(["driving", "walking"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`flex h-6 items-center gap-1 rounded px-2 transition-colors ${mode === m ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"}`}
                  >
                    {m === "driving" ? <Car size={12} /> : <Footprints size={12} />}
                    {m === "driving" ? "Drive" : "Walk"}
                  </button>
                ))}
              </div>
            </div>
            {route.length > 1 && (
              <div className="-mx-1 hidden gap-1.5 overflow-x-auto px-1 pb-0.5 md:flex">
                {route.slice(0, -1).map((p, i) => {
                  const to = route[i + 1];
                  const active = i === leg;
                  return (
                    <button
                      key={`${p.name}-${i}`}
                      onClick={() => setLeg(i)}
                      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors ${
                        active ? "border-ice-light-hover bg-ice-soft text-ice-strong" : "border-line text-ink-2 hover:bg-hover"
                      }`}
                    >
                      <span className={`grid size-4 place-items-center rounded-full text-[10px] font-semibold ${active ? "bg-ice-light" : "bg-line-soft"}`}>{i + 1}</span>
                      {isStay(p) && <BedDouble size={12} className="shrink-0 opacity-70" />}
                      <span className="max-w-[140px] truncate">{short(p.name)}</span>
                      <ArrowRight size={11} className="shrink-0 opacity-60" />
                      {isStay(to) && <BedDouble size={12} className="shrink-0 opacity-70" />}
                      <span className="max-w-[140px] truncate">{short(to.name)}</span>
                      <span className={`ml-0.5 shrink-0 tabular-nums ${active ? "text-ice-strong/70" : "text-faint"}`}>~{fmtMinutes(legMinutes[i])}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {route.length > 1 && (
              <div className="flex items-center gap-2 md:hidden">
                <LegStep dir="prev" disabled={leg === 0} onClick={() => setLeg(leg - 1)} />
                <div className="min-w-0 flex-1 text-center">
                  <div className="text-[11px] text-muted">
                    Leg {leg + 1} of {route.length - 1} · {mode === "driving" ? "drive" : "walk"} ~{fmtMinutes(legMinutes[leg])}
                  </div>
                  <div className="flex items-center justify-center gap-1 text-[13px] font-medium">
                    {isStay(route[leg]) && <BedDouble size={13} className="shrink-0 text-muted" />}
                    <span className="truncate">{short(route[leg].name)}</span>
                    <ArrowRight size={12} className="shrink-0 text-faint" />
                    {isStay(route[leg + 1]) && <BedDouble size={13} className="shrink-0 text-muted" />}
                    <span className="truncate">{short(route[leg + 1].name)}</span>
                  </div>
                </div>
                <LegStep dir="next" disabled={leg >= route.length - 2} onClick={() => setLeg(leg + 1)} />
              </div>
            )}
            {route.length > 1 && (
              <p className="hidden text-[12px] text-muted md:block">
                <span className="font-medium text-ink-2">Leg {leg + 1} of {route.length - 1}:</span>{" "}
                {describe(route[leg], isStay(route[leg]))} → {describe(route[leg + 1], isStay(route[leg + 1]))}
                {mode === "driving" ? " by car" : " on foot"}, about {fmtMinutes(legMinutes[leg])}
              </p>
            )}
          </div>
        )}

        <div className="relative min-h-0 flex-1">
          {!EMBED_KEY ? (
            <p className="p-6 text-[13px] text-muted">Map unavailable: NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY is not set.</p>
          ) : day ? (
            <>
              <iframe
                key={`${day.index}-${leg}-${mode}`}
                title={`Day ${day.index} map`}
                className="absolute inset-0 h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                src={route.length > 1 ? embedDirections(route[leg], route[leg + 1], mode) : route[0] ? embedPlace(placeQuery(route[0])) : undefined}
              />
              {route.length > 1 && (
                <a
                  href={legUrl(route[leg], route[leg + 1], mode)}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute right-3 bottom-8 flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[12px] font-medium text-ink-2 shadow-pop hover:text-ice-strong"
                >
                  Open in Google Maps <ArrowUpRight size={13} />
                </a>
              )}
            </>
          ) : (
            <WholeTripMap trip={trip} days={days} />
          )}
        </div>
      </div>
    </div>
  );
}

/** "where you're staying (Hotel Name)" for stays so it's obvious where the day starts/ends. */
function describe(p: Place, stay: boolean) {
  return stay ? `where you're staying (${short(p.name)})` : short(p.name);
}

/** "Lodge de la Montagne (Les Suites) · Studio" -> "Lodge de la Montagne": fits a tab. */
function short(name: string) {
  return name.replace(/\s*\(.*?\)\s*/g, " ").split(" · ")[0].trim();
}

function DayChip({ active, onClick, top, bottom, color }: { active: boolean; onClick: () => void; top: string; bottom: string; color: string }) {
  return (
    <button
      onClick={onClick}
      data-active={active || undefined}
      className={`flex shrink-0 flex-col items-start rounded-lg border px-2.5 py-1 text-left ${active ? "border-ice-light-hover bg-ice-soft" : "border-line"}`}
    >
      <span className={`text-[12px] font-semibold whitespace-nowrap ${active ? "text-ice-strong" : ""}`}>{top}</span>
      <span className="flex items-center gap-1 text-[11px] whitespace-nowrap text-muted">
        <span className="size-1.5 rounded-full" style={{ background: color }} />
        {bottom}
      </span>
    </button>
  );
}

function LegStep({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Previous leg" : "Next leg"}
      className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-ink-2 active:bg-hover disabled:opacity-30"
    >
      <Icon size={18} />
    </button>
  );
}

function DayButton({ active, onClick, title, sub, color }: { active: boolean; onClick: () => void; title: string; sub: string; color: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors ${active ? "bg-ice-soft" : "hover:bg-hover"}`}
    >
      <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0">
        <span className={`block text-[13px] font-medium ${active ? "text-ice-strong" : ""}`}>{title}</span>
        <span className="block truncate text-[12px] text-muted">{sub}</span>
      </span>
    </button>
  );
}

// Light, low-noise Google basemap to match the Attio-style UI (legacy JSON styling; no Map ID needed).
const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f6" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#75777c" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ visibility: "on" }, { color: "#e7efe4" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#e9eaee" }] },
  { featureType: "transit.line", elementType: "geometry", stylers: [{ color: "#d6d9df" }] },
  { featureType: "transit.station", stylers: [{ visibility: "simplified" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#dbe7f3" }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#d6d9df" }] },
];

function pinIcon(pin: Pin): google.maps.Icon {
  const s = pin.kind === "stay" ? 26 : 14;
  const r = pin.kind === "stay" ? 8 : s / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s + 4}" height="${s + 4}"><rect x="2" y="2" width="${s}" height="${s}" rx="${r}" fill="${pin.color}" stroke="white" stroke-width="2.5"/></svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: new google.maps.Point((s + 4) / 2, (s + 4) / 2),
    labelOrigin: new google.maps.Point((s + 4) / 2, (s + 4) / 2),
  };
}

function WholeTripMap({ trip, days }: { trip: Trip; days: ReturnType<typeof tripDays> }) {
  const [open, setOpen] = useState<Pin | null>(null);
  const pins = useMemo(() => {
    const all: Pin[] = trip.stays.map((s, i) => ({ place: s.place, label: String(i + 1), color: cityColor[s.city], kind: "stay" }));
    for (const d of days)
      for (const e of d.events)
        if (e.place && (e.kind === "activity" || e.kind === "shopping" || e.kind === "food" || e.kind === "ski"))
          all.push({ place: e.place, label: "", color: cityColor[cityOf(e.place)], kind: "stop" });
    return all;
  }, [trip, days]);

  const bounds = useMemo(() => {
    const lats = pins.map((p) => p.place.lat);
    const lngs = pins.map((p) => p.place.lng);
    return { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs), padding: 60 };
  }, [pins]);

  return (
    <APIProvider apiKey={EMBED_KEY!}>
      <Map
        className="absolute inset-0"
        defaultBounds={bounds}
        styles={MAP_STYLES}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        clickableIcons={false}
      >
        <TripPins pins={pins} onOpen={setOpen} />
        {open && (
          <InfoWindow position={{ lat: open.place.lat, lng: open.place.lng }} pixelOffset={[0, -14]} onCloseClick={() => setOpen(null)} headerDisabled>
            <div className="pr-1 text-[13px] font-medium text-ink">{open.place.name}</div>
          </InfoWindow>
        )}
      </Map>
    </APIProvider>
  );
}

/** Pins need the `google` global (for icon anchors), so they render only after the API script loads. */
function TripPins({ pins, onOpen }: { pins: Pin[]; onOpen: (p: Pin) => void }) {
  const loaded = useApiIsLoaded();
  if (!loaded) return null;
  return pins.map((pin, i) => (
    <Marker
      key={`${pin.place.name}-${i}`}
      position={{ lat: pin.place.lat, lng: pin.place.lng }}
      icon={pinIcon(pin)}
      label={pin.label ? { text: pin.label, color: "#ffffff", fontSize: "11px", fontWeight: "600", fontFamily: "Inter, sans-serif" } : undefined}
      title={pin.place.name}
      zIndex={pin.kind === "stay" ? 2 : 1}
      onClick={() => onOpen(pin)}
    />
  ));
}
