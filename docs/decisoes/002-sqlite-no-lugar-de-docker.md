# ADR-002 - SQLite no lugar de MySQL em Docker

**Contexto:** o guia da V4 pede MySQL 8 em Docker e autoriza SQLite como Plano B
se o Docker não rodar no computador. Em 02/12/2026 o Docker não estava
instalado, e o `wsl --status` informou que o WSL2 não podia iniciar porque a
virtualização não estava habilitada na máquina.

**Alternativas:**
1. Habilitar a virtualização na BIOS e usar Docker com MySQL 8.
2. SQLite com o módulo nativo `node:sqlite`.
3. SQLite com um pacote do npm, como `better-sqlite3`.

**Decisão:** alternativa 2. Chegamos a pausar a implementação para tentar o
Docker, mas decidimos não alterar a BIOS neste momento. O `node:sqlite` já vem
no Node 24 e não exige instalar nada.

**Consequências:**
- Melhora: o banco é um arquivo, funciona sem instalação e os testes usam bancos
  temporários. Tabelas, chaves e transações continuam sendo praticados.
- Piora: não praticamos containers e volumes. O SQLite grava um processo por vez
  e não tem usuários nem senha. O `node:sqlite` é mais novo que as bibliotecas
  tradicionais e exige Node 24 ou superior. Migrar para MySQL exigirá adaptar o
  SQL e tornar o acesso aos dados assíncrono.
