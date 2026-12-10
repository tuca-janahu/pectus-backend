# Traqueoplastias — frontend

Aplicação React 19 + TypeScript, Vite 8 e Tailwind CSS 4. Consome a API Traqueoplastias para acesso autorizado, pacientes, ficha longitudinal, atendimentos, calendário, indicadores, perfil e administração. Este README e [docs/TECNICO.md](docs/TECNICO.md) descrevem o código atual; o manual em PDF para médicos é separado.

## Requisitos e instalação

- Node.js `^20.19.0 || >=22.12.0`, conforme o Vite instalado, e npm. O package.json do frontend não declara engines.
- Backend Traqueoplastias em execução; para dados reais, PostgreSQL e migrations configurados no backend.
- Google OAuth Client ID se for utilizar login Google ou conexão ao Calendar.

```powershell
cd C:\Users\artur\Dev\pectus-frontend
npm ci
Copy-Item .env.example .env
# Ajuste as variáveis antes de iniciar; não sobrescreva um .env existente.
npm run dev
```

O Vite usa normalmente http://localhost:5173; confira a URL impressa, pois pode escolher outra porta se estiver ocupada. A origem deve coincidir com FRONTEND_URL do backend. Não há proxy da API em vite.config.ts.

## Variáveis de ambiente

| Variável | Função |
| --- | --- |
| `VITE_API_URL` | Base da API, exemplo `http://localhost:3000`, sem barra final. O código usa localhost:3000 quando ausente; string vazia não aciona esse fallback. |
| `VITE_GOOGLE_CLIENT_ID` | Client ID público do mesmo projeto OAuth configurado no backend; fallback vazio. |
| `VITE_MAX_VIDEO_MB` | Limite de vídeo na UI, padrão 100 (calculado em MiB). Alinhe a MAX_VIDEO_MB no backend. |

VITE_* é incorporado ao bundle e visível ao navegador. Nunca coloque GOOGLE_CLIENT_SECRET, JWT_SECRET, DATABASE_URL ou chaves S3/Resend aqui. Alterar ambiente após build exige novo build. Reinicie o Vite após alterar .env.

## Scripts existentes

```powershell
npm run dev       # servidor Vite
npm run lint      # oxlint
npm run build     # tsc -b && vite build, gera dist/
npm run preview   # serve o build localmente (porta usual 4173)
```

Não existem scripts test, test:e2e ou typecheck no package.json. O build realiza checagem TypeScript. Para checar tipos sem gerar build/cache incremental:

```powershell
.\node_modules\.bin\tsc.cmd -p tsconfig.app.json --noEmit --incremental false
.\node_modules\.bin\tsc.cmd -p tsconfig.node.json --noEmit --incremental false
```

Para publicar, sirva dist/ em um host estático com fallback de rotas para index.html (BrowserRouter). Vite preview é destinado à conferência local. Configure API acessível pelo navegador, HTTPS coerente com a página e CORS no backend. `/pacientes/1` e `/atendimentos/1/editar` precisam funcionar também após recarregar a página.

## Documentação e fontes

- [Arquitetura, rotas, autenticação, API e fluxos](docs/TECNICO.md).
- [Manutenção, verificações e diagnóstico](docs/MANUTENCAO.md).
- Swagger do backend, por padrão: http://localhost:3000/docs.
- Contrato JSON: http://localhost:3000/docs/openapi.json.

Fontes principais: src/App.tsx, src/shell/navItems.tsx, src/auth, src/lib, src/hooks/useNotificacoesSSE.ts, páginas e componentes. Os tipos do frontend são mantidos manualmente; não há geração automática de cliente a partir da OpenAPI.
