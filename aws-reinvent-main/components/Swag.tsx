import Link from "next/link";
import Reveal from "./Reveal";
import Tilt from "./Tilt";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ICONS: Record<string, React.ReactElement> = {
  pen: (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <g {...stroke}><path d="M10 38 L34 14 L40 20 L16 44 L8 44 Z" /><path d="M30 18 L36 24" /><path d="M8 44 L10 38" /><path d="M34 14 L38 10 a3 3 0 0 1 4 0 l2 2 a3 3 0 0 1 0 4 L40 20" /></g>
    </svg>
  ),
  popsocket: (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <g {...stroke}><circle cx="24" cy="24" r="16" /><circle cx="24" cy="24" r="9" /><circle cx="24" cy="24" r="3" /></g>
    </svg>
  ),
  sheet: (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <g {...stroke}><rect x="6" y="6" width="36" height="36" rx="4" /><rect x="11" y="11" width="11" height="11" rx="3" /><circle cx="33" cy="16.5" r="5.5" /><path d="M11 33 l5.5 -8 l5.5 8 Z" /><path d="M28 28 h9 v9 h-9 Z" /></g>
    </svg>
  ),
  sticker: (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <g {...stroke}><path d="M24 5 l5.2 11 l12 1.6 l-8.8 8.4 l2.2 12 L24 32 l-10.6 6 l2.2 -12 L6.8 17.6 l12 -1.6 Z" /></g>
    </svg>
  ),
  pens: (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
      <g {...stroke}><path d="M8 40 L30 10" /><path d="M16 42 L36 14" /><path d="M24 44 L42 20" /><path d="M30 10 l3 -3 l3 3 l-3 3 Z" /></g>
    </svg>
  ),
};

const ITEMS = [
  ["pen", "Premium AWS pen", "A proper pen for notes during the keynote, and one you will keep using afterwards."],
  ["popsocket", "AWS PopSocket", "Grip your phone and carry a bit of AWS everywhere."],
  ["sheet", "Sticker sheet", "A full sheet of AWS stickers, ready for your laptop."],
  ["sticker", "Stickers", "Extra loose stickers to hand out to friends."],
  ["pens", "More pens", "A few extra AWS pens to share or stash."],
] as const;

export default function Swag() {
  return (
    <section id="swag" className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-24">
      <Reveal variant="blur">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neon-400">Every participant takes home</p>
        <h2 className="mt-3 font-display text-4xl uppercase tracking-wide sm:text-6xl">The <span className="neon-gold">jackpot</span> goodie bag</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-200"><strong className="text-gold-300">Registration is 100% free.</strong> Show up, build, and leave with premium swag and $25 in AWS credits.</p>
      </Reveal>

      <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
        {/* Headline prize: $25 AWS credits */}
        <Reveal className="lg:col-span-5" variant="zoom">
          <Tilt max={6} className="rounded-3xl">
            <div className="bulbs relative h-full overflow-hidden rounded-3xl bg-gradient-to-br from-gold-300 via-gold-400 to-gold-600 p-6 text-black sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border-[14px] border-dashed border-black/15 motion-safe:animate-[spin_30s_linear_infinite]" />
              <p className="relative text-xs font-bold uppercase tracking-[0.3em]">Main prize · for everyone</p>
              <p className="relative mt-4 font-display text-[7rem] leading-none sm:text-[9rem]">$25</p>
              <p className="relative -mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">AWS credits</p>
              <p className="relative mt-4 max-w-xs text-sm font-medium text-black/75">Put them towards your next build on AWS. Every participant gets them, no extra steps.</p>
              <Link href="/register" className="btn-shine relative mt-6 inline-block rounded-full bg-black px-7 py-3 text-sm font-bold uppercase tracking-wider text-gold-300 transition duration-300 hover:scale-105">Register free</Link>
            </div>
          </Tilt>
        </Reveal>

        {/* Physical swag */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {ITEMS.map(([icon, title, body], i) => (
            <Reveal key={title} delay={i * 90} className={i === ITEMS.length - 1 ? "sm:col-span-2" : ""}>
              <div className="group flex h-full items-center gap-5 rounded-2xl border border-gold-400/25 bg-panel p-4 transition sm:p-5 duration-300 hover:-translate-y-1 hover:border-gold-400/70 hover:shadow-[0_0_28px_rgba(255,199,46,.2)]">
                <span className="flex h-16 w-16 shrink-0 sm:h-20 sm:w-20 items-center justify-center rounded-full border-4 border-dashed border-gold-300/70 bg-neon-600/20 text-gold-300 transition duration-500 group-hover:rotate-12 group-hover:scale-110 group-hover:bg-neon-600/40">{ICONS[icon]}</span>
                <div>
                  <h3 className="font-display text-2xl uppercase tracking-wide sm:text-3xl">{title}</h3>
                  <p className="mt-1 text-sm text-slate-300">{body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
