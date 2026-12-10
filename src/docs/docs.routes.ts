import { Router, static as serveStatic } from "express";
import { getAbsoluteFSPath } from "swagger-ui-dist";
import { openapi } from "./openapi";

const router = Router();
router.get("/openapi.json", (_req, res) => res.json(openapi));
router.get("/", (_req, res) => res.type("html").send(`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Traqueoplastias — Documentação da API</title><link rel="stylesheet" href="/docs/assets/swagger-ui.css"></head>
<body><div id="swagger-ui"></div><script src="/docs/assets/swagger-ui-bundle.js"></script>
<script src="/docs/init.js"></script></body></html>`));
router.get("/init.js", (_req, res) => res.type("application/javascript").send(`window.ui = SwaggerUIBundle({
  url: '/docs/openapi.json', dom_id: '#swagger-ui', deepLinking: true,
  persistAuthorization: false, validatorUrl: null, docExpansion: 'none',
  displayRequestDuration: true, presets: [SwaggerUIBundle.presets.apis]
});`));
router.use("/assets", serveStatic(getAbsoluteFSPath(), { index: false }));
export default router;
