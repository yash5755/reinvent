import rateLimit from "express-rate-limit";

// Per-IP limits. A college Wi-Fi network can put hundreds of students behind one IP, so raise
// RATE_LIMIT_SCALE (e.g. 5) for the event day instead of editing code. Per-email OTP protection
// (60 s resend gap, 5 wrong attempts) is separate and not affected by the scale.
const SCALE = Math.max(1, Number(process.env.RATE_LIMIT_SCALE) || 1);

const make = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: Math.round(limit * SCALE),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message },
  });

export const apiLimiter = make(15, 600, "Too many requests. Please slow down and try again shortly.");
export const otpSendLimiter = make(60, 30, "Too many verification requests. Please try again later.");
export const otpVerifyLimiter = make(15, 40, "Too many attempts. Please try again later.");
export const registerLimiter = make(60, 60, "Too many registrations from this network. Please try again later.");
