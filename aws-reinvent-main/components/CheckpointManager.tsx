"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import type { Checkpoint } from "./CheckInConsole";

/** Admin: create check-in points (Event, Swag, Lunch...) and turn them on/off for moderators. */
export default function CheckpointManager() {
  const [points, setPoints] = useState<Checkpoint[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setPoints((await api<{ checkpoints: Checkpoint[] }>("/staff/checkpoints")).checkpoints); }
    catch (e) { toast.error(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api("/admin/checkpoints", { method: "POST", body: { name: name.trim() } });
      toast.success(`"${name.trim()}" created and visible to moderators`);
      setName("");
      load();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  }

  async function toggle(p: Checkpoint) {
    try {
      await api(`/admin/checkpoints/${p.id}`, { method: "PATCH", body: { active: !p.active } });
      toast.success(p.active ? `"${p.name}" hidden from moderators` : `"${p.name}" is now open for moderators`);
      load();
    } catch (err) { toast.error(errMsg(err)); }
  }

  async function rename(p: Checkpoint) {
    const next = prompt("New name for this check-in point", p.name)?.trim();
    if (!next || next === p.name) return;
    try { await api(`/admin/checkpoints/${p.id}`, { method: "PATCH", body: { name: next } }); load(); }
    catch (err) { toast.error(errMsg(err)); }
  }

  async function remove(p: Checkpoint) {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try { await api(`/admin/checkpoints/${p.id}`, { method: "DELETE" }); toast.success("Deleted"); load(); }
    catch (err) { toast.error(errMsg(err)); }
  }

  return (
    <section className="rounded-xl border border-gold-400/30 bg-panel p-4">
      <h2 className="text-sm font-semibold">Check-in points</h2>
      <p className="mt-1 text-xs text-slate-400">Create a point for each thing you check (entry, swag, lunch...). Moderators only see points that are <b className="text-green-300">On</b>. Each attendee can be checked in once per point.</p>
      <form onSubmit={create} className="mt-3 flex flex-wrap gap-3">
        <input className="min-w-48 flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-[16px] sm:text-sm" placeholder="e.g. Swag check-in, Lunch" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <button disabled={busy} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">{busy ? "Creating..." : "+ Create check-in"}</button>
      </form>
      <ul className="mt-4 divide-y divide-line text-sm">
        {points.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <span className="font-semibold">{p.name}</span>
              {p.is_entry && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">Main entry</span>}
              <span className="ml-2 text-xs text-slate-400">{p.checked_in ?? 0} checked in</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => toggle(p)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${p.active ? "bg-green-500/20 text-green-300 ring-1 ring-green-500/40" : "bg-white/5 text-slate-400 ring-1 ring-white/15"}`}>
                {p.active ? "● On" : "○ Off"}
              </button>
              <button type="button" onClick={() => rename(p)} className="rounded border border-white/15 px-2.5 py-1 text-xs hover:bg-white/10">Rename</button>
              {!p.is_entry && <button type="button" onClick={() => remove(p)} className="rounded border border-red-500/50 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/10">Delete</button>}
            </div>
          </li>
        ))}
        {points.length === 0 && <li className="py-2 text-slate-400">No check-in points yet.</li>}
      </ul>
    </section>
  );
}
