# Arquitetura e fluxos do frontend

## Estrutura

```text
src/main.tsx                StrictMode, BrowserRouter, GoogleOAuthProvider, AuthProvider e toaster
src/App.tsx                 rotas públicas/protegidas e composição do shell
src/auth/                   contexto, guarda de rota e armazenamento de tokens
src/shell/                  navegação desktop/mobile, topbar, tema, notificações
src/pages/                  telas clínicas, administrativas e autenticação
src/components/ui/          componentes compartilhados
src/components/pacientes/   formulários e seletor de localidade
src/components/atendimentos/ ficha clínica, agendamento, detalhes e mídia
src/components/dashboard/   gráficos e mapa
src/lib/api.ts              cliente de auth, contas, pacientes, localidades, logs, Calendar
src/lib/atendimentosStore.ts cliente e transformação de atendimentos/ficha/mídia
src/lib/dashboard.ts        consultas e tipos de indicadores/mapa
src/hooks/useNotificacoesSSE.ts stream de lembretes
src/styles/                 tokens.css e base.css
src/data/notifications.ts   tipos de notificação
public/maps/                malhas geográficas servidas localmente
scripts/download-dashboard-maps.py atualização manual das malhas IBGE
```

Apesar do nome atendimentosStore.ts, os dados clínicos vêm da API; não é um banco local. Não há service worker ou fluxo offline persistente implementado. Tema e estado da barra lateral são preferências em localStorage; tokens e deduplicação de notificações têm armazenamento próprio.

## Rotas

| Caminho | Comportamento |
| --- | --- |
| `/login` | Login local ou Google authorization-code. |
| `/esqueci-senha` | Solicita email de redefinição com resposta genérica. |
| `/redefinir-senha?token=...` | Define nova senha com token recebido. |
| `/ativar-conta?token=...` | Ativação da conta previamente cadastrada. |
| `/` | Início com agenda do dia e próximos agendamentos; médicos veem seleção da própria agenda. |
| `/dashboard` | Indicadores, filtros, gráficos e distribuição geográfica. |
| `/pacientes` | Busca por nome, cadastro e gerenciamento de pacientes. |
| `/pacientes/:id` | Prontuário: cadastro, ficha e histórico de atendimentos. |
| `/atendimentos` | Listagem e filtros de atendimentos. |
| `/atendimentos/novo` | Agendamento; aceita contexto inicial por query pacienteId e data. |
| `/atendimentos/:id/editar` | Formulário conforme estado/permissões; alias `/atendimentos/editar/:id`. |
| `/calendario` | Visão mensal dos atendimentos locais e conexão ao Google Calendar. |
| `/admin` | Gestão de contas e papéis; tela restrita a ADMIN. |
| `/logs` | Auditoria; tela restrita a ADMIN. |
| `/perfil` | Dados da conta, foto e preferências de notificação. |
| `/devs` | Apresentação da equipe de desenvolvimento. |

Tudo exceto as quatro telas de autenticação passa por RequireAuth. ADMIN/MEDICO controlam ações nas telas; a API é a autoridade de autorização. A navegação oculta entradas adminOnly, e AdminPage/LogsPage também verificam o papel.

Compatibilidade: `/fichas/*` redireciona para atendimentos preservando query; `/fichas/nova`, `/fichas/nova/agendamento` e `/fichas/nova/atendimento` vão para `/atendimentos/novo`. `/atendimentos/nova` e seus subcaminhos também redirecionam para novo. Caminhos desconhecidos gerais voltam ao início; caminhos de atendimento não reconhecidos voltam à lista.

## Autenticação e sessão

AuthProvider expõe status loading/authenticated/unauthenticated, user, accessToken, login, loginWithGoogle, logout e refreshUser. RequireAuth mostra carregamento enquanto resolve a sessão e redireciona não autenticados ao login, guardando a localização em state.from.

Login retorna accessToken, refreshToken e conta. tokenStorage usa as chaves `tm-access-token` e `tm-refresh-token`. Com “lembrar”, usa localStorage; sem lembrar, sessionStorage. Login Google sempre persiste em localStorage. Salvar um novo par limpa os tokens anteriores dos dois armazenamentos.

Na inicialização, resolveUser consulta `/auth/me`; se falhar, tenta `/auth/refresh` e preserva o tipo de armazenamento. Se ambas falharem, limpa tokens. **Não há interceptor global, timer de refresh nem repetição automática de toda chamada após 401.** refreshUser consulta apenas `/auth/me`. Após login ou refresh, user vem da resposta de sessão, que não inclui foto/preferências: esses dados dependem de consulta posterior a `/auth/me`. Isso pode afetar a ativação imediata dos lembretes.

Logout solicita revogação do refresh token sem bloquear saída e limpa os tokens locais. O backend não revoga imediatamente access tokens já emitidos. Ativação no cliente usa a resposta apenas para sucesso/erro, sem salvar automaticamente a sessão retornada pelo backend. Não existe tela pública de cadastro.

## Comunicação com a API

Os três clientes usam fetch com base VITE_API_URL. Cada chamada protegida recebe accessToken e envia `Authorization: Bearer ...`. JSON usa Content-Type application/json; uploads usam FormData com boundary definido pelo navegador. Não há cookie de sessão usado nesses clientes.

api.ts transforma falhas em ApiError com status e mensagem de body.error. atendimentosStore.ts lança Error textual; os clientes de dashboard têm tratamento próprio. Respostas 204 são tratadas explicitamente nas operações correspondentes. Não assuma que toda falha possui JSON: erros não tratados do Express podem retornar HTML.

| Área | Endpoints principais |
| --- | --- |
| Sessão | `/auth/login`, `/auth/google`, `/auth/me`, `/auth/refresh`, `/auth/logout` |
| Acesso | `/auth/activate`, `/auth/forgot-password`, `/auth/reset-password`, `/contas` |
| Cadastro | `/pacientes`, `/pacientes/:id`, `/pacientes/:id/foto`, `/localidades/estados`, municípios por estado |
| Clínica | `/procedimentos`, `/pacientes/:id/ficha`, `/atendimentos` e ações por atendimento |
| Arquivos | `/contas/me/foto`, `/atendimentos/:id/midias` |
| Gestão | `/contas/:id`, `/logs`, `/dashboard/resumo`, `/dashboard/mapa`, `/dashboard/medicos` |
| Integração | `/auth/google/calendar-connect`, `/auth/google/calendar-status`, `/contas/me/notificacao`, `/notificacoes/stream` |

Os tipos administrativos usam papeis, enquanto AuthUser usa roles. Após upload de foto de conta, o fluxo chama refreshUser para buscar o formato de `/auth/me`. Mantenha os tipos alinhados ao contrato servido no Swagger.

## Fluxos principais

### Pacientes e ficha longitudinal

Cadastro envia dados demográficos, município opcional e telefones. O backend cria uma ficha clínica única. CPF é enviado sem máscara; o schema de backend verifica 11 dígitos. Telefones omitidos no PATCH permanecem; lista vazia remove todos. A ficha exibida por atendimentos antigos é a ficha atual do paciente, não um snapshot por visita. Fotos de cadastro/perfil são JPEG/PNG/WebP até 8 MiB no backend.

### Agendamento e atendimento

Criar envia pacienteId, medicoId e dataHoraPrevista futura, sempre como AGENDADA. Início é uma ação separada; o backend reserva 60 minutos para médico e paciente e rejeita sobreposições. ADMIN pode agendar/transferir para outros médicos; MEDICO agenda para si.

O cliente transforma estados assim:

| Backend | UI |
| --- | --- |
| AGENDADA | agendada |
| EM_PREENCHIMENTO | pendente |
| CONCLUIDA | concluida |
| CANCELADA | cancelada |

updateAtendimento consulta primeiro o estado no servidor e decide entre reagendar, iniciar, salvar, concluir, cancelar ou corrigir. São múltiplas requisições, não uma transação única do cliente. Se uma etapa falhar, consulte novamente o estado antes de repetir. Conclusão exige procedimento e data de injúria traqueal. Outro exige procedimentoOutro. Flags clínicos false limpam descrições correspondentes no backend.

Aberto: ADMIN ou responsável pode editar pela API. O botão de início na lista é mostrado para MEDICO responsável, uma regra de UI mais restrita que o endpoint. Concluído: correção exige MEDICO, inclusive outro médico; campos da ficha só podem ser modificados no atendimento clínico mais recente. Situação fora de tratamento exige motivo/data; óbito requer cancelar outros atendimentos abertos posteriores. Cancelamento é definitivo e libera horário.

Datas de entrada e exibição de horários usam Date no fuso do navegador; filtros de listagem usam explicitamente `-03:00`. O dashboard usa America/Sao_Paulo no backend. Valide comportamento em máquinas com outros fusos antes de alterar conversões.

### Mídias

AtendimentoMidias consulta URLs temporárias, envia um arquivo no campo arquivo e remove com confirmação. JPEG/PNG até 5 MiB; MP4 até VITE_MAX_VIDEO_MB. O backend valida novamente tamanho, tipo, assinatura e permissões. Remoção é lógica; não promete excluir o objeto físico. Fotos de cadastro usam o campo foto e limites diferentes. Não há renovação automática das URLs já renderizadas; refaça a consulta se expirarem.

### Calendário Google

O calendário da tela lista atendimentos Traqueoplastias. A conexão usa OAuth auth-code com escopo calendar.events, consentimento e acesso offline, enviando code ao backend. Login Google e conexão Calendar são fluxos distintos. O backend sincroniza alterações locais de agendamento com o calendário primary do médico em best effort; não importa eventos do Google para a tela. O status conectado verifica existência de tokens, não a saúde da integração. Não há ação de desconectar implementada.

### Lembretes SSE

useNotificacoesSSE conecta somente com usuário MEDICO, notificacaoAtiva e accessToken. Usa fetch streaming, TextDecoder e parser do evento notificacao; o payload contém id, atendimentoId, antecedenciaMinutos, pacienteNome e dataHoraPrevista. Exibe toast e adiciona item ao drawer.

Deduplica por `notif-shown-${id}` no sessionStorage. A lista e estado de leitura ficam em memória; não existe inbox persistente. Pausa a conexão com aba oculta, reconecta ao voltar e aborta na desmontagem. Não possui retry temporizado/backoff após erro de rede. O servidor consulta a cada 60s e envia keepalive a cada 30s; não há replay. O id é do JSON, não um id SSE. Não substitua por EventSource com query token: no servidor atual, o middleware anterior exige Bearer no header.

### Dashboard e administração

Dashboard combina indicadores por período, médico e localidade; gráficos clínicos usam pacientes distintos com atendimento concluído e ficha atual. Malhas em public/maps são locais; o navegador não consulta IBGE em tempo real. Selecionar estado no mapa escolhe municípios, enquanto totais gerais do endpoint mapa continuam para toda a coorte do período/médico.

Admin gerencia contas previamente autorizadas, papéis, CRM e ativação/inativação administrativa. Essa ativação não define senha; a definição inicial usa token de email. Logs consultam eventos selecionados com filtros e paginação; histórico clínico detalhado pertence aos atendimentos, não à listagem de auditoria.
