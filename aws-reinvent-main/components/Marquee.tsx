// Scrolling ticker strip, like a Times Square billboard / Vegas marquee.
export default function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = (key: string) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={key === "b"}>
      {items.map((t, i) => (
        <span key={i} className="flex items-center whitespace-nowrap px-6 font-display text-xl tracking-widest sm:text-2xl">
          {t}<span className="ml-12 text-neon-500">✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`overflow-hidden border-y border-gold-400/40 bg-black/60 py-2 text-gold-300 ${className}`}>
      <div className="flex w-max animate-marquee">{row("a")}{row("b")}</div>
    </div>
  );
}
