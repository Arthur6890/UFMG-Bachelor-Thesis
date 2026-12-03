# Infra: deploy na AWS (Terraform)

Arquitetura e motivos: [ADR 0003](../docs/adr/0003-hospedagem.md).

```
Navegador ──HTTPS──▶ CloudFront ──HTTP:80──▶ EC2 t4g.small (us-east-1)
                                              └─ docker compose: Totem (Next) → API → Postgres
```

- A EC2 só aceita a porta 80 vinda do CloudFront.
- Não há SSH: o acesso é pelo SSM.
- A API e o Postgres não têm porta para fora da EC2.

O ciclo é **subir, gravar, destruir**: a conta está no Free plan, que acaba em 6 meses ou quando os créditos terminam. Não deixe nada ligado à toa.

## Antes do primeiro apply (uma vez por conta)

1. **Orçamento com alerta:** no console, em Billing → Budgets → Create budget, escolha o modelo "Zero spend" ou um orçamento mensal de US$ 1, com o seu e-mail. Faça isso **antes** de criar qualquer recurso.
2. **Credencial para o CLI (nunca a do root):**
   - O mais simples é ativar o IAM Identity Center, criar um usuário com o conjunto de permissões `AdministratorAccess` e rodar `aws configure sso`.
   - A alternativa é um usuário IAM com chave de acesso, rodando `aws configure`.
   - Confira com `aws sts get-caller-identity`.
3. Para abrir terminal na EC2 pelo CLI, instale o Session Manager plugin com `winget install Amazon.SessionManagerPlugin`. Pelo console funciona sem ele.

## Subir (apply)

Os comandos desta página rodam no PowerShell ou no Git Bash, na sua máquina, exceto os marcados como "dentro da sessão SSM".

```powershell
cd infra
terraform init
git fetch origin
terraform apply -var "git_ref=$(git rev-parse origin/feat/fase-6-deploy-aws)"
```

- O `git_ref` é o commit que a EC2 vai clonar. Ele precisa estar no GitHub **e conter a pasta `infra/`**, porque a EC2 usa o `infra/docker-compose.aws.yml` desse commit. A Fase 6 vive na branch `feat/fase-6-deploy-aws`, sem merge na `main`: a `main` não tem `infra/`, e com um commit dela o deploy falha com 502.
- O `apply` mostra o plano e pede `yes`.
- O CloudFront leva de 5 a 10 minutos para ficar pronto. Na EC2, instalar o Docker e fazer o build leva outros 5 a 10 minutos.
- No fim, o Terraform mostra a saída `url` (https://xxxx.cloudfront.net). Abra e use o Número de série `1`.
- Enquanto o build não termina, o CloudFront responde 502/504.

Para acompanhar o build:

```powershell
aws ssm start-session --target "$(terraform output -raw instance_id)"
```

Dentro da sessão SSM:

```bash
sudo tail -f /var/log/cloud-init-output.log
sudo docker compose -f /opt/totem/docker-compose.yml -f /opt/totem/infra/docker-compose.aws.yml ps
```

Para mudar o código no ar, rode o `apply` de novo com outro `git_ref`. A EC2 é recriada com o código novo, e o banco recomeça do seed.

## Backup (snapshot manual)

O Postgres guarda os dados no disco da EC2. O snapshot copia esse disco para fora da instância, então sobrevive ao `destroy`:

```powershell
aws ec2 create-snapshot --volume-id "$(terraform output -raw root_volume_id)" --description "totem-ufmg"
```

Para restaurar, crie um volume a partir do snapshot no console (EC2 → Snapshots → Create volume) e anexe numa instância.

**O `destroy` não apaga snapshots manuais.** Depois de usar, apague com `aws ec2 delete-snapshot --snapshot-id <id>`, senão eles continuam gastando crédito.

## Destruir (destroy)

```powershell
cd infra
terraform destroy -var "git_ref=$(git rev-parse origin/feat/fase-6-deploy-aws)"
```

Resultado esperado: `Destroy complete! Resources: 10 destroyed.` São eles:

- a distribuição do CloudFront (desativar e apagar leva alguns minutos);
- a EC2 e o disco dela, com o banco;
- o security group e as duas regras;
- o papel IAM, o anexo da política e o instance profile;
- as duas senhas geradas.

Depois do destroy, confira:

- no console da EC2, nenhuma instância `totem-ufmg` em execução e nenhum snapshot em Elastic Block Store → Snapshots;
- no CloudFront, nenhuma distribuição "Totem UFMG";
- em Billing → Bills, o gasto do dia.

## Segredos

- O Terraform gera a senha do Postgres e a `TOTEM_API_KEY`; o `.env.example` público nunca vai para a nuvem.
- Os dois valores ficam no `terraform.tfstate` (ignorado pelo git) e no user data da EC2, que o console mostra a quem tem acesso à conta. Não compartilhe o estado.
- Na EC2, o `.env` fica em `/opt/totem/.env` e só o root lê.
