import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  CuratedItemFromAI,
  CuratedItemFromAISchema,
  CuratedNewsItem,
  MARKET_META,
  Market,
  RawNewsCandidate,
} from "../types.js";
import { logger } from "../utils/logger.js";
import { estimateVideoSeconds, extractJsonFromText } from "../utils/text.js";
import { RecentTopicSummary } from "./deduplicate.js";

const CurationResponseSchema = z.object({
  selected: z.array(CuratedItemFromAISchema).default([]),
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function containsForeignScript(text: string): boolean {
  // Catch Japanese (Hiragana/Katakana/CJK), Korean (Hangul), Devanagari (Hindi), Cyrillic, Arabic, Hebrew, Thai
  return /[\u0400-\u04FF\u0590-\u06FF\u0900-\u097F\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(
    text
  );
}

function itemNeedsPolishTranslation(item: CuratedItemFromAI): boolean {
  return (
    containsForeignScript(item.titlePl) ||
    containsForeignScript(item.keyTakeawayPl) ||
    containsForeignScript(item.videoScriptPl) ||
    containsForeignScript(item.socialPostPl)
  );
}

async function forceTranslateItemsToPolish(
  ai: GoogleGenAI,
  model: string,
  items: CuratedItemFromAI[]
): Promise<CuratedItemFromAI[]> {
  const prompt = [
    "Przetłumacz i zredaguj poniższe elementy JSON na naturalny, profesjonalny JĘZYK POLSKI.",
    "KRYTYCZNA ZASADA: W polach titlePl, keyTakeawayPl, videoScriptPl oraz socialPostPl NIE MOŻE BYĆ ANI JEDNEGO ZNAKU spoza alfabetu łacińskiego/polskiego (zero japońskiego, chińskiego, dewanagari, cyrylicy itp.) ani całych zdań po angielsku!",
    "Zachowaj dokładne wartości candidateId, category, originalLanguage, relevanceScore oraz format JSON.",
    "Skrypt wideo (videoScriptPl) musi mieć 55–68 słów po polsku (ok. 24–29 sekund czytania na głos).",
    "",
    "Zwróć WYŁĄCZNIE poprawny JSON: { \"selected\": [ ... ] }",
    "",
    JSON.stringify({ selected: items }, null, 2),
  ].join("\n");

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction:
        "Jesteś polskim tłumaczem i redaktorem branży trychologicznej / Head Spa. Zawsze odpowiadasz WYŁĄCZNIE po polsku w poprawnym JSON.",
      responseMimeType: "application/json",
      temperature: 0.25,
    },
  });

  const parsed = CurationResponseSchema.parse(
    JSON.parse(extractJsonFromText(response.text ?? ""))
  );
  return parsed.selected;
}

function isTransientError(msg: string): boolean {
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("overloaded") ||
    msg.includes("fetch failed") ||
    msg.includes("ETIMEDOUT")
  );
}

/**
 * Curates, filters, translates (JP/EN -> PL), and generates 20-30s video scripts
 * plus ready-to-publish LinkedIn/Instagram posts for a single market using Gemini.
 * Includes exponential backoff retries and fallback models for transient 503/429 spikes.
 */
export async function curateMarketNews(
  ai: GoogleGenAI,
  model: string,
  market: Market,
  candidates: RawNewsCandidate[],
  maxItems: number,
  fallbackModels: string[] = [],
  recentTopics: RecentTopicSummary[] = []
): Promise<{ items: CuratedNewsItem[]; warnings: string[]; usedModel?: string }> {
  const warnings: string[] = [];
  if (candidates.length === 0) {
    return { items: [], warnings };
  }

  // Send at most 45 highest-signal candidates to keep prompt tight and accurate
  const pool = candidates.slice(0, 45);
  const candidateMap = new Map(pool.map((c) => [c.id, c]));
  const meta = MARKET_META[market];

  const compactCandidates = pool.map((c) => ({
    id: c.id,
    title: c.title,
    source: c.sourceName,
    publishedAt: c.publishedAt ?? "",
    topicHint: c.topicHint ?? "",
    lang: c.originalLanguage ?? "",
    snippet: (c.snippet ?? "").slice(0, 320),
    url: c.url,
  }));

  const systemInstruction = [
    "Jesteś redaktorem naczelnym i ekspertem branżowym ds. trychologii, japońskiego Head Spa oraz pielęgnacji skóry głowy (marka Kami Sensei).",
    "Twoim zadaniem jest selekcja wyłącznie najciekawszych, najbardziej wartościowych newsów i przygotowanie esencjonalnych materiałów po polsku gotowych pod krótkie wideo (20–30 sekund) oraz social media (LinkedIn / Instagram).",
    "",
    "ZAKRES TEMATYCZNY (AKCEPTUJ):",
    "1. Trychologia: leczenie włosów, łysienie, badania naukowe, mikrobiom skóry głowy, nowinki i metody terapii.",
    "2. Head Spa (szczególnie japońskie Head Spa): nowe metody, rytuały, techniki zabiegowe, sprzęt Head Spa (np. myjnie, wodospad, micro-bubble, nano-mist, toushinyoku).",
    "3. Dermatologia Z GWIAZDKĄ: WYŁĄCZNIE dermatologia dotycząca GŁOWY, SKÓRY GŁOWY lub WŁOSÓW (np. łysienie, ŁZS skóry głowy, łuszczyca skóry głowy, trichoskopia, zapalenie mieszków włosowych na głowie).",
    "4. Sprzęt i urządzenia: urządzenia trychologiczne, sprzęt dermatologiczny do skóry głowy, kamery trychologiczne / wideotrychoskopy / mikroskopy AI, lasery/LED na skórę głowy.",
    "5. Nowe naturalne produkty do pielęgnacji włosów i skóry głowy, które można kupić/przetestować (nowe premiery, składniki botaniczne, szampony/wcierki/peelingi/sera).",
    "",
    "KRYTYCZNE REGUŁY ODRZUCANIA:",
    "- BEZWZGLĘDNIE ODRZUĆ dermatologię twarzy, ciała, paznokci, trądzik, zmarszczki, botoks, medycynę estetyczną twarzy, jeśli artykuł nie dotyczy bezpośrednio skóry głowy lub włosów!",
    "- Odrzuć clickbait, plotki celebryckie, ogólne artykuły poradnikowe bez żadnej nowości/badania/produktu/sprzętu.",
    "- Odrzuć duplikaty tego samego wydarzenia w bieżącej paczce (wybierz jedno najlepsze źródło).",
    "- ANTY-DUPLIKAT SEMANTYCZNY (KRYTYCZNE): jeśli w sekcji 'JUŻ OPISANE TEMATY Z OSTATNICH DNI' podano tematy, o których już raportowaliśmy — BEZWZGLĘDNIE ODRZUĆ każdego kandydata opisującego TO SAMO wydarzenie, ten sam lek/badanie (np. ABS-201, VDPHL01), tę samą nagrodę, produkt lub premierę (nawet jeśli pochodzi z zupełnie innego portalu i ma inny tytuł!). Zaakceptuj powiązany temat WYŁĄCZNIE jeśli pojawił się realny nowy rozwój wydarzeń (np. nowa faza badania klinicznego).",
    "- Jeśli po odrzuceniu powtórek i nieistotnych artykułów zostanie 0, 1 lub 2 naprawdę świeże newsy — zwróć dokładnie tyle (albo pustą tablicę []). Nigdy nie powtarzaj starych tematów na siłę!",
    "- NIGDY nie wymyślaj candidateId — korzystaj WYŁĄCZNIE z przekazanej listy kandydatów.",
    "",
    "WYMAGANIA REDAKCYJNE DLA KAŻDEGO WYBRANEGO NEWSA (WYŁĄCZNIE JĘZYK POLSKI):",
    "- titlePl: krótki, konkretny, chwytliwy tytuł WYŁĄCZNIE PO POLSKU (max 95 znaków). ZAWSZE przetłumacz tytuły z japońskiego i angielskiego na polski (zero znaków japońskich w titlePl; nazwy własne marek jak MirrorScope AI czy Toushinyoku można zachować).",
    "- keyTakeawayPl: 1 konkretne zdanie esencji po polsku (co się wydarzyło i dlaczego to ważne dla trychologa / branży). Uważaj na dokładność tłumaczenia nazw własnych (np. Osaka, Tokio).",
    "- videoScriptPl: SKRYPT DO NAGRANIA WIDEO NA 20–30 SEKUND CZYTANIA — CELUJ W 55–68 SŁÓW (ok. 24–29 sekund)! Naturalny język mówiony po polsku, mocny hook w 1. zdaniu, konkretny fakt/liczba/nazwa, bez wstępów typu 'Cześć, dziś opowiem wam...'. Gotowy do przeczytania przed kamerą.",
    "- socialPostPl: gotowy, zwięzły post pod LinkedIn / Instagram (400–750 znaków): mocne pierwsze zdanie, 2–3 krótkie akapity lub wypunktowania z esencją, krótkie pytanie/CTA na końcu. Bez hashtagów w treści (hashtagi daj w osobnym polu).",
    "- hashtags: 4–6 trafnych hashtagów (np. #trychologia #headspa #skoraglowy #wlosy #dermatologia).",
  ].join("\n");

  const marketRule =
    market === "poland"
      ? "RYNEK: POLSKA. Wybieraj wiadomości związane z rynkiem polskim, polskimi markami, badaniami, wydarzeniami lub nowościami dostępnymi w Polsce."
      : market === "japan"
        ? "RYNEK: JAPONIA. Wybieraj wiadomości z rynku japońskiego (japońskie Head Spa, japońscy producenci sprzętu i kosmetyków, badania z Japonii). Wszystko przetłumacz i zredaguj naturalną polszczyzną (możesz zachować oryginalne nazwy marek/technologii, np. Takara Belmont, Toushinyoku)."
        : "RYNEK: ŚWIAT (poza Polską i Japonią). Wybieraj najciekawsze globalne przełomy naukowe, badania PubMed, nowy sprzęt trychologiczny/dermatologiczny i światowe trendy Head Spa / natural haircare. Przetłumacz i zredaguj po polsku.";

  const recentHistoryBlock =
    recentTopics.length > 0
      ? [
          "",
          "JUŻ OPISANE TEMATY Z OSTATNICH 14 DNI (BEZWZGLĘDNIE NIE POWTARZAJ TYCH SAMYCH HISTORII / LEKÓW / PREMIER / BADAŃ):",
          ...recentTopics.map(
            (t) =>
              `- [${t.date}] ${t.titlePl}${t.keyTakeawayPl ? ` — ${t.keyTakeawayPl}` : ""}`
          ),
        ]
      : [];

  const userPrompt = [
    marketRule,
    `Wybierz maksymalnie ${maxItems} najlepszych, NAPRAWDĘ NOWYCH i zróżnicowanych tematycznie newsów z poniższej listy kandydatów (jeśli mniej lub 0 spełnia kryteria nowości, zwróć mniej lub pustą tablicę [] — jakość i świeżość ponad ilość!).`,
    ...recentHistoryBlock,
    "",
    "Zwróć WYŁĄCZNIE poprawny JSON w formacie:",
    `{`,
    `  "selected": [`,
    `    {`,
    `      "candidateId": "dokładne id z listy poniżej",`,
    `      "titlePl": "krótki tytuł po polsku",`,
    `      "category": "trychologia | head-spa | dermatologia-skory-glowy | sprzet-i-kamery | produkty-naturalne | badania",`,
    `      "keyTakeawayPl": "1 zdanie esencji",`,
    `      "videoScriptPl": "50-70 słów gotowych do przeczytania w 20-30 sekund",`,
    `      "socialPostPl": "gotowy krótki post LinkedIn/Instagram bez hashtagów",`,
    `      "hashtags": ["#trychologia", "#headspa", "..."],`,
    `      "originalLanguage": "pl | ja | en | inny",`,
    `      "relevanceScore": 9`,
    `    }`,
    `  ]`,
    `}`,
    "",
    "LISTA KANDYDATÓW (JSON):",
    JSON.stringify(compactCandidates, null, 2),
    "",
    "PRZYPOMNIENIE KOŃCOWE (OBOWIĄZKOWE): Wszystkie wygenerowane pola (titlePl, keyTakeawayPl, videoScriptPl, socialPostPl, hashtags) MUSZĄ być napisane WYŁĄCZNIE PO POLSKU — nawet jeśli 100% kandydatów powyżej jest po japońsku lub angielsku! Zero znaków japońskich w wyniku!",
  ].join("\n");

  const modelsToTry = Array.from(new Set([model, ...fallbackModels]));
  const retryDelaysMs = [4_000, 10_000, 20_000];
  let responseText: string | null = null;
  let usedModel = model;
  let lastErrorMsg = "";

  outer: for (const candidateModel of modelsToTry) {
    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: candidateModel,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            temperature: 0.35,
          },
        });
        responseText = response.text ?? "";
        usedModel = candidateModel;
        break outer;
      } catch (err) {
        lastErrorMsg = err instanceof Error ? err.message : String(err);
        if (isTransientError(lastErrorMsg) && attempt < retryDelaysMs.length) {
          const waitMs = retryDelaysMs[attempt];
          logger.warn(
            `[AI Kuracja/${meta.label}] Chwilowe przeciążenie (${candidateModel}), ponawiam za ${waitMs / 1000} s (próba ${attempt + 2}/${retryDelaysMs.length + 1})...`
          );
          await sleep(waitMs);
          continue;
        }
        // Try next fallback model if available
        if (candidateModel !== modelsToTry[modelsToTry.length - 1]) {
          logger.warn(
            `[AI Kuracja/${meta.label}] Model ${candidateModel} niedostępny, przełączam na model zapasowy...`
          );
        }
        break;
      }
    }
  }

  if (responseText === null) {
    warnings.push(`Błąd kuracji AI dla rynku ${meta.label}: ${lastErrorMsg}`);
    logger.error(`[AI Kuracja/${meta.label}] ${lastErrorMsg}`);
    return { items: [], warnings };
  }

  try {
    const jsonText = extractJsonFromText(responseText);
    const parsed = CurationResponseSchema.parse(JSON.parse(jsonText));

    // Guardrail: lightweight models can occasionally drift into Japanese when all inputs are Japanese.
    // Detect any CJK/Kana characters in Polish output fields and force a dedicated Polish translation pass.
    let selectedItems = parsed.selected;
    const untranslated = selectedItems.filter(itemNeedsPolishTranslation);
    if (untranslated.length > 0) {
      logger.warn(
        `[AI Kuracja/${meta.label}] Wykryto ${untranslated.length} wpisów ze znakami obcego alfabetu — uruchamiam automatyczną korektę na PL...`
      );
      try {
        const translated = await forceTranslateItemsToPolish(ai, usedModel, untranslated);
        const translatedById = new Map(translated.map((t) => [t.candidateId, t]));
        selectedItems = selectedItems.map((orig) => {
          const fixed = translatedById.get(orig.candidateId);
          return fixed && !itemNeedsPolishTranslation(fixed) ? fixed : orig;
        });
      } catch (trErr) {
        const trMsg = trErr instanceof Error ? trErr.message : String(trErr);
        warnings.push(`Korekta tłumaczenia PL (${meta.label}) nie powiodła się: ${trMsg}`);
      }
    }

    const curated: CuratedNewsItem[] = [];
    const usedIds = new Set<string>();

    for (const item of selectedItems) {
      if (usedIds.has(item.candidateId)) continue;
      const sourceCandidate = candidateMap.get(item.candidateId);
      if (!sourceCandidate) continue;
      usedIds.add(item.candidateId);

      const { words, seconds } = estimateVideoSeconds(item.videoScriptPl);
      const cleanHashtags = item.hashtags
        .map((h) => (h.startsWith("#") ? h : `#${h}`))
        .slice(0, 7);

      curated.push({
        id: sourceCandidate.id,
        market,
        category: item.category,
        titlePl: item.titlePl.trim(),
        keyTakeawayPl: item.keyTakeawayPl.trim(),
        videoScriptPl: item.videoScriptPl.trim(),
        videoWordCount: words,
        videoEstimatedSeconds: seconds,
        socialPostPl: item.socialPostPl.trim(),
        hashtags: cleanHashtags,
        sourceName: sourceCandidate.sourceName,
        sourceUrl: sourceCandidate.url,
        rawUrl: sourceCandidate.url,
        originalTitle: sourceCandidate.title,
        originalLanguage:
          item.originalLanguage || sourceCandidate.originalLanguage || "pl",
        publishedAt: sourceCandidate.publishedAt,
        collector: sourceCandidate.collector,
        relevanceScore: item.relevanceScore,
        image: null,
        imageUrlHint: sourceCandidate.imageUrl,
      });

      if (curated.length >= maxItems) break;
    }

    // Sort highest relevance first
    curated.sort((a, b) => b.relevanceScore - a.relevanceScore);
    logger.ok(
      `[AI Kuracja/${meta.label}] Wybrano ${curated.length} newsów z ${pool.length} kandydatów (${usedModel}).`
    );
    return { items: curated, warnings, usedModel };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnings.push(`Błąd parsowania odpowiedzi AI dla rynku ${meta.label}: ${msg}`);
    logger.error(`[AI Kuracja/${meta.label}] ${msg}`);
    return { items: [], warnings };
  }
}
