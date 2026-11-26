import Link from "next/link";
import { EVENT } from "@/lib/config";

export default function SiteFooter() {
  return (
    <footer className="bg-ink">
      <div className="mx-auto max-w-6xl space-y-3 px-5 py-8 text-xs text-slate-400">
        <p className="text-sm text-slate-300">
          Organised by <span className="font-semibold text-gold-300">{EVENT.organiser}</span>
        </p>
        <p>Contact: <a className="underline hover:text-white" href={`mailto:${EVENT.contactEmail}`}>{EVENT.contactEmail}</a></p>
        <p>
          AWS and re:Invent are trademarks of Amazon.com, Inc. or its affiliates. ·{" "}
          <Link href="/credits" className="underline hover:text-slate-200">Photo credits</Link>
        </p>
      </div>
    </footer>
  );
}
