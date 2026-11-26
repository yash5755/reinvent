"use client";
import { useEffect, useState } from "react";

export default function Countdown({ iso }: { iso: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!iso) return;
    const t = new Date(iso).getTime();
    const f = () => setLeft(t - Date.now());
    f();
    const id = setInterval(f, 30000);
    return () => clearInterval(id);
  }, [iso]);
  if (!iso || left === null || left <= 0) return null;
  const d = Math.floor(left / 864e5), h = Math.floor((left % 864e5) / 36e5), m = Math.floor((left % 36e5) / 6e4);
  return (
    <div className="mt-8">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-300">Doors open in</p>
      <div className="flex gap-3">
        {[["Days", d], ["Hours", h], ["Minutes", m]].map(([l, v]) => (
          <div key={l as string} className="w-[5.25rem] rounded-lg sm:w-24 border border-gold-400/40 bg-black/60 py-3 text-center neon-box-gold">
            <p className="font-display text-4xl leading-none neon-gold sm:text-5xl">{String(v).padStart(2, "0")}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-slate-300">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
