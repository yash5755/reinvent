"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";

type Claim = {
  id: string;
  email: string;
  full_name: string;
  attendee_id?: string;
  credits_post_url: string;
  credits_post_submitted_at: string;
  credits_status: "pending_review" | "approved" | "rejected";
  credits_code?: string;
  credits_reviewed_at?: string;
};

export default function CreditsReviewPanel() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [filter, setFilter] = useState<"pending_review" | "approved" | "rejected" | "all">("pending_review");
  const [loading, setLoading] = useState(true);
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notifying, setNotifying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === "all" ? "" : `?status=${filter}`;
      const r = await api<{ claims: Claim[] }>(`/admin/credits-claims${qs}`);
      setClaims(r.claims);
    } catch (e) { toast.error(errMsg(e)); }
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  async function decide(claim: Claim, decision: "approved" | "rejected") {
    if (busy) return;
    const code = codeInputs[claim.id]?.trim();
    if (decision === "approved" && !code) { toast.error("Paste the promo code before approving."); return; }
    if (!confirm(`${decision === "approved" ? "Approve" : "Reject"} ${claim.full_name}'s credits claim?`)) return;
    setBusy(claim.id);
    try {
      await api(`/admin/credits-claims/${claim.id}/review`, { method: "POST", body: { decision, credits_code: code } });
      toast.success(decision === "approved" ? `Credits approved. Code sent to ${claim.email}` : `Claim rejected. ${claim.full_name} notified.`);
      load();
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(null);
  }

  async function notifyAll(testOnly: boolean) {
    if (!testOnly && !confirm("Send the $25 credits claim email to all confirmed attendees?")) return;
    setNotifying(true);
    try {
      const r = await api<{ sent: number }>("/admin/credits-notify", { method: "POST", body: { test_only: testOnly } });
      toast.success(testOnly ? "Test email sent to your admin address." : `Sending to ${r.sent} confirmed attendees in the background.`);
    } catch (e) { toast.error(errMsg(e)); }
    setNotifying(false);
  }

  const count = (s: string) => claims.filter((c) => c.credits_status === s).length;

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">$25 AWS Credits Review</h2>
          <p className="text-xs text-slate-400">Attendees submit their LinkedIn post after the event. Review each post, paste the promo code and approve.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={load} className="rounded-lg border border-line px-3 py-1.5 text-xs hover:bg-white/5">↻ Refresh</button>
          <button disabled={notifying} onClick={() => notifyAll(true)}
            className="rounded-lg border border-gold-400/40 bg-gold-400/10 px-3 py-1.5 text-xs font-semibold text-gold-200 hover:bg-gold-400/20 disabled:opacity-50">
            {notifying ? "Sending..." : "🧪 Test notify (admin only)"}
          </button>
          <button disabled={notifying} onClick={() => notifyAll(false)}
            className="btn-shine rounded-lg bg-gradient-to-r from-neon-500 to-gold-400 px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50">
            {notifying ? "Sending..." : "📨 Notify all confirmed"}
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {([["pending_review", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]] as const).map(([v, label]) => (
          <button key={v} type="button" onClick={() => setFilter(v)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${filter === v ? "border-gold-400 bg-gold-400 text-black" : "border-white/15 text-slate-300 hover:border-gold-400/40"}`}>
            {label} {v !== "all" ? `(${count(v)})` : `(${claims.length})`}
          </button>
        ))}
      </div>

      {loading ? <p className="text-slate-400">Loading...</p> : claims.length === 0 ? (
        <p className="text-slate-400">No claims match this filter.</p>
      ) : (
        <div className="space-y-4">
          {claims.map((c) => (
            <div key={c.id} className={`rounded-2xl border p-5 ${c.credits_status === "approved" ? "border-gold-400/40 bg-gold-400/5" : c.credits_status === "rejected" ? "border-red-500/30 bg-red-500/5" : "border-white/10 bg-panel"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{c.full_name}</p>
                  <p className="text-xs text-slate-400">{c.email} {c.attendee_id && <span className="ml-2 font-mono text-gold-300">{c.attendee_id}</span>}</p>
                  <p className="mt-1 text-[11px] text-slate-500">Submitted {new Date(c.credits_post_submitted_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold uppercase ${c.credits_status === "approved" ? "bg-gold-400 text-black" : c.credits_status === "rejected" ? "bg-red-500/20 text-red-300" : "bg-yellow-500/20 text-yellow-300"}`}>
                  {c.credits_status === "pending_review" ? "Pending" : c.credits_status}
                </span>
              </div>

              {/* LinkedIn post preview link */}
              <div className="mt-3 rounded-xl border border-[#0a66c2]/50 bg-[#0a66c2]/10 p-3 flex flex-wrap items-center gap-3">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">LinkedIn post</span>
                <a href={c.credits_post_url} target="_blank" rel="noopener noreferrer"
                  className="min-w-0 flex-1 truncate text-sm text-[#5aacf7] underline underline-offset-2">{c.credits_post_url}</a>
                <a href={c.credits_post_url} target="_blank" rel="noopener noreferrer"
                  className="shrink-0 rounded-lg bg-[#0a66c2] px-3 py-1.5 text-xs font-bold text-white hover:brightness-110">Open ↗</a>
              </div>

              {/* Approved: show code */}
              {c.credits_status === "approved" && c.credits_code && (
                <p className="mt-2 text-xs text-slate-400">Code sent: <span className="font-mono text-gold-300">{c.credits_code}</span></p>
              )}

              {/* Pending: review actions */}
              {c.credits_status === "pending_review" && (                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <input
                    className="min-w-48 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[16px] font-mono text-gold-200 placeholder:text-slate-500 outline-none focus:border-gold-400 sm:text-sm"
                    placeholder="Paste AWS promo code here before approving"
                    value={codeInputs[c.id] ?? ""}
                    onChange={(e) => setCodeInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  />
                  <button type="button" disabled={busy === c.id} onClick={() => decide(c, "approved")}
                    className="rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50">
                    {busy === c.id ? "Saving..." : "✓ Approve & send code"}
                  </button>
                  <button type="button" disabled={busy === c.id} onClick={() => decide(c, "rejected")}
                    className="rounded-xl border border-red-500/60 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50">
                    ✕ Reject
                  </button>
                </div>
              )}
              {/* Delete claim data — available for all statuses */}
              <div className="mt-3 flex justify-end">
                <button type="button" disabled={busy === c.id}
                  onClick={async () => {
                    if (!confirm(`Delete the credits claim for ${c.full_name}? They will be able to re-submit.`)) return;
                    setBusy(c.id);
                    try {
                      await api(`/admin/credits-claims/${c.id}`, { method: "DELETE" });
                      toast.success("Claim deleted. The attendee can re-submit.");
                      load();
                    } catch (e) { toast.error(errMsg(e)); }
                    setBusy(null);
                  }}
                  className="text-xs text-slate-500 underline hover:text-red-300 transition disabled:opacity-40">
                  🗑 Delete claim data
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
