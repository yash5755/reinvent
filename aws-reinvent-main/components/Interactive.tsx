"use client";
import { useState } from "react";
import Photo from "./Photo";
import { BUILD_ITEMS, IMG, LEAD_ITEMS, TESTIMONIALS } from "@/lib/config";

export function TestimonialCarousel() {
  const [i, setI] = useState(0);
  const n = TESTIMONIALS.length;
  const t = TESTIMONIALS[i];
  return (
    <div>
      <blockquote className="max-w-4xl text-2xl font-medium leading-snug sm:text-3xl">“{t.quote}”</blockquote>
      <p className="mt-6 text-sm">{t.author}</p>
      <div className="mt-8 inline-flex items-center gap-4 rounded-full bg-white/10 px-4 py-3 text-sm">
        <button aria-label="Previous" onClick={() => setI((i - 1 + n) % n)}>‹</button>
        <span className="font-semibold">{i + 1} / {n}</span>
        <button aria-label="Next" onClick={() => setI((i + 1) % n)}>›</button>
      </div>
    </div>
  );
}

export function DayTabs() {
  const [tab, setTab] = useState<"build" | "lead">("build");
  const build = tab === "build";
  const items = build ? BUILD_ITEMS : LEAD_ITEMS;
  const accent = build ? "text-neon-300" : "text-gold-300";
  return (
    <div>
      {/* Sliding pill tabs */}
      <div role="tablist" className="relative grid max-w-2xl grid-cols-2 rounded-full border border-gold-400/40 bg-black/50 p-1 text-xs font-semibold backdrop-blur sm:text-sm">
        <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-gradient-to-r from-neon-500 to-gold-400 shadow-[0_0_20px_rgba(255,31,142,.55)] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${build ? "translate-x-0" : "translate-x-full"}`} />
        {([["build", "Build & implement"], ["lead", "Lead & strategize"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`relative z-10 rounded-full px-4 py-3 transition-colors duration-300 ${tab === k ? "text-black" : "text-slate-300 hover:text-white"}`}>{label}</button>
        ))}
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 key={tab} className="rise font-display text-4xl uppercase tracking-wide sm:text-5xl">
            For those who <span className={build ? "neon-pink" : "neon-gold"}>{build ? "build and implement" : "lead and strategize"}</span>
          </h3>
          <p key={tab + "p"} style={{ animationDelay: "80ms" }} className="rise mt-4 max-w-xl text-slate-200">
            {build
              ? "Your day moves fast. A new service launches, and you're immediately hands-on with it. You join a debate and solve the architecture problem you've been wrestling with for weeks. You sit down with the engineers who built the services you rely on and walk away with the answers you need to move forward."
              : "Your day is about direction. You hear where cloud and AI are heading, learn how others made the hard calls, and compare notes with peers facing the same decisions."}
          </p>
          <div key={tab + "g"} className="mt-8 grid gap-3 sm:grid-cols-2">
            {items.map(([h, b], i) => (
              <div key={h} style={{ animationDelay: `${150 + i * 70}ms` }}
                className="rise group rounded-xl border border-white/10 bg-panel/80 p-4 transition duration-300 hover:-translate-y-1 hover:border-gold-400/60 hover:shadow-[0_0_24px_rgba(255,199,46,.18)]">
                <div className="flex items-start gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current font-display text-lg ${accent}`}>{i + 1}</span>
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wider text-white">{h}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400 transition group-hover:text-slate-200">{b}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Photo with crossfade and neon frame */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-[4/5] transition-shadow duration-700 ${build ? "neon-box-pink" : "neon-box-gold"}`}>
            {([["build", IMG.dayBuild], ["lead", IMG.dayLead]] as const).map(([k, src]) => (
              <Photo key={k} src={src} alt={k === "build" ? "Builders working at a re:Invent session" : "Leaders at a re:Invent session"}
                className={`absolute inset-0 h-full w-full transition-all duration-[900ms] ease-out ${tab === k ? "scale-100 opacity-100" : "scale-110 opacity-0"}`} />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-ink/20" />
            <div className="absolute inset-0 bg-gradient-to-br from-neon-500/20 via-transparent to-gold-400/20 mix-blend-overlay" />
            <span className="absolute left-4 top-4 rounded-full bg-black/70 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-gold-300 backdrop-blur">{build ? "Builder mode" : "Leader mode"}</span>
            <p className="absolute inset-x-0 bottom-0 p-5 font-serif text-xl italic text-gold-100">{build ? "Hands on. Heads down. Shipping." : "Big picture. Better calls."}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
const INTERESTS = {
  "Getting hands-on": [
    ["Deploy, test, and build", "Workshops and builders' sessions where you can work alongside experts in live environments.", IMG.interest1],
    ["Ask the experts", "Small group conversations designed to get you answers. Find chalk talks and code talks where the people who build the services answer your questions.", IMG.interest2],
  ],
  "Learning the latest": [
    ["Keynote highlights", "Catch the biggest announcements together, as they happen.", IMG.interest1],
    ["Cloud and AI topics", "Generative AI, machine learning, serverless, security and developer productivity.", IMG.interest2],
  ],
  "Meeting people": [
    ["Builder community", "Meet students, developers and cloud practitioners from across Mysuru.", IMG.interest1],
    ["Stay connected", "Keep in touch with fellow attendees long after the event.", IMG.interest2],
  ],
} as const;

export function InterestPicker() {
  const keys = Object.keys(INTERESTS) as (keyof typeof INTERESTS)[];
  const [k, setK] = useState<keyof typeof INTERESTS>(keys[0]);
  return (
    <div>
      <h2 className="text-3xl font-semibold">
        I'm interested in{" "}
        <select value={k} onChange={(e) => setK(e.target.value as keyof typeof INTERESTS)}
          className="cursor-pointer rounded bg-transparent text-gold-400 underline decoration-gold-500 underline-offset-8 outline-none">
          {keys.map((x) => <option key={x} value={x} className="bg-ink text-white">{x}</option>)}
        </select>
      </h2>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {INTERESTS[k].map(([title, body, img]) => (
          <div key={title} className="flex overflow-hidden rounded-2xl bg-panel">
            <Photo src={img} alt={title} className="w-2/5 shrink-0" />
            <div className="p-5">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-300">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FooterAccordion({ items }: { items: { title: string; links: [string, string][] }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="border-t border-white/20">
      {items.map((s) => (
        <div key={s.title} className="border-b border-white/20">
          <button className="flex w-full items-center justify-between py-5 text-left font-semibold" onClick={() => setOpen(open === s.title ? null : s.title)}>
            {s.title}<span className="text-xl">{open === s.title ? "−" : "+"}</span>
          </button>
          {open === s.title && (
            <ul className="space-y-2 pb-5 text-sm text-slate-300">
              {s.links.map(([l, h]) => <li key={l}><a className="hover:underline" href={h}>{l}</a></li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
