/** Fictional response examples. Never load application data or environment secrets here. */
const created = "2026-12-09T12:00:00.000Z";
const usuario = { id: 1, nome: "Médica Exemplo", email: "medica@example.org", roles: ["MEDICO"], medico: { id: 1, crm: "CRM-PA-EXEMPLO" } };
const ficha = {
  id: 1, pacienteId: 1, situacao: "EM_TRATAMENTO", motivoEncerramento: null, dataEncerramento: null,
  mecanismoLesao: null, dataInjuriaTraqueal: null, vocaliza: false, traqueostomizado: false,
  possuiComorbidades: false, comorbidadesDescricao: null, possuiSequelas: false, sequelasDescricao: null,
  usaMedicamentos: false, medicamentosDescricao: null, possuiLaringoscopia: false, achadoLaringoscopia: null,
  particularidades: null, criadoEm: created, atualizadoEm: created,
  paciente: { id: 1, nome: "Paciente Exemplo", inativadoEm: null },
};
export const responseExamples: Record<string, unknown> = {
  Usuario: usuario,
  UsuarioAtual: { ...usuario, fotoUrl: null, notificacaoAtiva: false, notificacaoAntecedencias: [] },
  Sessao: { accessToken: "jwt-ilustrativo-substitua-pelo-token-real", refreshToken: "refresh-ilustrativo-substitua-pelo-token-real", conta: usuario },
  Conta: { id: 1, nome: usuario.nome, email: usuario.email, papeis: [{ papel: "MEDICO" }], medico: usuario.medico,
    fotoUrl: null, inativadoEm: null, ativada: true, criadoEm: created, notificacaoAtiva: false, notificacaoAntecedencias: [] },
  Paciente: { id: 1, municipioId: null, cpf: null, nome: "Paciente Exemplo", dataNascimento: "1990-05-20T00:00:00.000Z",
    genero: "FEMININO", criadoEm: created, atualizadoEm: created, inativadoEm: null, municipio: null,
    telefones: [{ telefone: "91999990000" }], fotoUrl: null, historicoCadastral: [] },
  Ficha: ficha,
  Atendimento: { id: 1, fichaId: 1, medicoId: 1, dataHoraPrevista: "2030-06-15T17:00:00.000Z", status: "AGENDADA",
    procedimento: "Exame de rotina", procedimentoOutro: null, observacoes: "Retorno de exemplo",
    historico: [{ tipo: "CRIADO", em: created, autorContaId: 1, autorEmail: usuario.email, campos: { status: { antes: null, depois: "AGENDADA" } } }],
    googleEventId: null, criadoEm: created, atualizadoEm: created, ficha,
    medico: { id: 1, crm: usuario.medico.crm, contaId: 1, conta: { nome: usuario.nome } } },
  Midia: { id: 1, atendimentoId: 1, nomeOriginal: "exame.png", mimeType: "image/png", tamanhoBytes: 4096,
    criadoPorId: 1, criadoEm: created, removidoEm: null, url: "https://storage.example.org/arquivo.png?assinatura=ilustrativa" },
  Notificacao: { id: "1-30", atendimentoId: 1, antecedenciaMinutos: 30, pacienteNome: "Paciente Exemplo", dataHoraPrevista: "2030-06-15T17:00:00.000Z" },
  Estado: { codigo: 15, sigla: "PA", nome: "Pará" },
  Municipio: { codigo: 1501402, nome: "Belém", estadoCodigo: 15, pertenceRmBelem: true },
};
