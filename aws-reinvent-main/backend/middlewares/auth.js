import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { getAuthToken } from "../utils/security.js";

const ADMIN_SESSION_HOURS = () => parseInt(process.env.ADMIN_SESSION_HOURS || "4", 10);

export const adminEmails = () =>
  (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

/**
 * ADMIN_EMAILS is the single source of truth for admins:
 *  - an email in the list is promoted to admin,
 *  - an admin whose email was removed from the list loses admin rights on their next request.
 */
export async function syncAdminRole(user) {
  const isListed = adminEmails().includes(user.email);
  if (isListed && user.role !== "admin") {
    user.role = "admin";
    await user.save();
  } else if (!isListed && user.role === "admin") {
    user.role = "attendee";
    await user.save();
  }
  return user;
}

/** Loads the signed-in user from the login cookie (or leaves req.user undefined). */
export const loadUser = async (req, _res, next) => {
  try {
    const found = getAuthToken(req);
    if (!found) return next();
    if (found.csrfBlocked) {
      req.csrfBlocked = true;
      return next();
    }
    const decoded = jwt.verify(found.token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    // Role comes from the database, so removing a moderator takes effect immediately.
    const user = await User.findById(decoded.sub);
    if (user) {
      req._tokenDecoded = decoded; // expiry check in requireAdmin reads this
      req.user = await syncAdminRole(user);
    }
  } catch {
    // invalid or expired token: treat as signed out
  }
  next();
};

export const requireAuth = (req, res, next) => {
  if (req.csrfBlocked) return res.status(403).json({ success: false, message: "Blocked request" });
  if (!req.user) return res.status(401).json({ success: false, message: "Please sign in" });
  next();
};

const isStaff = (u) => u && (u.role === "admin" || u.role === "moderator");

/** Admin or moderator (moderators only do check-in). */
export const requireStaff = (req, res, next) => {
  if (req.csrfBlocked) return res.status(403).json({ success: false, message: "Blocked request" });
  if (!isStaff(req.user)) return res.status(404).json({ success: false, message: "Not found" });
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.csrfBlocked) return res.status(403).json({ success: false, message: "Blocked request" });
  if (req.user?.role !== "admin") return res.status(404).json({ success: false, message: "Not found" });
  // Additional time-based expiry for admin sessions (shorter than the token expiry).
  const { iat } = req._tokenDecoded || {};
  if (iat) {
    const ageHours = (Date.now() / 1000 - iat) / 3600;
    if (ageHours > ADMIN_SESSION_HOURS()) {
      return res.status(401).json({ success: false, message: "Admin session expired. Please sign in again.", code: "admin_session_expired" });
    }
  }
  next();
};
