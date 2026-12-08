# ADR-006 - Autenticação por sessão com cookie

**Contexto:** a V6 cria a administração. Ela e a cozinha precisam de proteção, e
o guia pede uma senha em variável de ambiente.

**Alternativas:**
1. HTTP Basic.
2. Senha em cabeçalho, guardada pela tela.
3. Sessão com cookie.
4. Token JWT.

**Decisão:** alternativa 3, sem dependência nova.
- Uma senha única em `ADMIN_SENHA` (mínimo de 12 caracteres), para administração
  e cozinha. Sem ela, as duas ficam bloqueadas.
- Comparação em tempo constante e sessão com identificador aleatório de 256 bits,
  guardada na memória do servidor.
- Cookie `HttpOnly` e `SameSite=Strict`, válido por 8 horas. `Secure` é ligado
  quando a conexão for HTTPS.
- Cinco senhas erradas bloqueiam o login por 15 minutos.
- Alterações com cabeçalho `Origin` de outro endereço são recusadas (403).

**Consequências** (limites da senha compartilhada):
- Não dá para saber quem fez cada mudança.
- Quem trabalha na cozinha também pode mudar preços e a taxa.
- Tirar o acesso de uma pessoa exige trocar a senha de todos (e reiniciar).
- A senha fica em texto no `.env`: quem lê o arquivo a conhece.
- Reiniciar o servidor zera o bloqueio e encerra as sessões.
- Cookies de `localhost` são compartilhados entre portas: outro programa servindo
  páginas neste computador poderia receber o cookie.
- Sem HTTPS, a proteção só é adequada neste computador.

**Para um sistema de verdade:** um usuário por pessoa, com senha guardada como
hash (scrypt ou argon2), perfis de acesso, registro de ações, sessões
persistentes, HTTPS e segundo fator.

**Atualização (V7):** o bloqueio de 5 erros passou a valer só para o IP que
errou, e não mais para todos. Em produção o cookie é `Secure` (ADR-008).
