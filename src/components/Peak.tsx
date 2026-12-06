/** Mountain mark: two snow-capped peaks in ice blue. Paths are shared with the app icons. */
export const PEAK_BACK = "M40 14 L62 50 L16 50 Z";
export const PEAK_BACK_SNOW = "M40 14 L46.1 24 L43 22 L40 25 L37 22 L33.9 24 Z";
export const PEAK_FRONT = "M24 22 L44 50 L4 50 Z";
export const PEAK_FRONT_SNOW = "M24 22 L30.4 31 L27.5 29 L24 32 L20.5 29 L17.6 31 Z";

export function PeakShapes() {
  return (
    <>
      <path d={PEAK_BACK} fill="#7dd3fc" stroke="#38bdf8" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={PEAK_BACK_SNOW} fill="#ffffff" />
      <path d={PEAK_FRONT} fill="#0ea5e9" stroke="#0284c7" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={PEAK_FRONT_SNOW} fill="#ffffff" />
    </>
  );
}

export function Peak({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <PeakShapes />
    </svg>
  );
}
