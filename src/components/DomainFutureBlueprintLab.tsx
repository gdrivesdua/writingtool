import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Globe,
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
  Check,
  Copy,
  FileText,
  Wrench,
  DollarSign,
  CheckSquare,
  Square,
  Loader2,
  Trash2,
  ExternalLink,
  FolderSearch,
  ChevronDown,
  ChevronUp,
  Compass,
  Calculator,
  Package,
  Quote,
} from "lucide-react";
import type { DomainStockItem } from "../data/domainStock";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";
import type {
  BlueprintArticleIdea,
  BlueprintMarketMode,
  DomainFutureBlueprint,
} from "../types/domainBlueprint";
import {
  buildDomainFuturePrompt,
  detectDomainTldMeta,
  formatBlueprintAsMarkdown,
  sanitizeDomainInput,
} from "../utils/domainBlueprintPrompt";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";

const STORAGE_BLUEPRINTS_KEY = "writing_tool_domain_blueprints_v1";
const STORAGE_CHECKS_KEY = "writing_tool_blueprint_checks_v1";

interface DomainFutureBlueprintLabProps {
  domains: DomainStockItem[];
  initialDomain?: string;
  initialNiche?: string;
  onGoToBrief: (topic: string, niche: string) => void;
  onGoToWidget: (idea: string, niche: string) => void;
  onGoToToolIdeas?: (domain?: string, topic?: string, title?: string) => void;
  onCheckAiRisk: (title: string, niche: string) => void;
  onOpenVaultForDomain?: (domain: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

function getVerdictDotClass(
  verdict: DomainFutureBlueprint["futureOutlookVerdict"]
): string {
  if (verdict === "Sangat Potensial") return "ai-dot-emerald";
  if (verdict === "Potensial dengan Pivot") return "ai-dot-amber";
  return "ai-dot-rose";
}

function getVerdictBadgeClass(
  verdict: DomainFutureBlueprint["futureOutlookVerdict"]
): string {
  if (verdict === "Sangat Potensial") return "ai-badge-emerald";
  if (verdict === "Potensial dengan Pivot") return "ai-badge-amber";
  return "ai-badge-rose";
}

export const DomainFutureBlueprintLab: React.FC<DomainFutureBlueprintLabProps> = ({
  domains,
  initialDomain = "",
  initialNiche = "",
  onGoToBrief,
  onGoToWidget,
  onGoToToolIdeas,
  onCheckAiRisk,
  onOpenVaultForDomain,
  activeSubNav,
  onSubNavChange,
}) => {
  const { isEn, tr } = useUiLanguage();

  const [domainInput, setDomainInput] = useState(initialDomain);
  const [marketOverride, setMarketOverride] =
    useState<BlueprintMarketMode>("auto");
  const [nicheHint, setNicheHint] = useState(initialNiche);
  const [extraContext, setExtraContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedOpening, setCopiedOpening] = useState(false);
  const [activeCluster, setActiveCluster] = useState<"A" | "B" | "C">("A");
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});

  const [savedBlueprints, setSavedBlueprints] = useState<
    DomainFutureBlueprint[]
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BLUEPRINTS_KEY);
      if (raw) return JSON.parse(raw) as DomainFutureBlueprint[];
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [activeBlueprint, setActiveBlueprint] =
    useState<DomainFutureBlueprint | null>(() => {
      try {
        const raw = localStorage.getItem(STORAGE_BLUEPRINTS_KEY);
        if (raw) {
          const list = JSON.parse(raw) as DomainFutureBlueprint[];
          if (initialDomain) {
            const match = list.find(
              (b) => b.domain === sanitizeDomainInput(initialDomain)
            );
            if (match) return match;
          }
          return list[0] ?? null;
        }
      } catch {
        // ignore storage errors
      }
      return null;
    });

  const [checkedMap, setCheckedMap] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CHECKS_KEY);
      if (raw) return JSON.parse(raw) as Record<string, string[]>;
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    if (initialDomain) {
      const clean = sanitizeDomainInput(initialDomain);
      setDomainInput(clean);
      const matched = savedBlueprints.find((b) => b.domain === clean);
      if (matched) {
        setActiveBlueprint(matched);
      }
    }
    if (initialNiche) {
      setNicheHint(initialNiche);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDomain, initialNiche]);

  useEffect(() => {
    if (!activeSubNav) return;
    const id = activeSubNav.id;
    onSubNavChange?.(id);
    if (id === "form") {
      requestAnimationFrame(() => {
        document
          .getElementById("blueprint-section-form")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (id === "s1" || id === "s3" || id === "s5" || id === "s6") {
      setCollapsedSections((prev) => ({ ...prev, [id]: false }));
      requestAnimationFrame(() => {
        document
          .getElementById(`blueprint-section-${id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [activeSubNav, onSubNavChange]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_BLUEPRINTS_KEY,
        JSON.stringify(savedBlueprints)
      );
    } catch {
      // ignore storage errors
    }
  }, [savedBlueprints]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKS_KEY, JSON.stringify(checkedMap));
    } catch {
      // ignore storage errors
    }
  }, [checkedMap]);

  const tldMeta = useMemo(
    () => detectDomainTldMeta(domainInput, isEn),
    [domainInput, isEn]
  );

  const matchedInventoryItem = useMemo(() => {
    if (!tldMeta.cleanDomain) return null;
    return domains.find((d) => d.domain === tldMeta.cleanDomain) ?? null;
  }, [domains, tldMeta.cleanDomain]);

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleChecklistItem = (domainKey: string, itemText: string) => {
    setCheckedMap((prev) => {
      const existing = prev[domainKey] ?? [];
      const next = existing.includes(itemText)
        ? existing.filter((x) => x !== itemText)
        : [...existing, itemText];
      return { ...prev, [domainKey]: next };
    });
  };

  const handleSelectInventoryDomain = (value: string) => {
    setDomainInput(value);
    const clean = sanitizeDomainInput(value);
    const found = domains.find((d) => d.domain === clean);
    if (found) {
      setNicheHint(`${found.niche} — ${found.suggestedConcept}`);
    }
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = sanitizeDomainInput(domainInput);
    if (!clean || !clean.includes(".")) {
      setErrorMsg(
        tr(
          "Masukkan nama domain yang valid (contoh: islands.web.id atau example.com).",
          "Enter a valid domain name (e.g., yoursite.com or example.org)."
        )
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const resp = await apiFetch("/api/domains/future-blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: clean,
          marketOverride,
          nicheHint:
            nicheHint.trim() ||
            (matchedInventoryItem
              ? `${matchedInventoryItem.niche} — ${matchedInventoryItem.suggestedConcept}`
              : ""),
          extraContext: extraContext.trim(),
          uiLanguage: isEn ? "en" : "id",
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data?.error ||
            tr(
              "Gagal menyusun cetak biru domain.",
              "Failed to generate domain blueprint."
            )
        );
      }

      const blueprint = data as DomainFutureBlueprint;
      setActiveBlueprint(blueprint);
      setActiveCluster("A");
      setCollapsedSections({});
      setSavedBlueprints((prev) => {
        const filtered = prev.filter((item) => item.domain !== blueprint.domain);
        return [blueprint, ...filtered].slice(0, 25);
      });
      addAiHistoryEntry({
        moduleId: "blueprint",
        subTab: "s1",
        toolLabelId: "Cetak Biru Domain",
        toolLabelEn: "Domain Blueprint",
        title: blueprint.domain,
        inputSummary: `Domain: ${clean} · Market: ${marketOverride} · Niche: ${nicheHint.trim() || "auto"}`,
        resultSummary: blueprint.futureOutlookSummary || blueprint.futureOutlookVerdict,
        metrics: [
          {
            label: tr("Prospek", "Outlook"),
            value: blueprint.futureOutlookVerdict,
          },
          {
            label: tr("Pasar", "Market"),
            value: blueprint.recommendedMarket,
          },
        ],
        rawData: blueprint,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Terjadi kesalahan koneksi.", "Connection error occurred.");
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSaved = (domain: string) => {
    setSavedBlueprints((prev) => prev.filter((item) => item.domain !== domain));
    if (activeBlueprint?.domain === domain) {
      setActiveBlueprint(null);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!activeBlueprint) return;
    try {
      await navigator.clipboard.writeText(
        formatBlueprintAsMarkdown(activeBlueprint)
      );
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyOpening = async () => {
    if (!activeBlueprint) return;
    try {
      await navigator.clipboard.writeText(
        activeBlueprint.section4AntiAiWriting2026.insiderOpeningExample
      );
      setCopiedOpening(true);
      setTimeout(() => setCopiedOpening(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const buildExternalPrompt = useCallback(() => {
    const targetDomain =
      sanitizeDomainInput(domainInput) || activeBlueprint?.domain || "";
    return buildDomainFuturePrompt(
      targetDomain,
      marketOverride,
      nicheHint,
      extraContext
    );
  }, [activeBlueprint?.domain, domainInput, extraContext, marketOverride, nicheHint]);

  const activeClusterItems: BlueprintArticleIdea[] = useMemo(() => {
    if (!activeBlueprint) return [];
    if (activeCluster === "A")
      return activeBlueprint.section3SafeOpportunities.clusterATransactional ?? [];
    if (activeCluster === "B")
      return activeBlueprint.section3SafeOpportunities.clusterBFieldExperience ?? [];
    return activeBlueprint.section3SafeOpportunities.clusterCCostAndModular ?? [];
  }, [activeBlueprint, activeCluster]);

  const totalSafeIdeas = useMemo(() => {
    if (!activeBlueprint) return 0;
    const s3 = activeBlueprint.section3SafeOpportunities;
    return (
      (s3.clusterATransactional?.length ?? 0) +
      (s3.clusterBFieldExperience?.length ?? 0) +
      (s3.clusterCCostAndModular?.length ?? 0)
    );
  }, [activeBlueprint]);

  const checkedItemsForActive = useMemo(() => {
    if (!activeBlueprint) return [];
    return checkedMap[activeBlueprint.domain] ?? [];
  }, [activeBlueprint, checkedMap]);

  const totalChecklistCount = useMemo(() => {
    if (!activeBlueprint) return 0;
    return (
      activeBlueprint.section6AdSenseReadiness.checklistGroups?.reduce(
        (acc, grp) => acc + (grp.items?.length ?? 0),
        0
      ) ?? 0
    );
  }, [activeBlueprint]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header Intro */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {tr(
                "Cetak Biru Masa Depan Domain (Era AI Overview 2026–2027)",
                "Domain Future Blueprint (AI Overview Era 2026–2027)"
              )}
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              {tr(
                "Analisis potensi masa depan domain dari sisi geotargeting ccTLD/gTLD, topik yang sudah dimakan AI Overview, 12–15 tambang klik High Intent, panduan penulisan E-E-A-T, monetisasi ganda (AdSense + afiliasi + produk digital), hingga checklist lolos AdSense.",
                "Analyze a domain's future across ccTLD/gTLD geotargeting, zero-click topics eaten by AI Overview, 12–15 High-Intent click magnets, 2026 E-E-A-T writing rules, dual monetization (AdSense + affiliate + digital products), and AdSense readiness."
              )}
            </p>
          </div>
          {savedBlueprints.length > 0 && (
            <div className="text-xs text-slate-600 tabular-nums shrink-0">
              {savedBlueprints.length}{" "}
              {tr("cetak biru tersimpan", "saved blueprint(s)")}
            </div>
          )}
        </div>
      </section>

      {/* Input Form */}
      <section
        id="blueprint-section-form"
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 scroll-mt-20"
      >
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 space-y-1.5">
              <label
                htmlFor="blueprint-domain-input"
                className="block text-xs font-semibold text-slate-700"
              >
                {tr("Nama Domain", "Domain Name")}
              </label>
              <input
                id="blueprint-domain-input"
                type="text"
                maxLength={253}
                list="inventory-domains-list"
                value={domainInput}
                onChange={(e) => handleSelectInventoryDomain(e.target.value)}
                placeholder={tr("islands.web.id", "example.com")}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
              />
              <datalist id="inventory-domains-list">
                {domains.map((d) => (
                  <option key={d.id} value={d.domain}>
                    {d.niche}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label
                htmlFor="blueprint-market-select"
                className="block text-xs font-semibold text-slate-700"
              >
                {tr("Target Pasar (Opsional)", "Target Market (Optional)")}
              </label>
              <select
                id="blueprint-market-select"
                value={marketOverride}
                onChange={(e) =>
                  setMarketOverride(e.target.value as BlueprintMarketMode)
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
              >
                <option value="auto">
                  {tr("Otomatis (TLD & Keyword)", "Auto (TLD & Keyword)")}
                </option>
                <option value="id">
                  {tr("Lokal Indonesia (ID)", "Indonesia Local (ID)")}
                </option>
                <option value="en">
                  {tr("Global / Tier-1 (EN)", "Global / Tier-1 (EN)")}
                </option>
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="blueprint-niche-input"
                className="block text-xs font-semibold text-slate-700"
              >
                {tr(
                  "Petunjuk Niche / Konsep (Opsional)",
                  "Niche / Concept Hint (Optional)"
                )}
              </label>
              <input
                id="blueprint-niche-input"
                type="text"
                maxLength={220}
                value={nicheHint}
                onChange={(e) => setNicheHint(e.target.value)}
                placeholder={tr(
                  "mis. Wisata pulau Indonesia & jadwal kapal",
                  "e.g., Indonesian island tourism & ferry schedules"
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-8 space-y-1.5">
              <label
                htmlFor="blueprint-extra-input"
                className="block text-xs font-semibold text-slate-700"
              >
                {tr(
                  "Catatan / Kendala Tambahan (Opsional)",
                  "Extra Notes / Constraints (Optional)"
                )}
              </label>
              <input
                id="blueprint-extra-input"
                type="text"
                maxLength={600}
                value={extraContext}
                onChange={(e) => setExtraContext(e.target.value)}
                placeholder={tr(
                  "mis. Situs masih baru, ingin fokus konten tanpa stok foto, target 3 bulan lolos AdSense...",
                  "e.g., Brand new domain, plan original field photos, targeting AdSense approval in 3 months..."
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
              />
            </div>

            <div className="md:col-span-4 flex items-center justify-end">
              <button
                type="submit"
                disabled={loading}
                className="btn-cta-accent w-full md:w-auto px-5 py-2.5 text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {tr("Meriset & Menyusun Blueprint...", "Researching & Building...")}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {tr("Analisis Masa Depan Domain", "Analyze Domain Future")}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Live TLD Geotargeting Hint */}
        {tldMeta.tld && (
          <div className="flex flex-wrap items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600">
            <Globe className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5 flex-1 min-w-0">
              <p className="font-semibold text-slate-800">
                <span className="font-mono">{tldMeta.cleanDomain}</span> —{" "}
                {tldMeta.label}
                {matchedInventoryItem && (
                  <span className="font-normal text-slate-500">
                    {" "}
                    · {tr("Terdata di Stok Domain", "In Domain Stock")} (
                    {matchedInventoryItem.niche})
                  </span>
                )}
              </p>
              <p className="leading-relaxed">{tldMeta.hint}</p>
            </div>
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
      </section>

      {/* Saved Blueprints History */}
      {savedBlueprints.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">
            {tr(
              "Arsip Cetak Biru Tersimpan (Klik untuk Muat Cepat)",
              "Saved Blueprints (Click to Reload)"
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {savedBlueprints.map((bp) => {
              const isSelected = activeBlueprint?.domain === bp.domain;
              return (
                <div
                  key={bp.domain}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBlueprint(bp);
                      setDomainInput(bp.domain);
                      setNicheHint(bp.nicheDetected);
                    }}
                    className="inline-flex items-center gap-1.5 font-mono font-medium"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${getVerdictDotClass(
                        bp.futureOutlookVerdict
                      )}`}
                      aria-hidden="true"
                    />
                    {bp.domain}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(bp.domain)}
                    title={tr("Hapus arsip", "Delete saved blueprint")}
                    className={`p-0.5 rounded hover:bg-black/10 ${
                      isSelected ? "text-slate-300 hover:text-white" : "text-slate-400 hover:text-rose-600"
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Blueprint 6-Section Output */}
      {activeBlueprint && (
        <div className="space-y-5">
          {/* Executive Summary Card */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-mono text-lg sm:text-xl font-bold text-slate-900">
                    {activeBlueprint.domain}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold ${getVerdictBadgeClass(
                      activeBlueprint.futureOutlookVerdict
                    )}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${getVerdictDotClass(
                        activeBlueprint.futureOutlookVerdict
                      )}`}
                      aria-hidden="true"
                    />
                    {isEn
                      ? activeBlueprint.futureOutlookVerdict === "Sangat Potensial"
                        ? "High Potential"
                        : activeBlueprint.futureOutlookVerdict ===
                          "Potensial dengan Pivot"
                        ? "Potential with Pivot"
                        : activeBlueprint.futureOutlookVerdict === "Berisiko Tinggi"
                        ? "High Risk"
                        : activeBlueprint.futureOutlookVerdict
                      : activeBlueprint.futureOutlookVerdict}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>
                    {tr("Target Pasar:", "Target Market:")}{" "}
                    <strong className="text-slate-900">
                      {activeBlueprint.recommendedMarket}
                    </strong>
                  </span>
                  <span>
                    {tr("Bahasa Konten:", "Content Language:")}{" "}
                    <strong className="text-slate-900">
                      {activeBlueprint.recommendedLanguage === "en"
                        ? "English (Natural Global)"
                        : "Bahasa Indonesia"}
                    </strong>
                  </span>
                  <span>
                    TLD:{" "}
                    <strong className="text-slate-900">
                      {activeBlueprint.tldType}
                    </strong>
                  </span>
                  <span className="font-mono text-slate-500">
                    {activeBlueprint.generatedAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed max-w-4xl">
                  {activeBlueprint.futureOutlookSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                >
                  {copiedMd ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedMd
                    ? tr("Markdown Disalin", "Markdown Copied")
                    : tr("Salin Markdown", "Copy Markdown")}
                </button>
                {onGoToToolIdeas && (
                  <button
                    type="button"
                    onClick={() =>
                      onGoToToolIdeas(
                        activeBlueprint.domain,
                        activeBlueprint.nicheDetected,
                        ""
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    {tr("Ide Micro-Tool", "Micro-Tool Ideas")}
                  </button>
                )}
                {onOpenVaultForDomain && (
                  <button
                    type="button"
                    onClick={() => onOpenVaultForDomain(activeBlueprint.domain)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                  >
                    <FolderSearch className="w-3.5 h-3.5" />
                    {tr("Brankas Riset AI", "AI Research Vault")}
                  </button>
                )}
              </div>
            </div>

            {/* Compact Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-slate-500">{tr("Pilar Topikal", "Topical Pillars")}</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {activeBlueprint.section1Geotargeting.topicalPillars?.length ?? 0}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-slate-500">{tr("Hindari (Zero-Click)", "Avoid (Zero-Click)")}</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {activeBlueprint.section2EatenByAi?.length ?? 0}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-slate-500">{tr("Judul Kebal AI", "AI-Safe Titles")}</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {totalSafeIdeas}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-slate-500">{tr("Progres AdSense", "AdSense Readiness")}</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {checkedItemsForActive.length} / {totalChecklistCount}
                </p>
              </div>
            </div>
          </section>

          {/* SECTION 1: Geotargeting & Topical Authority */}
          <section
            id="blueprint-section-s1"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <button
              type="button"
              onClick={() => toggleSection("s1")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-slate-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {tr(
                    "1. Analisis Cepat Potensi Domain & Geotargeting",
                    "1. Domain Potential & Geotargeting Analysis"
                  )}
                </h3>
              </div>
              {collapsedSections.s1 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s1 && (
              <div className="px-5 pb-5 pt-1 space-y-4 border-t border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                    <p className="text-xs font-semibold text-slate-900">
                      {tr(
                        "Evaluasi Nama & Ekstensi",
                        "Name & TLD Evaluation"
                      )}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {activeBlueprint.section1Geotargeting.nameAndExtensionEvaluation}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                    <p className="text-xs font-semibold text-slate-900">
                      {tr(
                        "Target Audiens & Bahasa Terbaik",
                        "Best Target Audience & Language"
                      )}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {activeBlueprint.section1Geotargeting.targetAudienceAndLanguage}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    {tr(
                      "Pilar Otoritas Topikal (Content Pillars)",
                      "Topical Authority Pillars"
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeBlueprint.section1Geotargeting.topicalPillars.map(
                      (pillar, idx) => (
                        <div
                          key={idx}
                          className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5"
                        >
                          <p className="text-sm font-semibold text-slate-900">
                            {idx + 1}. {pillar.name}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {pillar.focus}
                          </p>
                          {pillar.exampleAngles?.length > 0 && (
                            <p className="text-xs text-slate-500 pt-1">
                              <strong className="text-slate-700">
                                {tr("Contoh sudut:", "Example angles:")}
                              </strong>{" "}
                              {pillar.exampleAngles.join(" · ")}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 2: Eaten by AI Overview */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("s2")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {tr(
                    "2. Yang SUDAH Dimakan AI Overview (Wajib Dihindari)",
                    "2. Already Absorbed by AI Overviews (Avoid)"
                  )}
                </h3>
              </div>
              {collapsedSections.s2 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s2 && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 pr-4 font-semibold">
                          {tr("Topik / Kata Kunci", "Topic / Keyword")}
                        </th>
                        <th className="py-2 pr-4 font-semibold whitespace-nowrap">
                          {tr("Kategori", "Category")}
                        </th>
                        <th className="py-2 font-semibold">
                          {tr("Alasan Zero-Click", "Why Zero-Click")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeBlueprint.section2EatenByAi.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-3 pr-4 font-medium text-slate-900 align-top">
                            {row.topicOrKeyword}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 align-top whitespace-nowrap">
                            {row.category}
                          </td>
                          <td className="py-3 text-slate-600 leading-relaxed align-top">
                            {row.whyZeroClick}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 3: Safe High-Intent Opportunities (Clusters A, B, C) */}
          <section
            id="blueprint-section-s3"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <button
              type="button"
              onClick={() => toggleSection("s3")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {tr(
                    `3. Yang BELUM Bisa Digantikan AI Overview (${totalSafeIdeas} Judul Tambang Klik & Afiliasi)`,
                    `3. AI-Overview-Resistant Opportunities (${totalSafeIdeas} Click & Affiliate Titles)`
                  )}
                </h3>
              </div>
              {collapsedSections.s3 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s3 && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        id: "A" as const,
                        label: `${tr(
                          "A. Transaksi, Jadwal & Aksi",
                          "A. Transactional, Schedules & Action"
                        )} (${
                          activeBlueprint.section3SafeOpportunities
                            .clusterATransactional?.length ?? 0
                        })`,
                      },
                      {
                        id: "B" as const,
                        label: `${tr(
                          "B. Pengalaman Lapangan & Risiko",
                          "B. Field Experience & Risk Notes"
                        )} (${
                          activeBlueprint.section3SafeOpportunities
                            .clusterBFieldExperience?.length ?? 0
                        })`,
                      },
                      {
                        id: "C" as const,
                        label: `${tr(
                          "C. Kalkulasi Biaya & Modular",
                          "C. Cost Calculators & Modular"
                        )} (${
                          activeBlueprint.section3SafeOpportunities
                            .clusterCCostAndModular?.length ?? 0
                        })`,
                      },
                    ]
                  ).map((tab) => {
                    const active = activeCluster === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveCluster(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                          active
                            ? "btn-cta-accent border-transparent"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {activeClusterItems.map((idea, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-slate-900 leading-snug">
                            {idx + 1}. {idea.title}
                          </h4>
                          <p className="text-xs text-slate-500">
                            Keyword:{" "}
                            <span className="font-medium text-slate-700">
                              {idea.targetKeyword}
                            </span>{" "}
                            · Intent:{" "}
                            <span className="font-medium text-slate-700">
                              {idea.intentType}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onGoToBrief(
                                idea.title,
                                activeBlueprint.nicheDetected
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded transition-colors"
                          >
                            <FileText className="w-3 h-3" />
                            {tr("Buat Brief", "Brief")}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onCheckAiRisk(
                                idea.title,
                                activeBlueprint.nicheDetected
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded transition-colors"
                          >
                            <ShieldAlert className="w-3 h-3" />
                            {tr("Uji AI", "AI Check")}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong className="text-emerald-700">
                          {tr("Mengapa AI gagal:", "Why AI fails:")}
                        </strong>{" "}
                        {idea.whyAiFails}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SECTION 4: Anti-AI Overview Writing Playbook 2026 */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection("s4")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {isEn ? (
                    <>
                      4. Anti-AI Overview Writing Playbook for{" "}
                      <span className="font-mono">{activeBlueprint.domain}</span>{" "}
                      (2026 Strategy)
                    </>
                  ) : (
                    <>
                      4. Cara Menulis di{" "}
                      <span className="font-mono">{activeBlueprint.domain}</span>{" "}
                      Agar &ldquo;Kebal&rdquo; AI Overview (Strategi 2026)
                    </>
                  )}
                </h3>
              </div>
              {collapsedSections.s4 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s4 && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {tr(
                        'Sematkan "Bukti Lokal" yang Tidak Dimiliki AI',
                        'Embed First-Hand "Local Proof" AI Cannot Invent'
                      )}
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-4 leading-relaxed">
                      {activeBlueprint.section4AntiAiWriting2026.localProofDetails.map(
                        (item, idx) => (
                          <li key={idx}>{item}</li>
                        )
                      )}
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {tr(
                        "Widget / Konversi di Atas Lipatan (Above the Fold)",
                        "Above-the-Fold Widgets & Conversion Blocks"
                      )}
                    </p>
                    <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                      {activeBlueprint.section4AntiAiWriting2026.aboveTheFoldWidgets.map(
                        (widget, idx) => (
                          <li
                            key={idx}
                            className="flex items-start justify-between gap-2"
                          >
                            <span className="leading-relaxed">• {widget}</span>
                            <button
                              type="button"
                              onClick={() =>
                                onGoToWidget(
                                  widget,
                                  activeBlueprint.nicheDetected
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded shrink-0"
                            >
                              <Wrench className="w-3 h-3" />
                              {tr("Buat", "Build")}
                            </button>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-slate-500" />
                      {tr(
                        "Contoh Kalimat Pembuka (Insider / Practitioner POV)",
                        "Sample Opening Hook (Insider / Practitioner POV)"
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyOpening}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded"
                    >
                      {copiedOpening ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedOpening ? tr("Disalin", "Copied") : tr("Salin", "Copy")}
                    </button>
                  </div>
                  <blockquote className="text-sm italic text-slate-900 leading-relaxed pl-3 border-l-2 border-orange-500">
                    &ldquo;
                    {activeBlueprint.section4AntiAiWriting2026.insiderOpeningExample}
                    &rdquo;
                  </blockquote>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeBlueprint.section4AntiAiWriting2026.insiderStyleNotes}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 5: Dual Monetization */}
          <section
            id="blueprint-section-s5"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <button
              type="button"
              onClick={() => toggleSection("s5")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {tr(
                    "5. Strategi Monetisasi Ganda (AdSense + Afiliasi + Produk Digital)",
                    "5. Dual Monetization Strategy (AdSense + Affiliates + Digital Products)"
                  )}
                </h3>
              </div>
              {collapsedSections.s5 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s5 && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">
                    {tr("Program Afiliasi Spesifik", "Targeted Affiliate Programs")}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeBlueprint.section5DualMonetization.affiliates.map(
                      (aff, idx) => (
                        <div
                          key={idx}
                          className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {aff.platform}
                            </p>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 shrink-0">
                              {aff.scope}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-emerald-700">
                            {aff.commissionNote}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {aff.whyRelevant}
                          </p>
                          <p className="text-xs text-slate-500 pt-1 border-t border-slate-200/70">
                            <strong className="text-slate-700">
                              {tr("Penempatan:", "Placement:")}
                            </strong>{" "}
                            {aff.articlePlacement}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {activeBlueprint.section5DualMonetization.digitalProducts?.length >
                  0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-slate-500" />
                      {tr(
                        "Ide Produk Digital Mandiri ($5–$19 / Rp 25.000–Rp 99.000)",
                        "Self-Contained Digital Products ($5–$19)"
                      )}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeBlueprint.section5DualMonetization.digitalProducts.map(
                        (prod, idx) => (
                          <div
                            key={idx}
                            className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900">
                                {prod.name}
                              </p>
                              <span className="text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                                {prod.priceRange}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">
                              Format: {prod.format}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {prod.buyerTrigger}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* SECTION 6: AdSense Readiness Checklist */}
          <section
            id="blueprint-section-s6"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <button
              type="button"
              onClick={() => toggleSection("s6")}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 text-slate-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {tr(
                    "6. Checklist Standar Kualitas & Persiapan Lolos Google AdSense",
                    "6. Quality Standards & Google AdSense Approval Checklist"
                  )}
                  <span className="ml-2 text-xs font-normal text-slate-500 tabular-nums">
                    ({checkedItemsForActive.length}/{totalChecklistCount})
                  </span>
                </h3>
              </div>
              {collapsedSections.s6 ? (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            {!collapsedSections.s6 && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                    <p className="font-semibold text-slate-900">
                      {tr("Halaman Wajib AdSense", "Mandatory AdSense Pages")}
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      {activeBlueprint.section6AdSenseReadiness.mandatoryPagesNote}
                    </p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                    <p className="font-semibold text-slate-900">
                      {tr("Target Tayang Awal", "Initial Publish Target")}
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      {activeBlueprint.section6AdSenseReadiness.initialArticleTargetNote}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {activeBlueprint.section6AdSenseReadiness.checklistGroups.map(
                    (grp, gIdx) => (
                      <div key={gIdx} className="space-y-2">
                        <p className="text-xs font-bold text-slate-800">
                          {grp.groupTitle}
                        </p>
                        <div className="space-y-1.5">
                          {grp.items.map((itemText, iIdx) => {
                            const checked =
                              checkedItemsForActive.includes(itemText);
                            return (
                              <button
                                key={iIdx}
                                type="button"
                                onClick={() =>
                                  handleToggleChecklistItem(
                                    activeBlueprint.domain,
                                    itemText
                                  )
                                }
                                className={`w-full flex items-start gap-2.5 p-2.5 rounded-md border text-left text-xs sm:text-sm transition-colors ${
                                  checked
                                    ? "bg-emerald-50/60 border-emerald-200 text-slate-500 line-through"
                                    : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                                }`}
                              >
                                {checked ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                )}
                                <span className="leading-relaxed">{itemText}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Grounded Sources */}
          {activeBlueprint.sources && activeBlueprint.sources.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                {tr(
                  "Sumber Referensi Riset Web (Google Search Grounding)",
                  "Web Research Sources (Google Search Grounding)"
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                {activeBlueprint.sources.slice(0, 8).map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 text-slate-700 max-w-xs truncate"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{src.title || src.url}</span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Empty State when no blueprint generated yet */}
      {!activeBlueprint && !loading && (
        <section className="bg-white border border-dashed border-slate-300 rounded-lg p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            {tr(
              "Masukkan nama domain di atas untuk menyusun cetak biru 6 bagian.",
              "Enter a domain name above to generate a 6-section blueprint."
            )}
          </p>
          <p className="text-xs text-slate-500 max-w-xl mx-auto leading-relaxed">
            {tr(
              "Anda juga dapat langsung memakai kotak Prompt AI di bawah ini jika ingin menempelkan kerangka prompt persis ke ChatGPT, Claude, Grok, atau Perplexity.",
              "You can also use the AI Prompt Bridge below to copy the exact 6-section strategist prompt to ChatGPT, Claude, Grok, or Perplexity."
            )}
          </p>
        </section>
      )}

      {/* External AI Prompt Bridge (exact 6-section prompt template) */}
      <AiPromptBridgeBox
        toolLabel={
          isEn
            ? "Domain Future & Anti-AI Overview Blueprint"
            : "Cetak Biru Masa Depan Domain & Anti-AI Overview"
        }
        buildPrompt={buildExternalPrompt}
      />
    </div>
  );
};
