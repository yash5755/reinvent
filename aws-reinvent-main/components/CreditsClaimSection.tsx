"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";

type CreditsProps = {
  app: {
    credits_post_url?: string | null;
    credits_status?: "pending_review" | "approved" | "rejected" | null;
    credits_code?: string | null;
  };
  onClaimed: (url: string) => void;
};

export default function CreditsClaimSection({ app, onClaimed }: CreditsProps) {
  const [url, setUrl] = useState("");  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setBusy(true);
    try {
      await api("/applications/credits-claim", { method: "POST", body: { linkedin_post_url: url.trim() } });
      toast.success("Post submitted! We'll review it and send your credits code by email.");
      onClaimed(url.trim());
    } catch (err) {
      toast.error(errMsg(err));
    }
    setBusy(false);
  }

  // Approved
  if (app.credits_status === "approved") {
    return (
      <div className="rounded-xl border border-gold-400/60 bg-gradient-to-br from-gold-900/40 to-black/60 p-5">
        <p className="font-semibold text-gold-300">$25 AWS Credits — Approved 🎉</p>
        <p className="mt-1 text-xs text-slate-300">Your LinkedIn post was verified. Your promo code is below — check your email too.</p>
        <div className="mt-3 inline-block rounded-xl border-2 border-dashed border-gold-400 bg-black/50 px-5 py-3 font-mono text-xl font-bold tracking-widest text-gold-300">
          {app.credits_code}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Redeem at <a href="https://aws.amazon.com/awscredits/" target="_blank" rel="noreferrer" className="text-gold-300 underline">aws.amazon.com/awscredits</a>
        </p>
      </div>
    );
  }

  // Rejected
  if (app.credits_status === "rejected") {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-sm">
        <p className="font-semibold text-red-300">$25 AWS Credits — Not approved</p>
        <p className="mt-1 text-slate-300">We were unable to verify your post. Write to <a href="mailto:awscloudclub@vvce.ac.in" className="text-gold-300 underline">awscloudclub@vvce.ac.in</a> if you think this is a mistake.</p>
      </div>
    );
  }

  // Pending review
  if (app.credits_post_url) {
    return (
      <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-5 text-sm">
        <p className="font-semibold text-yellow-300">$25 AWS Credits — Under review ⏳</p>
        <p className="mt-1 text-slate-300">We received your LinkedIn post. Once verified, your credits code will be sent by email and shown here.</p>
        <a href={app.credits_post_url} target="_blank" rel="noreferrer" className="mt-2 inline-block max-w-xs truncate text-xs text-gold-300 underline">{app.credits_post_url}</a>
      </div>
    );
  }

  // Not yet submitted
  return (
    <div className="rounded-xl border border-gold-400/30 bg-panel p-5">
      <p className="font-semibold text-gold-300">Claim your $25 AWS Credits</p>
      <div className="mt-2 space-y-2 text-sm text-slate-300">
        <p>Post about the event on LinkedIn — your highlights, takeaways or the goodies you received — and tag our page to unlock your AWS credits.</p>
        <ol className="ml-4 list-decimal space-y-1 text-xs text-slate-400">
          <li>Write a LinkedIn post about the re:Invent Watch &amp; Build Party, Mysuru.</li>
          <li>Mention <a href="https://linkedin.com/company/aws-student-builder-group" target="_blank" rel="noreferrer" className="text-gold-300 underline">@AWS Student Builder Group</a> in your post.</li>
          <li>Make sure the post is set to <strong className="text-white">public</strong>.</li>
          <li>Paste the post link below and submit.</li>
        </ol>
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          className="w-full min-w-0 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[16px] text-slate-200 outline-none transition focus:border-gold-400 sm:text-sm"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Paste your LinkedIn post link here"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <button disabled={busy} className="btn-shine rounded-xl bg-gradient-to-r from-neon-500 to-gold-400 px-6 py-3 text-sm font-bold text-black shadow-[0_0_18px_rgba(255,31,142,.4)] transition hover:brightness-110 disabled:opacity-60">
          {busy ? "Submitting..." : "Submit my LinkedIn post"}
        </button>
        <p className="text-[11px] text-slate-500">You can submit the link only once. The admin reviews it and sends the credits code by email.</p>
      </form>
    </div>
  );
}
