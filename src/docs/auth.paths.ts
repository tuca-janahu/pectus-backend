import { array, body, bool, empty, envelope, errors, multipart, object, ok, operation, pathId, ref, str, timestamp, type Paths } from "./helpers";

const publicAuth = (id: string, summary: string, description: string, extra: Record<string, unknown>) =>
  operation("Autenticação", id, summary, description, { security: [], ...extra });
const passwordBody = body(object({ token: str({ minLength: 1 }), password: str({ minLength: 1 }) }), { token: "token-recebido-por-email", password: "senha-de-exemplo" });
const refreshBody = body(object({ refreshToken: str({ minLength: 1 }) }), { refreshToken: "refresh-token-obtido-no-login" });
const codeBody = body(object({ code: str({ minLength: 1 }) }), { code: "codigo-oauth-de-uso-unico" });

export const authPaths: Paths = {
  "/auth/login": { post: publicAuth("login", "Entrar com email e senha", "Conta ativa com identidade LOCAL. Email é convertido para minúsculas, sem trim. Não cria contas.", {
    requestBody: body(object({ email: str(), password: str({ minLength: 1 }) }), { email: "medica@example.org", password: "senha-de-exemplo" }), responses: { 200: ok(ref("Sessao")), ...errors(400, 401) },
  }) },
  "/auth/google": { post: publicAuth("loginGoogle", "Entrar com Google", "Recebe authorization code, não ID token. Exige conta ativa previamente cadastrada com o email do Google. Troca o code usando redirect URI postmessage; pode salvar tokens de Calendar sem garantir escopo ou sincronização.", { requestBody: codeBody, responses: { 200: ok(ref("Sessao")), ...errors(400, 401) } }) },
  "/auth/activate": { post: publicAuth("ativarConta", "Ativar conta e definir senha", "Token de uso único, válido por 24 horas a partir do cadastro. Retorna uma nova sessão. O backend exige senha não vazia, mas não define comprimento mínimo adicional.", { requestBody: passwordBody, responses: { 201: ok(ref("Sessao")), ...errors(400) } }) },
  "/auth/refresh": { post: publicAuth("renovarSessao", "Renovar sessão", "Revoga o refresh token usado e emite novo par. Sessões de refresh expiram em sete dias, fixados no serviço; REFRESH_EXPIRES não altera esse prazo.", { requestBody: refreshBody, responses: { 200: ok(ref("Sessao")), ...errors(400, 401) } }) },
  "/auth/logout": { post: publicAuth("sair", "Revogar refresh token", "Idempotente para token não encontrado. Não invalida imediatamente JWTs de acesso já emitidos: authenticate consulta conta ativa, não a sessão.", { requestBody: refreshBody, responses: { 204: empty, ...errors(400) } }) },
  "/auth/forgot-password": { post: publicAuth("solicitarRedefinicao", "Solicitar redefinição de senha", "Resposta genérica inclusive para conta inexistente e falha de envio. Email é normalizado com trim e minúsculas. Link válido por uma hora; entregue por Resend ou logado pelo NoopMailer.", {
    requestBody: body(object({ email: str({ minLength: 1 }) }), { email: "medica@example.org" }), responses: { 200: ok(ref("Mensagem"), "Solicitação recebida.", { message: "Se este e-mail estiver cadastrado, enviaremos um link de redefinição de senha." }), ...errors(400) },
  }) },
  "/auth/reset-password": { post: publicAuth("redefinirSenha", "Redefinir senha", "Consome token válido uma única vez, atualiza identidade LOCAL e revoga sessões de refresh da conta. JWTs de acesso ainda seguem a validação de authenticate.", { requestBody: passwordBody, responses: { 204: empty, ...errors(400) } }) },
  "/auth/me": { get: operation("Autenticação", "usuarioAtual", "Consultar usuário autenticado", "Qualquer conta ativa autenticada. Inclui foto assinada e preferências de notificação. roles difere de papeis nas respostas administrativas.", { responses: { 200: ok(ref("UsuarioAtual")), ...errors(401) } }) },
  "/auth/google/calendar-connect": { post: operation("Google Calendar", "conectarCalendar", "Conectar Google Calendar", "Qualquer conta ativa autenticada. Code OAuth com calendar.events, acesso offline e consentimento. Exige refresh_token novo ou previamente armazenado. Não há callback HTTP local, desconexão nem importação de eventos nesta API.", { requestBody: codeBody, responses: { 200: ok(ref("Mensagem"), "Tokens armazenados.", { message: "Google Calendar conectado com sucesso" }), ...errors(400, 401) } }) },
  "/auth/google/calendar-status": { get: operation("Google Calendar", "statusCalendar", "Consultar conexão com Calendar", "conectado indica apenas existência de registro de tokens. Não testa validade, escopo ou disponibilidade do Google.", { responses: { 200: ok(object({ conectado: bool }), "Estado armazenado.", { conectado: true }), ...errors(400, 401) } }) },
};

export const contasPaths: Paths = {
  "/contas": {
    get: operation("Contas", "listarContas", "Listar contas", "ADMIN. Sem paginação; inclui contas inativas, ordenadas por criadoEm decrescente.", { responses: { 200: ok(envelope("contas", array(ref("Conta")))), ...errors(401, 403) } }),
    post: operation("Contas", "criarConta", "Cadastrar conta autorizada", "ADMIN. Email e CRM únicos; violações retornam 400. Cria token de ativação de 24h e tenta enviar email. A resposta inclui o token mesmo quando o envio falha; não é uma rota pública de inscrição.", {
      requestBody: body(ref("CriarConta"), { nome: "Médica Exemplo", email: "medica@example.org", roles: ["MEDICO"], medico: { crm: "CRM-PA-EXEMPLO", telefones: ["91999990000"] } }),
      responses: { 201: ok(object({ conta: ref("ContaCriada"), activationToken: str(), activationExpiresAt: timestamp })), ...errors(400, 401, 403) },
    }),
  },
  "/contas/{id}": { patch: operation("Contas", "atualizarConta", "Atualizar conta e papéis", "ADMIN. Conta inexistente também retorna 400. ativo altera inativadoEm; ativar administrativamente não define senha local.", { parameters: [pathId("id", false)], requestBody: body(ref("AtualizarConta"), { ativo: false }), responses: { 200: ok(envelope("conta", ref("Conta"))), ...errors(400, 401, 403) } }) },
  "/contas/me/foto": { post: operation("Contas", "fotoConta", "Substituir foto da própria conta", "Qualquer conta autenticada. JPEG, PNG ou WebP até 8 MiB, validados por MIME declarado. Remove foto anterior em best effort. NoopStorage aceita upload simulado e retorna fotoUrl vazia.", { requestBody: multipart("foto", "Uma imagem no campo foto; não definir Content-Type manualmente no cliente."), responses: { 200: ok(envelope("conta", ref("Conta"))), ...errors(400, 401) } }) },
  "/contas/me/notificacao": { patch: operation("Contas", "preferenciasNotificacao", "Salvar preferências de lembrete", "Qualquer conta autenticada; apenas MEDICO pode consumir SSE. Antecedências em minutos: 1–1440, no máximo dez itens. Pode ser vazio e não há deduplicação no backend.", { requestBody: body(ref("PreferenciasNotificacao"), { ativa: true, antecedencias: [30, 60] }), responses: { 204: empty, ...errors(400, 401) } }) },
};
