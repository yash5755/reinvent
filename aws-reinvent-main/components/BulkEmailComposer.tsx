"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";

type Audience = "accepted" | "rejected" | "pending" | "all";

const AUDIENCE_LABELS: Record<Audience, string> = {
  accepted: "Confirmed attendees",
  rejected: "Rejected applicants",
  pending: "Still pending",
  all: "Everyone",
};

const TEMPLATES: { label: string; subject: string; body: string }[] = [
  {
    label: "Reminder: event is tomorrow!",
    subject: "See you tomorrow — AWS re:Invent Watch & Build Party, Mysuru",
    body: `Hi {{name}},

Just a quick reminder that the AWS re:Invent Watch & Build Party, Mysuru is happening tomorrow!

📅 Fri, 4 December 2026
🕠 5:30 PM to 9:30 PM IST
📍 Atmosphere, Mysuru
🗺️ https://maps.app.goo.gl/tjxNPh26W1gfWRZ49

Please carry:
• Your attendee QR pass (open it at reinvent.awsmysuru.in/status)
• A charged laptop for the hands-on build session
• Your AWS Builder ID

We'll be watching selected re:Invent keynote moments together and running a hands-on AWS build challenge. Can't wait to see you there!

If you have any questions, reply to this email or write to awscloudclub@vvce.ac.in.

See you tomorrow,
AWS Student Builder Group, VVCE, Mysuru`,
  },
  {
    label: "Session & agenda details",
    subject: "What to expect — re:Invent Watch & Build Party, Mysuru",
    body: `Hi {{name}},

Here is what we have planned for the re:Invent Watch & Build Party in Mysuru:

5:30 PM – Welcome & registration
  Pick up your badge and settle in.

6:00 PM – AWS re:Invent keynote screening
  Watch selected re:Invent announcements live together.

7:00 PM – Hands-on build session
  Team up and build something real using AWS. Credits will be provided for the session.

8:30 PM – Community connect & trivia
  Meet fellow builders and test your cloud knowledge.

9:00 PM – Swag, group photo & wrap-up

📍 Atmosphere, Mysuru | 5:30 PM – 9:30 PM IST | 4 Dec 2026

Bring a charged laptop and your AWS Builder ID.

— AWS Student Builder Group, VVCE, Mysuru`,
  },
  {
    label: "Custom message",
    subject: "",
    body: "",
  },
];

export default function BulkEmailComposer({ adminEmail }: { adminEmail: string }) {
  const [audience, setAudience] = useState<Audience>("accepted");
  const [tplIdx, setTplIdx] = useState(0);
  const [subject, setSubject] = useState(TEMPLATES[0].subject);
  const [body, setBody] = useState(TEMPLATES[0].body);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{ sent: number; preview: string[] } | null>(null);

  function pickTemplate(idx: number) {
    setTplIdx(idx);
    if (idx < TEMPLATES.length - 1) {
      setSubject(TEMPLATES[idx].subject);
      setBody(TEMPLATES[idx].body);
    }
  }

  async function send(testOnly: boolean) {
    if (!subject.trim() || !body.trim()) { toast.error("Subject and message are required."); return; }
    setBusy(true);
    setLastResult(null);
    try {
      const r = await api<{ sent: number; preview: string[] }>("/admin/send-email", {
        method: "POST",
        body: { audience, subject: subject.trim(), body: body.trim(), test_only: testOnly },
      });
      setLastResult(r);
      toast.success(testOnly ? `Test email sent to ${adminEmail}` : `Sending to ${r.sent} recipients — this runs in the background.`);
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  }

  return (
    <section className="rounded-xl border border-gold-400/30 bg-panel p-5 space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-white">Compose &amp; send email</h2>
        <p className="mt-0.5 text-xs text-slate-400">Write a message and send it to any group of applicants. Use <code className="rounded bg-white/10 px-1">{"{{name}}"}</code> to personalise with the recipient&apos;s name. The venue and time are added automatically at the bottom.</p>
      </div>

      {/* Template picker */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-slate-400 mb-1.5">Quick template</label>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t, i) => (
            <button key={t.label} type="button" onClick={() => pickTemplate(i)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${tplIdx === i ? "border-gold-400 bg-gold-400 text-black" : "border-white/15 text-slate-300 hover:border-gold-400/50"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Audience */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-slate-400 mb-1.5">Send to</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.entries(AUDIENCE_LABELS) as [Audience, string][]).map(([a, label]) => (
            <button key={a} type="button" onClick={() => setAudience(a)}
              className={`rounded-xl border py-2 text-sm font-semibold transition ${audience === a ? "border-gold-400 bg-gold-400/15 text-gold-200" : "border-white/10 text-slate-300 hover:border-gold-400/40"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-slate-400 mb-1.5">Subject</label>
        <input className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[16px] text-white outline-none focus:border-gold-400 sm:text-sm" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Email subject" />
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-slate-400 mb-1.5">Message</label>
        <textarea rows={16} className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[16px] font-mono text-sm text-slate-200 outline-none focus:border-gold-400" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Your message..." />
        <p className="mt-1 text-[11px] text-slate-500">{body.length} characters</p>
      </div>

      {/* Send buttons */}
      <div className="flex flex-wrap gap-3 items-center border-t border-white/10 pt-4">
        <button type="button" disabled={busy} onClick={() => send(true)}
          className="rounded-xl border border-gold-400/60 bg-gold-400/10 px-5 py-2.5 text-sm font-semibold text-gold-200 transition hover:bg-gold-400/20 disabled:opacity-50">
          {busy ? "Sending..." : `🧪 Send test to ${adminEmail}`}
        </button>
        <button type="button" disabled={busy} onClick={() => send(false)}
          className="btn-shine rounded-xl bg-gradient-to-r from-neon-500 to-gold-400 px-5 py-2.5 text-sm font-bold text-black shadow-[0_0_18px_rgba(255,31,142,.4)] transition hover:brightness-110 disabled:opacity-50">
          {busy ? "Sending..." : `📨 Send to all ${AUDIENCE_LABELS[audience].toLowerCase()}`}
        </button>
        {lastResult && (
          <span className="text-xs text-green-300">
            ✓ Dispatched to {lastResult.sent} recipient{lastResult.sent !== 1 ? "s" : ""}
            {lastResult.preview.length ? ` — first few: ${lastResult.preview.join(", ")}` : ""}
          </span>
        )}
      </div>
    </section>
  );
}
