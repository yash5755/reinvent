// Creates (or promotes) an admin. Admins sign in with an email code, so no password is needed.
//   ADMIN_EMAIL=you@example.org MONGO_URI=... node seedAdmin.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import { User } from "./models/index.js";

dotenv.config();
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
if (!email) {
  console.error("Set ADMIN_EMAIL.");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/reinvent-mysuru", { retryWrites: false });
await User.findOneAndUpdate({ email }, { $set: { role: "admin" } }, { upsert: true });
console.log(`${email} is now an admin.`);
await mongoose.disconnect();
