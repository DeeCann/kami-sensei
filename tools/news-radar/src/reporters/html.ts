import fs from "node:fs";
import path from "node:path";
import { ALL_MARKETS } from "../config.js";
import {
  CATEGORY_META,
  Category,
  CuratedNewsItem,
  DailyReport,
  MARKET_META,
  Market,
} from "../types.js";
import { escapeHtml, formatReadableDate } from "../utils/text.js";

function resolveHtmlImageSrc(
  item: CuratedNewsItem,
  reportDirAbs?: string
): { imgSrc: string; downloadHref: string } {
  if (item.image) {
    if (reportDirAbs) {
      const absImgPath = path.join(reportDirAbs, item.image.relativePath);
      if (fs.existsSync(absImgPath)) {
        try {
          const buf = fs.readFileSync(absImgPath);
          const dataUri = `data:${item.image.mimeType};base64,${buf.toString("base64")}`;
          return { imgSrc: dataUri, downloadHref: dataUri };
        } catch {
          // Fall back to relative path
        }
      }
    }
    const rel = `./${item.image.relativePath}`;
    return { imgSrc: rel, downloadHref: rel };
  }
  const remote = item.imageUrlHint || "";
  return { imgSrc: remote, downloadHref: remote };
}

function renderCardHtml(item: CuratedNewsItem, reportDirAbs?: string): string {
  const cat = CATEGORY_META[item.category];
  const m = MARKET_META[item.market];
  const fullSocial =
    item.hashtags.length > 0
      ? `${item.socialPostPl}\n\n${item.hashtags.join(" ")}`
      : item.socialPostPl;

  const { imgSrc, downloadHref } = resolveHtmlImageSrc(item, reportDirAbs);
  const imgSection = imgSrc
    ? `<figure class="card-media">
        <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.titlePl)}" loading="lazy" />
        <figcaption class="media-bar">
          <span>${item.image ? `📁 ${escapeHtml(item.image.localFileName)} (${Math.round(item.image.bytes / 1024)} KB)` : "🌐 Grafika ze źródła"}</span>
          <a href="${escapeHtml(downloadHref)}" download="${escapeHtml(item.image?.localFileName || "grafika.jpg")}" target="_blank" rel="noopener">Pobierz grafikę ⬇</a>
        </figcaption>
      </figure>`
    : `<div class="card-media-empty">Brak grafiki w artykule źródłowym</div>`;

  const durationClass =
    item.videoEstimatedSeconds >= 18 && item.videoEstimatedSeconds <= 34
      ? "badge-ok"
      : "badge-warn";

  return `<article class="news-card" data-id="${escapeHtml(item.id)}" data-market="${item.market}" data-category="${item.category}" data-search="${escapeHtml(`${item.titlePl} ${item.keyTakeawayPl} ${item.sourceName} ${item.hashtags.join(" ")}`.toLowerCase())}">
    ${imgSection}
    <div class="card-body">
      <div class="card-meta">
        <span class="pill pill-market">${m.flag} ${escapeHtml(m.label)}</span>
        <span class="pill pill-cat" style="--cat-accent: ${cat.accent}">${cat.emoji} ${escapeHtml(cat.label)}</span>
        <span class="pill ${durationClass}" title="Szacowany czas czytania na głos (~140 słów/min)">🎬 ~${item.videoEstimatedSeconds} s (${item.videoWordCount} sł.)</span>
        <label class="done-toggle" title="Oznacz jako wykorzystane">
          <input type="checkbox" class="done-checkbox" data-done-id="${escapeHtml(item.id)}" />
          <span>Użyte</span>
        </label>
      </div>

      <h3 class="card-title">${escapeHtml(item.titlePl)}</h3>
      <p class="card-takeaway">${escapeHtml(item.keyTakeawayPl)}</p>

      <div class="source-row">
        <span class="source-name">Źródło: <strong>${escapeHtml(item.sourceName)}</strong> · ${escapeHtml(item.originalLanguage.toUpperCase())} · ${escapeHtml(formatReadableDate(item.publishedAt))}</span>
        <a class="source-link" href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">Otwórz artykuł ↗</a>
      </div>

      <div class="content-block script-block">
        <div class="block-header">
          <span>🎬 Skrypt wideo (20–30 s)</span>
          <div class="block-actions">
            <button type="button" class="btn btn-ghost" data-teleprompter="${escapeHtml(item.id)}">📺 Teleprompter</button>
            <button type="button" class="btn btn-primary" data-copy-script="${escapeHtml(item.id)}">Kopiuj skrypt</button>
          </div>
        </div>
        <p class="script-text" id="script-${escapeHtml(item.id)}">${escapeHtml(item.videoScriptPl)}</p>
      </div>

      <div class="content-block social-block">
        <div class="block-header">
          <span>📱 Post LinkedIn / Instagram</span>
          <button type="button" class="btn btn-secondary" data-copy-social="${escapeHtml(item.id)}">Kopiuj post</button>
        </div>
        <div class="social-text" id="social-${escapeHtml(item.id)}">${escapeHtml(fullSocial)}</div>
      </div>
    </div>
  </article>`;
}

export function renderHtmlReport(report: DailyReport, reportDirAbs?: string): string {
  const totalCount =
    report.markets.poland.length +
    report.markets.japan.length +
    report.markets.world.length;
  const totalImages = report.stats.reduce((acc, s) => acc + s.withImages, 0);
  const categories = Object.keys(CATEGORY_META) as Category[];

  const marketSectionsHtml = ALL_MARKETS.map((market: Market) => {
    const meta = MARKET_META[market];
    const items = report.markets[market];
    const cardsHtml =
      items.length > 0
        ? `<div class="cards-grid">${items.map((item) => renderCardHtml(item, reportDirAbs)).join("\n")}</div>`
        : `<div class="empty-state">Brak nowych publikacji dla rynku <strong>${escapeHtml(meta.label)}</strong> spełniających kryteria w tym uruchomieniu.</div>`;

    return `<section class="market-section" data-market-section="${market}" id="section-${market}">
      <header class="section-header">
        <div>
          <h2>${meta.flag} ${escapeHtml(meta.label)} <span class="section-count">${items.length}</span></h2>
          <p class="section-subtitle">${escapeHtml(meta.subtitle)}</p>
        </div>
      </header>
      ${cardsHtml}
    </section>`;
  }).join("\n");

  const warningsHtml =
    report.warnings.length > 0
      ? `<details class="warnings-box">
          <summary>⚠️ Ostrzeżenia techniczne (${report.warnings.length})</summary>
          <ul>${report.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>
        </details>`
      : "";

  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <title>Kami Sensei Radar · ${escapeHtml(report.date)}</title>
  <style>
    :root {
      --bg: #f6f3ed;
      --surface: #ffffff;
      --surface-alt: #f0ece3;
      --border: #e3dccf;
      --text: #1c1b18;
      --muted: #5c584f;
      --accent: #2d5a43;
      --accent-soft: #e6f0ea;
      --accent-ink: #ffffff;
      --shadow: 0 4px 20px rgba(28, 27, 24, 0.06);
      --radius: 14px;
    }

    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        --bg: #141513;
        --surface: #1d1f1c;
        --surface-alt: #252824;
        --border: #323630;
        --text: #f0ede6;
        --muted: #a6a298;
        --accent: #5fa881;
        --accent-soft: #1f3329;
        --accent-ink: #0f1712;
        --shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
      }
    }

    :root[data-theme="dark"] {
      --bg: #141513;
      --surface: #1d1f1c;
      --surface-alt: #252824;
      --border: #323630;
      --text: #f0ede6;
      --muted: #a6a298;
      --accent: #5fa881;
      --accent-soft: #1f3329;
      --accent-ink: #0f1712;
      --shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      max-width: 1320px;
      margin: 0 auto;
      padding: 24px 20px 64px;
    }

    .topbar {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 22px 24px;
      box-shadow: var(--shadow);
      margin-bottom: 20px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .brand h1 {
      margin: 0 0 4px;
      font-size: clamp(1.35rem, 2.2vw, 1.8rem);
      letter-spacing: -0.02em;
    }

    .brand p {
      margin: 0;
      color: var(--muted);
      font-size: 0.92rem;
    }

    .demo-banner {
      display: inline-block;
      margin-left: 8px;
      padding: 2px 9px;
      font-size: 0.72rem;
      font-weight: 700;
      border-radius: 999px;
      background: #fef3c7;
      color: #92400e;
      vertical-align: middle;
    }

    .stats-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }

    .stat-chip {
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 13px;
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      min-width: 88px;
    }

    .stat-chip strong {
      font-size: 1.1rem;
      line-height: 1.2;
    }

    .stat-chip span {
      color: var(--muted);
      font-size: 0.75rem;
    }

    .controls {
      position: sticky;
      top: 10px;
      z-index: 20;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px 16px;
      margin-bottom: 26px;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .controls-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .filter-group {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .tab-btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }

    .tab-btn:hover {
      border-color: var(--accent);
    }

    .tab-btn.active {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }

    .search-input {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 999px;
      padding: 7px 14px;
      font-size: 0.88rem;
      min-width: 220px;
      outline: none;
    }

    .search-input:focus {
      border-color: var(--accent);
    }

    .market-section {
      margin-bottom: 42px;
    }

    .section-header {
      margin-bottom: 16px;
      padding-bottom: 10px;
      border-bottom: 2px solid var(--border);
    }

    .section-header h2 {
      margin: 0 0 4px;
      font-size: 1.4rem;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .section-count {
      font-size: 0.82rem;
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 700;
    }

    .section-subtitle {
      margin: 0;
      color: var(--muted);
      font-size: 0.9rem;
    }

    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
      gap: 20px;
    }

    .news-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      transition: opacity 0.2s, transform 0.15s;
    }

    .news-card.is-done {
      opacity: 0.56;
    }

    .news-card.hidden {
      display: none;
    }

    .card-media {
      margin: 0;
      position: relative;
      background: var(--surface-alt);
      border-bottom: 1px solid var(--border);
    }

    .card-media img {
      display: block;
      width: 100%;
      height: 210px;
      object-fit: cover;
    }

    .media-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      font-size: 0.76rem;
      color: var(--muted);
      background: var(--surface-alt);
    }

    .media-bar a {
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
      white-space: nowrap;
    }

    .card-media-empty {
      padding: 14px 16px;
      font-size: 0.8rem;
      color: var(--muted);
      background: var(--surface-alt);
      border-bottom: 1px solid var(--border);
      font-style: italic;
    }

    .card-body {
      padding: 16px 18px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      flex: 1;
    }

    .card-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .pill {
      font-size: 0.74rem;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
    }

    .pill-cat {
      border-color: color-mix(in srgb, var(--cat-accent) 45%, var(--border));
    }

    .badge-ok {
      background: var(--accent-soft);
      color: var(--accent);
      border-color: transparent;
    }

    .badge-warn {
      background: #fef3c7;
      color: #92400e;
      border-color: transparent;
    }

    .done-toggle {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.78rem;
      color: var(--muted);
      cursor: pointer;
      user-select: none;
    }

    .card-title {
      margin: 0;
      font-size: 1.1rem;
      line-height: 1.35;
      letter-spacing: -0.01em;
    }

    .card-takeaway {
      margin: 0;
      font-size: 0.9rem;
      color: var(--muted);
    }

    .source-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 0.8rem;
      color: var(--muted);
      padding-bottom: 6px;
      border-bottom: 1px dashed var(--border);
    }

    .source-link {
      color: var(--accent);
      font-weight: 600;
      text-decoration: none;
    }

    .source-link:hover { text-decoration: underline; }

    .content-block {
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 13px;
    }

    .block-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--muted);
    }

    .block-actions {
      display: flex;
      gap: 6px;
    }

    .script-text {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.55;
      white-space: pre-wrap;
    }

    .social-text {
      font-size: 0.86rem;
      line-height: 1.5;
      white-space: pre-wrap;
      color: var(--text);
    }

    .btn {
      appearance: none;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.1s, opacity 0.15s;
    }

    .btn:active { transform: scale(0.97); }

    .btn-primary {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }

    .btn-secondary {
      background: var(--surface);
      color: var(--text);
    }

    .btn-ghost {
      background: transparent;
      color: var(--text);
    }

    .empty-state {
      padding: 24px;
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: var(--radius);
      color: var(--muted);
      text-align: center;
    }

    .warnings-box {
      margin-top: 28px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px 16px;
      font-size: 0.84rem;
      color: var(--muted);
    }

    .warnings-box summary {
      cursor: pointer;
      font-weight: 600;
    }

    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: var(--text);
      color: var(--bg);
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
      opacity: 0;
      transform: translateY(8px);
      pointer-events: none;
      transition: opacity 0.2s, transform 0.2s;
      z-index: 100;
    }

    .toast.show {
      opacity: 1;
      transform: translateY(0);
    }

    dialog.teleprompter {
      width: min(92vw, 760px);
      border: 1px solid var(--border);
      border-radius: 18px;
      background: #111312;
      color: #f7f5f0;
      padding: 28px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
    }

    dialog.teleprompter::backdrop {
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(4px);
    }

    .tp-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
      font-size: 0.88rem;
      color: #a6a298;
    }

    .tp-body {
      font-size: clamp(1.45rem, 3vw, 2.05rem);
      line-height: 1.5;
      font-weight: 500;
      margin: 12px 0 24px;
    }

    .tp-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .tp-timer {
      font-variant-numeric: tabular-nums;
      font-size: 1.15rem;
      font-weight: 700;
      color: #6ee7b7;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <div class="brand">
        <h1>
          Kami Sensei · Dzienny Radar Newsów
          ${report.mode === "demo" ? '<span class="demo-banner">TRYB DEMO</span>' : ""}
        </h1>
        <p>Raport z dnia <strong>${escapeHtml(report.date)}</strong> · Trychologia, Head Spa, dermatologia skóry głowy, sprzęt i naturalna pielęgnacja</p>
      </div>
      <div class="stats-row">
        <div class="stat-chip"><strong>🇵🇱 ${report.markets.poland.length}</strong><span>Polska</span></div>
        <div class="stat-chip"><strong>🇯🇵 ${report.markets.japan.length}</strong><span>Japonia</span></div>
        <div class="stat-chip"><strong>🌍 ${report.markets.world.length}</strong><span>Świat</span></div>
        <div class="stat-chip"><strong>🖼️ ${totalImages}/${totalCount}</strong><span>Grafiki</span></div>
        <button type="button" class="tab-btn" id="themeToggle" title="Przełącz motyw jasny/ciemny">🌓 Motyw</button>
      </div>
    </header>

    <nav class="controls" aria-label="Filtry raportu">
      <div class="controls-row">
        <div class="filter-group" id="marketFilters">
          <button type="button" class="tab-btn active" data-market-filter="all">Wszystkie (${totalCount})</button>
          <button type="button" class="tab-btn" data-market-filter="poland">🇵🇱 Polska (${report.markets.poland.length})</button>
          <button type="button" class="tab-btn" data-market-filter="japan">🇯🇵 Japonia (${report.markets.japan.length})</button>
          <button type="button" class="tab-btn" data-market-filter="world">🌍 Świat (${report.markets.world.length})</button>
        </div>
        <input type="search" id="searchBox" class="search-input" placeholder="Szukaj po tytule, marce, źródle…" />
      </div>
      <div class="controls-row">
        <div class="filter-group" id="catFilters">
          <button type="button" class="tab-btn active" data-cat-filter="all">Wszystkie tematy</button>
          ${categories
            .map(
              (c) =>
                `<button type="button" class="tab-btn" data-cat-filter="${c}">${CATEGORY_META[c].emoji} ${escapeHtml(CATEGORY_META[c].label)}</button>`
            )
            .join("")}
        </div>
      </div>
    </nav>

    <main>
      ${marketSectionsHtml}
      ${warningsHtml}
    </main>
  </div>

  <dialog class="teleprompter" id="tpDialog">
    <div class="tp-header">
      <span id="tpTitle">Teleprompter</span>
      <button type="button" class="btn btn-secondary" id="tpClose">Zamknij ✕</button>
    </div>
    <div class="tp-body" id="tpText"></div>
    <div class="tp-footer">
      <span class="tp-timer" id="tpTimer">00:00</span>
      <div class="block-actions">
        <button type="button" class="btn btn-primary" id="tpStart">▶ Start stoper</button>
        <button type="button" class="btn btn-secondary" id="tpReset">↺ Reset</button>
      </div>
    </div>
  </dialog>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script>
    (function () {
      const REPORT_DATE = ${JSON.stringify(report.date)};
      const STORAGE_KEY = "kami-radar-done-" + REPORT_DATE;
      const doneSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));

      let activeMarket = "all";
      let activeCat = "all";
      let searchTerm = "";

      const toastEl = document.getElementById("toast");
      let toastTimer = null;
      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
      }

      async function copyText(text, label) {
        try {
          await navigator.clipboard.writeText(text);
          showToast("Skopiowano: " + label);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          showToast("Skopiowano: " + label);
        }
      }

      // Restore "Użyte" checkboxes
      document.querySelectorAll(".done-checkbox").forEach((cb) => {
        const id = cb.dataset.doneId;
        if (doneSet.has(id)) {
          cb.checked = true;
          cb.closest(".news-card")?.classList.add("is-done");
        }
        cb.addEventListener("change", () => {
          if (cb.checked) doneSet.add(id);
          else doneSet.delete(id);
          cb.closest(".news-card")?.classList.toggle("is-done", cb.checked);
          localStorage.setItem(STORAGE_KEY, JSON.stringify([...doneSet]));
        });
      });

      function applyFilters() {
        document.querySelectorAll(".market-section").forEach((sec) => {
          const m = sec.dataset.marketSection;
          sec.style.display = activeMarket === "all" || activeMarket === m ? "" : "none";
        });

        document.querySelectorAll(".news-card").forEach((card) => {
          const matchMarket = activeMarket === "all" || card.dataset.market === activeMarket;
          const matchCat = activeCat === "all" || card.dataset.category === activeCat;
          const matchSearch = !searchTerm || (card.dataset.search || "").includes(searchTerm);
          card.classList.toggle("hidden", !(matchMarket && matchCat && matchSearch));
        });
      }

      document.getElementById("marketFilters").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-market-filter]");
        if (!btn) return;
        activeMarket = btn.dataset.marketFilter;
        document.querySelectorAll("[data-market-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        applyFilters();
      });

      document.getElementById("catFilters").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cat-filter]");
        if (!btn) return;
        activeCat = btn.dataset.catFilter;
        document.querySelectorAll("[data-cat-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        applyFilters();
      });

      document.getElementById("searchBox").addEventListener("input", (e) => {
        searchTerm = e.target.value.trim().toLowerCase();
        applyFilters();
      });

      // Copy buttons & Teleprompter
      const tpDialog = document.getElementById("tpDialog");
      const tpTitle = document.getElementById("tpTitle");
      const tpText = document.getElementById("tpText");
      const tpTimer = document.getElementById("tpTimer");
      let tpInterval = null;
      let tpSeconds = 0;

      function updateTimer() {
        const m = String(Math.floor(tpSeconds / 60)).padStart(2, "0");
        const s = String(tpSeconds % 60).padStart(2, "0");
        tpTimer.textContent = m + ":" + s;
      }

      function stopTimer() {
        clearInterval(tpInterval);
        tpInterval = null;
      }

      document.addEventListener("click", (e) => {
        const scriptBtn = e.target.closest("[data-copy-script]");
        if (scriptBtn) {
          const id = scriptBtn.dataset.copyScript;
          const el = document.getElementById("script-" + id);
          if (el) copyText(el.textContent.trim(), "skrypt wideo");
          return;
        }
        const socialBtn = e.target.closest("[data-copy-social]");
        if (socialBtn) {
          const id = socialBtn.dataset.copySocial;
          const el = document.getElementById("social-" + id);
          if (el) copyText(el.textContent.trim(), "post LinkedIn / IG");
          return;
        }
        const tpBtn = e.target.closest("[data-teleprompter]");
        if (tpBtn) {
          const id = tpBtn.dataset.teleprompter;
          const card = tpBtn.closest(".news-card");
          const scriptEl = document.getElementById("script-" + id);
          tpTitle.textContent = card?.querySelector(".card-title")?.textContent || "Teleprompter";
          tpText.textContent = scriptEl?.textContent.trim() || "";
          stopTimer();
          tpSeconds = 0;
          updateTimer();
          tpDialog.showModal();
        }
      });

      document.getElementById("tpStart").addEventListener("click", () => {
        if (tpInterval) {
          stopTimer();
          return;
        }
        tpInterval = setInterval(() => {
          tpSeconds++;
          updateTimer();
        }, 1000);
      });

      document.getElementById("tpReset").addEventListener("click", () => {
        stopTimer();
        tpSeconds = 0;
        updateTimer();
      });

      document.getElementById("tpClose").addEventListener("click", () => {
        stopTimer();
        tpDialog.close();
      });

      tpDialog.addEventListener("close", stopTimer);

      // Theme toggle
      const savedTheme = localStorage.getItem("kami-radar-theme");
      if (savedTheme) document.documentElement.dataset.theme = savedTheme;
      document.getElementById("themeToggle").addEventListener("click", () => {
        const current = document.documentElement.dataset.theme;
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        localStorage.setItem("kami-radar-theme", next);
      });
    })();
  </script>
</body>
</html>
`;
}

export function writeHtmlReport(report: DailyReport, reportDirAbs: string): string {
  fs.mkdirSync(reportDirAbs, { recursive: true });
  const filePath = path.join(reportDirAbs, "report.html");
  fs.writeFileSync(filePath, renderHtmlReport(report, reportDirAbs), "utf-8");
  return filePath;
}
