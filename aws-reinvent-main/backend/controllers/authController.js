import jwt from "jsonwebtoken";
import { z } from "zod";
import { Otp, User } from "../models/index.js";
import { sendOtpEmail } from "../utils/emailService.js";
import { SESSION_COOKIE, cookieOptions, generateOtp, hashOtp, safeEqual } from "../utils/security.js";
import { adminEmails, syncAdminRole } from "../middlewares/auth.js";

const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_SECONDS = 60;
const OTP_TTL_SECONDS = 600;
const SESSION_DAYS = parseInt(process.env.SESSION_DAYS || "7", 10);
// Admin sessions expire faster. The signed-in token is valid for SESSION_DAYS, but
// admin-only routes additionally check that the cookie was issued within ADMIN_SESSION_HOURS.
// Changing ADMIN_SESSION_HOURS in the env instantly locks out all existing admin sessions.
const ADMIN_SESSION_HOURS = parseInt(process.env.ADMIN_SESSION_HOURS || "4", 10);

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const sendSchema = z.object({ email: emailSchema });
const verifySchema = z.object({ email: emailSchema, otp: z.string().trim().regex(/^\d{6}$/) });

const publicUser = (u) => ({ id: String(u._id), email: u.email, role: u.role });

export const sendOtp = async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Enter a valid email address." });
  const { email } = parsed.data;

  const existing = await Otp.findOne({ email });
  if (existing && Date.now() - existing.createdAt.getTime() < OTP_RESEND_SECONDS * 1000) {
    return res.status(429).json({ success: false, message: `Please wait ${OTP_RESEND_SECONDS} seconds before requesting another code.` });
  }

  const code = generateOtp();
  await Otp.deleteMany({ email });
  await Otp.create({ email, otp: hashOtp(email, code) });

  const result = await sendOtpEmail(email, code);
  if (!result.success) {
    await Otp.deleteMany({ email });
    return res.status(503).json({ success: false, message: "We could not send the email right now. Please try again shortly." });
  }
  res.json({
    success: true,
    message: `Code sent to ${email}`,
    resendAfter: OTP_RESEND_SECONDS,
    devOtp: process.env.NODE_ENV !== "production" && result.fallback ? code : undefined,
  });
};

export const verifyOtp = async (req, res) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Enter the 6-digit code." });
  const { email, otp } = parsed.data;

  const bad = { success: false, message: "Invalid or expired code. Please request a new one." };
  const record = await Otp.findOne({ email });
  if (!record) return res.status(400).json(bad);
  if (Date.now() - record.createdAt.getTime() > OTP_TTL_SECONDS * 1000) {
    await Otp.deleteMany({ email });
    return res.status(400).json(bad);
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await Otp.deleteMany({ email });
    return res.status(429).json({ success: false, message: "Too many wrong attempts. Please request a new code." });
  }
  if (!safeEqual(record.otp, hashOtp(email, otp))) {
    await Otp.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
    return res.status(400).json(bad);
  }

  await Otp.deleteMany({ email });

  // Create the account on first sign-in. Emails in ADMIN_EMAILS become admins (the code just proved ownership).
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ email, role: adminEmails().includes(email) ? "admin" : "attendee" });
  else user = await syncAdminRole(user);

  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: `${SESSION_DAYS}d` });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_DAYS * 864e5 });
  res.json({ success: true, user: publicUser(user) });
};

export const me = (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
};

export const logout = (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.json({ success: true });
};
