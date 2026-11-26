import { CITY_PHOTOS, EVENT } from "@/lib/config";

export default function SiteFooter() {
  const photos = [...CITY_PHOTOS.vegas, ...CITY_PHOTOS.nyc, ...CITY_PHOTOS.mysuru];
  return (
    <footer className="bg-ink">
      <div className="mx-auto max-w-6xl space-y-3 px-5 py-8 text-xs text-slate-400">
        <p className="text-sm text-slate-300">
          Organised by <span className="font-semibold text-gold-300">{EVENT.organiser}</span>
        </p>
        <p>Contact: <a className="underline hover:text-white" href={`mailto:${EVENT.contactEmail}`}>{EVENT.contactEmail}</a></p>
        <p>AWS and re:Invent are trademarks of Amazon.com, Inc. or its affiliates.</p>
        <p className="leading-relaxed text-slate-500">
          Photos via Wikimedia Commons:{" "}
          {photos.map((ph, i) => (
            <span key={ph.src}>
              <a className="underline hover:text-slate-300" href={ph.url} target="_blank" rel="noreferrer">{ph.alt}</a> by {ph.credit} ({ph.license}){i < photos.length - 1 ? "; " : "."}
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}
