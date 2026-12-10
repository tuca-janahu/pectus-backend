import "dotenv/config";
import cors from "cors";
import express from "express";
import authRouter from "./modules/auth/auth.routes";
import contasRouter from "./modules/contas/contas.routes";
import atendimentosRouter from "./modules/atendimentos/atendimentos.routes";
import localidadesRouter from "./modules/localidades/localidades.routes";
import logsRouter from "./modules/logs/logs.routes";
import pacientesRouter from "./modules/pacientes/pacientes.routes";
import notificacoesRouter from "./modules/notificacoes/notificacoes.routes";
import dashboardRouter from "./modules/dashboard/dashboard.routes";
import docsRouter from "./docs/docs.routes";

const app = express();
const port = Number(process.env.PORT) || 3000;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: frontendUrl,
    credentials: true,
  }),
);
app.use(express.json());

// Public documentation must precede the existing router-wide authentication at /.
app.use("/docs", docsRouter);
app.use("/auth", authRouter);
app.use("/contas", contasRouter);
app.use("/", atendimentosRouter);
app.use("/localidades", localidadesRouter);
app.use("/logs", logsRouter);
app.use("/pacientes", pacientesRouter);
app.use("/notificacoes", notificacoesRouter);
app.use("/dashboard", dashboardRouter);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
