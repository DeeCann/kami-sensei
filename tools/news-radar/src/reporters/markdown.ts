import fs from "node:fs";
import path from "node:path";
import { ALL_MARKETS } from "../config.js";
import {
  CATEGORY_META,
  CuratedNewsItem,
  DailyReport,
  MARKET_META,
} from "../types.js";
import { formatReadableDate } from "../utils/text.js";

function renderItemMarkdown(item: CuratedNewsItem, index: number): string {
  const cat = CATEGORY_META[item.category];
  const lines: string[] = [];

  lines.push(`### ${index + 1}. ${item.titlePl}`);
  lines.push("");
  lines.push(
    `- **Kategoria:** ${cat.emoji} ${cat.label} | **Ocena:** ${item.relevanceScore}/10 | **Czas czytania wideo:** ~${item.videoEstimatedSeconds} s (${item.videoWordCount} słów)`
  );
  lines.push(
    `- **Źródło:** [${item.sourceName}](${item.sourceUrl}) · język oryginału: \`${item.originalLanguage.toUpperCase()}\` · data: ${formatReadableDate(item.publishedAt)}`
  );

  if (item.image) {
    const kb = Math.round(item.image.bytes / 1024);
    lines.push(
      `- **Grafika (pobrana lokalnie):** [\`./${item.image.relativePath}\`](./${item.image.relativePath}) (${kb} KB) · [oryginał](${item.image.originalUrl})`
    );
    lines.push("");
    lines.push(`![${item.titlePl.replace(/[\[\]]/g, "")}](./${item.image.relativePath})`);
  } else if (item.imageUrlHint) {
    lines.push(`- **Grafika (link ze źródła):** [Zobacz grafikę](${item.imageUrlHint})`);
  } else {
    lines.push(`- **Grafika:** _brak dostępnej grafiki w źródle_`);
  }

  lines.push("");
  lines.push(`**Esencja:** ${item.keyTakeawayPl}`);
  lines.push("");
  lines.push(`#### 🎬 Skrypt wideo (20–30 s)`);
  lines.push("");
  lines.push(`> ${item.videoScriptPl}`);
  lines.push("");
  lines.push(`#### 📱 Post LinkedIn / Instagram`);
  lines.push("");
  lines.push(item.socialPostPl);
  if (item.hashtags.length > 0) {
    lines.push("");
    lines.push(item.hashtags.join(" "));
  }
  lines.push("");
  lines.push("---");
  lines.push("");

  return lines.join("\n");
}

export function renderMarkdownReport(report: DailyReport): string {
  const totalSelected =
    report.markets.poland.length +
    report.markets.japan.length +
    report.markets.world.length;
  const durationSec = Math.round(report.durationMs / 1000);

  const lines: string[] = [];
  lines.push(`# Kami Sensei · Dzienny Radar Newsów (${report.date})`);
  lines.push("");
  lines.push(
    `> Trychologia · Head Spa · Dermatologia skóry głowy · Sprzęt i kamery · Naturalna pielęgnacja`
  );
  lines.push("");
  lines.push(
    `**Wygenerowano:** ${new Date(report.generatedAt).toLocaleString("pl-PL")} | **Łącznie newsów:** ${totalSelected} | **Czas skanowania:** ${durationSec} s | **Model:** \`${report.model}\`${report.mode === "demo" ? " | **TRYB DEMO**" : ""}`
  );
  lines.push("");

  // Summary table
  lines.push("| Rynek | Zebrane kandydaty | Po deduplikacji | Wybrane newsy | Pobrane grafiki |");
  lines.push("| :--- | :---: | :---: | :---: | :---: |");
  for (const s of report.stats) {
    const meta = MARKET_META[s.market];
    lines.push(
      `| ${meta.flag} **${meta.label}** | ${s.collected} | ${s.afterDedup} | **${s.selected}** | ${s.withImages} |`
    );
  }
  lines.push("");

  // Quick TOC
  lines.push("## Spis treści");
  for (const market of ALL_MARKETS) {
    const meta = MARKET_META[market];
    const items = report.markets[market];
    lines.push(`- [${meta.flag} ${meta.label} (${items.length})](#${market})`);
  }
  lines.push("");

  // Sections per market
  for (const market of ALL_MARKETS) {
    const meta = MARKET_META[market];
    const items = report.markets[market];
    lines.push(`<a id="${market}"></a>`);
    lines.push(`## ${meta.flag} ${meta.label}`);
    lines.push(`_${meta.subtitle}_`);
    lines.push("");

    if (items.length === 0) {
      lines.push("_Brak nowych, spełniających kryteria publikacji w tym okresie._");
      lines.push("");
      continue;
    }

    items.forEach((item, idx) => {
      lines.push(renderItemMarkdown(item, idx));
    });
  }

  if (report.warnings.length > 0) {
    lines.push("## ⚠️ Ostrzeżenia techniczne z tego uruchomienia");
    lines.push("");
    for (const w of report.warnings) {
      lines.push(`- ${w}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function writeMarkdownReport(report: DailyReport, reportDirAbs: string): string {
  fs.mkdirSync(reportDirAbs, { recursive: true });
  const filePath = path.join(reportDirAbs, "report.md");
  fs.writeFileSync(filePath, renderMarkdownReport(report), "utf-8");
  return filePath;
}
