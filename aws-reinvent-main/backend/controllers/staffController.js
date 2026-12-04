import { z } from "zod";
import { Application, CheckIn, Checkpoint, Decision, ScanEvent, User, getSettings } from "../models/index.js";
import { sendDecisionEmail, sendCustomEmail, sendModeratorInviteEmail, sendCreditsApprovedEmail, sendCreditsRejectedEmail, sendCreditsNotificationEmail } from "../utils/emailService.js";
import { newAttendeeId, sha256 } from "../utils/security.js";
import { adminEmails } from "../middlewares/auth.js";

/* ------------------------------ helpers ------------------------------ */

/** Assigns an attendee ID, retrying on the (very unlikely) duplicate. */
async function ensureAttendeeId(id) {
  for (let i = 0; i < 5; i++) {
    try {
      const updated = await Application.findOneAndUpdate(
        { _id: id, attendee_id: { $exists: false } },
        { $set: { attendee_id: newAttendeeId() } },
        { new: true }
      );
      if (updated) return updated;
      return await Application.findById(id); // already has one
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  throw new Error("Could not allocate an attendee ID");
}

const emailOf = async (userId) => (userId ? (await User.findById(userId).select("email"))?.email ?? null : null);

/* ------------------------------ applications ------------------------------ */

export const listApplications = async (_req, res) => {
  const rows = await Application.find().sort({ submitted_at: -1 }).limit(5000);
  res.json({ applications: rows.map((r) => r.toJSON()) });
};

const reviewSchema = z.object({ status: z.enum(["accepted", "rejected", "pending"]), note: z.string().max(500).optional() });

export const review = async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Bad status" });
  const { status, note } = parsed.data;

  const before = await Application.findById(req.params.id);
  if (!before) return res.status(404).json({ success: false, message: "Application not found" });

  await Application.updateOne({ _id: before._id }, { $set: { status, reviewed_by: req.user._id, reviewed_at: new Date() } });
  let app = await Application.findById(before._id);
  if (status === "accepted") app = await ensureAttendeeId(before._id);
  await Decision.create({ application: before._id, reviewer: req.user._id, decision: status, note });

  // Email the applicant only when the decision actually changed. A mail failure never blocks the review.
  if (before.status !== status && (status === "accepted" || status === "rejected")) {
    sendDecisionEmail(app.toJSON(), status).catch((e) => console.error("decision email failed:", e.message));
  }
  res.json({ success: true, application: app.toJSON() });
};

/** Admin: permanently delete a registration and its check-ins (the person can register again). */
export const deleteApplication = async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ success: false, message: "Application not found" });
  await Promise.all([
    CheckIn.deleteMany({ application: app._id }),
    Decision.deleteMany({ application: app._id }),
    ScanEvent.updateMany({ application: app._id }, { $unset: { application: 1 } }),
  ]);
  await app.deleteOne();
  console.log(JSON.stringify({ t: new Date().toISOString(), event: "application.deleted", by: String(req.user._id), attendee_id: app.attendee_id ?? null }));
  res.json({ success: true });
};

export const generatePass = async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ success: false, message: "Application not found" });
  if (app.status !== "accepted") return res.status(400).json({ success: false, message: "Application is not accepted" });
  const updated = await ensureAttendeeId(app._id);
  res.json({ success: true, attendee_id: updated.attendee_id });
};

export const backfillPasses = async (_req, res) => {
  const missing = await Application.find({ status: "accepted", attendee_id: { $exists: false } }).select("_id");
  for (const m of missing) await ensureAttendeeId(m._id);
  res.json({ success: true, count: missing.length });
};

/** Reject every pending application at once. Only pending ones are touched. */
export const rejectAllPending = async (req, res) => {
  const pending = await Application.find({ status: "pending" }).select("_id email full_name");
  if (pending.length === 0) return res.json({ success: true, count: 0 });
  await Application.updateMany({ status: "pending" }, { $set: { status: "rejected", reviewed_by: req.user._id, reviewed_at: new Date() } });
  await Decision.insertMany(pending.map((a) => ({ application: a._id, reviewer: req.user._id, decision: "rejected", note: "Bulk reject – seats full" })));
  pending.forEach((a) => sendDecisionEmail(a, "rejected").catch((e) => console.error("bulk reject email:", e.message)));
  console.log(JSON.stringify({ t: new Date().toISOString(), event: "bulk_reject", by: String(req.user._id), count: pending.length }));
  res.json({ success: true, count: pending.length });
};

/* ------------------------------ check-in points ------------------------------ */

const toCheckpoint = (c, count) => ({
  id: String(c._id),
  name: c.name,
  active: c.active,
  is_entry: c.is_entry,
  created_at: c.createdAt,
  ...(count !== undefined ? { checked_in: count } : {}),
});

/** Admin sees every point; moderators only see the active ones. */
export const listCheckpoints = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { active: true };
  const points = await Checkpoint.find(filter).sort({ is_entry: -1, createdAt: 1 });
  const counts = await CheckIn.aggregate([{ $group: { _id: "$checkpoint", n: { $sum: 1 } } }]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ checkpoints: points.map((c) => toCheckpoint(c, byId.get(String(c._id)) ?? 0)) });
};

const nameSchema = z.string().trim().min(2, "Name is too short").max(60);

export const createCheckpoint = async (req, res) => {
  const parsed = nameSchema.safeParse(req.body?.name);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Enter a name between 2 and 60 characters." });
  const c = await Checkpoint.create({ name: parsed.data, active: true, created_by: req.user._id });
  res.status(201).json({ success: true, checkpoint: toCheckpoint(c, 0) });
};

const updateCheckpointSchema = z.object({ name: nameSchema.optional(), active: z.boolean().optional() });

export const updateCheckpoint = async (req, res) => {
  const parsed = updateCheckpointSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid update" });
  const c = await Checkpoint.findByIdAndUpdate(req.params.id, { $set: parsed.data }, { new: true });
  if (!c) return res.status(404).json({ success: false, message: "Check-in point not found" });
  res.json({ success: true, checkpoint: toCheckpoint(c) });
};

export const deleteCheckpoint = async (req, res) => {
  const c = await Checkpoint.findById(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: "Check-in point not found" });
  if (c.is_entry) return res.status(400).json({ success: false, message: "The main event check-in cannot be deleted. Turn it off instead." });
  if (await CheckIn.exists({ checkpoint: c._id })) {
    return res.status(400).json({ success: false, message: "People are already checked in here. Turn it off instead of deleting." });
  }
  await c.deleteOne();
  res.json({ success: true });
};

/* ------------------------------ check-in ------------------------------ */

const checkInSchema = z.object({ payload: z.string().max(500), checkpoint_id: z.string().regex(/^[a-f0-9]{24}$/i) });

export const checkIn = async (req, res) => {
  const parsed = checkInSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, result: "error", message: "Choose a check-in point first.", failure_reason: "Missing or invalid check-in point." });
  }
  const cp = await Checkpoint.findById(parsed.data.checkpoint_id);
  // Moderators may only scan at active points; the admin may scan anywhere.
  if (!cp || (!cp.active && req.user.role !== "admin")) {
    return res.status(400).json({ success: false, result: "error", message: "This check-in point is closed.", failure_reason: "Ask the admin to turn it on." });
  }
  const label = cp.name.toUpperCase();
  const payload = parsed.data.payload.trim();
  const hash = payload ? sha256(payload) : undefined;
  const log = (fields) => ScanEvent.create({ scanned_by: req.user._id, checkpoint: cp._id, raw_payload_hash: hash, ...fields });

  if (!payload) {
    await log({ scan_result: "invalid_qr", failure_reason: "Empty QR payload" });
    return res.json({ success: false, result: "invalid_qr", checkpoint: cp.name, message: "INVALID QR CODE — CHECK-IN DENIED", failure_reason: "Empty QR code payload." });
  }

  const candidate = (/(REIM-[A-Za-z0-9]+)/i.exec(payload)?.[1] ?? payload).toUpperCase().slice(0, 40);
  const app = await Application.findOne({ attendee_id: candidate });

  if (!app) {
    await log({ attendee_id: candidate, scan_result: "invalid_qr", failure_reason: "Unrecognized Attendee ID" });
    return res.json({ success: false, result: "invalid_qr", checkpoint: cp.name, message: "INVALID QR CODE — CHECK-IN DENIED", failure_reason: `Attendee identifier "${candidate}" not found in registration database.` });
  }

  const attendee = (a, at, byId, byEmail) => ({
    id: String(a._id),
    attendee_id: a.attendee_id,
    full_name: a.full_name,
    email: a.email,
    builder_id: a.builder_id,
    college: a.college,
    food_preference: a.food_preference ?? null,
    status: a.status,
    checked_in_at: at ?? null,
    checked_in_by: byId ? String(byId) : null,
    checked_in_by_email: byEmail ?? null,
  });

  if (app.status !== "accepted") {
    await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "not_approved", failure_reason: `Application status: ${app.status}` });
    return res.json({
      success: false, result: "not_approved", checkpoint: cp.name, message: "APPLICATION NOT APPROVED",
      failure_reason: `Applicant status is ${app.status}. Only confirmed/accepted attendees are eligible.`,
      attendee: { attendee_id: app.attendee_id, full_name: app.full_name, status: app.status },
    });
  }

  // Atomic: the unique (application, checkpoint) index lets only one scan win.
  try {
    const rec = await CheckIn.create({ application: app._id, checkpoint: cp._id, by: req.user._id });
    if (cp.is_entry) {
      await Application.updateOne({ _id: app._id, checked_in_at: { $exists: false } }, { $set: { checked_in_at: rec.at, checked_in_by: req.user._id } });
    }
    await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "checked_in" });
    return res.json({ success: true, result: "checked_in", checkpoint: cp.name, message: `${label}: CHECKED IN`, attendee: attendee(app, rec.at, req.user._id, req.user.email) });
  } catch (err) {
    if (err?.code !== 11000) throw err;
    const prev = await CheckIn.findOne({ application: app._id, checkpoint: cp._id });
    await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "duplicate", failure_reason: `Already checked in at ${cp.name} (${prev?.at?.toISOString()})` });
    return res.json({ success: false, result: "duplicate", checkpoint: cp.name, message: `${label}: ALREADY CHECKED IN`, attendee: attendee(app, prev?.at, prev?.by, await emailOf(prev?.by)) });
  }
};

const cpFilter = (req) => (/^[a-f0-9]{24}$/i.test(String(req.query.checkpoint || "")) ? { checkpoint: req.query.checkpoint } : {});

export const scanEvents = async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 2000);
  const events = await ScanEvent.find(cpFilter(req)).sort({ scanned_at: -1 }).limit(limit).lean();

  const appIds = [...new Set(events.map((e) => e.application).filter(Boolean).map(String))];
  const apps = await Application.find({ _id: { $in: appIds } }).lean();
  const appById = new Map(apps.map((a) => [String(a._id), a]));
  const cps = await Checkpoint.find().lean();
  const cpById = new Map(cps.map((c) => [String(c._id), c.name]));
  const checkins = await CheckIn.find({ application: { $in: appIds } }).lean();
  const ciKey = (a, c) => `${a}:${c}`;
  const ciBy = new Map(checkins.map((c) => [ciKey(c.application, c.checkpoint), c]));
  const userIds = [...new Set([...events.map((e) => e.scanned_by), ...checkins.map((c) => c.by)].filter(Boolean).map(String))];
  const users = await User.find({ _id: { $in: userIds } }).select("email").lean();
  const emailById = new Map(users.map((u) => [String(u._id), u.email]));

  res.json({
    records: events.map((e) => {
      const a = e.application ? appById.get(String(e.application)) : null;
      const ci = a && e.checkpoint ? ciBy.get(ciKey(a._id, e.checkpoint)) : null;
      return {
        event_id: String(e._id),
        scanned_at: e.scanned_at,
        scan_result: e.scan_result,
        checkpoint_name: e.checkpoint ? cpById.get(String(e.checkpoint)) ?? "Deleted point" : "Event check-in",
        failure_reason: e.failure_reason ?? null,
        raw_payload_hash: e.raw_payload_hash ?? null,
        scanner_user_id: e.scanned_by ? String(e.scanned_by) : null,
        scanner_email: e.scanned_by ? emailById.get(String(e.scanned_by)) ?? null : null,
        attendee_id: e.attendee_id ?? a?.attendee_id ?? null,
        applicant_id: a ? String(a._id) : null,
        full_name: a?.full_name ?? null,
        email: a?.email ?? null,
        builder_id: a?.builder_id ?? null,
        college: a?.college ?? null,
        application_status: a?.status ?? null,
        checked_in_at: ci?.at ?? null,
        checked_in_by: ci?.by ? String(ci.by) : null,
        checked_in_by_email: ci?.by ? emailById.get(String(ci.by)) ?? null : null,
      };
    }),
  });
};

export const checkInStats = async (req, res) => {
  const f = cpFilter(req);
  const [total_registrations, accepted_count, unique_checked_in, total_scans, successful_scans, duplicate_scans, invalid_scans, not_approved_scans] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ status: "accepted" }),
    f.checkpoint ? CheckIn.countDocuments(f) : Application.countDocuments({ checked_in_at: { $exists: true } }),
    ScanEvent.countDocuments(f),
    ScanEvent.countDocuments({ ...f, scan_result: "checked_in" }),
    ScanEvent.countDocuments({ ...f, scan_result: "duplicate" }),
    ScanEvent.countDocuments({ ...f, scan_result: "invalid_qr" }),
    ScanEvent.countDocuments({ ...f, scan_result: "not_approved" }),
  ]);
  res.json({ total_registrations, accepted_count, unique_checked_in, total_scans, successful_scans, duplicate_scans, invalid_scans, not_approved_scans });
};
/* ------------------------------ admin only ------------------------------ */

export const listModerators = async (_req, res) => {
  const mods = await User.find({ role: "moderator" }).sort({ updatedAt: -1 });
  res.json({ moderators: mods.map((m) => ({ user_id: String(m._id), email: m.email, added_at: m.updatedAt })) });
};

const oneEmail = z.string().trim().toLowerCase().email().max(254);

/** Accepts { email } or { emails: "a@x.com, b@y.com\nc@z.com" } (up to 50 at once). */
export const addModerator = async (req, res) => {
  const raw = typeof req.body?.emails === "string" ? req.body.emails : typeof req.body?.email === "string" ? req.body.email : "";
  const list = [...new Set(raw.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
  if (list.length === 0) return res.status(400).json({ success: false, message: "Enter at least one email address." });
  if (list.length > 50) return res.status(400).json({ success: false, message: "Add at most 50 at a time." });
  const invalid = list.filter((x) => !oneEmail.safeParse(x).success);
  if (invalid.length) return res.status(400).json({ success: false, message: `Not a valid email: ${invalid.slice(0, 3).join(", ")}` });

  const admins = new Set(adminEmails());
  const added = [], skipped = [];
  for (const email of list) {
    if (admins.has(email)) { skipped.push(email); continue; }
    // They can sign in with an email code straight away; no prior sign-in needed.
    const before = await User.findOneAndUpdate({ email }, { $set: { role: "moderator" } }, { upsert: true });
    added.push(email);
    // Notify only people who were not already moderators. A mail failure never blocks the change.
    if (before?.role !== "moderator") {
      sendModeratorInviteEmail(email).catch((e) => console.error("moderator invite email failed:", e.message));
    }
  }
  res.json({ success: true, added, skipped });
};
export const removeModerator = async (req, res) => {
  await User.updateOne({ _id: req.params.id, role: "moderator" }, { $set: { role: "attendee" } });
  res.json({ success: true });
};

/* ------------------------------ bulk email ------------------------------ */

const bulkEmailSchema = z.object({
  audience: z.enum(["accepted", "rejected", "pending", "all"]),
  subject: z.string().trim().min(2).max(200),
  body: z.string().trim().min(10).max(8000),
  test_only: z.boolean().default(false),
});

/** Send a custom email to a filtered set of applicants (or just to the admin as a test). */
export const sendBulkEmail = async (req, res) => {
  const parsed = bulkEmailSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || "Invalid request" });
  const { audience, subject, body, test_only } = parsed.data;

  const filter = audience === "all" ? {} : { status: audience };
  const bulkTestName = req.user.email.split("@")[0].replace(/\d+.*$/, "").replace(/[._-]/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase()) || "Admin";
  const recipients = test_only
    ? [{ email: req.user.email, full_name: bulkTestName }]
    : await Application.find(filter).select("email full_name").lean();

  if (recipients.length === 0) return res.json({ success: true, sent: 0, message: "No recipients match that audience." });

  res.json({ success: true, sent: recipients.length, preview: recipients.slice(0, 5).map((r) => r.email) });

  // Send in the background — after the HTTP response so the request doesn't time out for 400 emails.
  (async () => {
    let ok = 0, failed = 0;
    for (const r of recipients) {
      try {
        await sendCustomEmail({ to: r.email, full_name: r.full_name, subject, body });
        ok++;
      } catch (e) {
        failed++;
        console.error("bulk email failed:", r.email, e.message);
      }
      // 10 per second → stays under SES's default 14/s sending rate.
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    console.log(JSON.stringify({ t: new Date().toISOString(), event: "bulk_email", by: String(req.user._id), audience, subject, sent: ok, failed }));
  })();
};

/** Admin: clear a credits claim so the attendee can re-submit (or to remove stale data). */
export const deleteCreditsClaim = async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ success: false, message: "Application not found." });
  app.credits_post_url = undefined;
  app.credits_post_submitted_at = undefined;
  app.credits_status = undefined;
  app.credits_reviewed_at = undefined;
  app.credits_reviewed_by = undefined;
  app.credits_code = undefined;
  await app.save();
  console.log(JSON.stringify({ t: new Date().toISOString(), event: "credits_claim_deleted", app_id: String(app._id), by: String(req.user._id) }));
  res.json({ success: true });
};

/** Notify all accepted attendees about the $25 credits claim. */
export const notifyCredits = async (req, res) => {
  const { test_only } = req.body ?? {};
  const statusUrl = `${process.env.SITE_URL || "https://reinvent.awsmysuru.in"}/status`;
  const all = await Application.find({ status: "accepted" }).select("email full_name").lean();
  const testName = req.user.email.split("@")[0].replace(/\d+.*$/, "").replace(/[._-]/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase()) || "Admin";
  const recipients = test_only ? [{ email: req.user.email, full_name: testName }] : all;
  res.json({ success: true, sent: recipients.length });
  (async () => {
    for (const r of recipients) {
      await sendCreditsNotificationEmail({ to: r.email, full_name: r.full_name, statusUrl }).catch((e) => console.error("credits notify:", e.message));
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    console.log(JSON.stringify({ t: new Date().toISOString(), event: "credits_notify_sent", by: String(req.user._id), count: recipients.length, test_only: !!test_only }));
  })();
};

const LI_POST = /^https:\/\/www\.linkedin\.com\/(posts|feed\/update|pulse|in\/)[\w\-/.%?=&#]+$/i; // kept for reference but not used

/** Attendee submits their LinkedIn post URL. Only accepted attendees; can only submit once. */
export const submitCredentialsClaim = async (req, res) => {
  // Accept any non-empty URL — no regex check so mobile-app links and
  // new LinkedIn URL formats don't get rejected.
  const raw = String(req.body?.linkedin_post_url ?? "").trim();
  if (!raw || raw.length > 500) return res.status(400).json({ success: false, message: "Paste a URL (up to 500 characters)." });
  // Minimal safety: must start with http(s):// — no javascript: or data: URIs.
  if (!/^https?:\/\//i.test(raw)) return res.status(400).json({ success: false, message: "The link must start with https://." });
  const app = await Application.findOne({ user: req.user._id });
  if (!app) return res.status(404).json({ success: false, message: "No registration found." });
  if (app.status !== "accepted") return res.status(403).json({ success: false, message: "Only confirmed attendees can claim credits." });
  if (app.credits_post_url) return res.status(409).json({ success: false, message: "You have already submitted a post. Wait for the admin to review it." });
  app.credits_post_url = raw;
  app.credits_post_submitted_at = new Date();
  app.credits_status = "pending_review";
  await app.save();
  res.json({ success: true, credits_status: "pending_review" });
};

/** Admin: list all pending-review claims (or a specific one). */
export const listCreditsClaims = async (req, res) => {
  const filter = req.query.status ? { credits_status: req.query.status } : { credits_status: { $exists: true } };
  const claims = await Application.find(filter).sort({ credits_post_submitted_at: -1 }).select("id email full_name credits_post_url credits_post_submitted_at credits_status credits_code credits_reviewed_at attendee_id").lean();
  res.json({ claims: claims.map((c) => ({ ...c, id: String(c._id) })) });
};

const reviewCreditsSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  credits_code: z.string().trim().max(100).optional(),
});

/** Admin: approve (with a promo code) or reject a claim. */
export const reviewCreditsClaim = async (req, res) => {
  const parsed = reviewCreditsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Provide decision (approved/rejected) and a credits_code when approving." });
  const { decision, credits_code } = parsed.data;
  if (decision === "approved" && !credits_code) return res.status(400).json({ success: false, message: "Paste a credits code before approving." });
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ success: false, message: "Application not found." });
  if (!app.credits_post_url) return res.status(400).json({ success: false, message: "This applicant has not submitted a claim." });
  if (app.credits_status !== "pending_review") return res.status(409).json({ success: false, message: "This claim has already been reviewed." });
  app.credits_status = decision;
  app.credits_reviewed_at = new Date();
  app.credits_reviewed_by = req.user._id;
  if (decision === "approved") app.credits_code = credits_code;
  await app.save();
  if (decision === "approved") {
    sendCreditsApprovedEmail({ to: app.email, full_name: app.full_name, credits_code }).catch((e) => console.error("credits approved email:", e.message));
  } else {
    sendCreditsRejectedEmail({ to: app.email, full_name: app.full_name }).catch((e) => console.error("credits rejected email:", e.message));
  }
  console.log(JSON.stringify({ t: new Date().toISOString(), event: `credits_${decision}`, app_id: String(app._id), by: String(req.user._id) }));
  res.json({ success: true, credits_status: decision });
};

const settingsSchema = z.object({
  applications_open: z.boolean().optional(),
  whatsapp_group_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Link must start with https://").optional(),
});

export const getAdminSettings = async (_req, res) => {
  const s = await getSettings();
  res.json({ applications_open: s.applications_open, whatsapp_group_url: s.whatsapp_group_url });
};

export const updateSettings = async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || "Invalid settings" });
  const s = await getSettings();
  Object.assign(s, parsed.data);
  await s.save();
  res.json({ success: true, applications_open: s.applications_open, whatsapp_group_url: s.whatsapp_group_url });
};
