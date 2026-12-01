# ADR 0003: hospedagem na AWS Free plan

- **Status:** aceito
- **Data:** 2026-12-01
- **Decisão de:** Arthur

## Contexto

O Totem precisa rodar numa URL pública com HTTPS, sem custo para um projeto pessoal. A conta AWS anterior foi encerrada e a nova está no **Free plan**. As regras foram conferidas em 2026-12-01:

- **Créditos:** US$ 100 na criação da conta, mais até US$ 100 ganhos com atividades do console. ([free-tier-plans](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), [FAQ](https://aws.amazon.com/free/free-tier-faqs/))
- **Duração:** 6 meses ou até os créditos acabarem, o que vier primeiro. O plano não pode ser estendido. ([free-tier-plans](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), [termos](https://aws.amazon.com/free/terms/))
- **Fim do plano:** a conta é suspensa ou fechada e os dados ficam guardados por 90 dias. Depois disso, só continuam se houver upgrade para o plano pago; caso contrário, tudo é apagado. ([free-tier-plans](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html))
- **Serviços:**
  - EC2 e RDS estão disponíveis no Free plan. ([aws.amazon.com/free](https://aws.amazon.com/free/))
  - Tipos de EC2 elegíveis: t3.micro/small, t4g.micro/small, t8i.micro/small, t9g.micro/small, c7i-flex.large e m7i-flex.large. ([ec2-free-tier-usage](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html))
  - RDS elegível: db.t3.micro e db.t4g.micro. ([rds/free](https://aws.amazon.com/rds/free/))
- **IPv4 público:** custa US$ 0,005 por hora, e a página de preços não menciona cota gratuita para ele. ([vpc/pricing](https://aws.amazon.com/vpc/pricing/))
- **Divergência:** a FAQ diz que os créditos vencem em 6 meses em um trecho e em 12 meses em outro. Para este projeto não faz diferença, porque o plano acaba em 6 meses de qualquer jeito.

O Arthur não vai pagar o plano pago, então **a conta vai fechar**. O próprio plano de atualização já previa isso: o link ao vivo é bônus. A entrega é a infraestrutura como código mais as evidências em `docs/evidencias/`.

## Decisão

- **Ciclo "subir, gravar, destruir":** `terraform apply`, gravação do fluxo funcionando, `terraform destroy`. A infraestrutura fica no ar só pelas horas necessárias, e o crédito que sobra permite subir de novo para mostrar numa entrevista, enquanto a conta existir.
- **Máquina:**
  - uma EC2 **t4g.small** (ARM, 2 GB) em **us-east-1**, com Ubuntu 24.04;
  - roda o **mesmo `docker-compose.yml` da Fase 5**: Postgres, migrate, API e Totem;
  - um arquivo extra (`infra/docker-compose.aws.yml`) só abre a porta 80 e liga o reinício automático.
- **Entrega do código:** na primeira inicialização, a EC2 clona o repositório (público) num commit fixo e roda `docker compose up --build`. Não há registro de imagens.
- **HTTPS:** o **CloudFront** fica na frente, com o certificado padrão `*.cloudfront.net` e sem cache. A EC2 só aceita a porta 80 vinda dos IPs do CloudFront (prefix list gerenciada pela AWS).
- **Banco:** Postgres em container, sem porta para fora da EC2, no disco criptografado da instância. Backup por snapshot manual do disco e `pg_dump`, com os comandos no `infra/README.md`.
- **Acesso:** SSM Session Manager, sem porta 22 e sem chave SSH.
- **Segredos:** o Terraform gera `POSTGRES_PASSWORD` e `TOTEM_API_KEY` aleatórios, e a chave de exemplo do `.env.example` nunca vai para a nuvem. Os segredos ficam no estado local do Terraform, que é ignorado pelo git.
- **IaC:** Terraform, com estado local.

## Alternativas consideradas

- **EC2 + RDS:** backup gerenciado, mas dois serviços para configurar e cerca do dobro do custo. Rejeitada por simplicidade.
- **ECS Fargate + RDS:** precisa de load balancer, que custa mais e é complexo demais para um Totem. Rejeitada.
- **Domínio próprio + Caddy, ou sslip.io + Caddy:** o domínio próprio tem custo fora dos créditos; o sslip.io depende de terceiros. O CloudFront dá HTTPS sem nenhum dos dois.
- **Imagens publicadas no GHCR pelo CI:** subiria mais rápido, mas exige um workflow com permissão de escrita e build multi-arquitetura. Fica para depois, se o deploy virar rotina.
- **Snapshot diário automático (DLM):** os snapshots sobrevivem ao `destroy` e continuariam gastando crédito. Rejeitada no ciclo "subir, gravar, destruir".
- **OpenTofu / CloudFormation:** o Terraform é o mais pedido em vagas, e a sintaxe vale também para o OpenTofu.
- **Plano pago, ou contas novas em sequência:** o primeiro tem custo; o segundo vai contra os termos da AWS. Rejeitadas.

## Consequências

- **Custo estimado:**
  - preços de tabela de us-east-1: t4g.small cerca de US$ 0,017/h, IPv4 US$ 0,005/h, disco gp3 de 20 GB cerca de US$ 1,60/mês, CloudFront com tráfego desprezível;
  - **uma tarde no ar custa menos de US$ 1**, e um mês inteiro, cerca de US$ 18;
  - só o preço do IPv4 foi conferido na página da AWS. Os outros são valores de referência.
- **Trecho sem criptografia:** do CloudFront até a EC2 o tráfego vai em HTTP (o CloudFront exige certificado válido na origem, e a EC2 não tem domínio). Esse trecho passa Nome e Saldo do Usuário de exemplo sem criptografia. Para dados reais, seria preciso um domínio com certificado na origem, ou VPC origin com subnet privada (que pede NAT, e o NAT é caro). A `TOTEM_API_KEY` não passa por esse trecho: ela só circula dentro da EC2.
- **TLS mínimo do CloudFront:** com o certificado padrão, a AWS fixa a política em TLSv1 e não deixa mudar. Navegadores atuais negociam TLS 1.3 mesmo assim. Exigir no mínimo TLS 1.2 pede domínio próprio com certificado do ACM. O Semgrep acusa isso, e a regra foi suprimida no código com essa justificativa.
- **Acesso direto à EC2:** qualquer distribuição CloudFront (inclusive de outra conta) pode chegar à porta 80 da EC2. Pelo endereço direto, a pessoa vê o mesmo Totem; a API continua fechada.
- **Disco único:** se a EC2 for apagada, o banco vai junto. Para uma demonstração com seed isso é aceitável; o snapshot manual cobre o resto.
- **Ao fim do Free plan,** a conta fecha. Ficam o Terraform, o `infra/README.md` e as evidências em `docs/evidencias/`. Em qualquer conta nova, o `apply` recria tudo.
