import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import fs from "node:fs/promises";
import { fileURLToPath } from "url";
import dns from "node:dns/promises";
import tls from "node:tls";
import net from "node:net";
import { GoogleGenAI } from "@google/genai";
import {
  NOT_FOUND_SEO,
  PAGE_SEO_LIST,
  SITE_OG_IMAGE,
  buildJsonLdGraph,
  getPageSeoByModule,
  getPageSeoByPath,
  isKnownPagePath,
} from "./src/seo/pageMeta.ts";
import { TOOL_THEORY_BY_ID } from "./src/seo/toolTheory.ts";
import {
  apiSecurityMiddleware,
  getExpressSecurityConfig,
} from "./serverSecurity.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = "gemini-helium";
const RESILIENT_FALLBACK_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
];

const SIX_PILLAR_GUIDANCE_ID = `Kerangka 6 Pilar Survival Era AI Overview (wajib dipertimbangkan & disesuaikan dengan niche aktif; jika niche tour/travel/wisata/pulau, gunakan contoh nyata seperti jadwal/tarif feri, infografis rute Pinterest, r/bali & r/indonesia, 12Go/Klook/Booking/SafetyWing, PDF timetable gratis, serta VPS Singapura + Cloudflare CDN & Local Indonesian Expert Bio):
1. Sudut Kebal AI Overview: data dinamis/logistik lokal terbaru (AI rawan halusinasi), pengalaman langsung & peringatan scam/jebakan, serta niat komersial/booking siap beli.
2. Konten Anti-AI (E-E-A-T): bukti fisik hiper-lokal (loket, patokan, biaya tunai, kontak resmi), foto/visual orisinal (bukan stok gratis), tabel perbandingan, checklist interaktif, dan widget/booking di atas lipatan.
3. Diversifikasi Trafik (anti-100% Google): Pinterest visual/infografis (audiens Tier-1 AS/UK/AU), jawaban tulus di Reddit/forum/grup Facebook, Google Discover, dan video pendek 15–30 detik (Shorts/TikTok).
4. Monetisasi Berlapis (High-Yield): afiliasi komersial bernilai tinggi ($15–$50/konversi) + tangga iklan (AdSense → Journey by Mediavine/Raptive 3–5× saat trafik Tier-1 stabil) + produk digital mandiri $7–$19 (Gumroad/Lemon Squeezy).
5. Aset Audiens Sendiri: Email List / newsletter dengan lead magnet PDF/spreadsheet/checklist gratis agar tahan update algoritma.
6. Kecepatan & Kepercayaan Teknis: server Singapura/Global + Cloudflare CDN (muat < 1,5 detik untuk Tier-1) dan Author Bio jelas sebagai ahli lokal nyata.`;

const SIX_PILLAR_GUIDANCE_EN = `6-Pillar Anti-AI Overview Survival Framework (adapt to the active niche; for travel/tourism, apply to live ferry schedules/fees, Pinterest route pins, r/bali & r/solotravel, 12Go/Klook/Booking/SafetyWing, printable timetable PDFs, and Singapore VPS + Cloudflare CDN & Local Expert Author Bio):
1. AI-Resistant Angle: fast-changing local/dynamic data (where AI hallucinates), honest first-hand field reviews & scam warnings, and commercial/booking intent.
2. Anti-AI E-E-A-T Structure: hyper-local physical proof, original photos/screenshots (not stock), comparison tables, interactive checklists, and above-the-fold widgets/booking tools.
3. Traffic Diversification: Pinterest visual infographics (Tier-1 US/UK/AU planners), genuine Reddit/forum/community links, Google Discover, and 15–30s Shorts/TikTok proof clips.
4. Layered High-Yield Monetization: high-ticket commercial affiliates ($15–$50/conversion) + ad scaling (AdSense → Journey by Mediavine/Raptive 3–5× RPM) + $7–$19 own digital products (Gumroad/Lemon Squeezy).
5. Owned Audience: email newsletter with a practical free printable PDF/template/checklist lead magnet.
6. Technical Trust: Singapore/Global hosting + Cloudflare CDN (<1.5s load for Tier-1) and a clear Local Expert Author Bio.`;

function outputLangDirective(isEn: boolean): string {
  return isEn
    ? "\n\nCRITICAL OUTPUT LANGUAGE REQUIREMENT: Write ALL human-readable prose, summaries, titles, recommendations, table cells, checklists, examples, and notes in crisp, natural English. Do NOT output Indonesian words except when quoting an untranslated user input. Keep any fixed JSON enum keys exactly as specified by the schema."
    : "";
}

async function executeGeminiWithFallback<T>(
  action: (modelName: string) => Promise<T>,
  preferredModel?: string
): Promise<{ result: T; modelUsed: string }> {
  const modelChain = [
    preferredModel || MODEL_ID,
    ...RESILIENT_FALLBACK_MODELS,
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  let lastErr: unknown = null;
  for (const model of modelChain) {
    try {
      const result = await action(model);
      return { result, modelUsed: model };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Gemini Fallback] Model ${model} encountered: ${msg}. Attempting next model...`);
      if (
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("GEMINI_API_KEY belum tersedia")
      ) {
        throw err;
      }
      continue;
    }
  }
  throw lastErr;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY belum tersedia. Silakan periksa panel Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

interface GroundedSource {
  url: string;
  title?: string;
}

function extractSources(steps: unknown): GroundedSource[] {
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (
      step &&
      typeof step === "object" &&
      "type" in step &&
      step.type === "model_output" &&
      "content" in step &&
      Array.isArray(step.content)
    ) {
      for (const block of step.content) {
        if (
          block &&
          typeof block === "object" &&
          "type" in block &&
          block.type === "text" &&
          "annotations" in block &&
          Array.isArray(block.annotations)
        ) {
          for (const ann of block.annotations) {
            if (
              ann &&
              typeof ann === "object" &&
              "type" in ann &&
              ann.type === "url_citation" &&
              "url" in ann &&
              typeof ann.url === "string" &&
              !seen.has(ann.url)
            ) {
              seen.add(ann.url);
              sources.push({
                url: ann.url,
                title:
                  "title" in ann && typeof ann.title === "string"
                    ? ann.title
                    : undefined,
              });
            }
          }
        }
      }
    }
  }
  return sources;
}

function handleGeminiError(err: unknown, res: Response) {
  const message = err instanceof Error ? err.message : "Terjadi kesalahan internal.";
  console.error("Gemini API error:", err);

  if (
    message.includes("API_KEY_INVALID") ||
    message.includes("PERMISSION_DENIED") ||
    message.includes("GEMINI_API_KEY belum tersedia")
  ) {
    return res.status(403).json({
      error:
        "Kunci API Gemini belum aktif atau tidak valid. Periksa pengaturan di panel Settings > Secrets.",
    });
  }
  if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
    return res.status(429).json({
      error:
        "Kuota API Gemini sedang penuh (429). Tunggu beberapa saat atau gunakan kunci API berbayar di Settings > Secrets.",
    });
  }
  if (
    message.includes("503") ||
    message.includes("high demand") ||
    message.includes("UNAVAILABLE") ||
    message.includes("overloaded")
  ) {
    return res.status(503).json({
      error:
        "Server Gemini sedang mengalami lonjakan antrean (503). Sistem sudah mencoba alternatif model, tetapi Anda juga dapat menggunakan tombol 'Salin Prompt ke ChatGPT/Claude' atau coba kembali dalam beberapa detik.",
    });
  }
  return res.status(500).json({ error: message });
}

async function runGroundedResearch(
  ai: GoogleGenAI,
  prompt: string,
  useUrlContext: boolean
): Promise<{ text: string; sources: GroundedSource[] }> {
  const tools = useUrlContext
    ? [{ type: "url_context" as const }, { type: "google_search" as const }]
    : [{ type: "google_search" as const }];

  const { result } = await executeGeminiWithFallback(async (model) => {
    return await ai.interactions.create({
      model,
      input: prompt,
      tools,
      store: false,
    });
  }, MODEL_ID);

  return {
    text: result.output_text ?? "",
    sources: extractSources(result.steps),
  };
}

interface ParsedTrendItem {
  title: string;
  approxTraffic: string;
  pubDate: string;
  newsTitle?: string;
  newsSource?: string;
  newsUrl?: string;
  exploreUrl: string;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractTag(xml: string, tagName: string): string {
  const escaped = tagName.replace(":", "\\:");
  const match = xml.match(
    new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i")
  );
  if (!match) return "";
  return decodeXmlEntities(
    match[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, "$1").trim()
  );
}

const ALLOWED_GEOS = new Set(["ID", "US", "GB", "SG", "MY", "AU"]);

async function fetchGoogleTrendsRss(rawGeo: string): Promise<ParsedTrendItem[]> {
  const geo = ALLOWED_GEOS.has(rawGeo.toUpperCase())
    ? rawGeo.toUpperCase()
    : "ID";
  const rssUrl = `https://trends.google.com/trending/rss?geo=${geo}`;
  const response = await fetch(rssUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; FIGXO/1.0)" },
  });
  if (!response.ok) {
    throw new Error(`Gagal mengambil feed Google Trends (${response.status}).`);
  }
  const xml = await response.text();
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

  return itemMatches.slice(0, 20).map((itemXml) => {
    const title = extractTag(itemXml, "title");
    const approxTraffic = extractTag(itemXml, "ht:approx_traffic") || "100+";
    const pubDate = extractTag(itemXml, "pubDate");
    const firstNewsMatch = itemXml.match(/<ht:news_item>[\s\S]*?<\/ht:news_item>/i);
    const firstNewsXml = firstNewsMatch ? firstNewsMatch[0] : "";

    return {
      title,
      approxTraffic,
      pubDate,
      newsTitle: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_title") || undefined
        : undefined,
      newsSource: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_source") || undefined
        : undefined,
      newsUrl: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_url") || undefined
        : undefined,
      exploreUrl: `https://trends.google.com/trends/explore?q=${encodeURIComponent(title)}&geo=${geo}`,
    };
  });
}

async function fetchGoogleAutocomplete(
  query: string,
  geo: string
): Promise<string[]> {
  const hl = geo === "ID" ? "id" : "en";
  const gl = ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toLowerCase() : "id";
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${hl}&gl=${gl}&q=${encodeURIComponent(query)}`;
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return data[1]
        .filter((item): item is string => typeof item === "string")
        .slice(0, 8);
    }
    return [];
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "512kb" }));
  app.use(
    (
      err: { status?: number; type?: string },
      _req: Request,
      res: Response,
      next: express.NextFunction
    ) => {
      if (err && (err.status === 413 || err.type === "entity.too.large")) {
        return res.status(413).json({
          error: "Ukuran payload terlalu besar (maks 512KB).",
          code: "PAYLOAD_TOO_LARGE",
        });
      }
      if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({
          error: "Format JSON tidak valid.",
          code: "INVALID_JSON",
        });
      }
      return next(err);
    }
  );
  app.use("/api", apiSecurityMiddleware);

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get("/api/security-config", (_req: Request, res: Response) => {
    res.json(getExpressSecurityConfig());
  });

  // 1. Bedah & Penyelamatan Artikel (Traffic Rescue)
  app.post("/api/analyze-article", async (req: Request, res: Response) => {
    try {
      const {
        title,
        url,
        niche,
        monthlyViews,
        currentRpmIdr,
        language,
        uiLanguage,
        contentSnippet,
      } = req.body as {
        title?: string;
        url?: string;
        niche?: string;
        monthlyViews?: number;
        currentRpmIdr?: number;
        language?: "id" | "en";
        uiLanguage?: "id" | "en";
        contentSnippet?: string;
      };

      const isEn = uiLanguage === "en";
      if (!title && !url) {
        return res
          .status(400)
          .json({
            error: isEn
              ? "Article title or URL is required."
              : "Judul artikel atau URL wajib diisi.",
          });
      }

      const ai = getAiClient();
      const safeViews = Number(monthlyViews ?? 10);
      const safeRpm = Number(currentRpmIdr ?? 12000);
      const targetLang = language === "en" ? (isEn ? "English (Global)" : "Inggris (Global)") : (isEn ? "Indonesian" : "Indonesia");

      let groundedContext = "";
      let sources: GroundedSource[] = [];

      const hasValidUrl = Boolean(
        url && /^https?:\/\/.+/i.test(url.trim())
      );

      const researchPrompt = `Lakukan riset web langsung untuk membantu menyelamatkan artikel blog yang sepi pembaca:
- Judul: ${title || "(Ambil dari URL)"}
- URL: ${hasValidUrl ? url : "Tidak disertakan"}
- Niche: ${niche || "Multi-niche"}
- Traffic saat ini: ${safeViews} pembaca/bulan
- Bahasa target: ${targetLang}
${contentSnippet ? `- Cuplikan isi/outline:\n${contentSnippet.slice(0, 2000)}` : ""}

Cek kondisi SERP terkini, apakah topik ini rawan dijawab langsung oleh AI Overview (Zero-Click), apa sudut pandang kompetitor di Google saat ini, dan informasi terbaru apa di tahun 2026 yang membuat pembaca mau klik masuk ke blog.`;

      const research = await runGroundedResearch(
        ai,
        researchPrompt,
        hasValidUrl
      );
      groundedContext = research.text;
      sources = research.sources;

      const auditInteraction = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction:
          "Kamu adalah tim gabungan Ahli Web Traffic SEO, Analis Tren Pembaca, Analis Monetisasi Berlapis (AdSense, Mediavine/Raptive, Afiliasi Komersial, Produk Digital), dan System Integrator untuk blogger multi-niche yang berjuang bertahan hidup di era AI Overview. Jawab dengan bahasa Indonesia yang tajam, realistis, teknis namun mudah dieksekusi, tanpa basa-basi.\n\n" +
          (isEn ? SIX_PILLAR_GUIDANCE_EN : SIX_PILLAR_GUIDANCE_ID) +
          outputLangDirective(isEn),
        input: `Berdasarkan data artikel dan hasil riset SERP berikut, buat audit penyelamatan artikel secara terstruktur. Masukkan rekomendasi konkret dari 6 pilar (sudut kebal AI, bukti fisik/foto orisinal, diversifikasi Pinterest/Reddit/Shorts, monetisasi berlapis selain AdSense, lead magnet email, dan kecepatan CDN + Author Bio) ke dalam diagnosis, informationGainUpgrades, adsenseMonetizationTips, dan actionChecklist.

Data Artikel:
- Judul: ${title || "(Dari URL)"}
- URL: ${hasValidUrl ? url : "-"}
- Niche: ${niche || "Umum"}
- Traffic Bulanan: ${safeViews} pembaca/bulan
- Estimasi RPM Saat Ini: ${uiLanguage === "en" ? `$${(safeRpm / 16000).toFixed(2)}` : `Rp ${safeRpm.toLocaleString("id-ID")}`}
- Bahasa: ${targetLang}
${contentSnippet ? `- Cuplikan Konten: ${contentSnippet.slice(0, 2500)}` : ""}

Hasil Riset SERP & Konteks Live:
${groundedContext}`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              zeroClickRisk: {
                type: "string",
                enum: ["Tinggi", "Sedang", "Rendah"],
              },
              zeroClickReason: { type: "string" },
              diagnosisSummary: { type: "string" },
              rootCauses: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    category: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["Kritis", "Tinggi", "Sedang"],
                    },
                    explanation: { type: "string" },
                  },
                  required: ["category", "severity", "explanation"],
                },
              },
              antiAiTitles: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    hookType: { type: "string" },
                    whyItClicks: { type: "string" },
                  },
                  required: ["title", "hookType", "whyItClicks"],
                },
              },
              informationGainUpgrades: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    actionTitle: { type: "string" },
                    detail: { type: "string" },
                    impactLevel: { type: "string", enum: ["Tinggi", "Sedang"] },
                  },
                  required: ["actionTitle", "detail", "impactLevel"],
                },
              },
              adsenseMonetizationTips: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    placement: { type: "string" },
                    highCpcKeywords: {
                      type: "array",
                      items: { type: "string" },
                    },
                    rationale: { type: "string" },
                  },
                  required: ["placement", "highCpcKeywords", "rationale"],
                },
              },
              projectedViews90Days: { type: "integer" },
              projectedRpmBoostPercent: { type: "integer" },
              actionChecklist: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: [
              "zeroClickRisk",
              "zeroClickReason",
              "diagnosisSummary",
              "rootCauses",
              "antiAiTitles",
              "informationGainUpgrades",
              "adsenseMonetizationTips",
              "projectedViews90Days",
              "projectedRpmBoostPercent",
              "actionChecklist",
            ],
          },
        },
      });

      const parsed = JSON.parse(auditInteraction.output_text || "{}");
      return res.json({ ...parsed, sources });
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 2. Radar Tren Pembaca & Teknologi Informasi
  app.post("/api/trend-radar", async (req: Request, res: Response) => {
    try {
      const { niche, market, focus, uiLanguage } = req.body as {
        niche?: string;
        market?: "ID" | "Global";
        focus?: "all" | "reader" | "it";
        uiLanguage?: "id" | "en";
      };
      const isEn = uiLanguage === "en";

      const ai = getAiClient();
      const targetNiche = niche?.trim() || "Teknologi, AI, dan Produktivitas Digital";
      const targetMarket =
        market === "Global"
          ? "Global (Pembaca Bahasa Inggris / Tier-1 RPM tinggi)"
          : "Indonesia (Pembaca lokal & regional)";
      const focusDesc =
        focus === "it"
          ? "Tren Teknologi Informasi, DevTools, AI Workflow, dan Keamanan Siber"
          : focus === "reader"
          ? "Pergeseran Perilaku Pembaca Blog, Google Discover, dan Konten Anti-Zero-Click"
          : "Gabungan Tren Pembaca & Tren Teknologi Informasi terbaru";

      const research = await runGroundedResearch(
        ai,
        `Cari tren terbaru akhir 2026 di Google Search terkait niche "${targetNiche}" untuk pasar ${targetMarket}.
Fokus analisis: ${focusDesc}.
Temukan topik yang sedang naik daun, pergeseran kebiasaan pembaca yang mulai malas membaca artikel generik karena AI chatbot, serta peluang micro-tool / kalkulator web interaktif di blog agar pengunjung mau berkunjung berulang kali.`,
        false
      );

      const structured = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction:
          "Kamu adalah Analis Tren Pembaca dan Analis Tren Teknologi Informasi senior. Sajikan temuan berbasis data riset web nyata dalam Bahasa Indonesia yang strategis untuk blogger di era dominasi AI Overview.\n\n" +
          (isEn ? SIX_PILLAR_GUIDANCE_EN : SIX_PILLAR_GUIDANCE_ID) +
          outputLangDirective(isEn),
        input: `Rangkum hasil riset web terkini berikut untuk niche "${targetNiche}" (${targetMarket}). Soroti juga peluang data lokal dinamis, sudut pengalaman langsung, distribusi non-Google (Pinterest/Reddit/Discover/Shorts), monetisasi berlapis (afiliasi & produk digital), serta lead magnet email:

${research.text}`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              marketSummary: { type: "string" },
              risingTopics: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    topic: { type: "string" },
                    category: { type: "string" },
                    readerShift: { type: "string" },
                    antiAiAngle: { type: "string" },
                    adsensePotential: {
                      type: "string",
                      enum: ["Sangat Tinggi", "Tinggi", "Sedang"],
                    },
                    suggestedFormat: { type: "string" },
                  },
                  required: [
                    "topic",
                    "category",
                    "readerShift",
                    "antiAiAngle",
                    "adsensePotential",
                    "suggestedFormat",
                  ],
                },
              },
              readerBehaviorShifts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    shiftTitle: { type: "string" },
                    oldHabit: { type: "string" },
                    newHabit: { type: "string" },
                    adaptationRule: { type: "string" },
                  },
                  required: [
                    "shiftTitle",
                    "oldHabit",
                    "newHabit",
                    "adaptationRule",
                  ],
                },
              },
              microToolOpportunities: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    toolName: { type: "string" },
                    problemSolved: { type: "string" },
                    stickinessReason: { type: "string" },
                  },
                  required: ["toolName", "problemSolved", "stickinessReason"],
                },
              },
            },
            required: [
              "marketSummary",
              "risingTopics",
              "readerBehaviorShifts",
              "microToolOpportunities",
            ],
          },
        },
      });

      const parsed = JSON.parse(structured.output_text || "{}");
      return res.json({ ...parsed, sources: research.sources });
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 3. Audit Monetisasi AdSense & Niche Bridging
  app.post("/api/adsense-audit", async (req: Request, res: Response) => {
    try {
      const { niches, primaryLanguage, monthlyTargetIdr, currency, language } = req.body as {
        niches?: string;
        primaryLanguage?: "id" | "en" | "bilingual";
        monthlyTargetIdr?: number;
        currency?: "USD" | "IDR";
        language?: "id" | "en";
      };

      const ai = getAiClient();
      const nicheInput = niches?.trim() || "Teknologi, Tutorial Coding, Keuangan Pribadi, Lifestyle";
      const targetIdr = Number(monthlyTargetIdr ?? 5000000);
      const useUsd = currency === "USD" || language === "en";
      const formattedTarget = useUsd
        ? `$${Math.round(targetIdr / 16000).toLocaleString("en-US")}/month`
        : `Rp ${targetIdr.toLocaleString("id-ID")}/bulan`;

      const research = await runGroundedResearch(
        ai,
        `Analisis peluang monetisasi Google AdSense CPC dan RPM tinggi pada akhir 2026 untuk blogger dengan multi-niche: "${nicheInput}". Target penghasilan: ${formattedTarget}. Bahasa: ${primaryLanguage || "id"}. Cari topik commercial intent yang pengiklannya (SaaS, fintech, asuransi, B2B software, cloud) aktif beriklan di Google Ads saat ini.`,
        false
      );

      const structured = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction:
          "Kamu adalah Analis Monetisasi Media Web (AdSense, Journey by Mediavine/Raptive, Afiliasi Komersial High-Ticket, dan Produk Digital Mandiri) & System Integrator. Tugasmu menyatukan blog multi-niche agar punya Topical Authority kuat, diversifikasi trafik non-Google, dan memaksimalkan pendapatan per pengunjung di era AI Overview.\n\n" +
          (useUsd ? SIX_PILLAR_GUIDANCE_EN : SIX_PILLAR_GUIDANCE_ID) +
          outputLangDirective(useUsd),
        input: `Analisis strategi monetisasi berlapis untuk blogger dengan daftar niche: "${nicheInput}" (Target: ${formattedTarget}, Mode bahasa: ${primaryLanguage || "id"}). Sertakan kombinasi AdSense → Mediavine/Raptive, afiliasi bernilai tinggi, produk digital $7–$19, lead magnet email, dan sumber trafik non-Google (Pinterest/Reddit/Shorts) dalam strategi dan monetizationAngle.

Data riset pengiklan & keyword terkini:
${research.text}`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              nicheDiagnosis: { type: "string" },
              authorityStrategy: { type: "string" },
              nicheBridges: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    bridgeTheme: { type: "string" },
                    connectedNiches: {
                      type: "array",
                      items: { type: "string" },
                    },
                    commercialIntent: { type: "string" },
                    estRpmRangeUsd: { type: "string" },
                  },
                  required: [
                    "bridgeTheme",
                    "connectedNiches",
                    "commercialIntent",
                    "estRpmRangeUsd",
                  ],
                },
              },
              highCpcSubtopics: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    keyword: { type: "string" },
                    intentType: { type: "string" },
                    competition: {
                      type: "string",
                      enum: ["Rendah", "Sedang", "Tinggi"],
                    },
                    monetizationAngle: { type: "string" },
                    estCpcTier: {
                      type: "string",
                      enum: ["Premium", "Menengah-Atas", "Standar"],
                    },
                  },
                  required: [
                    "keyword",
                    "intentType",
                    "competition",
                    "monetizationAngle",
                    "estCpcTier",
                  ],
                },
              },
              bilingualPivotPlan: { type: "string" },
            },
            required: [
              "nicheDiagnosis",
              "authorityStrategy",
              "nicheBridges",
              "highCpcSubtopics",
              "bilingualPivotPlan",
            ],
          },
        },
      });

      const parsed = JSON.parse(structured.output_text || "{}");
      return res.json({ ...parsed, sources: research.sources });
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 4. Generator Micro-Tool Embed HTML/JS (System Integrator)
  app.post("/api/generate-widget", async (req: Request, res: Response) => {
    try {
      const { widgetIdea, niche, language, uiLanguage } = req.body as {
        widgetIdea?: string;
        niche?: string;
        language?: "id" | "en";
        uiLanguage?: "id" | "en";
      };
      const isEn = uiLanguage === "en" || (!uiLanguage && language === "en");

      if (!widgetIdea?.trim()) {
        return res.status(400).json({
          error: isEn
            ? "Micro-tool idea is required."
            : "Ide micro-tool wajib diisi.",
        });
      }

      const ai = getAiClient();
      const langLabel = language === "en" ? "English" : "Bahasa Indonesia";

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction: `Kamu adalah Senior Web System Integrator & Spesialis Engineering as Marketing (SEO Micro-Tools).
Buat kode micro-tool HTML+CSS+Vanilla JS yang 100% mandiri (tanpa library eksternal/CDN, tanpa alert/confirm), responsif, ringan (<12KB), aman untuk WordPress Custom HTML Block, Blogger, maupun halaman HTML/SSR statis, dengan prefix class CSS unik (#pr-widget-root / .prw-*) agar tidak bentrok dengan tema blog.

WAJIB patuhi SOP Do's & Don'ts Micro-Tool SEO (niche-agnostik):
1. Pre-rendered Default Values: Tampilkan hasil hitungan default langsung di HTML (bukan kosong menunggu JS) sehingga Googlebot & view-source langsung membaca angka nyata.
2. Single Source of Truth (SSOT): Simpan konstanta, tarif, atau angka acuan di atribut data-config='{...}' pada #pr-widget-root ATAU di dalam tabel HTML semantik (<table>) — lalu JS membacanya dari DOM. JANGAN menduplikasi angka/tarif di HTML dan JS secara terpisah.
3. Semantik HTML & A11y: Setiap <input>/<select> wajib punya id, name, dan <label for="...">. Hasil dinamis wajib memakai <output aria-live="polite">. Data acuan/perbandingan wajib pakai <table> HTML asli (bukan gambar/canvas).
4. CLS Protection: Berikan min-height yang wajar pada #pr-widget-root agar tata letak tidak bergeser saat skrip selesai dimuat.
5. Share URL Parameter: JS membaca URLSearchParams saat load untuk mengisi input jika ada parameter share (mis. ?val=...) dan menyediakan tombol Salin Link Hasil aman (fallback tanpa alert).
6. Kembalikan juga:
   - externalJsCode: versi JavaScript bersih (tanpa tag <script>) siap disimpan sebagai file eksternal dengan <script src="..." defer></script> untuk situs statis/SSR.
   - jsonLdSnippet: JSON-LD valid @type "WebApplication" atau "SoftwareApplication" (jangan mengandalkan rich result FAQPage karena sejak akhir 2023 Google membatasinya untuk situs pemerintah/kesehatan; sebutkan catatan ini bila relevan).
   - canonicalNote: panduan tag <link rel="canonical"> ke URL bersih (tanpa parameter ?...) + pengingat update lastmod sitemap.
   - pageStructureTip: panduan 1 URL = 1 intent (H1 -> intro 80–120 kata -> tool above the fold -> panduan Information Gain ringkas di bawah, tanpa memaksakan jumlah kata bertele-tele).${
     isEn
       ? `\n\nCRITICAL OUTPUT LANGUAGE REQUIREMENT: Write title, description, seoPlacementTip, pageStructureTip, and canonicalNote in crisp, natural English. Inside htmlCode, follow Widget UI Language (${langLabel}).`
       : ""
   }`,
        input: `Buat widget kalkulator/utilitas interaktif berstandar SEO Micro-Tool (Engineering as Marketing).
- Ide Micro-Tool: ${widgetIdea}
- Niche Blog: ${niche || "Umum"}
- Bahasa UI Widget: ${langLabel}

Pastikan htmlCode berisi HTML lengkap dalam satu wrapper <div id="pr-widget-root" data-config='{...}' style="min-height:280px">...<style>...</style><script>...</script></div> yang langsung berfungsi interaktif saat dirender di iframe atau ditempel ke blog, serta menampilkan hasil default terhitung secara statis sejak HTML pertama dimuat.`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              seoPlacementTip: { type: "string" },
              pageStructureTip: { type: "string" },
              canonicalNote: { type: "string" },
              htmlCode: { type: "string" },
              externalJsCode: { type: "string" },
              jsonLdSnippet: { type: "string" },
            },
            required: [
              "title",
              "description",
              "seoPlacementTip",
              "pageStructureTip",
              "canonicalNote",
              "htmlCode",
              "externalJsCode",
              "jsonLdSnippet",
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || "{}");
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 5. Arsitek Konten Survival (Content Brief + JSON-LD Schema)
  app.post("/api/generate-brief", async (req: Request, res: Response) => {
    try {
      const {
        topic,
        niche,
        targetAudience,
        monetizationGoal,
        existingTitles,
        uiLanguage,
      } = req.body as {
        topic?: string;
        niche?: string;
        targetAudience?: string;
        monetizationGoal?: string;
        existingTitles?: string[];
        uiLanguage?: "id" | "en";
      };
      const isEn = uiLanguage === "en";

      if (!topic?.trim()) {
        return res.status(400).json({
          error: isEn ? "Article topic is required." : "Topik artikel wajib diisi.",
        });
      }

      const ai = getAiClient();
      const internalPool =
        existingTitles && existingTitles.length > 0
          ? existingTitles.slice(0, 12).join(" | ")
          : isEn
          ? "No existing article list yet"
          : "Belum ada daftar artikel lama";

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction:
          "Kamu adalah Editor Kepala SEO & Arsitek Monetisasi Berlapis. Susun content brief berstandar EEAT tinggi, anti-AI-summary, dengan prioritas Information Gain (bukan memaksakan panjang kata bertele-tele). Untuk JSON-LD: prioritaskan WebApplication/SoftwareApplication bila halaman memuat micro-tool; tetap boleh menyertakan JSON-LD FAQPage untuk pemahaman entitas/GEO, namun ingatkan secara jujur bahwa sejak akhir 2023 Google membatasi tampilan rich result FAQ hanya untuk situs pemerintah dan kesehatan.\n\n" +
          (isEn ? SIX_PILLAR_GUIDANCE_EN : SIX_PILLAR_GUIDANCE_ID) +
          outputLangDirective(isEn),
        input: `Buat Content Brief siap tulis untuk topik berikut. Pastikan outline mencakup bukti fisik/hiper-lokal, arahan foto orisinal (bukan stok), penempatan tabel/checklist/widget interaktif di atas lipatan (1 URL = 1 search intent, anti-kanibalisasi tool vs artikel), penempatan afiliasi komersial & produk digital mandiri, ide lead magnet email, serta rencana distribusi Pinterest/Reddit/Shorts dan catatan Author Bio ahli lokal:
- Topik: ${topic}
- Niche: ${niche || "Multi-niche"}
- Target Pembaca: ${targetAudience || "Praktisi & pencari solusi nyata"}
- Tujuan Monetisasi: ${monetizationGoal || "AdSense + afiliasi komersial + produk digital + halaman pilar internal link"}
- Daftar Judul Artikel Eksisting di Blog (untuk saran internal linking): ${internalPool}`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              h1Title: { type: "string" },
              metaDescription: { type: "string" },
              searchIntent: { type: "string" },
              openingHook: { type: "string" },
              outline: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    heading: { type: "string" },
                    level: { type: "string", enum: ["H2", "H3"] },
                    keyPoints: {
                      type: "array",
                      items: { type: "string" },
                    },
                    informationGainElement: { type: "string" },
                    adSlotNote: { type: "string" },
                  },
                  required: [
                    "heading",
                    "level",
                    "keyPoints",
                    "informationGainElement",
                    "adSlotNote",
                  ],
                },
              },
              internalLinkIdeas: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    anchorText: { type: "string" },
                    targetArticleTitle: { type: "string" },
                    reason: { type: "string" },
                  },
                  required: ["anchorText", "targetArticleTitle", "reason"],
                },
              },
              faqSchemaJsonLd: { type: "string" },
            },
            required: [
              "h1Title",
              "metaDescription",
              "searchIntent",
              "openingHook",
              "outline",
              "internalLinkIdeas",
              "faqSchemaJsonLd",
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || "{}");
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 6. Feed Live Google Trends RSS (Real-time XML)
  app.get("/api/google-trends/live", async (req: Request, res: Response) => {
    try {
      const geo =
        typeof req.query.geo === "string" ? req.query.geo.toUpperCase() : "ID";
      const items = await fetchGoogleTrendsRss(geo);
      return res.json({
        geo: ALLOWED_GEOS.has(geo) ? geo : "ID",
        fetchedAt: new Date().toISOString(),
        items,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat Google Trends.";
      return res.status(502).json({ error: message });
    }
  });

  // 7. Rekomendasi Otomatis Ide Artikel dari Data Google Trends Live
  app.post(
    "/api/google-trends/recommend",
    async (req: Request, res: Response) => {
      try {
        const { geo, niches, trendItems, uiLanguage } = req.body as {
          geo?: string;
          niches?: string;
          trendItems?: ParsedTrendItem[];
          uiLanguage?: "id" | "en";
        };
        const isEn = uiLanguage === "en";

        const targetGeo =
          geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
        const liveItems =
          Array.isArray(trendItems) && trendItems.length > 0
            ? trendItems.slice(0, 20)
            : await fetchGoogleTrendsRss(targetGeo);

        const ai = getAiClient();
        const nicheList =
          niches?.trim() || "Teknologi, AI, Coding, Keuangan, Bisnis Digital";

        const trendsSummaryText = liveItems
          .map(
            (t, i) =>
              `${i + 1}. "${t.title}" (Estimasi Traffic: ${t.approxTraffic})${t.newsTitle ? ` — Berita: ${t.newsTitle}` : ""}`
          )
          .join("\n");

        const research = await runGroundedResearch(
          ai,
          `Berikut adalah daftar topik yang SEDANG TRENDING LIVE di Google Trends (${targetGeo}) hari ini:
${trendsSummaryText}

Niche blog saya: ${nicheList}.
Lakukan pencarian web singkat untuk melihat konteks tren di atas, lalu pilih atau jembatani topik tren yang bisa diolah menjadi artikel blog berdaya tahan lama (Newsjacking Evergreen / Panduan Komparasi / Micro-Tool) untuk memaksimalkan AdSense RPM dan menghindari artikel berita sekali lewat yang cepat mati.`,
          false
        );

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Pakar Strategi Konten Google Trends & AdSense Monetization. Tugasmu menyaring kebisingan skor bola/gosip sesaat di Google Trends dan mengubah momentum pencarian nyata menjadi ide artikel blog yang relevan dengan niche pengguna, anti-AI-Overview, dan berpotensi menghasilkan RPM stabil." +
            outputLangDirective(isEn),
          input: `Daftar Google Trends Live (${targetGeo}):
${trendsSummaryText}

Niche Blogger: ${nicheList}

Konteks Riset Web:
${research.text}

Buat 5 rekomendasi ide artikel otomatis terbaik (prioritaskan yang punya jembatan kuat ke niche blogger atau tren teknologi/ekonomi/utilitas).`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                recommendations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      basedOnTrend: { type: "string" },
                      articleTitle: { type: "string" },
                      niche: { type: "string" },
                      angleType: {
                        type: "string",
                        enum: [
                          "Newsjacking Evergreen",
                          "Panduan Komparasi",
                          "Micro-Tool Pendamping",
                          "Analisis Mendalam",
                        ],
                      },
                      whyItSurvivesAi: { type: "string" },
                      adsensePotential: {
                        type: "string",
                        enum: ["Tinggi", "Menengah-Tinggi", "Standar"],
                      },
                      urgencyWindow: { type: "string" },
                    },
                    required: [
                      "basedOnTrend",
                      "articleTitle",
                      "niche",
                      "angleType",
                      "whyItSurvivesAi",
                      "adsensePotential",
                      "urgencyWindow",
                    ],
                  },
                },
              },
              required: ["recommendations"],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}");
        return res.json({
          recommendations: parsed.recommendations ?? [],
          sources: research.sources,
        });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // 8. Validator Batch Ide Artikel dengan Google Trends + Autocomplete + SERP Grounding
  app.post(
    "/api/google-trends/validate",
    async (req: Request, res: Response) => {
      try {
        const { ideas, geo, niche, uiLanguage } = req.body as {
          ideas?: string[];
          geo?: string;
          niche?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = uiLanguage === "en";

        const cleanedIdeas = (ideas ?? [])
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 5);

        if (cleanedIdeas.length === 0) {
          return res.status(400).json({
            error: isEn
              ? "Enter at least 1 article idea or keyword."
              : "Masukkan minimal 1 ide artikel atau kata kunci.",
          });
        }

        const targetGeo =
          geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
        const ai = getAiClient();

        const [liveTrends, autocompleteList] = await Promise.all([
          fetchGoogleTrendsRss(targetGeo).catch(() => []),
          Promise.all(
            cleanedIdeas.map(async (idea) => ({
              idea,
              suggestions: await fetchGoogleAutocomplete(idea, targetGeo),
            }))
          ),
        ]);

        const liveTrendTitles = liveTrends
          .map((t) => `${t.title} (${t.approxTraffic})`)
          .join(", ");

        const autoText = autocompleteList
          .map(
            (a) =>
              `- Ide "${a.idea}": Google Autocomplete = [${a.suggestions.join(" | ") || "Tidak ada saran langsung"}]`
          )
          .join("\n");

        const research = await runGroundedResearch(
          ai,
          `Validasi potensi pencarian, tren Google Trends (wilayah ${targetGeo}), risiko terkanibal AI Overview, dan potensi CPC AdSense untuk daftar ide artikel berikut (Niche: ${niche || "Multi-niche"}):
${cleanedIdeas.map((id, i) => `${i + 1}. ${id}`).join("\n")}

Data Google Autocomplete real-time:
${autoText}

Daftar Google Trends Harian (${targetGeo}) saat ini:
${liveTrendTitles || "Tidak tersedia"}

Cek lewat Google Search apakah topik-topik ini sedang naik, stabil evergreen, musiman, atau sudah jenuh/dimakan AI Overview.`,
          false
        );

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Validator Ide Artikel SEO & Analis Google Trends. Berikan keputusan tegas (Layak Tulis Sekarang / Perlu Pivot Sudut Pandang / Hindari / Jenuh) agar blogger tidak membuang waktu menulis artikel yang berakhir hanya mendapat 10 pembaca per bulan." +
            outputLangDirective(isEn),
          input: `Validasi ${cleanedIdeas.length} ide artikel berikut untuk pasar ${targetGeo}:
${autoText}

Hasil Riset Google Search & Konteks Tren Terkini:
${research.text}

Pastikan setiap ide memiliki 1 objek hasil validasi yang mempertahankan teks "idea" persis seperti input.`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                validations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      idea: { type: "string" },
                      verdict: {
                        type: "string",
                        enum: [
                          "Layak Tulis Sekarang",
                          "Perlu Pivot Sudut Pandang",
                          "Hindari / Jenuh",
                        ],
                      },
                      trendMomentum: {
                        type: "string",
                        enum: [
                          "Naik Tajam",
                          "Evergreen Stabil",
                          "Musiman",
                          "Menurun",
                        ],
                      },
                      zeroClickRisk: {
                        type: "string",
                        enum: ["Tinggi", "Sedang", "Rendah"],
                      },
                      adsenseRpmPotential: {
                        type: "string",
                        enum: ["Tinggi", "Menengah", "Rendah"],
                      },
                      validationSummary: { type: "string" },
                      recommendedTitle: { type: "string" },
                      pivotSuggestion: { type: "string" },
                    },
                    required: [
                      "idea",
                      "verdict",
                      "trendMomentum",
                      "zeroClickRisk",
                      "adsenseRpmPotential",
                      "validationSummary",
                      "recommendedTitle",
                      "pivotSuggestion",
                    ],
                  },
                },
              },
              required: ["validations"],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}") as {
          validations?: Array<{
            idea: string;
            verdict:
              | "Layak Tulis Sekarang"
              | "Perlu Pivot Sudut Pandang"
              | "Hindari / Jenuh";
            trendMomentum:
              | "Naik Tajam"
              | "Evergreen Stabil"
              | "Musiman"
              | "Menurun";
            zeroClickRisk: "Tinggi" | "Sedang" | "Rendah";
            adsenseRpmPotential: "Tinggi" | "Menengah" | "Rendah";
            validationSummary: string;
            recommendedTitle: string;
            pivotSuggestion: string;
          }>;
        };

        const enriched = (parsed.validations ?? []).map((val, idx) => {
          const matchedAuto =
            autocompleteList[idx] ??
            autocompleteList.find(
              (a) => a.idea.toLowerCase() === val.idea.toLowerCase()
            );
          const originalIdea = matchedAuto?.idea ?? val.idea;
          return {
            ...val,
            idea: originalIdea,
            autocompleteQueries: matchedAuto?.suggestions ?? [],
            googleTrendsExploreUrl: `https://trends.google.com/trends/explore?q=${encodeURIComponent(originalIdea)}&geo=${targetGeo}`,
            sources: research.sources,
          };
        });

        return res.json({ validations: enriched });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // 9. Penyeimbang Topik Lonjakan Harian vs Evergreen Content (Google Trends Comparator)
  app.post(
    "/api/google-trends/balance",
    async (req: Request, res: Response) => {
      try {
        const { niche, spikeTopic, evergreenTopic, geo, uiLanguage } = req.body as {
          niche?: string;
          spikeTopic?: string;
          evergreenTopic?: string;
          geo?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = uiLanguage === "en";

        const cleanSpike = spikeTopic?.trim();
        const cleanEvergreen = evergreenTopic?.trim();

        if (!cleanSpike || !cleanEvergreen) {
          return res.status(400).json({
            error: isEn
              ? "Fill both fields: Daily Spike Topic and Evergreen Pillar Topic."
              : "Isi kedua topik: Topik Lonjakan Harian dan Topik Evergreen pembanding.",
          });
        }

        const targetGeo =
          geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
        const targetNiche = niche?.trim() || "Teknologi & Bisnis Digital";
        const ai = getAiClient();

        const [spikeAuto, evergreenAuto, liveTrends] = await Promise.all([
          fetchGoogleAutocomplete(cleanSpike, targetGeo),
          fetchGoogleAutocomplete(cleanEvergreen, targetGeo),
          fetchGoogleTrendsRss(targetGeo).catch(() => []),
        ]);

        const inLiveRss = liveTrends.some(
          (t) =>
            t.title.toLowerCase().includes(cleanSpike.toLowerCase()) ||
            cleanSpike.toLowerCase().includes(t.title.toLowerCase())
        );

        const research = await runGroundedResearch(
          ai,
          `Bandingkan keseimbangan antara topik lonjakan harian ("${cleanSpike}") vs topik evergreen ("${cleanEvergreen}") dalam niche "${targetNiche}" untuk wilayah ${targetGeo}.
Data pendukung langsung:
- Topik Lonjakan masuk feed RSS harian Google Trends saat ini? ${inLiveRss ? "YA, terdeteksi aktif" : "Belum/tidak di top 20 RSS harian"}
- Google Autocomplete Topik Lonjakan: ${spikeAuto.join(" | ") || "Minim saran"}
- Google Autocomplete Topik Evergreen: ${evergreenAuto.join(" | ") || "Minim saran"}

Lakukan pencarian Google Search untuk menilai umur tren topik harian tersebut, apakah topik evergreen-nya memiliki permintaan stabil sepanjang tahun, dan bagaimana menjembatani keduanya dalam arsitektur Hub & Spoke untuk memaksimalkan AdSense.`,
          false
        );

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Ahli Strategi Portfolio Konten SEO & AdSense. Bantu blogger menyeimbangkan artikel berita/lonjakan harian (traffic cepat, umur pendek) dengan artikel evergreen (stabil, RPM tinggi) dalam satu niche yang sama agar blog hidup di Google Discover maupun Search." +
            outputLangDirective(isEn),
          input: `Evaluasi keseimbangan pasangan topik berikut dalam niche "${targetNiche}" (${targetGeo}):
1. Topik Lonjakan Harian (Spike): "${cleanSpike}" (Autocomplete: ${spikeAuto.join(", ") || "-"})
2. Topik Evergreen (Hub): "${cleanEvergreen}" (Autocomplete: ${evergreenAuto.join(", ") || "-"})

Konteks Riset Web:
${research.text}

Susun rasio komposisi ideal, analisis masa hidup masing-masing, checklist validasi memakai grafik Google Trends 12 Bulan vs 7 Hari, dan blueprint internal link Hub & Spoke.`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                recommendedMixRatio: {
                  type: "object",
                  properties: {
                    spikePercent: { type: "integer" },
                    evergreenPercent: { type: "integer" },
                    rationale: { type: "string" },
                  },
                  required: ["spikePercent", "evergreenPercent", "rationale"],
                },
                spikeAssessment: {
                  type: "object",
                  properties: {
                    trendPattern: {
                      type: "string",
                      enum: [
                        "Jarum Sesaat (1-7 Hari)",
                        "Gelombang Menengah (2-6 Minggu)",
                        "Pemicu Tren Baru",
                      ],
                    },
                    estimatedLifespan: { type: "string" },
                    adsenseRole: { type: "string" },
                  },
                  required: [
                    "trendPattern",
                    "estimatedLifespan",
                    "adsenseRole",
                  ],
                },
                evergreenAssessment: {
                  type: "object",
                  properties: {
                    trendPattern: {
                      type: "string",
                      enum: [
                        "Stabil Sepanjang Tahun",
                        "Musiman Berulang",
                        "Bertumbuh Perlahan",
                      ],
                    },
                    estimatedLifespan: { type: "string" },
                    adsenseRole: { type: "string" },
                  },
                  required: [
                    "trendPattern",
                    "estimatedLifespan",
                    "adsenseRole",
                  ],
                },
                validationChecklist: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      criterion: { type: "string" },
                      howToCheckInTrends: { type: "string" },
                      passCondition: { type: "string" },
                    },
                    required: [
                      "criterion",
                      "howToCheckInTrends",
                      "passCondition",
                    ],
                  },
                },
                hubAndSpokePlan: {
                  type: "object",
                  properties: {
                    bridgeSummary: { type: "string" },
                    internalLinkAnchorFromSpikeToEvergreen: { type: "string" },
                    evergreenUpgradeToCatchSpike: { type: "string" },
                    publishingCadence: { type: "string" },
                  },
                  required: [
                    "bridgeSummary",
                    "internalLinkAnchorFromSpikeToEvergreen",
                    "evergreenUpgradeToCatchSpike",
                    "publishingCadence",
                  ],
                },
              },
              required: [
                "recommendedMixRatio",
                "spikeAssessment",
                "evergreenAssessment",
                "validationChecklist",
                "hubAndSpokePlan",
              ],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}") as {
          recommendedMixRatio: {
            spikePercent: number;
            evergreenPercent: number;
            rationale: string;
          };
          spikeAssessment: {
            trendPattern:
              | "Jarum Sesaat (1-7 Hari)"
              | "Gelombang Menengah (2-6 Minggu)"
              | "Pemicu Tren Baru";
            estimatedLifespan: string;
            adsenseRole: string;
          };
          evergreenAssessment: {
            trendPattern:
              | "Stabil Sepanjang Tahun"
              | "Musiman Berulang"
              | "Bertumbuh Perlahan";
            estimatedLifespan: string;
            adsenseRole: string;
          };
          validationChecklist: Array<{
            criterion: string;
            howToCheckInTrends: string;
            passCondition: string;
          }>;
          hubAndSpokePlan: {
            bridgeSummary: string;
            internalLinkAnchorFromSpikeToEvergreen: string;
            evergreenUpgradeToCatchSpike: string;
            publishingCadence: string;
          };
        };

        const qPair = `${encodeURIComponent(cleanSpike)},${encodeURIComponent(cleanEvergreen)}`;

        return res.json({
          recommendedMixRatio: parsed.recommendedMixRatio,
          spikeAssessment: {
            topic: cleanSpike,
            ...parsed.spikeAssessment,
            autocompleteQueries: spikeAuto,
          },
          evergreenAssessment: {
            topic: cleanEvergreen,
            ...parsed.evergreenAssessment,
            autocompleteQueries: evergreenAuto,
          },
          validationChecklist: parsed.validationChecklist,
          hubAndSpokePlan: parsed.hubAndSpokePlan,
          compare12MonthsUrl: `https://trends.google.com/trends/explore?date=today%2012-m&geo=${targetGeo}&q=${qPair}`,
          compare7DaysUrl: `https://trends.google.com/trends/explore?date=now%207-d&geo=${targetGeo}&q=${qPair}`,
          sources: research.sources,
        });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // 10. Alat Peringatan Otomatis Risiko Tergantikan AI Search Resume + Pembenaran Lanjut/Tidak
  app.post(
    "/api/ai-replacement-warning",
    async (req: Request, res: Response) => {
      try {
        const {
          title,
          targetKeyword,
          niche,
          language,
          uiLanguage,
          draftContent,
          uniqueAssets,
        } = req.body as {
          title?: string;
          targetKeyword?: string;
          niche?: string;
          language?: "id" | "en";
          uiLanguage?: "id" | "en";
          draftContent?: string;
          uniqueAssets?: string[];
        };
        const isEn = uiLanguage === "en";

        if (!title?.trim() && !targetKeyword?.trim()) {
          return res.status(400).json({
            error: isEn
              ? "Enter a planned article title or target keyword."
              : "Masukkan judul rencana artikel atau kata kunci target.",
          });
        }

        const ai = getAiClient();
        const querySubject = targetKeyword?.trim() || title?.trim() || "";
        const targetLang = language === "en" ? "Inggris (Global)" : "Indonesia";
        const assetsList =
          uniqueAssets && uniqueAssets.length > 0
            ? uniqueAssets.join(", ")
            : "Belum ada aset unik (hanya teks artikel standar)";

        const research = await runGroundedResearch(
          ai,
          `Simulasikan hasil pencarian Google saat ini untuk kueri: "${querySubject}" (Judul rencana: "${title || querySubject}", Bahasa: ${targetLang}).
Cek apakah pertanyaan ini langsung terjawab tuntas oleh AI Overview / AI Search Resume / Featured Snippet tanpa perlu user mengklik website blog, dan siapa saja kompetitor yang saat ini menduduki halaman 1.`,
          false
        );

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Sistem Peringatan Dini Anti-Kanibalisasi AI Search & Analis Kelayakan Produksi Konten AdSense. Tugasmu bersikap sangat objektif dan kritis: jika sebuah artikel bisa dirangkum tuntas oleh AI Search Resume dalam 1 paragraf atau 5 poin bullet sehingga tidak ada yang mau klik (berujung 10 pembaca/bulan), keluarkan peringatan keras agar blogger tidak membuang waktu—atau berikan alasan pembenaran yang sah jika memang masih layak dilanjutkan." +
            outputLangDirective(isEn),
          input: `Evaluasi kelayakan pembuatan/kelanjutan artikel berikut:
- Judul Rencana: ${title || "(Belum ditentukan)"}
- Kata Kunci Target: ${querySubject}
- Niche: ${niche || "Multi-niche"}
- Bahasa: ${targetLang}
- Aset Unik yang Dimiliki Penulis: ${assetsList}
${draftContent?.trim() ? `- Rencana Outline / Draft Konten:\n${draftContent.trim().slice(0, 2500)}` : "- Rencana Outline / Draft: Belum diisi"}

Hasil Cek SERP & Konteks Pencarian Live:
${research.text}

Tugas:
1. Tentukan alertLevel ("BAHAYA TINGGI", "PERINGATAN SEDANG", atau "AMAN") dan decision ("Hentikan & Ganti Konsep", "Lanjut dengan Syarat Ketat", atau "Layak Dilanjutkan").
2. Berikan replacementProbabilityPercent (0-100).
3. Tulis simulatedAiResume: contoh nyata ringkasan jawaban AI Search (3-5 kalimat) yang kemungkinan muncul paling atas di hasil pencarian untuk kueri ini, agar blogger melihat langsung apa yang membuat pembaca batal klik.
4. Berikan 3-4 stopOrGoReasons (faktor yang mendukung lanjut vs menghambat/berisiko).
5. Berikan mandatoryConditionsToProceed (syarat mutlak jika tetap ingin menulis/melanjutkan artikel ini).
6. Berikan 3 antiAiPivotAngles (judul baru + alasan tidak bisa digantikan ringkasan AI + aset yang harus disematkan).`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                alertLevel: {
                  type: "string",
                  enum: ["BAHAYA TINGGI", "PERINGATAN SEDANG", "AMAN"],
                },
                decision: {
                  type: "string",
                  enum: [
                    "Hentikan & Ganti Konsep",
                    "Lanjut dengan Syarat Ketat",
                    "Layak Dilanjutkan",
                  ],
                },
                replacementProbabilityPercent: { type: "integer" },
                simulatedAiResume: { type: "string" },
                stopOrGoReasons: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      factor: { type: "string" },
                      stance: {
                        type: "string",
                        enum: ["Mendukung Lanjut", "Menghambat / Berisiko"],
                      },
                      explanation: { type: "string" },
                    },
                    required: ["factor", "stance", "explanation"],
                  },
                },
                mandatoryConditionsToProceed: {
                  type: "array",
                  items: { type: "string" },
                },
                antiAiPivotAngles: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      newTitle: { type: "string" },
                      whyAiCannotReplace: { type: "string" },
                      suggestedAsset: { type: "string" },
                    },
                    required: [
                      "newTitle",
                      "whyAiCannotReplace",
                      "suggestedAsset",
                    ],
                  },
                },
                adsenseSurvivalNote: { type: "string" },
              },
              required: [
                "alertLevel",
                "decision",
                "replacementProbabilityPercent",
                "simulatedAiResume",
                "stopOrGoReasons",
                "mandatoryConditionsToProceed",
                "antiAiPivotAngles",
                "adsenseSurvivalNote",
              ],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}");
        return res.json({ ...parsed, sources: research.sources });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // 11. Arsitek Struktur Internal Linking & Silo Antar Artikel
  app.post(
    "/api/link-architect/internal",
    async (req: Request, res: Response) => {
      try {
        const {
          articlesList,
          architectureModel,
          targetPillar,
          blogNicheSummary,
          uiLanguage,
        } = req.body as {
          articlesList?: Array<{
            title: string;
            niche?: string;
            monthlyViews?: number;
            currentRpmIdr?: number;
          }>;
          architectureModel?: string;
          targetPillar?: string;
          blogNicheSummary?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = uiLanguage === "en";

        const cleanedArticles = (articlesList ?? [])
          .filter((a) => a && typeof a.title === "string" && a.title.trim())
          .slice(0, 25);

        if (cleanedArticles.length < 2) {
          return res.status(400).json({
            error: isEn
              ? "At least 2 article titles are required to build an internal link map."
              : "Minimal dibutuhkan 2 judul artikel untuk menyusun peta internal link.",
          });
        }

        const ai = getAiClient();
        const modelStyle =
          architectureModel?.trim() || "Hub & Spoke (Pillar-Cluster)";

        const formattedArticles = cleanedArticles
          .map(
            (a, i) =>
              `${i + 1}. "${a.title}" (Niche: ${a.niche || (isEn ? "General" : "Umum")}, Traffic: ${a.monthlyViews ?? 0} PV/${isEn ? "mo" : "bln"}, RPM: ${isEn ? `$${((a.currentRpmIdr ?? 15000) / 16000).toFixed(2)}` : `Rp ${a.currentRpmIdr ?? 15000}`})`
          )
          .join("\n");

        const interaction = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Arsitek Struktur Link SEO & Spesialis Topical Authority. Tugasmu merancang peta internal link yang mengalirkan PageRank dan pembaca dari artikel ber-traffic atau berita ke artikel Pilar/Money Page ber-RPM tinggi, mendeteksi orphan pages & keyword cannibalization, serta menjaga distribusi anchor text tetap natural di mata algoritma Google." +
            outputLangDirective(isEn),
          input: `Rancang arsitektur internal linking untuk portofolio artikel berikut:
- Model Arsitektur yang Dipilih: ${modelStyle}
- Ringkasan Niche Blog: ${blogNicheSummary || "Multi-niche"}
- Artikel Pilar / Money Page Target: ${targetPillar?.trim() || "Tentukan otomatis dari artikel berpotensi RPM tertinggi"}

Daftar Artikel:
${formattedArticles}`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                architectureModel: { type: "string" },
                strategySummary: { type: "string" },
                siloClusters: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      pillarTitle: { type: "string" },
                      pillarRole: { type: "string" },
                      supportingArticles: {
                        type: "array",
                        items: { type: "string" },
                      },
                      monetizationFocus: { type: "string" },
                    },
                    required: [
                      "pillarTitle",
                      "pillarRole",
                      "supportingArticles",
                      "monetizationFocus",
                    ],
                  },
                },
                linkMatrix: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      sourceArticle: { type: "string" },
                      targetArticle: { type: "string" },
                      recommendedAnchor: { type: "string" },
                      placementNote: { type: "string" },
                      seoAndRpmImpact: { type: "string" },
                    },
                    required: [
                      "sourceArticle",
                      "targetArticle",
                      "recommendedAnchor",
                      "placementNote",
                      "seoAndRpmImpact",
                    ],
                  },
                },
                orphanOrCannibalWarnings: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      articleTitle: { type: "string" },
                      issueType: {
                        type: "string",
                        enum: [
                          "Orphan Risk",
                          "Keyword Cannibalization",
                          "Weak Topical Bridge",
                        ],
                      },
                      fixAction: { type: "string" },
                    },
                    required: ["articleTitle", "issueType", "fixAction"],
                  },
                },
                anchorDistributionRule: {
                  type: "object",
                  properties: {
                    brandedOrUrlPercent: { type: "integer" },
                    naturalContextualPercent: { type: "integer" },
                    partialMatchPercent: { type: "integer" },
                    exactMatchMaxPercent: { type: "integer" },
                    explanation: { type: "string" },
                  },
                  required: [
                    "brandedOrUrlPercent",
                    "naturalContextualPercent",
                    "partialMatchPercent",
                    "exactMatchMaxPercent",
                    "explanation",
                  ],
                },
              },
              required: [
                "architectureModel",
                "strategySummary",
                "siloClusters",
                "linkMatrix",
                "orphanOrCannibalWarnings",
                "anchorDistributionRule",
              ],
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text || "{}");
        return res.json(parsed);
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // 12. Strategi Linking Multi-Blog (Milik Sendiri) & Kerjasama Blog Lain
  app.post(
    "/api/link-architect/network",
    async (req: Request, res: Response) => {
      try {
        const {
          mode,
          ownBlogsDescription,
          partnerProfile,
          collaborationGoal,
          uiLanguage,
        } = req.body as {
          mode?: "own-blogs" | "partner-blogs" | "both";
          ownBlogsDescription?: string;
          partnerProfile?: string;
          collaborationGoal?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = uiLanguage === "en";

        const activeMode = mode || "both";
        const ownBlogs =
          ownBlogsDescription?.trim() ||
          "Blog A (Teknologi & AI), Blog B (Keuangan Freelancer), Blog C (Tutorial Web)";
        const partner =
          partnerProfile?.trim() ||
          "Blog/komunitas IT, media startup lokal, dan blog produktivitas kerja";
        const goal =
          collaborationGoal?.trim() ||
          "Meningkatkan otoritas domain, traffic rujukan berkualitas, dan keamanan jangka panjang tanpa melanggar Google Link Spam Policy";

        const ai = getAiClient();

        const research = await runGroundedResearch(
          ai,
          `Cek panduan terbaru Google Search Link Spam Policy (penggunaan rel="sponsored", rel="nofollow", larangan link exchange berlebihan / skema PBN, serta praktik terbaik digital PR dan co-marketing antar blog) untuk mendukung strategi multi-blog dan kerjasama antar blogger.`,
          false
        );

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Pakar Arsitektur Jaringan Blog, Digital PR, dan Kepatuhan Kebijakan Spam Google. Berikan strategi konkret namun 100% patuh aturan Google (Google Link Spam Policy): jelaskan cara menghubungkan beberapa blog milik sendiri tanpa terlihat seperti PBN, cara mengajak kerjasama blog lain secara profesional, teknis penandaan rel attribute, larangan keras, dan mitigasi risikonya." +
            outputLangDirective(isEn),
          input: `Susun strategi lengkap untuk skenario berikut:
- Mode Fokus: ${activeMode}
- Daftar Blog Milik User Sendiri: ${ownBlogs}
- Profil Calon Partner Blog Lain: ${partner}
- Tujuan Kerjasama: ${goal}

Referensi Kebijakan Google Link Spam Terkini:
${research.text}`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                topologyRecommendation: { type: "string" },
                ownBlogsStrategy: {
                  type: "object",
                  properties: {
                    safeLinkingPattern: { type: "string" },
                    crossBlogBridges: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          fromBlog: { type: "string" },
                          toBlog: { type: "string" },
                          contextualBridgeIdea: { type: "string" },
                          relAttribute: { type: "string" },
                          frequencyLimit: { type: "string" },
                        },
                        required: [
                          "fromBlog",
                          "toBlog",
                          "contextualBridgeIdea",
                          "relAttribute",
                          "frequencyLimit",
                        ],
                      },
                    },
                    footprintAndPbnAvoidance: {
                      type: "array",
                      items: { type: "string" },
                    },
                  },
                  required: [
                    "safeLinkingPattern",
                    "crossBlogBridges",
                    "footprintAndPbnAvoidance",
                  ],
                },
                partnerCollaborationStrategy: {
                  type: "object",
                  properties: {
                    outreachPitchTemplate: { type: "string" },
                    collaborationModels: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          modelName: { type: "string" },
                          howItWorksTechnically: { type: "string" },
                          mutualBenefit: { type: "string" },
                          requiredRelAttribute: { type: "string" },
                        },
                        required: [
                          "modelName",
                          "howItWorksTechnically",
                          "mutualBenefit",
                          "requiredRelAttribute",
                        ],
                      },
                    },
                    strictProhibitions: {
                      type: "array",
                      items: { type: "string" },
                    },
                    riskMitigationSteps: {
                      type: "array",
                      items: { type: "string" },
                    },
                  },
                  required: [
                    "outreachPitchTemplate",
                    "collaborationModels",
                    "strictProhibitions",
                    "riskMitigationSteps",
                  ],
                },
              },
              required: [
                "topologyRecommendation",
                "ownBlogsStrategy",
                "partnerCollaborationStrategy",
              ],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}");
        return res.json({
          mode: activeMode,
          ...parsed,
          sources: research.sources,
        });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // Live Domain Age & WHOIS/RDAP Checker (for Stok Domain + DNSRobot integration)
  const DOMAIN_HOSTNAME_REGEX =
    /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

  const normalizeDomainInput = (raw: string): string => {
    let cleaned = raw.trim().toLowerCase();
    cleaned = cleaned.replace(/^https?:\/\//, "");
    cleaned = cleaned.split("/")[0] || "";
    cleaned = cleaned.split("?")[0] || "";
    cleaned = cleaned.split("#")[0] || "";
    cleaned = cleaned.split(":")[0] || "";
    cleaned = cleaned.replace(/\.+$/, "");
    if (cleaned.startsWith("www.")) {
      cleaned = cleaned.slice(4);
    }
    return cleaned;
  };

  const toIsoDateOnly = (rawDate: unknown): string => {
    if (typeof rawDate !== "string" || !rawDate.trim()) return "";
    const parsedMs = Date.parse(rawDate);
    if (Number.isNaN(parsedMs)) return "";
    return new Date(parsedMs).toISOString().slice(0, 10);
  };

  const extractRegistrarFromRdap = (
    entities: unknown
  ): { registrar: string; ianaId: string } => {
    if (!Array.isArray(entities)) return { registrar: "", ianaId: "" };
    for (const entity of entities) {
      if (!entity || typeof entity !== "object") continue;
      const roles =
        "roles" in entity && Array.isArray(entity.roles) ? entity.roles : [];
      if (!roles.includes("registrar")) continue;

      let registrar = "";
      let ianaId = "";

      if (
        "vcardArray" in entity &&
        Array.isArray(entity.vcardArray) &&
        Array.isArray(entity.vcardArray[1])
      ) {
        for (const prop of entity.vcardArray[1]) {
          if (
            Array.isArray(prop) &&
            prop[0] === "fn" &&
            typeof prop[3] === "string"
          ) {
            registrar = prop[3].trim();
            break;
          }
        }
      }

      if ("publicIds" in entity && Array.isArray(entity.publicIds)) {
        for (const pid of entity.publicIds) {
          if (
            pid &&
            typeof pid === "object" &&
            "identifier" in pid &&
            typeof pid.identifier === "string"
          ) {
            ianaId = pid.identifier.trim();
            break;
          }
        }
      }

      if (!registrar && "handle" in entity && typeof entity.handle === "string") {
        registrar = entity.handle.trim();
      }

      return { registrar, ianaId };
    }
    return { registrar: "", ianaId: "" };
  };

  const fetchWithTimeout = async (url: string, timeoutMs: number) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "application/rdap+json, application/json",
          "User-Agent": "FIGXO-RDAP-Checker/1.0",
        },
      });
    } finally {
      clearTimeout(timer);
    }
  };

  app.get("/api/domains/check-age", async (req: Request, res: Response) => {
    const rawDomain =
      typeof req.query.domain === "string" ? req.query.domain : "";
    const domain = normalizeDomainInput(rawDomain);
    const dnsrobotUrl = `https://dnsrobot.net/domain-age-checker?domain=${encodeURIComponent(
      domain || rawDomain.trim() || "test.com"
    )}`;

    if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
      return res.status(400).json({
        error:
          "Format nama domain tidak valid. Gunakan format seperti test.com atau calculator.my.id.",
        dnsrobotUrl,
      });
    }

    const rdapTargets: Array<{ label: string; url: string }> = domain.endsWith(
      ".id"
    )
      ? [
          {
            label: "RDAP PANDI (rdap.pandi.id)",
            url: `https://rdap.pandi.id/rdap/domain/${encodeURIComponent(domain)}`,
          },
          {
            label: "RDAP Registry (rdap.org)",
            url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
          },
        ]
      : domain.endsWith(".com")
      ? [
          {
            label: "RDAP Verisign (.com)",
            url: `https://rdap.verisign.com/com/v1/domain/${encodeURIComponent(
              domain
            )}`,
          },
          {
            label: "RDAP Registry (rdap.org)",
            url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
          },
        ]
      : domain.endsWith(".net")
      ? [
          {
            label: "RDAP Verisign (.net)",
            url: `https://rdap.verisign.com/net/v1/domain/${encodeURIComponent(
              domain
            )}`,
          },
          {
            label: "RDAP Registry (rdap.org)",
            url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
          },
        ]
      : [
          {
            label: "RDAP Registry (rdap.org)",
            url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
          },
        ];

    let rdapData: Record<string, unknown> | null = null;
    let rdapSource = "";
    let lastStatus = 0;

    for (const target of rdapTargets) {
      try {
        const resp = await fetchWithTimeout(target.url, 8000);
        lastStatus = resp.status;
        if (resp.ok) {
          const json = (await resp.json()) as Record<string, unknown>;
          if (json && typeof json === "object") {
            rdapData = json;
            rdapSource = target.label;
            break;
          }
        }
      } catch {
        // try next allowlisted RDAP target
      }
    }

    if (!rdapData) {
      return res.status(lastStatus === 404 ? 404 : 502).json({
        error:
          lastStatus === 404
            ? `Data RDAP untuk ${domain} tidak ditemukan (domain mungkin belum terdaftar atau registry menutup lookup publik).`
            : `Server RDAP sedang sibuk/timeout saat memeriksa ${domain}. Silakan cek langsung melalui DNSRobot.`,
        domain,
        dnsrobotUrl,
      });
    }

    const events = Array.isArray(rdapData.events) ? rdapData.events : [];
    let registered = "";
    let expires = "";
    let lastChanged = "";

    for (const ev of events) {
      if (!ev || typeof ev !== "object") continue;
      const action =
        "eventAction" in ev && typeof ev.eventAction === "string"
          ? ev.eventAction.toLowerCase()
          : "";
      const dateStr =
        "eventDate" in ev ? toIsoDateOnly(ev.eventDate) : "";
      if (!dateStr) continue;
      if (action === "registration" && !registered) registered = dateStr;
      if (action === "expiration" && !expires) expires = dateStr;
      if (action === "last changed" && !lastChanged) lastChanged = dateStr;
    }

    const now = new Date();
    const todayUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );

    let ageDays = 0;
    let ageYears = 0;
    if (registered) {
      const regMs = Date.parse(`${registered}T00:00:00Z`);
      if (!Number.isNaN(regMs)) {
        ageDays = Math.max(0, Math.floor((todayUtc - regMs) / 86400000));
        ageYears = Math.floor(ageDays / 365);
      }
    }

    let daysToExpiry = 365;
    if (expires) {
      const expMs = Date.parse(`${expires}T00:00:00Z`);
      if (!Number.isNaN(expMs)) {
        daysToExpiry = Math.ceil((expMs - todayUtc) / 86400000);
      }
    }

    const { registrar, ianaId } = extractRegistrarFromRdap(rdapData.entities);
    const statusList = Array.isArray(rdapData.status)
      ? rdapData.status.filter((s): s is string => typeof s === "string")
      : [];
    const domainStatus = statusList.includes("active")
      ? "ok"
      : statusList[0] || "ok";

    // Optional fast Wayback CDX lookup for first archive timestamp (3.5s max)
    let firstArchived = "";
    let archivedBeforeRegistration: "yes" | "no" | "" = "";
    try {
      const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(
        domain
      )}&output=json&limit=1&fl=timestamp&filter=statuscode:200`;
      const cdxResp = await fetchWithTimeout(cdxUrl, 3500);
      if (cdxResp.ok) {
        const cdxRows = (await cdxResp.json()) as unknown;
        if (
          Array.isArray(cdxRows) &&
          cdxRows.length >= 2 &&
          Array.isArray(cdxRows[1]) &&
          typeof cdxRows[1][0] === "string" &&
          cdxRows[1][0].length >= 8
        ) {
          const ts = cdxRows[1][0];
          firstArchived = `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(
            6,
            8
          )}`;
          if (registered) {
            archivedBeforeRegistration =
              firstArchived < registered ? "yes" : "no";
          }
        }
      }
    } catch {
      // Wayback lookup is optional; ignore timeouts/errors
    }

    return res.json({
      domain,
      registered,
      expires,
      lastChanged,
      ageDays,
      ageYears,
      daysToExpiry,
      registrar,
      ianaId,
      domainStatus,
      firstArchived,
      archivedBeforeRegistration,
      source: rdapSource,
      dnsrobotUrl,
      checkedAt: new Date().toISOString(),
    });
  });

  // SSRF Guard helpers for Live Footprint Checker
  const isPrivateOrReservedIpv4 = (ip: string): boolean => {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  };

  const isPublicIpAddress = (rawIp: string): boolean => {
    const ip = rawIp.trim().toLowerCase();
    if (!ip) return false;
    if (net.isIPv4(ip)) {
      return !isPrivateOrReservedIpv4(ip);
    }
    if (net.isIPv6(ip)) {
      if (ip === "::1" || ip === "::") return false;
      if (ip.startsWith("::ffff:")) {
        const mapped = ip.slice(7);
        if (net.isIPv4(mapped)) return !isPrivateOrReservedIpv4(mapped);
      }
      if (ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) {
        return false;
      }
      return true;
    }
    return false;
  };

  const resolveValidatedPublicIps = async (
    hostname: string
  ): Promise<{ ok: boolean; ips: string[]; error?: string }> => {
    try {
      const records = await dns.lookup(hostname, { all: true });
      const ips = records.map((r) => r.address).filter(Boolean);
      if (ips.length === 0) {
        return { ok: false, ips: [], error: "DNS record tidak ditemukan" };
      }
      if (ips.some((ip) => !isPublicIpAddress(ip))) {
        return {
          ok: false,
          ips: [],
          error: "IP tujuan berada pada jaringan internal yang dibatasi",
        };
      }
      return { ok: true, ips };
    } catch (err) {
      return {
        ok: false,
        ips: [],
        error:
          err instanceof Error
            ? `DNS lookup gagal (${err.message})`
            : "DNS lookup gagal",
      };
    }
  };

  const probeTlsCertificate = (
    ip: string,
    servername: string,
    timeoutMs = 4000
  ): Promise<{
    sslValid: boolean;
    sslExpiresAt: string;
    sslIssuer: string;
    sslError?: string;
  }> =>
    new Promise((resolve) => {
      let settled = false;
      const done = (resObj: {
        sslValid: boolean;
        sslExpiresAt: string;
        sslIssuer: string;
        sslError?: string;
      }) => {
        if (!settled) {
          settled = true;
          resolve(resObj);
        }
      };

      const socket = tls.connect(
        {
          host: ip,
          port: 443,
          servername,
          rejectUnauthorized: false,
        },
        () => {
          try {
            const cert = socket.getPeerCertificate();
            const validToStr =
              cert && typeof cert.valid_to === "string" ? cert.valid_to : "";
            const validToMs = validToStr ? Date.parse(validToStr) : NaN;
            const notExpired = !Number.isNaN(validToMs) && validToMs > Date.now();
            const sslExpiresAt = !Number.isNaN(validToMs)
              ? new Date(validToMs).toISOString().slice(0, 10)
              : "";
            const issuerOrg =
              cert?.issuer &&
              typeof cert.issuer === "object" &&
              "O" in cert.issuer &&
              typeof cert.issuer.O === "string"
                ? cert.issuer.O
                : "";
            const sslValid = Boolean(socket.authorized && notExpired);
            done({
              sslValid,
              sslExpiresAt,
              sslIssuer: issuerOrg,
              sslError: sslValid
                ? undefined
                : socket.authorizationError
                ? String(socket.authorizationError)
                : notExpired
                ? undefined
                : "Sertifikat kedaluwarsa",
            });
          } catch {
            done({
              sslValid: false,
              sslExpiresAt: "",
              sslIssuer: "",
              sslError: "Gagal membaca sertifikat TLS",
            });
          } finally {
            socket.destroy();
          }
        }
      );

      socket.setTimeout(timeoutMs, () => {
        socket.destroy();
        done({
          sslValid: false,
          sslExpiresAt: "",
          sslIssuer: "",
          sslError: "TLS timeout",
        });
      });

      socket.on("error", (err) => {
        socket.destroy();
        done({
          sslValid: false,
          sslExpiresAt: "",
          sslIssuer: "",
          sslError: err.message || "Koneksi TLS ditolak",
        });
      });
    });

  const safeExternalHttpGet = async (
    initialUrl: string,
    timeoutMs = 5000,
    method: "GET" | "HEAD" = "GET"
  ): Promise<{
    ok: boolean;
    status: number | null;
    finalUrl: string;
    body: string;
    elapsedMs: number;
    error?: string;
  }> => {
    const start = Date.now();
    let currentUrl = initialUrl;

    for (let hop = 0; hop < 3; hop += 1) {
      let parsed: URL;
      try {
        parsed = new URL(currentUrl);
      } catch {
        return {
          ok: false,
          status: null,
          finalUrl: currentUrl,
          body: "",
          elapsedMs: Date.now() - start,
          error: "URL tidak valid",
        };
      }

      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return {
          ok: false,
          status: null,
          finalUrl: currentUrl,
          body: "",
          elapsedMs: Date.now() - start,
          error: "Skema URL dibatasi hanya HTTP/HTTPS",
        };
      }

      const dnsCheck = await resolveValidatedPublicIps(parsed.hostname);
      if (!dnsCheck.ok) {
        return {
          ok: false,
          status: null,
          finalUrl: currentUrl,
          body: "",
          elapsedMs: Date.now() - start,
          error: dnsCheck.error || "DNS gagal",
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const resp = await fetch(currentUrl, {
          method,
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; FIGXO-WebmasterAudit/1.0)",
            Accept: "text/html,application/xml,text/plain,*/*;q=0.8",
          },
        });

        if (resp.status >= 300 && resp.status < 400) {
          const location = resp.headers.get("location");
          if (location) {
            currentUrl = new URL(location, currentUrl).toString();
            continue;
          }
        }

        const rawText = method === "HEAD" ? "" : await resp.text();
        const body = rawText.slice(0, 350_000);
        return {
          ok: resp.ok,
          status: resp.status,
          finalUrl: currentUrl,
          body,
          elapsedMs: Date.now() - start,
        };
      } catch (err) {
        const message =
          err instanceof Error && err.name === "AbortError"
            ? "Timeout permintaan HTTP"
            : err instanceof Error
            ? err.message
            : "Permintaan HTTP gagal";
        return {
          ok: false,
          status: null,
          finalUrl: currentUrl,
          body: "",
          elapsedMs: Date.now() - start,
          error: message,
        };
      } finally {
        clearTimeout(timer);
      }
    }

    return {
      ok: false,
      status: null,
      finalUrl: currentUrl,
      body: "",
      elapsedMs: Date.now() - start,
      error: "Terlalu banyak pengalihan (redirect)",
    };
  };

  app.get(
    "/api/domains/footprint-audit",
    async (req: Request, res: Response) => {
      const rawDomain =
        typeof req.query.domain === "string" ? req.query.domain : "";
      const domain = normalizeDomainInput(rawDomain);

      if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
        return res.status(400).json({
          error:
            "Format nama domain tidak valid untuk audit footprint (contoh: calculator.my.id).",
        });
      }

      const auditedAt = new Date().toISOString();
      const errors: string[] = [];

      const [dnsCheck, nsRes] = await Promise.all([
        resolveValidatedPublicIps(domain),
        dns.resolveNs(domain).catch(() => [] as string[]),
      ]);

      const nameservers = Array.isArray(nsRes)
        ? nsRes.map((n) => n.toLowerCase())
        : [];

      if (!dnsCheck.ok) {
        if (dnsCheck.error) errors.push(dnsCheck.error);
        return res.json({
          domain,
          auditedAt,
          dnsResolved: false,
          ips: [],
          nameservers,
          httpStatus: null,
          finalUrl: "",
          responseTimeMs: null,
          sslValid: false,
          sslExpiresAt: "",
          sslIssuer: "",
          isParked: true,
          parkedReason:
            "DNS A/AAAA belum terhubung ke server hosting atau domain belum dipointing.",
          robotsTxt: { found: false, blocksAll: false, sitemaps: [] },
          sitemapXml: {
            found: false,
            url: "",
            estimatedUrls: 0,
            isIndex: false,
          },
          requiredPages: {
            about: false,
            contact: false,
            privacyPolicy: false,
            disclaimer: false,
          },
          adsTxt: { found: false, hasGoogleLine: false },
          scripts: { adsbygoogle: false, gtag: false, publisherId: "" },
          pageTitle: "",
          errors,
        });
      }

      // Probe TLS + Homepage in parallel
      const [tlsInfo, httpsHome] = await Promise.all([
        probeTlsCertificate(dnsCheck.ips[0], domain, 4000),
        safeExternalHttpGet(`https://${domain}/`, 5500, "GET"),
      ]);

      if (tlsInfo.sslError) {
        errors.push(`SSL: ${tlsInfo.sslError}`);
      }

      let homeRes = httpsHome;
      if (homeRes.status === null) {
        const httpFallback = await safeExternalHttpGet(
          `http://${domain}/`,
          4500,
          "GET"
        );
        if (httpFallback.status !== null) {
          homeRes = httpFallback;
        } else if (homeRes.error) {
          errors.push(`HTTP: ${homeRes.error}`);
        }
      }

      const baseOrigin =
        homeRes.finalUrl && homeRes.finalUrl.startsWith("http")
          ? new URL(homeRes.finalUrl).origin
          : `https://${domain}`;

      const html = homeRes.body || "";
      const htmlLower = html.toLowerCase();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const pageTitle = titleMatch
        ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 140)
        : "";

      // Parked / For-sale / Default server detection
      const parkedNsKeywords = [
        "sedoparking",
        "bodis",
        "afternic",
        "dan.com",
        "parkingcrew",
        "hugedomains",
        "above.com",
        "undeveloped",
        "cashparking",
      ];
      const parkedBodyKeywords = [
        "domain is for sale",
        "buy this domain",
        "this domain may be for sale",
        "domain ini dijual",
        "sedo domain parking",
        "parked free",
        "coming soon!",
        "website is under construction",
        "default web site page",
        "welcome to nginx!",
        "apache2 debian default page",
        "apache2 ubuntu default page",
      ];
      const matchedNsPark = nameservers.find((ns) =>
        parkedNsKeywords.some((kw) => ns.includes(kw))
      );
      const matchedUrlPark = parkedNsKeywords.some((kw) =>
        (homeRes.finalUrl || "").toLowerCase().includes(kw)
      );
      const matchedBodyPark = parkedBodyKeywords.find((kw) =>
        htmlLower.includes(kw)
      );

      let isParked = false;
      let parkedReason = "";
      if (homeRes.status === null) {
        isParked = true;
        parkedReason =
          "Server web tidak merespons HTTP/HTTPS (hosting belum aktif atau terblokir firewall).";
      } else if (matchedNsPark) {
        isParked = true;
        parkedReason = `Nameserver mengarah ke layanan parkir (${matchedNsPark}).`;
      } else if (matchedUrlPark) {
        isParked = true;
        parkedReason = `Dialihkan ke marketplace/halaman parkir (${homeRes.finalUrl}).`;
      } else if (matchedBodyPark) {
        isParked = true;
        parkedReason = `Konten terdeteksi sebagai halaman parkir/default ("${matchedBodyPark}").`;
      } else if (html.trim().length > 0 && html.trim().length < 250) {
        isParked = true;
        parkedReason =
          "Respon HTML sangat tipis (< 250 karakter), indikasi halaman kosong/placeholder.";
      }

      // Scripts detection
      const adsbygoogle =
        htmlLower.includes("adsbygoogle.js") ||
        htmlLower.includes("pagead2.googlesyndication.com");
      const gtag =
        htmlLower.includes("googletagmanager.com/gtag/js") ||
        /\bg-[a-z0-9]{8,12}\b/i.test(html);
      const pubMatch = html.match(/ca-pub-\d{10,20}/i);
      const publisherId = pubMatch ? pubMatch[0].toLowerCase() : "";

      // Homepage link scan for required AdSense pages
      const linkMatches = Array.from(
        htmlLower.matchAll(/href\s*=\s*["']([^"']+)["']/gi)
      ).map((m) => m[1]);

      const hasLinkMatching = (patterns: string[]) =>
        linkMatches.some((href) => patterns.some((p) => href.includes(p)));

      let hasAbout = hasLinkMatching(["/about", "tentang", "profil"]);
      let hasContact = hasLinkMatching(["/contact", "kontak", "hubungi"]);
      let hasPrivacy = hasLinkMatching(["privacy", "privasi"]);
      let hasDisclaimer = hasLinkMatching(["disclaimer", "penafian", "sangkal"]);

      // Probe robots.txt, ads.txt, sitemap.xml and missing required pages concurrently
      const probePathStatus = async (urlPath: string): Promise<boolean> => {
        const resProbe = await safeExternalHttpGet(
          `${baseOrigin}${urlPath}`,
          3200,
          "HEAD"
        );
        if (resProbe.status && resProbe.status >= 200 && resProbe.status < 400) {
          return true;
        }
        if (resProbe.status === 405) {
          const getProbe = await safeExternalHttpGet(
            `${baseOrigin}${urlPath}`,
            3200,
            "GET"
          );
          return Boolean(
            getProbe.status && getProbe.status >= 200 && getProbe.status < 400
          );
        }
        return false;
      };

      const [robotsRes, adsRes, sitemapInitRes, aboutProbe, contactProbe, privacyProbe, disclaimerProbe] =
        await Promise.all([
          safeExternalHttpGet(`${baseOrigin}/robots.txt`, 3500, "GET"),
          safeExternalHttpGet(`${baseOrigin}/ads.txt`, 3500, "GET"),
          safeExternalHttpGet(`${baseOrigin}/sitemap.xml`, 4000, "GET"),
          hasAbout ? Promise.resolve(true) : probePathStatus("/about"),
          hasContact ? Promise.resolve(true) : probePathStatus("/contact"),
          hasPrivacy ? Promise.resolve(true) : probePathStatus("/privacy-policy"),
          hasDisclaimer ? Promise.resolve(true) : probePathStatus("/disclaimer"),
        ]);

      hasAbout = hasAbout || aboutProbe;
      hasContact = hasContact || contactProbe;
      hasPrivacy = hasPrivacy || privacyProbe;
      hasDisclaimer = hasDisclaimer || disclaimerProbe;

      // Parse robots.txt
      const robotsFound = Boolean(
        robotsRes.status === 200 &&
          !robotsRes.body.trim().toLowerCase().startsWith("<!doctype") &&
          !robotsRes.body.trim().toLowerCase().startsWith("<html")
      );
      const robotsSitemaps: string[] = [];
      let robotsBlocksAll = false;
      if (robotsFound) {
        for (const line of robotsRes.body.split(/\r?\n/)) {
          const trimmed = line.trim();
          const lower = trimmed.toLowerCase();
          if (lower.startsWith("sitemap:")) {
            const smUrl = trimmed.slice(8).trim();
            if (smUrl.startsWith("http")) robotsSitemaps.push(smUrl);
          }
          if (lower === "disallow: /") {
            robotsBlocksAll = true;
          }
        }
      }

      // Parse sitemap.xml (fallback to sitemap declared inside robots.txt if /sitemap.xml missing)
      let sitemapRes = sitemapInitRes;
      let sitemapUrl = `${baseOrigin}/sitemap.xml`;
      const isValidXmlSitemap = (resObj: typeof sitemapRes) =>
        Boolean(
          resObj.status === 200 &&
            (resObj.body.toLowerCase().includes("<urlset") ||
              resObj.body.toLowerCase().includes("<sitemapindex"))
        );

      if (!isValidXmlSitemap(sitemapRes) && robotsSitemaps.length > 0) {
        const candidate = robotsSitemaps[0];
        try {
          const candUrl = new URL(candidate);
          if (
            candUrl.hostname === domain ||
            candUrl.hostname === `www.${domain}`
          ) {
            const altRes = await safeExternalHttpGet(candidate, 4000, "GET");
            if (isValidXmlSitemap(altRes)) {
              sitemapRes = altRes;
              sitemapUrl = candidate;
            }
          }
        } catch {
          // ignore malformed sitemap URL in robots.txt
        }
      }

      const sitemapFound = isValidXmlSitemap(sitemapRes);
      const isSitemapIndex =
        sitemapFound && sitemapRes.body.toLowerCase().includes("<sitemapindex");
      const locCount = sitemapFound
        ? (sitemapRes.body.match(/<loc>/gi) || []).length
        : 0;

      // Parse ads.txt
      const adsFound = Boolean(
        adsRes.status === 200 &&
          !adsRes.body.trim().toLowerCase().startsWith("<!doctype") &&
          !adsRes.body.trim().toLowerCase().startsWith("<html") &&
          adsRes.body.trim().length > 5
      );
      const adsHasGoogleLine =
        adsFound &&
        /google\.com\s*,\s*pub-\d+/i.test(adsRes.body);

      if (homeRes.status && homeRes.status >= 400) {
        errors.push(`Status HTTP beranda mengembalikan ${homeRes.status}`);
      }

      return res.json({
        domain,
        auditedAt,
        dnsResolved: true,
        ips: dnsCheck.ips,
        nameservers,
        httpStatus: homeRes.status,
        finalUrl: homeRes.finalUrl,
        responseTimeMs: homeRes.elapsedMs,
        sslValid: tlsInfo.sslValid,
        sslExpiresAt: tlsInfo.sslExpiresAt,
        sslIssuer: tlsInfo.sslIssuer,
        isParked,
        parkedReason,
        robotsTxt: {
          found: robotsFound,
          blocksAll: robotsBlocksAll,
          sitemaps: robotsSitemaps,
        },
        sitemapXml: {
          found: sitemapFound,
          url: sitemapFound ? sitemapUrl : "",
          estimatedUrls: locCount,
          isIndex: isSitemapIndex,
        },
        requiredPages: {
          about: hasAbout,
          contact: hasContact,
          privacyPolicy: hasPrivacy,
          disclaimer: hasDisclaimer,
        },
        adsTxt: {
          found: adsFound,
          hasGoogleLine: adsHasGoogleLine,
        },
        scripts: {
          adsbygoogle,
          gtag,
          publisherId,
        },
        pageTitle,
        errors,
      });
    }
  );

  // Cache 6 jam untuk Gemini Search Grounding SERP per domain + keyword
  const SERP_GROUNDING_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const serpGroundingCache = new Map<
    string,
    {
      expiresAt: number;
      data: {
        domain: string;
        checkedAt: string;
        mainKeywordUsed: string;
        domainPresenceIndication: "terindikasi" | "minim-atau-belum" | "tidak-pasti";
        aiOverviewRisk: "yes" | "no" | "unknown";
        mainQueryNotes: string;
        summary: string;
        estimatedIndexedHint: string;
        sources: GroundedSource[];
        isEstimate: true;
      };
    }
  >();

  app.post(
    "/api/domains/serp-grounding",
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as {
          domain?: string;
          mainKeyword?: string;
          niche?: string;
          concept?: string;
          forceRefresh?: boolean;
          uiLanguage?: "id" | "en";
        };
        const isEn = body.uiLanguage === "en";

        const domain = normalizeDomainInput(body.domain || "");
        if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
          return res.status(400).json({
            error: isEn
              ? "Invalid domain name for quick SERP Grounding check (e.g., calculator.com)."
              : "Nama domain tidak valid untuk Cek Cepat SERP Grounding (contoh: calculator.my.id).",
          });
        }

        const defaultKw = domain.split(".")[0]?.replace(/-/g, " ") || domain;
        const mainKeywordUsed = (body.mainKeyword || defaultKw)
          .trim()
          .slice(0, 120);
        const cacheKey = `${domain}::${mainKeywordUsed.toLowerCase()}::${isEn ? "en" : "id"}`;

        if (!body.forceRefresh) {
          const cached = serpGroundingCache.get(cacheKey);
          if (cached && cached.expiresAt > Date.now()) {
            return res.json({
              ...cached.data,
              fromCache: true,
            });
          }
        }

        const ai = getAiClient();
        const researchPrompt = `Lakukan penelusuran web Google Search untuk memeriksa indikasi konteks SERP (bukan angka GSC eksak) bagi domain "${domain}" dan kueri utama "${mainKeywordUsed}" (Niche: ${
          body.niche || "Umum"
        }, Konsep: ${body.concept || "-"}).

Tolong periksa secara faktual dari hasil penelusuran:
1. Apakah domain "${domain}" atau halaman dari "site:${domain}" muncul / terindeks / disebut di hasil pencarian web Google?
2. Untuk kata kunci "${mainKeywordUsed}", apakah tipe kuerinya sangat rentan dijawab langsung oleh AI Overview / AI Answer di bagian atas SERP, atau lebih cocok untuk micro-tool/kalkulator/referensi interaktif?
3. Catatan singkat lanskap SERP kueri utama (jenis kompetitor yang mendominasi dan celah agar tidak tersapu AI Overview).`;

        const research = await runGroundedResearch(ai, researchPrompt, false);

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Analis SERP & Kebijakan Indeks Webmaster. Susun ringkasan ESTIMASI hasil pencarian web secara jujur. Jika hasil penelusuran tidak menemukan halaman dari domain tersebut, nyatakan 'minim-atau-belum' atau 'tidak-pasti' dan JANGAN mengarang jumlah indeks eksak." +
            outputLangDirective(isEn),
          input: `Domain: ${domain}
Kueri Utama: ${mainKeywordUsed}

Hasil penelusuran Google Search Grounding:
${research.text}

Sumber kutipan URL yang ditemukan (${research.sources.length}):
${research.sources.map((s) => `- ${s.title || s.url}: ${s.url}`).join("\n") || "(tidak ada URL kutipan langsung)"}`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                domainPresenceIndication: {
                  type: "string",
                  enum: ["terindikasi", "minim-atau-belum", "tidak-pasti"],
                },
                aiOverviewRisk: {
                  type: "string",
                  enum: ["yes", "no", "unknown"],
                },
                estimatedIndexedHint: { type: "string" },
                mainQueryNotes: { type: "string" },
                summary: { type: "string" },
              },
              required: [
                "domainPresenceIndication",
                "aiOverviewRisk",
                "estimatedIndexedHint",
                "mainQueryNotes",
                "summary",
              ],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}") as {
          domainPresenceIndication?: "terindikasi" | "minim-atau-belum" | "tidak-pasti";
          aiOverviewRisk?: "yes" | "no" | "unknown";
          estimatedIndexedHint?: string;
          mainQueryNotes?: string;
          summary?: string;
        };

        const payload = {
          domain,
          checkedAt: new Date().toISOString(),
          mainKeywordUsed,
          domainPresenceIndication:
            parsed.domainPresenceIndication ?? "tidak-pasti",
          aiOverviewRisk: parsed.aiOverviewRisk ?? "unknown",
          estimatedIndexedHint:
            parsed.estimatedIndexedHint ||
            "Estimasi sinyal web (perlu cek site:domain atau GSC untuk angka eksak).",
          mainQueryNotes:
            parsed.mainQueryNotes ||
            "Belum ada catatan kueri khusus dari penelusuran.",
          summary:
            parsed.summary ||
            "Pemeriksaan grounding selesai sebagai estimasi kualitatif SERP.",
          sources: research.sources.slice(0, 8),
          isEstimate: true as const,
        };

        serpGroundingCache.set(cacheKey, {
          expiresAt: Date.now() + SERP_GROUNDING_CACHE_TTL_MS,
          data: payload,
        });

        return res.json({
          ...payload,
          fromCache: false,
        });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  // Ideator Kalkulator / Micro-Tool Interaktif dari Domain/Subdomain + Topik + Judul Artikel
  app.post(
    "/api/microtool-opportunities",
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as {
          domainOrSubdomain?: string;
          topicTheme?: string;
          articleTitle?: string;
          marketLanguage?: "id" | "en" | "bilingual";
          goalFocus?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = body.uiLanguage === "en";

        const domainOrSubdomain = (body.domainOrSubdomain || "")
          .trim()
          .slice(0, 180);
        const topicTheme = (body.topicTheme || "").trim().slice(0, 220);
        const articleTitle = (body.articleTitle || "").trim().slice(0, 240);

        if (!domainOrSubdomain && !topicTheme && !articleTitle) {
          return res.status(400).json({
            error: isEn
              ? "Fill in at least one of Domain/Subdomain, Topic/Theme, or Specific Article Title."
              : "Isi minimal salah satu dari Nama Domain/Subdomain, Topik/Tema, atau Judul Artikel Tertentu.",
          });
        }

        const marketLanguage = body.marketLanguage || "id";
        const goalFocus =
          (body.goalFocus || "").trim().slice(0, 160) ||
          (isEn
            ? "Boost AdSense RPM, Dwell Time & AI Overview Resilience"
            : "Naikkan RPM AdSense, Dwell Time & Tahan AI Overview");

        const ai = getAiClient();
        const researchPrompt = `Riset peluang pembuatan Kalkulator atau Micro-Tool web interaktif berbasis HTML/CSS/JS ringan untuk input berikut:
1. Nama Domain / Subdomain: ${domainOrSubdomain || "(tidak diisi)"}
2. Topik / Tema: ${topicTheme || "(tidak diisi)"}
3. Judul Artikel Spesifik: ${articleTitle || "(tidak diisi)"}
- Target Pasar & Bahasa: ${marketLanguage}
- Tujuan Utama: ${goalFocus}

Cari kebutuhan praktis pengguna yang TIDAK cukup terjawab hanya oleh teks atau ringkasan AI Search / AI Overview (misal butuh perhitungan angka, simulasi skenario, konversi unit, skor diagnostik, atau generator langsung) serta punya daya tarik pengiklan AdSense (CPC/RPM tinggi atau repeat-visit traffic).`;

        const research = await runGroundedResearch(ai, researchPrompt, false);

        const structured = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            "Kamu adalah Product Strategist Micro-SaaS, Arsitek Web Utilitas & Analis Monetisasi AdSense (Engineering as Marketing). Tugasmu menganalisis kombinasi domain/subdomain, tema, dan judul artikel menjadi 4–5 peluang kalkulator atau micro-tool interaktif spesifik yang disatukan dengan panduan ringkas dalam 1 URL (tool above the fold, pre-rendered default values, konstanta via data-* atau tabel HTML, share ?param= dengan canonical bersih), realistis dibuat dengan HTML+Vanilla JS ringan, tahan terhadap ringkasan AI Search, serta bernilai komersial AdSense tinggi." +
            outputLangDirective(isEn),
          input: `Analisis peluang kalkulator / micro-tool untuk input pengguna berikut:
- Nama Domain / Subdomain: ${domainOrSubdomain || "(kosong)"}
- Topik / Tema: ${topicTheme || "(kosong)"}
- Judul Artikel Spesifik: ${articleTitle || "(kosong)"}
- Bahasa Target: ${marketLanguage}
- Fokus Tujuan: ${goalFocus}

Data riset web terkait:
${research.text}

${
  isEn
    ? "Write all results in practical, specific English (state concrete inputs & outputs for each calculator), and provide a ready-to-use widget title in 'readyWidgetIdea'."
    : "Susun hasil dalam bahasa Indonesia yang praktis, spesifik (sebutkan input & output konkret tiap kalkulator), serta berikan judul widget siap pakai di 'readyWidgetIdea'."
}`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                inputDiagnosis: { type: "string" },
                subdomainStrategy: { type: "string" },
                aiResilienceBoost: { type: "string" },
                detectedNiche: { type: "string" },
                opportunities: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      toolTitle: { type: "string" },
                      toolCategory: {
                        type: "string",
                        enum: [
                          "Kalkulator Finansial",
                          "Konverter / Utilitas",
                          "Simulasi & Skor Interaktif",
                          "Generator / Template",
                          "Pembanding Data (Comparator)",
                        ],
                      },
                      recommendedPlacement: {
                        type: "string",
                        enum: [
                          "Halaman Utama (Domain/Subdomain Tool)",
                          "Embed di Tengah Artikel",
                          "Subfolder Khusus (/tools/)",
                        ],
                      },
                      opportunityScore: { type: "number" },
                      buildComplexity: {
                        type: "string",
                        enum: [
                          "Ringan (<100 baris JS)",
                          "Menengah (Logika Multi-Tahap)",
                        ],
                      },
                      adsenseRpmPotential: {
                        type: "string",
                        enum: ["Tinggi", "Menengah-Atas", "Sedang"],
                      },
                      targetIntent: {
                        type: "string",
                        enum: [
                          "Transactional",
                          "Commercial",
                          "Utility / Tool",
                          "Diagnostic",
                        ],
                      },
                      whyItWins: { type: "string" },
                      coreInputs: {
                        type: "array",
                        items: { type: "string" },
                      },
                      coreOutputs: {
                        type: "array",
                        items: { type: "string" },
                      },
                      adPlacementTip: { type: "string" },
                      companionArticleTitle: { type: "string" },
                      readyWidgetIdea: { type: "string" },
                    },
                    required: [
                      "toolTitle",
                      "toolCategory",
                      "recommendedPlacement",
                      "opportunityScore",
                      "buildComplexity",
                      "adsenseRpmPotential",
                      "targetIntent",
                      "whyItWins",
                      "coreInputs",
                      "coreOutputs",
                      "adPlacementTip",
                      "companionArticleTitle",
                      "readyWidgetIdea",
                    ],
                  },
                },
              },
              required: [
                "inputDiagnosis",
                "subdomainStrategy",
                "aiResilienceBoost",
                "detectedNiche",
                "opportunities",
              ],
            },
          },
        });

        const parsed = JSON.parse(structured.output_text || "{}");
        return res.json({ ...parsed, sources: research.sources });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  app.post("/api/vault/synthesize", async (req: Request, res: Response) => {
    try {
      const {
        domain,
        title,
        promptText,
        answers,
        personalNotes,
        language,
      } = req.body as {
        domain?: string;
        title?: string;
        promptText?: string;
        answers?: Record<string, string>;
        personalNotes?: string;
        language?: "id" | "en";
      };

      const safeDomain = (domain || "").trim();
      const safeTitle = (title || "").trim();
      const safeAnswers = answers && typeof answers === "object" ? answers : {};
      const filledEntries = Object.entries(safeAnswers).filter(
        ([, val]) => typeof val === "string" && val.trim().length > 0
      );

      if (filledEntries.length === 0) {
        return res.status(400).json({
          error:
            language === "en"
              ? "Paste at least one AI response before running synthesis."
              : "Tempel minimal 1 jawaban AI terlebih dahulu sebelum melakukan sintesis.",
        });
      }

      const ai = getAiClient();
      const isEnglish = language === "en";
      const answersBlock = filledEntries
        .map(
          ([provider, text]) =>
            `=== JAWABAN / RESPONSE: ${provider.toUpperCase()} ===\n${text.slice(0, 12000)}`
        )
        .join("\n\n");

      const prompt = isEnglish
        ? `You are a senior digital publishing, AdSense monetization, and SEO strategist.
A webmaster researched the domain "${safeDomain || "(unspecified)"}" on the topic "${safeTitle || "Domain Strategy"}" using multiple AI assistants.

Original Prompt Asked:
${(promptText || "(Not recorded)").slice(0, 3000)}

Collected AI Responses (${filledEntries.length} sources):
${answersBlock}

User's Existing Notes:
${(personalNotes || "(None yet)").slice(0, 2000)}

Task: Synthesize and compare all responses above cleanly in plain structured text (no JSON, easy to read for reflection) using this lens:
${SIX_PILLAR_GUIDANCE_EN}

Use these exact 4 sections:
1. CONSENSUS (Points Agreed Across AIs)
2. KEY DIFFERENCES & CONTRADICTIONS (Where AIs disagree and which argument is stronger)
3. BLIND SPOTS & RISKS MISSED (Check all 6 pillars: AI Overview/zero-click risk, hyper-local E-E-A-T/original photos, non-Google traffic like Pinterest/Reddit/Shorts, layered affiliate/digital product monetization, email list, SG CDN speed/Author Bio, AdSense policy, deindex, legal risks)
4. PRACTICAL DECISION & NEXT ACTIONS (Concrete next steps tailored to ${safeDomain || "this domain"})`
        : `Anda adalah konsultan senior penerbit web, monetisasi berlapis, dan strategi SEO di era AI Search.
Seorang webmaster sedang meriset domain "${safeDomain || "(belum diisi)"}" dengan topik "${safeTitle || "Strategi Domain"}" dan sudah mengumpulkan jawaban dari beberapa AI.

Prompt/Pertanyaan Asli yang Dikirim:
${(promptText || "(Belum dicatat)").slice(0, 3000)}

Kumpulan Jawaban AI (${filledEntries.length} sumber):
${answersBlock}

Catatan Awal Pemilik Domain:
${(personalNotes || "(Belum ada)").slice(0, 2000)}

Acuan Penilaian Wajib:
${SIX_PILLAR_GUIDANCE_ID}

Tugas Anda: Bandingkan dan rangkum seluruh jawaban AI di atas dalam bahasa Indonesia yang jernih, objektif, dan terstruktur dengan 4 bagian berikut:
1. PERSAMAAN / KONSENSUS UTAMA (Poin yang disepakati sebagian besar AI)
2. PERBEDAAN TAJAM & KONTRADIKSI (Di mana para AI berbeda pendapat, dan argumen mana yang lebih masuk akal untuk webmaster)
3. BLIND SPOT & RISIKO TERLEWAT (Evaluasi ketat terhadap 6 pilar: risiko AI Overview/zero-click, bukti hiper-lokal & foto asli, diversifikasi Pinterest/Reddit/Shorts, monetisasi berlapis di luar AdSense, email list, kecepatan SG CDN & Author Bio, serta risiko legal/deindex)
4. REKOMENDASI KEPUTUSAN & LANGKAH PRAKTIS (Langkah paling realistis dan hemat waktu untuk domain ${safeDomain || "ini"})`;

      const { preferredModel } = req.body as { preferredModel?: string };
      const { result, modelUsed } = await executeGeminiWithFallback(
        async (model) => {
          return await ai.interactions.create({
            model,
            input: prompt,
            store: false,
          });
        },
        preferredModel || MODEL_ID
      );

      const synthesisText = (result.output_text || "").trim();
      if (!synthesisText) {
        return res.status(502).json({
          error: isEnglish
            ? "Gemini returned an empty synthesis."
            : "Gemini tidak mengembalikan teks sintesis.",
        });
      }

      return res.json({ synthesisText, modelUsed });
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  app.post("/api/vault/consult", async (req: Request, res: Response) => {
    try {
      const {
        domain,
        title,
        promptText,
        answers,
        geminiSynthesis,
        personalNotes,
        history,
        question,
        language,
        preferredModel,
      } = req.body as {
        domain?: string;
        title?: string;
        promptText?: string;
        answers?: Record<string, string>;
        geminiSynthesis?: string;
        personalNotes?: string;
        history?: Array<{ role: "user" | "gemini"; content: string }>;
        question?: string;
        language?: "id" | "en";
        preferredModel?: string;
      };

      const safeQuestion = (question || "").trim();
      if (!safeQuestion) {
        return res.status(400).json({
          error:
            language === "en"
              ? "Consultation question cannot be empty."
              : "Pertanyaan konsultasi tidak boleh kosong.",
        });
      }

      const safeDomain = (domain || "").trim();
      const safeTitle = (title || "").trim();
      const safeAnswers = answers && typeof answers === "object" ? answers : {};
      const filledEntries = Object.entries(safeAnswers).filter(
        ([, val]) => typeof val === "string" && val.trim().length > 0
      );

      const answersSummary = filledEntries
        .map(
          ([provider, text]) =>
            `[${provider.toUpperCase()}]: ${text.slice(0, 4500)}`
        )
        .join("\n\n");

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map(
              (m) =>
                `${m.role === "user" ? "User" : "Gemini"}: ${(m.content || "").slice(0, 2000)}`
            )
            .join("\n")
        : "";

      const isEnglish = language === "en";
      const prompt = isEnglish
        ? `You are a senior digital publishing & AdSense advisor continuing a saved research discussion for domain "${safeDomain || "(unspecified)"}" (Topic: "${safeTitle || "Domain Discussion"}").

Context Archive:
- Original Prompt: ${(promptText || "(none)").slice(0, 2000)}
- Saved AI Answers (${filledEntries.length}):
${answersSummary || "(None pasted yet)"}
- Existing Synthesis:
${(geminiSynthesis || "(None yet)").slice(0, 4000)}
- User's Reflection Notes:
${(personalNotes || "(None yet)").slice(0, 2500)}

Recent Follow-up Conversation:
${recentHistory || "(First follow-up question)"}

User's Follow-up Question:
${safeQuestion.slice(0, 4000)}

${SIX_PILLAR_GUIDANCE_EN}

Answer directly, concisely, and practically using the archived context and 6-pillar survival lens above without repeating generic disclaimers.`
        : `Anda adalah konsultan senior penerbit web, monetisasi berlapis, dan strategi micro-tool yang sedang melanjutkan diskusi arsip untuk domain "${safeDomain || "(belum diisi)"}" (Topik: "${safeTitle || "Diskusi Domain"}").

Konteks Arsip Domain Ini:
- Pertanyaan Asli: ${(promptText || "(belum diisi)").slice(0, 2000)}
- Ringkasan Jawaban AI yang Tersimpan (${filledEntries.length} sumber):
${answersSummary || "(Belum ada jawaban AI yang ditempel)"}
- Hasil Sintesis Sebelumnya:
${(geminiSynthesis || "(Belum ada)").slice(0, 4000)}
- Catatan Perenungan Pemilik Domain:
${(personalNotes || "(Belum ada)").slice(0, 2500)}

Riwayat Tanya-Jawab Lanjutan Sebelumnya:
${recentHistory || "(Pertanyaan lanjutan pertama)"}

Pertanyaan Lanjutan Pemilik Domain Saat Ini:
${safeQuestion.slice(0, 4000)}

${SIX_PILLAR_GUIDANCE_ID}

Jawab dengan fokus, padat, praktis, dan merujuk langsung pada konteks arsip domain dan 6 pilar survival di atas dalam bahasa Indonesia.`;

      const ai = getAiClient();
      const { result, modelUsed } = await executeGeminiWithFallback(
        async (model) => {
          return await ai.interactions.create({
            model,
            input: prompt,
            store: false,
          });
        },
        preferredModel || MODEL_ID
      );

      const reply = (result.output_text || "").trim();
      if (!reply) {
        return res.status(502).json({
          error: isEnglish
            ? "Gemini returned an empty response."
            : "Gemini tidak memberikan jawaban.",
        });
      }

      return res.json({ reply, modelUsed });
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 10. Cetak Biru Masa Depan Domain & Strategi Anti-AI Overview (6 Bagian)
  app.post(
    "/api/domains/future-blueprint",
    async (req: Request, res: Response) => {
      try {
        const body = req.body as {
          domain?: string;
          marketOverride?: "auto" | "id" | "en";
          nicheHint?: string;
          extraContext?: string;
          uiLanguage?: "id" | "en";
        };
        const isEn = body.uiLanguage === "en";

        const rawDomain = (body.domain || "")
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, "")
          .replace(/^www\./, "")
          .split("/")[0]
          .split("?")[0]
          .split("#")[0]
          .trim();

        if (
          !rawDomain ||
          rawDomain.length < 4 ||
          rawDomain.length > 253 ||
          !rawDomain.includes(".") ||
          !/^[a-z0-9.-]+$/.test(rawDomain)
        ) {
          return res.status(400).json({
            error: isEn
              ? "Enter a valid domain name (e.g., yoursite.com or example.org)."
              : "Masukkan nama domain yang valid (contoh: islands.web.id atau example.com).",
          });
        }

        const marketOverride =
          body.marketOverride === "id" || body.marketOverride === "en"
            ? body.marketOverride
            : "auto";
        const nicheHint = (body.nicheHint || "").trim().slice(0, 220);
        const extraContext = (body.extraContext || "").trim().slice(0, 600);

        const isIdCcTld =
          rawDomain.endsWith(".web.id") ||
          rawDomain.endsWith(".my.id") ||
          rawDomain.endsWith(".biz.id") ||
          rawDomain.endsWith(".co.id") ||
          rawDomain.endsWith(".or.id") ||
          rawDomain.endsWith(".ac.id") ||
          rawDomain.endsWith(".sch.id") ||
          rawDomain.endsWith(".id");

        const marketInstruction =
          marketOverride === "id"
            ? "Pengguna memaksa target: Pasar Lokal Indonesia (Bahasa Indonesia)."
            : marketOverride === "en"
            ? "Pengguna memaksa target: Pasar Global / Internasional (Bahasa Inggris Tier-1)."
            : `Tentukan target pasar paling realistis berdasarkan ekstensi (${
                isIdCcTld ? "ccTLD Indonesia" : "gTLD / Netral Geografis"
              }) dan relevansi geografis kata kunci pada nama domain "${rawDomain}".`;

        const ai = getAiClient();

        const researchPrompt = `Lakukan riset web terkini (2026-2027) untuk analisis potensi masa depan domain "${rawDomain}".
- Ekstensi: ${isIdCcTld ? "ccTLD Indonesia" : "gTLD / Global"}
- Arahan target pasar: ${marketInstruction}
${nicheHint ? `- Niche/Konsep awal: ${nicheHint}` : ""}
${extraContext ? `- Catatan tambahan: ${extraContext}` : ""}

Cari tahu:
1. Kondisi SERP & tekanan Google AI Overview (zero-click) di niche kata kunci domain tersebut saat ini.
2. Topik/kueri apa yang masih menghasilkan klik nyata, niat transaksi/booking, pengalaman lapangan, dan kalkulasi lokal dinamis.
3. Program afiliasi nyata (lokal maupun global) yang relevan, aktif, dan realistis disetujui untuk situs baru di niche ini beserta kisaran komisi umumnya.
4. Ide produk digital kecil ($5-$19 / Rp 25.000-Rp 99.000) yang laris dibeli audiens niche ini.`;

        const research = await runGroundedResearch(ai, researchPrompt, false);

        const { result, modelUsed } = await executeGeminiWithFallback(
          async (model) => {
            return await ai.interactions.create({
              model,
              system_instruction:
                (isEn
                  ? "You are a Senior SEO Strategist, Niche Site Architect, and Digital Media Monetization Specialist (Google AdSense & Affiliate Marketing) in the Google AI Overview era (2026-2027). Your answer MUST be sharp, concrete, no fluff, and 100% specific to the given domain (avoid cliché advice). Write ALL strategic explanations, article titles, target keywords, category/pillar names, checklists, and insiderOpeningExample in natural English.\n\n" +
                    SIX_PILLAR_GUIDANCE_EN
                  : "Anda adalah Senior SEO Strategist, Niche Site Architect, dan Spesialis Monetisasi Media Digital (Google AdSense & Affiliate Marketing) di era Google AI Overview (2026-2027). Jawaban Anda WAJIB tajam, konkret, no fluff, 100% spesifik pada nama domain yang diberikan (hindari saran klise). Penjelasan strategis ditulis dalam Bahasa Indonesia yang profesional. PENTING: Jika recommendedLanguage adalah 'en' (pasar global/internasional), tuliskan seluruh ide judul artikel, contoh target keyword, rekomendasi nama kategori/pilar, dan insiderOpeningExample dalam Bahasa Inggris yang natural, sementara penjelasan strategi tetap Bahasa Indonesia.\n\n" +
                    SIX_PILLAR_GUIDANCE_ID) + outputLangDirective(isEn),
              input: `Susun cetak biru (blueprint) 6 bagian yang lengkap untuk masa depan domain "${rawDomain}".

Parameter Input:
- Nama Domain: ${rawDomain}
- Jenis TLD: ${isIdCcTld ? "ccTLD Indonesia" : "gTLD / Global"}
- Target Pasar: ${marketInstruction}
${nicheHint ? `- Petunjuk Niche: ${nicheHint}` : ""}
${extraContext ? `- Konteks Tambahan: ${extraContext}` : ""}

Data Riset Web Terkini (Google Search Grounding):
${research.text}

Ketentuan jumlah item wajib:
- section1Geotargeting.topicalPillars: tepat 3 sampai 4 pilar utama.
- section2EatenByAi: 5 sampai 7 contoh topik/keyword zero-click yang sudah dimakan AI Overview di niche ${rawDomain}.
- section3SafeOpportunities: TOTAL 12 sampai 15 ide judul artikel High Intent (clusterATransactional: 4-5, clusterBFieldExperience: 4-5, clusterCCostAndModular: 4-5). Setiap judul wajib menyertakan whyAiFails yang spesifik.
- section4AntiAiWriting2026: 4-5 detail bukti lokal konkret, 3-4 widget/konversi above the fold, dan 1 insiderOpeningExample nyata.
- section5DualMonetization.affiliates: 3 sampai 5 program afiliasi relevan lengkap dengan scope, commissionNote, whyRelevant, dan articlePlacement.
- section5DualMonetization.digitalProducts: 1 sampai 2 ide produk digital murah ($5–$19 atau Rp 25.000–Rp 99.000).
- section6AdSenseReadiness: 3 kelompok checklist (Standar Bahasa & Format Visual, Halaman Wajib AdSense, Target Tayang Awal 20–25 artikel 1.000–1.500 kata + internal linking).`,
              store: false,
              response_format: {
                type: "text",
                mime_type: "application/json",
                schema: {
                  type: "object",
                  properties: {
                    recommendedMarket: {
                      type: "string",
                      enum: ["Indonesia (Lokal)", "Global (Bahasa Inggris)"],
                    },
                    recommendedLanguage: {
                      type: "string",
                      enum: ["id", "en"],
                    },
                    tldType: {
                      type: "string",
                      enum: ["ccTLD", "gTLD", "Lainnya"],
                    },
                    nicheDetected: { type: "string" },
                    futureOutlookVerdict: {
                      type: "string",
                      enum: [
                        "Sangat Potensial",
                        "Potensial dengan Pivot",
                        "Berisiko Tinggi",
                      ],
                    },
                    futureOutlookSummary: { type: "string" },
                    section1Geotargeting: {
                      type: "object",
                      properties: {
                        nameAndExtensionEvaluation: { type: "string" },
                        targetAudienceAndLanguage: { type: "string" },
                        topicalPillars: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              focus: { type: "string" },
                              exampleAngles: {
                                type: "array",
                                items: { type: "string" },
                              },
                            },
                            required: ["name", "focus", "exampleAngles"],
                          },
                        },
                      },
                      required: [
                        "nameAndExtensionEvaluation",
                        "targetAudienceAndLanguage",
                        "topicalPillars",
                      ],
                    },
                    section2EatenByAi: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          topicOrKeyword: { type: "string" },
                          category: { type: "string" },
                          whyZeroClick: { type: "string" },
                        },
                        required: [
                          "topicOrKeyword",
                          "category",
                          "whyZeroClick",
                        ],
                      },
                    },
                    section3SafeOpportunities: {
                      type: "object",
                      properties: {
                        clusterATransactional: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              title: { type: "string" },
                              targetKeyword: { type: "string" },
                              intentType: { type: "string" },
                              whyAiFails: { type: "string" },
                            },
                            required: [
                              "title",
                              "targetKeyword",
                              "intentType",
                              "whyAiFails",
                            ],
                          },
                        },
                        clusterBFieldExperience: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              title: { type: "string" },
                              targetKeyword: { type: "string" },
                              intentType: { type: "string" },
                              whyAiFails: { type: "string" },
                            },
                            required: [
                              "title",
                              "targetKeyword",
                              "intentType",
                              "whyAiFails",
                            ],
                          },
                        },
                        clusterCCostAndModular: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              title: { type: "string" },
                              targetKeyword: { type: "string" },
                              intentType: { type: "string" },
                              whyAiFails: { type: "string" },
                            },
                            required: [
                              "title",
                              "targetKeyword",
                              "intentType",
                              "whyAiFails",
                            ],
                          },
                        },
                      },
                      required: [
                        "clusterATransactional",
                        "clusterBFieldExperience",
                        "clusterCCostAndModular",
                      ],
                    },
                    section4AntiAiWriting2026: {
                      type: "object",
                      properties: {
                        localProofDetails: {
                          type: "array",
                          items: { type: "string" },
                        },
                        aboveTheFoldWidgets: {
                          type: "array",
                          items: { type: "string" },
                        },
                        insiderOpeningExample: { type: "string" },
                        insiderStyleNotes: { type: "string" },
                      },
                      required: [
                        "localProofDetails",
                        "aboveTheFoldWidgets",
                        "insiderOpeningExample",
                        "insiderStyleNotes",
                      ],
                    },
                    section5DualMonetization: {
                      type: "object",
                      properties: {
                        affiliates: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              platform: { type: "string" },
                              scope: {
                                type: "string",
                                enum: ["Lokal", "Global", "Lokal & Global"],
                              },
                              commissionNote: { type: "string" },
                              whyRelevant: { type: "string" },
                              articlePlacement: { type: "string" },
                            },
                            required: [
                              "platform",
                              "scope",
                              "commissionNote",
                              "whyRelevant",
                              "articlePlacement",
                            ],
                          },
                        },
                        digitalProducts: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              priceRange: { type: "string" },
                              format: { type: "string" },
                              buyerTrigger: { type: "string" },
                            },
                            required: [
                              "name",
                              "priceRange",
                              "format",
                              "buyerTrigger",
                            ],
                          },
                        },
                      },
                      required: ["affiliates", "digitalProducts"],
                    },
                    section6AdSenseReadiness: {
                      type: "object",
                      properties: {
                        languageAndVisualStandards: {
                          type: "array",
                          items: { type: "string" },
                        },
                        mandatoryPagesNote: { type: "string" },
                        initialArticleTargetNote: { type: "string" },
                        checklistGroups: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              groupTitle: { type: "string" },
                              items: {
                                type: "array",
                                items: { type: "string" },
                              },
                            },
                            required: ["groupTitle", "items"],
                          },
                        },
                      },
                      required: [
                        "languageAndVisualStandards",
                        "mandatoryPagesNote",
                        "initialArticleTargetNote",
                        "checklistGroups",
                      ],
                    },
                  },
                  required: [
                    "recommendedMarket",
                    "recommendedLanguage",
                    "tldType",
                    "nicheDetected",
                    "futureOutlookVerdict",
                    "futureOutlookSummary",
                    "section1Geotargeting",
                    "section2EatenByAi",
                    "section3SafeOpportunities",
                    "section4AntiAiWriting2026",
                    "section5DualMonetization",
                    "section6AdSenseReadiness",
                  ],
                },
              },
            });
          },
          MODEL_ID
        );

        const parsed = JSON.parse(result.output_text || "{}");
        return res.json({
          domain: rawDomain,
          marketOverride,
          ...parsed,
          sources: research.sources,
          generatedAt: new Date().toISOString(),
          modelUsed,
        });
      } catch (err) {
        return handleGeminiError(err, res);
      }
    }
  );

  const escapeHtmlAttr = (val: string): string =>
    val
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const resolveOrigin = (req: Request): string => {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && /^https?:\/\//i.test(envUrl)) {
      return envUrl.replace(/\/+$/, "");
    }
    const xfProto = String(req.headers["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim();
    const proto = xfProto || req.protocol || "https";
    const xfHost = String(req.headers["x-forwarded-host"] || "")
      .split(",")[0]
      .trim();
    const host = xfHost || req.get("host") || `localhost:${PORT}`;
    return `${proto}://${host}`.replace(/\/+$/, "");
  };

  const injectSeoHead = (
    html: string,
    pathname: string,
    origin: string,
    isNotFound = false
  ): string => {
    const escHtml = (val: string): string =>
      val
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    const dirLinksHtml = PAGE_SEO_LIST.map(
      (entry) =>
        `            <li><a href="${escapeHtmlAttr(entry.path)}">${escHtml(entry.en.breadcrumbName)}</a></li>`
    ).join("\n");
    const ogImageUrl = `${origin}${SITE_OG_IMAGE}`;
    const escImg = escapeHtmlAttr(ogImageUrl);

    if (isNotFound) {
      const nf = NOT_FOUND_SEO.en;
      const escTitle = escapeHtmlAttr(nf.title);
      const escDesc = escapeHtmlAttr(nf.description);
      const escKw = escapeHtmlAttr(nf.keywords);
      const escReqUrl = escapeHtmlAttr(`${origin}${pathname || "/"}`);
      const nfNoscriptHtml = `<noscript>
      <main style="max-width:780px;margin:40px auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;">
        <h1>${escHtml(nf.title)}</h1>
        <p>${escHtml(nf.description)}</p>
        <p><strong>Requested path:</strong> <code>${escHtml(pathname || "/")}</code></p>
        <nav aria-label="FIGXO Directory">
          <h2>Available Tools</h2>
          <ul>
${dirLinksHtml}
          </ul>
        </nav>
      </main>
    </noscript>`;

      return html
        .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escTitle}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="description" content="${escDesc}" />`
        )
        .replace(
          /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="keywords" content="${escKw}" />`
        )
        .replace(
          /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="robots" content="noindex, follow" />`
        )
        .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/i, () => "")
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:title" content="${escTitle}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:description" content="${escDesc}" />`
        )
        .replace(
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:url" content="${escReqUrl}" />`
        )
        .replace(
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:image" content="${escImg}" />`
        )
        .replace(
          /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta property="og:image:alt" content="${escTitle}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="twitter:title" content="${escTitle}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="twitter:description" content="${escDesc}" />`
        )
        .replace(
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="twitter:image" content="${escImg}" />`
        )
        .replace(
          /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
          () => `<meta name="twitter:image:alt" content="${escTitle}" />`
        )
        .replace(
          /<script\s+type="application\/ld\+json"\s+id="app-jsonld">[\s\S]*?<\/script>\s*/i,
          () => ""
        )
        .replace(/<noscript>[\s\S]*?<\/noscript>/i, () => nfNoscriptHtml);
    }

    const page = getPageSeoByPath(pathname);
    const meta = page.en;
    const pageUrl = `${origin}${page.path}`;
    const robotsValue =
      "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

    const jsonLdString = JSON.stringify(
      buildJsonLdGraph(page, origin, "en"),
      null,
      2
    ).replace(/</g, "\\u003c");

    const escTitle = escapeHtmlAttr(meta.title);
    const escDesc = escapeHtmlAttr(meta.description);
    const escKw = escapeHtmlAttr(meta.keywords);
    const escUrl = escapeHtmlAttr(pageUrl);

    const theory = TOOL_THEORY_BY_ID[page.id] ?? TOOL_THEORY_BY_ID.dashboard;
    const th = theory.en;
    const limitationsHtml = th.limitations
      .map((item) => `            <li>${escHtml(item)}</li>`)
      .join("\n");
    const homeworkHtml = th.homework
      .map((item) => `            <li>${escHtml(item)}</li>`)
      .join("\n");
    const nextLinksHtml = th.nextTools
      .map((rec) => {
        const target = getPageSeoByModule(rec.id);
        return `            <li><a href="${escapeHtmlAttr(target.path)}">${escHtml(target.en.breadcrumbName)}</a> — ${escHtml(rec.reason)}</li>`;
      })
      .join("\n");

    const noscriptHtml = `<noscript>
      <main style="max-width:780px;margin:40px auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;">
        <h1>${escHtml(meta.title)}</h1>
        <p>${escHtml(meta.description)}</p>
        <article>
          <p><strong>Theory &amp; Discipline Lens:</strong> ${escHtml(theory.lenses.join(" · "))}</p>
          <h2>${escHtml(th.headline)}</h2>
          <p>${escHtml(th.foundation)}</p>
          <h3>Common Misconception (Myth)</h3>
          <p>${escHtml(th.misconceptionMyth)}</p>
          <h3>Debunked Reality</h3>
          <p>${escHtml(th.misconceptionReality)}</p>
          <h3>What This Tool Does &amp; Goal</h3>
          <p><strong>Scope:</strong> ${escHtml(th.whatItDoes)}</p>
          <p><strong>Primary goal:</strong> ${escHtml(th.goal)}</p>
          <h3>Limitations</h3>
          <ul>
${limitationsHtml}
          </ul>
          <h3>Your Homework Next</h3>
          <ol>
${homeworkHtml}
          </ol>
          <h3>Recommended Next Step</h3>
          <ul>
${nextLinksHtml}
          </ul>
        </article>
        <nav aria-label="FIGXO Directory">
          <h2>All Tools</h2>
          <ul>
${dirLinksHtml}
          </ul>
        </nav>
      </main>
    </noscript>`;

    return html
      .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escTitle}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="description" content="${escDesc}" />`
      )
      .replace(
        /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="keywords" content="${escKw}" />`
      )
      .replace(
        /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="robots" content="${robotsValue}" />`
      )
      .replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        () => `<link rel="canonical" href="${escUrl}" />`
      )
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta property="og:title" content="${escTitle}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta property="og:description" content="${escDesc}" />`
      )
      .replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta property="og:url" content="${escUrl}" />`
      )
      .replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta property="og:image" content="${escImg}" />`
      )
      .replace(
        /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta property="og:image:alt" content="${escTitle}" />`
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="twitter:title" content="${escTitle}" />`
      )
      .replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="twitter:description" content="${escDesc}" />`
      )
      .replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="twitter:image" content="${escImg}" />`
      )
      .replace(
        /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
        () => `<meta name="twitter:image:alt" content="${escTitle}" />`
      )
      .replace(
        /<script\s+type="application\/ld\+json"\s+id="app-jsonld">[\s\S]*?<\/script>/i,
        () =>
          `<script type="application/ld+json" id="app-jsonld">\n${jsonLdString}\n    </script>`
      )
      .replace(/<noscript>[\s\S]*?<\/noscript>/i, () => noscriptHtml);
  };

  app.get("/robots.txt", (req: Request, res: Response) => {
    const origin = resolveOrigin(req);
    const body = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      "",
    ].join("\n");
    res.type("text/plain; charset=utf-8").send(body);
  });

  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const origin = resolveOrigin(req);
    const lastmod = new Date().toISOString().split("T")[0];
    const urlEntries = PAGE_SEO_LIST.map((entry) => {
      const loc = escapeHtmlAttr(`${origin}${entry.path}`);
      return [
        "  <url>",
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        "  </url>",
      ].join("\n");
    }).join("\n");

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      urlEntries,
      "</urlset>",
      "",
    ].join("\n");
    res.type("application/xml; charset=utf-8").send(xml);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    app.use(async (req: Request, res: Response, next) => {
      if (req.method !== "GET") {
        return next();
      }
      const reqPath = req.path;
      const isApi = reqPath.startsWith("/api/");
      const isViteInternal =
        reqPath.startsWith("/@") ||
        reqPath.startsWith("/src/") ||
        reqPath.startsWith("/node_modules/") ||
        reqPath.startsWith("/__");
      const hasFileExtension = /\/[^/]+\.[a-z0-9]{1,8}$/i.test(reqPath);
      const acceptsHtml = String(req.headers.accept || "").includes("text/html");
      const known = isKnownPagePath(reqPath);

      if (!known && (isApi || isViteInternal || hasFileExtension || !acceptsHtml)) {
        return next();
      }
      try {
        const indexPath = path.resolve(__dirname, "index.html");
        const rawHtml = await fs.readFile(indexPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const injected = injectSeoHead(
          transformed,
          reqPath,
          resolveOrigin(req),
          !known
        );
        res
          .status(known ? 200 : 404)
          .set({ "Content-Type": "text/html; charset=utf-8" })
          .send(injected);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    const indexPath = path.join(distPath, "index.html");
    app.use(express.static(distPath, { index: false }));
    app.get("*", async (req: Request, res: Response) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: "API route not found" });
      }
      try {
        const rawHtml = await fs.readFile(indexPath, "utf-8");
        const known = isKnownPagePath(req.path);
        const injected = injectSeoHead(rawHtml, req.path, resolveOrigin(req), !known);
        return res
          .status(known ? 200 : 404)
          .set({ "Content-Type": "text/html; charset=utf-8" })
          .send(injected);
      } catch {
        return res.sendFile(indexPath);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FIGXO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
