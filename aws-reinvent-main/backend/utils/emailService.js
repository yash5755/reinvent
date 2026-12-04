import nodemailer from "nodemailer";
import { escapeHtml } from "./security.js";

/**
 * Email goes out through Amazon SES's SMTP interface (same approach as RakthaMitra).
 *   SMTP_HOST   email-smtp.<region>.amazonaws.com
 *   SMTP_PORT   587
 *   EMAIL_USER  SES SMTP username (IAM access key id)
 *   EMAIL_PASS  SES SMTP password
 *   EMAIL_FROM  a verified SES sender, e.g. awscloudclub@vvce.ac.in or no-reply@yourdomain
 */
const isProd = () => process.env.NODE_ENV === "production";
const SITE_URL = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const EVENT_NAME = "AWS re:Invent Watch & Build Party, Mysuru";
const ORGANISER = "AWS Student Builder Group, VVCE, Mysuru";
const CONTACT = () => process.env.CONTACT_EMAIL || "awscloudclub@vvce.ac.in";
// Venue and time shown in the confirmation email. Keep in sync with lib/config.ts; env vars override.
const EVENT_DATE = () => process.env.EVENT_DATE || "Fri, 4 December 2026";
const EVENT_TIME = () => process.env.EVENT_TIME || "5:30 PM to 9:30 PM IST";
const EVENT_VENUE = () => process.env.EVENT_VENUE || "Atmosphere, Mysuru";
const EVENT_MAPS = () => process.env.EVENT_MAPS_URL || "https://maps.app.goo.gl/tjxNPh26W1gfWRZ49";

/** "Where and when" box with a Google Maps button. */
const whereWhen = () => `
  <table role="presentation" style="width:100%;border-collapse:collapse;margin:6px 0 16px;background:#1d0f2b;border:1px solid #ffc72e55;border-radius:12px;">
    <tr><td style="padding:14px 16px 4px;font-size:11px;letter-spacing:2px;color:#ffd45c;font-weight:700;">WHEN</td></tr>
    <tr><td style="padding:0 16px 10px;font-size:15px;color:#fff;font-weight:700;">${escapeHtml(EVENT_DATE())}<br/><span style="font-weight:600;color:#e8e1f2;">${escapeHtml(EVENT_TIME())}</span></td></tr>
    <tr><td style="padding:4px 16px 4px;font-size:11px;letter-spacing:2px;color:#ffd45c;font-weight:700;">WHERE</td></tr>
    <tr><td style="padding:0 16px 12px;font-size:15px;color:#fff;font-weight:700;">📍 ${escapeHtml(EVENT_VENUE())}</td></tr>
    <tr><td style="padding:0 16px 16px;"><a href="${escapeHtml(EVENT_MAPS())}" style="display:inline-block;background:#ffffff;color:#000;text-decoration:none;font-weight:700;font-size:13px;padding:9px 16px;border-radius:999px;">Open in Google Maps →</a></td></tr>
  </table>`;

let cached;
const transporter = () => {
  if (cached !== undefined) return cached;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) return (cached = null);
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  cached = nodemailer.createTransport({
    host: process.env.SMTP_HOST || `email-smtp.${process.env.AWS_REGION || "ap-south-1"}.amazonaws.com`,
    port,
    secure: port === 465,
    auth: { user, pass },
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
  });
  return cached;
};

/** Shared themed shell (inline CSS only, so it renders in Gmail/Outlook). */
const shell = (heading, bodyHtml) => `
<div style="background:#07030d;padding:24px 12px;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#10081a;border:1px solid #ffc72e55;border-radius:16px;overflow:hidden;">
    <div style="padding:22px 24px;background:linear-gradient(90deg,#ff1f8e,#ffc72e);">
      <div style="font-size:11px;letter-spacing:3px;color:#1a0a1f;font-weight:700;">AWS</div>
      <div style="font-size:30px;color:#fff;font-weight:800;letter-spacing:1px;">re:Invent · Mysuru</div>
      <div style="font-size:13px;color:#1a0a1f;">Watch &amp; Build Party</div>
    </div>
    <div style="padding:26px 24px;color:#e8e1f2;">
      <h2 style="margin:0 0 12px;font-size:19px;line-height:1.3;color:#ffd45c;">${heading}</h2>
      ${bodyHtml}
    </div>
    <div style="padding:16px 24px;border-top:1px solid #ffffff14;font-size:12px;color:#8f84a3;">
      Organised by ${escapeHtml(ORGANISER)}.<br/>Questions? <a href="mailto:${escapeHtml(CONTACT())}" style="color:#ffd45c;">${escapeHtml(CONTACT())}</a>
    </div>
  </div>
</div>`;

const button = (href, label) =>
  `<p style="margin:22px 0 0;"><a href="${escapeHtml(href)}" style="display:inline-block;background:linear-gradient(90deg,#ff1f8e,#ffc72e);color:#000;text-decoration:none;font-weight:800;padding:12px 24px;border-radius:999px;">${escapeHtml(label)}</a></p>`;

async function send({ to, subject, html, text, devLog, attachments }) {
  const t = transporter();
  if (!t) {
    if (isProd()) {
      console.error("EMAIL_USER / EMAIL_PASS are not set. Cannot send email in production.");
      return { success: false, message: "Email is not configured" };
    }
    console.log(`[DEV EMAIL] to=${to} subject="${subject}" ${devLog ?? ""}${attachments?.length ? ` attachments=${attachments.map(a => a.filename).join(",")}` : ""}`);
    return { success: true, fallback: true };
  }
  try {
    const info = await t.sendMail({
      from: `"AWS re:Invent Mysuru" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      replyTo: CONTACT(),
      to,
      subject,
      html,
      text,
      ...(attachments?.length ? { attachments } : {}),
    });
    console.log(JSON.stringify({ t: new Date().toISOString(), event: "email.sent", messageId: info.messageId, attachments: attachments?.map(a => a.filename) ?? [] }));
    return { success: true };
  } catch (err) {
    console.error("Failed to send email via SES SMTP:", err.message);
    if (!isProd()) {
      console.log(`[DEV EMAIL FALLBACK] to=${to} ${devLog ?? ""}`);
      return { success: true, fallback: true };
    }
    return { success: false, message: "Email could not be sent" };
  }
}

export const sendOtpEmail = (to, code) =>
  send({
    to,
    subject: `${code} is your re:Invent Mysuru verification code`,
    devLog: `OTP=${code}`,
    text: `Your verification code is ${code}. It is valid for 10 minutes. Never share it with anyone.`,
    html: shell(
      "Your verification code",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 18px;">Use this code to verify your email for the Mysuru Watch &amp; Build Party. It is valid for <b>10 minutes</b>. Never share it with anyone.</p>
       <div style="text-align:center;margin:22px 0;"><span style="display:inline-block;font-size:34px;font-weight:800;letter-spacing:10px;color:#ffd45c;background:#1d0f2b;padding:14px 26px;border-radius:12px;border:1px dashed #ffc72e;">${escapeHtml(code)}</span></div>
       <p style="font-size:12px;color:#8f84a3;margin:0;">If you did not request this code, you can ignore this email.</p>`
    ),
  });

export const sendRegistrationEmail = (app) =>
  send({
    to: app.email,
    subject: "You're in the queue: registration received",
    text: `Hi ${app.full_name}, we received your registration for ${EVENT_NAME}. Check your status any time at ${SITE_URL()}/status`,
    html: shell(
      "Registration received&nbsp;🎟️",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi <b>${escapeHtml(app.full_name)}</b>, thanks for registering for the <b>${escapeHtml(EVENT_NAME)}</b>. Registration is free.</p>
       <table style="width:100%;font-size:13px;color:#e8e1f2;border-collapse:collapse;margin:0 0 14px;">
         <tr><td style="padding:4px 0;color:#8f84a3;">Email</td><td style="padding:4px 0;">${escapeHtml(app.email)}</td></tr>
         <tr><td style="padding:4px 0;color:#8f84a3;">College</td><td style="padding:4px 0;">${escapeHtml(app.college || "-")}</td></tr>
         <tr><td style="padding:4px 0;color:#8f84a3;">Food preference</td><td style="padding:4px 0;">${escapeHtml(app.food_preference || "-")}</td></tr>
         <tr><td style="padding:4px 0;color:#8f84a3;">Status</td><td style="padding:4px 0;color:#ffd45c;font-weight:700;">Pending review</td></tr>
       </table>
       <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">We confirm seats in batches. Once you are confirmed you will get another email with your attendee pass and venue details. Everyone gets a swag bag on the day.</p>
       ${button(`${SITE_URL()}/status`, "Check my status")}`
    ),
  });

export const sendDecisionEmail = (app, decision) => {
  if (decision === "accepted") {
    return send({
      to: app.email,
      subject: `Seat confirmed! Your attendee pass ${app.attendee_id}`,
      text: `Hi ${app.full_name}, your seat is confirmed. Attendee ID: ${app.attendee_id}.\n\nWhen: ${EVENT_DATE()}, ${EVENT_TIME()}\nWhere: ${EVENT_VENUE()}\nMap: ${EVENT_MAPS()}\n\nOpen your QR pass at ${SITE_URL()}/status`,
      html: shell(
        // &nbsp; keeps the emoji on the same line as the last word on narrow phone screens.
        "Your seat is&nbsp;confirmed&nbsp;🎉",
        `<p style="font-size:14px;line-height:1.6;margin:0 0 14px;">Hi <b>${escapeHtml(app.full_name)}</b>, you are confirmed for the Mysuru Watch &amp; Build Party.</p>
         <div style="text-align:center;margin:18px 0;"><span style="display:inline-block;font-family:Consolas,monospace;font-size:22px;font-weight:800;color:#ffd45c;background:#1d0f2b;padding:10px 20px;border-radius:10px;border:1px dashed #ffc72e;">${escapeHtml(app.attendee_id)}</span></div>
         ${whereWhen()}
         <p style="font-size:14px;line-height:1.6;margin:0 0 8px;">Open your QR pass on the status page and show it at the entrance. You can also print it.</p>
         <p style="font-size:14px;line-height:1.6;margin:0 0 8px;">Food preference on file: <b>${escapeHtml(app.food_preference || "-")}</b>.</p>
         <p style="font-size:14px;line-height:1.6;margin:0;">Please arrive by 5:30 PM. Bring a charged laptop and your AWS Builder ID. See you there!</p>
         ${button(`${SITE_URL()}/status`, "Open my QR pass")}`
      ),
    });
  }
  if (decision === "rejected") {
    return send({
      to: app.email,
      subject: "Your re:Invent Mysuru registration update",
      text: `Hi ${app.full_name}, due to limited capacity we could not allocate a seat this time.`,
      html: shell(
        "Registration update",
        `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi <b>${escapeHtml(app.full_name)}</b>, thank you for your interest. Due to limited venue capacity we were unable to allocate a seat for this edition.</p>
         <p style="font-size:14px;line-height:1.6;margin:0;">You can still follow re:Invent online and join the AWS Student Builder Group for future events.</p>`
      ),
    });
  }
  return Promise.resolve({ success: true, skipped: true });
};

export const sendCreditsNotificationEmail = ({ to, full_name, statusUrl }) =>
  send({
    to,
    subject: "Claim your $25 AWS Credits — post about re:Invent on LinkedIn",
    text: `Hi ${full_name}, as a confirmed attendee of the re:Invent Watch & Build Party, Mysuru you can claim $25 in AWS Credits.\n\nHow:\n1. Write a public LinkedIn post about the event (highlights, takeaways or goodies).\n2. Mention @AWS Student Builder Group (https://linkedin.com/company/aws-student-builder-group) in your post.\n3. Paste the link at ${statusUrl}\n\nSee you there!\n— ${ORGANISER}`,
    html: shell(
      "Claim your $25 AWS Credits&nbsp;💰",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi <b>${escapeHtml(full_name)}</b>, as a confirmed attendee you can claim <b style="color:#ffd45c;">$25 in AWS Credits</b>!</p>
       <div style="background:#1d0f2b;border:1px solid #ffc72e55;border-radius:12px;padding:16px;margin:0 0 16px;">
         <p style="font-size:13px;font-weight:700;color:#ffd45c;margin:0 0 8px;">How to claim:</p>
         <ol style="font-size:14px;line-height:1.9;color:#e8e1f2;margin:0;padding-left:20px;">
           <li>Write a <b>public</b> LinkedIn post about the event — your highlights, takeaways or goodies.</li>
           <li>Tag <a href="https://linkedin.com/company/aws-student-builder-group" style="color:#ffd45c;">@AWS Student Builder Group</a> in the post.</li>
           <li>Paste the post link on your registration status page.</li>
           <li>We'll review and send your credits code by email.</li>
         </ol>
       </div>
       ${button(statusUrl, "Open my status page &amp; submit")}
       <p style="font-size:12px;color:#8f84a3;margin:16px 0 0;">If you have any questions, write to <a href="mailto:${escapeHtml(CONTACT())}" style="color:#ffd45c;">${escapeHtml(CONTACT())}</a>.</p>`
    ),
  });

export const sendModeratorInviteEmail = (to) =>
  send({
    to,
    subject: "You're a check-in moderator for re:Invent Mysuru",
    text: `You have been added as a check-in moderator for ${EVENT_NAME}. Sign in at ${SITE_URL()}/moderator with this email address; we will email you a 6-digit code.`,
    html: shell(
      "You're on the check-in&nbsp;team&nbsp;🎟️",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">The organisers added <b>${escapeHtml(to)}</b> as a <b>check-in moderator</b> for the ${escapeHtml(EVENT_NAME)}.</p>
       <p style="font-size:14px;line-height:1.6;margin:0 0 6px;">What you can do:</p>
       <ul style="font-size:14px;line-height:1.6;margin:0 0 12px;padding-left:18px;">
         <li>Scan attendee QR passes at the check-in points the admin opens (entry, swag and more)</li>
         <li>See the scan records for those points</li>
       </ul>
       <p style="font-size:14px;line-height:1.6;margin:0;">To sign in, open the link below and enter this email address. We will email you a 6-digit code, no password needed.</p>
       ${button(`${SITE_URL()}/moderator`, "Open the check-in console")}`
    ),
  });

/**
 * Custom broadcast email sent from the admin compose box.
 * The admin-written body is plain text; we convert \n to <br> so it respects line breaks.
 * No markdown or HTML allowed from the admin — avoids XSS.
 */
export const sendCustomEmail = ({ to, full_name, subject, body }) => {
  // Personalise the salutation: replace {{name}} in subject/body if the admin used it.
  const personalise = (s) => s.replace(/\{\{name\}\}/gi, escapeHtml(full_name || to));
  const bodyLines = personalise(escapeHtml(body)).replace(/\n/g, "<br/>");
  return send({
    to,
    subject: personalise(subject),
    text: `Hi ${full_name || to},\n\n${body}\n\n— ${ORGANISER}`,
    html: shell(
      `${escapeHtml(personalise(subject))}`,
      `<p style="font-size:14px;line-height:1.75;margin:0 0 16px;">Hi <b>${escapeHtml(full_name || to)}</b>,</p>
       <div style="font-size:14px;line-height:1.75;color:#e8e1f2;margin:0 0 20px;">${bodyLines}</div>
       ${whereWhen()}
       ${button(`${SITE_URL()}/status`, "My registration status")}`
    ),
  });
};

export const sendCreditsApprovedEmail = ({ to, full_name, credits_code }) =>
  send({
    to,
    subject: "$25 AWS Credits approved — re:Invent Mysuru",
    text: `Hi ${full_name}, your LinkedIn post has been verified and your $25 AWS Credits have been approved!\n\nPromo code: ${credits_code}\n\nRedeem at https://aws.amazon.com/awscredits/\n\nThank you for sharing your re:Invent experience!`,
    html: shell(
      "Your $25 AWS Credits are approved&nbsp;🎉",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi <b>${escapeHtml(full_name)}</b>, we verified your LinkedIn post and your $25 AWS Credits have been approved!</p>
       <div style="text-align:center;margin:22px 0;">
         <div style="display:inline-block;background:#1d0f2b;border:2px dashed #ffc72e;border-radius:12px;padding:16px 28px;">
           <p style="font-size:11px;letter-spacing:3px;color:#ffd45c;font-weight:700;margin:0 0 8px;">PROMO CODE</p>
           <p style="font-family:Consolas,monospace;font-size:26px;font-weight:800;color:#ffd45c;letter-spacing:4px;margin:0;">${escapeHtml(credits_code)}</p>
         </div>
       </div>
       <p style="font-size:14px;line-height:1.6;margin:0 0 10px;">To redeem, visit <a href="https://aws.amazon.com/awscredits/" style="color:#ffd45c;">aws.amazon.com/awscredits</a> and enter the code.</p>
       <p style="font-size:14px;line-height:1.6;margin:0;">Thank you for being part of the Mysuru builder community and for sharing your experience!</p>`
    ),
  });

export const sendCreditsRejectedEmail = ({ to, full_name }) =>
  send({
    to,
    subject: "AWS Credits claim update — re:Invent Mysuru",
    text: `Hi ${full_name}, we reviewed your LinkedIn post but were unable to verify it against our requirements. Write to ${CONTACT()} if you think this is a mistake.`,
    html: shell(
      "Credits claim update",
      `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi <b>${escapeHtml(full_name)}</b>, thank you for submitting your LinkedIn post.</p>
       <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Unfortunately, we were unable to verify your post against the requirements (a public post mentioning <a href="https://linkedin.com/company/aws-student-builder-group" style="color:#ffd45c;">@AWS Student Builder Group</a> with event highlights or takeaways).</p>
       <p style="font-size:14px;line-height:1.6;margin:0;">If you believe this is a mistake, please write to <a href="mailto:${escapeHtml(CONTACT())}" style="color:#ffd45c;">${escapeHtml(CONTACT())}</a>.</p>`
    ),
  });
