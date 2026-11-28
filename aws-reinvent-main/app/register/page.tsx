"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import OtpLogin from "@/components/OtpLogin";
import { signOut, useSession } from "@/components/useSession";
import { api, ApiError, errMsg } from "@/lib/api";
import { EVENT } from "@/lib/config";

const DRAFT_KEY = "reinvent-mysuru-register-draft";
const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Working professional"];

type Form = {
  full_name: string; phone: string; city: string; college: string;
  year_of_study: string; branch: string; builder_id: string; linkedin_url: string; food_preference: "" | "Veg" | "Non-veg"; consent: boolean;
};
const EMPTY: Form = { full_name: "", phone: "", city: "Mysuru", college: "", year_of_study: "", branch: "", builder_id: "", linkedin_url: "", food_preference: "", consent: false };

// Same rule as the server: a LinkedIn profile link (linkedin.com/in/...), with or without https://.
const LINKEDIN = /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%.]{2,100}\/?([?#].*)?$/i;

const field = "w-full min-w-0 rounded-xl border bg-black/40 px-3.5 py-3 text-[16px] outline-none sm:px-4 sm:text-sm transition placeholder:text-slate-500 focus:border-gold-400 focus:shadow-[0_0_0_3px_rgba(255,199,46,.15)]";

/** Validation rules mirror the server (zod). */
function validate(f: Form): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  if (f.full_name.trim().length < 2) e.full_name = "Enter your full name.";
  if (f.phone.replace(/\D/g, "").slice(-10).length !== 10) e.phone = "Enter a 10-digit mobile number.";
  if (f.city.trim().length < 2) e.city = "Enter your city.";
  if (f.college.trim().length < 2) e.college = "Enter your college or organisation.";
  if (!f.year_of_study) e.year_of_study = "Choose your year.";
  if (f.branch.trim().length < 2) e.branch = "Enter your branch or department.";
  if (f.builder_id.trim().length < 3) e.builder_id = "Enter your AWS Builder ID.";
  if (!LINKEDIN.test(f.linkedin_url.trim())) e.linkedin_url = "Paste your LinkedIn profile link, e.g. linkedin.com/in/your-name";
  if (!f.food_preference) e.food_preference = "Choose Veg or Non-veg.";
  if (!f.consent) e.consent = "Please accept to continue.";
  return e;
}

function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const items = ["Verify email", "Your details", "Confirmed"];
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {items.map((label, i) => {
        const n = i + 1;
        const done = step > n, active = step === n;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-display text-lg transition-all duration-500 ${done ? "border-gold-400 bg-gold-400 text-black" : active ? "border-neon-500 bg-neon-600 text-white shadow-[0_0_16px_rgba(255,31,142,.7)]" : "border-white/20 text-slate-500"}`}>
              {done ? "✓" : n}
            </span>
            <span className={`hidden text-xs uppercase tracking-widest sm:block ${active ? "text-white" : "text-slate-500"}`}>{label}</span>
            {n < 3 && <span className="h-0.5 flex-1 overflow-hidden rounded bg-white/10"><span className={`block h-full bg-gradient-to-r from-neon-500 to-gold-400 transition-all duration-700 ${done ? "w-full" : "w-0"}`} /></span>}
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs text-neon-300" role="alert">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { session, loading } = useSession();
  const [open, setOpen] = useState(true);
  const [form, setForm] = useState<Form>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof Form, boolean>>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Restore an unfinished form after a refresh.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setForm({ ...EMPTY, ...JSON.parse(raw), consent: false });
    } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, consent: false })); } catch { /* ignore */ }
  }, [form]);

  // Already registered? Go to the status page. Also check whether registration is open.
  useEffect(() => {
    if (!session) return;
    api<{ application: unknown }>("/applications/me").then((r) => { if (r.application) router.replace("/status"); }).catch(() => {});
  }, [session, router]);
  useEffect(() => {
    api<{ applications_open: boolean }>("/settings").then((r) => { if (r.applications_open === false) setOpen(false); }).catch(() => {});
  }, []);

  const errors = useMemo(() => validate(form), [form]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const show = (k: keyof Form) => (touched[k] ? errors[k] : undefined);
  const cls = (k: keyof Form) => `${field} ${show(k) ? "border-neon-500" : "border-white/15"}`;
  const blur = (k: keyof Form) => () => setTouched((t) => ({ ...t, [k]: true }));
  const filled = (Object.keys(EMPTY) as (keyof Form)[]).filter((k) => !errors[k]).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session || busy) return;
    const allTouched = Object.fromEntries((Object.keys(EMPTY) as (keyof Form)[]).map((k) => [k, true]));
    setTouched(allTouched);
    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setBusy(true);
    try {
      await api("/applications", { method: "POST", body: { ...form, phone: form.phone.replace(/\D/g, "").slice(-10) } });
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setDone(true);
      toast.success("Registration submitted!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) { router.replace("/status"); return; }
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const step: 1 | 2 | 3 = done ? 3 : session ? 2 : 1;

  return (
    <>
      <SiteNav solid />
      <main className="relative mx-auto grid max-w-6xl gap-8 overflow-x-clip px-4 py-8 sm:px-5 sm:py-12 lg:grid-cols-5 lg:gap-10">
        <div className="pointer-events-none absolute left-0 top-20 hidden h-80 w-80 -translate-x-1/3 rounded-full bg-neon-500/10 blur-3xl lg:block" />
        <div className="pointer-events-none absolute right-0 top-60 hidden h-80 w-80 translate-x-1/3 rounded-full bg-gold-400/10 blur-3xl lg:block" />

        {/* LEFT: event info */}
        <aside className="relative order-2 min-w-0 space-y-6 lg:order-none lg:col-span-2">
          <div className="rise hidden lg:block" style={{ animationDelay: "50ms" }}>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neon-400">Free registration</p>
            <h1 className="mt-2 font-display text-4xl uppercase leading-none tracking-wide sm:text-5xl">Claim your <span className="neon-gold">seat</span></h1>
            <p className="mt-3 text-slate-300">{EVENT.tagline}</p>
          </div>

          <div className="rise ticket overflow-hidden rounded-2xl bg-gradient-to-br from-gold-300 via-gold-400 to-gold-500 text-black" style={{ animationDelay: "150ms" }}>
            <div className="flex items-center justify-between bg-black px-5 py-2.5">
              <span className="font-display text-lg tracking-widest text-gold-300">Boarding Pass</span>
              <span className="font-display text-lg text-neon-400">LAS → MYS</span>
            </div>
            <dl className="grid grid-cols-2 gap-4 px-5 py-5 text-sm">
              <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Date</dt><dd className="font-semibold">{EVENT.dateLabel}</dd></div>
              <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Fare</dt><dd className="font-semibold">Free</dd></div>
              <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Time (IST)</dt><dd className="whitespace-nowrap font-semibold">{EVENT.timeShort}</dd></div>
              <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Gate</dt><dd className="font-semibold"><a href={EVENT.mapsUrl} target="_blank" rel="noreferrer" className="underline decoration-black/40 underline-offset-2">{EVENT.venue}</a></dd></div>
            </dl>
          </div>

          <div className="rise rounded-2xl border border-gold-400/30 bg-panel p-5" style={{ animationDelay: "250ms" }}>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">Every participant gets</p>
            <p className="mt-2 font-display text-4xl leading-none text-sunset sm:text-5xl">$25 AWS credits</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm text-slate-300">
              {["Premium AWS pen", "PopSocket", "Sticker sheet", "Stickers", "More pens"].map((s) => (
                <li key={s} className="flex items-center gap-2"><span className="text-gold-400">♦</span>{s}</li>
              ))}
            </ul>
          </div>

          <ol className="rise space-y-3 text-sm" style={{ animationDelay: "350ms" }}>
            {[
              ["Register", "Verify your email with a 6-digit code and fill in your details."],
              ["Get confirmed", "We confirm seats in batches and email your QR pass."],
              ["Show your pass", "Scan the QR at the entrance and walk in."],
            ].map(([t, b], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neon-500 to-gold-400 text-xs font-bold text-black">{i + 1}</span>
                <span><b>{t}.</b> <span className="text-slate-400">{b}</span></span>
              </li>
            ))}
          </ol>
        </aside>

        {/* RIGHT */}
        <section className="relative order-1 min-w-0 lg:order-none lg:col-span-3">
          <div className="rise bulbs relative rounded-3xl border border-white/10 bg-panel/90 p-5 backdrop-blur sm:p-9" style={{ animationDelay: "100ms" }}>
            <div className="mb-5 lg:hidden">
              <p className="flex flex-wrap gap-x-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-neon-400">
                <span className="whitespace-nowrap">Free registration</span>
                <span className="whitespace-nowrap text-gold-300">{EVENT.dateShort}</span>
              </p>
              <h1 className="mt-1 font-display text-4xl uppercase leading-none tracking-wide">Claim your <span className="neon-gold">seat</span></h1>
            </div>
            <Stepper step={step} />
            <div className="mt-8">
              {!open ? (
                <div className="py-6 text-center">
                  <p className="font-display text-4xl uppercase">Registration closed</p>
                  <p className="mt-2 text-slate-400">Registration is currently closed. Please check back later or write to {EVENT.contactEmail}.</p>
                </div>
              ) : loading ? (
                <p className="text-slate-400">Loading...</p>
              ) : done ? (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-dashed border-gold-300 bg-neon-600 text-4xl shadow-[0_0_30px_rgba(255,31,142,.6)] animate-float">🎟️</div>
                  <h2 className="mt-5 font-display text-4xl uppercase tracking-wide">You're in the queue!</h2>
                  <p className="mx-auto mt-2 max-w-md text-slate-300">We sent a confirmation to <b className="text-gold-300">{session?.user.email}</b>. When your seat is confirmed you'll get your QR attendee pass by email.</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link href="/status" className="btn-shine rounded-full bg-gradient-to-r from-neon-500 to-gold-400 px-7 py-3 text-sm font-bold uppercase tracking-wider text-black">Check my status</Link>
                    <Link href="/" className="rounded-full border border-white/25 px-7 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-white/10">Back to home</Link>
                  </div>
                </div>
              ) : !session ? (
                <OtpLogin title="Step 1: Verify your email" onDone={() => toast.success("Email verified")} />
              ) : (
                <form onSubmit={submit} className="space-y-5" noValidate>
                  <div className="flex items-end justify-between gap-3">
                    <h2 className="min-w-0 font-display text-2xl uppercase tracking-wide sm:text-3xl">Step 2: Your details</h2>
                    <span className="shrink-0 text-xs text-slate-400">{filled}/10 done</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-white/10"><div className="h-full rounded bg-gradient-to-r from-neon-500 to-gold-400 transition-all duration-500" style={{ width: `${(filled / 10) * 100}%` }} /></div>

                  <Field label="Email" hint={<>Verified and locked. Not you? <button type="button" className="text-gold-300 underline" onClick={() => signOut()}>Use a different email</button></>}>
                    <div className="relative">
                      <input className={`${field} cursor-not-allowed select-none border-green-500/40 bg-green-500/5 pr-[6.5rem] text-slate-300`} value={session.user.email} readOnly disabled aria-readonly="true" tabIndex={-1} />
                      <span className="pointer-events-none absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-full bg-green-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-green-300">🔒 Verified</span>
                    </div>
                  </Field>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" error={show("full_name")}>
                      <input className={cls("full_name")} autoComplete="name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} onBlur={blur("full_name")} placeholder="As on your college ID" />
                    </Field>
                    <Field label="Phone / WhatsApp" error={show("phone")}>
                      <input className={cls("phone")} type="tel" inputMode="numeric" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} onBlur={blur("phone")} placeholder="10-digit number" />
                    </Field>
                    <Field label="City" error={show("city")}>
                      <input className={cls("city")} autoComplete="address-level2" value={form.city} onChange={(e) => set("city", e.target.value)} onBlur={blur("city")} />
                    </Field>
                    <Field label="College / organisation" error={show("college")}>
                      <input className={cls("college")} list="colleges" value={form.college} onChange={(e) => set("college", e.target.value)} onBlur={blur("college")} placeholder="e.g. VVCE, Mysuru" />
                      <datalist id="colleges"><option value="VVCE, Mysuru" /><option value="JSS Science and Technology University" /><option value="NIE, Mysuru" /><option value="SJCE, Mysuru" /></datalist>
                    </Field>
                    <Field label="Year of study" error={show("year_of_study")}>
                      <select className={cls("year_of_study")} value={form.year_of_study} onChange={(e) => set("year_of_study", e.target.value)} onBlur={blur("year_of_study")}>
                        <option value="">Select</option>
                        {YEARS.map((y) => <option key={y}>{y}</option>)}
                      </select>
                    </Field>
                    <Field label="Branch / department" error={show("branch")}>
                      <input className={cls("branch")} value={form.branch} onChange={(e) => set("branch", e.target.value)} onBlur={blur("branch")} placeholder="e.g. CSE, ISE, ECE" />
                    </Field>
                  </div>

                  <Field label="AWS Builder ID" error={show("builder_id")} hint={<>Don't have one? <a className="text-gold-300 underline" href={EVENT.builderIdSignupUrl} target="_blank" rel="noreferrer">Create it here (about 2 minutes)</a>, then come back. Your progress is saved.</>}>
                    <input className={cls("builder_id")} value={form.builder_id} onChange={(e) => set("builder_id", e.target.value)} onBlur={blur("builder_id")} placeholder="Your AWS Builder ID" />
                  </Field>

                  <Field label="LinkedIn profile" error={show("linkedin_url")} hint="Open your LinkedIn profile and copy the link from the address bar or Share > Copy link.">
                    <input className={cls("linkedin_url")} type="url" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false}
                      value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} onBlur={blur("linkedin_url")} placeholder="https://www.linkedin.com/in/your-name" />
                  </Field>

                  <Field label="Food preference" error={show("food_preference")}>
                    <div role="radiogroup" aria-label="Food preference" className="grid grid-cols-2 gap-3">
                      {([["Veg", "🥗", "border-green-500 bg-green-500/15 text-green-200"], ["Non-veg", "🍗", "border-red-500 bg-red-500/15 text-red-200"]] as const).map(([v, icon, on]) => (
                        <button key={v} type="button" role="radio" aria-checked={form.food_preference === v}
                          onClick={() => { set("food_preference", v); setTouched((t) => ({ ...t, food_preference: true })); }}
                          className={`flex min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-bold uppercase transition sm:gap-2 sm:px-4 sm:text-sm sm:tracking-wider ${form.food_preference === v ? on : "border-white/15 text-slate-300 hover:border-gold-400/50"}`}>
                          <span className="text-lg">{icon}</span>{v}
                        </button>
                      ))}
                    </div>
                  </Field>

                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm text-slate-300 transition ${show("consent") ? "border-neon-500" : "border-white/10 hover:border-gold-400/40"}`}>
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-[#ffc72e]" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
                    <span>I agree to share my details with the organisers ({EVENT.organiser}) and to receive event emails about my registration.</span>
                  </label>
                  {show("consent") && <p className="-mt-3 text-xs text-neon-300" role="alert">{errors.consent}</p>}

                  <button disabled={busy} className="btn-shine w-full rounded-xl bg-gradient-to-r from-neon-500 to-gold-400 px-4 py-4 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(255,31,142,.4)] transition hover:brightness-110 disabled:opacity-60">
                    {busy ? "Submitting..." : "Complete registration · Free"}
                  </button>
                  <p className="text-xs text-slate-500">Your details are used only for this event. Questions? {EVENT.contactEmail}</p>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
