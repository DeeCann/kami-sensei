import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AppConfig } from "../config.js";
import { logger } from "../utils/logger.js";

interface GdriveEntry {
  id: string;
  name: string;
  mimeType: string;
}

export interface GdriveSyncResult {
  method: "oauth-api" | "rclone" | "gdrive-cli" | "sync-dir" | "none";
  uploadedViaApi: boolean;
  uploadedViaCli: boolean;
  uploadedViaRclone: boolean;
  copiedToSyncDir: boolean;
  driveFolderId?: string;
  driveFolderUrl?: string;
  localSyncPath?: string;
  warnings: string[];
}

function guessMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html":
      return "text/html; charset=UTF-8";
    case ".md":
      return "text/markdown; charset=UTF-8";
    case ".json":
      return "application/json; charset=UTF-8";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    case ".pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// ============================================================================
// Method 1 (OVH / Server Production): Native Google Drive REST API v3 (OAuth2)
// ============================================================================

async function fetchOAuthAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`OAuth token refresh failed (${res.status}): ${text}`);
  }
  const parsed = JSON.parse(text) as { access_token?: string };
  if (!parsed.access_token) {
    throw new Error("OAuth response missing access_token");
  }
  return parsed.access_token;
}

async function driveApiFetch(
  accessToken: string,
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const retryDelays = [2_000, 5_000, 12_000];
  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    const res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(60_000),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init.headers ?? {}),
      },
    });

    if (
      (res.status === 429 || res.status === 500 || res.status === 503) &&
      attempt < retryDelays.length
    ) {
      const waitMs = retryDelays[attempt];
      logger.warn(
        `[Google Drive API] HTTP ${res.status}, ponawiam za ${waitMs / 1000} s...`
      );
      await sleep(waitMs);
      continue;
    }

    return res;
  }
  throw new Error("Google Drive API request exhausted retries");
}

async function apiListChildren(
  accessToken: string,
  parentId: string
): Promise<GdriveEntry[]> {
  const q = `'${parentId.replace(/'/g, "\\'")}' in parents and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: "files(id,name,mimeType)",
    pageSize: "200",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });
  const res = await driveApiFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`Drive list failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { files?: GdriveEntry[] };
  return data.files ?? [];
}

async function apiEnsureSubfolder(
  accessToken: string,
  parentId: string,
  name: string
): Promise<string> {
  const children = await apiListChildren(accessToken, parentId);
  const existing = children.find(
    (c) =>
      c.name === name && c.mimeType === "application/vnd.google-apps.folder"
  );
  if (existing) return existing.id;

  const res = await driveApiFetch(
    accessToken,
    "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: [parentId],
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Drive mkdir failed (${res.status}): ${await res.text()}`);
  }
  const created = (await res.json()) as { id: string };
  return created.id;
}

function buildMultipartRelatedBody(
  metadata: Record<string, unknown>,
  mediaContentType: string,
  fileBuffer: Buffer
): { contentType: string; body: Uint8Array<ArrayBuffer> } {
  const boundary = `kami_radar_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const part1 = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`,
    "utf-8"
  );
  const part2Header = Buffer.from(
    `--${boundary}\r\nContent-Type: ${mediaContentType}\r\n\r\n`,
    "utf-8"
  );
  const closing = Buffer.from(`\r\n--${boundary}--`, "utf-8");
  const combined = Buffer.concat([part1, part2Header, fileBuffer, closing]);
  const body = new Uint8Array(combined.byteLength);
  body.set(combined);
  return {
    contentType: `multipart/related; boundary=${boundary}`,
    body,
  };
}

async function apiUploadOrUpdateFile(
  accessToken: string,
  localPath: string,
  parentId: string,
  existingChildren: GdriveEntry[],
  options: { targetName?: string; targetMimeType?: string } = {}
): Promise<string> {
  const name = options.targetName ?? path.basename(localPath);
  const mediaMimeType = guessMimeType(localPath);
  const fileBuffer = fs.readFileSync(localPath);

  const existing = existingChildren.find(
    (e) =>
      e.name === name &&
      (!options.targetMimeType || e.mimeType === options.targetMimeType)
  );

  if (existing) {
    const metadata: Record<string, unknown> = { name };
    if (options.targetMimeType) metadata.mimeType = options.targetMimeType;
    const { contentType, body } = buildMultipartRelatedBody(
      metadata,
      mediaMimeType,
      fileBuffer
    );
    const res = await driveApiFetch(
      accessToken,
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&supportsAllDrives=true&fields=id`,
      {
        method: "PATCH",
        headers: { "Content-Type": contentType },
        body,
      }
    );
    if (!res.ok) {
      throw new Error(
        `Drive update "${name}" failed (${res.status}): ${await res.text()}`
      );
    }
    return existing.id;
  }

  const metadata: Record<string, unknown> = {
    name,
    parents: [parentId],
  };
  if (options.targetMimeType) metadata.mimeType = options.targetMimeType;

  const { contentType, body } = buildMultipartRelatedBody(
    metadata,
    mediaMimeType,
    fileBuffer
  );

  const res = await driveApiFetch(
    accessToken,
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id",
    {
      method: "POST",
      headers: { "Content-Type": contentType },
      body,
    }
  );
  if (!res.ok) {
    throw new Error(
      `Drive upload "${name}" failed (${res.status}): ${await res.text()}`
    );
  }
  const uploaded = (await res.json()) as { id: string };
  return uploaded.id;
}

async function uploadViaNativeOAuthApi(
  reportDirAbs: string,
  folderName: string,
  config: AppConfig
): Promise<{ folderId: string; folderUrl: string }> {
  const accessToken = await fetchOAuthAccessToken(
    config.GDRIVE_CLIENT_ID,
    config.GDRIVE_CLIENT_SECRET,
    config.GDRIVE_REFRESH_TOKEN
  );

  const dayFolderId = await apiEnsureSubfolder(
    accessToken,
    config.GDRIVE_FOLDER_ID,
    folderName
  );
  const existingFiles = await apiListChildren(accessToken, dayFolderId);

  const htmlPath = path.join(reportDirAbs, "report.html");
  const mdPath = path.join(reportDirAbs, "report.md");
  const jsonPath = path.join(reportDirAbs, "report.json");

  if (fs.existsSync(mdPath)) {
    // Native Google Doc for effortless reading in browser & mobile
    await apiUploadOrUpdateFile(accessToken, mdPath, dayFolderId, existingFiles, {
      targetName: `Raport ${folderName}`,
      targetMimeType: "application/vnd.google-apps.document",
    });
    await apiUploadOrUpdateFile(accessToken, mdPath, dayFolderId, existingFiles);
  }

  if (fs.existsSync(htmlPath)) {
    await apiUploadOrUpdateFile(accessToken, htmlPath, dayFolderId, existingFiles);
  }

  if (fs.existsSync(jsonPath)) {
    await apiUploadOrUpdateFile(accessToken, jsonPath, dayFolderId, existingFiles);
  }

  const imagesDir = path.join(reportDirAbs, "images");
  if (fs.existsSync(imagesDir)) {
    const imgFiles = fs
      .readdirSync(imagesDir)
      .filter((f) => !f.startsWith("."))
      .sort();
    if (imgFiles.length > 0) {
      const driveImagesFolderId = await apiEnsureSubfolder(
        accessToken,
        dayFolderId,
        "images"
      );
      const existingImgs = await apiListChildren(accessToken, driveImagesFolderId);
      for (const fileName of imgFiles) {
        const fullPath = path.join(imagesDir, fileName);
        if (!fs.statSync(fullPath).isFile()) continue;
        await apiUploadOrUpdateFile(
          accessToken,
          fullPath,
          driveImagesFolderId,
          existingImgs
        );
      }
    }
  }

  return {
    folderId: dayFolderId,
    folderUrl: `https://drive.google.com/drive/folders/${dayFolderId}`,
  };
}

// ============================================================================
// Method 2 (Antigravity local): `gdrive` CLI plugin
// ============================================================================

function hasBinary(cmd: string, args: string[] = ["--version"]): boolean {
  try {
    execFileSync(cmd, args, { stdio: "ignore", timeout: 5_000 });
    return true;
  } catch {
    return false;
  }
}

function runGdriveCli(args: string[]): string {
  const retryDelays = [2_500, 6_000, 12_000];
  let lastErr: unknown;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      return execFileSync("gdrive", args, {
        encoding: "utf-8",
        timeout: 60_000,
        stdio: ["ignore", "pipe", "pipe"],
      }).trim();
    } catch (err) {
      lastErr = err;
      const stdout =
        err && typeof err === "object" && "stdout" in err
          ? String((err as { stdout?: unknown }).stdout ?? "")
          : "";
      const stderr =
        err && typeof err === "object" && "stderr" in err
          ? String((err as { stderr?: unknown }).stderr ?? "")
          : "";
      const msg = `${err instanceof Error ? err.message : String(err)}\n${stdout}\n${stderr}`;

      if (msg.includes("violates the current security policy")) {
        throw new Error(msg.trim());
      }

      const isTransient =
        msg.includes("rateLimitExceeded") ||
        msg.includes("RATE_LIMIT_EXCEEDED") ||
        msg.includes("Quota exceeded") ||
        msg.includes("503") ||
        msg.includes("500");

      if (isTransient && attempt < retryDelays.length) {
        const waitMs = retryDelays[attempt];
        logger.warn(
          `[Google Drive] Chwilowy limit zapytań, ponawiam za ${waitMs / 1000} s...`
        );
        sleepSync(waitMs);
        continue;
      }

      throw new Error(msg.trim());
    }
  }

  throw lastErr;
}

function parseIdFromMutateOutput(out: string): string | null {
  try {
    const parsed = JSON.parse(out) as { id?: string };
    if (parsed.id) return parsed.id;
  } catch {
    // Human-readable output
  }
  const idMatch =
    out.match(/\bID:\s*([a-zA-Z0-9_-]{10,})/) ||
    out.match(/\/(?:folders|d)\/([a-zA-Z0-9_-]{10,})/) ||
    out.match(/\bid["']?\s*[:=]\s*["']?([a-zA-Z0-9_-]{10,})/);
  return idMatch?.[1] ?? null;
}

function cliListChildren(folderId: string): GdriveEntry[] {
  const out = runGdriveCli(["readonly", "ls", folderId, "--max", "200", "--json"]);
  if (!out) return [];
  try {
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? (parsed as GdriveEntry[]) : [];
  } catch {
    return [];
  }
}

function cliEnsureSubfolder(parentId: string, name: string): string {
  const existing = cliListChildren(parentId).find(
    (e) =>
      e.name === name && e.mimeType === "application/vnd.google-apps.folder"
  );
  if (existing) return existing.id;

  const out = runGdriveCli(["mutate", "mkdir", name, "--parent", parentId]);
  const parsedId = parseIdFromMutateOutput(out);
  if (parsedId) return parsedId;

  const created = cliListChildren(parentId).find(
    (e) =>
      e.name === name && e.mimeType === "application/vnd.google-apps.folder"
  );
  if (!created) {
    throw new Error(`Nie udało się odczytać ID utworzonego folderu "${name}"`);
  }
  return created.id;
}

function cliUploadFile(
  localPath: string,
  parentId: string,
  existingChildren: GdriveEntry[],
  options: { uploadAsName?: string; mimeType?: string } = {}
): string {
  const targetName = options.uploadAsName ?? path.basename(localPath);
  const existing = existingChildren.find(
    (e) =>
      e.name === targetName &&
      (!options.mimeType || e.mimeType === options.mimeType)
  );

  let pathToUpload = localPath;
  let tempDirToClean: string | null = null;
  if (options.uploadAsName && options.uploadAsName !== path.basename(localPath)) {
    tempDirToClean = fs.mkdtempSync(path.join(os.tmpdir(), "kami-radar-gdrive-"));
    pathToUpload = path.join(tempDirToClean, options.uploadAsName);
    fs.copyFileSync(localPath, pathToUpload);
  }

  try {
    if (existing) {
      try {
        const args = ["mutate", "update", existing.id, pathToUpload];
        if (options.mimeType) args.push("--mime-type", options.mimeType);
        runGdriveCli(args);
        return existing.id;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("violates the current security policy")) {
          logger.info(
            `[Google Drive] Plik "${targetName}" już istnieje w folderze — pomijam nadpisywanie.`
          );
          return existing.id;
        }
        throw err;
      }
    }

    const args = ["mutate", "upload", pathToUpload, "--parent", parentId];
    if (options.mimeType) args.push("--mime-type", options.mimeType);
    const out = runGdriveCli(args);
    return parseIdFromMutateOutput(out) ?? "";
  } finally {
    if (tempDirToClean) {
      fs.rmSync(tempDirToClean, { recursive: true, force: true });
    }
  }
}

// ============================================================================
// Unified Sync Orchestrator
// ============================================================================

/**
 * Syncs a generated daily report directory (report.html, report.md, report.json, images/)
 * to Google Drive using the best configured method:
 *  1) Native Google Drive REST API v3 via OAuth2 Refresh Token (recommended on OVH VPS / Docker)
 *  2) rclone remote (GDRIVE_RCLONE_REMOTE)
 *  3) Antigravity `gdrive` CLI plugin (when running inside Antigravity)
 *  4) Local Google Drive for Desktop sync folder (GDRIVE_SYNC_DIR)
 */
export async function syncReportToGoogleDrive(
  reportDirAbs: string,
  folderName: string,
  config: AppConfig
): Promise<GdriveSyncResult> {
  const result: GdriveSyncResult = {
    method: "none",
    uploadedViaApi: false,
    uploadedViaCli: false,
    uploadedViaRclone: false,
    copiedToSyncDir: false,
    warnings: [],
  };

  if (!config.GDRIVE_UPLOAD_ENABLED) {
    return result;
  }

  // Optional local copy (Google Drive for Desktop on Mac)
  if (config.GDRIVE_SYNC_DIR) {
    try {
      const targetDir = path.join(config.GDRIVE_SYNC_DIR, folderName);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.cpSync(reportDirAbs, targetDir, { recursive: true, force: true });
      result.copiedToSyncDir = true;
      result.localSyncPath = targetDir;
      result.method = "sync-dir";
      logger.ok(`[Google Drive · lokalny folder] Skopiowano raport do: ${targetDir}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.warnings.push(`Kopiowanie do GDRIVE_SYNC_DIR nie powiodło się: ${msg}`);
      logger.warn(`[Google Drive · lokalny folder] Błąd: ${msg}`);
    }
  }

  // 1. Native Google Drive REST API v3 (OAuth2 Refresh Token — ideal for OVH Linux VPS & Docker)
  const hasOAuthCreds = Boolean(
    config.GDRIVE_FOLDER_ID &&
      config.GDRIVE_CLIENT_ID &&
      config.GDRIVE_CLIENT_SECRET &&
      config.GDRIVE_REFRESH_TOKEN
  );

  if (hasOAuthCreds) {
    try {
      const uploaded = await uploadViaNativeOAuthApi(
        reportDirAbs,
        folderName,
        config
      );
      result.uploadedViaApi = true;
      result.method = "oauth-api";
      result.driveFolderId = uploaded.folderId;
      result.driveFolderUrl = uploaded.folderUrl;
      logger.ok(`[Google Drive API] Raport wysłany do: ${uploaded.folderUrl}`);
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.warnings.push(`Google Drive API upload nie powiódł się: ${msg}`);
      logger.error(`[Google Drive API] ${msg}`);
      return result;
    }
  }

  // 2. rclone fallback (if configured on OVH)
  if (config.GDRIVE_RCLONE_REMOTE) {
    if (!hasBinary("rclone", ["version"])) {
      const msg = "Skonfigurowano GDRIVE_RCLONE_REMOTE, ale brak binarki `rclone` w systemie.";
      result.warnings.push(msg);
      logger.warn(`[Google Drive/rclone] ${msg}`);
    } else {
      try {
        const remoteTarget = `${config.GDRIVE_RCLONE_REMOTE.replace(/\/$/, "")}/${folderName}`;
        execFileSync("rclone", ["copy", reportDirAbs, remoteTarget], {
          encoding: "utf-8",
          timeout: 120_000,
          stdio: ["ignore", "pipe", "pipe"],
        });
        result.uploadedViaRclone = true;
        result.method = "rclone";
        logger.ok(`[Google Drive/rclone] Raport zsynchronizowany do: ${remoteTarget}`);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.warnings.push(`rclone copy nie powiodło się: ${msg}`);
        logger.error(`[Google Drive/rclone] ${msg}`);
        return result;
      }
    }
  }

  // 3. Antigravity `gdrive` CLI plugin (available inside Antigravity)
  if (config.GDRIVE_FOLDER_ID) {
    if (!hasBinary("gdrive", ["--version"])) {
      const msg =
        "Brak poświadczeń OAuth2 (GDRIVE_CLIENT_ID / GDRIVE_CLIENT_SECRET / GDRIVE_REFRESH_TOKEN) oraz brak CLI `gdrive` — pomijam upload na Google Drive. Uruchom `npm run radar:gdrive-auth` lokalnie, aby wygenerować token dla OVH.";
      result.warnings.push(msg);
      logger.warn(`[Google Drive] ${msg}`);
      return result;
    }

    try {
      const dayFolderId = cliEnsureSubfolder(config.GDRIVE_FOLDER_ID, folderName);
      const existingFiles = cliListChildren(dayFolderId);

      const htmlPath = path.join(reportDirAbs, "report.html");
      const mdPath = path.join(reportDirAbs, "report.md");
      const jsonPath = path.join(reportDirAbs, "report.json");

      if (fs.existsSync(mdPath)) {
        cliUploadFile(mdPath, dayFolderId, existingFiles, {
          uploadAsName: `Raport ${folderName}`,
          mimeType: "application/vnd.google-apps.document",
        });
        sleepSync(350);
        cliUploadFile(mdPath, dayFolderId, existingFiles);
        sleepSync(350);
      }

      if (fs.existsSync(htmlPath)) {
        cliUploadFile(htmlPath, dayFolderId, existingFiles);
        sleepSync(350);
      }

      if (fs.existsSync(jsonPath)) {
        cliUploadFile(jsonPath, dayFolderId, existingFiles);
        sleepSync(350);
      }

      const imagesDir = path.join(reportDirAbs, "images");
      if (fs.existsSync(imagesDir)) {
        const imgFiles = fs
          .readdirSync(imagesDir)
          .filter((f) => !f.startsWith("."))
          .sort();
        if (imgFiles.length > 0) {
          const driveImagesFolderId = cliEnsureSubfolder(dayFolderId, "images");
          const existingImgs = cliListChildren(driveImagesFolderId);
          for (const fileName of imgFiles) {
            const fullPath = path.join(imagesDir, fileName);
            if (!fs.statSync(fullPath).isFile()) continue;
            cliUploadFile(fullPath, driveImagesFolderId, existingImgs);
            sleepSync(300);
          }
        }
      }

      result.uploadedViaCli = true;
      result.method = "gdrive-cli";
      result.driveFolderId = dayFolderId;
      result.driveFolderUrl = `https://drive.google.com/drive/folders/${dayFolderId}`;
      logger.ok(`[Google Drive] Raport wysłany do: ${result.driveFolderUrl}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.warnings.push(`Upload na Google Drive nie powiódł się: ${msg}`);
      logger.warn(`[Google Drive] Błąd uploadu: ${msg}`);
    }
  }

  return result;
}
