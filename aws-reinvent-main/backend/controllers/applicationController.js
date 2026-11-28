import { z } from "zod";
import { Application, getSettings } from "../models/index.js";
import { sendRegistrationEmail } from "../utils/emailService.js";

const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Working professional"];
const FOOD = ["Veg", "Non-veg"];

const createSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().transform((v) => v.replace(/\D/g, "").slice(-10)).pipe(z.string().length(10)),
  city: z.string().trim().min(2).max(100),
  college: z.string().trim().min(2).max(150),
  year_of_study: z.enum(YEARS),
  branch: z.string().trim().min(2).max(100),
  builder_id: z.string().trim().min(3).max(100),
  food_preference: z.enum(FOOD),
  // Accepts "linkedin.com/in/name", "www.linkedin.com/in/name/" or a full https link; stored as a clean https URL.
  linkedin_url: z
    .string()
    .trim()
    .max(200)
    .transform((v) => v.replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)/i, "https://").split(/[?#]/)[0].replace(/\/+$/, ""))
    .refine((v) => /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%.]{2,100}$/i.test(v), "Enter your LinkedIn profile link (linkedin.com/in/...)"),
  consent: z.literal(true),
});

/** Public: is registration open? */
export const settings = async (_req, res) => {
  const s = await getSettings();
  res.json({ applications_open: s.applications_open });
};

export const create = async (req, res) => {
  const s = await getSettings();
  if (!s.applications_open) return res.status(403).json({ success: false, message: "Registration is closed." });

  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path?.[0];
    return res.status(400).json({ success: false, message: field ? `Please check the "${String(field).replace(/_/g, " ")}" field.` : "Invalid details.", field });
  }

  try {
    // Only the whitelisted fields are stored; status and passes are decided by the server.
    const app = await Application.create({ ...parsed.data, user: req.user._id, email: req.user.email });
    sendRegistrationEmail(app.toJSON()).catch((e) => console.error("registration email failed:", e.message));
    res.status(201).json({ success: true, application: app.toJSON() });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ success: false, message: "You have already applied." });
    throw err;
  }
};

/** The signed-in person's own registration (+ WhatsApp link only when accepted). */
export const mine = async (req, res) => {
  const app = await Application.findOne({ user: req.user._id });
  if (!app) return res.json({ application: null, whatsapp_url: null });
  let whatsapp_url = null;
  if (app.status === "accepted") whatsapp_url = (await getSettings()).whatsapp_group_url || null;
  res.json({ application: app.toJSON(), whatsapp_url });
};
