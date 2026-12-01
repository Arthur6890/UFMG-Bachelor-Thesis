variable "region" {
  description = "Região da AWS (ADR 0003: us-east-1, a mais barata)."
  type        = string
  default     = "us-east-1"
}

variable "git_ref" {
  description = "Commit (SHA completo) do repositório que a EC2 vai clonar e subir. Fixo para o deploy ser reproduzível."
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{40}$", var.git_ref))
    error_message = "Use o SHA completo do commit (40 caracteres hexadecimais): git rev-parse HEAD."
  }
}

variable "repository_url" {
  description = "Repositório público clonado pela EC2."
  type        = string
  default     = "https://github.com/Arthur6890/UFMG-Bachelor-Thesis.git"
}

variable "instance_type" {
  description = "Tipo da EC2. t4g.small (ARM, 2 GB) é elegível ao Free plan e aguenta o build do Next."
  type        = string
  default     = "t4g.small"
}
