import { PagesRequestContext, jsonResponse } from "./_lib/gemini.ts";
import {
  DEFAULT_TURNSTILE_SITE_KEY,
  SHARED_RATE_RULES,
  TURNSTILE_ACTION,
  attachRateLimitHeaders,
  checkRateLimit,
  getClientIp,
  rateLimitErrorResponse,
  readBoundedJsonBody,
  validateApiBodyLengths,
  validateApiQueryParams,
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
  const clientIp = getClientIp(request);

  // Global per-IP rate limit across ALL /api/* requests (protects 404/405 fuzzing too)
  const globalRl = checkRateLimit(clientIp, SHARED_RATE_RULES.globalIp);
  if (!globalRl.allowed) return rateLimitErrorResponse(globalRl);

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  const queryErr = validateApiQueryParams(pathname, url);
  if (queryErr) return attachRateLimitHeaders(queryErr, globalRl);

  const route = ROUTES[pathname];

  if (!route) {
    return attachRateLimitHeaders(
      jsonResponse({ error: "Endpoint API tidak ditemukan." }, 404),
      globalRl
    );
  }

  if (request.method.toUpperCase() !== route.method) {
    return attachRateLimitHeaders(
      new Response(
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
      ),
      globalRl
    );
  }

  if (route.tier === "health") {
    const rl = checkRateLimit(clientIp, SHARED_RATE_RULES.health);
    if (!rl.allowed) return rateLimitErrorResponse(rl);
    const res = await route.handler(context);
    return attachRateLimitHeaders(res, rl);
  }

  if (route.tier === "lookup") {
    const rlMin = checkRateLimit(clientIp, SHARED_RATE_RULES.lookupMinute);
    if (!rlMin.allowed) return rateLimitErrorResponse(rlMin);

    const rlBurst = checkRateLimit(clientIp, SHARED_RATE_RULES.lookupBurst);
    if (!rlBurst.allowed) return rateLimitErrorResponse(rlBurst);

    const res = await route.handler(context);
    return attachRateLimitHeaders(res, rlMin);
  }

  if (route.tier === "vault") {
    // Verify Firebase ID token strictly before spending rate limit or AI quota
    const authResult = await verifyFirebaseIdToken(request, env);
    if (!authResult.ok) return attachRateLimitHeaders(authResult.response, globalRl);

    const ipRl = checkRateLimit(clientIp, SHARED_RATE_RULES.vaultIp);
    if (!ipRl.allowed) return rateLimitErrorResponse(ipRl);

    const uidRlMin = checkRateLimit(
      authResult.user.uid,
      SHARED_RATE_RULES.vaultUidMinute
    );
    if (!uidRlMin.allowed) return rateLimitErrorResponse(uidRlMin);

    const uidRlBurst = checkRateLimit(
      authResult.user.uid,
      SHARED_RATE_RULES.vaultUidBurst
    );
    if (!uidRlBurst.allowed) return rateLimitErrorResponse(uidRlBurst);

    const bodyResult = await readBoundedJsonBody(
      request,
      route.maxBodyBytes ?? 512 * 1024
    );
    if (!bodyResult.ok) return attachRateLimitHeaders(bodyResult.response, uidRlMin);

    const lengthErr = validateApiBodyLengths(pathname, bodyResult.data);
    if (lengthErr) return attachRateLimitHeaders(lengthErr, uidRlMin);

    const res = await route.handler(context);
    return attachRateLimitHeaders(res, uidRlMin);
  }

  // Public AI routes: rate limit per IP (1-min + 10-min burst) + optional Turnstile + bounded JSON + strict field validation
  const rlMin = checkRateLimit(clientIp, SHARED_RATE_RULES.publicAiMinute);
  if (!rlMin.allowed) return rateLimitErrorResponse(rlMin);

  const rlBurst = checkRateLimit(clientIp, SHARED_RATE_RULES.publicAiBurst);
  if (!rlBurst.allowed) return rateLimitErrorResponse(rlBurst);

  const turnstileError = await verifyTurnstileIfConfigured(request, env);
  if (turnstileError) return attachRateLimitHeaders(turnstileError, rlMin);

  const bodyResult = await readBoundedJsonBody(
    request,
    route.maxBodyBytes ?? 128 * 1024
  );
  if (!bodyResult.ok) return attachRateLimitHeaders(bodyResult.response, rlMin);

  const lengthErr = validateApiBodyLengths(pathname, bodyResult.data);
  if (lengthErr) return attachRateLimitHeaders(lengthErr, rlMin);

  const res = await route.handler(context);
  return attachRateLimitHeaders(res, rlMin);
}
