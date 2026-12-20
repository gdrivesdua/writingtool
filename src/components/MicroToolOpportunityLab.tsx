import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  RefreshCw,
  Trash2,
  Wrench,
} from "lucide-react";
import type { DomainStockItem } from "../data/domainStock";
import type { MicroToolOpportunityResult } from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface MicroToolOpportunityLabProps {
  domains: DomainStockItem[];
  initialDomain?: string;
  initialTopic?: string;
  initialTitle?: string;
  onGoToWidget: (idea: string, niche: string) => void;
  onGoToBrief: (topic: string, niche: string) => void;
}

interface SavedIdeaSession {
  id: string;
  createdAt: string;
  domainOrSubdomain: string;
  topicTheme: string;
  articleTitle: string;
  result: MicroToolOpportunityResult;
}

const STORAGE_MICROTOOL_IDEAS_KEY = "writing_tool_microtool_ideas_v1";

function analyzeDomainStructure(rawDomain: string): {
  cleaned: string;
  isSubdomain: boolean;
  subdomainPart: string;
  rootDomain: string;
  tokens: string[];
} {
  const cleaned =
    rawDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .split("/")[0]
      ?.split("?")[0]
      ?.split(":")[0] || "";

  if (!cleaned) {
    return {
      cleaned: "",
      isSubdomain: false,
      subdomainPart: "",
      rootDomain: "",
      tokens: [],
    };
  }

  const parts = cleaned.split(".").filter(Boolean);
  const isTwoLevelTld =
    parts.length >= 2 &&
    ["web", "my", "biz", "co", "or", "ac", "sch"].includes(
      parts[parts.length - 2]
    ) &&
    parts[parts.length - 1] === "id";

  const minRootLabels = isTwoLevelTld ? 3 : 2;
  const isSubdomain = parts.length > minRootLabels;
  const subdomainPart = isSubdomain
    ? parts.slice(0, parts.length - minRootLabels).join(".")
    : "";
  const rootDomain =
    parts.length >= minRootLabels
      ? parts.slice(parts.length - minRootLabels).join(".")
      : cleaned;

  const sldSource = isSubdomain
    ? `${subdomainPart}-${parts[parts.length - minRootLabels] || ""}`
    : parts[0] || cleaned;
  const tokens = sldSource
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  return { cleaned, isSubdomain, subdomainPart, rootDomain, tokens };
}

export const MicroToolOpportunityLab: React.FC<
  MicroToolOpportunityLabProps
> = ({
  domains,
  initialDomain,
  initialTopic,
  initialTitle,
  onGoToWidget,
  onGoToBrief,
}) => {
  const { isEn, tr } = useUiLanguage();

  const [domainOrSubdomain, setDomainOrSubdomain] = useState(
    initialDomain || ""
  );
  const [topicTheme, setTopicTheme] = useState(initialTopic || "");
  const [articleTitle, setArticleTitle] = useState(initialTitle || "");
  const [marketLanguage, setMarketLanguage] = useState<
    "id" | "en" | "bilingual"
  >(isEn ? "en" : "id");
  const [goalFocus, setGoalFocus] = useState(
    "Naikkan RPM AdSense, Dwell Time & Tahan AI Overview"
  );

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<MicroToolOpportunityResult | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const [savedHistory, setSavedHistory] = useState<SavedIdeaSession[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MICROTOOL_IDEAS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedIdeaSession[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    if (initialDomain) setDomainOrSubdomain(initialDomain);
    if (initialTopic) setTopicTheme(initialTopic);
    if (initialTitle) setArticleTitle(initialTitle);
  }, [initialDomain, initialTopic, initialTitle]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_MICROTOOL_IDEAS_KEY,
        JSON.stringify(savedHistory)
      );
    } catch {
      // ignore storage errors
    }
  }, [savedHistory]);

  const presetExamples = useMemo(
    () => [
      {
        label: tr("Subdomain KPR & Properti", "Mortgage & Property Subdomain"),
        domainOrSubdomain: tr("kpr.finansiaku.web.id", "mortgage.financeguide.com"),
        topicTheme: tr(
          "Simulasi cicilan kredit rumah dan biaya akad bank",
          "Home mortgage amortization & closing cost simulator"
        ),
        articleTitle: tr(
          "Cara Menghitung Bunga KPR Floating vs Fixed 2026 agar Tidak Kaget",
          "How to Calculate Floating vs Fixed Mortgage Rates in 2026 Without Surprises"
        ),
      },
      {
        label: tr("Domain Stok Utilitas", "Utility Stock Domain"),
        domainOrSubdomain: tr("calculate.my.id", "calculate.tools"),
        topicTheme: tr(
          "Kalkulator praktis finansial, pajak & kebutuhan harian",
          "Practical finance, tax & daily utility calculators"
        ),
        articleTitle: "",
      },
      {
        label: tr("Topik & Judul Kesehatan", "Health Topic & Title"),
        domainOrSubdomain: tr("gizi.web.id", "nutrition.healthguide.com"),
        topicTheme: tr(
          "Kebutuhan kalori, protein & defisit berat badan aman",
          "Daily calorie, protein & safe weight-loss deficit"
        ),
        articleTitle: tr(
          "Berapa Kebutuhan Kalori Harian untuk Menurunkan Berat Badan Tanpa Lemas?",
          "How Many Daily Calories Do You Need to Lose Weight Safely Without Fatigue?"
        ),
      },
      {
        label: tr("Artikel Spesifik SaaS / Hosting", "SaaS / Hosting Article"),
        domainOrSubdomain: "",
        topicTheme: tr(
          "Estimasi kapasitas & biaya server blog",
          "Blog traffic capacity & cloud hosting cost estimator"
        ),
        articleTitle: tr(
          "Shared Hosting vs Cloud VPS: Kapan Blog 50.000 Views Harus Pindah?",
          "Shared Hosting vs Cloud VPS: When Should a 50k-View Site Upgrade?"
        ),
      },
    ],
    [tr]
  );

  const structuralInsight = useMemo(() => {
    const parsedDomain = analyzeDomainStructure(domainOrSubdomain);
    const combinedText =
      `${parsedDomain.tokens.join(" ")} ${topicTheme} ${articleTitle}`.toLowerCase();

    const hasCalculationIntent =
      /\b(hitung|menghitung|kalkulator|simulasi|estimasi|biaya|bunga|cicilan|pajak|gaji|kalori|berat|persen|konversi|convert|calculator|rate|skor|umur|harga|untung|rugi|modal|kapasitas|vs|banding|estimate|cost|mortgage|tax|calorie|profit|roi|compare)\b/i.test(
        combinedText
      );

    const hasComparisonIntent =
      /\b(vs|dibanding|perbandingan|atau|mana lebih|beda|compare|versus|difference)\b/i.test(
        combinedText
      );

    const placementHint = parsedDomain.isSubdomain
      ? tr(
          `Subdomain (${parsedDomain.subdomainPart}.${parsedDomain.rootDomain}) ideal dijadikan halaman aplikasi utilitas tunggal (1 tool utama langsung di beranda subdomain + FAQ di bawah).`,
          `Subdomain (${parsedDomain.subdomainPart}.${parsedDomain.rootDomain}) is ideal as a focused single-utility app (place 1 primary tool right on the subdomain homepage + FAQ below).`
        )
      : parsedDomain.cleaned
      ? tr(
          `Domain utama (${parsedDomain.cleaned}) cocok menjadi Hub Utilitas (letakkan kalkulator unggulan di beranda atau kluster /tools/ dengan artikel pendukung saling tertaut).`,
          `Root domain (${parsedDomain.cleaned}) works best as a Utility Hub (feature the flagship calculator on the homepage or /tools/ cluster linked with supporting guides).`
        )
      : tr(
          "Karena fokus pada topik/judul artikel, letakkan kalkulator interaktif tepat di paruh atas artikel (setelah paragraf pembuka 100 kata) agar menahan pembaca sebelum AI Overview mencuri klik.",
          "Since you are targeting a topic/article title, embed the interactive calculator right above the fold (after a 100-word intro) to hold readers before AI Overviews siphon clicks."
        );

    return {
      parsedDomain,
      hasCalculationIntent,
      hasComparisonIntent,
      placementHint,
    };
  }, [articleTitle, domainOrSubdomain, topicTheme, tr]);

  const handleSelectStockDomain = (domainName: string) => {
    setDomainOrSubdomain(domainName);
    const found = domains.find((d) => d.domain === domainName);
    if (found && !topicTheme.trim()) {
      setTopicTheme(`${found.niche} — ${found.suggestedConcept}`);
    }
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (
      !domainOrSubdomain.trim() &&
      !topicTheme.trim() &&
      !articleTitle.trim()
    ) {
      setErrorMsg(
        tr(
          "Isi minimal salah satu dari Nama Domain/Subdomain, Topik/Tema, atau Judul Artikel Tertentu.",
          "Fill in at least one of Domain/Subdomain, Topic/Theme, or Specific Article Title."
        )
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await apiFetch("/api/microtool-opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domainOrSubdomain: domainOrSubdomain.trim(),
          topicTheme: topicTheme.trim(),
          articleTitle: articleTitle.trim(),
          marketLanguage,
          goalFocus,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menganalisis peluang kalkulator / micro-tool.",
              "Failed to analyze calculator / micro-tool opportunities."
            )
        );
      }

      const typed = data as MicroToolOpportunityResult;
      setResult(typed);

      const newSession: SavedIdeaSession = {
        id: `mtool-${Date.now()}`,
        createdAt: new Date().toISOString(),
        domainOrSubdomain: domainOrSubdomain.trim(),
        topicTheme: topicTheme.trim(),
        articleTitle: articleTitle.trim(),
        result: typed,
      };
      setSavedHistory((prev) => [newSession, ...prev].slice(0, 5));
      addAiHistoryEntry({
        moduleId: "toolideas",
        toolLabelId: "Ideator Micro-Tool",
        toolLabelEn: "Micro-Tool Ideas",
        title:
          articleTitle.trim() || topicTheme.trim() || domainOrSubdomain.trim(),
        inputSummary: `Domain: ${domainOrSubdomain.trim() || "-"} · Theme: ${topicTheme.trim() || "-"} · Title: ${articleTitle.trim() || "-"}`,
        resultSummary: typed.inputDiagnosis || typed.subdomainStrategy || "",
        metrics: [
          {
            label: tr("Niche Terdeteksi", "Detected Niche"),
            value: typed.detectedNiche || "-",
          },
          {
            label: tr("Jumlah Ide", "Ideas Found"),
            value: String(typed.opportunities?.length ?? 0),
          },
        ],
        rawData: typed,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr(
              "Terjadi kesalahan saat menghubungi server analisis.",
              "An error occurred while contacting the analysis server."
            )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopySpec = async (
    idx: number,
    op: MicroToolOpportunityResult["opportunities"][number]
  ) => {
    const specText = isEn
      ? `${op.toolTitle} (${op.toolCategory} · Score ${op.opportunityScore}/10)
Placement: ${op.recommendedPlacement}
Core Inputs: ${op.coreInputs.join(", ")}
Core Outputs: ${op.coreOutputs.join(", ")}
Why It Wins: ${op.whyItWins}
Safe AdSense Placement: ${op.adPlacementTip}
Companion Article: ${op.companionArticleTitle}`
      : `${op.toolTitle} (${op.toolCategory} · Skor ${op.opportunityScore}/10)
Penempatan: ${op.recommendedPlacement}
Input Inti: ${op.coreInputs.join(", ")}
Output Inti: ${op.coreOutputs.join(", ")}
Alasan Unggul: ${op.whyItWins}
Penempatan Iklan Aman: ${op.adPlacementTip}
Artikel Pendamping: ${op.companionArticleTitle}`;
    await navigator.clipboard.writeText(specText);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1800);
  };

  const buildAiPrompt = useCallback(() => {
    const oppList =
      result?.opportunities
        ?.map(
          (o, idx) =>
            `${idx + 1}. ${o.toolTitle} (${tr("Skor", "Score")} ${
              o.opportunityScore
            }/10, Input: ${o.coreInputs.join(", ")})`
        )
        .join("\n") ||
      tr(
        "(Belum dijalankan analisis server — tolong usulkan 5 ide terbaiknya)",
        "(Server analysis not run yet — please propose the top 5 ideas)"
      );

    return isEn
      ? `Act as a Micro-Tool Product Strategist, Utility Web Architect & AdSense Monetization Analyst.

ANALYZED INPUTS:
1. Domain / Subdomain: ${domainOrSubdomain.trim() || "(Not specified)"}
2. Blog Topic / Theme: ${topicTheme.trim() || "(Not specified)"}
3. Specific Article Title: ${articleTitle.trim() || "(Not specified)"}
- Target Market & Language: ${
          marketLanguage === "en"
            ? "English (Global)"
            : marketLanguage === "bilingual"
            ? "Bilingual (ID & EN)"
            : "Indonesia"
        }
- Primary Goal: ${goalFocus}

INITIAL MAPPING:
- Domain Architecture: ${structuralInsight.placementHint}
${
  result
    ? `- System Diagnosis: ${result.inputDiagnosis}\n- Saved Concepts:\n${oppList}`
    : ""
}

YOUR TASK:
1. Evaluate the synergy across the domain/subdomain, theme, and article title above to identify interactive Calculator / Micro-Tool opportunities that cannot be replaced by AI Search / AI Overviews.
2. Propose the top 5 interactive Calculator / Micro-Tool concepts with: exact user inputs, calculation formula/output logic, placement strategy (subdomain homepage vs mid-article embed), and safe AdSense ad slot placement away from accidental clicks.
3. Pick the single strongest concept and write a lightweight HTML + CSS + Vanilla JS spec (<10KB, zero external libraries) plus 2 supporting SEO article titles to feed organic traffic to the tool.`
      : `Bertindaklah sebagai Product Strategist Micro-Tool, Arsitek Web Utilitas & Analis Monetisasi AdSense.

DATA INPUT YANG DIANALISIS:
1. Nama Domain / Subdomain: ${domainOrSubdomain.trim() || "(Belum diisi)"}
2. Topik / Tema Blog: ${topicTheme.trim() || "(Belum diisi)"}
3. Judul Artikel Tertentu: ${articleTitle.trim() || "(Belum diisi)"}
- Target Pasar & Bahasa: ${
          marketLanguage === "en"
            ? "Inggris (Global)"
            : marketLanguage === "bilingual"
            ? "Bilingual (ID & EN)"
            : "Indonesia"
        }
- Tujuan Utama: ${goalFocus}

HASIL PEMETAAN AWAL:
- Struktur Domain: ${structuralInsight.placementHint}
${
  result
    ? `- Diagnosis Sistem: ${result.inputDiagnosis}\n- Usulan Tersimpan:\n${oppList}`
    : ""
}

TUGAS ANDA:
1. Evaluasi sinergi antara domain/subdomain, tema, dan judul artikel di atas untuk menemukan peluang Kalkulator / Micro-Tool interaktif yang tidak bisa digantikan oleh ringkasan AI Search / AI Overview.
2. Usulkan 5 ide Kalkulator / Micro-Tool interaktif paling potensial beserta: daftar input konkret, rumus/logika output yang berguna, strategi penempatan (halaman utama subdomain vs embed di tengah artikel), serta letak slot AdSense yang aman dari invalid click.
3. Pilih 1 ide terbaik dan tuliskan draf spesifikasi kode HTML + CSS + Vanilla JS ringan (<10KB, tanpa library eksternal) beserta 2 judul artikel pendukung untuk mengalirkan traffic organik ke tool tersebut.`;
  }, [
    articleTitle,
    domainOrSubdomain,
    goalFocus,
    isEn,
    marketLanguage,
    result,
    structuralInsight.placementHint,
    topicTheme,
    tr,
  ]);

  return (
    <div className="space-y-6 w-full">
      {/* Header & Input Form */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-emerald-700">
              {tr("Pencari Peluang Utilitas", "Utility Opportunity Finder")}{" "}
              <span aria-hidden="true">·</span>{" "}
              {tr("Anti-AI Search Overview", "Anti-AI Search Overview")}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-1">
              {tr(
                "Ideator Kalkulator & Micro-Tool Interaktif",
                "Interactive Calculator & Micro-Tool Ideator"
              )}
            </h1>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {tr(
                "Masukkan salah satu atau kombinasi ketiganya: 1) Nama Domain/Subdomain, 2) Topik/Tema, dan 3) Judul Artikel Tertentu. Sistem akan menganalisis potensi pembuatan kalkulator/micro-tool ringan bernilai AdSense tinggi yang langsung bisa dikirim ke Generator Widget.",
                "Enter any one or combination of: 1) Domain/Subdomain, 2) Topic/Theme, and 3) Specific Article Title. We analyze the best high-RPM interactive calculators/micro-tools to send straight to the Widget Generator."
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 shrink-0">
            {presetExamples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setDomainOrSubdomain(ex.domainOrSubdomain);
                  setTopicTheme(ex.topicTheme);
                  setArticleTitle(ex.articleTitle);
                  setErrorMsg(null);
                }}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            {/* 1) Domain or Subdomain */}
            <div className="lg:col-span-5 space-y-1.5">
              <label className="block font-medium text-slate-800">
                {tr(
                  "1. Nama Domain atau Subdomain (Opsional)",
                  "1. Domain or Subdomain Name (Optional)"
                )}
              </label>
              <input
                type="text"
                maxLength={253}
                value={domainOrSubdomain}
                onChange={(e) => setDomainOrSubdomain(e.target.value)}
                placeholder={tr(
                  "Contoh: calculate.my.id atau kpr.finansiaku.web.id",
                  "Example: calculate.tools or mortgage.yoursite.com"
                )}
                className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              {domains.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handleSelectStockDomain(e.target.value);
                  }}
                  className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 text-slate-600 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="">
                    {tr(
                      `Atau pilih cepat dari ${domains.length} Stok Domain Anda...`,
                      `Or pick from your ${domains.length} Stock Domains...`
                    )}
                  </option>
                  {[...domains]
                    .sort((a, b) => a.domain.localeCompare(b.domain))
                    .map((d) => (
                      <option key={d.id} value={d.domain}>
                        {d.domain} ({d.niche})
                      </option>
                    ))}
                </select>
              )}
            </div>

            {/* 2) Topic / Theme */}
            <div className="lg:col-span-7 space-y-1.5">
              <label className="block font-medium text-slate-800">
                {tr(
                  "2. Topik / Tema Blog atau Niche (Opsional)",
                  "2. Blog Topic / Theme or Niche (Optional)"
                )}
              </label>
              <input
                type="text"
                maxLength={220}
                value={topicTheme}
                onChange={(e) => setTopicTheme(e.target.value)}
                placeholder={tr(
                  "Contoh: Simulasi pajak penghasilan freelancer, kesehatan jantung, atau hosting cloud",
                  "Example: Freelancer tax estimator, heart rate zones, or cloud server sizing"
                )}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              <p className="text-[11px] text-slate-500">
                {tr(
                  "Mengisi topik membantu AI menentukan variabel input & perhitungan apa yang paling sering dicari pembaca di niche tersebut.",
                  "Adding a theme helps identify which exact input fields & calculations readers search for most in this niche."
                )}
              </p>
            </div>

            {/* 3) Specific Article Title */}
            <div className="lg:col-span-6 space-y-1.5">
              <label className="block font-medium text-slate-800">
                {tr(
                  "3. Judul Artikel Tertentu (Opsional)",
                  "3. Specific Article Title (Optional)"
                )}
              </label>
              <input
                type="text"
                maxLength={220}
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                placeholder={tr(
                  "Contoh: Cara Menghitung Bunga KPR Floating vs Fixed 2026",
                  "Example: How to Compare Floating vs Fixed Mortgage Interest in 2026"
                )}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>

            {/* Market Language */}
            <div className="lg:col-span-2 space-y-1.5">
              <label className="block font-medium text-slate-800">
                {tr("Pasar & Bahasa", "Market & Language")}
              </label>
              <select
                value={marketLanguage}
                onChange={(e) =>
                  setMarketLanguage(
                    e.target.value as "id" | "en" | "bilingual"
                  )
                }
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="id">Indonesia</option>
                <option value="en">
                  {tr("Global (Inggris)", "Global (English)")}
                </option>
                <option value="bilingual">Bilingual</option>
              </select>
            </div>

            {/* Goal Focus */}
            <div className="lg:col-span-4 space-y-1.5">
              <label className="block font-medium text-slate-800">
                {tr("Fokus Prioritas Tool", "Primary Tool Goal")}
              </label>
              <select
                value={goalFocus}
                onChange={(e) => setGoalFocus(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="Naikkan RPM AdSense, Dwell Time & Tahan AI Overview">
                  {tr(
                    "Naikkan RPM AdSense & Tahan AI Overview",
                    "Boost AdSense RPM & Resist AI Overviews"
                  )}
                </option>
                <option value="Utility / Kalkulator Viral & Repeat Visit">
                  {tr(
                    "Utility Kunjungan Berulang (Bookmarkable)",
                    "Repeat-Visit Bookmarkable Utility"
                  )}
                </option>
                <option value="Lolos Review AdSense Cepat (Value-Add Utility)">
                  {tr(
                    "Perkuat Nilai Unik untuk Lolos Review AdSense",
                    "Strengthen Unique Value for AdSense Review"
                  )}
                </option>
              </select>
            </div>
          </div>

          {/* Live Structural Pre-Scan (Client-Side Instant) */}
          {(domainOrSubdomain.trim() ||
            topicTheme.trim() ||
            articleTitle.trim()) && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-600">
                {structuralInsight.parsedDomain.cleaned && (
                  <span>
                    {tr("Tipe Alamat:", "Address Type:")}{" "}
                    <strong className="text-slate-900">
                      {structuralInsight.parsedDomain.isSubdomain
                        ? `Subdomain (${structuralInsight.parsedDomain.subdomainPart})`
                        : "Root Domain"}
                    </strong>
                  </span>
                )}
                {structuralInsight.parsedDomain.tokens.length > 0 && (
                  <span>
                    {tr("Kata Kunci Domain:", "Domain Keywords:")}{" "}
                    <strong className="text-slate-900">
                      {structuralInsight.parsedDomain.tokens.join(", ")}
                    </strong>
                  </span>
                )}
                <span>
                  {tr("Sinyal Kalkulasi:", "Calculation Signal:")}{" "}
                  <strong
                    className={
                      structuralInsight.hasCalculationIntent
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }
                  >
                    {structuralInsight.hasCalculationIntent
                      ? tr("Kuat (Cocok Kalkulator)", "Strong (Calculator Fit)")
                      : tr(
                          "Implisit (Perlu Sudut Simulasi)",
                          "Implicit (Needs Simulator Angle)"
                        )}
                  </strong>
                </span>
              </div>
              <p className="leading-relaxed">
                <strong>
                  {tr(
                    "Saran Arsitektur Penempatan:",
                    "Placement Architecture Advice:"
                  )}
                </strong>{" "}
                {structuralInsight.placementHint}
              </p>
            </div>
          )}

          {errorMsg && (
            <AiErrorNotice
              message={errorMsg}
              onRetry={() => handleAnalyze()}
              isRetrying={loading}
              onDismiss={() => setErrorMsg(null)}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              {tr(
                "Isi minimal 1 kolom di atas. Jika kuota API sedang penuh, Anda tetap bisa menyalin prompt lengkap dari panel AI Prompt Bridge di bawah.",
                "Fill at least 1 field above. If API quota is busy, you can still copy the full prompt from the AI Prompt Bridge panel below."
              )}
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Calculator className="w-4 h-4" />
              )}
              {loading
                ? tr(
                    "Menganalisis Peluang Micro-Tool...",
                    "Analyzing Micro-Tool Opportunities..."
                  )
                : tr(
                    "Analisis Peluang Kalkulator & Micro-Tool",
                    "Analyze Calculator & Micro-Tool Opportunities"
                  )}
            </button>
          </div>
        </form>
      </section>

      {/* AI Analysis Results */}
      {result && (
        <section className="space-y-5">
          {/* Diagnosis & Domain Strategy Summary */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {tr("Hasil Analisis Peluang", "Opportunity Analysis Results")}{" "}
                  ({result.detectedNiche})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {tr(
                    `Ditemukan ${result.opportunities.length} konsep kalkulator / micro-tool interaktif siap dikembangkan`,
                    `Found ${result.opportunities.length} interactive calculator / micro-tool concepts ready to build`
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <p className="font-semibold text-slate-900">
                  {tr("Diagnosis Sinergi Input", "Input Synergy Diagnosis")}
                </p>
                <p className="text-slate-700 leading-relaxed">
                  {result.inputDiagnosis}
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <p className="font-semibold text-slate-900">
                  {tr(
                    "Strategi Domain / Subdomain",
                    "Domain / Subdomain Strategy"
                  )}
                </p>
                <p className="text-slate-700 leading-relaxed">
                  {result.subdomainStrategy}
                </p>
              </div>

              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-md space-y-1">
                <p className="font-semibold text-emerald-950">
                  {tr(
                    "Daya Tahan Melawan AI Search",
                    "Durability vs AI Search"
                  )}
                </p>
                <p className="text-emerald-900 leading-relaxed">
                  {result.aiResilienceBoost}
                </p>
              </div>
            </div>
          </div>

          {/* Opportunity Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.opportunities.map((op, idx) => (
              <article
                key={`${op.toolTitle}-${idx}`}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {tr("Opsi", "Option")} #{idx + 1}{" "}
                        <span aria-hidden="true">·</span> {op.toolCategory}{" "}
                        <span aria-hidden="true">·</span> {op.targetIntent}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {op.toolTitle}
                      </h3>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <span className="text-[11px] text-slate-500 block">
                        {tr("Skor Peluang", "Opportunity Score")}
                      </span>
                      <span className="font-mono text-base font-bold text-emerald-700">
                        {op.opportunityScore}/10
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                    <span>
                      {tr("Penempatan:", "Placement:")}{" "}
                      <strong className="text-slate-900">
                        {op.recommendedPlacement}
                      </strong>
                    </span>
                    <span>
                      {tr("Potensi RPM:", "RPM Potential:")}{" "}
                      <strong className="text-emerald-700">
                        {op.adsenseRpmPotential}
                      </strong>
                    </span>
                    <span>
                      {tr("Kompleksitas:", "Complexity:")}{" "}
                      <strong className="text-slate-800">
                        {op.buildComplexity}
                      </strong>
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {op.whyItWins}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded text-[11px]">
                    <div>
                      <p className="font-semibold text-slate-800 mb-1">
                        {tr(
                          "Input Pengguna yang Dibutuhkan:",
                          "Required User Inputs:"
                        )}
                      </p>
                      <ul className="space-y-0.5 text-slate-600 list-disc list-inside">
                        {op.coreInputs.map((inp, i) => (
                          <li key={i}>{inp}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 mb-1">
                        {tr(
                          "Output / Hasil Kalkulator:",
                          "Calculator Outputs / Results:"
                        )}
                      </p>
                      <ul className="space-y-0.5 text-slate-600 list-disc list-inside">
                        {op.coreOutputs.map((out, i) => (
                          <li key={i}>{out}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1">
                    <p>
                      <strong className="text-slate-800">
                        {tr(
                          "Tip Slot AdSense Aman:",
                          "Safe AdSense Placement Tip:"
                        )}
                      </strong>{" "}
                      {op.adPlacementTip}
                    </p>
                    <p>
                      <strong className="text-slate-800">
                        {tr(
                          "Judul Artikel Pendamping (SEO Hub):",
                          "Companion Article Title (SEO Hub):"
                        )}
                      </strong>{" "}
                      {op.companionArticleTitle}
                    </p>
                  </div>
                </div>

                {/* Card Footer CTAs */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onGoToWidget(
                        op.readyWidgetIdea || op.toolTitle,
                        result.detectedNiche
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {tr("Buat Kode Widget Ini", "Build Widget Code")}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onGoToBrief(
                        op.companionArticleTitle,
                        result.detectedNiche
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {tr("Brief Artikel Pendamping", "Companion Article Brief")}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopySpec(idx, op)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-slate-600 hover:text-slate-900"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        {tr("Tersalin", "Copied")}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {tr("Salin Spek", "Copy Spec")}
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Grounded Sources */}
          {result.sources && result.sources.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-800">
                {tr("Referensi Riset Web Terkait:", "Related Web Research:")}
              </p>
              <div className="flex flex-wrap gap-3 text-xs">
                {result.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline max-w-xs truncate"
                  >
                    <Globe className="w-3 h-3 shrink-0" />
                    <span className="truncate">{src.title || src.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Recent Saved Analysis History */}
      {savedHistory.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              {tr(
                "Riwayat Analisis Micro-Tool Terakhir",
                "Recent Micro-Tool Analyses"
              )}
            </h2>
            <button
              type="button"
              onClick={() => setSavedHistory([])}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {tr("Bersihkan", "Clear")}
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {savedHistory.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {[
                      item.domainOrSubdomain,
                      item.topicTheme,
                      item.articleTitle,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {item.createdAt.slice(0, 10)} ·{" "}
                    {item.result.opportunities.length}{" "}
                    {tr("peluang tool", "tool concepts")} (
                    {item.result.detectedNiche})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDomainOrSubdomain(item.domainOrSubdomain);
                    setTopicTheme(item.topicTheme);
                    setArticleTitle(item.articleTitle);
                    setResult(item.result);
                  }}
                  className="px-3 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors shrink-0 self-start sm:self-center"
                >
                  {tr("Muat Ulang Hasil", "Reload Result")}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Auto-Generate AI Prompt Bridge */}
      <AiPromptBridgeBox
        toolLabel={tr(
          "Ideator Kalkulator & Micro-Tool",
          "Calculator & Micro-Tool Ideator"
        )}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
