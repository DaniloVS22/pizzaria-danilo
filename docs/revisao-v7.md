# Revisão final da V7

Revisão feita pela IA em 08/12/2026, antes da publicação, procurando bugs,
falhas de segurança e problemas de privacidade. Não é auditoria independente.

## Corrigido nesta versão

| Gravidade | Problema |
|---|---|
| Alta | Sem limite de requisições: senha e pedidos podiam ser atacados em massa. |
| Alta | O bloqueio de login era global: qualquer visitante travaria o dono. |
| Média | Sem cabeçalhos de segurança, sem exigência de HTTPS. |
| Média | Nada impedia publicar com o banco numa pasta apagada a cada deploy. |
| Média | Sem backup periódico nem forma de restaurar. |
| Baixa | Rodapés diziam "somente neste computador". |

## Aberto (decidir ou conferir)

| Gravidade | Ponto | O que fazer |
|---|---|---|
| Média | O limite por IP confia no `X-Real-IP` da hospedagem. A documentação não garante que um valor enviado pelo visitante seja sobrescrito. | Conferido em 08/12/2026: o aluno rodou `npm run verificar` no site publicado (16/16, incluindo o IP falso). |
| Média | Qualquer pessoa pode criar pedidos falsos, e não há como cancelar ou apagar um pedido pela tela. | Aceitável na demonstração; para uso real, criar cancelamento e verificação. |
| Média | O limite geral de 300 pedidos por hora pode ser esgotado de propósito, barrando clientes. | Aceitável na demonstração. |
| Média | Backups no mesmo volume do banco. | Antes de uso real, copiar para fora da hospedagem. |
| Média | Cópias "manual", "antes-de-..." e "antes-de-restaurar" nunca expiram e contêm dados pessoais. | Apagar à mão. |
| Média | Senha única para cozinha e administração (ADR-006). | Evolução (V8). |
| Baixa | Cold start: o primeiro acesso pode falhar. | Explicar na apresentação; recarregar. |
| Baixa | O desligamento limpo (`SIGTERM`) não foi testado: o Windows não envia o sinal. | Definir `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=10` (o padrão é 0) e procurar `Desligando: banco fechado.` no log. |
| Baixa | O número de WhatsApp é fictício, mas poderia existir. | Não enviar a mensagem nos testes. |
| Baixa | Dados armazenados em servidor fora do Brasil. | Somente dados fictícios; revisar antes de uso real. |

## Checklist do guia

| Item | Situação |
|---|---|
| HTTPS | Conferido no site publicado (08/12/2026). |
| Nenhuma senha ou chave no repositório e no histórico | Conferido nos arquivos e commits atuais. |
| Dados reais de clientes só em produção | Usar somente fictícios. |
| Rotas de administração protegidas | Sim, com testes. |
| Logs sem telefone completo | Sim, com testes. |
| README com como rodar e link | Sim. |
