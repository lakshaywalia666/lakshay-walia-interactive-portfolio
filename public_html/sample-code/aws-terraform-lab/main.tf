terraform {
  required_version: ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "ap-south-1" # Delhi NCR / Mumbai
}

# Custom VPC for Cloud-Native Infrastructure
resource "aws_vpc" "lakshay_portfolio_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags = {
    Name        = "lakshay-walia-cloud-vpc"
    Environment = "Production"
    Architect   = "Lakshay Walia"
  }
}

# Security Group Hardening for K3s Kubernetes Cluster
resource "aws_security_group" "k3s_cluster_sg" {
  name        = "k3s-cluster-hardened-sg"
  description = "Security group for K3s cluster nodes with SSH, HTTPS, and K8s API rules"
  vpc_id      = aws_vpc.lakshay_portfolio_vpc.id

  ingress {
    description = "HTTPS Web Traffic"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP Web Traffic (Redirects to HTTPS)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH Hardened Access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"] # Bastion / Internal access only
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "k3s-hardened-sg"
  }
}

# S3 Bucket for Checksum-Verified Backups & Archives
resource "aws_s3_bucket" "educenter_backups" {
  bucket = "lakshay-walia-educenter-backups-ap-south-1"

  tags = {
    Name        = "EduCenter Backup Storage"
    ManagedBy   = "Terraform / Lakshay Walia"
  }
}
