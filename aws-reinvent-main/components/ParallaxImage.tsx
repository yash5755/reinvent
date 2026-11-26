"use client";
import { useEffect, useRef } from "react";

// Image that drifts slower than the page while it is on screen. Static for reduced-motion users.
export default function ParallaxImage({ src, alt, className = "", speed = 0.18, position = "center", scale = 1.18, imgClassName = "" }: { src: string; alt: string; className?: string; speed?: number; position?: string; scale?: number; imgClassName?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const b = box.current, i = img.current;
      if (!b || !i) return;
      const r = b.getBoundingClientRect();
      if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
      const offset = (r.top + r.height / 2 - window.innerHeight / 2) * -speed;
      i.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(${scale})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [speed, scale]);
  return (
    <div ref={box} className={`relative overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} src={src} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: position, transform: `scale(${scale})` }} className={`absolute inset-0 h-full w-full transform-gpu object-cover will-change-transform ${imgClassName}`} />
    </div>
  );
}
