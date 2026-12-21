import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { MarketSourceConfig } from "../config.js";
import { CategorySchema, Market, RawNewsCandidate } from "../types.js";
import { mapWithConcurrency, resolveRedirectUrl } from "../utils/http.js";
import { logger } from "../utils/logger.js";
import { extractJsonFromText, formatDateISO } from "../utils/text.js";

const GroundedItemSchema = z.object({
  title: z.string().min(4),
  url: z.string().url().optional(),
  sourceName: z.string().optional(),
  publishedAt: z.string().optional(),
  snippet: z.string().optional(),
  topicHint: CategorySchema.optional(),
  language: z.string().optional(),
});

const GroundedListSchema = z.object({
  items: z.array(GroundedItemSchema).default([]),
});

interface GroundingChunkWeb {
  uri?: string;
  title?: string;
}

/**
 * Uses Gemini API with live Google Search Grounding (`tools: [{ googleSearch: {} }]`)
 * to discover recent news across Poland, Japan, and World that may not be on standard RSS feeds.
 */
export async function collectGeminiSearchForMarket(
  ai: GoogleGenAI,
  model: string,
  market: Market,
  marketCfg: MarketSourceConfig,
  lookbackDays: number
): Promise<{ candidates: RawNewsCandidate[]; warnings: string[] }> {
  const warnings: string[] = [];
  const candidates: RawNewsCandidate[] = [];
  const today = formatDateISO();

  for (let i = 0; i < marketCfg.geminiSearchPrompts.length; i++) {
    const basePrompt = marketCfg.geminiSearchPrompts[i];
    const prompt = [
      `Dzisiejsza data: ${today}. Okno wyszukiwania: ostatnie ${Math.max(lookbackDays, 7)} dni (priorytet: najnowsze publikacje).`,
      basePrompt,
      "",
      "ZASADA KRYTYCZNA DLA DERMATOLOGII: uwzględniaj TYLKO materiały o głowie, skórze głowy lub włosach. Odrzucaj dermatologię twarzy/ciała/paznokci.",
      "",
      "Zwróć wynik WYŁĄCZNIE jako poprawny blok JSON (w ```json ... ```) o strukturze:",
      `{`,
      `  "items": [`,
      `    {`,
      `      "title": "oryginalny lub przetłumaczony tytuł artykułu",`,
      `      "url": "dokładny bezpośredni adres URL artykułu ze znalezionych wyników wyszukiwania",`,
      `      "sourceName": "nazwa portalu / wydawcy / producenta",`,
      `      "publishedAt": "YYYY-MM-DD lub puste jeśli nieznane",`,
      `      "snippet": "2-3 zdania konkretnego streszczenia faktów (liczby, nazwa produktu/urządzenia/badania)",`,
      `      "topicHint": "trychologia | head-spa | dermatologia-skory-glowy | sprzet-i-kamery | produkty-naturalne | badania",`,
      `      "language": "pl | ja | en | inny"`,
      `    }`,
      `  ]`,
      `}`,
      "Podaj 4–6 najlepszych, konkretnych, realnie istniejących wyników. Nie zmyślaj linków.",
    ].join("\n");

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.2,
        },
      });

      const rawText = response.text ?? "";
      const groundingChunks = (
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []
      )
        .map((c) => (c as { web?: GroundingChunkWeb }).web)
        .filter((w): w is GroundingChunkWeb => Boolean(w?.uri));

      // Resolve grounding redirect URLs in parallel so we have clean direct publisher links
      const resolvedChunks = await mapWithConcurrency(
        groundingChunks.slice(0, 12),
        4,
        async (chunk) => {
          const resolved = chunk.uri ? await resolveRedirectUrl(chunk.uri) : "";
          return {
            uri: resolved || chunk.uri || "",
            title: chunk.title || "",
          };
        }
      );

      let parsedItems: z.infer<typeof GroundedItemSchema>[] = [];
      try {
        const extracted = extractJsonFromText(rawText);
        const parsed = JSON.parse(extracted);
        const normalized = Array.isArray(parsed) ? { items: parsed } : parsed;
        parsedItems = GroundedListSchema.parse(normalized).items;
      } catch {
        // Fallback: harvest grounded web chunks directly if model returned prose instead of strict JSON
        for (const chunk of resolvedChunks) {
          if (!chunk.uri || !chunk.title) continue;
          parsedItems.push({
            title: chunk.title,
            url: chunk.uri,
            sourceName: safeHostname(chunk.uri),
            snippet: rawText.slice(0, 260),
          });
        }
      }

      for (const item of parsedItems) {
        let finalUrl = item.url;
        // If URL is missing or looks like a grounding redirect, resolve or match from chunks
        if (!finalUrl && resolvedChunks.length > 0) {
          const match = resolvedChunks.find((c) =>
            c.title.toLowerCase().includes(item.title.slice(0, 18).toLowerCase())
          );
          finalUrl = match?.uri;
        }
        if (finalUrl && finalUrl.includes("vertexaisearch.cloud.google.com")) {
          finalUrl = await resolveRedirectUrl(finalUrl);
        }
        if (!finalUrl || !finalUrl.startsWith("http")) continue;

        const hash = crypto
          .createHash("sha1")
          .update(`gs|${market}|${finalUrl}`)
          .digest("hex")
          .slice(0, 10);

        candidates.push({
          id: `gs-${market.slice(0, 2)}-${hash}`,
          market,
          title: item.title.trim(),
          url: finalUrl,
          sourceName: item.sourceName?.trim() || safeHostname(finalUrl),
          publishedAt: item.publishedAt || undefined,
          snippet: item.snippet?.trim(),
          topicHint: item.topicHint,
          collector: "gemini-search",
          originalLanguage: item.language || marketCfg.googleNews.hl,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
        const shortNote = `Gemini Search (${marketCfg.label}): pominięto (limit API 429 dla Google Search Grounding w bieżącym planie — dane pobrano z RSS, Google News i PubMed).`;
        warnings.push(shortNote);
        logger.warn(shortNote);
        break;
      }
      const warnText = `Gemini Search (${marketCfg.label} #${i + 1}) błąd: ${msg}`;
      warnings.push(warnText);
      logger.warn(warnText);
    }
  }

  logger.info(
    `[Gemini Search/${marketCfg.label}] Zebrano ${candidates.length} kandydatów z live wyszukiwania.`
  );
  return { candidates, warnings };
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Źródło internetowe";
  }
}
