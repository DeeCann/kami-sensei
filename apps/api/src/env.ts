import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

// Load .env from current working directory and fall back to monorepo root .env
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5180"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16).default("kami_sensei_dev_jwt_secret_change_in_prod"),
  ADMIN_EMAIL: z.string().email().default("admin@kamisensei.com"),
  ADMIN_PASSWORD: z.string().min(8).default("KamiSensei2026!"),
  UPLOAD_DIR: z.string().default(path.resolve(process.cwd(), "uploads")),
  CONTACT_TO_EMAIL: z.string().email().default("contact@kamisensei.com"),
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_SECURE: optionalNonEmptyString,
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASS: optionalNonEmptyString,
  SMTP_FROM: optionalNonEmptyString,
});

export const env = envSchema.parse(process.env);
