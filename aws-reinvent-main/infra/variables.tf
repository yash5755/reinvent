variable "region" {
  description = "AWS region. ap-south-1 (Mumbai) keeps attendee data in India."
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  description = "Name of this deployment, e.g. prod or staging."
  type        = string
  default     = "prod"
}

variable "domain_name" {
  description = "Public website address, e.g. reinvent.awsmysuru.in."
  type        = string
}

variable "create_hosted_zone" {
  description = <<-EOT
    true  = Terraform creates a Route 53 hosted zone for domain_name (e.g. reinvent.awsmysuru.in).
            You then add the 4 NS records it prints into GoDaddy (see infra/README.md). Nothing else on the parent domain changes.
    false = you already have a Route 53 zone; set route53_zone_id.
  EOT
  type        = bool
  default     = true
}

variable "route53_zone_id" {
  description = "Existing Route 53 hosted zone ID. Only used when create_hosted_zone = false."
  type        = string
  default     = ""
}
variable "email_domain" {
  description = "Domain used to send emails (SES). Use the same value as domain_name (e.g. reinvent.awsmysuru.in) so its DNS records live in the delegated zone."
  type        = string
}

variable "email_from" {
  description = "Sender address for OTP emails. Must be on email_domain."
  type        = string
}

variable "alert_email" {
  description = "Address that receives outage and security alarms."
  type        = string
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy, in the form owner/name."
  type        = string
}

variable "app_cpu" {
  description = "Fargate task CPU units (1024 = 1 vCPU). The task runs the website and the API together."
  type        = number
  default     = 512
}

variable "app_memory" {
  description = "Fargate task memory in MB."
  type        = number
  default     = 1024
}

variable "min_tasks" {
  description = "Minimum number of running copies of the app (2 keeps it up if one fails; use 1 to save money)."
  type        = number
  default     = 2
}

variable "max_tasks" {
  description = "Maximum number of copies when traffic is heavy."
  type        = number
  default     = 4
}

variable "use_documentdb" {
  description = <<-EOT
    true  = create an Amazon DocumentDB cluster (MongoDB-compatible, fully on AWS).
    false = do not create a database; supply external_mongo_uri (for example MongoDB Atlas, which is 100% MongoDB compatible).
    Test the app against DocumentDB in a staging environment before launch.
  EOT
  type        = bool
  default     = true
}

variable "external_mongo_uri" {
  description = "Connection string used when use_documentdb = false."
  type        = string
  default     = ""
  sensitive   = true
}

variable "docdb_instance_class" {
  type    = string
  default = "db.t4g.medium"
}

variable "docdb_instance_count" {
  description = "1 is enough for a one-day event (cheapest). 2 or more gives automatic failover."
  type        = number
  default     = 1
}

variable "docdb_deletion_protection" {
  description = "Keep true in production so the database cannot be deleted by accident."
  type        = bool
  default     = true
}

variable "admin_emails" {
  description = "Comma-separated emails that become admins after they verify their email code."
  type        = string
}

variable "contact_email" {
  description = "Shown in emails and the footer as the organiser contact."
  type        = string
  default     = "awscloudclub@vvce.ac.in"
}

variable "email_identity_type" {
  description = <<-EOT
    How the sender is verified in Amazon SES.
    "domain" = verify email_domain with DKIM/SPF records in Route 53 (best deliverability; email_from must be on that domain).
    "email"  = verify just the single address in email_from by clicking a link AWS emails to it (no DNS needed, but mail may land in spam more often).
  EOT
  type        = string
  default     = "domain"
  validation {
    condition     = contains(["domain", "email"], var.email_identity_type)
    error_message = "email_identity_type must be \"domain\" or \"email\"."
  }
}