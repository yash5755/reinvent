"use client";
import { useRef } from "react";

// 3D tilt with a moving light glare. Only reacts to a mouse or pen, never touch scrolling.
export default function Tilt({ children, className = "", max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch" || reduce()) return;
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * max * 2).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * max * 2).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  }
  function leave() {
    const el = ref.current; if (!el) return;
    el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
  }
  return (
    <div style={{ perspective: "1000px" }} className="h-full">
      <div ref={ref} onPointerMove={move} onPointerLeave={leave}
        style={{ transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))" }}
        className={`group/tilt relative h-full transform-gpu transition-transform duration-300 ease-out will-change-transform ${className}`}>
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover/tilt:opacity-100"
          style={{ background: "radial-gradient(380px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.55), transparent 60%)" }} />
      </div>
    </div>
  );
}
