import {
  Env,
  GroundedSource,
  MODEL_ID,
  SIX_PILLAR_GUIDANCE_EN,
  SIX_PILLAR_GUIDANCE_ID,
  executeGeminiWithFallback,
  getAiClient,
  handleGeminiError,
  jsonResponse,
  outputLangDirective,
  readJsonBody,
  runGroundedResearch,
} from "./gemini.ts";
import { clampFiniteNumber, enforceMaxBodyLength } from "./security.ts";

// 1. Bedah & Penyelamatan Artikel (Traffic Rescue)
export async function handleAnalyzeArticle(
  request: Request,
  env: Env
): Promise<Response> {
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
    } = await readJsonBody<{
      title?: string;
      url?: string;
      niche?: string;
      monthlyViews?: number;
      currentRpmIdr?: number;
      language?: "id" | "en";
      uiLanguage?: "id" | "en";
      contentSnippet?: string;
    }>(request);

    const isEn = uiLanguage === "en";
    if (!title && !url) {
      return jsonResponse(
        {
          error: isEn
            ? "Article title or URL is required."
            : "Judul artikel atau URL wajib diisi.",
        },
        400
      );
    }

    const lengthErr = enforceMaxBodyLength([
      { name: "title", value: title, max: 300 },
      { name: "url", value: url, max: 600 },
      { name: "niche", value: niche, max: 200 },
      { name: "contentSnippet", value: contentSnippet, max: 5000 },
    ]);
    if (lengthErr) return lengthErr;

    const ai = getAiClient(env);
    const safeViews = clampFiniteNumber(monthlyViews, 10, 0, 1_000_000_000);
    const safeRpm = clampFiniteNumber(currentRpmIdr, 12000, 0, 1_000_000_000);
    const targetLang =
      language === "en"
        ? isEn
          ? "English (Global)"
          : "Inggris (Global)"
        : isEn
        ? "Indonesian"
        : "Indonesia";

    let groundedContext = "";
    let sources: GroundedSource[] = [];

    const hasValidUrl = Boolean(url && /^https?:\/\/.+/i.test(url.trim()));

    const researchPrompt = `Lakukan riset web langsung untuk membantu menyelamatkan artikel blog yang sepi pembaca:
- Judul: ${title || "(Ambil dari URL)"}
- URL: ${hasValidUrl ? url : "Tidak disertakan"}
- Niche: ${niche || "Multi-niche"}
- Traffic saat ini: ${safeViews} pembaca/bulan
- Bahasa target: ${targetLang}
${contentSnippet ? `- Cuplikan isi/outline:\n${contentSnippet.slice(0, 2000)}` : ""}

Cek kondisi SERP terkini, apakah topik ini rawan dijawab langsung oleh AI Overview (Zero-Click), apa sudut pandang kompetitor di Google saat ini, dan informasi terbaru apa di tahun 2026 yang membuat pembaca mau klik masuk ke blog.`;

    const research = await runGroundedResearch(ai, researchPrompt, hasValidUrl);
    groundedContext = research.text;
    sources = research.sources;

    const { result: auditInteraction } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(auditInteraction.output_text || "{}");
    return jsonResponse({ ...parsed, sources });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 2. Radar Tren Pembaca & Teknologi Informasi
export async function handleTrendRadar(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { niche, market, focus, uiLanguage } = await readJsonBody<{
      niche?: string;
      market?: "ID" | "Global";
      focus?: "all" | "reader" | "it";
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = uiLanguage === "en";

    const ai = getAiClient(env);
    const targetNiche =
      niche?.trim() || "Teknologi, AI, dan Produktivitas Digital";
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

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
                    required: [
                      "toolName",
                      "problemSolved",
                      "stickinessReason",
                    ],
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({ ...parsed, sources: research.sources });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 3. Audit Monetisasi AdSense & Niche Bridging
export async function handleAdsenseAudit(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { niches, primaryLanguage, monthlyTargetIdr, currency, language } =
      await readJsonBody<{
        niches?: string;
        primaryLanguage?: "id" | "en" | "bilingual";
        monthlyTargetIdr?: number;
        currency?: "USD" | "IDR";
        language?: "id" | "en";
      }>(request);

    const ai = getAiClient(env);
    const nicheInput =
      niches?.trim() || "Teknologi, Tutorial Coding, Keuangan Pribadi, Lifestyle";
    const targetIdr = clampFiniteNumber(monthlyTargetIdr, 5000000, 0, 1_000_000_000_000);
    const useUsd = currency === "USD" || language === "en";
    const formattedTarget = useUsd
      ? `$${Math.round(targetIdr / 16000).toLocaleString("en-US")}/month`
      : `Rp ${targetIdr.toLocaleString("id-ID")}/bulan`;

    const research = await runGroundedResearch(
      ai,
      `Analisis peluang monetisasi Google AdSense CPC dan RPM tinggi pada akhir 2026 untuk blogger dengan multi-niche: "${nicheInput}". Target penghasilan: ${formattedTarget}. Bahasa: ${primaryLanguage || "id"}. Cari topik commercial intent yang pengiklannya (SaaS, fintech, asuransi, B2B software, cloud) aktif beriklan di Google Ads saat ini.`,
      false
    );

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({ ...parsed, sources: research.sources });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 4. Generator Micro-Tool Embed HTML/JS (System Integrator)
export async function handleGenerateWidget(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { widgetIdea, niche, language, uiLanguage } = await readJsonBody<{
      widgetIdea?: string;
      niche?: string;
      language?: "id" | "en";
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = uiLanguage === "en" || (!uiLanguage && language === "en");

    if (!widgetIdea?.trim()) {
      return jsonResponse(
        {
          error: isEn
            ? "Micro-tool idea is required."
            : "Ide micro-tool wajib diisi.",
        },
        400
      );
    }

    const ai = getAiClient(env);
    const langLabel = language === "en" ? "English" : "Bahasa Indonesia";

    const { result: interaction } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(interaction.output_text || "{}");
    return jsonResponse(parsed);
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 5. Arsitek Konten Survival (Content Brief + JSON-LD Schema)
export async function handleGenerateBrief(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const {
      topic,
      niche,
      targetAudience,
      monetizationGoal,
      existingTitles,
      uiLanguage,
    } = await readJsonBody<{
      topic?: string;
      niche?: string;
      targetAudience?: string;
      monetizationGoal?: string;
      existingTitles?: string[];
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = uiLanguage === "en";

    if (!topic?.trim()) {
      return jsonResponse(
        {
          error: isEn ? "Article topic is required." : "Topik artikel wajib diisi.",
        },
        400
      );
    }

    const ai = getAiClient(env);
    const internalPool =
      existingTitles && existingTitles.length > 0
        ? existingTitles.slice(0, 12).join(" | ")
        : isEn
        ? "No existing article list yet"
        : "Belum ada daftar artikel lama";

    const { result: interaction } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(interaction.output_text || "{}");
    return jsonResponse(parsed);
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 10. Alat Peringatan Otomatis Risiko Tergantikan AI Search Resume
export async function handleAiReplacementWarning(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const {
      title,
      targetKeyword,
      niche,
      language,
      uiLanguage,
      draftContent,
      uniqueAssets,
    } = await readJsonBody<{
      title?: string;
      targetKeyword?: string;
      niche?: string;
      language?: "id" | "en";
      uiLanguage?: "id" | "en";
      draftContent?: string;
      uniqueAssets?: string[];
    }>(request);
    const isEn = uiLanguage === "en";

    if (!title?.trim() && !targetKeyword?.trim()) {
      return jsonResponse(
        {
          error: isEn
            ? "Enter a planned article title or target keyword."
            : "Masukkan judul rencana artikel atau kata kunci target.",
        },
        400
      );
    }

    const ai = getAiClient(env);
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

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({ ...parsed, sources: research.sources });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// Ideator Kalkulator / Micro-Tool Interaktif
export async function handleMicrotoolOpportunities(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await readJsonBody<{
      domainOrSubdomain?: string;
      topicTheme?: string;
      articleTitle?: string;
      marketLanguage?: "id" | "en" | "bilingual";
      goalFocus?: string;
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = body.uiLanguage === "en";

    const domainOrSubdomain = (body.domainOrSubdomain || "")
      .trim()
      .slice(0, 180);
    const topicTheme = (body.topicTheme || "").trim().slice(0, 220);
    const articleTitle = (body.articleTitle || "").trim().slice(0, 240);

    if (!domainOrSubdomain && !topicTheme && !articleTitle) {
      return jsonResponse(
        {
          error: isEn
            ? "Fill in at least one of Domain/Subdomain, Topic/Theme, or Specific Article Title."
            : "Isi minimal salah satu dari Nama Domain/Subdomain, Topik/Tema, atau Judul Artikel Tertentu.",
        },
        400
      );
    }

    const marketLanguage = body.marketLanguage || "id";
    const goalFocus =
      (body.goalFocus || "").trim().slice(0, 160) ||
      (isEn
        ? "Boost AdSense RPM, Dwell Time & AI Overview Resilience"
        : "Naikkan RPM AdSense, Dwell Time & Tahan AI Overview");

    const ai = getAiClient(env);
    const researchPrompt = `Riset peluang pembuatan Kalkulator atau Micro-Tool web interaktif berbasis HTML/CSS/JS ringan untuk input berikut:
1. Nama Domain / Subdomain: ${domainOrSubdomain || "(tidak diisi)"}
2. Topik / Tema: ${topicTheme || "(tidak diisi)"}
3. Judul Artikel Spesifik: ${articleTitle || "(tidak diisi)"}
- Target Pasar & Bahasa: ${marketLanguage}
- Tujuan Utama: ${goalFocus}

Cari kebutuhan praktis pengguna yang TIDAK cukup terjawab hanya oleh teks atau ringkasan AI Search / AI Overview (misal butuh perhitungan angka, simulasi skenario, konversi unit, skor diagnostik, atau generator langsung) serta punya daya tarik pengiklan AdSense (CPC/RPM tinggi atau repeat-visit traffic).`;

    const research = await runGroundedResearch(ai, researchPrompt, false);

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({ ...parsed, sources: research.sources });
  } catch (err) {
    return handleGeminiError(err);
  }
}
