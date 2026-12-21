export const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 KamiSenseiRadar/1.0";

export interface FetchTextResult {
  ok: boolean;
  status: number;
  finalUrl: string;
  contentType: string;
  text: string;
}

export async function fetchText(
  url: string,
  options: { timeoutMs?: number; headers?: Record<string, string> } = {}
): Promise<FetchTextResult> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,application/rss+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "pl,ja;q=0.9,en-US;q=0.8,en;q=0.7",
        ...options.headers,
      },
    });

    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      finalUrl: response.url || url,
      contentType: response.headers.get("content-type") ?? "",
      text,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves redirect wrapper URLs (e.g. vertexaisearch grounding redirects) to final publisher URLs.
 */
export async function resolveRedirectUrl(
  url: string,
  timeoutMs = 8_000
): Promise<string> {
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "text/html,*/*;q=0.8",
      },
    });
    // Consume nothing extra; abort body read quickly
    await res.body?.cancel().catch(() => {});
    return res.url || url;
  } catch {
    return url;
  }
}

/**
 * Decodes Google News RSS wrapper URLs (https://news.google.com/rss/articles/CBMi...)
 * into the actual publisher article URL so reports show clean links and can fetch og:image.
 */
export async function decodeGoogleNewsUrl(
  googleNewsUrl: string,
  timeoutMs = 10_000
): Promise<string> {
  if (!googleNewsUrl.includes("news.google.com/")) {
    return googleNewsUrl;
  }

  try {
    const parsed = new URL(googleNewsUrl);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const articlesIdx = parts.findIndex((p) => p === "articles" || p === "read");
    if (articlesIdx === -1 || !parts[articlesIdx + 1]) {
      return googleNewsUrl;
    }
    const base64Str = parts[articlesIdx + 1];

    // Step 1: Try legacy base64 direct decode (some older tokens embed the URL directly)
    try {
      const normalized = base64Str.replace(/-/g, "+").replace(/_/g, "/");
      const raw = Buffer.from(normalized, "base64").toString("latin1");
      const httpMatch = raw.match(/https?:\/\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]+/);
      if (
        httpMatch?.[0] &&
        !httpMatch[0].includes("news.google.com") &&
        !raw.includes("AU_yqL")
      ) {
        return httpMatch[0];
      }
    } catch {
      // Fall through to batchexecute decode
    }

    // Step 2: Modern Google News AU_yqL tokens — fetch signature & timestamp from article wrapper
    const articlePageUrl = `https://news.google.com/articles/${base64Str}`;
    const pageRes = await fetch(articlePageUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "text/html,*/*;q=0.8",
      },
    });
    if (!pageRes.ok) return googleNewsUrl;
    const html = await pageRes.text();

    const sigMatch = html.match(/data-n-a-sg="([^"]+)"/);
    const tsMatch = html.match(/data-n-a-ts="([^"]+)"/);
    if (!sigMatch?.[1] || !tsMatch?.[1]) {
      return googleNewsUrl;
    }

    const innerPayload = JSON.stringify([
      "garturlreq",
      [
        ["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1],
        "X",
        "X",
        1,
        [1, 1, 1],
        1,
        1,
        null,
        0,
        0,
        null,
        0,
      ],
      base64Str,
      Number(tsMatch[1]),
      sigMatch[1],
    ]);

    const outerPayload = JSON.stringify([[["Fbv4je", innerPayload]]]);
    const body = new URLSearchParams({ "f.req": outerPayload }).toString();

    const rpcRes = await fetch(
      "https://news.google.com/_/DotsSplashUi/data/batchexecute",
      {
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "User-Agent": DEFAULT_USER_AGENT,
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body,
      }
    );
    if (!rpcRes.ok) return googleNewsUrl;
    const rpcText = await rpcRes.text();

    // Response contains escaped JSON array: ["garturlres","https://publisher.com/...",1]
    const match = rpcText.match(/garturlres\\",\\"(https?:\/\/[^\\"]+)\\"/);
    if (match?.[1]) {
      return match[1].replace(/\\u003d/g, "=").replace(/\\u0026/g, "&");
    }
  } catch {
    // Graceful fallback to original link
  }

  return googleNewsUrl;
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;

  async function runner() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    runner()
  );
  await Promise.all(workers);
  return results;
}
