"use client";
import { useEffect, useRef, useState } from "react";

type Variant = "up" | "left" | "right" | "zoom" | "blur";

const HIDDEN: Record<Variant, string> = {
  up: "translate-y-10 opacity-0",
  left: "-translate-x-10 opacity-0",
  right: "translate-x-10 opacity-0",
  zoom: "scale-95 opacity-0",
  blur: "translate-y-6 opacity-0 blur-md",
};

export default function Reveal({ children, delay = 0, className = "", variant = "up" }: { children: React.ReactNode; delay?: number; className?: string; variant?: Variant }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setReady(true);
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }}
      className={`${ready && !on ? HIDDEN[variant] : "translate-x-0 translate-y-0 scale-100 opacity-100 blur-0"} transform-gpu transition-[opacity,transform,filter] duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transform-none motion-reduce:transition-none ${className}`}>
      {children}
    </div>
  );
}
