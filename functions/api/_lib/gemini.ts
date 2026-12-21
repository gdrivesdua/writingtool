import { GoogleGenAI } from "@google/genai";

export interface Env {
  GEMINI_API_KEY?: string;
  APP_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
  VITE_TURNSTILE_SITE_KEY?: string;
  TURNSTILE_ALLOWED_HOSTNAMES?: string;
  FIREBASE_PROJECT_ID?: string;
}

export interface PagesRequestContext {
  request: Request;
  env: Env;
  params?: Record<string, string | string[] | undefined>;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export const MODEL_ID = "gemini-helium";
export const RESILIENT_FALLBACK_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
];

export const SIX_PILLAR_GUIDANCE_ID = `Kerangka 6 Pilar Survival Era AI Overview (wajib dipertimbangkan & disesuaikan dengan niche aktif; jika niche tour/travel/wisata/pulau, gunakan contoh nyata seperti jadwal/tarif feri, infografis rute Pinterest, r/bali & r/indonesia, 12Go/Klook/Booking/SafetyWing, PDF timetable gratis, serta VPS Singapura + Cloudflare CDN & Local Indonesian Expert Bio):
1. Sudut Kebal AI Overview: data dinamis/logistik lokal terbaru (AI rawan halusinasi), pengalaman langsung & peringatan scam/jebakan, serta niat komersial/booking siap beli.
2. Konten Anti-AI (E-E-A-T): bukti fisik hiper-lokal (loket, patokan, biaya tunai, kontak resmi), foto/visual orisinal (bukan stok gratis), tabel perbandingan, checklist interaktif, dan widget/booking di atas lipatan.
3. Diversifikasi Trafik (anti-100% Google): Pinterest visual/infografis (audiens Tier-1 AS/UK/AU), jawaban tulus di Reddit/forum/grup Facebook, Google Discover, dan video pendek 15–30 detik (Shorts/TikTok).
4. Monetisasi Berlapis (High-Yield): afiliasi komersial bernilai tinggi ($15–$50/konversi) + tangga iklan (AdSense → Journey by Mediavine/Raptive 3–5× saat trafik Tier-1 stabil) + produk digital mandiri $7–$19 (Gumroad/Lemon Squeezy).
5. Aset Audiens Sendiri: Email List / newsletter dengan lead magnet PDF/spreadsheet/checklist gratis agar tahan update algoritma.
6. Kecepatan & Kepercayaan Teknis: server Singapura/Global + Cloudflare CDN (muat < 1,5 detik untuk Tier-1) dan Author Bio jelas sebagai ahli lokal nyata.`;

export const SIX_PILLAR_GUIDANCE_EN = `6-Pillar Anti-AI Overview Survival Framework (adapt to the active niche; for travel/tourism, apply to live ferry schedules/fees, Pinterest route pins, r/bali & r/solotravel, 12Go/Klook/Booking/SafetyWing, printable timetable PDFs, and Singapore VPS + Cloudflare CDN & Local Expert Author Bio):
1. AI-Resistant Angle: fast-changing local/dynamic data (where AI hallucinates), honest first-hand field reviews & scam warnings, and commercial/booking intent.
2. Anti-AI E-E-A-T Structure: hyper-local physical proof, original photos/screenshots (not stock), comparison tables, interactive checklists, and above-the-fold widgets/booking tools.
3. Traffic Diversification: Pinterest visual infographics (Tier-1 US/UK/AU planners), genuine Reddit/forum/community links, Google Discover, and 15–30s Shorts/TikTok proof clips.
4. Layered High-Yield Monetization: high-ticket commercial affiliates ($15–$50/conversion) + ad scaling (AdSense → Journey by Mediavine/Raptive 3–5× RPM) + $7–$19 own digital products (Gumroad/Lemon Squeezy).
5. Owned Audience: email newsletter with a practical free printable PDF/template/checklist lead magnet.
6. Technical Trust: Singapore/Global hosting + Cloudflare CDN (<1.5s load for Tier-1) and a clear Local Expert Author Bio.`;

export function outputLangDirective(isEn: boolean): string {
  return isEn
    ? "\n\nCRITICAL OUTPUT LANGUAGE REQUIREMENT: Write ALL human-readable prose, summaries, titles, recommendations, table cells, checklists, examples, and notes in crisp, natural English. Do NOT output Indonesian words except when quoting an untranslated user input. Keep any fixed JSON enum keys exactly as specified by the schema."
    : "";
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

const DEFAULT_MAX_JSON_BODY_BYTES = 256 * 1024;

export async function readJsonBody<T = Record<string, unknown>>(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BODY_BYTES
): Promise<T> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error("BODY_TOO_LARGE");
  }
  const text = await request.text();
  const byteLength = new TextEncoder().encode(text).byteLength;
  if (byteLength > maxBytes) {
    throw new Error("BODY_TOO_LARGE");
  }
  if (!text.trim()) {
    return {} as T;
  }
  return JSON.parse(text) as T;
}

export function getAiClient(env: Env): GoogleGenAI {
  const apiKey = (env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY belum tersedia. Tambahkan GEMINI_API_KEY sebagai Secret di Cloudflare Pages -> Settings -> Variables and Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

export async function executeGeminiWithFallback<T>(
  action: (modelName: string) => Promise<T>,
  preferredModel?: string
): Promise<{ result: T; modelUsed: string }> {
  const safePreferred =
    preferredModel && RESILIENT_FALLBACK_MODELS.includes(preferredModel)
      ? preferredModel
      : MODEL_ID;
  const modelChain = [safePreferred, ...RESILIENT_FALLBACK_MODELS].filter(
    (m, idx, arr) => arr.indexOf(m) === idx
  );

  let lastErr: unknown = null;
  for (const model of modelChain) {
    try {
      const result = await action(model);
      return { result, modelUsed: model };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[Gemini Fallback] Model ${model} encountered: ${msg}. Attempting next model...`
      );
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

export function extractSources(steps: unknown): GroundedSource[] {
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

export async function runGroundedResearch(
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

export function handleGeminiError(err: unknown): Response {
  const message =
    err instanceof Error ? err.message : "Terjadi kesalahan internal.";
  console.error("Gemini API error:", err);

  if (message === "BODY_TOO_LARGE") {
    return jsonResponse(
      {
        error: "Ukuran payload terlalu besar (maks 256KB untuk endpoint publik, 512KB untuk Vault).",
        code: "PAYLOAD_TOO_LARGE",
      },
      413
    );
  }
  if (err instanceof SyntaxError) {
    return jsonResponse(
      {
        error: "Format JSON request tidak valid.",
        code: "INVALID_JSON",
      },
      400
    );
  }
  if (
    message.includes("API_KEY_INVALID") ||
    message.includes("PERMISSION_DENIED") ||
    message.includes("GEMINI_API_KEY belum tersedia")
  ) {
    return jsonResponse(
      {
        error:
          "Kunci API Gemini belum aktif atau tidak valid. Periksa Secret GEMINI_API_KEY di Cloudflare Pages -> Settings -> Variables and Secrets.",
        code: "API_KEY_INVALID",
      },
      403
    );
  }
  if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
    return new Response(
      JSON.stringify({
        error:
          "Kuota AI harian/menitan sedang penuh (429). Tunggu sekitar 30–60 detik lalu tekan Retry, atau gunakan tombol 'Salin Prompt' ke ChatGPT/Claude sementara waktu.",
        code: "QUOTA_EXCEEDED",
        retryAfterSeconds: 30,
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Retry-After": "30",
        },
      }
    );
  }
  if (
    message.includes("503") ||
    message.includes("high demand") ||
    message.includes("UNAVAILABLE") ||
    message.includes("overloaded")
  ) {
    return new Response(
      JSON.stringify({
        error:
          "Server AI sedang padat (503). Sistem sudah mencoba model cadangan—coba tekan Retry beberapa detik lagi atau gunakan tombol 'Salin Prompt'.",
        code: "SERVER_BUSY",
        retryAfterSeconds: 10,
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Retry-After": "10",
        },
      }
    );
  }
  return jsonResponse({ error: message, code: "INTERNAL_ERROR" }, 500);
}
