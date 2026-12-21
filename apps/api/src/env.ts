import "dotenv/config";
import path from "path";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5180"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16).default("kami_sensei_dev_jwt_secret_change_in_prod"),
  ADMIN_EMAIL: z.string().email().default("admin@kamisensei.com"),
  ADMIN_PASSWORD: z.string().min(8).default("KamiSensei2026!"),
  UPLOAD_DIR: z.string().default(path.resolve(process.cwd(), "uploads")),
});

export const env = envSchema.parse(process.env);
