import mongoose from "mongoose";

const { Schema } = mongoose;

/* ---------- User (one per verified email; role controls staff access) ---------- */
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ["attendee", "moderator", "admin"], default: "attendee" },
  },
  { timestamps: true }
);

/* ---------- One-time codes (hashed). TTL removes them after 10 minutes. ---------- */
const otpSchema = new Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  otp: { type: String, required: true }, // HMAC of the code
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 600 },
});

/* ---------- Registration ---------- */
const applicationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    full_name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true },
    city: { type: String, trim: true, maxlength: 100 },
    college: { type: String, trim: true, maxlength: 150 },
    year_of_study: { type: String, trim: true },
    branch: { type: String, trim: true, maxlength: 100 },
    builder_id: { type: String, required: true, trim: true, maxlength: 100 },
    food_preference: { type: String, enum: ["Veg", "Non-veg"] },
    linkedin_url: { type: String, trim: true, maxlength: 200 },
    consent: { type: Boolean, default: false },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending", index: true },
    // Left undefined until accepted. Sparse so many documents can have no value.
    attendee_id: { type: String, unique: true, sparse: true },
    reviewed_by: { type: Schema.Types.ObjectId, ref: "User" },
    reviewed_at: Date,
    checked_in_at: Date,
    checked_in_by: { type: Schema.Types.ObjectId, ref: "User" },
    // $25 AWS credits claim (attendee posts on LinkedIn after the event).
    credits_post_url: { type: String, trim: true, maxlength: 500 },
    credits_post_submitted_at: Date,
    // admin decision: "pending_review" | "approved" | "rejected"
    credits_status: { type: String, enum: ["pending_review", "approved", "rejected"], index: true },
    credits_reviewed_at: Date,
    credits_reviewed_by: { type: Schema.Types.ObjectId, ref: "User" },
    credits_code: { type: String, trim: true, maxlength: 100 }, // the promo code the admin pastes
  },
  { timestamps: { createdAt: "submitted_at", updatedAt: "updated_at" } }
);

applicationSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    ret.user_id = String(ret.user);
    delete ret._id;
    delete ret.__v;
    delete ret.user;
    return ret;
  },
});

/* ---------- Audit trail of review decisions ---------- */
const decisionSchema = new Schema({
  application: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  reviewer: { type: Schema.Types.ObjectId, ref: "User", required: true },
  decision: { type: String, required: true },
  note: String,
  decided_at: { type: Date, default: Date.now },
});

/* ---------- Check-in points created by the admin (Event entry, Swag, Lunch, ...) ---------- */
const checkpointSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Only active points are shown to moderators.
    active: { type: Boolean, default: true },
    // The entry point also sets application.checked_in_at (shown on passes and in the admin table).
    is_entry: { type: Boolean, default: false },
    created_by: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

/* ---------- One record per attendee per check-in point (the unique index makes it atomic) ---------- */
const checkInSchema = new Schema({
  application: { type: Schema.Types.ObjectId, ref: "Application", required: true },
  checkpoint: { type: Schema.Types.ObjectId, ref: "Checkpoint", required: true, index: true },
  at: { type: Date, default: Date.now },
  by: { type: Schema.Types.ObjectId, ref: "User" },
});
checkInSchema.index({ application: 1, checkpoint: 1 }, { unique: true });

/* ---------- Every QR scan attempt ---------- */
const scanEventSchema = new Schema({
  attendee_id: String,
  checkpoint: { type: Schema.Types.ObjectId, ref: "Checkpoint", index: true },
  application: { type: Schema.Types.ObjectId, ref: "Application" },
  scanned_by: { type: Schema.Types.ObjectId, ref: "User" },
  scanned_at: { type: Date, default: Date.now, index: true },
  scan_result: { type: String, required: true, enum: ["checked_in", "duplicate", "invalid_qr", "not_approved", "error"] },
  failure_reason: String,
  raw_payload_hash: String,
});

/* ---------- Event settings (single document) ---------- */
const settingSchema = new Schema({
  key: { type: String, default: "event", unique: true },
  applications_open: { type: Boolean, default: true },
  whatsapp_group_url: { type: String, default: "" },
});

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const User = model("User", userSchema);
export const Otp = model("Otp", otpSchema);
export const Application = model("Application", applicationSchema);
export const Decision = model("Decision", decisionSchema);
export const ScanEvent = model("ScanEvent", scanEventSchema);
export const Checkpoint = model("Checkpoint", checkpointSchema);
export const CheckIn = model("CheckIn", checkInSchema);

/** Makes sure the default "Event check-in" point exists (created once, on first start). */
export const ensureDefaultCheckpoint = async () => {
  if (await Checkpoint.exists({ is_entry: true })) return;
  await Checkpoint.create({ name: "Event check-in", is_entry: true, active: true });
};
export const Setting = model("Setting", settingSchema);

export const getSettings = async () =>
  (await Setting.findOne({ key: "event" })) || (await Setting.findOneAndUpdate({ key: "event" }, { $setOnInsert: { key: "event" } }, { upsert: true, new: true }));
