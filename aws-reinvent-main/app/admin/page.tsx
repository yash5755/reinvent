"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import SiteNav from "@/components/SiteNav";
import OtpLogin from "@/components/OtpLogin";
import { useSession } from "@/components/useSession";
import { api, errMsg, ApiError } from "@/lib/api";
import CheckInConsole from "@/components/CheckInConsole";
import CheckpointManager from "@/components/CheckpointManager";
import BulkEmailComposer from "@/components/BulkEmailComposer";
import CreditsReviewPanel from "@/components/CreditsReviewPanel";
import { signOut } from "@/components/useSession";

type Row = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  college: string | null;
  year_of_study: string | null;
  branch: string | null;
  builder_id: string;
  food_preference?: string | null;
  linkedin_url?: string | null;
  consent: boolean | null;
  status: string;
  submitted_at: string;
  attendee_id?: string | null;
  checked_in_at?: string | null;
};
type Mod = { user_id: string; email: string; added_at: string };

function group(rows: Row[], key: "college" | "city" | "year_of_study" | "branch" | "food_preference"): [string, number][] {
  const m = new Map<string, number>();
  rows.forEach((r) => {
    const k = (r[key] ?? "").toString().trim() || "Not given";
    m.set(k, (m.get(k) ?? 0) + 1);
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
}

function perDay(rows: Row[]): [string, number][] {
  const m = new Map<string, number>();
  rows.forEach((r) => {
    const d = new Date(r.submitted_at).toLocaleDateString("en-CA");
    m.set(d, (m.get(d) ?? 0) + 1);
  });
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-14);
}

function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map(([, n]) => n));
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {data.length === 0 ? <p className="text-sm text-slate-400">No data yet.</p> : (
        <ul className="space-y-2">
          {data.map(([k, n]) => (
            <li key={k} className="text-sm">
              <div className="flex justify-between"><span className="truncate pr-2">{k}</span><span className="text-slate-400">{n}</span></div>
              <div className="mt-1 h-2 rounded bg-white/10"><div className="h-2 rounded bg-accent" style={{ width: `${(n / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminPage() {
  const { session, loading } = useSession();
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<"overview" | "review" | "scanner" | "records" | "email" | "credits">("overview");
  const [rejectBusy, setRejectBusy] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [mods, setMods] = useState<Mod[]>([]);
  const [modEmail, setModEmail] = useState("");
  const [settings, setSettings] = useState<{ applications_open: boolean; whatsapp_group_url: string } | null>(null);
  const [waDraft, setWaDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [previewPass, setPreviewPass] = useState<Row | null>(null);
  const [profile, setProfile] = useState<Row | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  // Sync tab with URL search parameter if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "scanner" || tab === "records" || tab === "overview" || tab === "review" || tab === "email" || tab === "credits") {
      setActiveTab(tab);
    }
  }, []);

  function switchTab(t: "overview" | "review" | "scanner" | "records" | "email" | "credits") {
    setActiveTab(t);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", t);
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore if URL modification fails in test environments
    }
  }

  const loadMods = useCallback(async () => {
    try {
      const r = await api<{ moderators: Mod[] }>("/admin/moderators");
      setMods(r.moderators ?? []);
    } catch (e) { toast.error(errMsg(e)); }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const r = await api<{ applications_open: boolean; whatsapp_group_url: string }>("/admin/settings");
      setSettings(r);
      setWaDraft(r.whatsapp_group_url ?? "");
    } catch (e) { toast.error(errMsg(e)); }
  }, []);

  const loadRows = useCallback(async () => {
    try {
      const r = await api<{ applications: Row[] }>("/staff/applications");
      setRows(r.applications ?? []);
    } catch (e) { toast.error(errMsg(e)); }
  }, []);

  async function decide(id: string, decision: "accepted" | "rejected") {
    if (decidingId) return;
    setDecidingId(id);
    try {
      await api(`/staff/applications/${id}/review`, { method: "POST", body: { status: decision } });
      toast.success(decision === "accepted" ? "Approved. Pass generated and confirmation email sent." : "Rejected. Applicant notified by email.");
      await loadRows();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unexpected error during review";
      console.error("[Admin] Unexpected error:", err);
      toast.error(msg, { duration: 7000 });
    } finally {
      setDecidingId(null);
    }
  }

  async function removeApplication(r: Row) {
    if (decidingId) return;
    const ok = confirm(`Delete the registration of ${r.full_name} (${r.email})?\n\nThis removes their details, attendee pass and check-ins. They can register again. This cannot be undone.`);
    if (!ok) return;
    setDecidingId(r.id);
    try {
      await api(`/staff/applications/${r.id}`, { method: "DELETE" });
      toast.success(`Deleted ${r.full_name}'s registration`);
      await loadRows();
    } catch (err) { toast.error(errMsg(err)); }
    finally { setDecidingId(null); }
  }

  async function generatePass(appId: string) {
    try {
      const r = await api<{ attendee_id: string }>(`/staff/applications/${appId}/pass`, { method: "POST" });
      toast.success(`Pass generated: ${r.attendee_id}`);
      loadRows();
    } catch (e) { toast.error(errMsg(e)); }
  }

  useEffect(() => {
    if (!session) {
      setRole(null);
      return;
    }
    // The role comes with the session (the server re-checks it on every request).
    const userRole = session.user.role;
    setRole(userRole);
    if (userRole === "admin") {
      loadRows();
      loadMods();
      loadSettings();
    }
  }, [session, loadMods, loadRows, loadSettings]);

  // Auto-logout when the server says the admin session has expired.
  async function guardedApi<T = unknown>(call: () => Promise<T>): Promise<T> {
    try { return await call(); }
    catch (e) {
      if (e instanceof ApiError && e.code === "admin_session_expired") {
        toast.error("Your admin session expired. Signing you out now...");
        setTimeout(() => signOut().then(() => window.location.href = "/admin"), 2000);
      }
      throw e;
    }
  }

  async function rejectAllPending() {
    const pending = rows.filter((r) => r.status === "pending").length;
    if (pending === 0) return toast.error("No pending applications to reject.");
    if (!confirm(`Reject all ${pending} pending application${pending === 1 ? "" : "s"}?\n\nEach person will receive a rejection email. This cannot be undone.`)) return;
    setRejectBusy(true);
    try {
      const r = await guardedApi(() => api<{ count: number }>("/admin/reject-all-pending", { method: "POST" }));
      toast.success(`${r.count} application${r.count !== 1 ? "s" : ""} rejected and notification emails sent.`);
      await loadRows();
    } catch (e) { toast.error(errMsg(e)); }
    setRejectBusy(false);
  }

  async function saveSettings(patch: { applications_open?: boolean; whatsapp_group_url?: string }) {
    try {
      const r = await api<{ applications_open: boolean; whatsapp_group_url: string }>("/admin/settings", { method: "PATCH", body: patch });
      setSettings(r);
      toast.success("Settings saved");
    } catch (e) { toast.error(errMsg(e)); }
  }

  async function addMod(e: React.FormEvent) {
    e.preventDefault();
    const emails = modEmail.trim();
    if (!emails) return;
    setBusy(true);
    try {
      const r = await api<{ added: string[]; skipped: string[] }>("/admin/moderators", { method: "POST", body: { emails } });
      toast.success(`${r.added.length} moderator(s) added. They sign in at /moderator with an email code.${r.skipped.length ? ` Skipped admin: ${r.skipped.join(", ")}` : ""}`);
      setModEmail("");
      loadMods();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  }

  async function removeMod(id: string, email: string) {
    if (!confirm(`Remove ${email} as a moderator?`)) return;
    try {
      await api(`/admin/moderators/${id}`, { method: "DELETE" });
      toast.success("Moderator removed");
      loadMods();
    } catch (err) { toast.error(errMsg(err)); }
  }

  async function backfillPasses() {
    setBusy(true);
    try {
      const r = await api<{ count: number }>("/admin/backfill-passes", { method: "POST" });
      toast.success(`Generated passes for ${r.count} attendee(s)`);
      loadRows();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  }

  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const passesIssued = rows.filter((r) => !!r.attendee_id).length;
  const acceptedMissingPasses = rows.filter((r) => r.status === "accepted" && !r.attendee_id).length;
  const checkedInCount = rows.filter((r) => !!r.checked_in_at).length;

  const byCollege = useMemo(() => group(rows, "college"), [rows]);
  const byCity = useMemo(() => group(rows, "city"), [rows]);
  const byYear = useMemo(() => group(rows, "year_of_study"), [rows]);
  const byBranch = useMemo(() => group(rows, "branch"), [rows]);
  const byFood = useMemo(() => group(rows, "food_preference"), [rows]);
  const days = useMemo(() => perDay(rows), [rows]);

  const shown = useMemo(() => rows.filter((r) =>
    (filter === "all" || r.status === filter) &&
    (!q || `${r.full_name} ${r.email} ${r.phone ?? ""} ${r.city ?? ""} ${r.college ?? ""} ${r.builder_id} ${r.attendee_id ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [rows, filter, q]);

  const toReview = shown.filter((r) => r.status === "pending");
  const reviewed = shown.filter((r) => r.status !== "pending");

  const renderRow = (r: Row) => (
    <tr key={r.id} className="hover:bg-white/[0.02] transition">
      <td className="px-4 py-3 font-medium text-white whitespace-nowrap">
        <div>{r.full_name}</div>
        <div className="text-xs text-slate-400 font-normal">{r.email}</div>
        <div className="mt-1.5 flex items-center gap-2">
          <button type="button" onClick={() => setProfile(r)} className="rounded border border-white/15 px-2 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10">👤 Profile</button>
          {r.linkedin_url ? (
            <a href={r.linkedin_url} target="_blank" rel="noopener noreferrer" className="rounded bg-[#0a66c2] px-2 py-0.5 text-[11px] font-bold text-white hover:brightness-110" title={r.linkedin_url}>in LinkedIn ↗</a>
          ) : <span className="text-[11px] text-slate-500">No LinkedIn</span>}
        </div>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${
          r.status === "accepted" ? "bg-green-500/20 text-green-300 border border-green-500/30"
          : r.status === "rejected" ? "bg-red-500/20 text-red-300 border border-red-500/30"
          : "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30"
        }`}>
          {r.status}
        </span>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        {r.status === "accepted" ? (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-green-500/20 px-2 py-0.5 text-xs font-bold text-green-300 border border-green-500/30">
              ✓ Approved
            </span>
            <button
              type="button"
              disabled={decidingId === r.id}
              onClick={() => decide(r.id, "rejected")}
              className="text-xs text-red-400 hover:text-red-300 hover:underline"
              title="Change to Rejected"
            >
              Reject
            </button>
          </div>
        ) : r.status === "rejected" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={decidingId === r.id}
              onClick={() => decide(r.id, "accepted")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-green-500 hover:brightness-110 active:scale-95 transition cursor-pointer"
            >
              {decidingId === r.id ? "Saving..." : "✓ Approve / Accept"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={decidingId === r.id}
              onClick={() => decide(r.id, "accepted")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-xs font-bold text-white shadow-lg hover:bg-green-500 hover:brightness-110 active:scale-95 transition cursor-pointer"
            >
              {decidingId === r.id ? "Saving..." : "✓ Accept / Approve"}
            </button>
            <button
              type="button"
              disabled={decidingId === r.id}
              onClick={() => decide(r.id, "rejected")}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600/80 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-red-600 transition cursor-pointer"
            >
              ✕ Reject
            </button>
          </div>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        {r.status === "accepted" ? (
          r.attendee_id ? (
            <div className="flex items-center gap-1.5">
              <span className="rounded border border-gold-500/30 bg-gold-500/10 px-2 py-0.5 font-mono text-xs font-bold text-gold-300">
                {r.attendee_id}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPass(r)}
                className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white"
                title="Preview Attendee Pass QR"
              >
                QR
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => generatePass(r.id)}
              className="rounded bg-yellow-500/20 px-2.5 py-0.5 text-xs font-semibold text-yellow-300 border border-yellow-500/40 hover:bg-yellow-500/30"
              title="Click to generate missing pass for accepted applicant"
            >
              + Generate Pass
            </button>
          )
        ) : (
          <span className="text-xs text-slate-500">—</span>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">{r.phone || "—"}</td>
      <td className="px-4 py-3">{r.college || "—"}</td>
      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{r.builder_id}</td>
      <td className="px-4 py-3 whitespace-nowrap">{r.food_preference === "Veg" ? <span className="rounded bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-300">🥗 Veg</span> : r.food_preference === "Non-veg" ? <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-300">🍗 Non-veg</span> : "—"}</td>
      <td className="px-4 py-3 whitespace-nowrap">{r.year_of_study || "—"} {r.branch ? `(${r.branch})` : ""}</td>
      <td className="px-4 py-3 whitespace-nowrap">{r.city || "—"}</td>
      <td className="px-4 py-3 whitespace-nowrap">
        {r.checked_in_at ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-green-400">
            ✓ In
          </span>
        ) : (
          <span className="text-xs text-slate-500">—</span>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <button type="button" disabled={decidingId === r.id} onClick={() => removeApplication(r)}
          className="rounded-lg border border-red-500/50 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50" title="Delete this registration">
          🗑 Delete
        </button>
      </td>
    </tr>
  );

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Name", "Email", "Phone", "City", "College", "Year", "Branch", "Builder ID", "LinkedIn", "Food", "Attendee ID", "Checked In", "Consent", "Status", "Submitted"];
    const lines = rows.map((r) => [
      r.full_name,
      r.email,
      r.phone,
      r.city,
      r.college,
      r.year_of_study,
      r.branch,
      r.builder_id,
      r.linkedin_url ?? "",
      r.food_preference ?? "",
      r.attendee_id ?? "",
      r.checked_in_at ? "Yes" : "No",
      r.consent ? "Yes" : "No",
      r.status,
      r.submitted_at,
    ].map(esc).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "applications.csv"; a.click();
  }

  return (
    <>
      <SiteNav solid />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {role === "admin" ? (
            <div>
              <h1 className="text-2xl font-bold">Admin Portal</h1>
              <p className="text-xs text-slate-400">re:Invent Mysuru Staff Console</p>
            </div>
          ) : <span />}
          {role === "admin" && activeTab === "overview" && (
            <button onClick={exportCsv} className="rounded-lg border border-line px-4 py-2 text-sm hover:bg-white/5">
              Export Registrations CSV
            </button>
          )}
        </div>

        {loading ? <p className="mt-6 text-slate-400">Loading...</p>
          : !session ? <div className="mt-6 max-w-sm rounded-2xl border border-line bg-panel p-6"><OtpLogin title="Sign in" onDone={() => {}} /></div>
          : role === undefined ? <p className="mt-6 text-slate-400">Checking access...</p>
          : role !== "admin" ? <p className="mt-6 text-slate-400">404 – This page could not be found.</p>
          : (
            <>
              {/* Tab Navigation */}
              <div className="mt-6 flex flex-wrap gap-2 border-b border-line pb-3">
                <button
                  type="button"
                  onClick={() => switchTab("overview")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "overview"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>📊</span> Overview & Staff
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("review")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "review"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>📝</span> Review Applications ({count("pending")})
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("scanner")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "scanner"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>📷</span> QR Scanner
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("records")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "records"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>📋</span> Scan Records
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("email")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "email"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>📧</span> Send Email
                </button>
                <button
                  type="button"
                  onClick={() => switchTab("credits")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === "credits"
                      ? "bg-accent text-white shadow"
                      : "bg-panel text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>💳</span> Credits Review
                </button>
              </div>

              {/* TAB 1: OVERVIEW & STAFF */}
              {activeTab === "overview" && (
                <div className="mt-6 space-y-6">
                  {/* Action card for Application Review & Approvals */}
                  <div className="rounded-xl border border-line bg-panel p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Application Review & Approvals</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {count("pending") > 0 ? (
                          <span className="text-yellow-300 font-medium">{count("pending")} registration(s) pending review.</span>
                        ) : (
                          "All registrations have been reviewed."
                        )}{" "}
                        Review applicant details, approve admissions, and issue attendee QR passes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchTab("review")}
                      className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition shadow cursor-pointer"
                    >
                      <span>📝</span> Open Review Console {count("pending") > 0 && `(${count("pending")})`}
                    </button>
                    {count("pending") > 0 && (
                      <button type="button" disabled={rejectBusy} onClick={rejectAllPending}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-500/60 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition disabled:opacity-50">
                        {rejectBusy ? "Rejecting..." : `✕ Reject all ${count("pending")} pending`}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                    {[
                      ["Total registrations", rows.length],
                      ["Pending", count("pending")],
                      ["Accepted", count("accepted")],
                      ["Passes Issued", passesIssued],
                      ["Checked In", checkedInCount],
                      ["Rejected", count("rejected")],
                    ].map(([k, v]) => (
                      <div key={k as string} className="rounded-xl border border-line bg-panel p-4">
                        <p className="text-xs text-slate-400">{k}</p>
                        <p className="text-2xl font-bold">{v}</p>
                      </div>
                    ))}
                  </div>

                  {/* Attendee Pass Management Section */}
                  <section className="rounded-xl border border-gold-500/30 bg-panel/80 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-white">Attendee Pass System</h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Total passes generated: <span className="font-mono font-bold text-gold-300">{passesIssued}</span>.
                          {acceptedMissingPasses > 0 ? (
                            <span className="ml-1 text-yellow-300">
                              ({acceptedMissingPasses} accepted applicant(s) lack an attendee pass)
                            </span>
                          ) : (
                            <span className="ml-1 text-green-400">All accepted attendees have unique passes.</span>
                          )}
                        </p>
                      </div>
                      {acceptedMissingPasses > 0 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={backfillPasses}
                          className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                        >
                          {busy ? "Generating..." : `Backfill ${acceptedMissingPasses} Missing Pass(es)`}
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Quick Action to Scanner & Records */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-line bg-panel p-5 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-white">Event Reception Scanner</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Scan attendee badges using camera or barcode reader</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchTab("scanner")}
                        className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                      >
                        Open Scanner
                      </button>
                    </div>

                    <div className="rounded-xl border border-line bg-panel p-5 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-white">Check-In Scan Records</h3>
                        <p className="text-xs text-slate-400 mt-0.5">View audit logs, duplicate scan alerts, and check-in history</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchTab("records")}
                        className="rounded-lg border border-line bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        View Records
                      </button>
                    </div>
                  </div>

                  {/* Event settings */}
                  <section className="rounded-xl border border-line bg-panel p-4">
                    <h2 className="text-sm font-semibold">Event settings</h2>
                    {settings ? (
                      <div className="mt-3 space-y-4">
                        <label className="flex items-center gap-3 text-sm">
                          <input type="checkbox" checked={settings.applications_open} onChange={(e) => saveSettings({ applications_open: e.target.checked })} />
                          <span>Registration is <b className={settings.applications_open ? "text-green-400" : "text-red-400"}>{settings.applications_open ? "open" : "closed"}</b></span>
                        </label>
                        <form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); saveSettings({ whatsapp_group_url: waDraft.trim() }); }}>
                          <input className="min-w-56 flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm" placeholder="WhatsApp group link (https://chat.whatsapp.com/...)" value={waDraft} onChange={(e) => setWaDraft(e.target.value)} />
                          <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black">Save link</button>
                        </form>
                        <p className="text-xs text-slate-400">The link is shown only to confirmed attendees on their status page.</p>
                      </div>
                    ) : <p className="mt-2 text-xs text-slate-400">Loading...</p>}
                  </section>

                  <CheckpointManager />

                  {/* Moderators section */}
                  <section className="rounded-xl border border-line bg-panel p-4">
                    <h2 className="text-sm font-semibold">Moderators (check-in only)</h2>
                    <p className="mt-1 text-xs text-slate-400">Moderators can only scan QR passes at the check-in points you turn on, and see scan records. They cannot approve or reject. They sign in at <b>/moderator</b> with an email code. Paste one or many emails (comma or new line separated).</p>
                    <form onSubmit={addMod} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
                      <textarea required rows={3} className="min-w-0 flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-[16px] sm:text-sm" placeholder={"member1@gmail.com\nmember2@gmail.com, member3@gmail.com"} value={modEmail} onChange={(e) => setModEmail(e.target.value)} />
                      <button disabled={busy} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">{busy ? "Adding..." : "Add moderators"}</button>
                    </form>
                    <ul className="mt-4 divide-y divide-line text-sm">
                      {mods.map((m) => (
                        <li key={m.user_id} className="flex items-center justify-between py-2">
                          <span>{m.email}</span>
                          <button onClick={() => removeMod(m.user_id, m.email)} className="rounded border border-red-500/50 px-3 py-1 text-xs text-red-300 hover:bg-red-500/10">Remove</button>
                        </li>
                      ))}
                      {mods.length === 0 && <li className="py-2 text-slate-400">No moderators yet.</li>}
                    </ul>
                  </section>

                  <div className="grid gap-4 md:grid-cols-2">
                    <Bars title="Registrations per day (last 14 days)" data={days} />
                    <Bars title="Top colleges" data={byCollege} />
                    <Bars title="Top cities" data={byCity} />
                    <Bars title="Year of study" data={byYear} />
                    <Bars title="Branch" data={byBranch} />
                    <Bars title="Food preference (for catering)" data={byFood} />
                  </div>
                </div>
              )}

              {/* TAB 2: APPLICATIONS REVIEW */}
              {activeTab === "review" && (
                <div className="mt-6 space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {[
                      ["Total Applications", rows.length],
                      ["Pending Review", count("pending")],
                      ["Accepted", count("accepted")],
                      ["Passes Issued", passesIssued],
                      ["Checked In", checkedInCount],
                    ].map(([k, v]) => (
                      <div key={k as string} className="rounded-xl border border-line bg-panel p-4">
                        <p className="text-xs text-slate-400">{k}</p>
                        <p className="text-2xl font-bold">{v}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <select className="rounded-lg border border-line bg-ink px-3 py-2 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <input className="min-w-56 flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm" placeholder="Search name, email, phone, city, college, Builder ID, Attendee ID" value={q} onChange={(e) => setQ(e.target.value)} />
                    <button onClick={exportCsv} className="rounded-lg border border-line px-4 py-2 text-sm hover:bg-white/5">Export CSV</button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-panel text-xs uppercase text-slate-400">
                        <tr>
                          {["Applicant", "Status", "Review Actions", "Pass / QR", "Phone", "College", "Builder ID", "Food", "Year & Branch", "City", "Checked In", "Delete"].map((h) => (
                            <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {toReview.length > 0 && <tr><td colSpan={12} className="bg-panel px-4 py-2 text-xs font-semibold uppercase tracking-wide text-yellow-300">To review ({toReview.length})</td></tr>}
                        {toReview.map(renderRow)}
                        {reviewed.length > 0 && <tr><td colSpan={12} className="border-t-2 border-accent bg-panel px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Already reviewed ({reviewed.length})</td></tr>}
                        {reviewed.map(renderRow)}
                        {shown.length === 0 && <tr><td colSpan={12} className="px-4 py-8 text-center text-slate-400">No applications.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: QR SCANNER */}
              {activeTab === "scanner" && (
                <div className="mt-6">
                  <CheckInConsole mode="scanner" staffEmail={session.user.email} />
                </div>
              )}

              {/* TAB 5: SEND EMAIL */}
              {activeTab === "email" && (
                <div className="mt-6">
                  <BulkEmailComposer adminEmail={session.user.email} />
                </div>
              )}

              {/* TAB 6: CREDITS REVIEW */}
              {activeTab === "credits" && (
                <CreditsReviewPanel />
              )}

              {/* TAB 4: SCAN RECORDS */}
              {activeTab === "records" && (
                <div className="mt-6">
                  <CheckInConsole mode="records" onGoToScanner={() => switchTab("scanner")} />
                </div>
              )}

              {/* Applicant profile preview (LinkedIn does not allow embedding, so it opens in a new tab) */}
              {profile && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setProfile(null)}>
                  <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-gold-500/30 bg-[#0d0f14] p-6 shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-semibold text-white">{profile.full_name}</h3>
                        <p className="truncate text-xs text-slate-400">{profile.email}</p>
                      </div>
                      <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${profile.status === "accepted" ? "bg-green-500/20 text-green-300" : profile.status === "rejected" ? "bg-red-500/20 text-red-300" : "bg-yellow-500/20 text-yellow-300"}`}>{profile.status}</span>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      {([
                        ["Phone / WhatsApp", profile.phone],
                        ["City", profile.city],
                        ["College / organisation", profile.college],
                        ["Year", profile.year_of_study],
                        ["Branch", profile.branch],
                        ["Food", profile.food_preference],
                        ["AWS Builder ID", profile.builder_id],
                        ["Attendee ID", profile.attendee_id],
                        ["Registered", profile.submitted_at ? new Date(profile.submitted_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : null],
                        ["Checked in", profile.checked_in_at ? new Date(profile.checked_in_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "No"],
                      ] as [string, string | null | undefined][]).map(([k, v]) => (
                        <div key={k} className="min-w-0">
                          <dt className="text-[11px] uppercase tracking-wider text-slate-500">{k}</dt>
                          <dd className="break-words text-slate-200">{v || "—"}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-5 rounded-xl border border-[#0a66c2]/50 bg-[#0a66c2]/10 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">LinkedIn</p>
                      {profile.linkedin_url ? (
                        <>
                          <p className="mt-1 break-all text-sm text-slate-200">{profile.linkedin_url}</p>
                          <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0a66c2] px-4 py-2 text-sm font-bold text-white hover:brightness-110">Open LinkedIn profile ↗</a>
                        </>
                      ) : <p className="mt-1 text-sm text-slate-400">Not provided (registered before this field was added).</p>}
                    </div>
                    {profile.status === "pending" && (
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <button type="button" disabled={decidingId === profile.id} onClick={async () => { await decide(profile.id, "accepted"); setProfile(null); }}
                          className="rounded-lg bg-green-600 py-2.5 text-sm font-bold text-white hover:bg-green-500 disabled:opacity-50">✓ Accept</button>
                        <button type="button" disabled={decidingId === profile.id} onClick={async () => { await decide(profile.id, "rejected"); setProfile(null); }}
                          className="rounded-lg bg-red-600/80 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50">✕ Reject</button>
                      </div>
                    )}
                    <button type="button" onClick={() => setProfile(null)} className="mt-4 w-full rounded-lg bg-white/10 py-2 text-sm font-semibold text-white hover:bg-white/20">Close</button>
                  </div>
                </div>
              )}

              {/* Modal for previewing Attendee Pass & QR */}
              {previewPass && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                  <div className="w-full max-w-sm rounded-2xl border border-gold-500/30 bg-[#0d0f14] p-6 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div>
                        <h3 className="font-semibold text-white">Attendee Pass Preview</h3>
                        <p className="text-xs text-slate-400">{previewPass.full_name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewPass(null)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="mt-5 flex flex-col items-center text-center">
                      <div className="rounded-xl border border-white/20 bg-white p-3.5 shadow-md">
                        <QRCodeSVG value={previewPass.attendee_id || ""} size={160} level="H" />
                      </div>
                      <div className="mt-4 rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-1 font-mono text-base font-bold text-gold-300">
                        {previewPass.attendee_id}
                      </div>
                      <div className="mt-4 space-y-1 text-xs">
                        <p className="font-semibold text-white">{previewPass.full_name}</p>
                        <p className="font-mono text-slate-400">{previewPass.builder_id}</p>
                        {previewPass.college && <p className="text-slate-400">{previewPass.college}</p>}
                        {previewPass.checked_in_at && (
                          <p className="text-green-400 font-semibold pt-1">
                            Checked In: Yes
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setPreviewPass(null)}
                        className="w-full rounded-lg bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
      </main>
    </>
  );
}