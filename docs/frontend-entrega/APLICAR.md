# Aplicar documentação no frontend

O ambiente desta tarefa permite escrita apenas em `C:\Users\artur\Dev\pectus-backend`. Os arquivos abaixo foram preparados aqui, sem tentar escrever em `pectus-frontend` ou contornar a restrição.

| Arquivo preparado | Destino |
| --- | --- |
| README.md | pectus-frontend/README.md (substitui o README atual de uma linha) |
| docs/TECNICO.md | pectus-frontend/docs/TECNICO.md |
| docs/MANUTENCAO.md | pectus-frontend/docs/MANUTENCAO.md |

Em um terminal com permissão de escrita no frontend, revise e execute:

```powershell
$origemDocs = 'C:\Users\artur\Dev\pectus-backend\docs\frontend-entrega'
$destinoFrontend = 'C:\Users\artur\Dev\pectus-frontend'
New-Item -ItemType Directory -Path "$destinoFrontend\docs" -Force
Copy-Item -LiteralPath "$origemDocs\README.md" -Destination "$destinoFrontend\README.md"
Copy-Item -LiteralPath "$origemDocs\docs\TECNICO.md" -Destination "$destinoFrontend\docs\TECNICO.md"
Copy-Item -LiteralPath "$origemDocs\docs\MANUTENCAO.md" -Destination "$destinoFrontend\docs\MANUTENCAO.md"
Set-Location -LiteralPath $destinoFrontend
git diff -- README.md
git status --short
npm run lint
npm run build
```

Os links relativos foram escritos para a estrutura final. Não copie APLICAR.md: é apenas instrução desta entrega. Nenhum script, componente ou configuração do frontend precisa mudar para aplicar estes documentos. Não foram gerados PDFs técnicos.
