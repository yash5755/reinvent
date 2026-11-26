"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import OtpLogin from "@/components/OtpLogin";
import CheckInConsole from "@/components/CheckInConsole";
import { useSession } from "@/components/useSession";

type Tab = "scanner" | "records";

/** Moderators only do check-in. Approving and rejecting is done by the admin. */
export default function ModeratorPage() {
  const { session, loading } = useSession();
  const [tab, setTab] = useState<Tab>("scanner");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "scanner" || t === "records") setTab(t);
  }, []);

  function switchTab(t: Tab) {
    setTab(t);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", t);
      window.history.replaceState({}, "", url.toString());
    } catch { /* ignore */ }
  }

  const role = session?.user.role;
  const allowed = role === "moderator" || role === "admin";
  const tabBtn = (t: Tab, label: string) => (
    <button type="button" onClick={() => switchTab(t)}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t ? "bg-accent text-black shadow" : "bg-panel text-slate-300 hover:bg-white/10"}`}>
      {label}
    </button>
  );

  return (
    <>
      <SiteNav solid />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-10">
        {loading ? <p className="text-slate-400">Loading...</p>
          : !session ? <div className="max-w-sm rounded-2xl border border-line bg-panel p-6"><OtpLogin title="Staff sign in" onDone={() => {}} /></div>
          : !allowed ? <p className="text-slate-400">404 – This page could not be found.</p>
          : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold">Check-in console</h1>
                  <p className="text-xs text-slate-400">Scan attendee QR passes at the check-in point the admin has opened.</p>
                </div>
                {role === "admin" && <Link href="/admin" className="rounded-lg border border-line px-4 py-2 text-sm hover:bg-white/5">Admin dashboard</Link>}
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-b border-line pb-3">
                {tabBtn("scanner", "📷 QR Scanner")}
                {tabBtn("records", "📋 Scan Records")}
              </div>
              <div className="mt-6">
                <CheckInConsole mode={tab} staffEmail={session.user.email} onGoToScanner={() => switchTab("scanner")} />
              </div>
            </>
          )}
      </main>
    </>
  );
}
