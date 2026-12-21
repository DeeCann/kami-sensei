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

  const allLists = await mapWithConcurrency(tasks, 4, async (task) => {
    try {
      const res = await fetchText(task.url, { timeoutMs: 12_000 });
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
