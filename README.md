# Pizzaria do Seu João

Sistema de pedidos de uma pizzaria, feito em versões (V0 a V7) como projeto
acadêmico (IFCE). **Use somente dados fictícios.**

- **Cliente:** escolhe sabor, tamanho, retirada ou entrega, e confirma o pedido
  por um link do WhatsApp.
- **Cozinha:** acompanha os pedidos e avança o status.
- **Administração:** sabores, preços, disponibilidade e taxa de entrega.

**Link publicado:** https://outstanding-bravery-production-847230d5.up.railway.app
(versão `v7`, homologada em 08/12/2026)

## Uso de IA

Projeto desenvolvido com apoio de IA (Claude Code): planejamento, código, testes,
revisões e documentação. As decisões e os testes do aluno estão em
[docs/diario/](docs/diario/), e os pedidos feitos à IA, em
[docs/prompts.md](docs/prompts.md).

## Tecnologias

HTML, CSS e JavaScript puro no frontend. Node.js 24, Express e SQLite (módulo
nativo `node:sqlite`) no backend. O Express é a única dependência.

## Como rodar no seu computador

Precisa do Node.js 24. No PowerShell, na pasta do projeto:

```powershell
Copy-Item backend/.env.example backend/.env   # só na primeira vez
# abra backend/.env e defina ADMIN_SENHA (mínimo de 12 caracteres)
npm run build                                 # instala as dependências
npm start
```

| Tela | Endereço |
|---|---|
| Cliente | http://localhost:3000 |
| Cozinha | http://localhost:3000/cozinha.html |
| Administração | http://localhost:3000/admin.html |

Se já existe um `backend/.env`, não o sobrescreva. No computador, o servidor só
aceita conexões da própria máquina.

Testes (usam bancos temporários, nunca o seu): `npm test`.

## Estrutura de pastas

```text
frontend/            páginas, estilos e scripts do navegador
  config.js          endereço da API
backend/
  src/
    server.js        monta o servidor
    ambiente.js      variáveis de ambiente; desenvolvimento x produção
    seguranca.js     endereço permitido, HTTPS e cabeçalhos
    limites.js       limite de requisições
    routes/          rotas HTTP
    services/        regras de negócio
    data/            consultas ao banco
    db/              conexão, migrations, dados iniciais e cópias
  scripts/           comandos de manutenção
  test/              testes automatizados
docs/                decisões (ADRs), LGPD, diário e revisões
package.json         comandos usados pela hospedagem
```

## Variáveis de ambiente

Os valores ficam em `backend/.env` (computador) ou no painel da hospedagem.
**Nunca no repositório.**

| Variável | Para que serve | Computador | Produção |
|---|---|---|---|
| `NODE_ENV` | `production` liga as proteções de produção | não definir | obrigatória |
| `URL_PUBLICA` | endereço `https` do site | não definir | obrigatória |
| `ADMIN_SENHA` | senha da cozinha e da administração (12+) | para entrar | obrigatória |
| `CAMINHO_BANCO` | arquivo do banco SQLite | opcional | obrigatória, no volume |
| `PORT` | porta do servidor | opcional (3000) | definida pela hospedagem |
| `HOST` | interface de rede | ignorada | opcional (`0.0.0.0`) |

Em produção o servidor **não inicia** se faltar uma obrigatória, se a URL não
for `https`, se a senha for curta ou se o banco estiver dentro da pasta do
projeto (seria apagado no próximo deploy).

### Endereço da API

As páginas são entregues pelo próprio backend, então `frontend/config.js` fica
com `URL_API = ''` (mesma origem) e **não é preciso liberar CORS**. Hospedar o
frontend em outro endereço exigiria mudar também o CORS, o cookie e a CSP.

## O que muda em produção

| | Computador | Produção |
|---|---|---|
| Quem acessa | só a própria máquina | a internet, pelo endereço público |
| Protocolo | HTTP | HTTPS obrigatório, com HSTS |
| Cookie de sessão | sem `Secure` | com `Secure` |
| Limite de requisições | só o bloqueio de senha | por IP e geral para pedidos |
| Banco | `backend/dados/` | volume persistente |
| Backup diário | não | sim, guardado por 7 dias |

## Publicação na Railway

O roteiro completo, com cada campo do painel, os custos e os testes, está em
[docs/publicacao-railway.md](docs/publicacao-railway.md). Resumo:

| Campo | Valor |
|---|---|
| Branch | `feature/deploy` |
| Root Directory | raiz do repositório (inclui `backend/` e `frontend/`) |
| Build | `npm run build` |
| Start | `node backend/src/server.js` |
| Healthcheck | `/saude` |
| Volume | `/dados` |

Depois de publicar, confira a segurança com
`npm run verificar -- https://endereco-do-site` (na pasta `backend/`).

### Cold start

No plano gratuito o serviço **dorme** depois de 5 a 10 minutos parado. O
primeiro acesso seguinte precisa ligar o servidor: demora mais e pode dar erro
502. O cardápio tenta carregar até 3 vezes; se a própria página não abrir, é
preciso recarregar. O envio do pedido nunca é repetido sozinho, para não
duplicar. Ao dormir, as sessões se perdem e é preciso entrar de novo; o banco
continua no volume.

## Backup e recuperação

Em produção há um backup por dia em `backups/`, ao lado do banco, guardado por
7 dias (com o serviço dormindo, ele é feito quando o servidor liga). Comandos,
na pasta `backend/`:

```powershell
npm run backup                              # cópia manual
npm run restaurar                           # lista as cópias
npm run restaurar -- <arquivo> --confirmar  # restaura
```

A restauração guarda antes uma cópia do estado atual. Pare o servidor ou evite
pedidos enquanto restaura, e reinicie-o depois. Na hospedagem, os comandos
precisam do terminal do serviço (ainda não testado na Railway).

**Os backups ficam no mesmo volume do banco:** se o volume for perdido, eles vão
junto. Eles também contêm dados pessoais; só os diários são apagados sozinhos.

## Manutenção e privacidade

Na pasta `backend/`:

```powershell
npm run ver-pedidos                          # pedidos sem dados pessoais
npm run limpar-dados                         # aplica a retenção de 90 dias
npm run titular -- ver "(85) 90000-0001"     # pedido do titular
npm run titular -- apagar "(85) 90000-0001"
```

Detalhes em [docs/seguranca-lgpd.md](docs/seguranca-lgpd.md). Limites
conhecidos em [docs/revisao-v7.md](docs/revisao-v7.md).
