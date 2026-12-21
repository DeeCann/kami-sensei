import fs from "node:fs";
import path from "node:path";
import { RawNewsCandidate } from "../types.js";
import { canonicalizeUrl, normalizeTitle } from "../utils/text.js";

interface SeenEntry {
  url: string;
  normalizedTitle: string;
  firstSeenAt: string;
}

interface SeenStore {
  version: 1;
  entries: SeenEntry[];
}

const MAX_HISTORY_DAYS = 45;

export class SeenHistory {
  private readonly filePath: string;
  private entries: SeenEntry[] = [];
  private urlSet = new Set<string>();
  private titleSet = new Set<string>();

  constructor(dataDirAbs: string) {
    this.filePath = path.join(dataDirAbs, "seen.json");
    this.load();
  }

  private load() {
    if (!fs.existsSync(this.filePath)) return;
    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as SeenStore;
      const cutoff = Date.now() - MAX_HISTORY_DAYS * 86_400_000;
      this.entries = (parsed.entries ?? []).filter((e) => {
        const t = new Date(e.firstSeenAt).getTime();
        return Number.isNaN(t) || t >= cutoff;
      });
      for (const e of this.entries) {
        this.urlSet.add(e.url);
        if (e.normalizedTitle) this.titleSet.add(e.normalizedTitle);
      }
    } catch {
      this.entries = [];
    }
  }

  has(url: string, title: string): boolean {
    const canon = canonicalizeUrl(url);
    const normTitle = normalizeTitle(title);
    return this.urlSet.has(canon) || (normTitle.length > 15 && this.titleSet.has(normTitle));
  }

  markReported(items: Array<{ sourceUrl: string; originalTitle: string }>) {
    const now = new Date().toISOString();
    for (const item of items) {
      const canon = canonicalizeUrl(item.sourceUrl);
      const normTitle = normalizeTitle(item.originalTitle);
      if (!this.urlSet.has(canon)) {
        this.urlSet.add(canon);
        if (normTitle) this.titleSet.add(normTitle);
        this.entries.push({
          url: canon,
          normalizedTitle: normTitle,
          firstSeenAt: now,
        });
      }
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const store: SeenStore = {
      version: 1,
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
  const seenTitles = new Set<string>();
  const unique: RawNewsCandidate[] = [];

  // Prefer gemini-search and direct rss/pubmed over google-news-rss when both have the same title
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
    if (normTitle.length > 15 && seenTitles.has(normTitle)) continue;
    if (history && history.has(canonUrl, c.title)) continue;

    seenUrls.add(canonUrl);
    seenTitles.add(normTitle);
    unique.push(c);
  }

  return unique;
}
