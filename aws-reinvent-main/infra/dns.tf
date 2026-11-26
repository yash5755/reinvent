# DNS for the site and for SES email.
# The subdomain (reinvent.awsmysuru.in) is delegated from GoDaddy to this Route 53 zone with 4 NS records,
# so the existing awsmysuru.in website and its DNS stay untouched.

resource "aws_route53_zone" "main" {
  count   = var.create_hosted_zone ? 1 : 0
  name    = var.domain_name
  comment = "re:Invent Mysuru (delegated from GoDaddy)"
}

locals {
  zone_id = var.create_hosted_zone ? aws_route53_zone.main[0].zone_id : var.route53_zone_id
}

output "name_servers" {
  description = "Add these as NS records for the host in GoDaddy (host = the subdomain part, e.g. reinvent)."
  value       = var.create_hosted_zone ? aws_route53_zone.main[0].name_servers : []
}