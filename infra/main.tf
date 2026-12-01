# Arquitetura do ADR 0003: CloudFront (HTTPS) → EC2 porta 80 → docker compose (Totem, API, Postgres).

# Rede: VPC padrão da conta, numa zona que tenha o tipo de instância escolhido.
data "aws_vpc" "default" {
  default = true
}

data "aws_ec2_instance_type_offerings" "available" {
  location_type = "availability-zone"

  filter {
    name   = "instance-type"
    values = [var.instance_type]
  }
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }

  filter {
    name   = "default-for-az"
    values = ["true"]
  }

  filter {
    name   = "availability-zone"
    values = data.aws_ec2_instance_type_offerings.available.locations
  }
}

# Ubuntu 24.04 ARM (t4g é ARM: trocar para t3 exige a AMI amd64).
data "aws_ssm_parameter" "ubuntu" {
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id"
}

# Só o CloudFront chega à porta 80; nenhuma outra porta aberta (acesso pelo SSM, sem SSH).
data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

resource "aws_security_group" "totem" {
  name        = "totem-ufmg"
  description = "Totem: HTTP so do CloudFront"
  vpc_id      = data.aws_vpc.default.id
}

resource "aws_vpc_security_group_ingress_rule" "http_from_cloudfront" {
  security_group_id = aws_security_group.totem.id
  description       = "HTTP vindo do CloudFront"
  prefix_list_id    = data.aws_ec2_managed_prefix_list.cloudfront.id
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

# Saída livre: apt, GitHub e Docker Hub no primeiro boot.
resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.totem.id
  description       = "Saida para instalar pacotes e baixar imagens"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

# Papel mínimo para o SSM Session Manager.
data "aws_iam_policy_document" "ec2_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "totem" {
  name               = "totem-ufmg-ec2"
  assume_role_policy = data.aws_iam_policy_document.ec2_assume.json
}

resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.totem.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "totem" {
  name = "totem-ufmg-ec2"
  role = aws_iam_role.totem.name
}

# Segredos gerados aqui: a chave pública do .env.example nunca vai para a nuvem.
# Sem caracteres especiais porque a senha entra na DATABASE_URL.
resource "random_password" "postgres" {
  length  = 32
  special = false
}

resource "random_password" "totem_api_key" {
  length  = 64
  special = false
}

# IP público é necessário: sem NAT (caro), é por ele que a EC2 instala pacotes e o CloudFront a alcança.
# O security group só aceita a porta 80 vinda do CloudFront (ADR 0003).
resource "aws_instance" "totem" { # nosemgrep: terraform.aws.security.aws-ec2-has-public-ip.aws-ec2-has-public-ip
  ami                    = data.aws_ssm_parameter.ubuntu.insecure_value
  instance_type          = var.instance_type
  subnet_id              = sort(data.aws_subnets.default.ids)[0]
  vpc_security_group_ids = [aws_security_group.totem.id]
  iam_instance_profile   = aws_iam_instance_profile.totem.name

  associate_public_ip_address = true

  # IMDSv2 com hop 1: os containers não alcançam as credenciais da instância.
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    volume_type = "gp3"
    volume_size = 20
    encrypted   = true
  }

  user_data = templatefile("${path.module}/user-data.sh.tftpl", {
    repository_url    = var.repository_url
    git_ref           = var.git_ref
    postgres_password = random_password.postgres.result
    totem_api_key     = random_password.totem_api_key.result
  })
  # Novo git_ref = nova EC2 com o código novo (o banco recomeça do seed).
  user_data_replace_on_change = true

  tags = {
    Name = "totem-ufmg"
  }

  lifecycle {
    # Uma AMI nova publicada pela Canonical não deve recriar a máquina sozinha.
    ignore_changes = [ami]
  }
}

data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "all_viewer_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}

# HTTPS com o certificado *.cloudfront.net, sem precisar de domínio. Sem cache: o Saldo muda a cada Recarga.
# Com o certificado padrão a AWS fixa a política TLSv1 e não aceita outra; navegadores atuais negociam TLS 1.3
# mesmo assim. Exigir TLS 1.2 no mínimo pede domínio próprio com certificado do ACM (ADR 0003).
resource "aws_cloudfront_distribution" "totem" { # nosemgrep: terraform.aws.security.aws-cloudfront-insecure-tls.aws-insecure-cloudfront-distribution-tls-version
  enabled         = true
  comment         = "Totem UFMG"
  price_class     = "PriceClass_100"
  is_ipv6_enabled = true

  origin {
    domain_name = aws_instance.totem.public_dns
    origin_id   = "ec2"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id         = "ec2"
    viewer_protocol_policy   = "redirect-to-https"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer_except_host.id
    compress                 = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}
