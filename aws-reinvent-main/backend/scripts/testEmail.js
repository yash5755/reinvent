// Sends one of each email to an address, to check SES is set up before launch.
//   TEST_TO=you@example.com node scripts/testEmail.js
// In SES sandbox the recipient must be a verified address.
import dotenv from "dotenv";
import { sendDecisionEmail, sendOtpEmail, sendRegistrationEmail } from "../utils/emailService.js";

dotenv.config();
const to = (process.env.TEST_TO || process.argv[2] || "").trim();
if (!to) {
  console.error("Usage: TEST_TO=you@example.com node scripts/testEmail.js");
  process.exit(1);
}

const app = { email: to, full_name: "Test Attendee", attendee_id: "REIM-TEST0001" };
const results = {
  otp: await sendOtpEmail(to, "123456"),
  registration: await sendRegistrationEmail(app),
  accepted: await sendDecisionEmail(app, "accepted"),
  rejected: await sendDecisionEmail(app, "rejected"),
};
console.log(results);
process.exit(Object.values(results).every((r) => r.success) ? 0 : 1);
