# Secrets live in AWS Secrets Manager and are injected into the containers at start-up.
# They never appear in code, images or environment files.

resource "random_password" "jwt" {
  length  = 64
  special = false
}

resource "aws_secretsmanager_secret" "jwt" {
  name                    = "${local.name}/jwt-secret"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "jwt" {
  secret_id     = aws_secretsmanager_secret.jwt.id
  secret_string = random_password.jwt.result
}

resource "aws_secretsmanager_secret" "mongo_uri" {
  name                    = "${local.name}/mongo-uri"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "mongo_uri" {
  secret_id     = aws_secretsmanager_secret.mongo_uri.id
  secret_string = local.mongo_uri
}

resource "aws_secretsmanager_secret" "smtp_user" {
  name                    = "${local.name}/smtp-user"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "smtp_user" {
  secret_id     = aws_secretsmanager_secret.smtp_user.id
  secret_string = aws_iam_access_key.ses_smtp.id
}

resource "aws_secretsmanager_secret" "smtp_pass" {
  name                    = "${local.name}/smtp-pass"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "smtp_pass" {
  secret_id     = aws_secretsmanager_secret.smtp_pass.id
  secret_string = aws_iam_access_key.ses_smtp.ses_smtp_password_v4
}
