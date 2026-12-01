output "url" {
  description = "URL pública do Totem (HTTPS pelo CloudFront)."
  value       = "https://${aws_cloudfront_distribution.totem.domain_name}"
}

output "instance_id" {
  description = "EC2 do Totem, para o SSM: aws ssm start-session --target <id>."
  value       = aws_instance.totem.id
}

output "root_volume_id" {
  description = "Disco da EC2 (onde está o Postgres), para o snapshot manual."
  value       = aws_instance.totem.root_block_device[0].volume_id
}
