import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Router } from "express";
import multer from "multer";
import { UserRole } from "@prisma/client";
import { env } from "../env.js";
import { requireRole, resolveAuthUser } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME: Record<string, { prefix: "pdf" | "video" | "cover"; ext: string }> = {
  "application/pdf": { prefix: "pdf", ext: ".pdf" },
  "video/mp4": { prefix: "video", ext: ".mp4" },
  "video/webm": { prefix: "video", ext: ".webm" },
  "video/quicktime": { prefix: "video", ext: ".mov" },
  "image/jpeg": { prefix: "cover", ext: ".jpg" },
  "image/png": { prefix: "cover", ext: ".png" },
  "image/webp": { prefix: "cover", ext: ".webp" },
};

const EXT_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const info = ALLOWED_MIME[file.mimetype];
    const prefix = info?.prefix ?? "file";
    const ext = info?.ext ?? path.extname(file.originalname).toLowerCase();
    const randomId = crypto.randomBytes(12).toString("hex");
    cb(null, `${prefix}-${Date.now()}-${randomId}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 250 * 1024 * 1024, // 250 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      cb(new Error("Nieobsługiwany format pliku. Dozwolone: PDF, MP4, WebM, MOV, JPG, PNG, WebP."));
      return;
    }
    cb(null, true);
  },
});

export const uploadRouter = Router();

uploadRouter.post(
  "/",
  requireRole(UserRole.ADMIN, UserRole.EDITOR),
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || "Błąd podczas przesyłania pliku" });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: "Nie wybrano pliku" });
        return;
      }

      res.status(201).json({
        data: {
          url: `/api/media/${req.file.filename}`,
          fileName: req.file.originalname,
          storedName: req.file.filename,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
        },
      });
    });
  },
);

export const mediaRouter = Router();

mediaRouter.get("/:filename", async (req, res, next) => {
  try {
    const safeName = path.basename(req.params.filename);
    if (!safeName || safeName !== req.params.filename || safeName.includes("..")) {
      res.status(400).json({ error: "Nieprawidłowa nazwa pliku" });
      return;
    }

    const fullPath = path.join(env.UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ error: "Plik nie istnieje" });
      return;
    }

    const isCover = safeName.startsWith("cover-");
    const ext = path.extname(safeName).toLowerCase();
    const mimeType = EXT_TO_MIME[ext] ?? "application/octet-stream";

    // Block cross-site hotlinking for protected media
    const fetchSite = req.headers["sec-fetch-site"];
    if (!isCover && fetchSite === "cross-site") {
      res.status(403).json({ error: "Hotlinking zablokowany" });
      return;
    }

    if (!isCover) {
      const user = await resolveAuthUser(req);
      if (!user) {
        res.status(401).json({ error: "Brak dostępu do materiału" });
        return;
      }

      const isStaff = user.role === UserRole.ADMIN || user.role === UserRole.EDITOR;
      if (!isStaff) {
        const mediaUrl = `/api/media/${safeName}`;
        const [matchingEpisode, matchingMaterial] = await Promise.all([
          prisma.trainingEpisode.findFirst({
            where: { videoUrl: mediaUrl },
            select: { trainingId: true, isFreePreview: true },
          }),
          prisma.trainingMaterial.findFirst({
            where: { fileUrl: mediaUrl },
            select: { trainingId: true },
          }),
        ]);

        const trainingId = matchingEpisode?.trainingId ?? matchingMaterial?.trainingId;
        const isFreePreview = Boolean(matchingEpisode?.isFreePreview);

        if (!isFreePreview) {
          if (!trainingId) {
            res.status(403).json({ error: "Brak uprawnień do tego materiału" });
            return;
          }
          const enrollment = await prisma.courseEnrollment.findUnique({
            where: { userId_trainingId: { userId: user.id, trainingId } },
            select: { id: true, expiresAt: true },
          });
          if (!enrollment || (enrollment.expiresAt && enrollment.expiresAt < new Date())) {
            res.status(403).json({ error: "Wymagany aktywny dostęp do szkolenia" });
            return;
          }
        }
      }

      res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
    } else {
      res.setHeader("Cache-Control", "public, max-age=604800");
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", mimeType);

    const stat = fs.statSync(fullPath);
    const range = req.headers.range;

    if (range && mimeType.startsWith("video/")) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 2 * 1024 * 1024 - 1, stat.size - 1);

      if (Number.isNaN(start) || start >= stat.size || end >= stat.size) {
        res.status(416).setHeader("Content-Range", `bytes */${stat.size}`).end();
        return;
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": mimeType,
        "Content-Disposition": "inline",
      });

      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }

    res.setHeader("Content-Length", stat.size);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
    fs.createReadStream(fullPath).pipe(res);
  } catch (error) {
    next(error);
  }
});
