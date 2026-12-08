# Relatório Reflexivo — Pizzaria do Seu João

**Aluno:** Danilo Vieira da Silva  
**Curso:** Análise e Desenvolvimento de Sistemas  
**Instituição:** IFCE – Campus Boa Viagem  
**Disciplina:** Arquitetura de Sistemas  
**Professor:** Renato William Rodrigues de Souza  
**Semestre:** 2026.2

## 1. Minha experiência durante o desenvolvimento

O desenvolvimento do projeto Pizzaria do Seu João foi uma experiência muito importante para minha formação, principalmente porque consegui acompanhar o processo de criação de um sistema do começo ao fim.

Antes do projeto, eu tinha muitas dúvidas sobre como as diferentes partes de um sistema se comunicavam. Uma das minhas principais dúvidas era entender como o código se comunicava com o banco de dados e como as informações preenchidas pelo usuário chegavam até ele.

A divisão do projeto em versões me ajudou bastante nesse processo. Em vez de começar diretamente com um sistema completo, fui acompanhando a evolução de uma página simples até uma aplicação com frontend, backend, banco de dados e hospedagem na internet.

Essa organização também me ajudou a entender que o desenvolvimento de software envolve muito mais do que escrever código. É necessário planejar, testar, corrigir, documentar e organizar as etapas do projeto.

## 2. O uso da inteligência artificial

Durante o desenvolvimento, utilizei principalmente duas ferramentas de inteligência artificial: ChatGPT e Claude Code.

O ChatGPT me ajudou na organização do projeto, na criação de prompts mais efetivos para o Claude Code e na análise das respostas que ele apresentava. Também utilizei o ChatGPT para entender o que havia sido implementado, identificar o que ainda faltava fazer e estudar os conceitos envolvidos em cada versão.

O Claude Code ficou mais voltado para a execução técnica, realizando alterações nos arquivos, implementando funcionalidades, executando testes e corrigindo problemas.

Essa divisão foi importante para mim. Enquanto uma ferramenta me ajudava a organizar e compreender o desenvolvimento, a outra me auxiliava na implementação.

Percebi que utilizar inteligência artificial não significa simplesmente pedir que ela desenvolva um sistema inteiro. É necessário saber orientar a ferramenta, acompanhar os resultados e verificar se aquilo que foi implementado realmente atende ao objetivo.

## 3. Erros e limitações da inteligência artificial

Durante o desenvolvimento, também percebi que a inteligência artificial pode cometer erros, mesmo quando apresenta uma solução aparentemente correta.

Alguns exemplos identificados durante os testes e as revisões do projeto foram:

**Primeiro erro — Envio duplicado de pedidos**

Durante o desenvolvimento do backend, foi identificado um problema relacionado à possibilidade de envio duplicado de pedidos. Foi necessário revisar o comportamento do frontend durante o envio e criar proteções para evitar que uma mesma ação gerasse pedidos repetidos.

Esse problema mostrou a importância de considerar não apenas o funcionamento normal do sistema, mas também situações inesperadas durante sua utilização.

**Segundo erro — Atualização do painel da cozinha**

O painel da cozinha foi desenvolvido para atualizar automaticamente os pedidos. Durante os testes, foi identificado que essa atualização poderia fazer com que o usuário perdesse o foco do teclado.

Foi necessário corrigir esse comportamento para melhorar a utilização do painel. Com isso, pude perceber que um sistema pode estar funcionando tecnicamente e ainda apresentar problemas de usabilidade.

**Terceiro erro — Painel da cozinha sem pedidos**

Outro problema identificado ocorreu quando o painel da cozinha estava vazio. Após a autenticação, a interface poderia permanecer exibindo uma mensagem de espera, mesmo quando não existiam pedidos.

Esse comportamento foi corrigido e recebeu um novo teste para evitar que o problema voltasse a acontecer.

Esses problemas foram identificados com o auxílio das ferramentas de inteligência artificial durante os testes e as revisões. Eles me ajudaram a perceber que o código gerado pela IA precisa ser validado e que não devemos considerar uma funcionalidade concluída apenas porque ela foi implementada.

## 4. A evolução dos meus prompts

Ao longo do projeto, também fui aprendendo a melhorar a maneira como utilizava a inteligência artificial.

Nas primeiras versões, as solicitações eram mais simples, pois o projeto ainda estava começando. Conforme o sistema foi crescendo, percebi que precisava fornecer mais informações e estabelecer objetivos mais claros.

Com o auxílio do ChatGPT, passei a organizar os prompts enviados ao Claude Code, especificando o que deveria ser implementado, quais funcionalidades precisavam ser preservadas, quais testes deveriam ser realizados e quais informações deveriam ser apresentadas ao final de cada etapa.

Também passei a solicitar revisões antes de considerar uma versão concluída.

Isso me ajudou a otimizar o uso do Claude Code e a organizar melhor o desenvolvimento. Aprendi que a qualidade das instruções influencia diretamente a qualidade dos resultados obtidos.

## 5. Minha maior dificuldade

A etapa em que tive mais dificuldade foi a publicação do sistema na internet, utilizando a plataforma Railway.

Até aquele momento, estava mais acostumado a executar o projeto no meu próprio computador. Publicar o sistema exigiu que eu compreendesse outros conceitos, como variáveis de ambiente, configurações de produção, hospedagem e persistência do banco de dados.

Também foi necessário entender que o banco de dados precisava continuar armazenando as informações mesmo depois de uma nova publicação da aplicação.

Durante essa etapa, realizei testes no sistema publicado, verificando o funcionamento do cardápio, do painel da cozinha e da administração. Também acompanhei uma nova publicação para verificar se os pedidos e as configurações permaneciam armazenados.

Apesar das dificuldades, essa etapa foi uma das mais importantes para mim, pois consegui acompanhar o processo necessário para disponibilizar um sistema na internet.

## 6. O que aprendi

O principal aprendizado que tive foi compreender as etapas do desenvolvimento de um sistema completo.

Aprendi o que é o DOM e como o JavaScript consegue interagir com os elementos de uma página. Também compreendi melhor a organização das pastas de um projeto e a separação entre frontend e backend.

Aprendi sobre rotas, APIs, métodos HTTP, como GET e POST, e os diferentes códigos de resposta e de erro que um servidor pode retornar.

Outro aprendizado importante foi entender melhor a comunicação entre o código e o banco de dados. Antes do projeto, eu tinha dificuldade para compreender como essas partes se relacionavam.

Também aprendi sobre o uso do Git e do GitHub para organizar as versões de um projeto, registrar alterações e manter um histórico do desenvolvimento.

Além disso, compreendi a importância da documentação. Registrar decisões, dificuldades, testes e alterações facilita tanto a continuidade do desenvolvimento quanto a compreensão do projeto por outras pessoas.

## 7. O que ainda preciso desenvolver

Apesar de todos os aprendizados, reconheço que ainda estou no começo da minha formação como desenvolvedor.

Atualmente, já tenho uma noção melhor do que precisa ser feito para desenvolver um sistema. Consigo compreender melhor as etapas, identificar necessidades e acompanhar a implementação de uma solução.

Entretanto, ainda tenho dificuldade para implementar sozinho as partes mais avançadas do código, sem o auxílio da inteligência artificial.

Acredito que meu próximo desafio seja transformar esse conhecimento em prática, desenvolvendo mais atividades por conta própria e aprofundando meus conhecimentos em programação, banco de dados e arquitetura de sistemas.

Quero conseguir não apenas entender o que precisa ser feito, mas também ter mais autonomia para executar essas tarefas.

## 8. Considerações finais

O projeto Pizzaria do Seu João foi importante para que eu pudesse compreender melhor como funciona o desenvolvimento de software na prática.

A utilização da inteligência artificial contribuiu bastante para meu aprendizado, principalmente por permitir que eu acompanhasse etapas que ainda não conseguiria executar completamente sozinho.

Ao mesmo tempo, percebi a importância de não depender exclusivamente dessas ferramentas. É necessário estudar os conceitos, compreender o código, realizar testes e desenvolver autonomia.

Finalizo este projeto com uma visão muito mais clara sobre o processo de desenvolvimento de um sistema, desde sua criação até sua publicação na internet.

Ainda tenho muito a aprender, mas considero que essa experiência foi um passo importante na minha formação acadêmica e profissional.
