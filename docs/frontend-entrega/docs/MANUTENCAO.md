# Manutenção e verificação

## Rotina de alteração

1. Confirme o contrato no backend: router, schema Zod, serviço, retorno e Swagger. Não trate os tipos locais como prova de permissões do servidor.
2. Atualize o cliente em src/lib e as telas afetadas. Preserve a distinção entre cadastro, ficha longitudinal e visita.
3. Reutilize componentes de src/components/ui e tokens de src/styles/tokens.css. Confira temas claro/escuro, foco, teclado, carregamento, vazio e erro em desktop/tablet/mobile.
4. Execute `npm run lint` e `npm run build`. Não existem testes automatizados ou scripts de teste configurados no frontend atual.
5. Execute `npm run preview` e confira fluxos reais em ambiente de desenvolvimento, inclusive refresh direto de rotas aninhadas e CORS para a origem de preview.

## Verificação manual por fluxo

| Área | Cenários a conferir |
| --- | --- |
| Sessão | Login válido/inválido, lembrar, recarga, logout, token expirado e retorno de erro. |
| Acesso | Ativação e redefinição com token válido/expirado; resposta genérica de recuperação. |
| Permissões | ADMIN, MEDICO e conta com ambos; menus e endpoints devem respeitar regras reais. |
| Pacientes | Cadastro, busca, município, editar sem apagar telefones, lista vazia explícita e troca de foto. |
| Clínica | Agendar, rejeitar passado/conflito, iniciar separadamente, salvar, concluir com requisitos, corrigir e cancelar. |
| Situação | Alta/abandono, retorno que reabre ao iniciar, óbito e bloqueio de atendimento posterior. |
| Arquivos | Imagem/vídeo válido, formato/tamanho inválido, storage indisponível e URL expirada. |
| Calendar | Conexão, reagendamento, transferência de médico e cancelamento; verificar evento externo separadamente. |
| Notificações | Preferências ativas, agendamento próprio, esperar ciclo de consulta, deduplicação, ocultar/retomar aba. |
| Dashboard | Período vazio, médico, estado/município, granularidades e malha local carregada. |
| Administração | Cadastro de conta, CRM/papéis, inativação/reativação e filtros de auditoria. |

Use dados fictícios e contas de teste. A tabela é um roteiro de conferência, não uma declaração de que todos os cenários já foram executados.

## Atualização dos mapas

```powershell
python scripts/download-dashboard-maps.py
```

Requer Python 3.10+ (sintaxe de união e generics usada pelo script) e acesso à API de malhas IBGE. Usa apenas biblioteca padrão; baixa TopoJSON simplificado de UFs e municípios para public/maps, conferindo estrutura e códigos. Revise os arquivos alterados e teste renderização antes de publicar. Não é parte de build nem rotina executada pelos usuários.

## Diagnóstico

| Sintoma | Conferência |
| --- | --- |
| Failed to fetch/CORS | Backend disponível, VITE_API_URL correto e FRONTEND_URL igual à origem real do navegador. Não há proxy Vite configurado. |
| 401 após uso prolongado | Não há refresh global para toda chamada; observe a expiração e recarregue/reautentique. Não esconda erro de autorização como lista vazia. |
| Login Google falha | Client IDs alinhados, origem autorizada no Google e conta ativa previamente cadastrada no Traqueoplastias. |
| Calendar conectado sem evento | Estado só indica tokens armazenados; verifique escopo, refresh token, conta do médico e logs do backend. Não há sincronização retroativa automática. |
| Sem lembrete | MEDICO, preferências carregadas em /auth/me, ativa e antecedências, aba visível e agendamento AGENDADA próprio na janela. Não há retry periódico após desconexão. |
| Foto vazia/mídia 503 | Verifique S3; NoopStorage aceita foto simulada mas bloqueia mídia clínica. |
| Imagem/vídeo deixa de abrir | URL assinada expirou; refaça listagem. Mídias de atendimento usam 1h no backend. |
| Município vazio | Verifique carga local de estados/municípios e o seed no backend. |
| Rota funciona navegando, falha ao atualizar | Host estático precisa devolver index.html para rotas BrowserRouter. |
| Limite de vídeo divergente | VITE_MAX_VIDEO_MB exige rebuild e precisa coincidir com MAX_VIDEO_MB/proxy. |

## Limitações da verificação desta entrega

Em 09/12/2026, o repositório foi examinado em modo de leitura. Lint e checagens TypeScript sem emissão foram executados; o lint apresentou cinco avisos preexistentes de react(only-export-components), em AuthContext.tsx e lib/toast.tsx. Não foi executado npm run build no frontend, pois ele grava dist e arquivos incrementais fora da área autorizada. Não houve alteração nem teste visual de telas do frontend; a UI adicionada e inspecionada pertence ao Swagger do backend. Após aplicar esta documentação, execute o build e o roteiro acima em seu ambiente.
