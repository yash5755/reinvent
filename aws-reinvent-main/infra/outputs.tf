output "website_url" {
  value = "https://${var.domain_name}"
}

output "ecr_backend_repository" {
  value = aws_ecr_repository.backend.repository_url
}

output "ecr_frontend_repository" {
  value = aws_ecr_repository.frontend.repository_url
}

output "ecs_cluster" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service" {
  value = aws_ecs_service.app.name
}

output "github_deploy_role_arn" {
  description = "Save this in GitHub: Settings > Secrets and variables > Actions > Variables > AWS_DEPLOY_ROLE_ARN"
  value       = aws_iam_role.github_deploy.arn
}

output "app_secret_names" {
  description = "Secrets stored in AWS Secrets Manager"
  value = [
    aws_secretsmanager_secret.jwt.name,
    aws_secretsmanager_secret.mongo_uri.name,
    aws_secretsmanager_secret.smtp_user.name,
    aws_secretsmanager_secret.smtp_pass.name,
  ]
}

output "private_subnet_ids" {
  value = aws_subnet.private[*].id
}

output "app_security_group_id" {
  value = aws_security_group.app.id
}

output "task_definition_family" {
  value = aws_ecs_task_definition.app.family
}
