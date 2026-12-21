import {
  Env,
  MODEL_ID,
  executeGeminiWithFallback,
  getAiClient,
  handleGeminiError,
  jsonResponse,
  outputLangDirective,
  readJsonBody,
  runGroundedResearch,
} from "./gemini.ts";
import {
  ALLOWED_GEOS,
  ParsedTrendItem,
  fetchGoogleAutocomplete,
  fetchGoogleTrendsRss,
} from "./trendsAndWeb.ts";
import { clampFiniteNumber, clampStr } from "./security.ts";

// 6. Feed Live Google Trends RSS (Real-time XML)
export async function handleGoogleTrendsLive(
  request: Request
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const rawGeo = url.searchParams.get("geo") || "ID";
    const geo = rawGeo.toUpperCase();
    const items = await fetchGoogleTrendsRss(geo);
    return jsonResponse({
      geo: ALLOWED_GEOS.has(geo) ? geo : "ID",
      fetchedAt: new Date().toISOString(),
      items,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat Google Trends.";
    return jsonResponse({ error: message }, 502);
  }
}

// 7. Rekomendasi Otomatis Ide Artikel dari Data Google Trends Live
export async function handleGoogleTrendsRecommend(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { geo, niches, trendItems, uiLanguage } = await readJsonBody<{
      geo?: string;
      niches?: string;
      trendItems?: ParsedTrendItem[];
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = uiLanguage === "en";

    const targetGeo =
      geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
    const liveItems =
      Array.isArray(trendItems) && trendItems.length > 0
        ? trendItems.slice(0, 20)
        : await fetchGoogleTrendsRss(targetGeo);

    const ai = getAiClient(env);
    const nicheList =
      niches?.trim() || "Teknologi, AI, Coding, Keuangan, Bisnis Digital";

    const trendsSummaryText = liveItems
      .map(
        (t, i) =>
          `${i + 1}. "${clampStr(t?.title, 200)}" (Estimasi Traffic: ${clampStr(t?.approxTraffic, 60) || "100+"})` +
          `${t?.newsTitle ? ` — Berita: ${clampStr(t.newsTitle, 300)}` : ""}`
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

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({
      recommendations: parsed.recommendations ?? [],
      sources: research.sources,
    });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 8. Validator Batch Ide Artikel dengan Google Trends + Autocomplete + SERP Grounding
export async function handleGoogleTrendsValidate(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { ideas, geo, niche, uiLanguage } = await readJsonBody<{
      ideas?: string[];
      geo?: string;
      niche?: string;
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = uiLanguage === "en";

    const cleanedIdeas = (ideas ?? [])
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    if (cleanedIdeas.length === 0) {
      return jsonResponse(
        {
          error: isEn
            ? "Enter at least 1 article idea or keyword."
            : "Masukkan minimal 1 ide artikel atau kata kunci.",
        },
        400
      );
    }

    const targetGeo =
      geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
    const ai = getAiClient(env);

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

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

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

    return jsonResponse({ validations: enriched });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 9. Penyeimbang Topik Lonjakan Harian vs Evergreen Content
export async function handleGoogleTrendsBalance(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const { niche, spikeTopic, evergreenTopic, geo, uiLanguage } =
      await readJsonBody<{
        niche?: string;
        spikeTopic?: string;
        evergreenTopic?: string;
        geo?: string;
        uiLanguage?: "id" | "en";
      }>(request);
    const isEn = uiLanguage === "en";

    const cleanSpike = spikeTopic?.trim();
    const cleanEvergreen = evergreenTopic?.trim();

    if (!cleanSpike || !cleanEvergreen) {
      return jsonResponse(
        {
          error: isEn
            ? "Fill both fields: Daily Spike Topic and Evergreen Pillar Topic."
            : "Isi kedua topik: Topik Lonjakan Harian dan Topik Evergreen pembanding.",
        },
        400
      );
    }

    const targetGeo =
      geo && ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toUpperCase() : "ID";
    const targetNiche = niche?.trim() || "Teknologi & Bisnis Digital";
    const ai = getAiClient(env);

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

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}") as {
      recommendedMixRatio: Record<string, unknown>;
      spikeAssessment: Record<string, unknown>;
      evergreenAssessment: Record<string, unknown>;
      validationChecklist: unknown[];
      hubAndSpokePlan: Record<string, unknown>;
    };

    const qPair = `${encodeURIComponent(cleanSpike)},${encodeURIComponent(cleanEvergreen)}`;

    return jsonResponse({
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
    return handleGeminiError(err);
  }
}

// 11. Arsitek Struktur Internal Linking & Silo Antar Artikel
export async function handleLinkArchitectInternal(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const {
      articlesList,
      architectureModel,
      targetPillar,
      blogNicheSummary,
      uiLanguage,
    } = await readJsonBody<{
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
    }>(request);
    const isEn = uiLanguage === "en";

    const cleanedArticles = (articlesList ?? [])
      .filter((a) => a && typeof a.title === "string" && a.title.trim())
      .slice(0, 25);

    if (cleanedArticles.length < 2) {
      return jsonResponse(
        {
          error: isEn
            ? "At least 2 article titles are required to build an internal link map."
            : "Minimal dibutuhkan 2 judul artikel untuk menyusun peta internal link.",
        },
        400
      );
    }

    const ai = getAiClient(env);
    const modelStyle =
      architectureModel?.trim() || "Hub & Spoke (Pillar-Cluster)";

    const formattedArticles = cleanedArticles
      .map((a, i) => {
        const views = clampFiniteNumber(a.monthlyViews, 0, 0, 1_000_000_000);
        const rpm = clampFiniteNumber(a.currentRpmIdr, 15000, 0, 1_000_000_000);
        return `${i + 1}. "${clampStr(a.title, 300)}" (Niche: ${clampStr(a.niche, 150) || (isEn ? "General" : "Umum")}, Traffic: ${views} PV/${isEn ? "mo" : "bln"}, RPM: ${isEn ? `$${(rpm / 16000).toFixed(2)}` : `Rp ${rpm}`})`;
      })
      .join("\n");

    const { result: interaction } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(interaction.output_text || "{}");
    return jsonResponse(parsed);
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 12. Strategi Linking Multi-Blog (Milik Sendiri) & Kerjasama Blog Lain
export async function handleLinkArchitectNetwork(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const {
      mode,
      ownBlogsDescription,
      partnerProfile,
      collaborationGoal,
      uiLanguage,
    } = await readJsonBody<{
      mode?: "own-blogs" | "partner-blogs" | "both";
      ownBlogsDescription?: string;
      partnerProfile?: string;
      collaborationGoal?: string;
      uiLanguage?: "id" | "en";
    }>(request);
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

    const ai = getAiClient(env);

    const research = await runGroundedResearch(
      ai,
      `Cek panduan terbaru Google Search Link Spam Policy (penggunaan rel="sponsored", rel="nofollow", larangan link exchange berlebihan / skema PBN, serta praktik terbaik digital PR dan co-marketing antar blog) untuk mendukung strategi multi-blog dan kerjasama antar blogger.`,
      false
    );

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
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
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}");
    return jsonResponse({
      mode: activeMode,
      ...parsed,
      sources: research.sources,
    });
  } catch (err) {
    return handleGeminiError(err);
  }
}
