import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";
import { CategorySchema, Market } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const TOOL_ROOT = path.resolve(__dirname, "..");
export const REPO_ROOT = path.resolve(TOOL_ROOT, "../..");

// Load tool-specific .env first, then fallback to repo root .env
dotenv.config({ path: path.join(TOOL_ROOT, ".env") });
dotenv.config({ path: path.join(REPO_ROOT, ".env") });

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  GEMINI_FALLBACK_MODELS: z
    .string()
    .optional()
    .default("gemini-3.5-flash")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  MAX_PER_MARKET: z.coerce.number().int().min(1).max(20).default(6),
  LOOKBACK_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  SCHEDULE_CRON: z.string().default("0 7 * * *"),
  TIMEZONE: z.string().default("Europe/Warsaw"),
  REPORTS_DIR: z.string().default("./reports"),
  DOWNLOAD_IMAGES: z
    .string()
    .optional()
    .default("true")
    .transform((v) => v.toLowerCase() !== "false" && v !== "0"),
  ENABLE_GEMINI_SEARCH: z
    .string()
    .optional()
    .default("true")
    .transform((v) => v.toLowerCase() !== "false" && v !== "0"),
  GDRIVE_FOLDER_ID: z.string().optional().default(""),
  GDRIVE_SYNC_DIR: z.string().optional().default(""),
  GDRIVE_CLIENT_ID: z.string().optional().default(""),
  GDRIVE_CLIENT_SECRET: z.string().optional().default(""),
  GDRIVE_REFRESH_TOKEN: z.string().optional().default(""),
  GDRIVE_RCLONE_REMOTE: z.string().optional().default(""),
  GDRIVE_UPLOAD_ENABLED: z
    .string()
    .optional()
    .default("true")
    .transform((v) => v.toLowerCase() !== "false" && v !== "0"),
  // Newsletter email delivery (automatically inherits SMTP_* from root .env if present)
  EMAIL_ENABLED: z
    .string()
    .optional()
    .default("true")
    .transform((v) => v.toLowerCase() !== "false" && v !== "0"),
  EMAIL_TO: z
    .string()
    .optional()
    .default("ola@kamisensei.com,bartek@kamisensei.com")
    .transform((v) =>
      v
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  EMAIL_SEND_WHEN_EMPTY: z
    .string()
    .optional()
    .default("false")
    .transform((v) => v.toLowerCase() === "true" || v === "1"),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z
    .string()
    .optional()
    .default("465")
    .transform((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 465;
    }),
  SMTP_SECURE: z
    .string()
    .optional()
    .default("")
    .transform((v) => {
      const lower = v.trim().toLowerCase();
      if (lower === "true" || lower === "1") return true;
      if (lower === "false" || lower === "0") return false;
      return null; // auto-detect from SMTP_PORT === 465
    }),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
});

export type AppConfig = z.infer<typeof EnvSchema> & {
  reportsDirAbs: string;
  dataDirAbs: string;
  sourcesPathAbs: string;
};

export function loadConfig(): AppConfig {
  const parsed = EnvSchema.parse(process.env);
  const reportsDirAbs = path.isAbsolute(parsed.REPORTS_DIR)
    ? parsed.REPORTS_DIR
    : path.resolve(TOOL_ROOT, parsed.REPORTS_DIR);
  const dataDirAbs = path.resolve(TOOL_ROOT, "data");
  const sourcesPathAbs = path.resolve(TOOL_ROOT, "config", "sources.json");

  return {
    ...parsed,
    reportsDirAbs,
    dataDirAbs,
    sourcesPathAbs,
  };
}

const QueryItemSchema = z.object({
  topicHint: CategorySchema,
  query: z.string(),
});

const RssFeedSchema = z.object({
  name: z.string(),
  url: z.string().url(),
  topicHint: CategorySchema,
  filterByKeywords: z.boolean().default(true),
});

const MarketSourceConfigSchema = z.object({
  label: z.string(),
  googleNews: z.object({
    hl: z.string(),
    gl: z.string(),
    ceid: z.string(),
    queries: z.array(QueryItemSchema),
  }),
  rssFeeds: z.array(RssFeedSchema).default([]),
  geminiSearchPrompts: z.array(z.string()).default([]),
});

const SourcesConfigSchema = z.object({
  markets: z.object({
    poland: MarketSourceConfigSchema,
    japan: MarketSourceConfigSchema,
    world: MarketSourceConfigSchema,
  }),
  pubmed: z.object({
    enabled: z.boolean().default(true),
    maxResults: z.number().int().min(1).max(30).default(12),
    lookbackDays: z.number().int().min(1).max(90).default(21),
    query: z.string(),
  }),
  relevanceKeywords: z.object({
    include: z.array(z.string()),
    excludeIfOnly: z.array(z.string()),
  }),
});

export type SourcesConfig = z.infer<typeof SourcesConfigSchema>;
export type MarketSourceConfig = z.infer<typeof MarketSourceConfigSchema>;

export function loadSources(sourcesPathAbs: string): SourcesConfig {
  const raw = fs.readFileSync(sourcesPathAbs, "utf-8");
  return SourcesConfigSchema.parse(JSON.parse(raw));
}

export const ALL_MARKETS: Market[] = ["poland", "japan", "world"];
