import crypto from "node:crypto";
import { SourcesConfig } from "../config.js";
import { RawNewsCandidate } from "../types.js";
import { fetchText } from "../utils/http.js";
import { logger } from "../utils/logger.js";

interface ESearchResponse {
  esearchresult?: {
    idlist?: string[];
  };
}

interface ESummaryArticle {
  uid: string;
  title?: string;
  pubdate?: string;
  fulljournalname?: string;
  source?: string;
  authors?: Array<{ name: string }>;
}

/**
 * Queries NIH PubMed E-utilities API (free, no key needed) for fresh peer-reviewed
 * studies on trichology, scalp dermatology, alopecia, trichoscopy, and scalp microbiome.
 */
export async function collectPubMed(
  pubmedCfg: SourcesConfig["pubmed"]
): Promise<{ candidates: RawNewsCandidate[]; warnings: string[] }> {
  if (!pubmedCfg.enabled) {
    return { candidates: [], warnings: [] };
  }

  const warnings: string[] = [];
  try {
    const searchParams = new URLSearchParams({
      db: "pubmed",
      retmode: "json",
      sort: "date",
      retmax: String(pubmedCfg.maxResults),
      reldate: String(pubmedCfg.lookbackDays),
      datetype: "pdat",
      term: pubmedCfg.query,
    });

    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams.toString()}`;
    const searchRes = await fetchText(searchUrl, { timeoutMs: 12_000 });
    if (!searchRes.ok) {
      warnings.push(`PubMed esearch HTTP ${searchRes.status}`);
      return { candidates: [], warnings };
    }

    const searchJson = JSON.parse(searchRes.text) as ESearchResponse;
    const ids = searchJson.esearchresult?.idlist ?? [];
    if (ids.length === 0) {
      logger.info("[PubMed] Brak nowych publikacji w zadanym oknie czasowym.");
      return { candidates: [], warnings };
    }

    const summaryParams = new URLSearchParams({
      db: "pubmed",
      retmode: "json",
      id: ids.join(","),
    });
    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams.toString()}`;
    const summaryRes = await fetchText(summaryUrl, { timeoutMs: 12_000 });
    if (!summaryRes.ok) {
      warnings.push(`PubMed esummary HTTP ${summaryRes.status}`);
      return { candidates: [], warnings };
    }

    const summaryJson = JSON.parse(summaryRes.text) as {
      result?: Record<string, ESummaryArticle | string[]>;
    };

    const candidates: RawNewsCandidate[] = [];
    for (const pmid of ids) {
      const article = summaryJson.result?.[pmid] as ESummaryArticle | undefined;
      if (!article || !article.title) continue;

      const cleanTitle = article.title.replace(/\.$/, "").trim();
      const url = `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
      const journal = article.fulljournalname || article.source || "PubMed";
      const firstAuthors = (article.authors ?? [])
        .slice(0, 3)
        .map((a) => a.name)
        .join(", ");

      const hash = crypto
        .createHash("sha1")
        .update(`pubmed|${pmid}`)
        .digest("hex")
        .slice(0, 10);

      candidates.push({
        id: `pm-${hash}`,
        market: "world",
        title: cleanTitle,
        url,
        sourceName: `PubMed · ${journal}`,
        publishedAt: article.pubdate,
        snippet: `Peer-reviewed study published in ${journal}${firstAuthors ? ` (${firstAuthors})` : ""}.`,
        topicHint: "badania",
        collector: "pubmed",
        originalLanguage: "en",
      });
    }

    logger.info(`[PubMed] Zebrano ${candidates.length} świeżych badań naukowych.`);
    return { candidates, warnings };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    warnings.push(`PubMed niedostępny: ${message}`);
    return { candidates: [], warnings };
  }
}
