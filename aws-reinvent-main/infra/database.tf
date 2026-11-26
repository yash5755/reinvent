resource "random_password" "docdb" {
  count   = var.use_documentdb ? 1 : 0
  length  = 32
  special = false # keeps the connection string free of characters that need escaping
}

resource "aws_docdb_subnet_group" "main" {
  count      = var.use_documentdb ? 1 : 0
  name       = local.name
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_docdb_cluster_parameter_group" "main" {
  count  = var.use_documentdb ? 1 : 0
  family = "docdb5.0"
  name   = local.name

  parameter {
    name  = "tls"
    value = "enabled"
  }
  parameter {
    name  = "audit_logs"
    value = "enabled" # who connected and what changed, for security reviews
  }
  parameter {
    name  = "ttl_monitor"
    value = "enabled" # expires one-time passwords
  }
}

resource "aws_docdb_cluster" "main" {
  count                           = var.use_documentdb ? 1 : 0
  cluster_identifier              = local.name
  engine                          = "docdb"
  engine_version                  = "5.0.0"
  master_username                 = "reinventadmin"
  master_password                 = random_password.docdb[0].result
  db_subnet_group_name            = aws_docdb_subnet_group.main[0].name
  db_cluster_parameter_group_name = aws_docdb_cluster_parameter_group.main[0].name
  vpc_security_group_ids          = [aws_security_group.db.id]
  storage_encrypted               = true
  backup_retention_period         = 14
  preferred_backup_window         = "21:00-22:00" # 02:30-03:30 IST
  deletion_protection             = var.docdb_deletion_protection
  skip_final_snapshot             = !var.docdb_deletion_protection
  final_snapshot_identifier       = var.docdb_deletion_protection ? "${local.name}-final" : null
  enabled_cloudwatch_logs_exports = ["audit"]
}

resource "aws_docdb_cluster_instance" "main" {
  count              = var.use_documentdb ? var.docdb_instance_count : 0
  identifier         = "${local.name}-${count.index}"
  cluster_identifier = aws_docdb_cluster.main[0].id
  instance_class     = var.docdb_instance_class
}

locals {
  mongo_uri = var.use_documentdb ? format(
    # DocumentDB only supports SCRAM-SHA-1 (the driver would otherwise try SCRAM-SHA-256 and be refused)
    "mongodb://%s:%s@%s:27017/reinvent-mysuru?tls=true&tlsCAFile=/app/certs/global-bundle.pem&replicaSet=rs0&retryWrites=false&authMechanism=SCRAM-SHA-1&authSource=admin",
    aws_docdb_cluster.main[0].master_username,
    random_password.docdb[0].result,
    aws_docdb_cluster.main[0].endpoint
  ) : var.external_mongo_uri
}
