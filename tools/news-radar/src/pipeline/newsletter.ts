import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer/index.js";
import { ALL_MARKETS, AppConfig } from "../config.js";
import {
  CATEGORY_META,
  CuratedNewsItem,
  DailyReport,
  MARKET_META,
} from "../types.js";
import { logger } from "../utils/logger.js";
import { escapeHtml, formatReadableDate } from "../utils/text.js";

const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB per inline image
const MAX_TOTAL_INLINE_BYTES = 10 * 1024 * 1024; // 10 MB total attachments cap

export interface NewsletterSendOptions {
  driveFolderUrl?: string;
  overrideRecipients?: string[];
  forceSendWhenEmpty?: boolean;
}

export interface NewsletterSendResult {
  sent: boolean;
  skippedReason?: string;
  recipients: string[];
  messageId?: string;
  warnings: string[];
}

export interface RenderedNewsletter {
  subject: string;
  html: string;
  text: string;
  attachments: Attachment[];
}

function buildPlainText(report: DailyReport, driveUrl?: string): string {
  const total =
    report.markets.poland.length +
    report.markets.japan.length +
    report.markets.world.length;

  const lines: string[] = [
    `KAMI SENSEI · DZIENNY RADAR NEWSÓW (${report.date})`,
    `Trychologia · Head Spa · Dermatologia skóry głowy · Sprzęt · Naturalna pielęgnacja`,
    `Łącznie newsów: ${total} (Polska: ${report.markets.poland.length}, Japonia: ${report.markets.japan.length}, Świat: ${report.markets.world.length})`,
  ];

  if (driveUrl) {
    lines.push(`Google Drive (pełny raport + grafiki): ${driveUrl}`);
  }
  lines.push("");

  for (const market of ALL_MARKETS) {
    const meta = MARKET_META[market];
    const items = report.markets[market];
    lines.push("============================================================");
    lines.push(`${meta.flag} ${meta.label.toUpperCase()} (${items.length})`);
    lines.push("============================================================");
    lines.push("");

    if (items.length === 0) {
      lines.push("Brak nowych, niepowtarzających się publikacji w tym okresie.");
      lines.push("");
      continue;
    }

    items.forEach((item, idx) => {
      const cat = CATEGORY_META[item.category];
      lines.push(`${idx + 1}. ${item.titlePl}`);
      lines.push(
        `   Kategoria: ${cat.label} | Czas wideo: ~${item.videoEstimatedSeconds} s (${item.videoWordCount} słów)`
      );
      lines.push(
        `   Źródło: ${item.sourceName} (${item.originalLanguage.toUpperCase()}, ${formatReadableDate(item.publishedAt)})`
      );
      lines.push(`   Link: ${item.sourceUrl}`);
      lines.push(`   Esencja: ${item.keyTakeawayPl}`);
      lines.push("");
      lines.push(`   [SKRYPT WIDEO 20-30 s]`);
      lines.push(`   ${item.videoScriptPl}`);
      lines.push("");
      lines.push(`   [POST LINKEDIN / INSTAGRAM]`);
      lines.push(`   ${item.socialPostPl.replace(/\n/g, "\n   ")}`);
      if (item.hashtags.length > 0) {
        lines.push(`   ${item.hashtags.join(" ")}`);
      }
      lines.push("");
      lines.push("------------------------------------------------------------");
      lines.push("");
    });
  }

  return lines.join("\n");
}

export function renderNewsletterEmail(
  report: DailyReport,
  reportDirAbs: string,
  options: { driveFolderUrl?: string } = {}
): RenderedNewsletter {
  const total =
    report.markets.poland.length +
    report.markets.japan.length +
    report.markets.world.length;

  const subjectPrefix = report.mode === "demo" ? "[DEMO] " : "";
  const subject = `${subjectPrefix}Kami Sensei · Radar Newsów (${report.date}) — ${total} ${pluralizeNews(total)} (PL ${report.markets.poland.length} · JP ${report.markets.japan.length} · Świat ${report.markets.world.length})`;

  const attachments: Attachment[] = [];
  let totalInlineBytes = 0;
  let cidCounter = 1;

  const resolveItemImage = (item: CuratedNewsItem): string | null => {
    if (item.image) {
      const absPath = path.join(reportDirAbs, item.image.relativePath);
      if (
        fs.existsSync(absPath) &&
        item.image.bytes <= MAX_INLINE_IMAGE_BYTES &&
        totalInlineBytes + item.image.bytes <= MAX_TOTAL_INLINE_BYTES
      ) {
        const cid = `radar-img-${cidCounter++}@kamisensei.com`;
        attachments.push({
          filename: item.image.localFileName,
          path: absPath,
          cid,
          contentDisposition: "inline",
        });
        totalInlineBytes += item.image.bytes;
        return `cid:${cid}`;
      }
      if (item.image.originalUrl?.startsWith("http")) {
        return item.image.originalUrl;
      }
    }
    if (item.imageUrlHint?.startsWith("http")) {
      return item.imageUrlHint;
    }
    return null;
  };

  const renderCard = (item: CuratedNewsItem): string => {
    const cat = CATEGORY_META[item.category];
    const imgSrc = resolveItemImage(item);
    const fullSocialHtml = escapeHtml(item.socialPostPl).replace(/\n/g, "<br/>");
    const hashtagsHtml =
      item.hashtags.length > 0
        ? `<div style="margin-top:8px;color:#2d5a43;font-size:12px;font-weight:600;">${escapeHtml(item.hashtags.join(" "))}</div>`
        : "";

    const imgRow = imgSrc
      ? `<tr>
          <td style="padding:0;background:#f0ece3;border-bottom:1px solid #e3dccf;">
            <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.titlePl)}" width="620" style="display:block;width:100%;max-width:620px;height:auto;max-height:280px;object-fit:cover;border:0;" />
            </a>
          </td>
        </tr>`
      : "";

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:1px solid #e3dccf;border-radius:10px;overflow:hidden;margin-bottom:20px;">
      ${imgRow}
      <tr>
        <td style="padding:20px 22px;">
          <div style="margin-bottom:10px;font-size:11px;line-height:1.4;">
            <span style="display:inline-block;background:#f0ece3;color:#1c1b18;padding:3px 9px;border-radius:999px;font-weight:600;margin-right:6px;">${cat.emoji} ${escapeHtml(cat.label)}</span>
            <span style="display:inline-block;background:#e6f0ea;color:#2d5a43;padding:3px 9px;border-radius:999px;font-weight:600;">🎬 ~${item.videoEstimatedSeconds} s (${item.videoWordCount} sł.)</span>
          </div>

          <h3 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:19px;line-height:1.35;color:#1c1b18;">
            <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#1c1b18;text-decoration:none;">${escapeHtml(item.titlePl)}</a>
          </h3>

          <p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#4a463f;">
            ${escapeHtml(item.keyTakeawayPl)}
          </p>

          <div style="font-size:12px;color:#6c675e;padding-bottom:12px;margin-bottom:14px;border-bottom:1px dashed #e3dccf;">
            Źródło: <strong style="color:#1c1b18;">${escapeHtml(item.sourceName)}</strong>
            &nbsp;·&nbsp; ${escapeHtml(item.originalLanguage.toUpperCase())}
            &nbsp;·&nbsp; ${escapeHtml(formatReadableDate(item.publishedAt))}
            &nbsp;·&nbsp;
            <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2d5a43;font-weight:600;text-decoration:underline;">Otwórz artykuł ↗</a>
          </div>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f6f3ed;border-left:3px solid #2d5a43;border-radius:6px;margin-bottom:12px;">
            <tr>
              <td style="padding:12px 14px;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#2d5a43;font-weight:700;margin-bottom:6px;">
                  🎬 Skrypt wideo (20–30 s)
                </div>
                <div style="font-size:14px;line-height:1.6;color:#1c1b18;">
                  ${escapeHtml(item.videoScriptPl)}
                </div>
              </td>
            </tr>
          </table>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf8f4;border:1px solid #e9e3d7;border-radius:6px;">
            <tr>
              <td style="padding:12px 14px;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#5c584f;font-weight:700;margin-bottom:6px;">
                  📱 Post LinkedIn / Instagram
                </div>
                <div style="font-size:13px;line-height:1.55;color:#2a2824;">
                  ${fullSocialHtml}
                </div>
                ${hashtagsHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
  };

  const sectionsHtml = ALL_MARKETS.map((market) => {
    const meta = MARKET_META[market];
    const items = report.markets[market];
    const body =
      items.length > 0
        ? items.map(renderCard).join("\n")
        : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:1px dashed #d7cfc1;border-radius:8px;margin-bottom:20px;">
            <tr>
              <td style="padding:16px 20px;font-size:13px;color:#6c675e;font-style:italic;">
                Brak nowych, niepowtarzających się publikacji dla rynku ${escapeHtml(meta.label)} w tym wydaniu.
              </td>
            </tr>
          </table>`;

    return `<tr>
      <td style="padding:14px 0 4px;">
        <h2 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:21px;color:#1c1b18;border-bottom:2px solid #e3dccf;padding-bottom:8px;">
          ${meta.flag} ${escapeHtml(meta.label)}
          <span style="font-family:Arial,sans-serif;font-size:12px;font-weight:700;background:#e6f0ea;color:#2d5a43;padding:2px 9px;border-radius:999px;vertical-align:middle;margin-left:6px;">${items.length}</span>
        </h2>
        <p style="margin:4px 0 14px;font-size:12px;color:#6c675e;">${escapeHtml(meta.subtitle)}</p>
        ${body}
      </td>
    </tr>`;
  }).join("\n");

  const driveButtonHtml = options.driveFolderUrl
    ? `<div style="margin-top:16px;">
        <a href="${escapeHtml(options.driveFolderUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#2d5a43;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:11px 18px;border-radius:6px;">
          ☁️ Otwórz pełny raport i grafiki na Google Drive ↗
        </a>
      </div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f6f3ed;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1b18;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f6f3ed;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:660px;">
          <!-- Header -->
          <tr>
            <td style="background:#1c2b22;color:#f6f3ed;padding:26px 26px 24px;border-radius:12px;margin-bottom:20px;">
              <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#b8c7be;margin-bottom:6px;">
                Kami Sensei · Dzienny Newsletter Branżowy${report.mode === "demo" ? " (DEMO)" : ""}
              </div>
              <h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#ffffff;">
                Radar Newsów · ${escapeHtml(report.date)}
              </h1>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#d6dfd9;">
                Trychologia · Head Spa · Dermatologia skóry głowy · Sprzęt i kamery · Naturalna pielęgnacja
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px;">
                <tr>
                  <td style="background:#293c31;padding:6px 12px;border-radius:6px;font-size:12px;color:#ffffff;font-weight:600;">🇵🇱 Polska: ${report.markets.poland.length}</td>
                  <td width="8"></td>
                  <td style="background:#293c31;padding:6px 12px;border-radius:6px;font-size:12px;color:#ffffff;font-weight:600;">🇯🇵 Japonia: ${report.markets.japan.length}</td>
                  <td width="8"></td>
                  <td style="background:#293c31;padding:6px 12px;border-radius:6px;font-size:12px;color:#ffffff;font-weight:600;">🌍 Świat: ${report.markets.world.length}</td>
                </tr>
              </table>
              ${driveButtonHtml}
            </td>
          </tr>

          <!-- Sections -->
          ${sectionsHtml}

          <!-- Footer -->
          <tr>
            <td style="padding:18px 8px 8px;text-align:center;font-size:11px;color:#7a746a;line-height:1.6;">
              Wygenerowano automatycznie przez <strong>Kami Sensei News Radar</strong> · ${escapeHtml(new Date(report.generatedAt).toLocaleString("pl-PL"))}<br/>
              Pełna interaktywna wersja z trybem Telepromptera oraz surowymi plikami graficznymi znajduje się na Google Drive.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = buildPlainText(report, options.driveFolderUrl);
  return { subject, html, text, attachments };
}

function pluralizeNews(n: number): string {
  if (n === 1) return "news";
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) {
    return "newsy";
  }
  return "newsów";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendNewsletterEmail(
  report: DailyReport,
  reportDirAbs: string,
  config: AppConfig,
  options: NewsletterSendOptions = {}
): Promise<NewsletterSendResult> {
  const recipients =
    options.overrideRecipients && options.overrideRecipients.length > 0
      ? options.overrideRecipients
      : config.EMAIL_TO;

  const result: NewsletterSendResult = {
    sent: false,
    recipients,
    warnings: [],
  };

  if (!config.EMAIL_ENABLED && !options.overrideRecipients) {
    result.skippedReason = "EMAIL_ENABLED=false";
    return result;
  }

  if (recipients.length === 0) {
    result.skippedReason = "Brak adresów odbiorców (EMAIL_TO)";
    logger.warn(`[Newsletter] ${result.skippedReason} — pomijam wysyłkę.`);
    return result;
  }

  const totalItems =
    report.markets.poland.length +
    report.markets.japan.length +
    report.markets.world.length;

  if (
    totalItems === 0 &&
    !config.EMAIL_SEND_WHEN_EMPTY &&
    !options.forceSendWhenEmpty
  ) {
    result.skippedReason = "Brak nowych newsów w dzisiejszym raporcie";
    logger.info(
      `[Newsletter] ${result.skippedReason} — pomijam wysyłkę (ustaw EMAIL_SEND_WHEN_EMPTY=true, aby wysyłać również puste wydania).`
    );
    return result;
  }

  if (!config.SMTP_HOST || !config.SMTP_USER || !config.SMTP_PASS) {
    const msg =
      "Brak konfiguracji SMTP (SMTP_HOST / SMTP_USER / SMTP_PASS) — pomijam wysyłkę newslettera.";
    result.skippedReason = msg;
    result.warnings.push(msg);
    logger.warn(`[Newsletter] ${msg}`);
    return result;
  }

  const secure =
    config.SMTP_SECURE !== null ? config.SMTP_SECURE : config.SMTP_PORT === 465;
  const from =
    config.SMTP_FROM.trim() || `Kami Sensei Radar <${config.SMTP_USER}>`;

  const driveUrl =
    options.driveFolderUrl ||
    (config.GDRIVE_FOLDER_ID
      ? `https://drive.google.com/drive/folders/${config.GDRIVE_FOLDER_ID}`
      : undefined);

  const rendered = renderNewsletterEmail(report, reportDirAbs, {
    driveFolderUrl: driveUrl,
  });

  const transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure,
    auth: {
      user: config.SMTP_USER,
      pass: config.SMTP_PASS,
    },
    connectionTimeout: 20_000,
    greetingTimeout: 15_000,
    socketTimeout: 45_000,
  });

  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const info = await transporter.sendMail({
        from,
        to: recipients.join(", "),
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments: rendered.attachments,
      });

      result.sent = true;
      result.messageId = info.messageId;
      logger.ok(
        `[Newsletter] Wysłano na: ${recipients.join(", ")} (załączników inline: ${rendered.attachments.length}, ID: ${info.messageId})`
      );
      transporter.close();
      return result;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < 2) {
        logger.warn(
          `[Newsletter] Błąd wysyłki (${lastError}) — ponawiam za 5 s...`
        );
        await sleep(5_000);
      }
    }
  }

  transporter.close();
  const warnMsg = `Wysyłka newslettera nie powiodła się: ${lastError}`;
  result.warnings.push(warnMsg);
  logger.error(`[Newsletter] ${warnMsg}`);
  return result;
}
