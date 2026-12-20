import { PagesRequestContext, jsonResponse } from "./_lib/gemini.ts";
import {
  DEFAULT_TURNSTILE_SITE_KEY,
  TURNSTILE_ACTION,
  attachRateLimitHeaders,
  checkRateLimit,
  getClientIp,
  rateLimitErrorResponse,
  verifyTurnstileIfConfigured,
} from "./_lib/security.ts";
import { verifyFirebaseIdToken } from "./_lib/firebaseAuth.ts";
import {
  handleAdsenseAudit,
  handleAiReplacementWarning,
  handleAnalyzeArticle,
  handleGenerateBrief,
  handleGenerateWidget,
  handleMicrotoolOpportunities,
  handleTrendRadar,
} from "./_lib/contentRoutes.ts";
import {
  handleGoogleTrendsBalance,
  handleGoogleTrendsLive,
  handleGoogleTrendsRecommend,
  handleGoogleTrendsValidate,
  handleLinkArchitectInternal,
  handleLinkArchitectNetwork,
} from "./_lib/trendsLinkRoutes.ts";
import {
  handleDomainCheckAge,
  handleDomainFootprintAudit,
  handleDomainFutureBlueprint,
  handleDomainSerpGrounding,
  handleVaultConsult,
  handleVaultSynthesize,
} from "./_lib/domainVaultRoutes.ts";

type RouteTier = "health" | "lookup" | "public-ai" | "vault";

type RouteHandler = (
  context: PagesRequestContext
) => Promise<Response> | Response;

interface RouteEntry {
  method: "GET" | "POST";
  tier: RouteTier;
  maxBodyBytes?: number;
  handler: RouteHandler;
}

const RATE_RULES = {
  health: { id: "health", windowMs: 60_000, maxRequests: 60 },
  lookup: { id: "lookup", windowMs: 60_000, maxRequests: 25 },
  publicAiMinute: { id: "ai-min", windowMs: 60_000, maxRequests: 8 },
  publicAiBurst: { id: "ai-10m", windowMs: 10 * 60_000, maxRequests: 30 },
  vaultUid: { id: "vault-uid", windowMs: 60_000, maxRequests: 12 },
  vaultIp: { id: "vault-ip", windowMs: 60_000, maxRequests: 20 },
} as const;

const ROUTES: Record<string, RouteEntry> = {
  "/api/health": {
    method: "GET",
    tier: "health",
    handler: () =>
      jsonResponse({
        ok: true,
        runtime: "cloudflare-pages-functions",
        timestamp: new Date().toISOString(),
      }),
  },
  "/api/security-config": {
    method: "GET",
    tier: "health",
    handler: ({ env }) =>
      jsonResponse({
        turnstileRequired: Boolean((env.TURNSTILE_SECRET_KEY || "").trim()),
        turnstileSiteKey: (
          env.VITE_TURNSTILE_SITE_KEY || DEFAULT_TURNSTILE_SITE_KEY
        ).trim(),
        turnstileAction: TURNSTILE_ACTION,
      }),
  },
  "/api/analyze-article": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 256 * 1024,
    handler: ({ request, env }) => handleAnalyzeArticle(request, env),
  },
  "/api/trend-radar": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleTrendRadar(request, env),
  },
  "/api/adsense-audit": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleAdsenseAudit(request, env),
  },
  "/api/generate-widget": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleGenerateWidget(request, env),
  },
  "/api/generate-brief": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleGenerateBrief(request, env),
  },
  "/api/google-trends/live": {
    method: "GET",
    tier: "lookup",
    handler: ({ request }) => handleGoogleTrendsLive(request),
  },
  "/api/google-trends/recommend": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleGoogleTrendsRecommend(request, env),
  },
  "/api/google-trends/validate": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleGoogleTrendsValidate(request, env),
  },
  "/api/google-trends/balance": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleGoogleTrendsBalance(request, env),
  },
  "/api/ai-replacement-warning": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 256 * 1024,
    handler: ({ request, env }) => handleAiReplacementWarning(request, env),
  },
  "/api/link-architect/internal": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 256 * 1024,
    handler: ({ request, env }) => handleLinkArchitectInternal(request, env),
  },
  "/api/link-architect/network": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleLinkArchitectNetwork(request, env),
  },
  "/api/domains/check-age": {
    method: "GET",
    tier: "lookup",
    handler: ({ request }) => handleDomainCheckAge(request),
  },
  "/api/domains/footprint-audit": {
    method: "GET",
    tier: "lookup",
    handler: ({ request }) => handleDomainFootprintAudit(request),
  },
  "/api/domains/serp-grounding": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleDomainSerpGrounding(request, env),
  },
  "/api/microtool-opportunities": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleMicrotoolOpportunities(request, env),
  },
  "/api/vault/synthesize": {
    method: "POST",
    tier: "vault",
    maxBodyBytes: 512 * 1024,
    handler: ({ request, env }) => handleVaultSynthesize(request, env),
  },
  "/api/vault/consult": {
    method: "POST",
    tier: "vault",
    maxBodyBytes: 512 * 1024,
    handler: ({ request, env }) => handleVaultConsult(request, env),
  },
  "/api/domains/future-blueprint": {
    method: "POST",
    tier: "public-ai",
    maxBodyBytes: 128 * 1024,
    handler: ({ request, env }) => handleDomainFutureBlueprint(request, env),
  },
};

export async function onRequest(
  context: PagesRequestContext
): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const route = ROUTES[pathname];

  if (!route) {
    return jsonResponse({ error: "Endpoint API tidak ditemukan." }, 404);
  }

  if (request.method.toUpperCase() !== route.method) {
    return new Response(
      JSON.stringify({
        error: `Metode ${request.method} tidak didukung. Gunakan ${route.method}.`,
      }),
      {
        status: 405,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          Allow: route.method,
        },
      }
    );
  }

  // Early Content-Length guard before reading body
  if (route.method === "POST" && route.maxBodyBytes) {
    const clHeader = request.headers.get("content-length");
    if (clHeader && Number(clHeader) > route.maxBodyBytes) {
      return jsonResponse(
        {
          error: `Ukuran payload terlalu besar (maks ${Math.round(
            route.maxBodyBytes / 1024
          )}KB).`,
          code: "PAYLOAD_TOO_LARGE",
        },
        413
      );
    }
  }

  const clientIp = getClientIp(request);

  if (route.tier === "health") {
    const rl = checkRateLimit(clientIp, RATE_RULES.health);
    if (!rl.allowed) return rateLimitErrorResponse(rl);
    const res = await route.handler(context);
    return attachRateLimitHeaders(res, rl);
  }

  if (route.tier === "lookup") {
    const rl = checkRateLimit(clientIp, RATE_RULES.lookup);
    if (!rl.allowed) return rateLimitErrorResponse(rl);
    const res = await route.handler(context);
    return attachRateLimitHeaders(res, rl);
  }

  if (route.tier === "vault") {
    // Verify Firebase ID token strictly before spending rate limit or AI quota
    const authResult = await verifyFirebaseIdToken(request, env);
    if (!authResult.ok) return authResult.response;

    const ipRl = checkRateLimit(clientIp, RATE_RULES.vaultIp);
    if (!ipRl.allowed) return rateLimitErrorResponse(ipRl);

    const uidRl = checkRateLimit(authResult.user.uid, RATE_RULES.vaultUid);
    if (!uidRl.allowed) return rateLimitErrorResponse(uidRl);

    const res = await route.handler(context);
    return attachRateLimitHeaders(res, uidRl);
  }

  // Public AI routes: rate limit per IP (1-min + 10-min burst) + optional Turnstile check
  const rlMin = checkRateLimit(clientIp, RATE_RULES.publicAiMinute);
  if (!rlMin.allowed) return rateLimitErrorResponse(rlMin);

  const rlBurst = checkRateLimit(clientIp, RATE_RULES.publicAiBurst);
  if (!rlBurst.allowed) return rateLimitErrorResponse(rlBurst);

  const turnstileError = await verifyTurnstileIfConfigured(request, env);
  if (turnstileError) return turnstileError;

  const res = await route.handler(context);
  return attachRateLimitHeaders(res, rlMin);
}
