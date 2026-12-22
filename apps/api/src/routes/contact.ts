import crypto from "crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { env } from "../env.js";
import { isSmtpConfigured, sendContactEmail } from "../lib/mailer.js";
import { prisma } from "../lib/prisma.js";

export const contactRouter = Router();

const CHALLENGE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MIN_HUMAN_FILL_MS = 2000; // 2 seconds minimum between opening form and submit
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;

const usedNonces = new Map<string, number>();
const rateLimitBuckets = new Map<string, number[]>();

function pruneMaps(now: number) {
  for (const [nonce, expiresAt] of usedNonces.entries()) {
    if (expiresAt <= now) usedNonces.delete(nonce);
  }
  for (const [ip, timestamps] of rateLimitBuckets.entries()) {
    const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (recent.length === 0) {
      rateLimitBuckets.delete(ip);
    } else {
      rateLimitBuckets.set(ip, recent);
    }
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function checkRateLimit(ip: string, now: number): { allowed: boolean; retryAfterSec: number } {
  pruneMaps(now);
  const timestamps = rateLimitBuckets.get(ip) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitBuckets.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

interface ChallengePayload {
  a: number;
  b: number;
  answer: number;
  issuedAt: number;
  nonce: string;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(`contact-challenge:${payloadB64}`)
    .digest("base64url");
}

function createChallenge() {
  const a = crypto.randomInt(2, 10);
  const b = crypto.randomInt(1, 10);
  const payload: ChallengePayload = {
    a,
    b,
    answer: a + b,
    issuedAt: Date.now(),
    nonce: crypto.randomBytes(12).toString("hex"),
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(payloadB64);

  return {
    question: `${a} + ${b}`,
    token: `${payloadB64}.${signature}`,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  };
}

function verifyChallengeToken(token: string): ChallengePayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Partial<ChallengePayload>;
    if (
      typeof parsed.answer !== "number" ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.nonce !== "string"
    ) {
      return null;
    }
    return parsed as ChallengePayload;
  } catch {
    return null;
  }
}

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(120, "Name is too long (max 120 characters)."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(160, "Email address is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Please write a message (at least 10 characters).")
    .max(3000, "Message is too long (max 3000 characters)."),
  website: z.string().max(200).optional().default(""),
  challengeToken: z.string().min(10, "Security challenge expired. Please refresh."),
  challengeAnswer: z.coerce.number().int("Please enter a valid number for the security check."),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Please accept the Privacy Policy before sending." }),
  }),
});

contactRouter.get("/challenge", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ data: createChallenge() });
});

contactRouter.post("/", async (req, res, next) => {
  try {
    const now = Date.now();
    const ip = getClientIp(req);

    const rate = checkRateLimit(ip, now);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSec));
      res.status(429).json({
        error: "Too many messages sent recently. Please try again in a few minutes.",
      });
      return;
    }

    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const firstFieldError = Object.values(flat.fieldErrors).flat()[0];
      res.status(400).json({
        error: firstFieldError || "Please check the highlighted fields.",
        details: flat.fieldErrors,
      });
      return;
    }

    const { name, email, message, website, challengeToken, challengeAnswer } = parsed.data;

    // Honeypot check: silently accept without storing or emailing to deter bots
    if (website.trim().length > 0) {
      res.status(200).json({
        data: {
          ok: true,
          to: env.CONTACT_TO_EMAIL,
        },
      });
      return;
    }

    const challenge = verifyChallengeToken(challengeToken);
    if (!challenge) {
      res.status(400).json({
        error: "Security verification token is invalid. Please refresh and try again.",
        code: "INVALID_CHALLENGE",
      });
      return;
    }

    if (now - challenge.issuedAt > CHALLENGE_TTL_MS) {
      res.status(400).json({
        error: "Security verification expired. Please try the new question.",
        code: "EXPIRED_CHALLENGE",
      });
      return;
    }

    if (usedNonces.has(challenge.nonce)) {
      res.status(400).json({
        error: "This verification check was already used. Please try the new question.",
        code: "REUSED_CHALLENGE",
      });
      return;
    }

    if (now - challenge.issuedAt < MIN_HUMAN_FILL_MS) {
      res.status(400).json({
        error: "Form was submitted too quickly. Please wait a moment and try again.",
        code: "TOO_FAST",
      });
      return;
    }

    if (challengeAnswer !== challenge.answer) {
      res.status(400).json({
        error: "Incorrect security verification answer. Please try again.",
        code: "WRONG_ANSWER",
      });
      return;
    }

    // Consume nonce after passing verification so token cannot be replayed
    usedNonces.set(challenge.nonce, challenge.issuedAt + CHALLENGE_TTL_MS);

    let requestId: string | null = null;
    try {
      const saved = await prisma.consultationRequest.create({
        data: {
          name,
          email,
          message,
          source: "footer-contact",
        },
        select: { id: true },
      });
      requestId = saved.id;
    } catch (dbError) {
      console.error("[contact] Failed to persist contact message in database:", dbError);
    }

    try {
      const mailResult = await sendContactEmail({
        name,
        email,
        message,
        requestId,
        ip,
      });

      if (!mailResult.sent && env.NODE_ENV === "production" && !requestId) {
        res.status(503).json({
          error: `Contact service is temporarily unavailable. Please email ${env.CONTACT_TO_EMAIL} directly.`,
        });
        return;
      }

      res.status(201).json({
        data: {
          id: requestId,
          to: env.CONTACT_TO_EMAIL,
          delivered: mailResult.sent,
          smtpConfigured: isSmtpConfigured(),
        },
      });
    } catch (mailError) {
      console.error("[contact] Failed to send contact email via SMTP:", mailError);
      res.status(502).json({
        error: `Could not deliver your email right now. Please contact us directly at ${env.CONTACT_TO_EMAIL}.`,
      });
    }
  } catch (error) {
    next(error);
  }
});
