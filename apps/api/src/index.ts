import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./env.js";
import { prisma } from "./lib/prisma.js";
import { consultationsRouter } from "./routes/consultations.js";
import { healthRouter } from "./routes/health.js";
import { postsRouter } from "./routes/posts.js";
import { trainingsRouter } from "./routes/trainings.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRouter);
app.use("/api/posts", postsRouter);
app.use("/api/trainings", trainingsRouter);
app.use("/api/consultations", consultationsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("Unhandled API error:", error);
    res.status(500).json({ error: "Internal server error" });
  },
);

const server = app.listen(env.API_PORT, () => {
  console.log(`Kami Sensei API running on http://localhost:${env.API_PORT}`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
