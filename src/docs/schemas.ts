import { PROCEDIMENTOS } from "../modules/atendimentos/atendimento.schema";
import { responseExamples } from "./examples";
import { array, bool, date, enumeration, integer, nullable, object, ref, str, timestamp, type Schema } from "./helpers";

const id = integer({ minimum: 1 });
const textOrNull = nullable(str());
const dateOrNull = nullable(timestamp);
const roles = array(enumeration("ADMIN", "MEDICO"), { minItems: 1 });
const phones = array(str({ minLength: 8, maxLength: 30 }), { maxItems: 10 });
const medico = nullable(object({ id, crm: str() }));
const procedure = nullable(str({ enum: [...PROCEDIMENTOS.map(p => p.nome), "", null], description: "Catálogo de /procedimentos. Outro exige procedimentoOutro; nos demais, procedimentoOutro não pode ser texto não vazio." }));
const visitFields = { procedimento: procedure, procedimentoOutro: nullable(str({ maxLength: 255 })), observacoes: textOrNull };
const clinical = {
  mecanismoLesao: textOrNull, dataInjuriaTraqueal: nullable(date), vocaliza: bool, traqueostomizado: bool,
  possuiComorbidades: bool, comorbidadesDescricao: textOrNull, possuiSequelas: bool, sequelasDescricao: textOrNull,
  usaMedicamentos: bool, medicamentosDescricao: textOrNull, possuiLaringoscopia: bool,
  achadoLaringoscopia: textOrNull, particularidades: textOrNull,
};

const patientInput = {
  nome: str({ minLength: 1, maxLength: 255 }), cpf: str({ pattern: "^\\d{11}$" }), dataNascimento: date,
  genero: enumeration("MASCULINO", "FEMININO"), municipioId: id, telefones: phones,
};
const contaBase = { id, nome: str(), email: str(), papeis: array(object({ papel: enumeration("ADMIN", "MEDICO") })), medico };
const counters = (key: string) => array(object({ [key]: str(), total: integer({ minimum: 0 }) }));

export const schemas: Record<string, Schema> = {
  Erro: object({ error: str({ description: "Mensagem textual; não há código de erro estruturado uniforme." }) }),
  Mensagem: object({ message: str() }),
  Usuario: object({ id, email: str(), nome: str(), roles, medico }),
  UsuarioAtual: object({ id, email: str(), nome: str(), roles, medico, fotoUrl: textOrNull, notificacaoAtiva: bool, notificacaoAntecedencias: array(integer()) }),
  Sessao: object({ accessToken: str({ description: "JWT Bearer; exemplo ilustrativo, não utilizável." }), refreshToken: str({ description: "Token opaco; o banco armazena seu hash." }), conta: ref("Usuario") }),
  CriarConta: object({ nome: str({ minLength: 1, maxLength: 255 }), email: str({ format: "email", maxLength: 320 }), roles: { ...roles, uniqueItems: true }, medico: object({ crm: str({ minLength: 3, maxLength: 50 }), telefones: phones }, ["crm"]) }, ["nome", "email", "roles"], { description: "MEDICO exige perfil medico; sem MEDICO, não enviar medico. Email convertido para minúsculas e CRM para maiúsculas." }),
  AtualizarConta: object({ nome: str({ minLength: 1, maxLength: 255 }), roles, crm: str({ minLength: 3, maxLength: 50 }), ativo: bool }, [], { description: "Adicionar MEDICO sem perfil existente exige crm. Remover papel não remove o perfil médico. Email não é editável por esta rota." }),
  Conta: object({ ...contaBase, fotoUrl: textOrNull, inativadoEm: dateOrNull, ativada: bool, criadoEm: timestamp, notificacaoAtiva: bool, notificacaoAntecedencias: array(integer()) }, undefined, { description: "ativada indica existência de identidade LOCAL; não equivale a conta ativa nem a acesso via Google." }),
  ContaCriada: object({ ...contaBase, criadoEm: timestamp, atualizadoEm: timestamp, inativadoEm: dateOrNull, fotoChave: textOrNull, notificacaoAtiva: bool, notificacaoAntecedencias: array(integer()),
    papeis: array(object({ contaId: id, papel: enumeration("ADMIN", "MEDICO") })),
    medico: nullable(object({ id, contaId: id, crm: str(), criadoEm: timestamp, atualizadoEm: timestamp, inativadoEm: dateOrNull,
      telefones: array(object({ id, pacienteId: nullable(integer()), medicoId: nullable(integer()), telefone: str(), criadoEm: timestamp, atualizadoEm: timestamp })) })) }),
  PreferenciasNotificacao: object({ ativa: bool, antecedencias: array(integer({ minimum: 1, maximum: 1440 }), { maxItems: 10 }) }),
  CriarPaciente: object(patientInput, ["nome", "dataNascimento", "genero"]),
  AtualizarPaciente: object({ ...patientInput, ativo: bool }, [], { description: "Campos omitidos são preservados. telefones: [] remove todos. CPF e município não aceitam null; CPF valida 11 dígitos, não dígitos verificadores." }),
  Estado: object({ codigo: id, sigla: str(), nome: str() }),
  Municipio: object({ codigo: id, nome: str(), estadoCodigo: id, pertenceRmBelem: bool }),
  Historico: object({ tipo: str(), em: timestamp, autorContaId: nullable(integer()), autorEmail: textOrNull, campos: object({}, [], { additionalProperties: true, description: "Diferenças antes/depois; eventos de mídia usam midiaId, nomeOriginal e mimeType." }) }, ["em", "autorContaId", "campos"]),
  Paciente: object({ id, municipioId: nullable(integer()), cpf: textOrNull, nome: str(), dataNascimento: timestamp,
    genero: enumeration("MASCULINO", "FEMININO"), criadoEm: timestamp, atualizadoEm: timestamp, inativadoEm: dateOrNull,
    municipio: nullable(object({ codigo: id, nome: str(), estadoCodigo: id, pertenceRmBelem: bool, estado: ref("Estado") })),
    telefones: array(object({ telefone: str() })), fotoUrl: textOrNull, historicoCadastral: array(ref("Historico")) },
    ["id", "municipioId", "cpf", "nome", "dataNascimento", "genero", "criadoEm", "atualizadoEm", "inativadoEm", "municipio", "telefones", "fotoUrl"],
    { description: "historicoCadastral é omitido na listagem. Datas Prisma são serializadas em ISO, inclusive dataNascimento." }),
  CamposClinicos: object(clinical, [], { description: "Flags false limpam a descrição correspondente. Datas passam por z.coerce.date(); prefira YYYY-MM-DD no JSON." }),
  Ficha: object({ id, pacienteId: id, situacao: enumeration("EM_TRATAMENTO", "FORA_DE_TRATAMENTO"), motivoEncerramento: nullable(enumeration("ALTA", "ABANDONO", "OBITO")), dataEncerramento: dateOrNull,
    ...clinical, dataInjuriaTraqueal: dateOrNull, criadoEm: timestamp, atualizadoEm: timestamp,
    paciente: object({ id, nome: str(), inativadoEm: dateOrNull }) }),
  CriarAtendimento: object({ pacienteId: id, medicoId: id, dataHoraPrevista: timestamp, ...visitFields }, ["pacienteId", "medicoId", "dataHoraPrevista"], { additionalProperties: false, description: "Data futura obrigatória. Sempre cria AGENDADA. Não aceita iniciarAgora nem campos extras." }),
  ReagendarAtendimento: object({ medicoId: id, dataHoraPrevista: timestamp, ...visitFields }, []),
  AtualizarAtendimento: object({ ...visitFields, clinico: ref("CamposClinicos") }, []),
  SituacaoFicha: object({ situacao: enumeration("EM_TRATAMENTO", "FORA_DE_TRATAMENTO"), motivoEncerramento: nullable(enumeration("ALTA", "ABANDONO", "OBITO")), dataEncerramento: nullable(date) }, ["situacao"], { description: "FORA_DE_TRATAMENTO exige motivo e data; EM_TRATAMENTO aceita apenas motivo/data ausentes ou null." }),
  Atendimento: object({ id, fichaId: id, medicoId: id, dataHoraPrevista: timestamp,
    status: enumeration("AGENDADA", "EM_PREENCHIMENTO", "CONCLUIDA", "CANCELADA"), ...visitFields,
    historico: array(ref("Historico")), googleEventId: textOrNull, criadoEm: timestamp, atualizadoEm: timestamp,
    ficha: ref("Ficha"), medico: object({ id, crm: str(), contaId: id, conta: object({ nome: str() }) }) }),
  Midia: object({ id, atendimentoId: id, chave: str({ description: "Incluída no upload; omitida na listagem." }), nomeOriginal: str(), mimeType: str(), tamanhoBytes: integer(), criadoPorId: id, criadoEm: timestamp, removidoEm: dateOrNull, url: str() }, ["id", "atendimentoId", "nomeOriginal", "mimeType", "tamanhoBytes", "criadoPorId", "criadoEm", "removidoEm", "url"]),
  Notificacao: object({ id: str(), atendimentoId: id, antecedenciaMinutos: integer(), pacienteNome: str(), dataHoraPrevista: timestamp }),
  Log: object({ id, modulo: enumeration("AUTENTICACAO", "USUARIOS", "PACIENTES", "ATENDIMENTOS"), tipo: enumeration("LOGIN_SUCESSO", "LOGIN_FALHA", "USUARIO_CRIADO", "USUARIO_ATIVADO_ADMIN", "USUARIO_DESATIVADO_ADMIN", "USUARIO_ATIVADO_PROPRIO", "USUARIO_FOTO_ATUALIZADA", "PACIENTE_CRIADO", "PACIENTE_FOTO_ATUALIZADA", "ATENDIMENTO_CRIADO", "ATENDIMENTO_REAGENDADO", "ATENDIMENTO_CANCELADO"), descricao: str(), atorId: nullable(integer()), ator: nullable(object({ id, nome: str(), email: str() })), metadata: nullable(object({}, [], { additionalProperties: true })), criadoEm: timestamp }),
  DashboardResumo: object({
    periodo: object({ de: date, ate: date, medicoId: id, estadoCodigo: id, municipioCodigo: id, granularidade: enumeration("dia", "semana", "mes"), fuso: str({ enum: ["America/Sao_Paulo"] }) }, ["de", "ate", "granularidade", "fuso"]),
    indicadores: object({ atendimentos: integer(), concluidos: integer(), cancelados: integer(), pacientesAtendidos: integer(), fichasEmTratamento: integer() }),
    serieAtendimentos: array(object({ periodo: date, AGENDADA: integer(), EM_PREENCHIMENTO: integer(), CONCLUIDA: integer(), CANCELADA: integer() })),
    porStatus: counters("status"), porProcedimento: counters("procedimento"),
    demografia: object({ denominadorPacientes: integer(), porFaixaEtaria: counters("faixa"), porGenero: counters("genero") }),
    clinica: object({ denominadorPacientes: integer(), registrosPositivos: counters("indicador"), porSituacao: counters("situacao"), porMotivoEncerramento: counters("motivo") }),
    regiao: object({ denominadorPacientes: integer(), porGrupo: counters("grupo"), municipiosRmBelem: array(object({ codigo: nullable(integer()), municipio: textOrNull, total: integer() })) }),
  }),
  DashboardMapa: object({ totalPacientes: integer(), semLocalidade: integer(), estados: array(object({ codigo: id, sigla: str(), nome: str(), total: integer() })), municipios: array(object({ codigo: id, nome: str(), total: integer() })) }),
};

for (const [name, example] of Object.entries(responseExamples)) schemas[name].example = example;
