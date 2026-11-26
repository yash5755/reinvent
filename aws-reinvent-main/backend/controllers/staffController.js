import { z } from "zod";
import { Application, Decision, ScanEvent, User, getSettings } from "../models/index.js";
import { sendDecisionEmail } from "../utils/emailService.js";
import { newAttendeeId, sha256 } from "../utils/security.js";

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

/* ------------------------------ check-in ------------------------------ */

const checkInSchema = z.object({ payload: z.string().max(500) });

export const checkIn = async (req, res) => {
  const parsed = checkInSchema.safeParse(req.body);
  const payload = (parsed.success ? parsed.data.payload : "").trim();
  const hash = payload ? sha256(payload) : undefined;
  const log = (fields) => ScanEvent.create({ scanned_by: req.user._id, raw_payload_hash: hash, ...fields });

  if (!payload) {
    await log({ scan_result: "invalid_qr", failure_reason: "Empty QR payload" });
    return res.json({ success: false, result: "invalid_qr", message: "INVALID QR CODE — CHECK-IN DENIED", failure_reason: "Empty QR code payload." });
  }

  const candidate = (/(REIM-[A-Za-z0-9]+)/i.exec(payload)?.[1] ?? payload).toUpperCase().slice(0, 40);
  const app = await Application.findOne({ attendee_id: candidate });

  if (!app) {
    await log({ attendee_id: candidate, scan_result: "invalid_qr", failure_reason: "Unrecognized Attendee ID" });
    return res.json({ success: false, result: "invalid_qr", message: "INVALID QR CODE — CHECK-IN DENIED", failure_reason: `Attendee identifier "${candidate}" not found in registration database.` });
  }

  const attendee = (a, byEmail) => ({
    id: String(a._id),
    attendee_id: a.attendee_id,
    full_name: a.full_name,
    email: a.email,
    builder_id: a.builder_id,
    college: a.college,
    status: a.status,
    checked_in_at: a.checked_in_at,
    checked_in_by: a.checked_in_by ? String(a.checked_in_by) : null,
    checked_in_by_email: byEmail ?? null,
  });

  if (app.status !== "accepted") {
    await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "not_approved", failure_reason: `Application status: ${app.status}` });
    return res.json({
      success: false, result: "not_approved", message: "APPLICATION NOT APPROVED",
      failure_reason: `Applicant status is ${app.status}. Only confirmed/accepted attendees are eligible for entry.`,
      attendee: { attendee_id: app.attendee_id, full_name: app.full_name, status: app.status },
    });
  }

  // Atomic: only one scan can flip checked_in_at from empty to a time.
  const now = new Date();
  const updated = await Application.findOneAndUpdate(
    { _id: app._id, status: "accepted", checked_in_at: { $exists: false } },
    { $set: { checked_in_at: now, checked_in_by: req.user._id } },
    { new: true }
  );

  if (!updated) {
    const current = await Application.findById(app._id);
    await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "duplicate", failure_reason: `Already checked in at ${current?.checked_in_at?.toISOString()}` });
    return res.json({ success: false, result: "duplicate", message: "ALREADY CHECKED IN", attendee: attendee(current, await emailOf(current?.checked_in_by)) });
  }

  await log({ attendee_id: app.attendee_id, application: app._id, scan_result: "checked_in" });
  res.json({ success: true, result: "checked_in", message: "CHECK-IN SUCCESSFUL", attendee: attendee(updated, req.user.email) });
};

export const scanEvents = async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 2000);
  const events = await ScanEvent.find().sort({ scanned_at: -1 }).limit(limit).lean();

  const appIds = [...new Set(events.map((e) => e.application).filter(Boolean).map(String))];
  const apps = await Application.find({ _id: { $in: appIds } }).lean();
  const appById = new Map(apps.map((a) => [String(a._id), a]));
  const userIds = [...new Set([...events.map((e) => e.scanned_by), ...apps.map((a) => a.checked_in_by)].filter(Boolean).map(String))];
  const users = await User.find({ _id: { $in: userIds } }).select("email").lean();
  const emailById = new Map(users.map((u) => [String(u._id), u.email]));

  res.json({
    records: events.map((e) => {
      const a = e.application ? appById.get(String(e.application)) : null;
      return {
        event_id: String(e._id),
        scanned_at: e.scanned_at,
        scan_result: e.scan_result,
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
        checked_in_at: a?.checked_in_at ?? null,
        checked_in_by: a?.checked_in_by ? String(a.checked_in_by) : null,
        checked_in_by_email: a?.checked_in_by ? emailById.get(String(a.checked_in_by)) ?? null : null,
      };
    }),
  });
};

export const checkInStats = async (_req, res) => {
  const [total_registrations, accepted_count, unique_checked_in, total_scans, successful_scans, duplicate_scans, invalid_scans, not_approved_scans] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ status: "accepted" }),
    Application.countDocuments({ checked_in_at: { $exists: true } }),
    ScanEvent.countDocuments(),
    ScanEvent.countDocuments({ scan_result: "checked_in" }),
    ScanEvent.countDocuments({ scan_result: "duplicate" }),
    ScanEvent.countDocuments({ scan_result: "invalid_qr" }),
    ScanEvent.countDocuments({ scan_result: "not_approved" }),
  ]);
  res.json({ total_registrations, accepted_count, unique_checked_in, total_scans, successful_scans, duplicate_scans, invalid_scans, not_approved_scans });
};

/* ------------------------------ admin only ------------------------------ */

export const listModerators = async (_req, res) => {
  const mods = await User.find({ role: "moderator" }).sort({ updatedAt: -1 });
  res.json({ moderators: mods.map((m) => ({ user_id: String(m._id), email: m.email, added_at: m.updatedAt })) });
};

const emailSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export const addModerator = async (req, res) => {
  const parsed = emailSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Enter a valid email address." });
  const { email } = parsed.data;
  const existing = await User.findOne({ email });
  if (existing?.role === "admin") return res.status(400).json({ success: false, message: "User is already an administrator." });
  if (existing?.role === "moderator") return res.json({ success: true });
  // They can sign in with an email code straight away; no prior sign-in needed.
  await User.findOneAndUpdate({ email }, { $set: { role: "moderator" } }, { upsert: true });
  res.json({ success: true });
};

export const removeModerator = async (req, res) => {
  await User.updateOne({ _id: req.params.id, role: "moderator" }, { $set: { role: "attendee" } });
  res.json({ success: true });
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
