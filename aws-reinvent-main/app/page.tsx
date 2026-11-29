import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import Logo from "@/components/Logo";
import Photo from "@/components/Photo";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import Countdown from "@/components/Countdown";
import HeroVideo from "@/components/HeroVideo";
import BackToTop from "@/components/BackToTop";
import Marquee from "@/components/Marquee";
import Skyline from "@/components/Skyline";
import ParallaxImage from "@/components/ParallaxImage";
import ScrollProgress from "@/components/ScrollProgress";
import Tilt from "@/components/Tilt";
import Swag from "@/components/Swag";
import { DayTabs, FooterAccordion, InterestPicker, TestimonialCarousel } from "@/components/Interactive";
import { CATALOG_URL, CITY_PHOTOS, EVENT, FAQS, IMG } from "@/lib/config";

const H2 = "font-display text-4xl uppercase leading-[1.05] tracking-wide sm:text-6xl";
const EYEBROW = "text-xs font-semibold uppercase tracking-[0.3em]";

const SUITS = [
  ["♠", "Watch", "Stream selected re:Invent content live together — a keynote or a highlight reel — as it happens in Las Vegas.", "text-sky-300"],
  ["♥", "Build", "Hands-on with AWS using credits provided for the build session. Work in teams on a real mini-project during the event.", "text-neon-400"],
  ["♦", "Connect", "Meet Mysuru builders you might not otherwise cross paths with. Swap ideas, questions and contact details.", "text-gold-300"],
  ["♣", "Celebrate", "Be part of re:Invent week from home, in good company.", "text-emerald-300"],
] as const;

export default function Home() {
  return (
    <main className="bg-ink">
      <ScrollProgress />
      <SiteNav />

      {/* HERO */}
      <section className="relative min-h-screen overflow-hidden">
        <HeroVideo />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/70 to-ink/40" />
        <div className="absolute inset-0 bg-[radial-gradient(700px_400px_at_85%_20%,rgba(255,31,142,.25),transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-24 sm:px-5 sm:pb-28 sm:pt-32 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p style={{ animationDelay: "100ms" }} className="rise mb-5 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-black/50 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-gold-200 backdrop-blur sm:px-4 sm:text-xs sm:tracking-[0.25em]">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-neon-500" /> <span className="whitespace-nowrap">Free registration · {EVENT.dateShort}</span>
            </p>
            <h1 style={{ animationDelay: "250ms" }} className="rise font-display text-[3.4rem] uppercase leading-[0.95] tracking-wide sm:text-8xl">
              <span className="block neon-pink animate-flicker">re:Invent</span>
              <span className="block font-serif text-2xl normal-case italic text-gold-200 sm:text-5xl">Watch &amp; Build Party</span>
              <span className="block neon-gold">Mysuru</span>
            </h1>
            <p style={{ animationDelay: "450ms" }} className="rise mt-5 max-w-xl text-base text-slate-200 sm:mt-6 sm:text-lg">
              Can't make it to Las Vegas? AWS re:Invent still happens there. We bring a piece of it here — watch selected sessions live, build hands-on with AWS, and connect with Mysuru's builder community.
            </p>
            <div style={{ animationDelay: "600ms" }} className="rise mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
              <Link href="/register" className="rounded-full bg-gradient-to-r from-neon-500 to-gold-400 btn-shine px-8 py-3.5 text-center text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_24px_rgba(255,31,142,.5)] transition duration-300 hover:scale-105 hover:shadow-[0_0_36px_rgba(255,31,142,.8)]">Reserve your seat</Link>
              <a href={CATALOG_URL} target="_blank" rel="noreferrer" className="rounded-full border border-gold-300/70 px-8 py-3.5 text-center text-sm font-semibold uppercase tracking-wider text-gold-100 transition hover:bg-gold-400/10">Browse event catalog</a>
            </div>
            <Countdown iso={EVENT.startISO} />
          </div>

          {/* Boarding pass: Las Vegas -> Mysuru */}
          <div className="lg:col-span-5">
            <div style={{ animationDelay: "500ms" }} className="rise mx-auto max-w-md"><div className="animate-float">
              <div className="ticket overflow-hidden rounded-2xl bg-gradient-to-br from-gold-300 via-gold-400 to-gold-500 text-black shadow-2xl">
                <div className="flex items-center justify-between gap-3 bg-black px-4 py-3 sm:px-6">
                  <Logo />
                  <span className="font-display text-base tracking-widest text-gold-300 sm:text-xl">Watch &amp; Build</span>
                </div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-5 sm:px-6 sm:pt-6">
                  <div><p className="font-display text-4xl leading-none sm:text-5xl">LAS</p><p className="text-xs font-semibold uppercase">Las Vegas, NV</p></div>
                  <span className="text-3xl">✈</span>
                  <div><p className="font-display text-4xl leading-none sm:text-5xl">MYS</p><p className="text-xs font-semibold uppercase">Mysuru, KA</p></div>
                </div>
                <div className="mt-5 border-t-2 border-dashed border-black/40 px-4 py-5 sm:px-6">
                  <dl className="grid grid-cols-2 gap-4 text-sm">
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Date</dt><dd className="font-semibold">{EVENT.dateLabel}</dd></div>
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Fare</dt><dd className="font-semibold">Free entry</dd></div>
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Gate</dt><dd className="font-semibold"><a href={EVENT.mapsUrl} target="_blank" rel="noreferrer" className="underline decoration-black/40 underline-offset-2 hover:decoration-black">{EVENT.venue}</a></dd></div>
                    <div><dt className="text-[10px] font-bold uppercase tracking-widest opacity-70">Boarding (IST)</dt><dd className="whitespace-nowrap font-semibold">{EVENT.timeShort}</dd></div>
                  </dl>
                  <div className="mt-5 h-10 w-full bg-[repeating-linear-gradient(90deg,#000_0_2px,transparent_2px_5px,#000_5px_6px,transparent_6px_10px)] opacity-80" aria-hidden="true" />
                </div>
              </div>
            </div></div>
          </div>
        </div>
      </section>

      <Marquee items={["re:Invent Watch & Build Party", "Mysuru", EVENT.dateLabel, "Free registration", "Watch · Build · Connect", "Limited seats"]} />

      {/* THREE CITIES */}
      <section id="cities" className="relative mx-auto max-w-6xl px-4 py-16 sm:px-5 sm:py-24">
        <Reveal variant="blur">
          <p className={`${EYEBROW} text-neon-400`}>One night, three cities</p>
          <h2 className={`${H2} mt-3`}>From the Strip to the Palace City</h2>
          <p className="mt-3 max-w-2xl text-slate-300">re:Invent takes place in Las Vegas. This is a local Watch &amp; Build Party, where we stream selected sessions and run our own hands-on build session together.</p>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {([
            ["Las Vegas", "The main stage", "re:Invent takes place in Las Vegas. The biggest cloud and AI announcements happen there, and we stream selected sessions live for you.", CITY_PHOTOS.vegas, "neon-box-pink", "neon-pink"],
            ["New York", "Builder spirit", "New York hustle: focused, fast and builder-first. We channel that energy into our hands-on build challenge during the event.", CITY_PHOTOS.nyc, "neon-box-gold", "neon-gold"],
            ["Mysuru", "Our city", "The City of Palaces plays host. Local builders, one room, great company.", CITY_PHOTOS.mysuru, "shadow-[0_0_0_1px_rgba(34,211,238,.5),0_0_22px_rgba(34,211,238,.3)]", "neon-cyan"],
          ] as const).map(([city, tag, body, photos, box, glow], i) => (
            <Reveal key={city} delay={i * 130} variant="zoom">
              <Tilt className={`group overflow-hidden rounded-2xl ${box}`}>
                <div className="relative h-[22rem] overflow-hidden rounded-2xl bg-panel sm:h-[26rem]">
                  {photos.map((ph, k) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={ph.src} src={ph.src} alt={ph.alt} loading="lazy" decoding="async" style={{ objectPosition: ph.position }}
                      className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1200ms] ease-out ${k === 0 ? "scale-105 group-hover:scale-125 group-hover:opacity-0" : "scale-110 opacity-0 group-hover:scale-100 group-hover:opacity-100"}`} />
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <p className="text-[11px] uppercase tracking-[0.3em] text-slate-300">{tag}</p>
                    <h3 className={`mt-1 font-display text-5xl uppercase tracking-wide ${glow}`}>{city}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-200">{body}</p>
                  </div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
        <Reveal><Skyline className="mt-12 h-40 w-full sm:h-56" /></Reveal>
      </section>

      {/* POSTCARD REEL */}
      <section aria-label="Photos of Las Vegas, New York and Mysuru" className="reel-wrap overflow-hidden pb-16 sm:pb-24">
        <div className="reel flex w-max gap-5 px-2.5">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 gap-5" aria-hidden={dup === 1}>
              {[...CITY_PHOTOS.vegas, ...CITY_PHOTOS.nyc, ...CITY_PHOTOS.mysuru].map((ph) => (
                <figure key={ph.src} className="group relative h-44 w-64 shrink-0 overflow-hidden rounded-xl ring-1 ring-gold-400/30 sm:h-64 sm:w-96">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.src} alt={dup === 0 ? ph.alt : ""} loading="lazy" decoding="async" style={{ objectPosition: ph.position }} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3 text-xs text-slate-200 opacity-0 transition duration-500 group-hover:opacity-100">{ph.alt}</figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </section>
      {/* WATCH / BUILD / CONNECT / CELEBRATE */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal>
          <p className={`${EYEBROW} text-gold-300`}>What happens at the party</p>
          <h2 className={`${H2} mt-3`}>Watch · Build · Connect</h2>
          <p className="mt-3 max-w-2xl text-slate-300">This is <strong className="text-white">not</strong> a re:Invent replacement. It is a local community party running during re:Invent week. We watch selected sessions together and run our own hands-on build session.</p>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SUITS.map(([suit, title, body, color], i) => (
            <Reveal key={title} delay={i * 80}>
              <div className="group relative h-full rounded-2xl border border-white/15 bg-gradient-to-b from-[#fffdf5] to-[#efe6d2] p-6 text-black shadow-xl transition duration-300 hover:-translate-y-2 hover:rotate-1">
                <span className={`absolute left-4 top-3 text-3xl ${color} drop-shadow`}>{suit}</span>
                <span className={`absolute bottom-3 right-4 rotate-180 text-3xl ${color} drop-shadow`}>{suit}</span>
                <h3 className="mt-10 font-display text-4xl uppercase tracking-wide">{title}</h3>
                <p className="mt-2 pb-8 text-sm text-black/70">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Swag />

      {/* THE LATEST */}
      <section id="plan" className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal><h2 className={H2}>Your table is waiting</h2></Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            ["Registration", IMG.card1, "Save your seat", "Registration is open. Reserve your spot and get ready to join us.", "/register"],
            ["Community", IMG.card2, "Meet the community", "Connect with students, developers and cloud enthusiasts, and stay in touch long after the event.", "/#about"],
            ["Cities", IMG.card3, "Tour the three cities", "From the Las Vegas Strip to the New York skyline to the Mysuru Palace, see where this party draws its spirit.", "/#cities"],
          ].map(([tag, img, title, body, href], i) => (
            <Reveal key={title} delay={i * 100}>
              <Link href={href} className="group block h-full overflow-hidden rounded-2xl bg-panel ring-1 ring-gold-400/20 transition duration-300 hover:-translate-y-1 hover:ring-gold-400/70 hover:shadow-[0_0_28px_rgba(255,199,46,.25)]">
                <div className="relative overflow-hidden">
                  <Photo src={img} alt={title} className="h-52 w-full transition duration-700 group-hover:scale-105" />
                  <span className="absolute left-4 top-4 rounded-full bg-black/80 px-3 py-1 text-[11px] uppercase tracking-widest text-gold-300">{tag}</span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-3xl uppercase tracking-wide">{title}</h3>
                  <p className="mt-2 text-sm text-slate-300">{body}</p>
                  <span className="mt-5 block text-xl text-gold-300 transition group-hover:translate-x-1">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* WHY THIS WEEK MATTERS */}
      <section id="about" className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 sm:px-5 sm:pb-24 lg:grid-cols-2">
        <Reveal variant="left">
          <div className="relative overflow-hidden rounded-2xl ring-2 ring-gold-400/50">
            <a href="https://youtu.be/1BJO_jmXDFQ" target="_blank" rel="noopener noreferrer" className="group relative block aspect-video w-full"><img src="https://img.youtube.com/vi/1BJO_jmXDFQ/hqdefault.jpg" alt="re:Invent highlights" className="h-full w-full object-cover" /><span className="absolute bottom-4 left-4 flex h-12 w-12 items-center justify-center rounded-full bg-neon-500 text-white shadow-[0_0_20px_rgba(255,31,142,.8)] transition group-hover:scale-110">▶</span></a>
          </div>
        </Reveal>
        <Reveal delay={120} variant="right">
          <p className={`${EYEBROW} text-neon-400`}>{EVENT.weekLabel}</p>
          <h2 className={`${H2} mt-3`}>What is a Watch &amp; Build Party?</h2>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-200">
            <p>AWS re:Invent itself happens in Las Vegas. A Watch &amp; Build Party is an official local community event that runs <strong className="text-white">during re:Invent week</strong>, organised by community leaders and supported by AWS.</p>
            <p>We stream selected re:Invent sessions — a keynote, an announcement or a recap — so you can follow the week live. We also run our own hands-on build session, where you team up and work with AWS.</p>
            <p>This party is run by the AWS Student Builder Group, VVCE. Everyone is welcome: students, working professionals and anyone curious about cloud and AI.</p>
          </div>
        </Reveal>
      </section>

      {/* SESSIONS AND TOPICS */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 sm:px-5 sm:pb-24 lg:grid-cols-2">
        <Reveal><h2 className={H2}>Get a look at this year's sessions and topics</h2></Reveal>
        <Reveal delay={120}>
          <p className="text-sm leading-relaxed text-slate-200">Over 1,200 sessions are now live across AI, security, migration, developer productivity, and more. Start favoriting the ones you don't want to miss. New sessions are added continuously.</p>
          <p className="mt-6"><a className="text-sky-300 underline underline-offset-4" href={CATALOG_URL} target="_blank" rel="noreferrer">Browse event catalog</a></p>
        </Reveal>
      </section>

      {/* BY THE NUMBERS */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal><h2 className={H2}>re:Invent by the numbers</h2></Reveal>
        <div className="mt-10 grid items-center gap-8 lg:grid-cols-2">
          <Reveal>
            <div className="rounded-3xl border border-gold-400/40 bg-black/60 p-6 neon-box-gold sm:p-8">
              <p className="font-display text-7xl leading-none text-sunset sm:text-9xl"><CountUp to={94} suffix="%" /></p>
              <p className="mt-4 text-2xl font-medium">of attendees recommend re:Invent to a colleague</p>
            </div>
          </Reveal>
          <Reveal delay={120} className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-panel p-6">
              <p className="font-display text-6xl text-sunset">1,000s</p>
              <p className="mt-1 text-xl font-medium">of opportunities to connect with AWS experts in small groups</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-panel p-6">
              <p className="font-display text-6xl text-sunset"><CountUp to={70} suffix="%" /></p>
              <p className="mt-1 text-xl font-medium">of sessions are interactive</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* TESTIMONIAL */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24"><Reveal><TestimonialCarousel /></Reveal></section>

      {/* A DAY AT RE:INVENT */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal>
          <h2 className={H2}>A day at re:Invent</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg text-slate-200">Five days, 2,200+ sessions, and countless opportunities to build your network. Here's what a single day looks like.</p>
          <DayTabs />
        </Reveal>
      </section>

      {/* PALACE BANNER */}
      <section className="relative mb-16 h-[30rem] sm:mb-24 overflow-hidden sm:h-[44rem]">
        <ParallaxImage src={CITY_PHOTOS.mysuru[1].src} alt={CITY_PHOTOS.mysuru[1].alt} className="absolute inset-0" position="50% 62%" speed={0.12} scale={1.06} imgClassName="brightness-[1.35] saturate-[1.25] contrast-[1.05]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(800px_380px_at_50%_70%,rgba(255,170,40,.28),transparent_70%)] mix-blend-screen" />
        {/* twinkling lights */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {Array.from({ length: 36 }).map((_, i) => (
            <span key={i} className="twinkle absolute rounded-full bg-gold-200 shadow-[0_0_8px_2px_rgba(255,199,46,.8)]"
              style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 62}%`, width: 2 + (i % 3), height: 2 + (i % 3), animationDelay: `${(i % 9) * 0.35}s`, animationDuration: `${2.4 + (i % 5) * 0.5}s` }} />
          ))}
        </div>
        <div className="relative flex h-full flex-col items-center px-5 pt-14 text-center sm:pt-20">
          <Reveal variant="blur">
            <p className="inline-block rounded-full border border-gold-400/50 bg-black/50 px-4 py-1.5 text-xs uppercase tracking-[0.3em] text-gold-200 backdrop-blur">{EVENT.dateLabel} · {EVENT.city}</p>
            <h2 className="mt-5 font-display text-6xl uppercase leading-[0.95] tracking-wide sm:text-8xl"><span className="block font-serif text-2xl normal-case italic text-gold-200 sm:text-4xl">Watch &amp; Build Party</span><span className="neon-gold">Mysuru</span></h2>
          </Reveal>
          <div className="mt-auto pb-10">
            <Reveal delay={200}>
              <Link href="/register" className="btn-shine inline-block rounded-full bg-gradient-to-r from-neon-500 to-gold-400 px-9 py-4 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_30px_rgba(255,31,142,.6)] transition duration-300 hover:scale-105">Reserve your seat · Free</Link>
            </Reveal>
          </div>
        </div>
      </section>
      {/* WHAT YOU BRING BACK */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-neon-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-gold-400/10 blur-3xl" />
        <Reveal variant="blur">
          <p className={`${EYEBROW} text-neon-400`}>Cash out</p>
          <h2 className={`${H2} mt-3`}>What you <span className="text-sunset">bring back</span></h2>
          <p className="mt-3 text-lg text-slate-200">Your experience is designed for you. Here's your winnings.</p>
        </Reveal>
        <div className="relative mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [IMG.bring1, "New skills", "New skills you've already used to build something or applied in a working session"],
            [IMG.bring2, "Proven approaches", "Tested approaches and vetted best practices ready to put to work the week you return"],
            [IMG.bring3, "Expert contacts", "Relationships with AWS experts and cross-industry peers you can call when you're stuck"],
            [IMG.bring4, "Clear direction", "A clear view of what's changing across cloud and AI and what it means for your next move"],
          ].map(([img, head, text], i) => (
            <Reveal key={i} delay={i * 110} variant="zoom">
              <Tilt className="rounded-2xl">
                <div className="group relative h-full overflow-hidden rounded-2xl border border-gold-400/25 bg-gradient-to-b from-panel to-black transition duration-300 hover:border-gold-400/70 hover:shadow-[0_0_30px_rgba(255,199,46,.22)]">
                  <div className="relative h-44 overflow-hidden">
                    <Photo src={img} alt="" className="h-full w-full transition duration-[900ms] ease-out group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-br from-neon-500/25 to-gold-400/15 mix-blend-overlay" />
                  </div>
                  <span className="absolute left-5 top-[9.5rem] flex h-12 w-12 items-center justify-center rounded-full border-4 border-dashed border-gold-200 bg-neon-600 font-display text-2xl shadow-[0_0_18px_rgba(255,31,142,.7)] transition duration-500 group-hover:rotate-[360deg]">{i + 1}</span>
                  <div className="px-5 pb-6 pt-9">
                    <h3 className="font-display text-3xl uppercase tracking-wide neon-gold">{head}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
                  </div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>
      {/* INTERESTED IN */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24"><Reveal><InterestPicker /></Reveal></section>

      {/* GOLDEN TICKET */}
      <section id="pass" className="mx-auto max-w-6xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal>
          <div className="bulbs relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1a0620] via-[#10081a] to-[#2a0f08] p-6 sm:p-14">
            <div className="pointer-events-none absolute -right-6 -top-6 hidden h-56 w-56 rotate-12 rounded-full border-[10px] border-dashed border-gold-400/40 md:block" />
            <div className="pointer-events-none absolute -right-2 top-10 hidden rotate-12 font-display text-8xl text-gold-400/30 md:block">FREE</div>
            <div className="relative max-w-2xl">
              <p className={`${EYEBROW} text-gold-300`}>Free for builders</p>
              <h2 className={`${H2} mt-3`}>Free entry. <span className="text-sunset">Your seat.</span></h2>
              <p className="mt-3 text-slate-300">Watch re:Invent live, run a hands-on build, and connect with the Mysuru builder community. Pre-registration only, no on-site sign-up.</p>
              <Link href="/register" className="mt-6 inline-block rounded-xl bg-gradient-to-r from-neon-500 to-gold-400 px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-black transition hover:scale-105">Register for free</Link>
              <div className="mt-8 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                {[["Free Registration", "Open to everyone"], ["Hands-on Build", "AWS Credits power the session"], ["Premium Swag", "Pen, PopSocket, stickers"], ["Limited Seats", "Register early"]].map(([t, s]) => (
                  <div key={t} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-4 transition hover:border-gold-400/60">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-white/80 bg-neon-600 text-sm">♦</span>
                    <div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-slate-400">{s}</p></div>
                  </div>
                ))}
              </div>
              <pre className="mt-6 max-w-xl overflow-x-auto rounded-xl border border-white/10 bg-black/50 p-5 text-sm leading-relaxed"><span className="text-gold-400">if</span> ready_to_build:{"\n"}    learn(); build(); connect(){"\n\n"}<span className="text-gold-400">else</span>:{"\n"}    print("see you there anyway")</pre>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-16 sm:px-5 sm:pb-16 sm:pb-24">
        <Reveal><h2 className={H2}>FAQ</h2></Reveal>
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-xl bg-panel p-5 ring-1 ring-white/10 transition open:ring-gold-400/50">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{f.q}<span className="text-xl text-gold-300 transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm text-slate-300">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CLOSING */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 lg:grid-cols-2">
        <Reveal>
          <h2 className="font-display text-4xl uppercase leading-[1.02] tracking-wide sm:text-7xl">Watch together. Build together. <span className="neon-pink">Mysuru.</span></h2>
          <p className="mt-6 text-slate-200">{EVENT.dateLabel} · {EVENT.timeLabel}</p>
          <p className="mt-1 text-slate-200">
            📍 <a href={EVENT.mapsUrl} target="_blank" rel="noreferrer" className="font-semibold text-gold-300 underline underline-offset-4">{EVENT.venue}</a>
          </p>
        </Reveal>
        <Reveal delay={120}><Photo src={IMG.closing} alt="Event venue" className="h-72 w-full rounded-2xl ring-2 ring-gold-400/40" /></Reveal>
      </section>

      <Skyline className="h-32 w-full sm:h-44" />

      <div className="mx-auto max-w-6xl px-5 pb-12 pt-8">
        <FooterAccordion items={[
          { title: "About AWS", links: [["AWS re:Invent", EVENT.officialReinventUrl]] },
          { title: "Resources", links: [["Create an AWS Builder ID", EVENT.builderIdSignupUrl], ["Session catalog", CATALOG_URL]] },
          { title: "Help", links: [["Contact the organisers", `mailto:${EVENT.contactEmail}`], ["My registration status", "/status"]] },
        ]} />
      </div>
      <Marquee items={["Watch · Build · Connect", "Mysuru", EVENT.dateLabel, "Free registration", "What happens in Vegas streams to Mysuru", "See you on " + EVENT.dateLabel]} />
      <SiteFooter />
      <BackToTop />
    </main>
  );
}
