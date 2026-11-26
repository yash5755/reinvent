import { Router } from "express";
import { loadUser, requireAdmin, requireAuth, requireStaff } from "../middlewares/auth.js";
import { otpSendLimiter, otpVerifyLimiter, registerLimiter } from "../middlewares/rateLimiters.js";
import * as auth from "../controllers/authController.js";
import * as apps from "../controllers/applicationController.js";
import * as staff from "../controllers/staffController.js";

const r = Router();
r.use(loadUser);

// ----- public / auth -----
r.get("/settings", apps.settings);
r.post("/auth/send-otp", otpSendLimiter, auth.sendOtp);
r.post("/auth/verify-otp", otpVerifyLimiter, auth.verifyOtp);
r.get("/auth/me", auth.me);
r.post("/auth/logout", auth.logout);

// ----- signed-in attendee -----
r.post("/applications", requireAuth, registerLimiter, apps.create);
r.get("/applications/me", requireAuth, apps.mine);

// ----- staff (admin or moderator) -----
r.get("/staff/applications", requireStaff, staff.listApplications);
r.post("/staff/applications/:id/review", requireStaff, staff.review);
r.post("/staff/applications/:id/pass", requireStaff, staff.generatePass);
r.post("/staff/checkin", requireStaff, staff.checkIn);
r.get("/staff/scan-events", requireStaff, staff.scanEvents);
r.get("/staff/checkin-stats", requireStaff, staff.checkInStats);

// ----- admin only -----
r.post("/admin/backfill-passes", requireAdmin, staff.backfillPasses);
r.get("/admin/moderators", requireAdmin, staff.listModerators);
r.post("/admin/moderators", requireAdmin, staff.addModerator);
r.delete("/admin/moderators/:id", requireAdmin, staff.removeModerator);
r.get("/admin/settings", requireAdmin, staff.getAdminSettings);
r.patch("/admin/settings", requireAdmin, staff.updateSettings);

export default r;
