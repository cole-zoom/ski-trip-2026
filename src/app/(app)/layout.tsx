import { MobileTabBar, Sidebar } from "@/components/Sidebar";
import { getTrip } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { events } = await getTrip();
  const toBook = events.filter((e) => e.status === "to-book").length;
  return (
    <>
      <Sidebar toBook={toBook} />
      {/* Phone: room for the fixed bottom tab bar. */}
      <main className="flex min-w-0 flex-1 flex-col pb-[var(--tabbar-h)] md:pb-0">{children}</main>
      <MobileTabBar toBook={toBook} />
    </>
  );
}
