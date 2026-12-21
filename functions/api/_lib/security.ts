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

export const SHARED_RATE_RULES = {
  globalIp: { id: "global-ip", windowMs: 60_000, maxRequests: 120 },
  health: { id: "health", windowMs: 60_000, maxRequests: 60 },
  lookupMinute: { id: "lookup-min", windowMs: 60_000, maxRequests: 15 },
  lookupBurst: { id: "lookup-10m", windowMs: 10 * 60_000, maxRequests: 60 },
  publicAiMinute: { id: "ai-min", windowMs: 60_000, maxRequests: 8 },
  publicAiBurst: { id: "ai-10m", windowMs: 10 * 60_000, maxRequests: 30 },
  vaultUidMinute: { id: "vault-uid-min", windowMs: 60_000, maxRequests: 12 },
  vaultUidBurst: { id: "vault-uid-10m", windowMs: 10 * 60_000, maxRequests: 40 },
  vaultIp: { id: "vault-ip", windowMs: 60_000, maxRequests: 20 },
} as const;

export const ALLOWED_VAULT_MODELS = new Set([
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
]);

const ALLOWED_GEO_CODES_REGEX = /^[A-Za-z]{2,10}$/;
const MAX_QUERY_STRING_LEN = 1024;
const MAX_RATE_BUCKETS = 10_000;
const MAX_NUMERIC_VALUE = 1_000_000_000_000;

interface BucketEntry {
  timestamps: number[];
  windowMs: number;
}

const rateBuckets = new Map<string, BucketEntry>();
let lastPruneMs = 0;

function pruneOldBuckets(now: number): void {
  if (now - lastPruneMs < 60_000 && rateBuckets.size < 2000) return;
  lastPruneMs = now;
  for (const [key, entry] of rateBuckets.entries()) {
    const cutoff = now - entry.windowMs;
    const active = entry.timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      rateBuckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    const excess = rateBuckets.size - MAX_RATE_BUCKETS;
    let removed = 0;
    for (const key of rateBuckets.keys()) {
      rateBuckets.delete(key);
      removed++;
      if (removed >= excess) break;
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
  pruneOldBuckets(now);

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
    rateBuckets.set(bucketKey, { timestamps: recent, windowMs: rule.windowMs });
    return {
      allowed: false,
      limit: rule.maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  rateBuckets.set(bucketKey, { timestamps: recent, windowMs: rule.windowMs });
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

export function clampFiniteNumber(
  value: unknown,
  fallback: number,
  min = 0,
  max = MAX_NUMERIC_VALUE
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function enforceMaxBodyLength(
  fields: Array<{ name: string; value: unknown; max: number }>
): Response | null {
  for (const field of fields) {
    if (field.value === undefined || field.value === null) continue;
    if (typeof field.value !== "string") {
      return jsonResponse(
        {
          error: `Input "${field.name}" harus berupa teks (string).`,
          code: "INVALID_TYPE",
        },
        400
      );
    }
    if (field.value.length > field.max) {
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

function checkOptionalEnum(
  name: string,
  value: unknown,
  allowed: ReadonlySet<string>
): Response | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    return jsonResponse(
      { error: `Input "${name}" harus berupa teks.`, code: "INVALID_TYPE" },
      400
    );
  }
  if (!allowed.has(value)) {
    return jsonResponse(
      { error: `Nilai "${name}" tidak valid.`, code: "INVALID_ENUM" },
      400
    );
  }
  return null;
}

function checkOptionalBoolean(name: string, value: unknown): Response | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "boolean") {
    return jsonResponse(
      { error: `Input "${name}" harus berupa boolean.`, code: "INVALID_TYPE" },
      400
    );
  }
  return null;
}

function checkOptionalNumber(
  name: string,
  value: unknown,
  min = 0,
  max = MAX_NUMERIC_VALUE
): Response | null {
  if (value === undefined || value === null || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    !Number.isFinite(num) ||
    num < min ||
    num > max
  ) {
    return jsonResponse(
      {
        error: `Input "${name}" harus berupa angka valid (${min}–${max.toLocaleString("id-ID")}).`,
        code: "INVALID_NUMBER",
      },
      400
    );
  }
  return null;
}

function checkStringArrayLengths(
  name: string,
  value: unknown,
  maxItems: number,
  maxItemLen: number
): Response | null {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value)) {
    return jsonResponse(
      { error: `Input "${name}" harus berupa array.`, code: "INVALID_TYPE" },
      400
    );
  }
  if (value.length > maxItems) {
    return jsonResponse(
      {
        error: `Input "${name}" melebihi batas maksimal ${maxItems} item.`,
        code: "INPUT_TOO_LONG",
      },
      400
    );
  }
  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    if (typeof item !== "string") {
      return jsonResponse(
        {
          error: `Item "${name}[${i}]" harus berupa teks (string).`,
          code: "INVALID_TYPE",
        },
        400
      );
    }
    if (item.length > maxItemLen) {
      return jsonResponse(
        {
          error: `Item "${name}[${i}]" melebihi batas maksimal ${maxItemLen.toLocaleString("id-ID")} karakter.`,
          code: "INPUT_TOO_LONG",
        },
        400
      );
    }
  }
  return null;
}

function checkRecordStringLengths(
  name: string,
  value: unknown,
  maxKeys: number,
  maxValLen: number
): Response | null {
  if (value === undefined || value === null) return null;
  if (!isPlainObject(value)) {
    return jsonResponse(
      { error: `Input "${name}" harus berupa objek.`, code: "INVALID_TYPE" },
      400
    );
  }
  const entries = Object.entries(value);
  if (entries.length > maxKeys) {
    return jsonResponse(
      {
        error: `Input "${name}" melebihi batas maksimal ${maxKeys} entri.`,
        code: "INPUT_TOO_LONG",
      },
      400
    );
  }
  for (const [k, v] of entries) {
    if (k.length > 64) {
      return jsonResponse(
        {
          error: `Kunci pada "${name}" terlalu panjang (maks 64 karakter).`,
          code: "INPUT_TOO_LONG",
        },
        400
      );
    }
    if (v === undefined || v === null) continue;
    if (typeof v !== "string") {
      return jsonResponse(
        {
          error: `Isi "${name}.${k}" harus berupa teks (string).`,
          code: "INVALID_TYPE",
        },
        400
      );
    }
    if (v.length > maxValLen) {
      return jsonResponse(
        {
          error: `Isi "${name}.${k}" melebihi batas maksimal ${maxValLen.toLocaleString("id-ID")} karakter.`,
          code: "INPUT_TOO_LONG",
        },
        400
      );
    }
  }
  return null;
}

function checkGeoField(value: unknown): Response | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    return jsonResponse(
      { error: 'Input "geo" harus berupa teks.', code: "INVALID_TYPE" },
      400
    );
  }
  if (value.length > 10 || !ALLOWED_GEO_CODES_REGEX.test(value.trim())) {
    return jsonResponse(
      {
        error: 'Input "geo" tidak valid (gunakan kode wilayah 2 huruf seperti ID atau US).',
        code: "INVALID_INPUT",
      },
      400
    );
  }
  return null;
}

const LANG_ID_EN = new Set(["id", "en"]);
const LANG_ID_EN_BI = new Set(["id", "en", "bilingual"]);
const CURRENCY_SET = new Set(["USD", "IDR"]);
const MARKET_SET = new Set(["ID", "Global"]);
const FOCUS_SET = new Set(["all", "reader", "it"]);
const MARKET_OVERRIDE_SET = new Set(["auto", "id", "en"]);
const LINK_MODE_SET = new Set(["own-blogs", "partner-blogs", "both"]);
const HISTORY_ROLE_SET = new Set(["user", "gemini"]);

export function validateApiQueryParams(
  pathname: string,
  url: URL
): Response | null {
  if (url.search.length > MAX_QUERY_STRING_LEN) {
    return jsonResponse(
      {
        error: `Query string melebihi batas maksimal ${MAX_QUERY_STRING_LEN} karakter.`,
        code: "QUERY_TOO_LONG",
      },
      400
    );
  }

  if (pathname === "/api/google-trends/live") {
    const geo = url.searchParams.get("geo");
    if (geo !== null && geo !== "") {
      if (geo.length > 10 || !ALLOWED_GEO_CODES_REGEX.test(geo.trim())) {
        return jsonResponse(
          {
            error: 'Parameter "geo" tidak valid (maks 10 huruf, contoh: ID atau US).',
            code: "INVALID_QUERY",
          },
          400
        );
      }
    }
  } else if (
    pathname === "/api/domains/check-age" ||
    pathname === "/api/domains/footprint-audit"
  ) {
    const domain = url.searchParams.get("domain");
    if (domain !== null && domain.length > 253) {
      return jsonResponse(
        {
          error: 'Parameter "domain" melebihi batas maksimal 253 karakter.',
          code: "INPUT_TOO_LONG",
        },
        400
      );
    }
  }

  return null;
}

export async function readBoundedJsonBody(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const clHeader = request.headers.get("content-length");
  if (clHeader !== null && clHeader.trim() !== "") {
    const cl = Number(clHeader);
    if (!Number.isFinite(cl) || cl < 0) {
      return {
        ok: false,
        response: jsonResponse(
          { error: "Header Content-Length tidak valid.", code: "INVALID_HEADER" },
          400
        ),
      };
    }
    if (cl > maxBytes) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: `Ukuran payload terlalu besar (maks ${Math.round(maxBytes / 1024)}KB).`,
            code: "PAYLOAD_TOO_LARGE",
          },
          413
        ),
      };
    }
  }

  const cloned = request.clone();
  const bodyStream = cloned.body;
  let bytes: Uint8Array;

  if (!bodyStream) {
    const ab = await cloned.arrayBuffer();
    if (ab.byteLength > maxBytes) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: `Ukuran payload terlalu besar (maks ${Math.round(maxBytes / 1024)}KB).`,
            code: "PAYLOAD_TOO_LARGE",
          },
          413
        ),
      };
    }
    bytes = new Uint8Array(ab);
  } else {
    const reader = bodyStream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return {
            ok: false,
            response: jsonResponse(
              {
                error: `Ukuran payload terlalu besar (maks ${Math.round(maxBytes / 1024)}KB).`,
                code: "PAYLOAD_TOO_LARGE",
              },
              413
            ),
          };
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  }

  const text = new TextDecoder().decode(bytes);
  if (!text.trim()) {
    return { ok: true, data: {} };
  }

  try {
    const parsed: unknown = JSON.parse(text);
    if (!isPlainObject(parsed)) {
      return {
        ok: false,
        response: jsonResponse(
          { error: "Body JSON harus berupa objek.", code: "INVALID_BODY" },
          400
        ),
      };
    }
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: jsonResponse(
        { error: "Format JSON request tidak valid.", code: "INVALID_JSON" },
        400
      ),
    };
  }
}

export function validateApiBodyLengths(
  pathname: string,
  rawBody: unknown
): Response | null {
  if (!isPlainObject(rawBody)) {
    return jsonResponse(
      { error: "Body JSON harus berupa objek.", code: "INVALID_BODY" },
      400
    );
  }
  const b = rawBody;

  switch (pathname) {
    case "/api/analyze-article":
      return (
        enforceMaxBodyLength([
          { name: "title", value: b.title, max: 300 },
          { name: "url", value: b.url, max: 600 },
          { name: "niche", value: b.niche, max: 200 },
          { name: "contentSnippet", value: b.contentSnippet, max: 5000 },
        ]) ||
        checkOptionalNumber("monthlyViews", b.monthlyViews) ||
        checkOptionalNumber("currentRpmIdr", b.currentRpmIdr) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/trend-radar":
      return (
        enforceMaxBodyLength([{ name: "niche", value: b.niche, max: 300 }]) ||
        checkOptionalEnum("market", b.market, MARKET_SET) ||
        checkOptionalEnum("focus", b.focus, FOCUS_SET) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/adsense-audit":
      return (
        enforceMaxBodyLength([{ name: "niches", value: b.niches, max: 500 }]) ||
        checkOptionalEnum("primaryLanguage", b.primaryLanguage, LANG_ID_EN_BI) ||
        checkOptionalNumber("monthlyTargetIdr", b.monthlyTargetIdr) ||
        checkOptionalEnum("currency", b.currency, CURRENCY_SET) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN)
      );
    case "/api/generate-widget":
      return (
        enforceMaxBodyLength([
          { name: "widgetIdea", value: b.widgetIdea, max: 1500 },
          { name: "niche", value: b.niche, max: 200 },
        ]) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/generate-brief":
      return (
        enforceMaxBodyLength([
          { name: "topic", value: b.topic, max: 400 },
          { name: "niche", value: b.niche, max: 200 },
          { name: "targetAudience", value: b.targetAudience, max: 300 },
          { name: "monetizationGoal", value: b.monetizationGoal, max: 300 },
        ]) ||
        checkStringArrayLengths("existingTitles", b.existingTitles, 50, 250) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/ai-replacement-warning":
      return (
        enforceMaxBodyLength([
          { name: "title", value: b.title, max: 300 },
          { name: "targetKeyword", value: b.targetKeyword, max: 250 },
          { name: "niche", value: b.niche, max: 200 },
          { name: "draftContent", value: b.draftContent, max: 8000 },
        ]) ||
        checkStringArrayLengths("uniqueAssets", b.uniqueAssets, 20, 200) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/microtool-opportunities":
      return (
        enforceMaxBodyLength([
          { name: "domainOrSubdomain", value: b.domainOrSubdomain, max: 253 },
          { name: "topicTheme", value: b.topicTheme, max: 300 },
          { name: "articleTitle", value: b.articleTitle, max: 300 },
          { name: "goalFocus", value: b.goalFocus, max: 250 },
        ]) ||
        checkOptionalEnum("marketLanguage", b.marketLanguage, LANG_ID_EN_BI) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/google-trends/recommend": {
      const baseErr =
        enforceMaxBodyLength([{ name: "niches", value: b.niches, max: 500 }]) ||
        checkGeoField(b.geo) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN);
      if (baseErr) return baseErr;
      if (b.trendItems !== undefined && b.trendItems !== null) {
        if (!Array.isArray(b.trendItems)) {
          return jsonResponse(
            { error: 'Input "trendItems" harus berupa array.', code: "INVALID_TYPE" },
            400
          );
        }
        if (b.trendItems.length > 25) {
          return jsonResponse(
            {
              error: 'Input "trendItems" melebihi batas maksimal 25 item.',
              code: "INPUT_TOO_LONG",
            },
            400
          );
        }
        for (let i = 0; i < b.trendItems.length; i++) {
          const item = b.trendItems[i];
          if (!isPlainObject(item)) {
            return jsonResponse(
              {
                error: `Item "trendItems[${i}]" harus berupa objek.`,
                code: "INVALID_TYPE",
              },
              400
            );
          }
          const itemErr = enforceMaxBodyLength([
            { name: `trendItems[${i}].title`, value: item.title, max: 200 },
            {
              name: `trendItems[${i}].approxTraffic`,
              value: item.approxTraffic,
              max: 60,
            },
            { name: `trendItems[${i}].pubDate`, value: item.pubDate, max: 80 },
            {
              name: `trendItems[${i}].newsTitle`,
              value: item.newsTitle,
              max: 300,
            },
            {
              name: `trendItems[${i}].newsSource`,
              value: item.newsSource,
              max: 150,
            },
            {
              name: `trendItems[${i}].newsUrl`,
              value: item.newsUrl,
              max: 1000,
            },
            {
              name: `trendItems[${i}].exploreUrl`,
              value: item.exploreUrl,
              max: 1000,
            },
          ]);
          if (itemErr) return itemErr;
        }
      }
      return null;
    }
    case "/api/google-trends/validate":
      return (
        enforceMaxBodyLength([{ name: "niche", value: b.niche, max: 200 }]) ||
        checkGeoField(b.geo) ||
        checkStringArrayLengths("ideas", b.ideas, 10, 250) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/google-trends/balance":
      return (
        enforceMaxBodyLength([
          { name: "niche", value: b.niche, max: 200 },
          { name: "spikeTopic", value: b.spikeTopic, max: 250 },
          { name: "evergreenTopic", value: b.evergreenTopic, max: 250 },
        ]) ||
        checkGeoField(b.geo) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/link-architect/internal": {
      const baseErr =
        enforceMaxBodyLength([
          { name: "architectureModel", value: b.architectureModel, max: 200 },
          { name: "targetPillar", value: b.targetPillar, max: 300 },
          { name: "blogNicheSummary", value: b.blogNicheSummary, max: 300 },
        ]) || checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN);
      if (baseErr) return baseErr;
      if (b.articlesList !== undefined && b.articlesList !== null) {
        if (!Array.isArray(b.articlesList)) {
          return jsonResponse(
            {
              error: 'Input "articlesList" harus berupa array.',
              code: "INVALID_TYPE",
            },
            400
          );
        }
        if (b.articlesList.length > 50) {
          return jsonResponse(
            {
              error: 'Input "articlesList" melebihi batas maksimal 50 artikel.',
              code: "INPUT_TOO_LONG",
            },
            400
          );
        }
        for (let i = 0; i < b.articlesList.length; i++) {
          const item = b.articlesList[i];
          if (!isPlainObject(item)) {
            return jsonResponse(
              {
                error: `Item "articlesList[${i}]" harus berupa objek.`,
                code: "INVALID_TYPE",
              },
              400
            );
          }
          const itemErr =
            enforceMaxBodyLength([
              { name: `articlesList[${i}].title`, value: item.title, max: 300 },
              { name: `articlesList[${i}].niche`, value: item.niche, max: 150 },
            ]) ||
            checkOptionalNumber(
              `articlesList[${i}].monthlyViews`,
              item.monthlyViews
            ) ||
            checkOptionalNumber(
              `articlesList[${i}].currentRpmIdr`,
              item.currentRpmIdr
            );
          if (itemErr) return itemErr;
        }
      }
      return null;
    }
    case "/api/link-architect/network":
      return (
        enforceMaxBodyLength([
          {
            name: "ownBlogsDescription",
            value: b.ownBlogsDescription,
            max: 1500,
          },
          { name: "partnerProfile", value: b.partnerProfile, max: 1000 },
          { name: "collaborationGoal", value: b.collaborationGoal, max: 1000 },
        ]) ||
        checkOptionalEnum("mode", b.mode, LINK_MODE_SET) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/domains/serp-grounding":
      return (
        enforceMaxBodyLength([
          { name: "domain", value: b.domain, max: 253 },
          { name: "mainKeyword", value: b.mainKeyword, max: 150 },
          { name: "niche", value: b.niche, max: 200 },
          { name: "concept", value: b.concept, max: 500 },
        ]) ||
        checkOptionalBoolean("forceRefresh", b.forceRefresh) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/domains/future-blueprint":
      return (
        enforceMaxBodyLength([
          { name: "domain", value: b.domain, max: 300 },
          { name: "nicheHint", value: b.nicheHint, max: 220 },
          { name: "extraContext", value: b.extraContext, max: 600 },
        ]) ||
        checkOptionalEnum(
          "marketOverride",
          b.marketOverride,
          MARKET_OVERRIDE_SET
        ) ||
        checkOptionalEnum("uiLanguage", b.uiLanguage, LANG_ID_EN)
      );
    case "/api/vault/synthesize":
      return (
        enforceMaxBodyLength([
          { name: "domain", value: b.domain, max: 253 },
          { name: "title", value: b.title, max: 220 },
          { name: "promptText", value: b.promptText, max: 20000 },
          { name: "personalNotes", value: b.personalNotes, max: 30000 },
        ]) ||
        checkRecordStringLengths("answers", b.answers, 12, 50000) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN) ||
        checkOptionalEnum(
          "preferredModel",
          b.preferredModel,
          ALLOWED_VAULT_MODELS
        )
      );
    case "/api/vault/consult": {
      const baseErr =
        enforceMaxBodyLength([
          { name: "domain", value: b.domain, max: 253 },
          { name: "title", value: b.title, max: 220 },
          { name: "promptText", value: b.promptText, max: 20000 },
          { name: "geminiSynthesis", value: b.geminiSynthesis, max: 40000 },
          { name: "personalNotes", value: b.personalNotes, max: 30000 },
          { name: "question", value: b.question, max: 4000 },
        ]) ||
        checkRecordStringLengths("answers", b.answers, 12, 50000) ||
        checkOptionalEnum("language", b.language, LANG_ID_EN) ||
        checkOptionalEnum(
          "preferredModel",
          b.preferredModel,
          ALLOWED_VAULT_MODELS
        );
      if (baseErr) return baseErr;
      if (b.history !== undefined && b.history !== null) {
        if (!Array.isArray(b.history)) {
          return jsonResponse(
            { error: 'Input "history" harus berupa array.', code: "INVALID_TYPE" },
            400
          );
        }
        if (b.history.length > 40) {
          return jsonResponse(
            {
              error: 'Input "history" melebihi batas maksimal 40 pesan.',
              code: "INPUT_TOO_LONG",
            },
            400
          );
        }
        for (let i = 0; i < b.history.length; i++) {
          const msg = b.history[i];
          if (!isPlainObject(msg)) {
            return jsonResponse(
              {
                error: `Item "history[${i}]" harus berupa objek.`,
                code: "INVALID_TYPE",
              },
              400
            );
          }
          const msgErr =
            checkOptionalEnum(
              `history[${i}].role`,
              msg.role,
              HISTORY_ROLE_SET
            ) ||
            enforceMaxBodyLength([
              { name: `history[${i}].content`, value: msg.content, max: 10000 },
            ]);
          if (msgErr) return msgErr;
        }
      }
      return null;
    }
    default:
      return null;
  }
}
