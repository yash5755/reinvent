"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import QrScanner from "./QrScanner";
import ScanRecords from "./ScanRecords";
import { api, errMsg } from "@/lib/api";

export type Checkpoint = { id: string; name: string; active: boolean; is_entry: boolean; checked_in?: number };

const STORE_KEY = "reinvent-mysuru-checkpoint";

/**
 * Check-in point picker + QR scanner or scan records.
 * Moderators only get the points the admin has turned on.
 */
export default function CheckInConsole({ mode, staffEmail, onGoToScanner }: { mode: "scanner" | "records"; staffEmail?: string; onGoToScanner?: () => void }) {
  const [points, setPoints] = useState<Checkpoint[] | null>(null);
  const [selected, setSelected] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const r = await api<{ checkpoints: Checkpoint[] }>("/staff/checkpoints");
      setPoints(r.checkpoints);
      setSelected((cur) => {
        const saved = cur || (typeof window !== "undefined" ? localStorage.getItem(STORE_KEY) ?? "" : "");
        const usable = r.checkpoints.filter((c) => c.active);
        if (saved && r.checkpoints.some((c) => c.id === saved)) return saved;
        return (usable[0] ?? r.checkpoints[0])?.id ?? "";
      });
    } catch (e) {
      toast.error(errMsg(e));
      setPoints([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function choose(id: string) {
    setSelected(id);
    try { localStorage.setItem(STORE_KEY, id); } catch { /* ignore */ }
  }

  if (points === null) return <p className="text-slate-400">Loading check-in points...</p>;

  const current = points.find((p) => p.id === selected);
  const showAllOption = mode === "records";

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-6 text-sm">
        <p className="font-semibold text-yellow-300">No check-in is open right now</p>
        <p className="mt-1 text-slate-300">The admin opens check-in points (for example Event check-in or Swag). They will appear here as soon as they are turned on.</p>
        <button type="button" onClick={load} className="mt-3 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10">Refresh</button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gold-400/30 bg-panel p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Check-in point</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {showAllOption && (
            <button type="button" onClick={() => choose("")}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${selected === "" ? "border-gold-400 bg-gold-400 text-black" : "border-white/15 text-slate-300 hover:border-gold-400/50"}`}>
              All points
            </button>
          )}
          {points.map((p) => (
            <button key={p.id} type="button" onClick={() => choose(p.id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${selected === p.id ? "border-gold-400 bg-gold-400 text-black" : "border-white/15 text-slate-300 hover:border-gold-400/50"} ${p.active ? "" : "opacity-60"}`}>
              {p.name}{!p.active && " (off)"}{typeof p.checked_in === "number" && <span className="ml-1.5 opacity-70">· {p.checked_in}</span>}
            </button>
          ))}
          <button type="button" onClick={load} className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-400 hover:text-white">↻ Refresh</button>
        </div>
        {mode === "scanner" && current && (
          <p className="mt-3 text-sm text-slate-300">Scanning for <b className="text-gold-300">{current.name}</b>. Each attendee can be checked in once here.</p>
        )}
      </div>

      {mode === "scanner" ? (
        current ? <QrScanner key={current.id} checkpointId={current.id} staffEmail={staffEmail} onScanCompleted={load} />
          : <p className="text-slate-400">Choose a check-in point above.</p>
      ) : (
        <ScanRecords key={selected || "all"} checkpointId={selected || undefined} onGoToScanner={onGoToScanner} />
      )}
    </div>
  );
}
