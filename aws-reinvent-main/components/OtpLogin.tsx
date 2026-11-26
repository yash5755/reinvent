"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { refreshSession } from "./useSession";

const input = "w-full min-w-0 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[16px] outline-none sm:text-sm transition focus:border-gold-400 focus:shadow-[0_0_0_3px_rgba(255,199,46,.15)]";
const btn = "btn-shine w-full rounded-xl bg-gradient-to-r from-neon-500 to-gold-400 px-4 py-3 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(255,31,142,.35)] transition hover:brightness-110 disabled:opacity-50";

export default function OtpLogin({ onDone, title = "Verify your email" }: { onDone: () => void; title?: string }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);
  useEffect(() => { if (sent) codeRef.current?.focus(); }, [sent]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || (sent && wait > 0)) return;
    setBusy(true);
    try {
      const r = await api<{ resendAfter?: number; devOtp?: string }>("/auth/send-otp", { method: "POST", body: { email: email.trim().toLowerCase() } });
      setSent(true);
      setCode("");
      setWait(r.resendAfter ?? 60);
      setDevOtp(r.devOtp ?? null);
      toast.success("Code sent. Check your inbox (and spam folder).");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(value = code) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    try {
      await api("/auth/verify-otp", { method: "POST", body: { email: email.trim().toLowerCase(), otp: value } });
      await refreshSession();
      toast.success("Email verified!");
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
      setCode("");
      codeRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  function onCode(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6) verify(digits); // auto-submit when the 6th digit is typed or pasted
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl uppercase tracking-wide sm:text-3xl">{title}</h2>
      {!sent ? (
        <form onSubmit={send} className="space-y-3">
          <label className="block text-xs uppercase tracking-widest text-slate-400">Email address</label>
          <input className={input} type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className={btn} disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
          <p className="text-xs text-slate-500">We email a 6-digit code. No password needed.</p>
        </form>
      ) : (
        <div className="space-y-3">
          <p className="break-words text-sm text-slate-300">Enter the 6-digit code sent to <b className="break-all text-gold-300">{email}</b></p>
          <input ref={codeRef} className={`${input} text-center font-display text-3xl tracking-[0.35em] sm:tracking-[0.5em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="······" value={code} onChange={(e) => onCode(e.target.value)} />
          {devOtp && <p className="rounded-lg border border-dashed border-gold-400/50 bg-gold-400/10 p-2 text-center text-xs text-gold-200">Dev mode (no email configured): your code is <b>{devOtp}</b></p>}
          <button type="button" className={btn} disabled={busy || code.length !== 6} onClick={() => verify()}>{busy ? "Verifying..." : "Verify"}</button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <button type="button" className="underline hover:text-white" onClick={() => { setSent(false); setCode(""); }}>Use a different email</button>
            <button type="button" className="underline hover:text-white disabled:no-underline disabled:opacity-50" disabled={wait > 0 || busy} onClick={() => send()}>{wait > 0 ? `Resend in ${wait}s` : "Resend code"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
