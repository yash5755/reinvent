import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { getAuthToken } from "../utils/security.js";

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
    if (user) req.user = user;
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

export const requireStaff = (req, res, next) => {
  if (req.csrfBlocked) return res.status(403).json({ success: false, message: "Blocked request" });
  if (!isStaff(req.user)) return res.status(404).json({ success: false, message: "Not found" });
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.csrfBlocked) return res.status(403).json({ success: false, message: "Blocked request" });
  if (req.user?.role !== "admin") return res.status(404).json({ success: false, message: "Not found" });
  next();
};
