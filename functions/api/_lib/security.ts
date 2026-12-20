import { Env, jsonResponse } from "./gemini.ts";

export interface RateLimitRule {
  id: string;
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const rateBuckets = new Map<string, BucketEntry>();
let lastPruneMs = 0;

function pruneOldBuckets(now: number, maxWindowMs: number): void {
  if (now - lastPruneMs < 60_000 && rateBuckets.size < 2000) return;
  lastPruneMs = now;
  const cutoff = now - maxWindowMs;
  for (const [key, entry] of rateBuckets.entries()) {
    const active = entry.timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      rateBuckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "unknown";
}

export function checkRateLimit(
  key: string,
  rule: RateLimitRule
): RateLimitResult {
  const now = Date.now();
  pruneOldBuckets(now, 10 * 60_000);

  const bucketKey = `${rule.id}:${key}`;
  const cutoff = now - rule.windowMs;
  const existing = rateBuckets.get(bucketKey);
  const recent = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (recent.length >= rule.maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + rule.windowMs - now) / 1000)
    );
    rateBuckets.set(bucketKey, { timestamps: recent });
    return {
      allowed: false,
      limit: rule.maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  rateBuckets.set(bucketKey, { timestamps: recent });
  return {
    allowed: true,
    limit: rule.maxRequests,
    remaining: Math.max(0, rule.maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function rateLimitErrorResponse(result: RateLimitResult): Response {
  return new Response(
    JSON.stringify({
      error: `Terlalu banyak permintaan dalam waktu singkat (429). Silakan tunggu ${result.retryAfterSeconds} detik sebelum mencoba lagi.`,
      code: "RATE_LIMITED",
      retryAfterSeconds: result.retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}

export function attachRateLimitHeaders(
  response: Response,
  result: RateLimitResult
): Response {
  const headers = new Headers(response.headers);
  headers.set("X-RateLimit-Limit", String(result.limit));
  headers.set("X-RateLimit-Remaining", String(result.remaining));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const DEFAULT_TURNSTILE_SITE_KEY = "0x4AAAAAAG5mCdkCuEpuH60a";
export const TURNSTILE_ACTION = "figxo_public_ai";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SITEVERIFY_TIMEOUT_MS = 8_000;

function isLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h === "::1";
}

function isAllowedTurnstileHostname(
  outcomeHostname: string,
  request: Request,
  env: Env
): boolean {
  const normalized = outcomeHostname.trim().toLowerCase();
  if (!normalized) return false;

  const requestHost = new URL(request.url).hostname.toLowerCase();
  if (isLocalHostname(normalized) && !isLocalHostname(requestHost)) {
    return false;
  }

  const configuredList = (env.TURNSTILE_ALLOWED_HOSTNAMES || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (configuredList.length > 0) {
    return configuredList.includes(normalized);
  }

  return normalized === requestHost;
}

export async function verifyTurnstileIfConfigured(
  request: Request,
  env: Env
): Promise<Response | null> {
  const secret = (env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secret) {
    // Turnstile is opt-in until TURNSTILE_SECRET_KEY is configured in Cloudflare Secrets.
    return null;
  }

  const token = (
    request.headers.get("x-turnstile-token") ||
    request.headers.get("cf-turnstile-response") ||
    ""
  ).trim();
  if (!token || token.length > 2048) {
    return jsonResponse(
      {
        error:
          "Verifikasi anti-bot (Turnstile) diperlukan. Muat ulang halaman atau selesaikan verifikasi keamanan lalu coba lagi.",
        code: "TURNSTILE_REQUIRED",
      },
      403
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SITEVERIFY_TIMEOUT_MS);

  try {
    const form = new FormData();
    form.append("secret", secret);
    form.append("response", token);
    form.append("idempotency_key", crypto.randomUUID());
    const ip = getClientIp(request);
    if (ip && ip !== "unknown") {
      form.append("remoteip", ip);
    }

    const resp = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    if (!resp.ok) {
      return jsonResponse(
        {
          error:
            "Layanan verifikasi anti-bot sedang sibuk. Silakan coba beberapa saat lagi.",
          code: "TURNSTILE_UNAVAILABLE",
        },
        503
      );
    }

    const outcome = (await resp.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
      "error-codes"?: string[];
    };
    if (!outcome.success) {
      return jsonResponse(
        {
          error:
            "Verifikasi anti-bot (Turnstile) tidak valid atau kedaluwarsa. Silakan coba lagi.",
          code: "TURNSTILE_INVALID",
        },
        403
      );
    }

    if (
      !outcome.hostname ||
      !isAllowedTurnstileHostname(outcome.hostname, request, env)
    ) {
      return jsonResponse(
        {
          error:
            "Token verifikasi anti-bot tidak cocok dengan domain aplikasi ini.",
          code: "TURNSTILE_INVALID",
        },
        403
      );
    }

    if (outcome.action && outcome.action !== TURNSTILE_ACTION) {
      return jsonResponse(
        {
          error:
            "Token verifikasi anti-bot tidak valid untuk tindakan ini.",
          code: "TURNSTILE_INVALID",
        },
        403
      );
    }

    return null;
  } catch {
    return jsonResponse(
      {
        error:
          "Gagal menghubungi layanan verifikasi anti-bot. Periksa koneksi lalu coba lagi.",
        code: "TURNSTILE_UNAVAILABLE",
      },
      503
    );
  } finally {
    clearTimeout(timer);
  }
}

export function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

export function enforceMaxBodyLength(
  fields: Array<{ name: string; value: unknown; max: number }>
): Response | null {
  for (const field of fields) {
    if (typeof field.value === "string" && field.value.length > field.max) {
      return jsonResponse(
        {
          error: `Input "${field.name}" melebihi batas maksimal ${field.max.toLocaleString("id-ID")} karakter.`,
          code: "INPUT_TOO_LONG",
        },
        400
      );
    }
  }
  return null;
}
