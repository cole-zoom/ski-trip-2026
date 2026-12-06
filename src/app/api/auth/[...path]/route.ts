import { auth } from "@/lib/auth/server";
import { findMember } from "@/lib/auth/members";

const neon = auth.handler();
type Ctx = { params: Promise<{ path: string[] }> };

// Only emailed-code sign-in is used. Password, social and magic-link flows are closed,
// and codes are only sent to (or accepted for) approved members.
const BLOCKED = ["sign-up/", "sign-in/email", "sign-in/social", "sign-in/magic-link", "forget-password", "reset-password"];
const MEMBER_EMAIL_REQUIRED = ["email-otp/send-verification-otp", "sign-in/email-otp"];

export async function POST(request: Request, ctx: Ctx) {
  const path = (await ctx.params).path.join("/");
  if (BLOCKED.some((p) => path === p || path.startsWith(p)) && !MEMBER_EMAIL_REQUIRED.includes(path)) {
    return Response.json({ message: "Not available" }, { status: 403 });
  }
  if (MEMBER_EMAIL_REQUIRED.includes(path)) {
    const body = await request.clone().json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email : "";
    const member = email ? await findMember(email) : null;
    if (!member) {
      return Response.json({ code: "NOT_A_MEMBER", message: "This email doesn't have access yet." }, { status: 403 });
    }
    // Use the member's stored spelling so "betty.vuong13" and "bettyvuong13" reach one account.
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    request = new Request(request.url, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...body, email: member.displayEmail }),
    });
  }
  return neon.POST(request, ctx);
}

export const GET = (request: Request, ctx: Ctx) => neon.GET(request, ctx);
