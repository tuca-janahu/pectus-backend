import { authPaths, contasPaths } from "./auth.paths";
import { atendimentosPaths } from "./atendimentos.paths";
import { consultasPaths } from "./consultas.paths";
import { schemas } from "./schemas";

/** Source of the served specification and validation/export commands. No database imports. */
export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Traqueoplastias API",
    version: "1.0.0",
    description: "Contrato documentado a partir de rotas, schemas, serviços e testes locais. Use POST /auth/login e copie accessToken no botão Authorize (sem prefixo Bearer). Exemplos são fictícios: substitua IDs, tokens e datas futuras. Papéis e regras de estado aparecem em cada operação. Erros tratados normalmente usam {error}; erros não capturados e JSON malformado podem usar o handler padrão HTML do Express. /docs e /docs/openapi.json são públicos; as demais permissões existentes foram preservadas.",
  },
  servers: [{ url: "/", description: "Mesma origem do servidor que fornece esta documentação" }],
  tags: ["Autenticação", "Contas", "Pacientes", "Atendimentos", "Mídia", "Localidades", "Dashboard", "Auditoria", "Notificações", "Google Calendar", "Sistema"].map(name => ({ name })),
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT", description: "Cole apenas accessToken. Refresh token é enviado no corpo de /auth/refresh, não neste campo." } }, schemas },
  paths: { ...authPaths, ...contasPaths, ...atendimentosPaths, ...consultasPaths },
};
