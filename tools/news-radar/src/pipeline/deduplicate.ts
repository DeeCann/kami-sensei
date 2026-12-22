import fs from "node:fs";
import path from "node:path";
import { DailyReport, Market, RawNewsCandidate } from "../types.js";
import { logger } from "../utils/logger.js";
import { canonicalizeUrl, normalizeTitle } from "../utils/text.js";

export interface SeenEntry {
  urls: string[];
  normalizedTitle: string;
  titlePl?: string;
  keyTakeawayPl?: string;
  market?: Market;
  firstSeenAt: string;
}

export interface RecentTopicSummary {
  date: string;
  titlePl: string;
  originalTitle: string;
  keyTakeawayPl: string;
}

interface SeenStoreV1 {
  version: 1;
  entries: Array<{
    url?: string;
    urls?: string[];
    normalizedTitle?: string;
    titlePl?: string;
    keyTakeawayPl?: string;
    market?: Market;
    firstSeenAt: string;
  }>;
}

interface SeenStoreV2 {
  version: 2;
  entries: SeenEntry[];
}

const MAX_HISTORY_DAYS = 45;
const LATIN_JACCARD_THRESHOLD = 0.58;
const CJK_DICE_THRESHOLD = 0.62;

const STOPWORDS = new Set([
  // Polish
  "w", "i", "z", "na", "do", "o", "ze", "za", "od", "po", "dla", "jak", "czy", "sie", "się",
  "jest", "to", "co", "oraz", "przez", "nad", "pod", "przy", "bez", "już", "juz", "nowy", "nowa", "nowe",
  // English
  "the", "a", "an", "in", "on", "of", "to", "for", "with", "and", "or", "by", "at", "from",
  "as", "is", "are", "be", "can", "how", "new", "study", "trial", "insights",
]);

function hasCjkCharacters(text: string): boolean {
  return /[\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(text);
}

function tokenizeLatin(normTitle: string): Set<string> {
  const words = normTitle
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return new Set(words);
}

function buildCharTrigrams(normTitle: string): Set<string> {
  const compact = normTitle.replace(/\s+/g, "");
  const grams = new Set<string>();
  if (compact.length < 3) {
    if (compact) grams.add(compact);
    return grams;
  }
  for (let i = 0; i <= compact.length - 3; i++) {
    grams.add(compact.slice(i, i + 3));
  }
  return grams;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function diceSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  return (2 * intersection) / (a.size + b.size);
}

/**
 * Computes fuzzy similarity between two normalized titles (supports Polish/English word tokens
 * and Japanese/CJK character 3-grams, handling compound-word splits like "shipwide" vs "ship wide").
 */
export function areTitlesSimilar(normA: string, normB: string): boolean {
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  // Compact equality catches spacing/punctuation-only differences ("shipwide" vs "ship wide")
  const compactA = normA.replace(/\s+/g, "");
  const compactB = normB.replace(/\s+/g, "");
  if (compactA.length >= 16 && compactA === compactB) return true;

  // CJK / Japanese titles: use character 3-gram Dice similarity
  if (hasCjkCharacters(normA) || hasCjkCharacters(normB)) {
    if (compactA.length < 8 || compactB.length < 8) return false;
    return diceSimilarity(buildCharTrigrams(normA), buildCharTrigrams(normB)) >= CJK_DICE_THRESHOLD;
  }

  // Latin / Polish / English titles: word token Jaccard OR character 3-gram Dice for near-identical reprints
  const tokensA = tokenizeLatin(normA);
  const tokensB = tokenizeLatin(normB);
  if (tokensA.size >= 3 && tokensB.size >= 3) {
    if (jaccardSimilarity(tokensA, tokensB) >= LATIN_JACCARD_THRESHOLD) {
      return true;
    }
  }
  if (compactA.length >= 24 && compactB.length >= 24) {
    if (diceSimilarity(buildCharTrigrams(normA), buildCharTrigrams(normB)) >= 0.78) {
      return true;
    }
  }

  return false;
}

export class SeenHistory {
  private readonly filePath: string;
  private entries: SeenEntry[] = [];
  private urlSet = new Set<string>();
  private titleList: string[] = [];
  private titleSet = new Set<string>();

  constructor(dataDirAbs: string) {
    this.filePath = path.join(dataDirAbs, "seen.json");
    this.load();
  }

  private indexEntry(entry: SeenEntry) {
    for (const u of entry.urls) {
      if (u) this.urlSet.add(u);
    }
    if (entry.normalizedTitle && !this.titleSet.has(entry.normalizedTitle)) {
      this.titleSet.add(entry.normalizedTitle);
      this.titleList.push(entry.normalizedTitle);
    }
  }

  private load() {
    if (!fs.existsSync(this.filePath)) return;
    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as SeenStoreV1 | SeenStoreV2;
      const cutoff = Date.now() - MAX_HISTORY_DAYS * 86_400_000;

      for (const e of parsed.entries ?? []) {
        const t = new Date(e.firstSeenAt).getTime();
        if (!Number.isNaN(t) && t < cutoff) continue;

        const rawUrls =
          "urls" in e && Array.isArray(e.urls)
            ? e.urls
            : "url" in e && typeof e.url === "string"
              ? [e.url]
              : [];
        const cleanUrls = Array.from(
          new Set(rawUrls.map((u) => canonicalizeUrl(u)).filter(Boolean))
        );
        const normTitle = e.normalizedTitle ? normalizeTitle(e.normalizedTitle) : "";
        if (cleanUrls.length === 0 && !normTitle) continue;

        const migrated: SeenEntry = {
          urls: cleanUrls,
          normalizedTitle: normTitle,
          titlePl: e.titlePl,
          keyTakeawayPl: e.keyTakeawayPl,
          market: e.market,
          firstSeenAt: e.firstSeenAt,
        };
        this.entries.push(migrated);
        this.indexEntry(migrated);
      }
    } catch {
      this.entries = [];
    }
  }

  /**
   * Backfills seen.json from recent reports/YYYY-MM-DD/report.json files (e.g., if seen.json
   * was missing or created after a previous --ignore-history run).
   */
  backfillFromReports(reportsDirAbs: string, maxDays = 14): number {
    if (!fs.existsSync(reportsDirAbs)) return 0;
    const cutoff = Date.now() - maxDays * 86_400_000;
    let added = 0;

    let dirs: string[] = [];
    try {
      dirs = fs
        .readdirSync(reportsDirAbs)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort();
    } catch {
      return 0;
    }

    for (const dateDir of dirs) {
      const dirTime = new Date(`${dateDir}T12:00:00Z`).getTime();
      if (!Number.isNaN(dirTime) && dirTime < cutoff) continue;

      const reportJsonPath = path.join(reportsDirAbs, dateDir, "report.json");
      if (!fs.existsSync(reportJsonPath)) continue;

      try {
        const report = JSON.parse(fs.readFileSync(reportJsonPath, "utf-8")) as DailyReport;
        if (report.mode === "demo") continue;
        const allItems = [
          ...(report.markets?.poland ?? []),
          ...(report.markets?.japan ?? []),
          ...(report.markets?.world ?? []),
        ];
        added += this.markReported(allItems, report.generatedAt || `${dateDir}T06:00:00Z`);
      } catch {
        // Ignore corrupt report files
      }
    }

    if (added > 0) {
      this.save();
      logger.info(`[Historia] Uzupełniono ${added} wpisów z ostatnich raportów (ostatnie ${maxDays} dni).`);
    }
    return added;
  }

  has(url: string, title: string): boolean {
    const canon = canonicalizeUrl(url);
    if (canon && this.urlSet.has(canon)) return true;

    const normTitle = normalizeTitle(title);
    if (normTitle.length < 10) return false;
    if (this.titleSet.has(normTitle)) return true;

    for (const prevTitle of this.titleList) {
      if (areTitlesSimilar(normTitle, prevTitle)) return true;
    }
    return false;
  }

  /**
   * Returns a compact summary of recently covered stories for a market so Gemini
   * can semantically reject rewrites / reprints of the same story from different portals.
   */
  getRecentTopicMemory(
    market: Market,
    days = 14,
    limit = 30
  ): RecentTopicSummary[] {
    const cutoff = Date.now() - days * 86_400_000;
    return this.entries
      .filter((e) => {
        if (e.market && e.market !== market) return false;
        const t = new Date(e.firstSeenAt).getTime();
        return Number.isNaN(t) || t >= cutoff;
      })
      .sort(
        (a, b) =>
          new Date(b.firstSeenAt).getTime() - new Date(a.firstSeenAt).getTime()
      )
      .slice(0, limit)
      .map((e) => ({
        date: e.firstSeenAt.slice(0, 10),
        titlePl: e.titlePl || e.normalizedTitle,
        originalTitle: e.normalizedTitle,
        keyTakeawayPl: e.keyTakeawayPl || "",
      }))
      .filter((t) => Boolean(t.titlePl));
  }

  markReported(
    items: Array<{
      sourceUrl: string;
      rawUrl?: string;
      originalTitle: string;
      titlePl?: string;
      keyTakeawayPl?: string;
      market?: Market;
    }>,
    timestampIso?: string
  ): number {
    const now = timestampIso ?? new Date().toISOString();
    let addedCount = 0;

    for (const item of items) {
      const urls = Array.from(
        new Set(
          [item.sourceUrl, item.rawUrl]
            .filter((u): u is string => Boolean(u))
            .map((u) => canonicalizeUrl(u))
            .filter(Boolean)
        )
      );
      const normTitle = normalizeTitle(item.originalTitle);

      // Check if an existing entry matches by URL or exact title — if so, merge missing URLs/metadata
      const existing = this.entries.find(
        (e) =>
          urls.some((u) => e.urls.includes(u)) ||
          (normTitle.length > 10 && e.normalizedTitle === normTitle)
      );

      if (existing) {
        let changed = false;
        for (const u of urls) {
          if (!existing.urls.includes(u)) {
            existing.urls.push(u);
            this.urlSet.add(u);
            changed = true;
          }
        }
        if (!existing.titlePl && item.titlePl) {
          existing.titlePl = item.titlePl;
          changed = true;
        }
        if (!existing.keyTakeawayPl && item.keyTakeawayPl) {
          existing.keyTakeawayPl = item.keyTakeawayPl;
          changed = true;
        }
        if (!existing.market && item.market) {
          existing.market = item.market;
          changed = true;
        }
        if (changed) addedCount++;
        continue;
      }

      const entry: SeenEntry = {
        urls,
        normalizedTitle: normTitle,
        titlePl: item.titlePl,
        keyTakeawayPl: item.keyTakeawayPl,
        market: item.market,
        firstSeenAt: now,
      };
      this.entries.push(entry);
      this.indexEntry(entry);
      addedCount++;
    }

    return addedCount;
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const store: SeenStoreV2 = {
      version: 2,
      entries: this.entries,
    };
    fs.writeFileSync(this.filePath, JSON.stringify(store, null, 2), "utf-8");
  }
}

export function deduplicateCandidates(
  candidates: RawNewsCandidate[],
  history: SeenHistory | null
): RawNewsCandidate[] {
  const seenUrls = new Set<string>();
  const seenTitles: string[] = [];
  const unique: RawNewsCandidate[] = [];

  // Prefer gemini-search and direct rss/pubmed over google-news-rss when both have the same story
  const priorityOrder: Record<RawNewsCandidate["collector"], number> = {
    "gemini-search": 1,
    pubmed: 2,
    rss: 3,
    "google-news-rss": 4,
  };

  const sorted = [...candidates].sort(
    (a, b) => priorityOrder[a.collector] - priorityOrder[b.collector]
  );

  for (const c of sorted) {
    const canonUrl = canonicalizeUrl(c.url);
    const normTitle = normalizeTitle(c.title);

    if (!canonUrl || normTitle.length < 6) continue;
    if (seenUrls.has(canonUrl)) continue;
    if (seenTitles.some((prev) => areTitlesSimilar(normTitle, prev))) continue;
    if (history && history.has(canonUrl, c.title)) continue;

    seenUrls.add(canonUrl);
    seenTitles.push(normTitle);
    unique.push(c);
  }

  return unique;
}
