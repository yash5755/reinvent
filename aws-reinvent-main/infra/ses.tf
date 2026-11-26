# Amazon SES sends the OTP, registration and decision emails (same setup as RakthaMitra).
# NEW SES ACCOUNTS START IN "SANDBOX" (can only email verified addresses, 200/day).
# Before launch, request production access in the SES console (Account dashboard > Request production access).

locals {
  use_domain_identity = var.email_identity_type == "domain"
}

# ---------- Option A: verify a whole domain (best deliverability) ----------

resource "aws_ses_domain_identity" "main" {
  count  = local.use_domain_identity ? 1 : 0
  domain = var.email_domain
}

resource "aws_route53_record" "ses_verification" {
  count   = local.use_domain_identity ? 1 : 0
  zone_id = local.zone_id
  name    = "_amazonses.${var.email_domain}"
  type    = "TXT"
  ttl     = 600
  records = [aws_ses_domain_identity.main[0].verification_token]
}

resource "aws_ses_domain_dkim" "main" {
  count  = local.use_domain_identity ? 1 : 0
  domain = aws_ses_domain_identity.main[0].domain
}

resource "aws_route53_record" "ses_dkim" {
  count   = local.use_domain_identity ? 3 : 0
  zone_id = local.zone_id
  name    = "${aws_ses_domain_dkim.main[0].dkim_tokens[count.index]}._domainkey.${var.email_domain}"
  type    = "CNAME"
  ttl     = 600
  records = ["${aws_ses_domain_dkim.main[0].dkim_tokens[count.index]}.dkim.amazonses.com"]
}

# SPF-aligned "MAIL FROM" domain and a DMARC policy. Gmail/Yahoo check these;
# without them OTP emails are more likely to land in spam.
resource "aws_ses_domain_mail_from" "main" {
  count                  = local.use_domain_identity ? 1 : 0
  domain                 = aws_ses_domain_identity.main[0].domain
  mail_from_domain       = "mail.${var.email_domain}"
  behavior_on_mx_failure = "UseDefaultValue"
}

resource "aws_route53_record" "mail_from_mx" {
  count   = local.use_domain_identity ? 1 : 0
  zone_id = local.zone_id
  name    = aws_ses_domain_mail_from.main[0].mail_from_domain
  type    = "MX"
  ttl     = 600
  records = ["10 feedback-smtp.${var.region}.amazonses.com"]
}

resource "aws_route53_record" "mail_from_spf" {
  count   = local.use_domain_identity ? 1 : 0
  zone_id = local.zone_id
  name    = aws_ses_domain_mail_from.main[0].mail_from_domain
  type    = "TXT"
  ttl     = 600
  records = ["v=spf1 include:amazonses.com ~all"]
}

# Start in monitoring mode (p=none). Tighten to p=quarantine after a few weeks of clean sending.
resource "aws_route53_record" "dmarc" {
  count   = local.use_domain_identity ? 1 : 0
  zone_id = local.zone_id
  name    = "_dmarc.${var.email_domain}"
  type    = "TXT"
  ttl     = 600
  records = ["v=DMARC1; p=none;"]
}

# ---------- Option B: verify one address (AWS emails it a confirmation link) ----------

resource "aws_ses_email_identity" "single" {
  count = local.use_domain_identity ? 0 : 1
  email = var.email_from
}

# ---------- Credentials the app uses for SES's SMTP interface ----------

resource "aws_iam_user" "ses_smtp" {
  name = "${local.name}-ses-smtp"
}

resource "aws_iam_user_policy" "ses_smtp" {
  name = "send-email-only"
  user = aws_iam_user.ses_smtp.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["ses:SendRawEmail"]
      Resource = "*"
      Condition = {
        StringEquals = { "ses:FromAddress" = var.email_from }
      }
    }]
  })
}

resource "aws_iam_access_key" "ses_smtp" {
  user = aws_iam_user.ses_smtp.name
}
