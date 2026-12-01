# Fase 6: deploy na AWS Free plan

**Problema:** o Totem só rodava na máquina de quem clonasse o repositório. E a conta AWS gratuita fecha sozinha em 6 meses, então um deploy "para sempre" não existe sem pagar.

**Correção:**
- O Terraform em `infra/` cria uma EC2 t4g.small que roda o mesmo `docker-compose.yml` da Fase 5, com o CloudFront na frente para dar HTTPS sem precisar comprar domínio.
- Na rede, só o CloudFront chega à porta 80. Não há SSH (o acesso é pelo SSM), e a API e o Postgres não têm porta para fora.
- Os segredos são gerados pelo próprio Terraform, e a chave pública do `.env.example` nunca vai para a nuvem.
- O ciclo é subir, gravar e destruir.

**Por quê:** infraestrutura como código transforma o deploy em algo que se repete em qualquer conta com um `apply` e se apaga por inteiro com um `destroy`. A entrega deixa de ser "o link" e passa a ser "o código que cria o link". O ADR 0003 registra o custo e cada risco aceito, como o trecho HTTP entre o CloudFront e a EC2.

**Evidência:** _a preencher depois do apply_ (URL, vídeo e saída do destroy em `docs/evidencias/`).

**Frase para post:** "Meu deploy não depende de uma conta viva: `terraform apply` sobe o Totem com HTTPS em minutos, e `terraform destroy` apaga tudo, sem deixar conta para pagar."
