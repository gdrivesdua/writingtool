import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  FileText,
  AlertTriangle,
  Copy,
  Check,
  SearchCheck,
  Scale,
} from "lucide-react";
import type {
  GoogleTrendLiveItem,
  IdeaValidationResult,
  SpikeVsEvergreenBalanceResult,
  TrendIdeaRecommendation,
} from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface GoogleTrendsValidatorLabProps {
  onGoToBrief: (topic: string, niche: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

export const GoogleTrendsValidatorLab: React.FC<
  GoogleTrendsValidatorLabProps
> = ({ onGoToBrief, activeSubNav, onSubNavChange }) => {
  const { isEn, tr } = useUiLanguage();

  const geoOptions = useMemo(
    () => [
      { code: "ID", label: "Indonesia (ID)" },
      {
        code: "US",
        label: tr(
          "Amerika Serikat (US · RPM Global)",
          "United States (US · High RPM)"
        ),
      },
      {
        code: "GB",
        label: tr(
          "Inggris (GB · RPM Global)",
          "United Kingdom (GB · High RPM)"
        ),
      },
      { code: "SG", label: tr("Singapura (SG)", "Singapore (SG)") },
      { code: "MY", label: "Malaysia (MY)" },
      { code: "AU", label: "Australia (AU)" },
    ],
    [tr]
  );

  const [geo, setGeo] = useState(isEn ? "US" : "ID");
  const [niches, setNiches] = useState(
    tr(
      "Teknologi, AI, Coding, Keuangan Pribadi, Bisnis Digital",
      "Tech, AI, Coding, Personal Finance, Digital Business"
    )
  );

  // Live RSS Trends state
  const [liveTrends, setLiveTrends] = useState<GoogleTrendLiveItem[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Automated recommendations state
  const [loadingRecommend, setLoadingRecommend] = useState(false);
  const [recommendError, setRecommendError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<
    TrendIdeaRecommendation[]
  >([]);

  // Batch validator state
  const [ideasInput, setIdeasInput] = useState(
    tr(
      "Cara menggunakan AI untuk pembukuan UMKM\nPerbandingan VPS murah untuk deploy Next.js\nPengertian HTML dan CSS dasar",
      "How to use AI workflows for small business accounting\nBudget Cloud VPS comparison for Next.js hosting\nBasic HTML and CSS definitions"
    )
  );
  const [loadingValidate, setLoadingValidate] = useState(false);
  const [validateError, setValidateError] = useState<string | null>(null);
  const [validations, setValidations] = useState<IdeaValidationResult[]>([]);
  const [copiedQuery, setCopiedQuery] = useState<string | null>(null);

  // Sub-tab & Spike vs Evergreen balance comparator state
  const [activeTab, setActiveTab] = useState<"validator" | "balance">(
    "validator"
  );

  useEffect(() => {
    if (!activeSubNav) return;
    if (activeSubNav.id === "validator" || activeSubNav.id === "balance") {
      setActiveTab(activeSubNav.id);
    }
  }, [activeSubNav]);

  useEffect(() => {
    onSubNavChange?.(activeTab);
  }, [activeTab, onSubNavChange]);
  const [balanceNiche, setBalanceNiche] = useState(
    tr("Teknologi & AI", "Tech & AI")
  );
  const [spikeTopic, setSpikeTopic] = useState(
    tr("Aturan Pajak Kripto 2026", "2026 Crypto Tax Reporting Rules")
  );
  const [evergreenTopic, setEvergreenTopic] = useState(
    tr(
      "Cara Lapor Pajak Aset Digital dan Freelancer",
      "Freelancer & Digital Asset Annual Tax Calculator Guide"
    )
  );
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [balanceResult, setBalanceResult] =
    useState<SpikeVsEvergreenBalanceResult | null>(null);

  const loadLiveTrends = useCallback(
    async (targetGeo: string) => {
      setLoadingFeed(true);
      setFeedError(null);
      try {
        const resp = await fetch(
          `/api/google-trends/live?geo=${encodeURIComponent(targetGeo)}`
        );
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(
            data.error ||
              tr(
                "Gagal memuat feed Google Trends.",
                "Failed to load Google Trends feed."
              )
          );
        }
        setLiveTrends(data.items ?? []);
        setFetchedAt(data.fetchedAt ?? null);
      } catch (err) {
        setFeedError(
          err instanceof Error
            ? err.message
            : tr("Gagal memuat Google Trends.", "Failed to load Google Trends.")
        );
      } finally {
        setLoadingFeed(false);
      }
    },
    [tr]
  );

  useEffect(() => {
    loadLiveTrends(geo);
  }, [geo, loadLiveTrends]);

  const handleRecommendFromTrends = async () => {
    setLoadingRecommend(true);
    setRecommendError(null);
    try {
      const resp = await apiFetch("/api/google-trends/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geo,
          niches,
          trendItems: liveTrends,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menghasilkan rekomendasi otomatis.",
              "Failed to generate automated recommendations."
            )
        );
      }
      const recs = data.recommendations ?? [];
      setRecommendations(recs);
      addAiHistoryEntry({
        moduleId: "gtrends",
        subTab: "validator",
        toolLabelId: "Rekomendasi Google Trends",
        toolLabelEn: "Google Trends Ideas",
        title: `${niches} (${geo})`,
        inputSummary: `Geo: ${geo} · Niche: ${niches}`,
        resultSummary: tr(
          `Menghasilkan ${recs.length} rekomendasi ide artikel dari tren live.`,
          `Generated ${recs.length} article ideas from live trends.`
        ),
        rawData: recs,
      });
    } catch (err) {
      setRecommendError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal memproses rekomendasi Google Trends.",
              "Failed to process Google Trends ideas."
            )
      );
    } finally {
      setLoadingRecommend(false);
    }
  };

  const handleValidateIdeas = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const lines = ideasInput
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5);

    if (lines.length === 0) {
      setValidateError(
        tr(
          "Masukkan minimal 1 ide artikel (maksimal 5 baris).",
          "Enter at least 1 article idea (up to 5 lines)."
        )
      );
      return;
    }

    setLoadingValidate(true);
    setValidateError(null);
    try {
      const resp = await apiFetch("/api/google-trends/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideas: lines,
          geo,
          niche: niches,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr("Gagal memvalidasi ide artikel.", "Failed to validate ideas.")
        );
      }
      const vals = data.validations ?? [];
      setValidations(vals);
      addAiHistoryEntry({
        moduleId: "gtrends",
        subTab: "validator",
        toolLabelId: "Validator Ide Trends",
        toolLabelEn: "Trends Batch Validator",
        title: lines.slice(0, 2).join(", "),
        inputSummary: `Geo: ${geo} · Ideas: ${lines.join(" | ")}`,
        resultSummary: tr(
          `Memvalidasi ${vals.length} ide artikel terhadap autocomplete & tren.`,
          `Validated ${vals.length} article ideas against autocomplete & trends.`
        ),
        rawData: vals,
      });
    } catch (err) {
      setValidateError(
        err instanceof Error
          ? err.message
          : tr("Gagal memvalidasi ide.", "Validation failed.")
      );
    } finally {
      setLoadingValidate(false);
    }
  };

  const handleInjectIdea = (term: string) => {
    const existing = ideasInput
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!existing.includes(term)) {
      const next = [term, ...existing].slice(0, 5);
      setIdeasInput(next.join("\n"));
    }
  };

  const handleCopyQuery = async (q: string) => {
    await navigator.clipboard.writeText(q);
    setCopiedQuery(q);
    setTimeout(() => setCopiedQuery(null), 1500);
  };

  const handleRunBalance = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!spikeTopic.trim() || !evergreenTopic.trim()) {
      setBalanceError(
        tr(
          "Isi kedua topik: Topik Lonjakan Harian dan Topik Evergreen pembanding.",
          "Fill both fields: Daily Spike Topic and Evergreen Pillar Topic."
        )
      );
      return;
    }
    setLoadingBalance(true);
    setBalanceError(null);
    try {
      const resp = await apiFetch("/api/google-trends/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: balanceNiche,
          spikeTopic,
          evergreenTopic,
          geo,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menghitung keseimbangan Spike vs Evergreen.",
              "Failed to compute Spike vs Evergreen balance."
            )
        );
      }
      const typed = data as SpikeVsEvergreenBalanceResult;
      setBalanceResult(typed);
      addAiHistoryEntry({
        moduleId: "gtrends",
        subTab: "balance",
        toolLabelId: "Spike vs Evergreen",
        toolLabelEn: "Spike vs Evergreen",
        title: `${spikeTopic.trim()} vs ${evergreenTopic.trim()}`,
        inputSummary: `Geo: ${geo} · Niche: ${balanceNiche}`,
        resultSummary:
          typed.recommendedMixRatio?.rationale ||
          typed.hubAndSpokePlan?.bridgeSummary ||
          "",
        metrics: [
          {
            label: tr("Rasio Spike", "Spike Share"),
            value: `${typed.recommendedMixRatio?.spikePercent ?? "-"}%`,
          },
          {
            label: tr("Rasio Evergreen", "Evergreen Share"),
            value: `${typed.recommendedMixRatio?.evergreenPercent ?? "-"}%`,
          },
        ],
        rawData: typed,
      });
    } catch (err) {
      setBalanceError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal memproses komparasi Google Trends.",
              "Failed to process Google Trends comparison."
            )
      );
    } finally {
      setLoadingBalance(false);
    }
  };

  const buildAiPrompt = useCallback(() => {
    if (activeTab === "balance") {
      const ratioNote = balanceResult
        ? tr(
            `\nHASIL KOMPARASI TOOL:\n- Rasio Ideal: ${balanceResult.recommendedMixRatio.spikePercent}% Spike / ${balanceResult.recommendedMixRatio.evergreenPercent}% Evergreen\n- Alasan: ${balanceResult.recommendedMixRatio.rationale}`,
            `\nTOOL COMPARISON:\n- Recommended Mix: ${balanceResult.recommendedMixRatio.spikePercent}% Spike / ${balanceResult.recommendedMixRatio.evergreenPercent}% Evergreen\n- Rationale: ${balanceResult.recommendedMixRatio.rationale}`
          )
        : "";
      return isEn
        ? `Act as a Google Trends Analyst, Hub & Spoke Content Architect, and AdSense Monetization Specialist.

DAILY SPIKE VS EVERGREEN COMPARISON:
- Region: ${geo}
- Blog Niche: ${balanceNiche}
- Daily Spike Topic: "${spikeTopic}"
- Evergreen Pillar Topic: "${evergreenTopic}"
${ratioNote}

YOUR TASK:
1. Analyze traffic longevity and decay risks on 12-Month vs 7-Day Google Trends curves.
2. Recommend a safe weekly publishing ratio combining quick spike bursts with durable evergreen compounding.
3. Map exact internal links (Anchor Text + placement) from the Spike post into the Evergreen pillar, and how to refresh the Evergreen guide to capture trend overflow.`
        : `Bertindaklah sebagai Analis Google Trends, Arsitek Konten Hub & Spoke, dan Spesialis Monetisasi AdSense.

DATA PERBANDINGAN SPIKE HARIAN VS EVERGREEN:
- Wilayah Google Trends: ${geo}
- Niche Blog: ${balanceNiche}
- Topik Lonjakan Harian (Spike): "${spikeTopic}"
- Topik Evergreen (Pilar Hub): "${evergreenTopic}"
${ratioNote}

TUGAS ANDA:
1. Analisis risiko dan umur traffic untuk kedua topik di atas jika dibandingkan di grafik Google Trends 12 Bulan vs 7 Hari.
2. Tentukan rasio produksi konten mingguan yang paling aman agar blog mendapat traffic cepat dari berita/tren sekaligus membangun aset traffic jangka panjang.
3. Buatkan skenario Internal Link (Anchor Text + posisi link) dari artikel Spike ke artikel Evergreen, serta cara memperbarui artikel Evergreen agar ikut menangkap limpahan pencarian tren tersebut.`;
    }

    const topLive = liveTrends
      .slice(0, 10)
      .map((item, idx) => `${idx + 1}. ${item.title} (${item.approxTraffic})`)
      .join("\n");

    return isEn
      ? `Act as a Google Trends Analyst, SEO Keyword Researcher, and AdSense Strategist.

GOOGLE TRENDS & IDEA VALIDATION DATA:
- Region: ${geo}
- Blog Niches: ${niches}
- Candidate Ideas to Validate:
${ideasInput.trim() || "(none provided)"}

LIVE TRENDING QUERIES (${geo}):
${topLive || "(No live feed items loaded yet)"}

YOUR TASK:
1. Filter live trends above: discard fleeting low-CPC gossip/news and bridge relevant surges into higher-RPM topics within my niches.
2. Validate each article idea: score evergreen longevity, Zero-Click AI Overview risk, and suggest profitable long-tail angles.
3. Recommend the top 3 topics to publish this week with monetization reasoning.`
      : `Bertindaklah sebagai Analis Google Trends, Peneliti Kata Kunci SEO, dan Strategist AdSense.

DATA GOOGLE TRENDS & IDE ARTIKEL SAYA:
- Wilayah Target: ${geo}
- Niche Blog: ${niches}
- Daftar Ide yang Ingin Divalidasi:
${ideasInput.trim() || "(belum diisi)"}

SAMPEL TREN POPULER LIVE SAAT INI (${geo}):
${topLive || "(Belum ada feed tren yang termuat)"}

TUGAS ANDA:
1. Saring daftar tren live di atas: mana yang hanya rumor/berita sesaat ber-CPC rendah (buang), dan mana yang bisa dijembatani ke niche blog saya agar bernilai AdSense lebih tinggi.
2. Validasi setiap ide artikel saya: nilai potensi pencarian evergreen vs tren sesaat, risiko langsung dirangkum AI Overview (Zero-Click), dan berikan judul turunan long-tail yang lebih menguntungkan.
3. Rekomendasikan 3 topik artikel prioritas untuk ditulis minggu ini lengkap dengan alasan monetisasinya.`;
  }, [
    activeTab,
    balanceNiche,
    balanceResult,
    evergreenTopic,
    geo,
    ideasInput,
    isEn,
    liveTrends,
    niches,
    spikeTopic,
    tr,
  ]);

  return (
    <div className="space-y-6 w-full">
      {/* Segmented Sub-Tab Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setActiveTab("validator")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeTab === "validator"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr(
              "Otomatisasi & Validator Ide",
              "Trend Ideas & Batch Validator"
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("balance")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeTab === "balance"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr(
              "Penyeimbang Spike Harian vs Evergreen",
              "Spike vs Evergreen Balancer"
            )}
          </button>
        </div>
      </div>

      {activeTab === "balance" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleRunBalance}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                {tr(
                  "Simulator & Validator Keseimbangan Lonjakan Harian vs Evergreen",
                  "Daily Spike vs Evergreen Balance Validator"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "Bandingkan topik yang sedang meledak sesaat dengan topik pilar evergreen di niche yang sama, lalu validasi lewat grafik Google Trends 12 Bulan vs 7 Hari",
                  "Compare a fast-spiking trend against an evergreen pillar in the same niche with 12-Month vs 7-Day Google Trends validation links"
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Wilayah Trends", "Trends Region")}
                </label>
                <select
                  value={geo}
                  onChange={(e) => setGeo(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  {geoOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Niche yang Sama", "Shared Niche")}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={balanceNiche}
                  onChange={(e) => setBalanceNiche(e.target.value)}
                  placeholder={tr("Misal: Teknologi & AI", "E.g.: Tech & AI")}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Topik Lonjakan Harian (Spike)", "Daily Spike Topic")}
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={spikeTopic}
                  onChange={(e) => setSpikeTopic(e.target.value)}
                  placeholder={tr(
                    "Berita/rilis/tren harian...",
                    "Breaking release/daily surge..."
                  )}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-4 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {tr(
                      "Topik Evergreen (Pilar Hub)",
                      "Evergreen Topic (Pillar Hub)"
                    )}
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={evergreenTopic}
                    onChange={(e) => setEvergreenTopic(e.target.value)}
                    placeholder={tr(
                      "Panduan dasar/kalkulator...",
                      "Core guide/calculator..."
                    )}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingBalance}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Scale className="w-4 h-4" />
                  {loadingBalance
                    ? tr("Menganalisis...", "Analyzing...")
                    : tr("Uji Keseimbangan", "Run Balance Check")}
                </button>
              </div>
            </div>

            {balanceError && (
              <AiErrorNotice
                message={balanceError}
                onRetry={() => handleRunBalance()}
                isRetrying={loadingBalance}
                onDismiss={() => setBalanceError(null)}
              />
            )}
          </form>

          {loadingBalance && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-24 bg-slate-100 rounded" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-40 bg-slate-100 rounded" />
                <div className="h-40 bg-slate-100 rounded" />
              </div>
            </div>
          )}

          {!loadingBalance && !balanceResult && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Uji Keseimbangan Traffic Cepat vs Traffic Stabil",
                  "Test Fast Spikes vs Steady Evergreen Traffic"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2">
                {tr(
                  "Masukkan satu topik harian yang sedang ramai dan satu topik evergreen di niche yang sama. Sistem akan menghitung rasio ideal, mengecek sinyal Google Autocomplete, serta menyiapkan tautan komparasi grafik Google Trends 12 Bulan vs 7 Hari.",
                  "Pair a trending daily topic with a durable evergreen pillar in the same niche to compute ideal output mix, autocomplete signals, and 12-Month vs 7-Day comparison charts."
                )}
              </p>
            </div>
          )}

          {!loadingBalance && balanceResult && (
            <div className="space-y-6">
              {/* Mix Ratio + Direct Google Trends Comparison Links */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-medium text-emerald-700">
                      {tr(
                        "Rasio Produksi Konten yang Disarankan untuk Niche Ini",
                        "Recommended Content Mix for This Niche"
                      )}
                    </span>
                    <h3 className="text-xl font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                      {balanceResult.recommendedMixRatio.spikePercent}%{" "}
                      {tr("Lonjakan Harian", "Daily Spike")}{" "}
                      <span aria-hidden="true">/</span>{" "}
                      {balanceResult.recommendedMixRatio.evergreenPercent}%{" "}
                      Evergreen
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={balanceResult.compare12MonthsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {tr(
                        "Bandingkan Grafik 12 Bulan",
                        "Compare 12-Month Chart"
                      )}
                    </a>
                    <a
                      href={balanceResult.compare7DaysUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {tr("Bandingkan Grafik 7 Hari", "Compare 7-Day Chart")}
                    </a>
                  </div>
                </div>

                {/* Ratio Visual Bar */}
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-amber-500"
                    style={{
                      width: `${balanceResult.recommendedMixRatio.spikePercent}%`,
                    }}
                    title={tr("Porsi Konten Lonjakan Harian", "Daily Spike Mix")}
                  />
                  <div
                    className="h-full bg-emerald-600"
                    style={{
                      width: `${balanceResult.recommendedMixRatio.evergreenPercent}%`,
                    }}
                    title={tr("Porsi Konten Evergreen", "Evergreen Mix")}
                  />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {balanceResult.recommendedMixRatio.rationale}
                </p>
              </div>

              {/* Side-by-side Assessment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-700">
                      {tr("Peran Spike Harian (Spoke)", "Daily Spike Role (Spoke)")}
                    </span>
                    <span className="text-slate-500">
                      {balanceResult.spikeAssessment.trendPattern}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-slate-900">
                    {balanceResult.spikeAssessment.topic}
                  </h4>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {tr("Estimasi Umur Traffic:", "Estimated Lifespan:")}
                    </span>{" "}
                    {balanceResult.spikeAssessment.estimatedLifespan}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {tr("Fungsi di AdSense:", "AdSense Role:")}
                    </span>{" "}
                    {balanceResult.spikeAssessment.adsenseRole}
                  </p>
                  {balanceResult.spikeAssessment.autocompleteQueries.length >
                    0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="block text-xs font-medium text-slate-500 mb-1">
                        {tr(
                          "Turunan Pencarian Saat Ini:",
                          "Current Related Queries:"
                        )}
                      </span>
                      <p className="text-xs text-slate-700">
                        {balanceResult.spikeAssessment.autocompleteQueries.join(
                          " · "
                        )}
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onGoToBrief(
                        balanceResult.spikeAssessment.topic,
                        balanceNiche
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {tr("Buat Brief Artikel Spike", "Create Spike Brief")}
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-700">
                      {tr("Peran Evergreen (Hub Utama)", "Evergreen Role (Main Hub)")}
                    </span>
                    <span className="text-slate-500">
                      {balanceResult.evergreenAssessment.trendPattern}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-slate-900">
                    {balanceResult.evergreenAssessment.topic}
                  </h4>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {tr("Estimasi Umur Traffic:", "Estimated Lifespan:")}
                    </span>{" "}
                    {balanceResult.evergreenAssessment.estimatedLifespan}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {tr("Fungsi di AdSense:", "AdSense Role:")}
                    </span>{" "}
                    {balanceResult.evergreenAssessment.adsenseRole}
                  </p>
                  {balanceResult.evergreenAssessment.autocompleteQueries
                    .length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="block text-xs font-medium text-slate-500 mb-1">
                        {tr(
                          "Turunan Pencarian Stabil:",
                          "Stable Long-Tail Queries:"
                        )}
                      </span>
                      <p className="text-xs text-slate-700">
                        {balanceResult.evergreenAssessment.autocompleteQueries.join(
                          " · "
                        )}
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onGoToBrief(
                        balanceResult.evergreenAssessment.topic,
                        balanceNiche
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {tr("Buat Brief Artikel Evergreen", "Create Evergreen Brief")}
                  </button>
                </div>
              </div>

              {/* Validation Checklist & Hub-and-Spoke Blueprint */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Cara Validasi di Grafik Google Trends",
                      "How to Verify in Google Trends Charts"
                    )}
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {balanceResult.validationChecklist.map((item, idx) => (
                      <div
                        key={idx}
                        className="py-3 first:pt-0 last:pb-0 text-xs space-y-1"
                      >
                        <p className="font-semibold text-slate-900">
                          {item.criterion}
                        </p>
                        <p className="text-slate-600">
                          {item.howToCheckInTrends}
                        </p>
                        <p className="text-emerald-700 font-medium">
                          {tr("Syarat Lolos:", "Pass Criteria:")}{" "}
                          {item.passCondition}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {tr(
                      "Arsitektur Jembatan Hub & Spoke (Agar Traffic Harian Tidak Sia-sia)",
                      "Hub & Spoke Bridging Blueprint"
                    )}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {balanceResult.hubAndSpokePlan.bridgeSummary}
                  </p>
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs space-y-2">
                    <p>
                      <span className="font-semibold text-slate-900">
                        {tr(
                          "Anchor Link Wajib (Dari Artikel Harian -> Evergreen):",
                          "Required Anchor (Daily Spike -> Evergreen):"
                        )}
                      </span>{" "}
                      &ldquo;
                      {
                        balanceResult.hubAndSpokePlan
                          .internalLinkAnchorFromSpikeToEvergreen
                      }
                      &rdquo;
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">
                        {tr(
                          "Update Evergreen untuk Menangkap Sisa Tren:",
                          "Evergreen Refresh to Capture Overflow:"
                        )}
                      </span>{" "}
                      {balanceResult.hubAndSpokePlan.evergreenUpgradeToCatchSpike}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">
                        {tr("Ritme Publikasi Mingguan:", "Weekly Cadence:")}
                      </span>{" "}
                      {balanceResult.hubAndSpokePlan.publishingCadence}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Top Global Filter & Niche Context */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-col lg:flex-row lg:items-end gap-4">
              <div className="w-full lg:w-64">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr(
                    "Wilayah Data Google Trends",
                    "Google Trends Market Region"
                  )}
                </label>
                <select
                  value={geo}
                  onChange={(e) => setGeo(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  {geoOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr(
                    "Niche Blog Anda (untuk penyaringan & bridging otomatis)",
                    "Your Blog Niches (for automated filtering & bridging)"
                  )}
                </label>
                <input
                  type="text"
                  value={niches}
                  onChange={(e) => setNiches(e.target.value)}
                  placeholder={tr(
                    "Teknologi, AI, Keuangan, Tutorial Web...",
                    "Tech, AI, Personal Finance, SaaS..."
                  )}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <button
                type="button"
                onClick={handleRecommendFromTrends}
                disabled={loadingRecommend || loadingFeed}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <TrendingUp className="w-4 h-4" />
                {loadingRecommend
                  ? tr("Menyaring Tren...", "Filtering Trends...")
                  : tr(
                      "Rekomendasi Ide dari Tren Live",
                      "Generate Niche Ideas from Live Feed"
                    )}
              </button>
            </div>

            {recommendError && (
              <div className="mt-4">
                <AiErrorNotice
                  message={recommendError}
                  onRetry={() => handleRecommendFromTrends()}
                  isRetrying={loadingRecommend}
                  onDismiss={() => setRecommendError(null)}
                />
              </div>
            )}
          </section>

          {/* Automated Recommendations Section */}
          {loadingRecommend && (
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-32 bg-slate-100 rounded" />
                <div className="h-32 bg-slate-100 rounded" />
              </div>
            </section>
          )}

          {!loadingRecommend && recommendations.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-semibold text-slate-900">
                  {tr(
                    "Rekomendasi Artikel Otomatis Berbasis Lonjakan Google Trends",
                    "Automated Article Ideas from Live Google Trends"
                  )}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    "Topik berita/tren sesaat sudah disaring dan dijembatani menjadi sudut pandang bernilai AdSense",
                    "Short-term spikes filtered and reframed into higher-RPM AdSense angles"
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-md p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          {rec.niche} <span aria-hidden="true">·</span>{" "}
                          {isEn
                            ? ({
                                "Newsjacking Evergreen": "Evergreen Newsjacking",
                                "Panduan Komparasi": "Comparison Guide",
                                "Micro-Tool Pendamping": "Companion Micro-Tool",
                                "Analisis Mendalam": "Deep-Dive Analysis",
                              }[rec.angleType] || rec.angleType)
                            : rec.angleType}
                        </span>
                        <span className="font-medium text-emerald-700">
                          AdSense{" "}
                          {isEn
                            ? ({
                                Tinggi: "High",
                                "Menengah-Tinggi": "Medium-High",
                                Standar: "Standard",
                              }[rec.adsensePotential] || rec.adsensePotential)
                            : rec.adsensePotential}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 mt-1.5">
                        {rec.articleTitle}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {tr("Pemicu Tren:", "Trend Trigger:")} {rec.basedOnTrend}{" "}
                        <span aria-hidden="true">·</span>{" "}
                        {tr("Jendela:", "Window:")} {rec.urgencyWindow}
                      </p>
                      <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                        {rec.whyItSurvivesAi}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleInjectIdea(rec.articleTitle)}
                        className="text-xs text-slate-600 hover:text-slate-900 font-medium"
                      >
                        {tr("+ Masukkan ke Validator", "+ Send to Validator")}
                      </button>
                      <button
                        type="button"
                        onClick={() => onGoToBrief(rec.articleTitle, rec.niche)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {tr("Susun Brief", "Build Brief")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Main Split: Left = Idea Batch Validator, Right = Live Google Trends Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Batch Idea Validator */}
            <div className="lg:col-span-7 space-y-5">
              <form
                onSubmit={handleValidateIdeas}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <div className="pb-3 border-b border-slate-100">
                  <h2 className="text-base font-semibold text-slate-900">
                    {tr(
                      "Validator Kelayakan Ide Artikel (Maks. 5 Ide Sekaligus)",
                      "Batch Article Idea Validator (Up to 5 at Once)"
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr(
                      "Cek sebelum menulis: apakah ide Anda punya pencarian nyata di Google Autocomplete, momentum Google Trends, dan aman dari Zero-Click AI?",
                      "Pre-write test: verify real Google Autocomplete demand, Trends momentum, and Zero-Click AI safety."
                    )}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {tr(
                      "Daftar Ide / Kata Kunci Artikel (1 ide per baris)",
                      "Article Ideas / Keywords (1 per line)"
                    )}
                  </label>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={ideasInput}
                    onChange={(e) => setIdeasInput(e.target.value)}
                    placeholder={tr(
                      "Masukkan hingga 5 judul atau ide kata kunci, pisahkan dengan baris baru...",
                      "Enter up to 5 titles or keywords separated by new lines..."
                    )}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>

                {validateError && (
                  <AiErrorNotice
                    message={validateError}
                    onRetry={() => handleValidateIdeas()}
                    isRetrying={loadingValidate}
                    onDismiss={() => setValidateError(null)}
                  />
                )}

                <button
                  type="submit"
                  disabled={loadingValidate}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-md transition-colors"
                >
                  <SearchCheck className="w-4 h-4" />
                  {loadingValidate
                    ? tr(
                        "Memvalidasi Autocomplete & Tren...",
                        "Validating Autocomplete & Trends..."
                      )
                    : tr("Validasi Ide Sekarang", "Validate Ideas Now")}
                </button>
              </form>

              {loadingValidate && (
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-1/2" />
                  <div className="h-28 bg-slate-100 rounded" />
                  <div className="h-28 bg-slate-100 rounded" />
                </div>
              )}

              {!loadingValidate && validations.length > 0 && (
                <div className="space-y-4">
                  {validations.map((val, idx) => {
                    const verdictColor =
                      val.verdict === "Layak Tulis Sekarang"
                        ? "text-emerald-700"
                        : val.verdict === "Perlu Pivot Sudut Pandang"
                        ? "text-amber-700"
                        : "text-red-700";

                    return (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                          <div>
                            <span
                              className={`text-xs font-semibold ${verdictColor}`}
                            >
                              {tr("Keputusan:", "Verdict:")}{" "}
                              {isEn
                                ? ({
                                    "Layak Tulis Sekarang": "Write Now",
                                    "Perlu Pivot Sudut Pandang": "Pivot Angle",
                                    "Hindari / Jenuh": "Avoid / Saturated",
                                  }[val.verdict] || val.verdict)
                                : val.verdict}
                            </span>
                            <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                              {val.idea}
                            </h3>
                          </div>
                          <a
                            href={val.googleTrendsExploreUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            {tr("Grafik Google Trends", "Google Trends Chart")}
                          </a>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-xs">
                          <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                            <span className="block text-slate-500">Momentum</span>
                            <span className="font-semibold text-slate-900">
                              {val.trendMomentum}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                            <span className="block text-slate-500">
                              {tr("Risiko Zero-Click", "Zero-Click Risk")}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {val.zeroClickRisk}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                            <span className="block text-slate-500">
                              {tr("Potensi AdSense", "AdSense Potential")}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {val.adsenseRpmPotential}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">
                          {val.validationSummary}
                        </p>

                        <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1.5">
                          <p className="text-xs font-semibold text-slate-900">
                            {tr(
                              "Judul Rekomendasi Tervalidasi:",
                              "Validated Recommended Title:"
                            )}{" "}
                            {val.recommendedTitle}
                          </p>
                          <p className="text-xs text-slate-600">
                            {tr("Saran Sudut Pandang:", "Pivot Angle:")}{" "}
                            {val.pivotSuggestion}
                          </p>
                        </div>

                        {val.autocompleteQueries.length > 0 && (
                          <div>
                            <span className="block text-xs font-medium text-slate-500 mb-1.5">
                              {tr(
                                "Pencarian Long-Tail Asli (Google Autocomplete — klik untuk salin):",
                                "Live Long-Tail Suggestions (Google Autocomplete — click to copy):"
                              )}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {val.autocompleteQueries.map((q) => (
                                <button
                                  key={q}
                                  type="button"
                                  onClick={() => handleCopyQuery(q)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors"
                                >
                                  {copiedQuery === q ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  )}
                                  <span>{q}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              onGoToBrief(
                                val.recommendedTitle || val.idea,
                                niches
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {tr(
                              "Lanjut Buat Brief Artikel",
                              "Proceed to Article Brief"
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Live Google Trends RSS Feed */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {tr("Pencarian Populer Live", "Live Trending Searches")} (
                    {geo})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr(
                      "Data RSS langsung dari Google Trends",
                      "Live RSS data from Google Trends"
                    )}{" "}
                    {fetchedAt
                      ? `· ${tr("Diperbarui", "Updated")} ${new Date(
                          fetchedAt
                        ).toLocaleTimeString(isEn ? "en-US" : "id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadLiveTrends(geo)}
                  disabled={loadingFeed}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingFeed ? "animate-spin" : ""}`}
                  />
                  {tr("Muat Ulang", "Reload")}
                </button>
              </div>

              {feedError && (
                <div className="m-5">
                  <AiErrorNotice
                    message={feedError}
                    onRetry={() => loadLiveTrends(geo)}
                    isRetrying={loadingFeed}
                    onDismiss={() => setFeedError(null)}
                    compact
                  />
                </div>
              )}

              {loadingFeed ? (
                <div className="p-5 space-y-3 animate-pulse">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-12 bg-slate-100 rounded" />
                  ))}
                </div>
              ) : liveTrends.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {tr(
                    `Tidak ada data tren saat ini untuk wilayah ${geo}.`,
                    `No live trend items available right now for ${geo}.`
                  )}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
                  {liveTrends.map((item, idx) => (
                    <div
                      key={`${item.title}-${idx}`}
                      className="p-4 hover:bg-slate-50/80 transition-colors space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-mono text-slate-400 mr-2">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-medium tabular-nums text-emerald-700 shrink-0">
                          {item.approxTraffic}
                        </span>
                      </div>

                      {item.newsTitle && (
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {item.newsTitle}{" "}
                          {item.newsSource ? `(${item.newsSource})` : ""}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() => handleInjectIdea(item.title)}
                          className="text-emerald-700 font-medium hover:underline"
                        >
                          {tr("+ Validasi Ide Ini", "+ Validate Idea")}
                        </button>
                        <a
                          href={item.exploreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {tr("Buka di Trends", "Open in Trends")}
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <AiPromptBridgeBox
        toolLabel={
          activeTab === "balance"
            ? tr(
                "Penyeimbang Spike vs Evergreen",
                "Spike vs Evergreen Balancer"
              )
            : tr(
                "Rekomendasi & Validator Google Trends",
                "Google Trends Recommendations & Validator"
              )
        }
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
