# Evidências do deploy na AWS (Fase 6)

A conta AWS no Free plan fecha depois de 6 meses (ADR 0003). O link ao vivo é temporário; o que fica são as evidências desta pasta, o Terraform em `infra/` e o `infra/README.md`.

| Arquivo | O que mostra |
|---|---|
| _a preencher depois do apply_ | |

O que registrar a cada ciclo "subir, gravar, destruir":

1. A saída do `terraform apply`, com a `url` do CloudFront.
2. Um vídeo curto do fluxo na URL pública: busca do Número de série → Recarga → sucesso → finalizar.
3. Um print do cadeado HTTPS na barra de endereço.
4. Um print do security group, mostrando só a porta 80 aberta e só para o CloudFront.
5. A saída do `terraform destroy` (`Destroy complete!`).
6. Um print do Billing com o gasto do dia.

Antes de salvar, confira que nenhum print mostra o ID da conta, chaves ou o conteúdo do user data.
