"use client";

import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  return (
    <button
      onClick={async () => {
        await authClient.signOut();
        // Full page load on purpose: the server must render with the new session cookie.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/auth/sign-in");
      }}
      className="grid size-6 place-items-center rounded-md text-faint hover:bg-hover hover:text-ink"
      title="Sign out"
    >
      <LogOut size={14} />
    </button>
  );
}
