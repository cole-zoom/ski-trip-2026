"use client";

import { Peak } from "@/components/Peak";
import { useState, useTransition } from "react";
import { ArrowLeft, Check, Loader2, Mail } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { requestAccess } from "../actions";

type Step = "email" | "code" | "request" | "requested";
type AuthErr = { status?: number; message?: string } | null;

/** The Neon client both returns `{ error }` and throws AuthApiError on 4xx; fold both into one shape. */
async function attempt(fn: () => Promise<{ error?: AuthErr }>): Promise<AuthErr> {
  try {
    return (await fn()).error ?? null;
  } catch (e) {
    const err = e as { status?: number; message?: string };
    return { status: err?.status ?? 0, message: err?.message ?? "Something went wrong." };
  }
}

export function SignInFlow({ notMember }: { notMember: boolean }) {
  const [step, setStep] = useState<Step>(notMember ? "request" : "email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const sendCode = () =>
    start(async () => {
      setError(null);
      const error = await attempt(() => authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" }));
      if (!error) return setStep("code");
      if (error.status === 403) return setStep("request");
      setError(error.message || "Couldn't send a code. Try again.");
    });

  const verify = () =>
    start(async () => {
      setError(null);
      const error = await attempt(() => authClient.signIn.emailOtp({ email: email.trim(), otp: code.trim() }));
      if (error) return setError(error.status === 403 ? "This email doesn't have access." : "That code didn't work. Check it or send a new one.");
      // Full page load on purpose: the server must render with the new session cookie.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/"); // full load so the new session cookie is used server-side
    });

  const ask = () =>
    start(async () => {
      setError(null);
      const res = await requestAccess({ email, name, note });
      if ("error" in res && res.error) return setError(res.error);
      if ("alreadyMember" in res && res.alreadyMember) return sendCode();
      setStep("requested");
    });

  return (
    <div className="w-full max-w-[380px] rounded-2xl bg-white p-6 shadow-pop">
      <div className="mb-5 flex items-center gap-2.5">
        <Peak size={30} />
        <span className="font-semibold">Tremblant 2027</span>
      </div>

      {step === "email" && (
        <form onSubmit={(e) => (e.preventDefault(), sendCode())} className="flex flex-col gap-3">
          <div>
            <h1 className="display text-[20px] font-semibold">Sign in</h1>
            <p className="mt-1 text-[13px] text-muted">We&apos;ll email you a 6-digit code.</p>
          </div>
          <Input type="email" autoFocus required placeholder="you@gmail.com" value={email} onChange={setEmail} />
          <Button pending={pending}>Send code</Button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={(e) => (e.preventDefault(), verify())} className="flex flex-col gap-3">
          <div>
            <h1 className="display text-[20px] font-semibold">Check your email</h1>
            <p className="mt-1 text-[13px] text-muted">
              Code sent to <span className="font-medium text-ink">{email}</span>. It may take a minute.
            </p>
          </div>
          <Input inputMode="numeric" autoComplete="one-time-code" autoFocus required placeholder="123456" value={code} onChange={setCode} className="text-center text-[18px] tracking-[0.4em] tabular-nums" />
          <Button pending={pending}>Sign in</Button>
          <div className="flex justify-between text-[12px]">
            <button type="button" onClick={() => setStep("email")} className="flex items-center gap-1 text-muted hover:text-ink">
              <ArrowLeft size={12} /> Different email
            </button>
            <button type="button" onClick={sendCode} className="font-medium text-ice-text hover:text-ice-strong">
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === "request" && (
        <form onSubmit={(e) => (e.preventDefault(), ask())} className="flex flex-col gap-3">
          <div>
            <h1 className="display text-[20px] font-semibold">Request access</h1>
            <p className="mt-1 text-[13px] text-muted">
              {notMember ? "You're signed in, but this email isn't on the trip yet." : "This email isn't on the trip yet."} Ask Cole &amp; Betty to let you in.
            </p>
          </div>
          <Input type="email" required placeholder="you@gmail.com" value={email} onChange={setEmail} />
          <Input placeholder="Your name" value={name} onChange={setName} />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything they should know? (optional)"
            rows={3}
            className="w-full resize-none rounded-lg border border-line bg-white px-3 py-2 text-[14px] outline-none placeholder:text-faint focus:border-ice focus:ring-2 focus:ring-ice-soft"
          />
          <Button pending={pending}>Send request</Button>
          {!notMember && (
            <button type="button" onClick={() => setStep("email")} className="flex items-center gap-1 text-[12px] text-muted hover:text-ink">
              <ArrowLeft size={12} /> Back
            </button>
          )}
        </form>
      )}

      {step === "requested" && (
        <div className="flex flex-col items-start gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-[#e3f8ee] text-[#0d7a4e]">
            <Check size={18} />
          </span>
          <h1 className="display text-[20px] font-semibold">Request sent</h1>
          <p className="text-[13px] text-muted">
            Once you&apos;re approved, come back here and sign in with <span className="font-medium text-ink">{email}</span>.
          </p>
        </div>
      )}

      {error && <p className="mt-3 text-[13px] text-ice-strong">{error}</p>}
    </div>
  );
}

function Input({ value, onChange, className = "", ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & { onChange: (v: string) => void }) {
  return (
    <input
      {...props}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-10 w-full rounded-lg border border-line bg-white px-3 text-[14px] outline-none placeholder:text-faint focus:border-ice focus:ring-2 focus:ring-ice-soft ${className}`}
    />
  );
}

function Button({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      disabled={pending}
      className="flex h-10 items-center justify-center gap-2 rounded-lg bg-ice-light font-medium text-ice-strong transition-colors hover:bg-ice-light-hover disabled:opacity-60"
    >
      {pending ? <Loader2 size={16} className="animate-spin" /> : <Mail size={15} className="opacity-80" />}
      {children}
    </button>
  );
}
