import { PROCEDIMENTOS } from "../modules/atendimentos/atendimento.schema";
import { array, body, empty, envelope, errors, integer, multipart, object, ok, operation, pathId, query, ref, str, timestamp, enumeration, type Paths } from "./helpers";

const response = ok(envelope("atendimento", ref("Atendimento")));
const responseErrors = errors(400, 401, 403, 404, 409);
const params = [pathId()];
const editAccess = "ADMIN ou médico responsável pelo atendimento aberto. ";
function action(id: string, summary: string, description: string, requestBody?: unknown) {
  return operation("Atendimentos", id, summary, description, { parameters: params, ...(requestBody ? { requestBody } : {}), responses: { 200: response, ...responseErrors } });
}

export const atendimentosPaths: Paths = {
  "/procedimentos": { get: operation("Atendimentos", "listarProcedimentos", "Consultar catálogo de procedimentos", "ADMIN ou MEDICO. Nomes usados em procedimento; Outro exige especificação.", { responses: { 200: ok(envelope("procedimentos", array(object({ nome: str(), descricao: str() }))), "Catálogo atual.", { procedimentos: PROCEDIMENTOS }), ...errors(401, 403) } }) },
  "/pacientes/{pacienteId}/ficha": { get: operation("Atendimentos", "fichaPaciente", "Consultar ficha longitudinal", "ADMIN ou MEDICO. Ficha única criada junto com o paciente. Dados atuais compartilhados pelos atendimentos; não representa um snapshot histórico por visita.", { parameters: [pathId("pacienteId")], responses: { 200: ok(envelope("ficha", ref("Ficha"))), ...responseErrors } }) },
  "/atendimentos": {
    get: operation("Atendimentos", "listarAtendimentos", "Listar atendimentos", "ADMIN ou MEDICO; consulta não é limitada ao próprio médico. Sem paginação, ordem dataHoraPrevista e id decrescentes. Datas inclusivas; de não pode exceder ate. municipioCodigo só é aplicado quando estadoCodigo é enviado.", {
      parameters: ["pacienteId", "medicoId", "estadoCodigo", "municipioCodigo"].map(name => query(name, integer({ minimum: 1 }), "Filtro opcional por identificador.")).concat([
        query("status", enumeration("AGENDADA", "EM_PREENCHIMENTO", "CONCLUIDA", "CANCELADA"), "Estado do atendimento."),
        query("de", timestamp, "Início inclusivo; prefira ISO com fuso."), query("ate", timestamp, "Fim inclusivo; prefira ISO com fuso."),
      ]), responses: { 200: ok(envelope("atendimentos", array(ref("Atendimento")))), ...errors(400, 401, 403, 409) },
    }),
    post: operation("Atendimentos", "agendarAtendimento", "Agendar atendimento", "ADMIN pode agendar para outro médico; MEDICO somente para si. Exige paciente e médico ativos e data futura. Reserva janela de 60 minutos para paciente e médico entre atendimentos abertos; horários exatamente 60 minutos distantes são permitidos. Ficha encerrada por óbito bloqueia agendamento. Dispara criação de evento Google sem aguardar resultado.", {
      requestBody: body(ref("CriarAtendimento"), { pacienteId: 1, medicoId: 1, dataHoraPrevista: "2030-06-15T14:00:00-03:00", procedimento: "Exame de rotina", observacoes: "Retorno de exemplo" }), responses: { 201: response, ...responseErrors },
    }),
  },
  "/atendimentos/{id}": {
    get: action("consultarAtendimento", "Consultar atendimento", "ADMIN ou MEDICO, inclusive de outro responsável. Inclui ficha atual, médico e histórico com autorEmail quando resolvido."),
    patch: action("atualizarAtendimento", "Salvar preenchimento clínico", editAccess + "Somente EM_PREENCHIMENTO. clinico atualiza a ficha longitudinal; procedimento e observacoes pertencem à visita. Alterações geram histórico.", body(ref("AtualizarAtendimento"), { procedimento: "Traqueoscopia", clinico: { dataInjuriaTraqueal: "2026-01-10", vocaliza: true }, observacoes: "Registro de exemplo" })),
  },
  "/atendimentos/{id}/agendamento": { patch: action("reagendarAtendimento", "Alterar agendamento", editAccess + "Somente AGENDADA; data resultante futura. Apenas ADMIN transfere para outro médico ativo. Verifica conflitos de 60 minutos; sincronização Google assíncrona, com transferência de calendário quando muda o médico.", body(ref("ReagendarAtendimento"), { dataHoraPrevista: "2030-06-15T15:00:00-03:00" })) },
  "/atendimentos/{id}/iniciar": { post: action("iniciarAtendimento", "Iniciar atendimento agendado", editAccess + "AGENDADA → EM_PREENCHIMENTO. Reabre ficha após alta/abandono; óbito impede início. Não exige que o horário previsto já tenha chegado. Sem corpo.") },
  "/atendimentos/{id}/concluir": { post: action("concluirAtendimento", "Concluir atendimento", editAccess + "EM_PREENCHIMENTO → CONCLUIDA. Exige dataInjuriaTraqueal na ficha e procedimento no atendimento (400 se faltarem). Sem corpo.") },
  "/atendimentos/{id}/cancelar": { post: action("cancelarAtendimento", "Cancelar atendimento aberto", editAccess + "AGENDADA ou EM_PREENCHIMENTO → CANCELADA, definitivo. Libera horário e tenta remover evento Google. Sem corpo.") },
  "/atendimentos/{id}/corrigir": { post: action("corrigirAtendimento", "Corrigir atendimento concluído", "Exige MEDICO, inclusive outro médico; ADMIN sozinho não basta. Apenas CONCLUIDA. Dados da visita antiga podem ser corrigidos, mas alterar campos clínicos exige que não exista atendimento posterior EM_PREENCHIMENTO/CONCLUIDA, comparado por dataHoraPrevista.", body(ref("AtualizarAtendimento"), { observacoes: "Correção de exemplo" })) },
  "/atendimentos/{id}/situacao": { post: action("alterarSituacaoFicha", "Alterar situação do tratamento", "Exige MEDICO e atendimento EM_PREENCHIMENTO ou CONCLUIDA. Em preenchimento, exige vínculo com responsável (ou também ADMIN). Deve ser o atendimento clínico mais recente. FORA_DE_TRATAMENTO exige motivo e data. Antes de OBITO, cancelar outros atendimentos abertos posteriores. Não cancela automaticamente agendamentos.", body(ref("SituacaoFicha"), { situacao: "FORA_DE_TRATAMENTO", motivoEncerramento: "ALTA", dataEncerramento: "2026-12-09" })) },
  "/atendimentos/{id}/midias": {
    get: operation("Mídia", "listarMidias", "Listar mídias do atendimento", "ADMIN ou MEDICO. Somente registros não removidos; ordem criadoEm crescente. URLs assinadas por 3600 segundos. Omite chave na listagem.", { parameters: params, responses: { 200: ok(envelope("midias", array(ref("Midia")))), ...responseErrors } }),
    post: operation("Mídia", "enviarMidia", "Enviar imagem ou vídeo", "Aberto: ADMIN ou médico responsável; CONCLUIDA: exige MEDICO, inclusive outro médico. CANCELADA rejeita com 409. JPEG/PNG até 5 MiB, MP4 até MAX_VIDEO_MB (padrão 100 MiB); valida MIME e assinatura binária. Arquivos ficam em memória. Multer rejeita acima de max(5 MiB, limite de vídeo) com 413; tamanho/tipo/assinatura recusados posteriormente retornam 400. Sem S3, retorna 503. Registra histórico; resposta de criação inclui chave e URL de 1h.", { parameters: params, requestBody: multipart("arquivo", "Um arquivo JPEG, PNG ou MP4 no campo arquivo."), responses: { 201: ok(envelope("midia", ref("Midia"))), ...responseErrors, ...errors(413, 503) } }),
  },
  "/atendimentos/{id}/midias/{midiaId}": { delete: operation("Mídia", "removerMidia", "Remover mídia do atendimento", "Mesmas permissões de upload. Remoção lógica (removidoEm) e histórico; o objeto permanece no storage. Mídia ausente/já removida retorna 404.", { parameters: [...params, pathId("midiaId")], responses: { 204: empty, ...responseErrors } }) },
};
