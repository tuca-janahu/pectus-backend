# Registro de verificações - 10/12/2026

## Histórico da revisão técnica

Na revisão de 09/12/2026, foram registrados typecheck, Prisma validate e build aprovados no backend. A especificação OpenAPI continha 44 operações. Os testes unitários passaram naquela ocasião (14 arquivos e 65 testes, incluindo um teste de documentação removido posteriormente).

A interface Swagger, o contrato JSON e seus assets responderam HTTP 200 e foram conferidos no navegador. `/health` e SSE com token apenas na query retornaram 401, conforme a ordem dos middlewares existente.

A integração PostgreSQL não foi executada: o banco de teste em localhost:5432 estava indisponível. Não houve homologação de envio Resend, upload S3, OAuth/Calendar, fluxo autenticado completo ou entrega de lembretes reais.

## Aplicação no frontend

Em 10/12/2026, README.md, docs/TECNICO.md e docs/MANUTENCAO.md foram aplicados no repositório frontend. Lint terminou sem erros, com cinco avisos preexistentes de react(only-export-components); TypeScript e build Vite passaram. Os links locais foram conferidos. Não houve teste visual das telas nem execução do roteiro funcional completo.

## Documentação e limpeza

Foram preparados PDFs técnicos separados para backend e frontend a partir dos documentos Markdown. Os READMEs indicam os respectivos arquivos. O manual do usuário existente foi preservado.

A pedido do responsável, o teste HTTP específico da documentação, o script docs:validate e suas dependências exclusivas foram removidos. Os testes unitários e de integração da aplicação, a especificação OpenAPI e a interface Swagger foram mantidos. Os números históricos acima não representam a quantidade atual de testes.

Após essa remoção, em 10/12/2026, `npm run typecheck` passou e `npm run test:unit` aprovou os 64 testes restantes em 13 arquivos. O lockfile foi atualizado para refletir as dependências atuais.

Os arquivos temporários de geração e captura dos PDFs são descartáveis e removidos ao finalizar a entrega. Para mudanças futuras, execute as verificações da aplicação e mantenha os documentos alinhados ao código. Resultados históricos não significam homologação do ambiente de produção.
