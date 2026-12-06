import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// One family: Inter with the optical-size axis, which gives Attio's Inter Display at heading sizes.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "Tremblant 2027",
  description: "Day-by-day plan for the Tremblant ski trip",
  appleWebApp: { capable: true, title: "Tremblant 2027", statusBarStyle: "default" },
};

// viewport-fit=cover so the bottom tab bar can sit in the iPhone home-indicator area (padded with safe-area insets).
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-dvh text-[14px]">{children}</body>
    </html>
  );
}
