import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import cron from "node-cron";
import { collectGeminiSearchForMarket } from "./collectors/geminiSearch.js";
import { collectPubMed } from "./collectors/pubmed.js";
import { collectRssForMarket } from "./collectors/rss.js";
import {
  ALL_MARKETS,
  AppConfig,
  TOOL_ROOT,
  loadConfig,
  loadSources,
} from "./config.js";
import { buildDemoReport } from "./demo.js";
import { curateMarketNews } from "./pipeline/curate.js";
import { SeenHistory, deduplicateCandidates } from "./pipeline/deduplicate.js";
import { syncReportToGoogleDrive } from "./pipeline/gdrive.js";
import { runGdriveOAuthSetup } from "./pipeline/gdriveAuth.js";
import { enrichAndDownloadImages } from "./pipeline/images.js";
import { sendNewsletterEmail } from "./pipeline/newsletter.js";
import { writeHtmlReport } from "./reporters/html.js";
import { writeJsonReport } from "./reporters/json.js";
import { writeMarkdownReport } from "./reporters/markdown.js";
import {
  CuratedNewsItem,
  DailyReport,
  MARKET_META,
  Market,
  MarketStats,
  RawNewsCandidate,
} from "./types.js";
import { logger } from "./utils/logger.js";
import { formatDateISO } from "./utils/text.js";

interface CliOptions {
  command: "run" | "daemon" | "demo" | "check" | "upload" | "email" | "gdrive-auth" | "help";
  markets: Market[];
  maxPerMarket?: number;
  lookbackDays?: number;
  ignoreHistory: boolean;
  downloadImages?: boolean;
  enableGeminiSearch?: boolean;
  skipDrive: boolean;
  skipEmail: boolean;
  targetDate?: string;
  overrideRecipients?: string[];
  runNow: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const args = argv.slice(2);
  let command: CliOptions["command"] = "run";

  if (args[0] && !args[0].startsWith("-")) {
    const cmd = args[0].toLowerCase();
    if (
      cmd === "run" ||
      cmd === "daemon" ||
      cmd === "demo" ||
      cmd === "check" ||
      cmd === "upload" ||
      cmd === "email" ||
      cmd === "gdrive-auth" ||
      cmd === "help"
    ) {
      command = cmd;
    }
  }

  let markets: Market[] = [...ALL_MARKETS];
  let maxPerMarket: number | undefined;
  let lookbackDays: number | undefined;
  let ignoreHistory = false;
  let downloadImages: boolean | undefined;
  let enableGeminiSearch: boolean | undefined;
  let skipDrive = false;
  let skipEmail = false;
  let targetDate: string | undefined;
  let overrideRecipients: string[] | undefined;
  let runNow = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") {
      command = "help";
    } else if (arg === "--ignore-history") {
      ignoreHistory = true;
    } else if (arg === "--no-images") {
      downloadImages = false;
    } else if (arg === "--no-gemini-search") {
      enableGeminiSearch = false;
    } else if (arg === "--no-drive") {
      skipDrive = true;
    } else if (arg === "--no-email") {
      skipEmail = true;
    } else if (arg === "--run-now") {
      runNow = true;
    } else if (arg === "--to" && args[i + 1]) {
      const list = args[++i]
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length > 0) overrideRecipients = list;
    } else if (arg === "--market" && args[i + 1]) {
      const requested = args[++i]
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is Market => s === "poland" || s === "japan" || s === "world");
      if (requested.length > 0) markets = requested;
    } else if (arg === "--max-per-market" && args[i + 1]) {
      const n = Number(args[++i]);
      if (Number.isFinite(n) && n >= 1 && n <= 20) maxPerMarket = Math.floor(n);
    } else if (arg === "--lookback-days" && args[i + 1]) {
      const n = Number(args[++i]);
      if (Number.isFinite(n) && n >= 1 && n <= 30) lookbackDays = Math.floor(n);
    } else if ((command === "upload" || command === "email") && i === 1 && !arg.startsWith("-")) {
      targetDate = arg;
    }
  }

  return {
    command,
    markets,
    maxPerMarket,
    lookbackDays,
    ignoreHistory,
    downloadImages,
    enableGeminiSearch,
    skipDrive,
    skipEmail,
    targetDate,
    overrideRecipients,
    runNow,
  };
}

function printHelp() {
  console.log(`
Kami Sensei · Dzienny Radar Newsów (CLI)
Trychologia · Head Spa · Dermatologia skóry głowy · Sprzęt · Naturalna pielęgnacja

Użycie:
  npm run radar:run [-- opcje]       Uruchom jednorazowe dzienne skanowanie (Polska, Japonia, Świat)
  npm run radar:email [-- YYYY-MM-DD] Wyślij zapisany raport jako newsletter e-mail
  npm run radar:upload [-- YYYY-MM-DD] Wyślij zapisany raport na Google Drive
  npm run radar:demo                 Wygeneruj przykładowy raport podglądowy (bez klucza API)
  npm run radar:daemon [-- --run-now] Uruchom wbudowany harmonogram cron w tle
  npm run radar:check                Sprawdź konfigurację (.env, źródła, klucz Gemini, Drive, SMTP)

Opcje dla "run":
  --market poland,japan,world        Wybierz konkretne rynki (domyślnie wszystkie trzy)
  --max-per-market <N>               Maks. liczba newsów na rynek (domyślnie z .env: 6)
  --lookback-days <N>                Okno czasowe w dniach (domyślnie z .env: 7)
  --ignore-history                   Ignoruj historię przy filtrowaniu (ale zapisz nowe wyniki)
  --no-images                        Nie pobieraj lokalnie grafik ze źródeł
  --no-gemini-search                 Użyj tylko RSS + PubMed (bez Google Search Grounding)
  --no-drive                         Pomiń wysyłkę na Google Drive
  --no-email                         Pomiń wysyłkę newslettera e-mail
  --to a@b.pl,c@d.pl                 Nadpisz odbiorców newslettera dla tego uruchomienia
`);
}

function updateLatestSymlink(reportsDirAbs: string, folderName: string) {
  const latestPath = path.join(reportsDirAbs, "latest");
  try {
    if (fs.existsSync(latestPath) || fs.lstatSync(latestPath).isSymbolicLink()) {
      fs.rmSync(latestPath, { recursive: true, force: true });
    }
  } catch {
    // symlink didn't exist
  }
  try {
    fs.symlinkSync(folderName, latestPath, "dir");
  } catch {
    // Ignore symlink errors on restricted filesystems
  }
}

async function runDailyScan(config: AppConfig, opts: CliOptions): Promise<void> {
  const startedAt = Date.now();
  const today = formatDateISO();

  if (!config.GEMINI_API_KEY) {
    logger.error("Brak klucza GEMINI_API_KEY!");
    console.error(
      [
        "",
        "Aby uruchomić pełne codzienne skanowanie:",
        `1. Skopiuj ${path.join(TOOL_ROOT, ".env.example")} do ${path.join(TOOL_ROOT, ".env")}`,
        "2. Wklej swój klucz z Google AI Studio (https://aistudio.google.com/apikey) w polu GEMINI_API_KEY=...",
        "3. Uruchom ponownie: npm run radar:run",
        "",
        "Chcesz najpierw zobaczyć jak wygląda gotowy raport? Uruchom: npm run radar:demo",
      ].join("\n")
    );
    process.exitCode = 1;
    return;
  }

  const sources = loadSources(config.sourcesPathAbs);
  const ai = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
  const maxPerMarket = opts.maxPerMarket ?? config.MAX_PER_MARKET;
  const lookbackDays = opts.lookbackDays ?? config.LOOKBACK_DAYS;
  const downloadImages = opts.downloadImages ?? config.DOWNLOAD_IMAGES;
  const enableGeminiSearch = opts.enableGeminiSearch ?? config.ENABLE_GEMINI_SEARCH;

  // Always load & backfill persistent history so we ALWAYS save newly reported items
  // (even when --ignore-history is passed to bypass filtering for a manual re-run).
  const history = new SeenHistory(config.dataDirAbs);
  history.backfillFromReports(config.reportsDirAbs, 14);
  const filterHistory = opts.ignoreHistory ? null : history;
  const warnings: string[] = [];

  logger.step(
    `Start skanowania (${today}) · rynki: ${opts.markets.map((m) => MARKET_META[m].label).join(", ")} · model: ${config.GEMINI_MODEL}`
  );

  const rawByMarket: Record<Market, RawNewsCandidate[]> = {
    poland: [],
    japan: [],
    world: [],
  };

  // Phase 1: Collect from RSS, PubMed, and Gemini Google Search Grounding
  logger.step("Etap 1/4: Zbieranie informacji ze źródeł (RSS, Google News, PubMed, Gemini Search)");

  const collectionPromises: Promise<void>[] = [];

  for (const market of opts.markets) {
    const marketCfg = sources.markets[market];

    collectionPromises.push(
      collectRssForMarket(market, marketCfg, sources.relevanceKeywords, lookbackDays).then(
        (res) => {
          rawByMarket[market].push(...res.candidates);
          warnings.push(...res.warnings);
        }
      )
    );

    if (enableGeminiSearch && marketCfg.geminiSearchPrompts.length > 0) {
      collectionPromises.push(
        collectGeminiSearchForMarket(
          ai,
          config.GEMINI_MODEL,
          market,
          marketCfg,
          lookbackDays
        ).then((res) => {
          rawByMarket[market].push(...res.candidates);
          warnings.push(...res.warnings);
        })
      );
    }
  }

  if (opts.markets.includes("world")) {
    collectionPromises.push(
      collectPubMed(sources.pubmed).then((res) => {
        rawByMarket.world.push(...res.candidates);
        warnings.push(...res.warnings);
      })
    );
  }

  await Promise.all(collectionPromises);

  // Phase 2: Deduplicate & Curate per market via Gemini
  logger.step("Etap 2/4: Deduplikacja, filtracja (dermatologia tylko głowy), tłumaczenie JP/EN → PL i pisanie skryptów");

  const curatedByMarket: Record<Market, CuratedNewsItem[]> = {
    poland: [],
    japan: [],
    world: [],
  };
  const stats: MarketStats[] = [];

  // Process Poland & Japan first (priority markets), then World
  for (const market of ALL_MARKETS) {
    const raw = rawByMarket[market];
    const deduped = deduplicateCandidates(raw, filterHistory);
    const filteredOut = raw.length - deduped.length;

    if (!opts.markets.includes(market)) {
      stats.push({
        market,
        collected: 0,
        afterDedup: 0,
        selected: 0,
        withImages: 0,
      });
      continue;
    }

    logger.info(
      `[Deduplikacja/${MARKET_META[market].label}] ${raw.length} → ${deduped.length} nowych kandydatów (odfiltrowano ${filteredOut} powtórek/historycznych).`
    );

    const recentTopics = filterHistory
      ? filterHistory.getRecentTopicMemory(market, 14, 30)
      : [];

    const res = await curateMarketNews(
      ai,
      config.GEMINI_MODEL,
      market,
      deduped,
      maxPerMarket,
      config.GEMINI_FALLBACK_MODELS,
      recentTopics
    );
    curatedByMarket[market] = res.items;
    warnings.push(...res.warnings);

    stats.push({
      market,
      collected: raw.length,
      afterDedup: deduped.length,
      selected: res.items.length,
      withImages: 0,
    });
  }

  // Phase 3: Fetch & download source graphics
  const reportDirAbs = path.join(config.reportsDirAbs, today);
  const allCurated = [
    ...curatedByMarket.poland,
    ...curatedByMarket.japan,
    ...curatedByMarket.world,
  ];

  const existingHtmlPath = path.join(reportDirAbs, "report.html");
  if (allCurated.length === 0 && warnings.some((w) => w.includes("Błąd kuracji AI"))) {
    if (fs.existsSync(existingHtmlPath)) {
      logger.warn(
        "Kuracja AI nie powiodła się (0 newsów) — zachowuję wcześniejszy raport z dzisiaj bez nadpisywania."
      );
      process.exitCode = 1;
      return;
    }
  }

  // Clear stale images from a previous run of the same day before downloading fresh ones
  const imagesDirAbs = path.join(reportDirAbs, "images");
  if (downloadImages && allCurated.length > 0 && fs.existsSync(imagesDirAbs)) {
    fs.rmSync(imagesDirAbs, { recursive: true, force: true });
  }

  logger.step(
    `Etap 3/4: Pozyskiwanie grafik źródłowych (${allCurated.length} newsów, pobieranie: ${downloadImages ? "TAK" : "NIE"})`
  );
  await enrichAndDownloadImages(allCurated, reportDirAbs, downloadImages);

  for (const s of stats) {
    s.withImages = curatedByMarket[s.market].filter((i) => i.image !== null).length;
  }

  // Phase 4: Generate HTML, Markdown, JSON reports & update seen history
  logger.step("Etap 4/4: Generowanie raportów (HTML, Markdown, JSON)");

  const report: DailyReport = {
    date: today,
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    model: config.GEMINI_MODEL,
    mode: "live",
    stats,
    markets: curatedByMarket,
    warnings,
  };

  const htmlPath = writeHtmlReport(report, reportDirAbs);
  const mdPath = writeMarkdownReport(report, reportDirAbs);
  const jsonPath = writeJsonReport(report, reportDirAbs);
  updateLatestSymlink(config.reportsDirAbs, today);

  if (history && allCurated.length > 0) {
    history.markReported(allCurated);
    history.save();
  }

  let driveUrl: string | undefined;
  let driveLocalPath: string | undefined;
  if (
    !opts.skipDrive &&
    config.GDRIVE_UPLOAD_ENABLED &&
    (config.GDRIVE_FOLDER_ID || config.GDRIVE_SYNC_DIR || config.GDRIVE_RCLONE_REMOTE)
  ) {
    logger.step("Etap 5/5: Synchronizacja raportu z Google Drive");
    const driveRes = await syncReportToGoogleDrive(reportDirAbs, today, config);
    driveUrl = driveRes.driveFolderUrl;
    driveLocalPath = driveRes.localSyncPath;
  }

  let emailSentTo: string[] = [];
  if (!opts.skipEmail && config.EMAIL_ENABLED) {
    logger.step("Etap 6/6: Wysyłka newslettera e-mail");
    const emailRes = await sendNewsletterEmail(report, reportDirAbs, config, {
      driveFolderUrl: driveUrl,
      overrideRecipients: opts.overrideRecipients,
    });
    if (emailRes.sent) {
      emailSentTo = emailRes.recipients;
    }
  }

  const totalSec = Math.round(report.durationMs / 1000);
  logger.ok(`Gotowe w ${totalSec} s! Wygenerowano ${allCurated.length} newsów.`);
  console.log("");
  console.log(`  📄 Raport HTML (otwórz w przeglądarce): ${htmlPath}`);
  console.log(`  📝 Raport Markdown:                     ${mdPath}`);
  console.log(`  📦 Dane JSON:                           ${jsonPath}`);
  if (downloadImages) {
    console.log(`  🖼️  Folder z grafikami:                  ${path.join(reportDirAbs, "images")}`);
  }
  if (driveUrl) {
    console.log(`  ☁️  Google Drive (online):               ${driveUrl}`);
  }
  if (driveLocalPath) {
    console.log(`  ☁️  Google Drive (folder lokalny):       ${driveLocalPath}`);
  }
  if (emailSentTo.length > 0) {
    console.log(`  ✉️  Newsletter wysłany do:               ${emailSentTo.join(", ")}`);
  }
  console.log("");
}

async function runEmail(config: AppConfig, opts: CliOptions) {
  const folderName = opts.targetDate || formatDateISO();
  const reportDirAbs = path.join(config.reportsDirAbs, folderName);
  const jsonPath = path.join(reportDirAbs, "report.json");
  if (!fs.existsSync(jsonPath)) {
    logger.error(`Nie znaleziono pliku raportu: ${jsonPath}`);
    process.exitCode = 1;
    return;
  }

  const reportData = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as DailyReport;
  logger.step(`Wysyłanie newslettera dla raportu ${folderName}`);
  const res = await sendNewsletterEmail(reportData, reportDirAbs, config, {
    overrideRecipients: opts.overrideRecipients,
    forceSendWhenEmpty: true,
  });

  if (!res.sent) {
    if (res.warnings.length > 0) {
      process.exitCode = 1;
    } else if (res.skippedReason) {
      logger.warn(`Pominięto wysyłkę: ${res.skippedReason}`);
    }
  }
}

async function runUpload(config: AppConfig, targetDate?: string) {
  const folderName = targetDate || formatDateISO();
  const reportDirAbs = path.join(config.reportsDirAbs, folderName);
  if (!fs.existsSync(reportDirAbs)) {
    logger.error(`Nie znaleziono katalogu raportu: ${reportDirAbs}`);
    process.exitCode = 1;
    return;
  }

  // Re-render report.html with embedded images from report.json so single-file download from Drive includes all graphics
  const jsonPath = path.join(reportDirAbs, "report.json");
  if (fs.existsSync(jsonPath)) {
    try {
      const reportData = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as DailyReport;
      writeHtmlReport(reportData, reportDirAbs);
    } catch {
      // Keep existing report.html
    }
  }

  logger.step(`Wysyłanie raportu ${folderName} na Google Drive`);
  const res = await syncReportToGoogleDrive(reportDirAbs, folderName, config);
  if (res.driveFolderUrl) {
    console.log(`  ☁️  Link do folderu na Google Drive: ${res.driveFolderUrl}`);
  }
  if (res.localSyncPath) {
    console.log(`  ☁️  Skopiowano lokalnie do: ${res.localSyncPath}`);
  }
  if (
    !res.uploadedViaApi &&
    !res.uploadedViaCli &&
    !res.uploadedViaRclone &&
    !res.copiedToSyncDir &&
    res.warnings.length > 0
  ) {
    process.exitCode = 1;
  }
}

function runDemo(config: AppConfig) {
  logger.step("Generowanie przykładowego raportu DEMO (bez wywołań API)");
  const report = buildDemoReport();
  const reportDirAbs = path.join(config.reportsDirAbs, "demo-preview");

  const htmlPath = writeHtmlReport(report, reportDirAbs);
  const mdPath = writeMarkdownReport(report, reportDirAbs);
  const jsonPath = writeJsonReport(report, reportDirAbs);

  logger.ok("Raport DEMO wygenerowany!");
  console.log(`  📄 HTML: ${htmlPath}`);
  console.log(`  📝 MD:   ${mdPath}`);
  console.log(`  📦 JSON: ${jsonPath}`);
}

function runCheck(config: AppConfig) {
  logger.step("Diagnostyka konfiguracji Kami Sensei News Radar");
  const sources = loadSources(config.sourcesPathAbs);

  console.log(`  • Katalog narzędzia:    ${TOOL_ROOT}`);
  console.log(`  • Katalog raportów:     ${config.reportsDirAbs}`);
  console.log(`  • Plik źródeł:          ${config.sourcesPathAbs} (OK)`);
  console.log(`  • Model Gemini:         ${config.GEMINI_MODEL}`);
  console.log(
    `  • GEMINI_API_KEY:       ${config.GEMINI_API_KEY ? "✅ USTAWIONY" : "❌ BRAK (ustaw w tools/news-radar/.env)"}`
  );
  console.log(`  • Harmonogram cron:     ${config.SCHEDULE_CRON} (${config.TIMEZONE})`);
  console.log(`  • Maks. newsów/rynek:   ${config.MAX_PER_MARKET}`);
  console.log(`  • Okno czasowe:         ${config.LOOKBACK_DAYS} dni`);
  console.log(`  • Pobieranie grafik:    ${config.DOWNLOAD_IMAGES ? "TAK" : "NIE"}`);
  console.log(`  • Gemini Google Search: ${config.ENABLE_GEMINI_SEARCH ? "TAK" : "NIE"}`);
  console.log(`  • Google Drive Folder:  ${config.GDRIVE_FOLDER_ID || "nie skonfigurowano"}`);
  console.log(
    `  • Google Drive OAuth2:  ${config.GDRIVE_CLIENT_ID && config.GDRIVE_CLIENT_SECRET && config.GDRIVE_REFRESH_TOKEN ? "✅ GOTOWE (OVH API)" : "❌ brak (uruchom npm run radar:gdrive-auth)"}`
  );
  console.log(`  • Google Drive rclone:  ${config.GDRIVE_RCLONE_REMOTE || "nie skonfigurowano"}`);
  console.log(`  • Google Drive SyncDir: ${config.GDRIVE_SYNC_DIR || "nie skonfigurowano"}`);
  console.log(
    `  • Newsletter e-mail:    ${config.EMAIL_ENABLED ? `TAK → ${config.EMAIL_TO.join(", ")}` : "WYŁĄCZONY"}`
  );
  console.log(
    `  • SMTP (newsletter):    ${config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASS ? `✅ GOTOWE (${config.SMTP_HOST}:${config.SMTP_PORT} jako ${config.SMTP_USER})` : "❌ brak SMTP_HOST/SMTP_USER/SMTP_PASS"}`
  );
  console.log(
    `  • Kanały Polska:        ${sources.markets.poland.googleNews.queries.length} Google News + ${sources.markets.poland.rssFeeds.length} RSS + ${sources.markets.poland.geminiSearchPrompts.length} Gemini Search`
  );
  console.log(
    `  • Kanały Japonia:       ${sources.markets.japan.googleNews.queries.length} Google News + ${sources.markets.japan.rssFeeds.length} RSS + ${sources.markets.japan.geminiSearchPrompts.length} Gemini Search`
  );
  console.log(
    `  • Kanały Świat:         ${sources.markets.world.googleNews.queries.length} Google News + ${sources.markets.world.rssFeeds.length} RSS + PubMed + ${sources.markets.world.geminiSearchPrompts.length} Gemini Search`
  );
}

async function runDaemon(config: AppConfig, opts: CliOptions) {
  if (!cron.validate(config.SCHEDULE_CRON)) {
    logger.error(`Nieprawidłowe wyrażenie cron: "${config.SCHEDULE_CRON}"`);
    process.exit(1);
  }

  logger.ok(
    `Tryb daemona aktywny. Harmonogram: "${config.SCHEDULE_CRON}" (${config.TIMEZONE}). Naciśnij Ctrl+C, aby zatrzymać.`
  );

  if (opts.runNow) {
    await runDailyScan(config, opts);
  }

  cron.schedule(
    config.SCHEDULE_CRON,
    () => {
      logger.info("Uruchamianie zaplanowanego codziennego skanowania...");
      runDailyScan(config, opts).catch((err) => {
        logger.error(`Błąd w zaplanowanym zadaniu: ${err instanceof Error ? err.message : String(err)}`);
      });
    },
    { timezone: config.TIMEZONE }
  );
}

async function main() {
  const opts = parseArgs(process.argv);
  if (opts.command === "help") {
    printHelp();
    return;
  }

  const config = loadConfig();

  switch (opts.command) {
    case "check":
      runCheck(config);
      process.exit(process.exitCode ?? 0);
    case "demo":
      runDemo(config);
      process.exit(process.exitCode ?? 0);
    case "upload":
      await runUpload(config, opts.targetDate);
      process.exit(process.exitCode ?? 0);
    case "email":
      await runEmail(config, opts);
      process.exit(process.exitCode ?? 0);
    case "gdrive-auth":
      await runGdriveOAuthSetup(config);
      process.exit(process.exitCode ?? 0);
    case "daemon":
      await runDaemon(config, opts);
      break;
    case "run":
    default:
      await runDailyScan(config, opts);
      process.exit(process.exitCode ?? 0);
  }
}

process.on("SIGINT", () => {
  logger.warn("Przerwano przez SIGINT.");
  process.exit(130);
});
process.on("SIGTERM", () => {
  logger.warn("Przerwano przez SIGTERM.");
  process.exit(143);
});

main().catch((err) => {
  logger.error(err instanceof Error ? err.stack || err.message : String(err));
  process.exit(1);
});
