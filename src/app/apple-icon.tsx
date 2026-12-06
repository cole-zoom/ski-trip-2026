import { ImageResponse } from "next/og";
import { PEAK_BACK, PEAK_BACK_SNOW, PEAK_FRONT, PEAK_FRONT_SNOW } from "@/components/Peak";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS home-screen icon: the peaks on a soft ice tile (iOS rounds the corners itself).
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f9ff" }}>
        <svg width="140" height="140" viewBox="0 0 64 64">
          <path d={PEAK_BACK} fill="#7dd3fc" stroke="#38bdf8" strokeWidth="1.6" strokeLinejoin="round" />
          <path d={PEAK_BACK_SNOW} fill="#ffffff" />
          <path d={PEAK_FRONT} fill="#0ea5e9" stroke="#0284c7" strokeWidth="1.6" strokeLinejoin="round" />
          <path d={PEAK_FRONT_SNOW} fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
