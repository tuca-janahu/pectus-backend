# Contrato HTTP e manutenção da OpenAPI

Fonte executável: `src/docs/openapi.ts`. JSON servido em `/docs/openapi.json`; UI em `/docs`. Não há cópia JSON gerada para editar separadamente.

## Organização

| Arquivo | Responsabilidade |
| --- | --- |
| `src/docs/openapi.ts` | Metadados, tags, security scheme e composição |
| `src/docs/helpers.ts` | Builders de schemas, parâmetros, envelopes e respostas |
| `src/docs/schemas.ts` | Modelos de entrada/saída e estruturas compartilhadas |
| `src/docs/examples.ts` | Exemplos fictícios de respostas, sem dados do ambiente |
| `src/docs/auth.paths.ts` | Auth, Calendar e contas |
| `src/docs/atendimentos.paths.ts` | Catálogo, ficha, atendimentos e mídias |
| `src/docs/consultas.paths.ts` | Pacientes, localidades, dashboard, auditoria, SSE e health |
| `src/docs/docs.routes.ts` | HTML, inicialização do Swagger e assets locais |

Ao alterar um endpoint, examine router (inclusive ordem de montagem), controller, serviço, schema Zod, retorno real do Prisma e testes. Atualize parâmetros, nulabilidade, envelopes, permissões por estado e erros; acrescente exemplos fictícios. Execute `npm run typecheck`, os testes da aplicação pertinentes e o build. Confira manualmente a interface `/docs` e o JSON `/docs/openapi.json`, incluindo métodos, caminhos, exemplos e referências. A especificação é mantida manualmente e não substitui os testes das regras de negócio.

As entradas de data documentam a representação JSON recomendada (ISO); z.coerce.date() aceita outras representações coercíveis. Refinamentos cruzados, como Outro exigir descrição ou situação encerrada exigir motivo/data, são descritos nas operações e schemas. A especificação não substitui a validação de execução.

## Autenticação e exemplos

```sh
curl -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"medica@example.org","password":"senha-de-exemplo"}'

curl http://localhost:3000/auth/me -H "Authorization: Bearer $ACCESS_TOKEN"
curl http://localhost:3000/atendimentos -H "Authorization: Bearer $ACCESS_TOKEN"
```

Os exemplos usam sintaxe POSIX; no PowerShell use curl.exe e ajuste a passagem do JSON ou use Invoke-RestMethod. Tokens de acesso são JWTs; refresh tokens são opacos e rotacionados. O banco guarda hash de refresh, ativação e redefinição. Logout/redefinição revogam sessões de refresh, mas não invalidam imediatamente access tokens. authenticate verifica assinatura, conta existente e ativa, e lê papéis atuais do banco.

Sessões usam `roles: ["MEDICO"]`; contas administrativas usam `papeis: [{"papel":"MEDICO"}]`. Não intercambie esses formatos. `/auth/me` acrescenta foto e preferências ausentes no login/refresh.

Erros tratados retornam `{ "error": "mensagem" }`. Não há envelope global uniforme para erros não capturados: JSON malformado, falhas de infraestrutura e handlers sem catch podem receber HTML do Express. Mensagens Zod geralmente são reduzidas à primeira questão por mensagemDeErro; preferências de notificação usam ZodError.message completo. Unicidade de CPF/email/CRM normalmente retorna 400, não 409. Atendimento usa 409 para conflitos de estado/horário/concorrência.

## Uploads

```sh
curl -X POST http://localhost:3000/pacientes/1/foto \
  -H "Authorization: Bearer $ACCESS_TOKEN" -F 'foto=@foto.png'
curl -X POST http://localhost:3000/atendimentos/1/midias \
  -H "Authorization: Bearer $ACCESS_TOKEN" -F 'arquivo=@exame.mp4'
```

Use multipart/form-data com boundary gerado pelo cliente. Fotos: campo foto, JPEG/PNG/WebP, 8 MiB, validação por MIME. Mídias: campo arquivo, JPEG/PNG 5 MiB ou MP4 MAX_VIDEO_MB, com verificação de assinatura. Limites HTTP/proxy também podem impedir upload. Fotos antigas são removidas do storage em best effort; mídias removidas do atendimento permanecem fisicamente e são ocultadas por removidoEm.

## SSE

```sh
curl -N http://localhost:3000/notificacoes/stream \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

Primeiro configure `PATCH /contas/me/notificacao` com `{"ativa":true,"antecedencias":[30]}`. Exige MEDICO e perfil médico. Um agendamento próprio na janela de 30 ± 2 minutos poderá ser emitido na próxima consulta de 60s:

```text
: keepalive

event: notificacao
data: {"id":"1-30","atendimentoId":1,"antecedenciaMinutos":30,"pacienteNome":"Paciente Exemplo","dataHoraPrevista":"2030-06-15T17:00:00.000Z"}

```

O id pertence ao JSON, não ao protocolo SSE. Deduplicação e reconexão cabem ao cliente; não há eventos persistidos nem replay. O frontend usa fetch com Bearer e deduplica por sessão. EventSource nativo não permite header Authorization; token na query implementado pelo handler está bloqueado pelo middleware anterior do servidor. Não documentamos query token como autenticação funcional.

## Fontes e limites

- Rotas/guards: src/server.ts, src/modules/*/*.routes.ts e src/middleware/authMiddleware.ts.
- Regras: schemas e serviços; persistência em prisma/schema.prisma e migrations.
- Cenários: tests/unit e tests/integration, especialmente atendimentos, reset de senha, dashboard e transferência Calendar.
- Distribuição local [swagger-ui-dist](https://swagger.io/docs/open-source-tools/swagger-ui/usage/installation/).

Não existem endpoints para apagar pacientes/contas fisicamente, reenviar ativação, desconectar Calendar, importar eventos externos ou gerar PDF técnico. A documentação não os apresenta como funcionalidades disponíveis.
