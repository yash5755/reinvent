# AWS re:Invent Watch & Build Party, Mysuru

Event site for the Mysuru party (Fri, 4 Dec 2026), organised by Yashwanth R, AWS Student Builder Group, VVCE, Mysuru.
Live at `reinvent.awsmysuru.in` (a delegated subdomain of awsmysuru.in; emails come from `no-reply@reinvent.awsmysuru.in`). Same architecture as RakthaMitra: **Next.js website + Express API + MongoDB + Amazon SES (SMTP), on AWS ECS Fargate with Terraform**.

```
Browser ──HTTPS──> WAF ──> ALB ──> ECS task ─┬─ Next.js (port 3000)  ── proxies /api/* ──┐
                                             └─ Express API (5000) <─────────────────────┘
                                                   │            │
                                              MongoDB /     Amazon SES (OTP, confirmation,
                                              DocumentDB    seat-confirmed, rejected emails)
```

## What it does
- `/` landing page (Las Vegas x New York x Mysuru theme, swag, $25 AWS credits)
- `/register` email code (OTP) login, then the registration form (progress, inline validation, saved draft, confirmation email)
- `/status` applicant status; QR attendee pass and WhatsApp link once accepted
- `/admin` and `/moderator` review applications (accept/reject sends an email), QR check-in scanner, scan records, CSV export.
  Admin also manages moderators, opens/closes registration and sets the WhatsApp link.

Emails sent through SES: login code, "registration received", "seat confirmed" (with attendee ID), "registration update" (rejected).

## Run locally
```bash
# 1. MongoDB: any local MongoDB, or Docker:  docker run -d -p 27017:27017 mongo:7
# 2. API
cd backend
cp .env.example .env        # defaults work locally; with no SES keys, codes are printed in the API console
npm install
npm run dev                 # http://localhost:5000
# 3. Website (new terminal, project root)
npm install
npm run dev                 # http://localhost:3000  (proxies /api to :5000)
```
Sign in with the email in `ADMIN_EMAILS` (default `awscloudclub@vvce.ac.in`) to get the admin console. In development the 6-digit code is shown on the page and in the API console.

Everything on one machine with Docker: copy `.env.example` to `.env`, fill it in, then `docker compose up --build`.

## Deploy on AWS
See **[infra/README.md](infra/README.md)**. In short: `terraform apply`, confirm the SES sender, request SES production access, push the images (GitHub Actions "Deploy to AWS").

## Configuration
- Event text, FAQ, photos: `lib/config.ts` (search for `TODO`: venue, exact start time).
- API settings (secrets, SES, admins): `backend/.env.example` locally; in AWS they come from Terraform and Secrets Manager.
- Registration open/closed and the WhatsApp link: Admin console > Overview > Event settings.

## Security notes
- Login is an emailed 6-digit code (stored hashed, 10-minute expiry, 5 wrong tries, 60 s resend gap). Session is an HttpOnly cookie.
- State-changing requests need the `X-Requested-With` header (CSRF), staff routes re-check the role in the database on every request.
- Check-in is atomic, so two scans of one QR can never both succeed.
- Per-IP rate limits (`RATE_LIMIT_SCALE` raises them for a shared college Wi-Fi) plus an AWS WAF in front.

## Photos
City photos are from Wikimedia Commons with the credits shown in the site footer. Keep those credits.
