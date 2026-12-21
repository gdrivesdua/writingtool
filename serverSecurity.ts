import type { NextFunction, Request as ExpressRequest, Response as ExpressResponse } from "express";
import type { Env } from "./functions/api/_lib/gemini.ts";
import { verifyFirebaseIdToken } from "./functions/api/_lib/firebaseAuth.ts";
import {
  DEFAULT_TURNSTILE_SITE_KEY,
  SHARED_RATE_RULES,
  TURNSTILE_ACTION,
  checkRateLimit,
  getClientIp,
  rateLimitErrorResponse,
  validateApiBodyLengths,
  validateApiQueryParams,
  verifyTurnstileIfConfigured,
} from "./functions/api/_lib/security.ts";

type RouteTier = "health" | "lookup" | "public-ai" | "vault";

interface RouteSecurityRule {
  tier: RouteTier;
  maxBodyBytes?: number;
}

const ROUTE_RULES: Record<string, RouteSecurityRule> = {
  "/api/health": { tier: "health" },
  "/api/security-config": { tier: "health" },
  "/api/google-trends/live": { tier: "lookup" },
  "/api/domains/check-age": { tier: "lookup" },
  "/api/domains/footprint-audit": { tier: "lookup" },
  "/api/analyze-article": { tier: "public-ai", maxBodyBytes: 256 * 1024 },
  "/api/trend-radar": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/adsense-audit": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/generate-widget": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/generate-brief": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/google-trends/recommend": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/google-trends/validate": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/google-trends/balance": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/ai-replacement-warning": { tier: "public-ai", maxBodyBytes: 256 * 1024 },
  "/api/link-architect/internal": { tier: "public-ai", maxBodyBytes: 256 * 1024 },
  "/api/link-architect/network": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/domains/serp-grounding": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/microtool-opportunities": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/domains/future-blueprint": { tier: "public-ai", maxBodyBytes: 128 * 1024 },
  "/api/vault/synthesize": { tier: "vault", maxBodyBytes: 512 * 1024 },
  "/api/vault/consult": { tier: "vault", maxBodyBytes: 512 * 1024 },
};

function getProcessEnv(): Env {
  return {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    APP_URL: process.env.APP_URL,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    VITE_TURNSTILE_SITE_KEY: process.env.VITE_TURNSTILE_SITE_KEY,
    TURNSTILE_ALLOWED_HOSTNAMES: process.env.TURNSTILE_ALLOWED_HOSTNAMES,
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  };
}

export function getExpressSecurityConfig() {
  return {
    turnstileRequired: Boolean((process.env.TURNSTILE_SECRET_KEY || "").trim()),
    turnstileSiteKey: (
      process.env.VITE_TURNSTILE_SITE_KEY || DEFAULT_TURNSTILE_SITE_KEY
    ).trim(),
    turnstileAction: TURNSTILE_ACTION,
  };
}

function toWebRequest(req: ExpressRequest): Request {
  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (typeof val === "string") {
      headers.set(key, val);
    } else if (Array.isArray(val)) {
      headers.set(key, val.join(", "));
    }
  }
  if (!headers.has("x-forwarded-for") && req.socket?.remoteAddress) {
    headers.set("x-forwarded-for", req.socket.remoteAddress);
  }
  const xfProto = String(req.headers["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim();
  const proto = xfProto || req.protocol || "http";
  const host = req.get("host") || "localhost:3000";
  const url = `${proto}://${host}${req.originalUrl || req.url}`;
  return new Request(url, {
    method: req.method,
    headers,
  });
}

async function sendWebResponse(
  res: ExpressResponse,
  webRes: Response
): Promise<void> {
  res.status(webRes.status);
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const text = await webRes.text();
  res.send(text);
}

function checkExpressBodyByteLimit(
  req: ExpressRequest,
  maxBodyBytes: number
): boolean {
  const rawCl = req.headers["content-length"];
  if (rawCl !== undefined && String(rawCl).trim() !== "") {
    const cl = Number(rawCl);
    if (Number.isFinite(cl) && cl > maxBodyBytes) {
      return false;
    }
  }
  if (req.body !== undefined) {
    try {
      const serialized =
        typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, "utf8") > maxBodyBytes) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

export async function apiSecurityMiddleware(
  req: ExpressRequest,
  res: ExpressResponse,
  next: NextFunction
): Promise<void> {
  const webReq = toWebRequest(req);
  const env = getProcessEnv();
  const clientIp = getClientIp(webReq);

  // Global per-IP rate limit across ALL /api/* requests (protects 404/405 fuzzing too)
  const globalRl = checkRateLimit(clientIp, SHARED_RATE_RULES.globalIp);
  if (!globalRl.allowed) {
    await sendWebResponse(res, rateLimitErrorResponse(globalRl));
    return;
  }

  const parsedUrl = new URL(webReq.url);
  const pathname = parsedUrl.pathname.replace(/\/+$/, "") || "/";

  const queryErr = validateApiQueryParams(pathname, parsedUrl);
  if (queryErr) {
    res.setHeader("X-RateLimit-Limit", String(globalRl.limit));
    res.setHeader("X-RateLimit-Remaining", String(globalRl.remaining));
    await sendWebResponse(res, queryErr);
    return;
  }

  const rule = ROUTE_RULES[pathname];
  if (!rule) {
    res.setHeader("X-RateLimit-Limit", String(globalRl.limit));
    res.setHeader("X-RateLimit-Remaining", String(globalRl.remaining));
    next();
    return;
  }

  // Enforce route-specific payload size limits (both header and actual UTF-8 bytes)
  if (
    req.method.toUpperCase() === "POST" &&
    rule.maxBodyBytes &&
    !checkExpressBodyByteLimit(req, rule.maxBodyBytes)
  ) {
    res.status(413).json({
      error: `Ukuran payload terlalu besar (maks ${Math.round(
        rule.maxBodyBytes / 1024
      )}KB).`,
      code: "PAYLOAD_TOO_LARGE",
    });
    return;
  }

  if (rule.tier === "health") {
    const rl = checkRateLimit(clientIp, SHARED_RATE_RULES.health);
    if (!rl.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(rl));
      return;
    }
    res.setHeader("X-RateLimit-Limit", String(rl.limit));
    res.setHeader("X-RateLimit-Remaining", String(rl.remaining));
    next();
    return;
  }

  if (rule.tier === "lookup") {
    const rlMin = checkRateLimit(clientIp, SHARED_RATE_RULES.lookupMinute);
    if (!rlMin.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(rlMin));
      return;
    }
    const rlBurst = checkRateLimit(clientIp, SHARED_RATE_RULES.lookupBurst);
    if (!rlBurst.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(rlBurst));
      return;
    }
    res.setHeader("X-RateLimit-Limit", String(rlMin.limit));
    res.setHeader("X-RateLimit-Remaining", String(rlMin.remaining));
    next();
    return;
  }

  if (rule.tier === "vault") {
    // Strictly verify Firebase ID token before spending rate limits or Gemini quota
    const authResult = await verifyFirebaseIdToken(webReq, env);
    if (!authResult.ok) {
      await sendWebResponse(res, authResult.response);
      return;
    }

    const ipRl = checkRateLimit(clientIp, SHARED_RATE_RULES.vaultIp);
    if (!ipRl.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(ipRl));
      return;
    }

    const uidRlMin = checkRateLimit(
      authResult.user.uid,
      SHARED_RATE_RULES.vaultUidMinute
    );
    if (!uidRlMin.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(uidRlMin));
      return;
    }

    const uidRlBurst = checkRateLimit(
      authResult.user.uid,
      SHARED_RATE_RULES.vaultUidBurst
    );
    if (!uidRlBurst.allowed) {
      await sendWebResponse(res, rateLimitErrorResponse(uidRlBurst));
      return;
    }

    const lengthErr = validateApiBodyLengths(pathname, req.body);
    if (lengthErr) {
      res.setHeader("X-RateLimit-Limit", String(uidRlMin.limit));
      res.setHeader("X-RateLimit-Remaining", String(uidRlMin.remaining));
      await sendWebResponse(res, lengthErr);
      return;
    }

    res.setHeader("X-RateLimit-Limit", String(uidRlMin.limit));
    res.setHeader("X-RateLimit-Remaining", String(uidRlMin.remaining));
    next();
    return;
  }

  // Public AI routes: per-IP 1-min + 10-min burst rate limits, optional Turnstile, and strict field validation
  const rlMin = checkRateLimit(clientIp, SHARED_RATE_RULES.publicAiMinute);
  if (!rlMin.allowed) {
    await sendWebResponse(res, rateLimitErrorResponse(rlMin));
    return;
  }

  const rlBurst = checkRateLimit(clientIp, SHARED_RATE_RULES.publicAiBurst);
  if (!rlBurst.allowed) {
    await sendWebResponse(res, rateLimitErrorResponse(rlBurst));
    return;
  }

  const turnstileErr = await verifyTurnstileIfConfigured(webReq, env);
  if (turnstileErr) {
    await sendWebResponse(res, turnstileErr);
    return;
  }

  const lengthErr = validateApiBodyLengths(pathname, req.body);
  if (lengthErr) {
    res.setHeader("X-RateLimit-Limit", String(rlMin.limit));
    res.setHeader("X-RateLimit-Remaining", String(rlMin.remaining));
    await sendWebResponse(res, lengthErr);
    return;
  }

  res.setHeader("X-RateLimit-Limit", String(rlMin.limit));
  res.setHeader("X-RateLimit-Remaining", String(rlMin.remaining));
  next();
}
