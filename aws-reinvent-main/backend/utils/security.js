import crypto from "crypto";

export const SESSION_COOKIE = "rim_token";

/** Secure 6-digit code. */
export const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

/** Codes are stored as an HMAC so a database leak does not reveal live codes. */
export const hashOtp = (email, otp) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`login:${email}:${otp}`).digest("hex");

export const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");

export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Human-readable attendee ID, e.g. REIM-9F3A1C2B. */
export const newAttendeeId = () => "REIM-" + crypto.randomBytes(4).toString("hex").toUpperCase();

/** Escape text before putting it into an HTML email. */
export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const cookieOptions = () => ({
  httpOnly: true, // page scripts cannot read the login cookie
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

/**
 * Finds the login token on a request. Cookie logins must send X-Requested-With on
 * state-changing requests (other websites cannot add that header, which blocks CSRF).
 */
export const getAuthToken = (req) => {
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  if (!cookieToken) return null;
  const safeMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  return { token: cookieToken, csrfBlocked: !safeMethod && !req.headers["x-requested-with"] };
};
