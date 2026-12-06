import { Suspense } from "react";
import { MobileTabBar, Sidebar } from "@/components/Sidebar";
import { SidebarAccount } from "@/components/SidebarAccount";
import { getTrip } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { events } = await getTrip();
  const toBook = events.filter((e) => e.status === "to-book").length;
  const account = (
    <Suspense fallback={<div className="h-[52px]" />}>
      <SidebarAccount />
    </Suspense>
  );
  return (
    <>
      <Sidebar toBook={toBook} account={account} />
      {/* Phone: room for the fixed bottom tab bar. */}
      <main className="flex min-w-0 flex-1 flex-col pb-[var(--tabbar-h)] md:pb-0">{children}</main>
      <MobileTabBar toBook={toBook} account={account} />
    </>
  );
}
