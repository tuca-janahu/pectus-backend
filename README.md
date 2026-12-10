# Traqueoplastias — backend

API Express 5 em TypeScript, PostgreSQL e Prisma 7 para contas autorizadas, pacientes, ficha clínica longitudinal, atendimentos, mídia, indicadores e auditoria. Este guia descreve o código atual; exemplos são fictícios. O manual em PDF destinado aos médicos é um material separado.

## Requisitos e instalação

- Para desenvolvimento: Node.js 22.19+ da série 22, ou 24+. O runtime Prisma aceita `^20.19 || ^22.12 || >=24.0`, embora package.json declare apenas >=20. A revisão anterior utilizou Node 22.23.2.
- npm e PostgreSQL acessível. O repositório não fixa versão do PostgreSQL nem contém um Compose para provisioná-lo.
- Banco exclusivo e descartável para integração; os testes removem dados.

Na raiz do backend:

```powershell
npm ci
Copy-Item .env.example .env
# Edite .env com as URLs e configurações do seu ambiente.
npm run prisma:generate
npm run prisma:validate
npm run prisma:deploy
npm run seed:localidades
npm run seed
npm run dev
```

Não sobrescreva um `.env` já configurado. `seed` exige `INITIAL_ADMIN_NAME` e `INITIAL_ADMIN_EMAIL`, cria ADMIN somente se o email ainda não existir e imprime o token de ativação. Ative pela página `/ativar-conta?token=...` do frontend ou por `POST /auth/activate`. Não existe senha administrativa padrão nem cadastro público de usuários.

`seed:localidades` carrega estados da lista local e municípios da API IBGE. Só executa quando não existe nenhum estado: se falhar após inserir os estados, repetir o comando pode pular os municípios. Confira a carga e faça reparo deliberado; não é uma rotina de atualização incremental.

## Ambiente

As variáveis são lidas por `dotenv`; não publique `.env`, tokens ou credenciais.

| Variável | Uso e padrão no código |
| --- | --- |
| `DATABASE_URL` | Obrigatória para inicializar a aplicação; conexão PostgreSQL. |
| `DATABASE_URL_TEST` | Banco separado para integração; nunca use banco com dados que precisam ser preservados. |
| `PORT` | Porta HTTP, padrão `3000`. |
| `NODE_ENV` | Em `production`, o cliente Prisma não é guardado no global usado em desenvolvimento. |
| `FRONTEND_URL` | Origem CORS e base dos links de email/Calendar; padrão `http://localhost:5173`. |
| `JWT_SECRET` | Segredo de assinatura; configure valor forte. O fallback `change_this_secret` indica configuração ausente. |
| `ACCESS_EXPIRES` | Expiração do JWT, padrão `1h`. |
| `REFRESH_EXPIRES` | Lida em authConfig, mas não usada para expirar sessões; o serviço fixa sete dias. |
| `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL` | Bootstrap manual por `npm run seed`. |
| `RESEND_API_KEY` | Habilita email real. Ausente: NoopMailer registra o envio e o link no console. |
| `EMAIL_FROM` | Remetente; fallback do código `Pectus <no-reply@pectus.local>`. O exemplo de ambiente fornece outro remetente, que precisa estar autorizado no provedor. |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Os quatro são necessários para ativar storage S3/Garage. |
| `S3_REGION` | Padrão `garage`. |
| `S3_PRESIGNED_URL_EXPIRY_SECONDS` | URLs de foto, padrão `300` segundos; mídias de atendimento usam explicitamente `3600`. |
| `MAX_VIDEO_MB` | Limite de MP4, padrão `100`, calculado em MiB; configure número positivo e alinhe ao frontend. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth de login e Calendar; o Client ID deve corresponder ao frontend. |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `POSTGRES_DB` | Presentes no exemplo, mas não consumidas diretamente pela aplicação; não substituem DATABASE_URL. |

## Execução, build e migrações

```powershell
npm run dev        # tsx watch, porta 3000 por padrão
npm run build      # prisma generate + TypeScript para dist/
npm start          # node dist/server.js
```

O build não aplica migrações. Em uma implantação, configure o ambiente, aplique `npm run prisma:deploy` no banco pretendido e inicie o processo. Os assets do Swagger estão em uma dependência de produção, sem CDN. Mantenha `node_modules` de produção junto do build.

```powershell
npm run prisma:migrate -- --name descricao_da_mudanca
npm run prisma:deploy
```

Use migrate dev para criar migrations e migrate deploy para aplicar as versionadas. Confira a URL alvo antes de executar. Não use `db push` como fluxo normal. Não há script de rollback automático.

## API e Swagger

- Interface: **http://localhost:3000/docs** (também aceita `/docs/`).
- OpenAPI 3.0.3: **http://localhost:3000/docs/openapi.json**.
- Manutenção e detalhes: [docs/API.md](docs/API.md).

No Swagger, execute `POST /auth/login`, copie o accessToken, clique em **Authorize** e cole apenas o token. A UI acrescenta Bearer. Refresh tokens são enviados no JSON de `/auth/refresh`. A autorização não é persistida após recarregar a página. **Try it out** executa operações reais no servidor acessado: use dados de desenvolvimento.

| Domínio | Rotas |
| --- | --- |
| Autenticação | `/auth/login`, `/auth/google`, `/auth/activate`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/me` |
| Contas | `/contas`, `/contas/:id`, `/contas/me/foto`, `/contas/me/notificacao` |
| Pacientes | `/pacientes`, `/pacientes/:id`, `/pacientes/:id/foto`, `/pacientes/:pacienteId/ficha` |
| Atendimentos | `/procedimentos`, `/atendimentos`, `/atendimentos/:id` e ações `agendamento`, `iniciar`, `concluir`, `cancelar`, `corrigir`, `situacao` |
| Mídia | `/atendimentos/:id/midias`, `/atendimentos/:id/midias/:midiaId` |
| Localidades | `/localidades/estados`, `/localidades/estados/:codigo/municipios`, `/localidades/municipios/:codigo` |
| Dashboard | `/dashboard/resumo`, `/dashboard/mapa`, `/dashboard/medicos` |
| Auditoria | `/logs` |
| Notificações | `/notificacoes/stream` |
| Google Calendar | `/auth/google/calendar-connect`, `/auth/google/calendar-status` |
| Processo | `/health` |

O router de atendimentos é montado em `/` e aplica Bearer + ADMIN/MEDICO antes de vários módulos. Assim, **`/health` também exige autenticação**, e `?token=` sozinho não permite acessar SSE. `/auth` e `/contas` são montados antes desse router; seus próprios guards prevalecem. A documentação foi montada antes dele e é pública. Essa ordem preexistente foi preservada.

## Modelo e regras centrais

Conta acumula ADMIN/MEDICO, tem identidades de autenticação, sessões e perfil Medico. O cadastro de Paciente cria sua Ficha única. Atendimento referencia ficha e médico; observações e procedimento pertencem à visita, enquanto campos clínicos pertencem à ficha compartilhada. MidiaAtendimento possui remoção lógica. Históricos clínicos/cadastrais são JSON; LogAuditoria contém eventos selecionados e sua gravação é best effort.

Agendamento cria sempre AGENDADA com data futura. Início é ação separada e passa a EM_PREENCHIMENTO; conclusão exige procedimento e data da injúria traqueal. Cancelamento é definitivo para atendimento aberto. Conflitos reservam 60 minutos para paciente e médico. ADMIN pode editar atendimentos abertos de outros médicos; correção de concluídos e alteração de situação clínica exigem MEDICO. Ficha após alta/abandono é reaberta ao iniciar retorno; óbito bloqueia novos agendamentos/início. Regras completas e erros estão em cada operação no Swagger.

## Integrações

- **Resend:** ativação (24h) e redefinição (1h). Falha de email não desfaz cadastro nem revela existência da conta na recuperação. Sem API key, links aparecem no console.
- **S3/Garage:** fotos JPEG/PNG/WebP até 8 MiB; mídias clínicas JPEG/PNG até 5 MiB ou MP4 até o limite configurado. Upload usa memória; dimensione também os limites do proxy. NoopStorage simula fotos, mas upload de mídia clínica devolve 503. URLs são temporárias: refaça a consulta após expirar.
- **Google Calendar:** OAuth authorization-code com postmessage, escopo calendar.events, acesso offline e consentimento para obter refresh token. O calendário primary do médico recebe evento de 60 min com nome de paciente, médico, procedimento, observações e link do atendimento. Criação, reagendamento, transferência e cancelamento disparam sincronização sem aguardar o Google. Não há importação, webhook, fila durável, backfill automático ao conectar ou endpoint de desconexão. conectado: true só prova registro no banco, não token válido. Tokens Google não têm criptografia de aplicação nesses campos.
- **SSE:** conexão HTTP contínua, heartbeat de 30s e consulta de lembretes a cada 60s. Ajuste proxy para não armazenar a resposta em buffer e tolerar conexão longa. Há repetição de eventos e não há replay; detalhes e exemplo curl em [docs/API.md](docs/API.md).
- **IBGE:** utilizado somente no seed de localidades; navegação normal consulta PostgreSQL.

## Estrutura e manutenção

```text
src/server.ts             montagem dos middlewares/routers e listen
src/docs/                 OpenAPI por domínio e Swagger UI
src/config/               auth, email e storage
src/db/                   Prisma com adapter PostgreSQL
src/middleware/           autenticação e autorização
src/modules/              rotas, controllers, serviços, schemas e repositórios
src/shared/               mensagens de erro, fotos e resolução de autores
prisma/schema.prisma      modelo persistido
prisma/migrations/        histórico de alterações SQL
prisma/seed*.ts            bootstrap de conta e localidades
tests/unit/               testes sem banco real
tests/integration/        testes com banco descartável
scripts/                  execução de testes de integração
```

## Verificações

```powershell
npm run typecheck
npm run test:unit
npm run prisma:validate
npm run test:integration
npm run build
```

`npm test` executa somente unitários; test:watch usa o mesmo conjunto. A integração aplica migrations em DATABASE_URL_TEST, executa arquivos sequencialmente e limpa tabelas. O script exige URLs distintas, mas essa comparação textual não detecta duas URLs diferentes para o mesmo banco: confira host e nome do banco. Não há script de lint no backend.

Ao alterar a API, atualize a especificação em src/docs e confira `/docs` no navegador, incluindo o contrato JSON e a autorização. Os testes de integração existentes exercitam sobretudo serviços/repositórios, não todos os contratos HTTP ou integrações externas reais.

## Documentação para entrega

- [Contrato HTTP e manutenção](docs/API.md): fonte Markdown complementar ao Swagger.
- [Registro de verificações](docs/VERIFICACAO.md): resultados e limitações conhecidos.

A documentação do frontend está no repositório `pectus-frontend`, em seu README e na pasta docs. Os PDFs de entrega são distribuídos separadamente e não são versionados neste repositório. A especificação interativa da API continua disponível em `/docs` com o backend em execução.
