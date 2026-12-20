import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Globe,
  Lock,
  Search,
  Sparkles,
  Unlock,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import type { SeoModuleId } from "../seo/pageMeta";
import {
  HOW_TO_GUIDES,
  QUICK_WORKFLOW_PATHS,
  type HowToAccessMode,
  type HowToCategory,
  type HowToEngineType,
  type HowToPageGuide,
} from "../data/howToGuideData";
import { ToolTheorySection } from "./ToolTheorySection";

export interface HowToPageProps {
  onOpenTarget: (moduleId: SeoModuleId, subId?: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

type CategoryFilter = "all" | HowToCategory;
type AccessFilter = "all" | HowToAccessMode;

export const HowToPage: React.FC<HowToPageProps> = ({
  onOpenTarget,
  activeSubNav,
  onSubNavChange,
}) => {
  const { isEn, tr } = useUiLanguage();
  const pick = (t: { id: string; en: string }) => (isEn ? t.en : t.id);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(HOW_TO_GUIDES.map((g, idx) => [g.id, idx < 3]))
  );

  useEffect(() => {
    if (!activeSubNav) return;
    const valid: CategoryFilter[] = [
      "all",
      "content",
      "trends",
      "domain",
      "reference",
    ];
    if (valid.includes(activeSubNav.id as CategoryFilter)) {
      setCategoryFilter(activeSubNav.id as CategoryFilter);
    }
  }, [activeSubNav]);

  useEffect(() => {
    onSubNavChange?.(categoryFilter);
  }, [categoryFilter, onSubNavChange]);

  const filteredGuides = useMemo<HowToPageGuide[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return HOW_TO_GUIDES.filter((g) => {
      if (categoryFilter !== "all" && g.category !== categoryFilter) {
        return false;
      }
      if (accessFilter !== "all" && g.access !== accessFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        g.step,
        g.path,
        pick(g.name),
        pick(g.summary),
        pick(g.whenToUse),
        pick(g.exampleCase.scenario),
        pick(g.exampleCase.input),
        pick(g.exampleCase.result),
        ...(isEn ? g.howToSteps.en : g.howToSteps.id),
        ...(isEn ? g.canDo.en : g.canDo.id),
        ...(isEn ? g.cannotDo.en : g.cannotDo.id),
        ...g.features.flatMap((f) => [pick(f.label), pick(f.description)]),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryFilter, accessFilter, searchQuery, isEn]);

  const totalFeaturesCount = useMemo(
    () => HOW_TO_GUIDES.reduce((sum, g) => sum + g.features.length, 0),
    []
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllVisible = () => {
    setExpandedIds((prev) => {
      const next = { ...prev };
      filteredGuides.forEach((g) => {
        next[g.id] = true;
      });
      return next;
    });
  };

  const collapseAllVisible = () => {
    setExpandedIds((prev) => {
      const next = { ...prev };
      filteredGuides.forEach((g) => {
        next[g.id] = false;
      });
      return next;
    });
  };

  const allVisibleExpanded =
    filteredGuides.length > 0 &&
    filteredGuides.every((g) => Boolean(expandedIds[g.id]));

  const renderEngineBadge = (engine: HowToEngineType) => {
    if (engine === "local") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
          <Wrench className="w-3 h-3" />
          {tr("Lokal / Tanpa Kuota AI", "Local / Zero AI Quota")}
        </span>
      );
    }
    if (engine === "gemini") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-indigo-50 text-indigo-700 border-indigo-200">
          <Sparkles className="w-3 h-3" />
          {tr("Gemini AI + Grounding", "Gemini AI + Grounding")}
        </span>
      );
    }
    if (engine === "live-data") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-sky-50 text-sky-700 border-sky-200">
          <Globe className="w-3 h-3" />
          {tr("Live RDAP / DoH / AI", "Live RDAP / DoH / AI")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-emerald-50 text-emerald-700 border-emerald-200">
        <Sparkles className="w-3 h-3" />
        {tr("Hybrid (Lokal + Live + AI)", "Hybrid (Local + Live + AI)")}
      </span>
    );
  };

  const renderAccessBadge = (access: HowToAccessMode) =>
    access === "google-login" ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border bg-amber-50 text-amber-800 border-amber-200">
        <Lock className="w-3 h-3" />
        {tr("Wajib Login Google", "Google Login Required")}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
        <Unlock className="w-3 h-3" />
        {tr("Tanpa Login", "No Login")}
      </span>
    );

  const categoryTabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: "all", label: tr(`Semua (${HOW_TO_GUIDES.length})`, `All (${HOW_TO_GUIDES.length})`) },
    { id: "content", label: tr("Artikel & Micro-Tool", "Content & Micro-Tools") },
    { id: "trends", label: tr("Tren & Monetisasi", "Trends & Monetization") },
    { id: "domain", label: tr("Domain & AI Vault", "Domains & AI Vault") },
    { id: "reference", label: tr("Panduan & Referensi", "Guides & Reference") },
  ];

  const categoryLabel = (cat: HowToCategory) => {
    switch (cat) {
      case "content":
        return tr("Artikel & Tool", "Content & Tools");
      case "trends":
        return tr("Tren & AdSense", "Trends & AdSense");
      case "domain":
        return tr("Domain Ops", "Domain Ops");
      case "reference":
        return tr("Referensi", "Reference");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {tr(
                "Buku Panduan Interaktif FIGXO",
                "FIGXO Interactive Playbook"
              )}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {tr(
                "Panduan How To: Cara Pakai Setiap Halaman & Fitur",
                "How To Guide: Every Page, Feature & Boundary"
              )}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {tr(
                "Pelajari langkah penggunaan, contoh kasus nyata, apa yang bisa dan tidak bisa dilakukan setiap fitur, lalu klik tombol untuk melompat langsung ke halaman atau sub-tab terkait.",
                "Step-by-step instructions, real case examples, honest can-do vs cannot-do limits, and direct deep-links into every FIGXO page and sub-tab."
              )}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-center">
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {HOW_TO_GUIDES.length}
              </div>
              <div className="text-[11px] text-slate-500">
                {tr("Halaman Utama", "Main Pages")}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-center">
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {totalFeaturesCount}
              </div>
              <div className="text-[11px] text-slate-500">
                {tr("Link Fitur", "Feature Links")}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-center">
              <div className="text-lg font-bold text-emerald-700 tabular-nums">
                15 / 1
              </div>
              <div className="text-[11px] text-slate-500">
                {tr("Bebas / Login", "Open / Login")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Workflows */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {tr("3 Alur Kerja Cepat (Urutan Pakai)", "3 Quick Recommended Workflows")}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr(
              "Klik langkah mana saja untuk langsung membuka halamannya.",
              "Click any step to jump straight to that tool."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {QUICK_WORKFLOW_PATHS.map((flow) => (
            <div
              key={flow.id}
              className="border border-slate-200 rounded-md bg-slate-50/70 p-3.5 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {pick(flow.title)}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {pick(flow.description)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {flow.steps.map((s, idx) => (
                  <React.Fragment key={`${flow.id}-${s.moduleId}-${s.subId || ""}`}>
                    <button
                      type="button"
                      onClick={() => onOpenTarget(s.moduleId, s.subId)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white hover:bg-slate-900 hover:text-white text-slate-800 border border-slate-200 rounded transition-colors cursor-pointer"
                    >
                      <span>{idx + 1}. {pick(s.label)}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </button>
                    {idx < flow.steps.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Search & Filters */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                "Cari halaman, fitur, contoh kasus, atau kata kunci (mis. RDAP, SSL, CSV, sitemap, RPM, Gmail)...",
                "Search pages, features, examples, or keywords (e.g. RDAP, SSL, CSV, sitemap, RPM, Gmail)..."
              )}
              className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={tr("Bersihkan pencarian", "Clear search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value as AccessFilter)}
              aria-label={tr("Filter status login", "Filter login requirement")}
              className="px-2.5 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-slate-400"
            >
              <option value="all">{tr("Akses: Semua", "Access: All")}</option>
              <option value="no-login">{tr("Tanpa Login (15)", "No Login (15)")}</option>
              <option value="google-login">{tr("Wajib Login Google (1)", "Google Login (1)")}</option>
            </select>

            <button
              type="button"
              onClick={allVisibleExpanded ? collapseAllVisible : expandAllVisible}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-md transition-colors cursor-pointer"
            >
              {allVisibleExpanded ? (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5" />
                  {tr("Tutup Semua", "Collapse All")}
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  {tr("Buka Semua", "Expand All")}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {categoryTabs.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <span className="ml-auto text-[11px] text-slate-500">
            {tr(
              `Menampilkan ${filteredGuides.length} dari ${HOW_TO_GUIDES.length} halaman`,
              `Showing ${filteredGuides.length} of ${HOW_TO_GUIDES.length} pages`
            )}
          </span>
        </div>
      </section>

      {/* Quick Index Chips */}
      <div className="flex flex-wrap gap-1.5">
        {filteredGuides.map((g) => (
          <a
            key={`jump-${g.id}`}
            href={`#guide-${g.id}`}
            onClick={() =>
              setExpandedIds((prev) => ({ ...prev, [g.id]: true }))
            }
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded hover:border-slate-400 text-slate-700 transition-colors"
          >
            <span className="text-slate-400 font-mono">{g.step}</span>
            <span className="truncate max-w-[180px]">{pick(g.name)}</span>
          </a>
        ))}
      </div>

      {/* Guide Cards */}
      {filteredGuides.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            {tr(
              "Tidak ada panduan yang cocok dengan pencarian Anda.",
              "No guide matched your current search or filter."
            )}
          </p>
          <p className="text-xs text-slate-500">
            {tr(
              "Coba kata kunci lain atau tekan tombol reset filter di bawah.",
              "Try another keyword or reset the filters below."
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setCategoryFilter("all");
              setAccessFilter("all");
            }}
            className="mt-2 inline-flex items-center px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            {tr("Reset Filter", "Reset Filters")}
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {filteredGuides.map((guide) => {
            const isExpanded = Boolean(expandedIds[guide.id]);
            const steps = isEn ? guide.howToSteps.en : guide.howToSteps.id;
            const canList = isEn ? guide.canDo.en : guide.canDo.id;
            const cannotList = isEn ? guide.cannotDo.en : guide.cannotDo.id;

            return (
              <section
                key={guide.id}
                id={`guide-${guide.id}`}
                className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden scroll-mt-20"
              >
                {/* Card Header */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-slate-50/60 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(guide.id)}
                    aria-expanded={isExpanded}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <span className="mt-0.5 w-7 h-7 rounded bg-slate-900 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                      {guide.step}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:underline">
                          {pick(guide.name)}
                        </h2>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700">
                          {guide.path}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {pick(guide.summary)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {renderAccessBadge(guide.access)}
                        {renderEngineBadge(guide.engine)}
                        <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded border bg-white text-slate-600 border-slate-200">
                          {categoryLabel(guide.category)}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 pl-10 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => onOpenTarget(guide.moduleId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{tr("Buka Halaman", "Open Page")}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExpanded(guide.id)}
                      aria-label={
                        isExpanded
                          ? tr("Sembunyikan detail", "Hide details")
                          : tr("Tampilkan detail", "Show details")
                      }
                      className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Body */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 space-y-5">
                    {/* When to use + Steps */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-4 space-y-3">
                        <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                            {tr("Kapan Dipakai", "When to Use")}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {pick(guide.whenToUse)}
                          </p>
                        </div>

                        {/* Direct Feature Links */}
                        <div className="space-y-2">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            {tr(
                              `Link Langsung Fitur (${guide.features.length})`,
                              `Direct Feature Links (${guide.features.length})`
                            )}
                          </h3>
                          <div className="space-y-1.5">
                            {guide.features.map((feat) => (
                              <button
                                key={`${guide.id}-${feat.moduleId}-${feat.subId || "root"}`}
                                type="button"
                                onClick={() =>
                                  onOpenTarget(feat.moduleId, feat.subId)
                                }
                                className="w-full text-left p-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer group"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-900 group-hover:underline">
                                    {pick(feat.label)}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 shrink-0" />
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                  {pick(feat.description)}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-8 space-y-4">
                        {/* Step by step */}
                        <div className="p-4 rounded-md border border-slate-200 bg-white">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                            {tr("Cara Menggunakan (Langkah Demi Langkah)", "How to Use (Step-by-Step)")}
                          </h3>
                          <ol className="space-y-2">
                            {steps.map((stepText, idx) => (
                              <li
                                key={`${guide.id}-step-${idx}`}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                              >
                                <span className="mt-0.5 w-5 h-5 rounded-full bg-slate-100 border border-slate-300 text-[11px] font-semibold text-slate-700 flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span>{stepText}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        {/* Example Case */}
                        <div className="p-4 rounded-md border border-sky-200 bg-sky-50/50 space-y-2">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-800">
                            {tr("Contoh Kasus Nyata", "Real Case Example")}
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                            <div className="bg-white/90 border border-sky-100 rounded p-2.5">
                              <div className="font-semibold text-sky-900 mb-1">
                                {tr("Skenario", "Scenario")}
                              </div>
                              <p className="text-slate-700 leading-relaxed">
                                {pick(guide.exampleCase.scenario)}
                              </p>
                            </div>
                            <div className="bg-white/90 border border-sky-100 rounded p-2.5">
                              <div className="font-semibold text-sky-900 mb-1">
                                {tr("Input", "Input")}
                              </div>
                              <p className="text-slate-700 leading-relaxed">
                                {pick(guide.exampleCase.input)}
                              </p>
                            </div>
                            <div className="bg-white/90 border border-sky-100 rounded p-2.5">
                              <div className="font-semibold text-sky-900 mb-1">
                                {tr("Hasil yang Didapat", "Expected Output")}
                              </div>
                              <p className="text-slate-700 leading-relaxed">
                                {pick(guide.exampleCase.result)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Can Do / Cannot Do */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          <div className="p-3.5 rounded-md border border-emerald-200 bg-emerald-50/40 space-y-2">
                            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              {tr("Yang Bisa Dilakukan", "What It Can Do")}
                            </h3>
                            <ul className="space-y-1.5">
                              {canList.map((item, idx) => (
                                <li
                                  key={`${guide.id}-can-${idx}`}
                                  className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                                >
                                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="p-3.5 rounded-md border border-rose-200 bg-rose-50/40 space-y-2">
                            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-900">
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              {tr(
                                "Yang Tidak Bisa Dilakukan / Batasan",
                                "What It Cannot Do / Limits"
                              )}
                            </h3>
                            <ul className="space-y-1.5">
                              {cannotList.map((item, idx) => (
                                <li
                                  key={`${guide.id}-cannot-${idx}`}
                                  className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                                >
                                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ToolTheorySection moduleId="howto" />
    </div>
  );
};
