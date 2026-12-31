import crypto from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { MarketSourceConfig, SourcesConfig } from "../config.js";
import { Category, Market, RawNewsCandidate } from "../types.js";
import { fetchText, mapWithConcurrency } from "../utils/http.js";
import { logger } from "../utils/logger.js";
import { stripHtml } from "../utils/text.js";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: true,
  trimValues: true,
});

// Global pacing queue for news.google.com so parallel markets (PL/JP/World)
// never burst 12+ simultaneous requests from a single OVH IP and trigger HTTP 429.
let gnewsQueueTail: Promise<void> = Promise.resolve();
let lastGnewsRequestAt = 0;
const GNEWS_MIN_GAP_MS = 550;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireGnewsSlot(): Promise<void> {
  const prev = gnewsQueueTail;
  let release!: () => void;
  gnewsQueueTail = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  const elapsed = Date.now() - lastGnewsRequestAt;
  if (elapsed < GNEWS_MIN_GAP_MS) {
    await sleep(GNEWS_MIN_GAP_MS - elapsed);
  }
  lastGnewsRequestAt = Date.now();
  release();
}

async function fetchFeedWithRetry(url: string, isGoogleNews: boolean) {
  const retryDelays = [3_000, 8_000];
  let lastRes = null as Awaited<ReturnType<typeof fetchText>> | null;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    if (isGoogleNews) {
      await acquireGnewsSlot();
    }
    const res = await fetchText(url, { timeoutMs: 14_000 });
    lastRes = res;
    if ((res.status === 429 || res.status === 503) && attempt < retryDelays.length) {
      await sleep(retryDelays[attempt]);
      continue;
    }
    return res;
  }

  return lastRes!;
}

interface ParsedEntry {
  title: string;
  link: string;
  pubDate?: string;
  description?: string;
  sourceName?: string;
  imageUrl?: string;
}

function asRecordArray(val: unknown): Record<string, unknown>[] {
  if (!val) return [];
  const list = Array.isArray(val) ? val : [val];
  return list.filter(
    (entry): entry is Record<string, unknown> =>
      typeof entry === "object" && entry !== null
  );
}

function asUnknownArray(val: unknown): unknown[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function textValue(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object" && "#text" in val) {
    return String((val as Record<string, unknown>)["#text"] ?? "");
  }
  return "";
}

function extractImageFromItem(item: Record<string, unknown>): string | undefined {
  for (const m of asRecordArray(item["media:content"])) {
    const url = m["@_url"];
    if (typeof url === "string" && url.startsWith("http")) return url;
  }

  for (const m of asRecordArray(item["media:thumbnail"])) {
    const url = m["@_url"];
    if (typeof url === "string" && url.startsWith("http")) return url;
  }

  for (const e of asRecordArray(item["enclosure"])) {
    const url = e["@_url"];
    const type = String(e["@_type"] ?? "");
    if (typeof url === "string" && url.startsWith("http") && (!type || type.startsWith("image/"))) {
      return url;
    }
  }

  const descRaw = textValue(item["description"]) || textValue(item["content:encoded"]);
  const imgMatch = descRaw.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch?.[1]) {
    return imgMatch[1];
  }

  return undefined;
}

export function parseFeedXml(xml: string, fallbackSource: string): ParsedEntry[] {
  let doc: Record<string, unknown>;
  try {
    doc = xmlParser.parse(xml) as Record<string, unknown>;
  } catch {
    return [];
  }

  const entries: ParsedEntry[] = [];

  // RSS 2.0: rss.channel.item
  const rssChannel = (doc.rss as Record<string, unknown> | undefined)?.channel as
    | Record<string, unknown>
    | undefined;
  if (rssChannel) {
    const channelTitle = textValue(rssChannel.title) || fallbackSource;
    for (const rawItem of asRecordArray(rssChannel.item)) {
      const title = stripHtml(textValue(rawItem.title));
      const link = textValue(rawItem.link).trim();
      if (!title || !link) continue;
      const sourceObj = rawItem.source as Record<string, unknown> | string | undefined;
      const sourceName =
        (typeof sourceObj === "string" ? sourceObj : textValue(sourceObj)) ||
        channelTitle;
      entries.push({
        title,
        link,
        pubDate: textValue(rawItem.pubDate) || textValue(rawItem["dc:date"]) || undefined,
        description: stripHtml(
          textValue(rawItem.description) || textValue(rawItem["content:encoded"])
        ).slice(0, 500),
        sourceName: sourceName.trim(),
        imageUrl: extractImageFromItem(rawItem),
      });
    }
    return entries;
  }

  // RSS 1.0 / RDF (used e.g. by PR TIMES Japan)
  const rdfRoot = doc["rdf:RDF"] as Record<string, unknown> | undefined;
  if (rdfRoot) {
    for (const rawItem of asRecordArray(rdfRoot.item)) {
      const title = stripHtml(textValue(rawItem.title));
      const link = textValue(rawItem.link).trim();
      if (!title || !link) continue;
      entries.push({
        title,
        link,
        pubDate: textValue(rawItem["dc:date"]) || textValue(rawItem.pubDate) || undefined,
        description: stripHtml(textValue(rawItem.description)).slice(0, 500),
        sourceName: fallbackSource,
        imageUrl: extractImageFromItem(rawItem),
      });
    }
    return entries;
  }

  // Atom: feed.entry
  const atomFeed = doc.feed as Record<string, unknown> | undefined;
  if (atomFeed) {
    const feedTitle = textValue(atomFeed.title) || fallbackSource;
    for (const rawEntry of asRecordArray(atomFeed.entry)) {
      const title = stripHtml(textValue(rawEntry.title));
      let link = "";
      for (const l of asUnknownArray(rawEntry.link)) {
        if (typeof l === "string") {
          link = l;
          break;
        }
        if (l && typeof l === "object") {
          const rec = l as Record<string, unknown>;
          const href = rec["@_href"];
          const rel = rec["@_rel"];
          if (typeof href === "string" && (!rel || rel === "alternate")) {
            link = href;
            break;
          }
        }
      }
      if (!title || !link) continue;
      entries.push({
        title,
        link: link.trim(),
        pubDate: textValue(rawEntry.published) || textValue(rawEntry.updated) || undefined,
        description: stripHtml(
          textValue(rawEntry.summary) || textValue(rawEntry.content)
        ).slice(0, 500),
        sourceName: feedTitle,
        imageUrl: extractImageFromItem(rawEntry),
      });
    }
  }

  return entries;
}

function isWithinLookback(dateStr: string | undefined, lookbackDays: number): boolean {
  if (!dateStr) return true; // Keep if feed didn't provide a parseable date
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return true;
  const ageMs = Date.now() - parsed.getTime();
  // Allow slight future skew (timezone differences) up to 24h
  if (ageMs < -86_400_000) return true;
  return ageMs <= lookbackDays * 86_400_000;
}

function passesKeywordFilter(
  title: string,
  description: string | undefined,
  keywords: SourcesConfig["relevanceKeywords"]
): boolean {
  const haystack = `${title} ${description ?? ""}`.toLowerCase();
  const hasInclude = keywords.include.some((kw) => haystack.includes(kw.toLowerCase()));
  if (!hasInclude) return false;
  return true;
}

function makeCandidateId(market: Market, url: string, title: string): string {
  const hash = crypto
    .createHash("sha1")
    .update(`${market}|${url}|${title}`)
    .digest("hex")
    .slice(0, 10);
  return `${market.slice(0, 2)}-${hash}`;
}

function buildGoogleNewsRssUrl(
  query: string,
  hl: string,
  gl: string,
  ceid: string,
  lookbackDays: number
): string {
  const whenQuery = `${query} when:${Math.max(1, lookbackDays)}d`;
  const params = new URLSearchParams({
    q: whenQuery,
    hl,
    gl,
    ceid,
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}

export async function collectRssForMarket(
  market: Market,
  marketCfg: MarketSourceConfig,
  keywords: SourcesConfig["relevanceKeywords"],
  lookbackDays: number
): Promise<{ candidates: RawNewsCandidate[]; warnings: string[] }> {
  const warnings: string[] = [];
  const tasks: Array<{
    name: string;
    url: string;
    topicHint: Category;
    collector: "google-news-rss" | "rss";
    filterByKeywords: boolean;
    lang: string;
  }> = [];

  for (const q of marketCfg.googleNews.queries) {
    tasks.push({
      name: `Google News (${marketCfg.label} · ${q.topicHint})`,
      url: buildGoogleNewsRssUrl(
        q.query,
        marketCfg.googleNews.hl,
        marketCfg.googleNews.gl,
        marketCfg.googleNews.ceid,
        lookbackDays
      ),
      topicHint: q.topicHint,
      collector: "google-news-rss",
      filterByKeywords: false,
      lang: marketCfg.googleNews.hl,
    });
  }

  for (const feed of marketCfg.rssFeeds) {
    tasks.push({
      name: feed.name,
      url: feed.url,
      topicHint: feed.topicHint,
      collector: "rss",
      filterByKeywords: feed.filterByKeywords,
      lang: marketCfg.googleNews.hl,
    });
  }

  const allLists = await mapWithConcurrency(tasks, 3, async (task) => {
    try {
      const isGnews = task.collector === "google-news-rss";
      let res = await fetchFeedWithRetry(task.url, isGnews);

      // If a direct RSS feed blocks datacenter IPs (HTTP 403/404), fall back cleanly to Google News site: query
      if (!res.ok && !isGnews && (res.status === 403 || res.status === 404)) {
        try {
          const host = new URL(task.url).hostname.replace(/^www\./, "");
          const fallbackUrl = buildGoogleNewsRssUrl(
            `site:${host}`,
            marketCfg.googleNews.hl,
            marketCfg.googleNews.gl,
            marketCfg.googleNews.ceid,
            Math.max(lookbackDays, 14)
          );
          const fbRes = await fetchFeedWithRetry(fallbackUrl, true);
          if (fbRes.ok) {
            logger.info(
              `[RSS/${marketCfg.label}] ${task.name} zwrócił HTTP ${res.status} — pobrano przez fallback Google News (site:${host}).`
            );
            res = fbRes;
          }
        } catch {
          // Keep original error handling below
        }
      }

      if (!res.ok) {
        warnings.push(`RSS ${task.name} zwrócił HTTP ${res.status}`);
        return [] as RawNewsCandidate[];
      }
      const parsed = parseFeedXml(res.text, task.name);
      const filtered = parsed.filter((entry) => {
        if (!isWithinLookback(entry.pubDate, lookbackDays)) return false;
        if (
          task.filterByKeywords &&
          !passesKeywordFilter(entry.title, entry.description, keywords)
        ) {
          return false;
        }
        return true;
      });

      // Cap per-query to avoid drowning out other topics
      return filtered.slice(0, 10).map((entry): RawNewsCandidate => {
        // Google News titles often end with " - Publisher Name"; clean slightly
        let cleanTitle = entry.title;
        if (
          task.collector === "google-news-rss" &&
          entry.sourceName &&
          cleanTitle.endsWith(` - ${entry.sourceName}`)
        ) {
          cleanTitle = cleanTitle.slice(0, -(` - ${entry.sourceName}`.length)).trim();
        }
        return {
          id: makeCandidateId(market, entry.link, cleanTitle),
          market,
          title: cleanTitle,
          url: entry.link,
          sourceName: entry.sourceName || task.name,
          publishedAt: entry.pubDate,
          snippet: entry.description,
          imageUrl: entry.imageUrl,
          topicHint: task.topicHint,
          collector: task.collector,
          originalLanguage: task.lang,
        };
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      warnings.push(`RSS ${task.name} niedostępny: ${message}`);
      return [] as RawNewsCandidate[];
    }
  });

  const candidates = allLists.flat();
  logger.info(
    `[RSS/${marketCfg.label}] Zebrano ${candidates.length} kandydatów z ${tasks.length} kanałów.`
  );
  return { candidates, warnings };
}
