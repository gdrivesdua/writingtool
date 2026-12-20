import { PagesRequestContext, jsonResponse } from "./_lib/gemini.ts";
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

type RouteHandler = (context: PagesRequestContext) => Promise<Response> | Response;

interface RouteEntry {
  method: "GET" | "POST";
  handler: RouteHandler;
}

const ROUTES: Record<string, RouteEntry> = {
  "/api/health": {
    method: "GET",
    handler: () =>
      jsonResponse({
        ok: true,
        runtime: "cloudflare-pages-functions",
        timestamp: new Date().toISOString(),
      }),
  },
  "/api/analyze-article": {
    method: "POST",
    handler: ({ request, env }) => handleAnalyzeArticle(request, env),
  },
  "/api/trend-radar": {
    method: "POST",
    handler: ({ request, env }) => handleTrendRadar(request, env),
  },
  "/api/adsense-audit": {
    method: "POST",
    handler: ({ request, env }) => handleAdsenseAudit(request, env),
  },
  "/api/generate-widget": {
    method: "POST",
    handler: ({ request, env }) => handleGenerateWidget(request, env),
  },
  "/api/generate-brief": {
    method: "POST",
    handler: ({ request, env }) => handleGenerateBrief(request, env),
  },
  "/api/google-trends/live": {
    method: "GET",
    handler: ({ request }) => handleGoogleTrendsLive(request),
  },
  "/api/google-trends/recommend": {
    method: "POST",
    handler: ({ request, env }) => handleGoogleTrendsRecommend(request, env),
  },
  "/api/google-trends/validate": {
    method: "POST",
    handler: ({ request, env }) => handleGoogleTrendsValidate(request, env),
  },
  "/api/google-trends/balance": {
    method: "POST",
    handler: ({ request, env }) => handleGoogleTrendsBalance(request, env),
  },
  "/api/ai-replacement-warning": {
    method: "POST",
    handler: ({ request, env }) => handleAiReplacementWarning(request, env),
  },
  "/api/link-architect/internal": {
    method: "POST",
    handler: ({ request, env }) => handleLinkArchitectInternal(request, env),
  },
  "/api/link-architect/network": {
    method: "POST",
    handler: ({ request, env }) => handleLinkArchitectNetwork(request, env),
  },
  "/api/domains/check-age": {
    method: "GET",
    handler: ({ request }) => handleDomainCheckAge(request),
  },
  "/api/domains/footprint-audit": {
    method: "GET",
    handler: ({ request }) => handleDomainFootprintAudit(request),
  },
  "/api/domains/serp-grounding": {
    method: "POST",
    handler: ({ request, env }) => handleDomainSerpGrounding(request, env),
  },
  "/api/microtool-opportunities": {
    method: "POST",
    handler: ({ request, env }) => handleMicrotoolOpportunities(request, env),
  },
  "/api/vault/synthesize": {
    method: "POST",
    handler: ({ request, env }) => handleVaultSynthesize(request, env),
  },
  "/api/vault/consult": {
    method: "POST",
    handler: ({ request, env }) => handleVaultConsult(request, env),
  },
  "/api/domains/future-blueprint": {
    method: "POST",
    handler: ({ request, env }) => handleDomainFutureBlueprint(request, env),
  },
};

export async function onRequest(
  context: PagesRequestContext
): Promise<Response> {
  const url = new URL(context.request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const route = ROUTES[pathname];

  if (!route) {
    return jsonResponse({ error: "Endpoint API tidak ditemukan." }, 404);
  }

  if (context.request.method.toUpperCase() !== route.method) {
    return new Response(
      JSON.stringify({
        error: `Metode ${context.request.method} tidak didukung. Gunakan ${route.method}.`,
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

  return await route.handler(context);
}
