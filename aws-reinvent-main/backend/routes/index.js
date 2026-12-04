import { Router } from "express";
import { loadUser, requireAdmin, requireAuth, requireStaff } from "../middlewares/auth.js";
import { otpSendLimiter, otpVerifyLimiter, registerLimiter } from "../middlewares/rateLimiters.js";
import * as auth from "../controllers/authController.js";
import * as apps from "../controllers/applicationController.js";
import * as staff from "../controllers/staffController.js";
import { rejectAllPending, sendBulkEmail, submitCredentialsClaim } from "../controllers/staffController.js";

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
r.post("/applications/credits-claim", requireAuth, staff.submitCredentialsClaim);

// ----- staff (admin or moderator): check-in only -----
r.get("/staff/checkpoints", requireStaff, staff.listCheckpoints);
r.post("/staff/checkin", requireStaff, staff.checkIn);
r.get("/staff/scan-events", requireStaff, staff.scanEvents);
r.get("/staff/checkin-stats", requireStaff, staff.checkInStats);

// ----- admin only: applicants, approve/reject, passes, staff, settings, check-in points -----
r.get("/staff/applications", requireAdmin, staff.listApplications);
r.post("/staff/applications/:id/review", requireAdmin, staff.review);
r.delete("/staff/applications/:id", requireAdmin, staff.deleteApplication);
r.post("/staff/applications/:id/pass", requireAdmin, staff.generatePass);
r.post("/admin/backfill-passes", requireAdmin, staff.backfillPasses);
r.get("/admin/credits-claims", requireAdmin, staff.listCreditsClaims);
r.post("/admin/credits-claims/:id/review", requireAdmin, staff.reviewCreditsClaim);
r.delete("/admin/credits-claims/:id", requireAdmin, staff.deleteCreditsClaim);
r.post("/admin/credits-notify", requireAdmin, staff.notifyCredits);
r.post("/admin/reject-all-pending", requireAdmin, staff.rejectAllPending);
r.post("/admin/send-email", requireAdmin, staff.sendBulkEmail);
r.get("/admin/moderators", requireAdmin, staff.listModerators);
r.post("/admin/moderators", requireAdmin, staff.addModerator);
r.delete("/admin/moderators/:id", requireAdmin, staff.removeModerator);
r.get("/admin/settings", requireAdmin, staff.getAdminSettings);
r.patch("/admin/settings", requireAdmin, staff.updateSettings);
r.post("/admin/checkpoints", requireAdmin, staff.createCheckpoint);
r.patch("/admin/checkpoints/:id", requireAdmin, staff.updateCheckpoint);
r.delete("/admin/checkpoints/:id", requireAdmin, staff.deleteCheckpoint);

export default r;
