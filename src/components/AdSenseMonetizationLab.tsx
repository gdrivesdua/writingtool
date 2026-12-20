import React, { useCallback, useEffect, useState } from "react";
import {
  DollarSign,
  Code2,
  Check,
  Copy,
  ExternalLink,
  AlertTriangle,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type {
  AdSenseAuditResult,
  GeneratedWidgetResult,
} from "../types/blogger";
import { SYSTEM_INTEGRATOR_CHECKLIST } from "../data/presets";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { formatMoney } from "../utils/currency";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface AdSenseMonetizationLabProps {
  monthlyTargetIdr: number;
  initialWidgetIdea?: string;
  initialWidgetNiche?: string;
  initialSubTab?: "monetization" | "widget" | "checklist";
  checkedChecklistIds: string[];
  onToggleChecklist: (id: string) => void;
  onGoToBrief: (topic: string, niche: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

const CHECKLIST_EN_MAP: Record<
  string,
  { title: string; category: string; impact: string }
> = {
  "ads-txt": {
    title: "Validate /ads.txt & Seller JSON file",
    category: "AdSense Compliance",
    impact: "Prevents ad-serving holds and invalid inventory warnings.",
  },
  "cls-reserve": {
    title: "Reserve ad container height (min-height)",
    category: "Core Web Vitals (CLS)",
    impact: "Keeps CLS < 0.1 so articles do not lose Google search rankings.",
  },
  "lazy-ads": {
    title: "Defer ad script execution below the fold",
    category: "LCP & INP Speed",
    impact: "Accelerates primary content load time and reduces bounce rate.",
  },
  "no-top-overload": {
    title: "Limit Above-the-Fold ad units (max 1 unit or none above H1)",
    category: "Reader Experience",
    impact: "Increases dwell time and strengthens page quality signals.",
  },
  "micro-tool-embed": {
    title: "Embed at least 1 interactive calculator/widget in pillar articles",
    category: "Retention & Anti-AI",
    impact: "AI Overviews cannot replace interactive calculators—visitors must click and return.",
  },
  "internal-hub": {
    title: "Group multi-niche articles into cross-topic Silos / Hubs",
    category: "SEO Architecture",
    impact: "Eliminates unfocussed blog footprint and funnels authority to high-RPM pages.",
  },
  "original-visuals-proof": {
    title: "Use original field photos/screenshots & hyper-local details (avoid generic stock)",
    category: "Anti-AI E-E-A-T",
    impact: "Proves to Google & readers a real human runs the site (exact ticket counters, cash fees, harbor landmarks, official contacts).",
  },
  "local-expert-bio": {
    title: "Display a clear Author Bio as a real hands-on practitioner/local expert",
    category: "Trust & E-E-A-T",
    impact: "Outperforms generic AI sites because Tier-1 readers trust firsthand local experience.",
  },
  "traffic-diversification": {
    title: "Activate non-Google distribution: Pinterest, Reddit/forums, Discover & 15–30s Shorts/TikTok",
    category: "Traffic Diversification",
    impact: "Protects traffic from AI Overviews & algorithm updates (route pins, helpful answers in niche subreddits).",
  },
  "layered-monetization": {
    title: "Stack layered monetization: high-ticket affiliates + premium ad ladder + $7–$19 digital products",
    category: "High-Yield Monetization",
    impact: "1 affiliate booking ($15–$50) or own PDF/spreadsheet equals hundreds of AdSense clicks; prepare upgrade path to Mediavine/Raptive.",
  },
  "email-lead-magnet": {
    title: "Offer a free lead magnet (PDF timetable/checklist/template) to capture an Email List",
    category: "Owned Audience",
    impact: "Algorithm-proof audience asset to send curated recommendations & affiliate offers straight to inboxes.",
  },
  "sg-cdn-speed": {
    title: "Use Singapore/Global hosting + Cloudflare CDN (target < 1.5s load time)",
    category: "Global Technical Speed",
    impact: "Prevents Tier-1 readers (US, EU, AU) from bouncing before content, tables & interactive widgets render.",
  },
  "one-url-tool-guide": {
    title: "Combine micro-tool & concise guide on 1 URL (tool above the fold)",
    category: "Micro-Tool SEO (Anti-Cannibalization)",
    impact: "Prevents thin content & keyword cannibalization: H1 → 80–120 word intro → interactive tool → Information-Gain guide below.",
  },
  "single-source-of-truth": {
    title: "Pre-render default results in HTML & store constants in data-* / <table>",
    category: "Micro-Tool SEO (SSOT & SSR)",
    impact: "Googlebot reads real default outputs without waiting for JS, and eliminates duplicated rates between HTML and deferred external JS.",
  },
  "semantic-a11y-tool": {
    title: "Use native semantic HTML (<label for>, <output aria-live='polite'>, <table>) & min-height",
    category: "Micro-Tool SEO (Semantics & A11y)",
    impact: "Prevents CLS shifts, improves mobile & screen-reader UX, and keeps reference tables crawlable instead of images/<canvas>.",
  },
  "canonical-params-jsonld": {
    title: "Lock <link rel='canonical'> to clean URL, add WebApplication JSON-LD & update sitemap lastmod",
    category: "Micro-Tool SEO (Indexing & Schema)",
    impact: "Supports shareable ?input=100 params without duplicate indexing; note: FAQPage rich results are restricted to gov/health since late 2023.",
  },
};

export const AdSenseMonetizationLab: React.FC<AdSenseMonetizationLabProps> = ({
  monthlyTargetIdr,
  initialWidgetIdea,
  initialWidgetNiche,
  initialSubTab,
  checkedChecklistIds,
  onToggleChecklist,
  onGoToBrief,
  activeSubNav,
  onSubNavChange,
}) => {
  const { isEn, tr } = useUiLanguage();

  const [subTab, setSubTab] = useState<"monetization" | "widget" | "checklist">(
    initialSubTab ?? "monetization"
  );

  useEffect(() => {
    if (!activeSubNav) return;
    if (
      activeSubNav.id === "monetization" ||
      activeSubNav.id === "widget" ||
      activeSubNav.id === "checklist"
    ) {
      setSubTab(activeSubNav.id);
    }
  }, [activeSubNav]);

  useEffect(() => {
    onSubNavChange?.(subTab);
  }, [subTab, onSubNavChange]);

  // Monetization state
  const [niches, setNiches] = useState(() =>
    tr(
      "Teknologi & AI, Coding & Tutorial, Keuangan Pribadi, Lifestyle",
      "Tech & AI, Coding & Tutorials, Personal Finance, Lifestyle"
    )
  );
  const [primaryLanguage, setPrimaryLanguage] = useState<
    "id" | "en" | "bilingual"
  >("bilingual");
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<AdSenseAuditResult | null>(
    null
  );

  // Widget generator state
  const [widgetIdea, setWidgetIdea] = useState(
    initialWidgetIdea ||
      tr(
        "Kalkulator Estimasi Biaya Hosting VPS vs Cloud Serverless Bulanan",
        "Monthly VPS Hosting vs Cloud Serverless Cost Estimator Calculator"
      )
  );
  const [widgetNiche, setWidgetNiche] = useState(
    initialWidgetNiche || tr("Teknologi & Coding", "Tech & Coding")
  );
  const [widgetLang, setWidgetLang] = useState<"id" | "en">(isEn ? "en" : "id");
  const [loadingWidget, setLoadingWidget] = useState(false);
  const [widgetError, setWidgetError] = useState<string | null>(null);
  const [widgetResult, setWidgetResult] =
    useState<GeneratedWidgetResult | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedExtJs, setCopiedExtJs] = useState(false);
  const [copiedJsonLd, setCopiedJsonLd] = useState(false);
  const [showSeoSop, setShowSeoSop] = useState(true);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialWidgetIdea) setWidgetIdea(initialWidgetIdea);
    if (initialWidgetNiche) setWidgetNiche(initialWidgetNiche);
  }, [initialWidgetIdea, initialWidgetNiche]);

  const handleRunAdsenseAudit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoadingAudit(true);
    setAuditError(null);
    try {
      const response = await apiFetch("/api/adsense-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niches,
          primaryLanguage,
          monthlyTargetIdr,
          currency: isEn ? "USD" : "IDR",
          language: isEn ? "en" : "id",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menjalankan audit AdSense.",
              "Failed to run AdSense audit."
            )
        );
      }
      const typed = data as AdSenseAuditResult;
      setAuditResult(typed);
      addAiHistoryEntry({
        moduleId: "adsense",
        subTab: "monetization",
        toolLabelId: "Lab AdSense",
        toolLabelEn: "AdSense Lab",
        title: niches.trim() || tr("Audit AdSense", "AdSense Audit"),
        inputSummary: `Niches: ${niches.trim()} · Lang: ${primaryLanguage}`,
        resultSummary: typed.nicheDiagnosis || typed.authorityStrategy || "",
        rawData: typed,
      });
    } catch (err) {
      setAuditError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal menghubungi server audit.",
              "Failed to reach audit server."
            )
      );
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleGenerateWidget = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!widgetIdea.trim()) {
      setWidgetError(
        tr(
          "Tuliskan ide kalkulator atau alat bantu interaktif.",
          "Enter an interactive calculator or utility idea."
        )
      );
      return;
    }
    setLoadingWidget(true);
    setWidgetError(null);
    try {
      const response = await apiFetch("/api/generate-widget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          widgetIdea,
          niche: widgetNiche,
          language: widgetLang,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal membuat kode micro-tool.",
              "Failed to generate micro-tool code."
            )
        );
      }
      const typed = data as GeneratedWidgetResult;
      setWidgetResult(typed);
      addAiHistoryEntry({
        moduleId: "adsense",
        subTab: "widget",
        toolLabelId: "Generator Widget",
        toolLabelEn: "Widget Generator",
        title: typed.title || widgetIdea.trim(),
        inputSummary: `${widgetIdea.trim()} · Niche: ${widgetNiche}`,
        resultSummary: typed.seoPlacementTip || typed.description || "",
        rawData: typed,
      });
    } catch (err) {
      setWidgetError(
        err instanceof Error
          ? err.message
          : tr("Gagal membuat micro-tool.", "Failed to generate micro-tool.")
      );
    } finally {
      setLoadingWidget(false);
    }
  };

  const handleCopyWidget = async () => {
    if (!widgetResult?.htmlCode) return;
    await navigator.clipboard.writeText(widgetResult.htmlCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyExtJs = async () => {
    if (!widgetResult?.externalJsCode) return;
    await navigator.clipboard.writeText(widgetResult.externalJsCode);
    setCopiedExtJs(true);
    setTimeout(() => setCopiedExtJs(false), 1800);
  };

  const handleCopyJsonLd = async () => {
    if (!widgetResult?.jsonLdSnippet) return;
    await navigator.clipboard.writeText(widgetResult.jsonLdSnippet);
    setCopiedJsonLd(true);
    setTimeout(() => setCopiedJsonLd(false), 1800);
  };

  const checklistProgress = Math.round(
    (checkedChecklistIds.length / SYSTEM_INTEGRATOR_CHECKLIST.length) * 100
  );

  const buildAiPrompt = useCallback(() => {
    if (subTab === "widget") {
      if (isEn) {
        return `Act as a Senior Frontend Developer & Engineering-as-Marketing SEO Architect.

BLOG MICRO-TOOL / WIDGET SPECIFICATION:
- Calculator / Utility Idea: "${widgetIdea}"
- Target Article Niche: ${widgetNiche}
- Widget UI Language: ${widgetLang === "en" ? "English (Global)" : "Indonesian"}

MANDATORY NICHE-AGNOSTIC SEO DO'S & DON'TS SOP:
1. Content & URL Architecture: Design for 1 URL = 1 search intent (H1 → 80–120 word intro → tool above the fold → concise Information-Gain guide below; no filler word count).
2. Rendering & Performance:
   - Pre-render default calculated values directly in static HTML (readable before JS runs).
   - Provide both an all-in-one embeddable snippet (WP/Blogger) AND separated external JS ready for <script src="..." defer></script>.
   - Single Source of Truth (SSOT): Store reference rates/constants inside data-* attributes or semantic HTML <table> parsed by JS — NEVER hardcode duplicates in both HTML and JS.
   - Reserve min-height on the wrapper to protect Core Web Vitals (CLS < 0.1).
3. Semantics & A11y: Use real <table> for reference data (never images/<canvas>), explicit <label for> linked to id/name, and <output aria-live="polite"> for live results.
4. URL & Schema: Support optional shareable query params (?input=...) while keeping <link rel="canonical"> pinned to the clean URL. Output valid WebApplication/SoftwareApplication JSON-LD (note: FAQPage rich results are restricted to gov/health sites since late 2023).
5. AdSense Safety: Recommend safe ad zones (above/below tool) without causing accidental clicks or layout shift.`;
      }
      return `Bertindaklah sebagai Senior Frontend Developer & Arsitek SEO Engineering as Marketing.

SPESIFIKASI MICRO-TOOL / WIDGET BLOG YANG SAYA BUTUHKAN:
- Ide Kalkulator / Alat Bantu: "${widgetIdea}"
- Niche Artikel Tempat Ditempel: ${widgetNiche}
- Bahasa Antarmuka Widget: ${widgetLang === "en" ? "Inggris (Global)" : "Indonesia"}

SOP WAJIB DO'S & DON'TS MICRO-TOOL SEO (NICHE-AGNOSTIK):
1. Struktur Konten & URL: Rancang untuk 1 URL = 1 search intent (H1 → intro 80–120 kata → tool above the fold → panduan Information Gain ringkas di bawah; hindari memaksakan jumlah kata bertele-tele).
2. Rendering & Performa:
   - Pre-render nilai hasil default langsung di HTML statis (sudah terbaca Googlebot di view-source tanpa menunggu JS).
   - Berikan versi embed mandiri (WP/Blogger) SEKALIGUS versi file JS eksternal bersih untuk dimuat dengan <script src="..." defer></script>.
   - Single Source of Truth (SSOT): Simpan tarif/konstanta di atribut data-* atau <table> HTML lalu dibaca oleh JS — JANGAN menduplikasi angka acuan di HTML dan JS.
   - Pasang min-height pada kontainer tool untuk menjaga CLS < 0.1.
3. Semantik & A11y: Pakai <table> asli (bukan gambar/<canvas>), <label for> terhubung ke id/name, dan <output aria-live="polite"> untuk hasil dinamis.
4. URL & Schema: Dukung parameter share (?input=...) dengan <link rel="canonical"> selalu mengarah ke URL bersih. Sertakan JSON-LD WebApplication/SoftwareApplication valid (catatan: rich result FAQPage dibatasi sejak akhir 2023 untuk situs pemerintah/kesehatan).
5. Keamanan AdSense: Berikan saran penempatan iklan yang aman (di atas/bawah widget) tanpa risiko klik tidak sengaja atau menurunkan skor CLS.`;
    }

    if (subTab === "checklist") {
      const remaining = SYSTEM_INTEGRATOR_CHECKLIST.filter(
        (item) => !checkedChecklistIds.includes(item.id)
      )
        .map((item) => {
          const loc = isEn ? CHECKLIST_EN_MAP[item.id] ?? item : item;
          return `- [${loc.category}] ${loc.title}: ${loc.impact}`;
        })
        .join("\n");

      if (isEn) {
        return `Act as a Web System Integrator, Core Web Vitals Expert, and Google AdSense Optimization Engineer.

MY BLOG TECHNICAL CHECKLIST STATUS (${checklistProgress}% complete):
Remaining UNCHECKED items:
${remaining || "- All checklist items have been completed."}

YOUR TASKS:
1. Prioritize the remaining technical items by fastest RPM uplift and Google ranking safety.
2. Provide step-by-step instructions (including Blogger/WordPress-friendly HTML/CSS/JS snippets, ads.txt, min-height CLS reservation, and AdSense lazy-load configuration).`;
      }

      return `Bertindaklah sebagai System Integrator Web, Pakar Core Web Vitals, dan Teknisi Optimasi Google AdSense.

STATUS CHECKLIST TEKNIS BLOG SAYA (${checklistProgress}% selesai):
Item yang BELUM dikerjakan:
${remaining || "- Semua item di checklist sudah tercentang selesai."}

TUGAS ANDA:
1. Urutkan prioritas pengerjaan item teknis di atas dari yang paling cepat menaikkan RPM & keamanan ranking Google.
2. Berikan panduan langkah demi langkah (termasuk contoh snippet HTML/CSS/JS atau konfigurasi ads.txt / min-height CLS / lazy load AdSense) yang ramah untuk Blogger dan WordPress.`;
    }

    const auditSummary = auditResult
      ? isEn
        ? `\nCURRENT AUDIT SUMMARY:\n- Diagnosis: ${auditResult.nicheDiagnosis}\n- Authority Strategy: ${auditResult.authorityStrategy}`
        : `\nRINGKASAN AUDIT SAAT INI:\n- Diagnosa: ${auditResult.nicheDiagnosis}\n- Strategi Otoritas: ${auditResult.authorityStrategy}`
      : "";

    if (isEn) {
      return `Act as a Google AdSense Monetization Analyst & Multi-Niche Topical Authority Strategist.

MY MULTI-NICHE BLOG PROFILE:
- Current Niche List: ${niches}
- Target Language Strategy: ${primaryLanguage === "bilingual" ? "Bilingual (Indonesian + English Subfolder)" : primaryLanguage === "en" ? "Global Focus (English)" : "Indonesian Focus"}
- Monthly AdSense Income Target: ${formatMoney(monthlyTargetIdr, true)}
${auditSummary}

YOUR TASKS:
1. Design a "Niche Bridging" strategy so my multi-niche blog builds clear Topical Authority for Google & AdSense advertisers instead of looking unfocussed.
2. Recommend 10 long-tail commercial-intent / high-CPC keywords realistic for an independent publisher.
3. Build a technical plan to pivot top-performing articles into English (via /en/ subfolder or separate subdomain) to multiply RPM.`;
    }

    return `Bertindaklah sebagai Analis Monetisasi Google AdSense & Strategist Topical Authority Multi-Niche.

PROFIL BLOG MULTI-NICHE SAYA:
- Daftar Niche Saat Ini: ${niches}
- Strategi Bahasa Target: ${primaryLanguage === "bilingual" ? "Bilingual (Indonesia + Subfolder Inggris)" : primaryLanguage === "en" ? "Fokus Global (Inggris)" : "Fokus Indonesia"}
- Target Pendapatan AdSense Bulanan: Rp ${monthlyTargetIdr.toLocaleString("id-ID")}
${auditSummary}

TUGAS ANDA:
1. Rancang strategi "Niche Bridging" agar blog multi-niche saya tidak dianggap gado-gado tak berotoritas oleh Google dan pengiklan AdSense.
2. Rekomendasikan 10 kata kunci long-tail ber-intent komersial/CPC pengiklan tinggi yang masuk akal dikejar oleh blog independen.
3. Buat rencana teknis pivot sebagian artikel berkinerja terbaik ke bahasa Inggris (subfolder /en/ atau subdomain terpisah) demi melipatgandakan RPM.`;
  }, [
    auditResult,
    checkedChecklistIds,
    checklistProgress,
    isEn,
    monthlyTargetIdr,
    niches,
    primaryLanguage,
    subTab,
    widgetIdea,
    widgetLang,
    widgetNiche,
  ]);

  const formatCompetition = (comp: string) => {
    if (!isEn) return comp;
    if (comp === "Rendah") return "Low";
    if (comp === "Sedang") return "Medium";
    if (comp === "Tinggi") return "High";
    return comp;
  };

  return (
    <div className="w-full space-y-6">
      {/* Segmented Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab("monetization")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "monetization"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("Optimasi Niche & CPC AdSense", "Niche & AdSense CPC Optimizer")}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("widget")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "widget"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("Generator Micro-Tool Blog", "Blog Micro-Tool Generator")}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("checklist")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "checklist"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("Arsitektur & Teknis AdSense", "AdSense Tech & Architecture")} (
            {checkedChecklistIds.length}/{SYSTEM_INTEGRATOR_CHECKLIST.length})
          </button>
        </div>
      </div>

      {/* TAB 1: ADSENSE NICHE BRIDGING & CPC */}
      {subTab === "monetization" && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunAdsenseAudit}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr(
                    "Daftar Niche yang Anda Tulis Saat Ini (pisahkan dengan koma)",
                    "Current Niches You Cover (comma-separated)"
                  )}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={niches}
                  onChange={(e) => setNiches(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Strategi Bahasa Blog", "Blog Language Strategy")}
                </label>
                <select
                  value={primaryLanguage}
                  onChange={(e) =>
                    setPrimaryLanguage(
                      e.target.value as "id" | "en" | "bilingual"
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="bilingual">
                    {tr(
                      "Bilingual (ID + Subfolder EN)",
                      "Bilingual (ID + /en/ Subfolder)"
                    )}
                  </option>
                  <option value="id">
                    {tr("Fokus Indonesia", "Indonesian Focus")}
                  </option>
                  <option value="en">
                    {tr("Fokus Global (Inggris)", "Global Focus (English)")}
                  </option>
                </select>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="submit"
                  disabled={loadingAudit}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap"
                >
                  <DollarSign className="w-4 h-4" />
                  {loadingAudit
                    ? tr("Menganalisis CPC...", "Analyzing CPC...")
                    : tr("Audit Niche & RPM", "Audit Niche & RPM")}
                </button>
              </div>
            </div>

            {auditError && (
              <AiErrorNotice
                message={auditError}
                onRetry={() => handleRunAdsenseAudit()}
                isRetrying={loadingAudit}
                onDismiss={() => setAuditError(null)}
              />
            )}
          </form>

          {loadingAudit && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-40 bg-slate-100 rounded" />
            </div>
          )}

          {!loadingAudit && !auditResult && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Ubah Blog Gado-Gado Menjadi Mesin RPM Terarah",
                  "Turn Multi-Niche Blogs into a Targeted RPM Engine"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-2xl mx-auto mt-2">
                {tr(
                  "Blog multi-niche sering kalah saing karena tidak punya Topical Authority. Masukkan seluruh niche Anda untuk menemukan jembatan tema (Niche Bridging) dan kata kunci bernilai CPC tinggi.",
                  "Multi-niche blogs often lose out because they lack Topical Authority. Enter your niches above to discover thematic bridges (Niche Bridging) and high-CPC commercial keywords."
                )}
              </p>
            </div>
          )}

          {!loadingAudit && auditResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {tr(
                      "Diagnosa Struktur Multi-Niche",
                      "Multi-Niche Structural Diagnosis"
                    )}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed mt-2">
                    {auditResult.nicheDiagnosis}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {tr(
                      "Arsitektur Topical Authority & Pivot Bilingual",
                      "Topical Authority Architecture & Bilingual Pivot"
                    )}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed mt-2">
                    {auditResult.authorityStrategy}
                  </p>
                  <p className="text-xs text-slate-600 mt-3 pt-3 border-t border-slate-100">
                    <span className="font-semibold text-slate-800">
                      {tr("Rencana Pivot Bilingual:", "Bilingual Pivot Plan:")}
                    </span>{" "}
                    {auditResult.bilingualPivotPlan}
                  </p>
                </div>
              </div>

              {/* Niche Bridges */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">
                  {tr(
                    "Jembatan Tema (Niche Bridging) Pengikat Otoritas",
                    "Niche Bridging Themes to Unify Authority"
                  )}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {auditResult.nicheBridges.map((bridge, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-md p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                          Est. RPM: {bridge.estRpmRangeUsd}
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900 mt-1">
                          {bridge.bridgeTheme}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          {tr("Menghubungkan:", "Connects:")}{" "}
                          {bridge.connectedNiches.join(" · ")}
                        </p>
                        <p className="text-xs text-slate-600 mt-2.5">
                          {bridge.commercialIntent}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onGoToBrief(bridge.bridgeTheme, niches)
                        }
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {tr(
                          "Susun Artikel Pilar Tema Ini",
                          "Build Pillar Brief for This Theme"
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* High CPC Subtopics Table */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    {tr(
                      "Sub-Topik & Keyword Bernilai CPC Pengiklan Tinggi",
                      "High Advertiser CPC Subtopics & Keywords"
                    )}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-3 px-5">
                          {tr("Keyword / Subtopik", "Keyword / Subtopic")}
                        </th>
                        <th className="py-3 px-4">
                          {tr("Commercial Intent", "Commercial Intent")}
                        </th>
                        <th className="py-3 px-4">
                          {tr("Persaingan", "Competition")}
                        </th>
                        <th className="py-3 px-4">
                          {tr("Tier CPC", "CPC Tier")}
                        </th>
                        <th className="py-3 px-5 text-right">
                          {tr("Aksi", "Action")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditResult.highCpcSubtopics.map((kw, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5">
                            <div className="font-medium text-slate-900">
                              {kw.keyword}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {kw.monetizationAngle}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {kw.intentType}
                          </td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            <span
                              className={
                                kw.competition === "Rendah"
                                  ? "text-emerald-700 font-medium"
                                  : kw.competition === "Sedang"
                                  ? "text-amber-700 font-medium"
                                  : "text-red-700 font-medium"
                              }
                            >
                              {formatCompetition(kw.competition)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                            {kw.estCpcTier}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onGoToBrief(kw.keyword, niches)}
                              className="px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                            >
                              {tr("Buat Brief", "Create Brief")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {auditResult.sources && auditResult.sources.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h4 className="text-xs font-medium text-slate-500 mb-2">
                    {tr("Referensi Riset Monetisasi", "Monetization Research Sources")}
                  </h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {auditResult.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline max-w-xs truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{src.title || src.url}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MICRO-TOOL WIDGET GENERATOR */}
      {subTab === "widget" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateWidget}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                {tr(
                  "Generator Micro-Tool HTML/JS Siap Tempel",
                  "Ready-to-Paste HTML/JS Micro-Tool Generator"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "AI tidak bisa menggantikan kalkulator interaktif. Sematkan alat mini di artikel WordPress/Blogger untuk menaikkan dwell time & pageview berulang.",
                  "AI answers cannot replace interactive calculators. Embed a compact utility inside WordPress/Blogger articles to boost dwell time and repeat pageviews."
                )}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr(
                  "Ide Kalkulator / Utilitas Interaktif",
                  "Interactive Calculator / Utility Idea"
                )}
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={widgetIdea}
                onChange={(e) => setWidgetIdea(e.target.value)}
                placeholder={tr(
                  "Misal: Kalkulator Take Home Pay Freelancer vs Karyawan Tetap, atau Generator Header Nginx Aman",
                  "e.g., Freelancer vs Full-Time Take-Home Pay Calculator, or Secure Nginx Header Generator"
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Niche Artikel", "Article Niche")}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={widgetNiche}
                  onChange={(e) => setWidgetNiche(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Bahasa UI Widget", "Widget UI Language")}
                </label>
                <select
                  value={widgetLang}
                  onChange={(e) => setWidgetLang(e.target.value as "id" | "en")}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="id">{tr("Indonesia", "Indonesian")}</option>
                  <option value="en">
                    {tr("Inggris (Global)", "English (Global)")}
                  </option>
                </select>
              </div>
            </div>

            {widgetError && (
              <AiErrorNotice
                message={widgetError}
                onRetry={() => handleGenerateWidget()}
                isRetrying={loadingWidget}
                onDismiss={() => setWidgetError(null)}
              />
            )}

            <button
              type="submit"
              disabled={loadingWidget}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap"
            >
              <Code2 className="w-4 h-4" />
              {loadingWidget
                ? tr("Merakit Kode Widget...", "Building Widget Code...")
                : tr("Bangun & Preview Micro-Tool", "Build & Preview Micro-Tool")}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            {loadingWidget ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-5 bg-slate-200 rounded w-1/2" />
                <div className="h-64 bg-slate-100 rounded" />
                <div className="h-32 bg-slate-100 rounded" />
              </div>
            ) : !widgetResult ? (
              <div className="py-12 text-center">
                <h3 className="text-base font-semibold text-slate-900">
                  {tr("Sandbox Preview Widget", "Widget Live Preview Sandbox")}
                </h3>
                <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2">
                  {tr(
                    "Hasil kode HTML/CSS/JS tanpa ketergantungan library eksternal akan tampil di sini beserta pratinjau interaktif sebelum Anda tempel ke blog.",
                    "Zero-dependency HTML/CSS/JS output will appear here along with an interactive live preview before you embed it on your blog."
                  )}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {widgetResult.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {widgetResult.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyWidget}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors shrink-0 whitespace-nowrap"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        {tr("Kode Tersalin", "Code Copied")}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {tr("Salin Kode HTML", "Copy HTML Code")}
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-500 mb-2">
                    {tr("Pratinjau Interaktif Langsung", "Live Interactive Preview")}
                  </span>
                  <iframe
                    title={widgetResult.title}
                    sandbox="allow-scripts"
                    srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;}</style></head><body>${widgetResult.htmlCode}</body></html>`}
                    className="w-full h-80 border border-slate-200 rounded-md bg-slate-50"
                  />
                </div>

                <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  <span className="font-semibold text-slate-900">
                    {tr(
                      "Tips Penempatan Iklan & SEO:",
                      "Ad Placement & SEO Tip:"
                    )}
                  </span>{" "}
                  {widgetResult.seoPlacementTip}
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-500 mb-1.5">
                    {tr(
                      "Kode Sumber Siap Tempel (WordPress Custom HTML / Blogger)",
                      "Ready-to-Paste Source Code (WordPress Custom HTML / Blogger)"
                    )}
                  </span>
                  <pre className="p-3.5 code-terminal-surface rounded-md text-xs font-mono overflow-x-auto max-h-56">
                    <code>{widgetResult.htmlCode}</code>
                  </pre>
                </div>

                {(widgetResult.pageStructureTip || widgetResult.canonicalNote) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {widgetResult.pageStructureTip && (
                      <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                        <div className="font-semibold text-slate-900 mb-1">
                          {tr(
                            "Struktur 1 URL (Anti-Kanibalisasi):",
                            "1-URL Structure (Anti-Cannibalization):"
                          )}
                        </div>
                        <p className="leading-relaxed">
                          {widgetResult.pageStructureTip}
                        </p>
                      </div>
                    )}
                    {widgetResult.canonicalNote && (
                      <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                        <div className="font-semibold text-slate-900 mb-1">
                          {tr(
                            "Canonical URL & Parameter Share:",
                            "Canonical URL & Share Params:"
                          )}
                        </div>
                        <p className="leading-relaxed">
                          {widgetResult.canonicalNote}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {widgetResult.externalJsCode && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-500">
                        {tr(
                          "JS Eksternal Bersih (Opsi SSR/Statis dengan <script defer>)",
                          "Clean External JS (SSR/Static Option with <script defer>)"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyExtJs}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        {copiedExtJs ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            {tr("Tersalin", "Copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            {tr("Salin JS", "Copy JS")}
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 code-terminal-surface rounded-md text-xs font-mono overflow-x-auto max-h-44">
                      <code>{widgetResult.externalJsCode}</code>
                    </pre>
                  </div>
                )}

                {widgetResult.jsonLdSnippet && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-500">
                        {tr(
                          "JSON-LD Schema (WebApplication / SoftwareApplication)",
                          "JSON-LD Schema (WebApplication / SoftwareApplication)"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyJsonLd}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        {copiedJsonLd ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            {tr("Tersalin", "Copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            {tr("Salin JSON-LD", "Copy JSON-LD")}
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 code-terminal-surface rounded-md text-xs font-mono overflow-x-auto max-h-44">
                      <code>{widgetResult.jsonLdSnippet}</code>
                    </pre>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {tr(
                        "Catatan: Sejak akhir 2023, Google membatasi rich result FAQPage hanya untuk situs pemerintah & kesehatan. Untuk halaman micro-tool, prioritaskan WebApplication / SoftwareApplication.",
                        "Note: Since late 2023, Google restricts FAQPage rich results to gov/health sites. For micro-tool pages, prioritize WebApplication / SoftwareApplication."
                      )}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Niche-Agnostic SEO Micro-Tool Do's & Don'ts SOP */}
          <div className="lg:col-span-12 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSeoSop((prev) => !prev)}
              className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
              aria-expanded={showSeoSop}
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {tr(
                    "SOP Do's & Don'ts Halaman Micro-Tool SEO (Niche-Agnostik · Engineering as Marketing)",
                    "Niche-Agnostic SEO Micro-Tool Do's & Don'ts SOP (Engineering as Marketing)"
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    "Standar wajib untuk menggabungkan fungsionalitas kalkulator/konverter/generator dan konten panduan dalam 1 URL tanpa thin content maupun keyword cannibalization.",
                    "Core standard for combining interactive utilities and guide content on 1 URL without thin content or keyword cannibalization."
                  )}
                </p>
              </div>
              {showSeoSop ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showSeoSop && (
              <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 1. Content & URL Architecture */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
                    <h4 className="font-semibold text-slate-900">
                      {tr(
                        "1. Struktur Konten & Arsitektur URL",
                        "1. Content Structure & URL Architecture"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Satukan tool dan artikel pendukung dalam 1 URL (1 URL = 1 search intent).",
                            "Combine the tool and supporting guide on 1 URL (1 URL = 1 search intent)."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Letakkan tool di atas lipatan (above the fold) tepat setelah H1 dan intro singkat 80–120 kata.",
                            "Place the tool above the fold right after H1 and a short 80–120 word intro."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Tulis panduan pendukung di bawah tool (cara kerja, rumus/logika, studi kasus, FAQ).",
                            "Put supporting docs below the tool (how it works, formula/logic, case study, FAQ)."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DON&apos;T:</strong>{" "}
                          {tr(
                            "Memisahkan tool dan artikel panduan ke 2 URL berbeda untuk kata kunci utama yang sama, atau mengubur tool di bagian paling bawah.",
                            "Split the tool and guide onto 2 URLs for the same keyword, or bury the tool at the bottom."
                          )}
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* 2. Rendering & Technical Performance */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
                    <h4 className="font-semibold text-slate-900">
                      {tr(
                        "2. Rendering & Performa Teknis (HTML & JS)",
                        "2. Rendering & Technical Performance (HTML & JS)"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Pre-render struktur HTML dan nilai hasil default dari server/statis agar terbaca di view-source tanpa menunggu JS.",
                            "Pre-render HTML structure and default result values server-side so view-source reads real numbers before JS runs."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Pisahkan logika ke file JS eksternal dengan atribut defer, dan pasang min-height pada kontainer tool (cegah CLS).",
                            "Separate interactive JS externally with defer and reserve container min-height to protect CLS."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Single Source of Truth: simpan tarif/konstanta di tabel HTML atau atribut data-* agar JS cukup membacanya.",
                            "Single Source of Truth: store rates/constants in HTML tables or data-* attributes parsed by JS."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DON&apos;T:</strong>{" "}
                          {tr(
                            "Menggunakan CSR murni (source HTML kosong) atau meng-hardcode data acuan secara terpisah di HTML dan file JS.",
                            "Use pure CSR (blank initial HTML) or hardcode reference constants separately in both HTML and JS."
                          )}
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* 3. Data Presentation & HTML Semantics */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
                    <h4 className="font-semibold text-slate-900">
                      {tr(
                        "3. Penyajian Data & Semantik HTML",
                        "3. Data Presentation & HTML Semantics"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Pakai tag semantik asli: <table> untuk perbandingan, <label for> untuk input (id/name jelas), dan <output> / aria-live='polite' untuk hasil dinamis.",
                            "Use native semantics: <table> for comparisons, <label for> for inputs (clear id/name), and <output> / aria-live='polite' for live outputs."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Pasang JSON-LD SoftwareApplication atau WebApplication agar mesin pencari memahami fungsi tool.",
                            "Add SoftwareApplication or WebApplication JSON-LD so search engines understand the tool."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DON&apos;T:</strong>{" "}
                          {tr(
                            "Menyajikan tabel data acuan atau contoh hasil dalam bentuk gambar (.jpg/.png) atau <canvas> yang tak terbaca bot.",
                            "Render reference tables or sample results as images (.jpg/.png) or <canvas> unreadable by bots."
                          )}
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* 4. URL Management, Indexing & Distribution */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
                    <h4 className="font-semibold text-slate-900">
                      {tr(
                        "4. Manajemen URL, Indeksasi & Distribusi",
                        "4. URL Management, Indexing & Distribution"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Izinkan parameter URL (mis. ?input=100) untuk fitur share hasil hitungan, namun kunci <link rel='canonical'> ke URL bersih tanpa parameter.",
                            "Allow URL query params (e.g. ?input=100) for sharing results while locking <link rel='canonical'> to the clean URL."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DO:</strong>{" "}
                          {tr(
                            "Bangun internal link dari artikel informasional menuju tool, serta perbarui tanggal lastmod sitemap saat logika/data berubah.",
                            "Build internal links from informational posts to the tool and update sitemap lastmod whenever logic or data changes."
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>DON&apos;T:</strong>{" "}
                          {tr(
                            "Membiarkan URL berparameter terindeks bebas sebagai halaman duplikat terpisah.",
                            "Let parameterized URLs get indexed independently as duplicate pages."
                          )}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* 3 Nuance Callouts */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="border border-slate-200 rounded-md p-3 bg-white">
                    <div className="font-semibold text-amber-700">
                      {tr("Nuansa Schema FAQPage", "FAQPage Schema Nuance")}
                    </div>
                    <p className="text-slate-600 mt-1 leading-relaxed">
                      {tr(
                        "Sejak akhir 2023 Google membatasi rich result FAQ hanya untuk situs pemerintah & kesehatan. Tetap boleh untuk pemahaman entitas/GEO, jangan berharap dropdown di SERP biasa.",
                        "Since late 2023 Google limits FAQ rich results to gov & health sites. Keep for entity/GEO context, not SERP dropdowns."
                      )}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-md p-3 bg-white">
                    <div className="font-semibold text-emerald-700">
                      {tr("Sinkronisasi Harga (SSOT)", "Price Sync (SSOT)")}
                    </div>
                    <p className="text-slate-600 mt-1 leading-relaxed">
                      {tr(
                        "Simpan harga/konstanta di 1 tempat saja (atribut data-config JSON atau sel <table> HTML) lalu biarkan JS membacanya. JS pun 100% reusable lintas bahasa.",
                        "Store rates in 1 place only (data-config JSON attribute or HTML <table>) read by JS. Keeps JS 100% reusable across languages."
                      )}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-md p-3 bg-white">
                    <div className="font-semibold text-sky-700">
                      {tr(
                        "Information Gain > Jumlah Kata",
                        "Information Gain > Word Count"
                      )}
                    </div>
                    <p className="text-slate-600 mt-1 leading-relaxed">
                      {tr(
                        "Jangan memaksa 800–1.500 kata jika topik sederhana. 500 kata tuntas berisi rumus, asumsi & studi kasus lebih kuat daripada 1.200 kata bertele-tele.",
                        "Don't force 800–1,500 words on simple topics. 500 sharp words with formulas, assumptions & cases beat 1,200 words of fluff."
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TECHNICAL CHECKLIST */}
      {subTab === "checklist" && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {tr(
                  "Checklist Teknis System Integrator & Core Web Vitals AdSense",
                  "System Integrator & AdSense Core Web Vitals Checklist"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "Iklan AdSense yang berat sering menjatuhkan peringkat SEO. Pastikan seluruh fondasi teknis ini terpenuhi.",
                  "Heavy AdSense tags can erode SEO rankings. Verify every technical foundation item below."
                )}
              </p>
            </div>
            <span className="text-sm font-mono font-semibold tabular-nums text-emerald-700">
              {checklistProgress}% {tr("Selesai", "Complete")}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {SYSTEM_INTEGRATOR_CHECKLIST.map((item) => {
              const checked = checkedChecklistIds.includes(item.id);
              const localized = isEn ? CHECKLIST_EN_MAP[item.id] ?? item : item;
              return (
                <label
                  key={item.id}
                  className="py-3.5 flex items-start gap-3.5 cursor-pointer hover:bg-slate-50/70 px-2 rounded transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{localized.category}</span>
                    </div>
                    <p
                      className={`text-sm font-medium mt-0.5 ${
                        checked
                          ? "line-through text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {localized.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {localized.impact}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <AiPromptBridgeBox
        toolLabel={
          subTab === "widget"
            ? tr("Generator Micro-Tool Blog", "Blog Micro-Tool Generator")
            : subTab === "checklist"
            ? tr("Checklist Teknis AdSense", "AdSense Tech Checklist")
            : tr("Monetisasi & CPC AdSense", "AdSense Monetization & CPC")
        }
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
