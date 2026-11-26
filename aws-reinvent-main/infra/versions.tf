terraform {
  required_version = ">= 1.10" # use_lockfile needs 1.10+

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Terraform's state (it contains generated passwords) lives in a private, versioned S3 bucket.
  # The bucket and state file name are passed at init time (nothing account-specific is committed):
  #   terraform init -backend-config="bucket=<your-state-bucket>" -backend-config="key=prod/terraform.tfstate"
  backend "s3" {
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = "reinvent-mysuru"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

# CloudFront/ACM-style global resources are not used, so one provider is enough.
data "aws_caller_identity" "current" {}
data "aws_availability_zones" "available" {
  state = "available"
}
