"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import { signOut, useSession } from "./useSession";

const MENU: [string, string][] = [["About", "/#about"], ["Cities", "/#cities"], ["Entry", "/#pass"], ["FAQ", "/#faq"], ["My status", "/status"]];

export default function SiteNav({ solid = false }: { solid?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const { session } = useSession();
  const email = session?.user?.email ?? "";
  const role = session?.user?.role === "attendee" ? null : session?.user?.role ?? null;

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 40);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  async function logout() {
    await signOut();
    window.location.href = "/";
  }
  const bg = solid || scrolled ? "bg-[#07030d]/90 backdrop-blur-md border-b border-gold-400/30" : "bg-transparent";
  const item = "block px-4 py-2 text-slate-200 hover:bg-white/10";
  return (
    <header className={`${solid ? "sticky" : "fixed"} inset-x-0 top-0 z-50 transition-colors duration-300 ${bg}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
        <Link href="/" aria-label="re:Invent Mysuru home"><Logo /></Link>
        <nav className="flex items-center gap-2.5 text-sm sm:gap-6">
          <Link href="/#plan" className="hidden text-slate-200 hover:text-white lg:block">Plan your visit</Link>
          <Link href="/#cities" className="hidden text-slate-200 hover:text-white lg:block">The cities</Link>
          <div className="relative">
            <button onClick={() => { setMenu(!menu); setProfile(false); }} className="flex items-center gap-1 text-slate-200 hover:text-white" aria-expanded={menu}>
              Menu <span className={`text-xs transition ${menu ? "rotate-180" : ""}`}>▾</span>
            </button>
            {menu && (
              <div className="absolute right-0 mt-3 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14] py-2 shadow-2xl">
                {MENU.map(([l, h]) => <Link key={l} href={h} onClick={() => setMenu(false)} className={item}>{l}</Link>)}
              </div>
            )}
          </div>
          {session ? (
            <div className="relative">
              <button onClick={() => { setProfile(!profile); setMenu(false); }} aria-label="Profile" aria-expanded={profile}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 font-semibold uppercase text-white ring-1 ring-white/25 hover:ring-white/60">
                {email.charAt(0) || "?"}
              </button>
              {profile && (
                <div className="absolute right-0 mt-3 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14] py-2 shadow-2xl">
                  <div className="border-b border-white/10 px-4 pb-3 pt-1">
                    <p className="text-xs text-slate-400">Signed in as</p>
                    <p className="truncate text-sm text-white">{email}</p>
                    {role && <p className="mt-1 text-xs capitalize text-slate-400">Role: {role}</p>}
                  </div>
                  <Link href="/status" onClick={() => setProfile(false)} className={item}>My status</Link>
                  {role === "admin" && (
                    <>
                      <Link href="/admin" onClick={() => setProfile(false)} className={item}>Admin dashboard</Link>
                      <Link href="/admin?tab=review" onClick={() => setProfile(false)} className={item}>📝 Review Applications</Link>
                      <Link href="/admin?tab=scanner" onClick={() => setProfile(false)} className={item}>📷 QR Scanner</Link>
                      <Link href="/admin?tab=records" onClick={() => setProfile(false)} className={item}>📋 Scan Records</Link>
                    </>
                  )}
                  {role === "moderator" && (
                    <>
                      <Link href="/moderator" onClick={() => setProfile(false)} className={item}>Check-in console</Link>
                      <Link href="/moderator?tab=scanner" onClick={() => setProfile(false)} className={item}>📷 QR Scanner</Link>
                      <Link href="/moderator?tab=records" onClick={() => setProfile(false)} className={item}>📋 Scan Records</Link>
                    </>
                  )}
                  <button onClick={logout} className="block w-full px-4 py-2 text-left text-red-300 hover:bg-white/10">Log out</button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/status" className="hidden text-slate-200 hover:text-white sm:block">Log in</Link>
          )}
          <Link href="/register" className="whitespace-nowrap rounded-full bg-gradient-to-r from-neon-500 to-gold-400 px-3.5 py-2 text-xs font-bold text-black sm:px-5 sm:py-2.5 sm:text-sm shadow-[0_0_18px_rgba(255,31,142,.45)] transition hover:brightness-110"><span className="sm:hidden">Register</span><span className="hidden sm:inline">Register now</span></Link>
        </nav>
      </div>
    </header>
  );
}