import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import { CuratedNewsItem, DownloadedImage } from "../types.js";
import {
  DEFAULT_USER_AGENT,
  decodeGoogleNewsUrl,
  fetchText,
  mapWithConcurrency,
} from "../utils/http.js";
import { logger } from "../utils/logger.js";
import { slugify } from "../utils/text.js";

const MIN_IMAGE_BYTES = 3_000; // Skip tiny tracking pixels / favicons
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB safety cap

const BLOCKED_IMAGE_PATTERNS = [
  /news\.google\.com/i,
  /J6_coFbogxhRI9iM864NL_liGXvsQp2AupsKei7z0cNNfDvGUmWUy20nuUhkREQyrpY4bEeIBuc/i, // Google News default logo
  /googleusercontent\.com\/s2\/favicons/i,
  /gstatic\.com\/.*logo/i,
  /favicon/i,
  /no[-_]?image/i,
  /placeholder/i,
  /sprite/i,
  /1x1/i,
  /pixel/i,
  /doubleclick/i,
  /gravatar/i,
  /\.svg(\?|$)/i,
  /^data:/i,
];

function isValidImageCandidate(url: string): boolean {
  if (!url || !url.startsWith("http")) return false;
  return !BLOCKED_IMAGE_PATTERNS.some((re) => re.test(url));
}

function resolveUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.startsWith("data:")) return null;
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

function extractImagesFromJsonLd($: cheerio.CheerioAPI, baseUrl: string): string[] {
  const found: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const text = $(el).text();
    if (!text) return;
    try {
      const data = JSON.parse(text);
      const collect = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        const obj = node as Record<string, unknown>;
        const img = obj.image ?? obj.thumbnailUrl;
        if (typeof img === "string") {
          const resolved = resolveUrl(img, baseUrl);
          if (resolved) found.push(resolved);
        } else if (Array.isArray(img)) {
          for (const entry of img) {
            if (typeof entry === "string") {
              const resolved = resolveUrl(entry, baseUrl);
              if (resolved) found.push(resolved);
            } else if (entry && typeof entry === "object" && "url" in entry) {
              const resolved = resolveUrl(String((entry as { url?: unknown }).url ?? ""), baseUrl);
              if (resolved) found.push(resolved);
            }
          }
        } else if (img && typeof img === "object" && "url" in img) {
          const resolved = resolveUrl(String((img as { url?: unknown }).url ?? ""), baseUrl);
          if (resolved) found.push(resolved);
        }
        if (obj["@graph"]) collect(obj["@graph"]);
      };
      collect(data);
    } catch {
      // Ignore malformed JSON-LD
    }
  });
  return found;
}

export function extractArticleImageCandidates(
  html: string,
  pageUrl: string
): { canonicalUrl?: string; imageUrls: string[] } {
  const $ = cheerio.load(html);
  const candidates: string[] = [];

  const canonical = resolveUrl($('link[rel="canonical"]').attr("href"), pageUrl) ?? undefined;

  const metaSelectors = [
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
    'meta[itemprop="image"]',
  ];

  for (const selector of metaSelectors) {
    $(selector).each((_, el) => {
      const content = $(el).attr("content");
      const resolved = resolveUrl(content, pageUrl);
      if (resolved) candidates.push(resolved);
    });
  }

  const linkImg = resolveUrl($('link[rel="image_src"]').attr("href"), pageUrl);
  if (linkImg) candidates.push(linkImg);

  candidates.push(...extractImagesFromJsonLd($, pageUrl));

  // Fallback to prominent hero images inside article/main
  $("article img, main img, figure img").each((_, el) => {
    const src =
      $(el).attr("src") ||
      $(el).attr("data-src") ||
      $(el).attr("data-lazy-src");
    const width = Number($(el).attr("width") ?? 0);
    if (width > 0 && width < 180) return;
    const resolved = resolveUrl(src, pageUrl);
    if (resolved) candidates.push(resolved);
  });

  // Deduplicate while preserving priority order
  const unique = Array.from(new Set(candidates)).filter(isValidImageCandidate);
  return { canonicalUrl: canonical, imageUrls: unique };
}

function extensionFromMime(mimeType: string, url: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("jpeg") || lower.includes("jpg")) return "jpg";
  if (lower.includes("png")) return "png";
  if (lower.includes("webp")) return "webp";
  if (lower.includes("avif")) return "avif";
  if (lower.includes("gif")) return "gif";

  const extMatch = url.match(/\.(jpe?g|png|webp|avif|gif)(?:[?#]|$)/i);
  if (extMatch) {
    const e = extMatch[1].toLowerCase();
    return e === "jpeg" ? "jpg" : e;
  }
  return "jpg";
}

async function downloadImageFile(
  imageUrl: string,
  destDirAbs: string,
  fileBaseName: string,
  referer: string
): Promise<DownloadedImage | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(imageUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: referer,
      },
    });

    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!contentType.startsWith("image/") || contentType.includes("svg")) {
      return null;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < MIN_IMAGE_BYTES || buf.byteLength > MAX_IMAGE_BYTES) {
      return null;
    }

    const ext = extensionFromMime(contentType, imageUrl);
    const localFileName = `${fileBaseName}.${ext}`;
    fs.mkdirSync(destDirAbs, { recursive: true });
    fs.writeFileSync(path.join(destDirAbs, localFileName), buf);

    return {
      originalUrl: imageUrl,
      localFileName,
      relativePath: `images/${localFileName}`,
      mimeType: contentType,
      bytes: buf.byteLength,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Enriches curated news items with source graphics downloaded into <reportDir>/images/
 * and resolves final canonical URLs when available.
 */
export async function enrichAndDownloadImages(
  items: CuratedNewsItem[],
  reportDirAbs: string,
  downloadEnabled: boolean
): Promise<void> {
  if (items.length === 0) return;

  const imagesDirAbs = path.join(reportDirAbs, "images");
  let downloadedCount = 0;

  await mapWithConcurrency(items, 4, async (item, idx) => {
    // Decode Google News RSS wrapper links to direct publisher URLs first
    if (item.sourceUrl.includes("news.google.com/")) {
      const decoded = await decodeGoogleNewsUrl(item.sourceUrl);
      if (decoded && !decoded.includes("news.google.com/")) {
        item.sourceUrl = decoded;
      }
    }

    const imageCandidates: string[] = [];
    if (item.imageUrlHint && isValidImageCandidate(item.imageUrlHint)) {
      imageCandidates.push(item.imageUrlHint);
    }

    // Fetch article page to discover og:image / hero image and canonical URL
    try {
      const pageRes = await fetchText(item.sourceUrl, { timeoutMs: 10_000 });
      if (pageRes.ok && pageRes.contentType.toLowerCase().includes("html")) {
        // Update redirect wrapper URLs (e.g. vertexaisearch or shortlinks) with real URL
        if (
          pageRes.finalUrl &&
          !pageRes.finalUrl.includes("consent.google.com") &&
          !pageRes.finalUrl.includes("news.google.com")
        ) {
          item.sourceUrl = pageRes.finalUrl;
        }
        const extracted = extractArticleImageCandidates(
          pageRes.text,
          pageRes.finalUrl || item.sourceUrl
        );
        if (
          extracted.canonicalUrl &&
          !extracted.canonicalUrl.includes("news.google.com") &&
          !extracted.canonicalUrl.includes("consent.google.com")
        ) {
          item.sourceUrl = extracted.canonicalUrl;
        }
        for (const u of extracted.imageUrls) {
          if (!imageCandidates.includes(u)) imageCandidates.push(u);
        }
      }
    } catch {
      // Article page blocked or timed out; still try imageUrlHint if present
    }

    if (!downloadEnabled || imageCandidates.length === 0) {
      if (imageCandidates[0]) {
        item.imageUrlHint = imageCandidates[0];
      }
      return;
    }

    const prefix = `${String(idx + 1).padStart(2, "0")}-${item.market.slice(0, 2)}`;
    const baseName = `${prefix}-${slugify(item.titlePl, 40)}`;

    for (const candidateUrl of imageCandidates.slice(0, 4)) {
      const saved = await downloadImageFile(
        candidateUrl,
        imagesDirAbs,
        baseName,
        item.sourceUrl
      );
      if (saved) {
        item.image = saved;
        downloadedCount++;
        return;
      }
    }
  });

  logger.info(
    `[Grafiki] Pobrano ${downloadedCount}/${items.length} grafik do folderu images/.`
  );
}
