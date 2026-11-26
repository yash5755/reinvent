// "AWS" small, "re:Invent" large, with a neon treatment and the city line beneath.
export default function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className="inline-flex flex-col leading-none">
      <span className={`${big ? "text-lg" : "text-[11px]"} font-semibold uppercase tracking-[0.35em] text-gold-300`}>AWS</span>
      <span className={`${big ? "mt-1 text-7xl sm:text-8xl" : "text-2xl sm:text-3xl"} font-display tracking-wide neon-pink`}>re:Invent</span>
      {big && <span className="mt-2 font-serif text-lg italic text-gold-200 sm:text-xl">Watch &amp; Build Party · Mysuru</span>}
    </span>
  );
}
