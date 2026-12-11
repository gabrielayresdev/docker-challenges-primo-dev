import express from "express";
import cors from "cors";
import { prisma } from "./prisma.js";

const app = express();
app.use(cors());
app.use(express.json());

// Healthcheck: útil depois para o HEALTHCHECK do Docker
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "up" });
  } catch {
    res.status(503).json({ status: "error", database: "down" });
  }
});

app.get("/api/tasks", async (_req, res) => {
  const tasks = await prisma.task.findMany({ orderBy: { createdAt: "desc" } });
  res.json(tasks);
});

app.post("/api/tasks", async (req, res) => {
  const { title } = req.body ?? {};
  if (!title || !title.trim()) {
    return res.status(400).json({ error: "title é obrigatório" });
  }
  const task = await prisma.task.create({ data: { title: title.trim() } });
  res.status(201).json(task);
});

app.patch("/api/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  const task = await prisma.task.update({
    where: { id },
    data: { done: Boolean(req.body?.done) },
  });
  res.json(task);
});

app.delete("/api/tasks/:id", async (req, res) => {
  await prisma.task.delete({ where: { id: Number(req.params.id) } });
  res.status(204).end();
});

// Tratamento de erro genérico (ex.: id inexistente)
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Erro interno" });
});

const port = Number(process.env.PORT) || 3333;
// 0.0.0.0 é importante dentro de um container (localhost não é acessível de fora)
app.listen(port, "0.0.0.0", () => {
  console.log(`API rodando em http://localhost:${port}`);
});
