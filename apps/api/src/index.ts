import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./env.js";
import { ensureInitialAdmin } from "./lib/auth.js";
import { isSmtpConfigured } from "./lib/mailer.js";
import { prisma } from "./lib/prisma.js";
import { adminCategoriesRouter } from "./routes/admin/categories.js";
import { adminStatsRouter } from "./routes/admin/stats.js";
import { adminTrainingsRouter } from "./routes/admin/trainings.js";
import { adminUsersRouter } from "./routes/admin/users.js";
import { authRouter } from "./routes/auth.js";
import { consultationsRouter } from "./routes/consultations.js";
import { contactRouter } from "./routes/contact.js";
import { healthRouter } from "./routes/health.js";
import { mediaRouter, uploadRouter } from "./routes/media.js";
import { postsRouter } from "./routes/posts.js";
import { trainingsRouter } from "./routes/trainings.js";

const app = express();

app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "same-origin" },
  }),
);
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

// Public & auth routes
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/posts", postsRouter);
app.use("/api/trainings", trainingsRouter);
app.use("/api/consultations", consultationsRouter);
app.use("/api/contact", contactRouter);
app.use("/api/media", mediaRouter);

// Admin panel routes
app.use("/api/admin/stats", adminStatsRouter);
app.use("/api/admin/uploads", uploadRouter);
app.use("/api/admin/categories", adminCategoriesRouter);
app.use("/api/admin/trainings", adminTrainingsRouter);
app.use("/api/admin/users", adminUsersRouter);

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
    res.status(500).json({ error: "Wewnętrzny błąd serwera" });
  },
);

async function bootstrap() {
  try {
    await ensureInitialAdmin();
  } catch (error) {
    console.warn("Could not ensure initial admin on boot (schema may still be initializing):", error);
  }

  const server = app.listen(env.API_PORT, () => {
    console.log(`Kami Sensei API running on http://localhost:${env.API_PORT}`);
    if (isSmtpConfigured()) {
      console.log(
        `Contact SMTP configured (${env.SMTP_HOST}:${env.SMTP_PORT} -> ${env.CONTACT_TO_EMAIL})`,
      );
    } else {
      console.warn(
        `Contact SMTP NOT configured (missing SMTP_HOST/SMTP_USER/SMTP_PASS) — contact emails to ${env.CONTACT_TO_EMAIL} will not be sent`,
      );
    }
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
}

void bootstrap();
