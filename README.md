# Pizzaria do Seu João

Sistema de pedidos de uma pizzaria, feito em versões pequenas (V0 a V8) na
disciplina de Arquitetura de Sistemas (IFCE Campus Boa Viagem).
**Use somente dados fictícios.**

**Link publicado:** https://outstanding-bravery-production-847230d5.up.railway.app
(versão `v7`, homologada em 08/12/2026)

O aluno informou, em 08/12/2026, que o projeto foi apresentado ao professor e
validado.

## Funcionalidades

- **Cliente:** cardápio, carrinho, retirada ou entrega com taxa, total
  recalculado no servidor e confirmação por link do WhatsApp.
- **Cozinha** (com senha): pedidos novos, em preparo e prontos, atualizados a
  cada cinco segundos, avançando um passo por vez.
- **Administração** (com senha): cadastro e edição de sabores, preços,
  esgotado, desativação e taxa de entrega.
- **Dados:** banco SQLite, preço congelado no pedido, anonimização após 90 dias
  e cópias de segurança em produção.

## Situação da V8

| Parte | Situação |
|---|---|
| Três refatorações SOLID | Concluídas ([antes e depois](docs/refatoracoes-solid.md)) |
| Três evoluções (pagamento, cancelamento, horário) | **Não implementadas**; há [plano](docs/plano-v8.md) |
| Análise do cardápio de referência | Não registrada |

O site publicado está na V7. As refatorações não mudam o comportamento.

## Tecnologias

HTML, CSS e JavaScript puro no frontend. Node.js 24, Express 5 e SQLite (módulo
nativo `node:sqlite`) no backend. O Express é a única dependência. Testes com
`node:test`.

## Instalação e execução

Precisa do [Node.js 24](https://nodejs.org) e do Git. No PowerShell:

```powershell
git clone https://github.com/DaniloVS22/pizzaria-danilo.git
cd pizzaria-danilo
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

O banco é criado sozinho, com o cardápio inicial. Se já existe um
`backend/.env`, não o sobrescreva. No computador, o servidor só aceita conexões
da própria máquina.

## Testes

```powershell
npm run build   # se ainda não instalou
npm test        # 119 testes; usam bancos temporários, nunca o seu
```

Segurança do site publicado: na pasta `backend/`,
`npm run verificar -- https://outstanding-bravery-production-847230d5.up.railway.app`.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/diario/](docs/diario/) | Diário de cada versão |
| [docs/prompts.md](docs/prompts.md) | Registro dos pedidos feitos à IA |
| [docs/decisoes/](docs/decisoes/) | Decisões de arquitetura (ADRs) |
| [docs/seguranca-lgpd.md](docs/seguranca-lgpd.md) | Dados pessoais e segurança |
| [docs/refatoracoes-solid.md](docs/refatoracoes-solid.md) | Refatorações da V8 |
| [docs/relatorio-reflexivo.md](docs/relatorio-reflexivo.md) | Relatório reflexivo do aluno |
| [docs/auditoria-academica.md](docs/auditoria-academica.md) | Situação de cada requisito |

## Uso de IA

Projeto desenvolvido com apoio de IA. O ChatGPT ajudou a organizar o projeto,
escrever os pedidos e estudar os conceitos; o Claude Code fez a execução técnica:
código, testes, revisões e documentação. As decisões e os testes do aluno estão nos diários.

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
