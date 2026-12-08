# Roteiro de publicação na Railway

Conferido na documentação oficial em 08/12/2026. Os nomes de botões podem mudar.

## Teste de 30 dias x plano gratuito

| | Teste (conta nova) | Plano Free (depois) |
|---|---|---|
| Crédito | US$ 5 **uma vez**, válido 30 dias | US$ 5 **por mês**, não acumula |
| Cartão | não pede | não pede |
| Serviço dorme parado | não | **sim** (5 a 10 minutos) |
| Limites | até 1 GB de RAM, 5 serviços | 1 projeto, 3 serviços, 0,5 GB de RAM |
| Volume | 0,5 GB, até 3 | 0,5 GB, **só 1** |
| Quando o crédito acaba | os serviços param | param até o mês seguinte; o volume é mantido |

**Atenção:** o teste não vira Free sozinho. Quando ele acabar (30 dias ou US$ 5),
entre em <https://railway.com/workspace/plans>, escolha **Free** e faça um novo
deploy. Volumes criados no teste são **apagados 30 dias depois** de o crédito
vencer se nada for feito.

Fontes: [Free Plan](https://docs.railway.com/pricing/free-plan) e
[Cost Control](https://docs.railway.com/pricing/cost-control).

## Antes de começar

Crie **um só projeto** (o Free permite um). Não cadastre cartão e não clique em
*Upgrade*.

## 1. Criar o serviço sem publicar o branch errado

Criar direto a partir do repositório pode publicar o `main`, que ainda é a V2.

1. *New Project* → **Empty Project**.
2. No quadro do projeto: *Add* → **Empty Service**.
3. Faça os passos 2, 3 e 4 **antes** de conectar o repositório.

## 2. Variáveis (aba *Variables* do serviço)

| Nome | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `URL_PUBLICA` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `CAMINHO_BANCO` | `/dados/pizzaria.db` |
| `ADMIN_SENHA` | **sua senha nova**, com 12 caracteres ou mais |
| `PORT` | `8080` |
| `RAILPACK_NODE_VERSION` | `24` |
| `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` | `10` |

Copie `${{RAILWAY_PUBLIC_DOMAIN}}` exatamente assim: a Railway troca pelo domínio.
A senha deve ser diferente da local e digitada só no painel. Não a envie por
chat, print ou commit.

## 3. Volume

Botão direito no quadro (ou `Ctrl+K`) → **Volume** → ligue ao serviço.

- **Mount Path:** `/dados`

## 4. Domínio (*Settings* → *Networking* → *Public Networking*)

**Generate Domain**, com a porta (*target port*) `8080`. Será um endereço
`algo.up.railway.app`, com HTTPS. Mudanças de rede valem na hora.

Se o painel não deixar gerar o domínio antes do primeiro deploy, faça o passo 5
primeiro: o deploy falhará pedindo `URL_PUBLICA`. Gere o domínio e faça outro.

## 5. Origem e comandos (*Settings*)

| Campo | Valor |
|---|---|
| Source → repositório | `DaniloVS22/pizzaria-danilo` |
| Source → **branch** | `feature/deploy` |
| **Root Directory** | `/` (a raiz; deixe vazio) |
| Build → **Custom Build Command** | `npm run build` |
| Deploy → **Custom Start Command** | `node backend/src/server.js` |
| Deploy → **Healthcheck Path** | `/saude` |
| Deploy → Serverless | ligado (no Free já é assim) |
| Deploy → Replica Limits | 1 vCPU e 0,5 GB |
| Deploy → Replicas | 1 (volume não permite mais) |

Depois, clique em **Deploy** na faixa de mudanças pendentes.

**Não use `backend` como Root Directory:** a pasta `frontend/` ficaria de fora.
Na raiz, o `package.json` instala as dependências de `backend/` e o servidor
entrega os arquivos de `frontend/`. Não crie `railway.json`.

## 6. Proxy

Nada a configurar no painel. A Railway termina o HTTPS e repassa a requisição
com `X-Forwarded-Proto` e `X-Real-IP`; o código confia em um proxy
(`trust proxy 1`).

## 7. Conferir os logs

- **Build:** Node 24, `npm run build` sem erro.
- **Deploy:** `Produção: porta 8080, endereço https://...` e healthcheck aprovado.

| Se aparecer | Causa provável |
|---|---|
| `Produção não iniciada. Defina: ...` | variável faltando ou domínio não gerado |
| `Cannot find module 'express'` | build command ou Root Directory errados |
| Erro de permissão em `/dados` | criar a variável `RAILWAY_RUN_UID=0` |
| `Endereço não permitido.` na tela | `URL_PUBLICA` diferente do domínio usado |

## 8. Proteção contra cobranças

- A proteção principal é **ficar no Free sem cartão**: acabado o crédito, o site
  para, sem cobrança.
- O *Hard limit* tem mínimo de US$ 10: acima do crédito gratuito, ele **não**
  serve de trava aqui. Opcional: *Workspace* → *Usage* → alerta por e-mail em
  US$ 4.
- Não ative ambientes por Pull Request nem crie outros serviços.
- Olhe a página *Usage* depois do primeiro dia.
- Cada push em `feature/deploy` publica de novo. Não faça push durante a
  apresentação.

## 9. Testes de segurança

No seu computador, na pasta `backend/`:

```powershell
npm run verificar -- https://SEU-DOMINIO.up.railway.app
```

Esperado: todas as linhas `OK`. Ele não usa sua senha e não cria pedidos, mas
**bloqueia o login do seu IP por 15 minutos**: rode por último.

Se falhar o item "IP falso não escapa do bloqueio", **pare** e não divulgue o
link: o limite por IP pode ser contornado e o código precisa mudar.

Pelo celular, só com dados fictícios (e **sem enviar** a mensagem no WhatsApp):

- [ ] O site abre com cadeado.
- [ ] Um pedido é confirmado.
- [ ] A cozinha pede senha, mostra o pedido e avança o status.
- [ ] A administração pede senha e salva uma alteração.

## 10. Persistência após novo deploy

1. Crie um pedido fictício e anote o número.
2. Na administração, mude a taxa de entrega para um valor fácil de lembrar.
3. No serviço, aba *Deployments* → menu do deploy atual → **Redeploy**.
4. Aguarde. Há um intervalo curto fora do ar (normal com volume).
5. Entre de novo: o pedido e a taxa continuam, e o próximo pedido tem o número
   seguinte.
6. No log do deploy **anterior**, procure `Desligando: banco fechado.`

Se o pedido sumiu, confira o Mount Path (`/dados`) e `CAMINHO_BANCO`.

## Registro da homologação (08/12/2026)

| Item | Valor |
|---|---|
| Endereço | https://outstanding-bravery-production-847230d5.up.railway.app |
| Commit publicado | `a2fbbec` (branch `feature/deploy`) |
| Ambiente na Railway | `amusing-motivation / production` |

Como o commit foi conferido: o GitHub registra o deploy da Railway nesse commit,
com sucesso, e os nove arquivos do frontend publicado são idênticos aos dele.

Testes de segurança (aluno): `npm run verificar`, 16/16.

Testes funcionais (aluno): acesso pelo celular; pedido fictício; recebimento na
cozinha; status "em preparo"; mudança de preço; redeploy; pedido, status e preço
preservados; pedido finalizado; preço restaurado. Todos passaram.

A tag `v7` fica no commit de documentação que encerra a versão. O código dela é o
mesmo de `a2fbbec`: depois dele só mudaram documentos.

## 11. Depois de validar

Feito em 08/12/2026: link no README, diário da V7 e tag `v7`.
