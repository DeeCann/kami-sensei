import { z } from "zod";

export const MarketSchema = z.enum(["poland", "japan", "world"]);
export type Market = z.infer<typeof MarketSchema>;

export const CategorySchema = z.enum([
  "trychologia",
  "head-spa",
  "dermatologia-skory-glowy",
  "sprzet-i-kamery",
  "produkty-naturalne",
  "badania",
]);
export type Category = z.infer<typeof CategorySchema>;

export const MARKET_META: Record<
  Market,
  { label: string; flag: string; priority: number; subtitle: string }
> = {
  poland: {
    label: "Polska",
    flag: "🇵🇱",
    priority: 1,
    subtitle: "Rynek priorytetowy — trychologia, Head Spa, sprzęt i nowości w Polsce",
  },
  japan: {
    label: "Japonia",
    flag: "🇯🇵",
    priority: 2,
    subtitle: "Rynek priorytetowy — japońskie Head Spa, R&D włosów, sprzęt i pielęgnacja",
  },
  world: {
    label: "Świat",
    flag: "🌍",
    priority: 3,
    subtitle: "Globalne badania naukowe, premiery i trendy poza Polską i Japonią",
  },
};

export const CATEGORY_META: Record<
  Category,
  { label: string; emoji: string; accent: string }
> = {
  trychologia: { label: "Trychologia", emoji: "🔬", accent: "#2d6a4f" },
  "head-spa": { label: "Head Spa", emoji: "🫧", accent: "#0077b6" },
  "dermatologia-skory-glowy": {
    label: "Dermatologia skóry głowy",
    emoji: "🩺",
    accent: "#9d4edd",
  },
  "sprzet-i-kamery": { label: "Sprzęt i kamery", emoji: "📷", accent: "#d97706" },
  "produkty-naturalne": {
    label: "Produkty naturalne",
    emoji: "🌿",
    accent: "#15803d",
  },
  badania: { label: "Badania naukowe", emoji: "🧪", accent: "#be123c" },
};

export interface RawNewsCandidate {
  id: string;
  market: Market;
  title: string;
  url: string;
  sourceName: string;
  publishedAt?: string;
  snippet?: string;
  imageUrl?: string;
  topicHint?: Category;
  collector: "google-news-rss" | "rss" | "pubmed" | "gemini-search";
  originalLanguage?: string;
}

export interface DownloadedImage {
  originalUrl: string;
  localFileName: string;
  relativePath: string; // e.g., images/01-pl-slug.jpg
  mimeType: string;
  bytes: number;
}

export const CuratedItemFromAISchema = z.object({
  candidateId: z.string(),
  titlePl: z.string().min(5).max(160),
  category: CategorySchema,
  keyTakeawayPl: z.string().min(10).max(320),
  videoScriptPl: z.string().min(20).max(900),
  socialPostPl: z.string().min(20).max(1500),
  hashtags: z.array(z.string()).default([]),
  originalLanguage: z.string().default("pl"),
  relevanceScore: z.number().min(1).max(10).default(8),
  whyItMatters: z.string().optional(),
});

export type CuratedItemFromAI = z.infer<typeof CuratedItemFromAISchema>;

export interface CuratedNewsItem {
  id: string;
  market: Market;
  category: Category;
  titlePl: string;
  keyTakeawayPl: string;
  videoScriptPl: string;
  videoWordCount: number;
  videoEstimatedSeconds: number;
  socialPostPl: string;
  hashtags: string[];
  sourceName: string;
  sourceUrl: string;
  rawUrl?: string;
  originalTitle: string;
  originalLanguage: string;
  publishedAt?: string;
  collector: RawNewsCandidate["collector"];
  relevanceScore: number;
  image: DownloadedImage | null;
  imageUrlHint?: string;
}

export interface MarketStats {
  market: Market;
  collected: number;
  afterDedup: number;
  selected: number;
  withImages: number;
}

export interface DailyReport {
  date: string; // YYYY-MM-DD
  generatedAt: string; // ISO
  durationMs: number;
  model: string;
  mode: "live" | "demo";
  stats: MarketStats[];
  markets: {
    poland: CuratedNewsItem[];
    japan: CuratedNewsItem[];
    world: CuratedNewsItem[];
  };
  warnings: string[];
}
