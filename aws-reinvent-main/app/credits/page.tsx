import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { CITY_PHOTOS } from "@/lib/config";

export const metadata = { title: "Photo credits · re:Invent Mysuru" };

// The city photos are licensed CC BY / CC BY-SA, which require crediting the photographers.
export default function CreditsPage() {
  const photos = [...CITY_PHOTOS.vegas, ...CITY_PHOTOS.nyc, ...CITY_PHOTOS.mysuru];
  return (
    <>
      <SiteNav solid />
      <main className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="font-display text-4xl uppercase tracking-wide">Photo credits</h1>
        <p className="mt-2 text-sm text-slate-400">City photos from Wikimedia Commons.</p>
        <ul className="mt-6 space-y-3 text-sm">
          {photos.map((ph) => (
            <li key={ph.src} className="rounded-xl border border-white/10 bg-panel p-4">
              <a className="font-semibold text-gold-300 underline" href={ph.url} target="_blank" rel="noreferrer">{ph.alt}</a>
              <p className="mt-1 text-slate-400">by {ph.credit} · {ph.license}</p>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </>
  );
}
