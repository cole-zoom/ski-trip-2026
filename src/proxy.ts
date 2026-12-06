import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { findMember } from "@/lib/auth/members";

// 1) Neon Auth middleware: no session -> /auth/sign-in (it also handles its own callback routes).
// 2) Membership: a session alone is not enough. Neon Auth sign-up is open, so the members
//    table decides who sees the trip. Non-members are sent to the request-access screen.
const neonAuth = auth.middleware({ loginUrl: "/auth/sign-in" });
const neonApi = auth.handler();

/** Session email via the SDK's own handler, fed only this request's cookies (no next/headers). */
async function sessionEmail(request: NextRequest): Promise<string | null> {
  const req = new Request(new URL("/api/auth/get-session", request.url), {
    headers: { cookie: request.headers.get("cookie") ?? "" },
  });
  const res = await neonApi.GET(req, { params: Promise.resolve({ path: ["get-session"] }) });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { user?: { email?: string } } | null;
  return data?.user?.email ?? null;
}

const isPublic = (path: string) => path === "/auth" || path.startsWith("/auth/") || path.startsWith("/api/auth");

export async function proxy(request: NextRequest) {
  const res = await neonAuth(request);
  if (res.headers.get("location") || isPublic(request.nextUrl.pathname)) return res;

  const email = await sessionEmail(request);
  if (!email || !(await findMember(email))) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not allowed" }, { status: 403 });
    }
    const url = new URL("/auth/sign-in", request.url);
    url.searchParams.set("state", "not-member");
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon).*)"],
};
