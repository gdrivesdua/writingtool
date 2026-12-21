import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Download,
  RotateCcw,
  Trash2,
  FileText,
  Wrench,
  ShieldAlert,
  Copy,
  Check,
  Globe,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  RefreshCw,
  ExternalLink,
  Bot,
  Activity,
  ListChecks,
  Sparkles,
  Upload,
  FolderSearch,
  Rocket,
  X,
} from "lucide-react";
import {
  classifyDomainEntry,
  INITIAL_DOMAIN_STOCK,
  localizeDomainStockItem,
  parseDomainStockInput,
  type AiResilienceLevel,
  type DomainNicheCluster,
  type DomainStockItem,
  type DomainStockStatus,
  type RiskLevel,
} from "../data/domainStock";
import type {
  DomainProgressEvaluation,
  DomainWebmasterState,
  FootprintAuditSnapshot,
  GscDomainMetrics,
  ProgressCheckpointLevel,
  SerpGroundingResult,
  SerpHealthInput,
} from "../types/webmaster";
import {
  buildCloudflareD1ExportPayload,
  buildGoogleSearchUrls,
  CHECKPOINT_META,
  deriveDefaultKeywordFromDomain,
  evaluateDomainProgress,
  isGroundingCacheFresh,
} from "../utils/webmasterTracker";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { GscImportModal } from "./GscImportModal";
import { SerpCheckModal } from "./SerpCheckModal";
import { useUiLanguage } from "../i18n/UiLanguageContext";

interface DomainStockPageProps {
  domains: DomainStockItem[];
  onSetDomains: React.Dispatch<React.SetStateAction<DomainStockItem[]>>;
  trackerByDomain: Record<string, DomainWebmasterState>;
  auditingFootprintDomain: string | null;
  groundingLoadingDomain: string | null;
  onRunFootprintAudit: (
    domain: string
  ) => Promise<FootprintAuditSnapshot | null>;
  onRunSerpGrounding: (
    item: DomainStockItem,
    mainKeyword?: string,
    forceRefresh?: boolean
  ) => Promise<SerpGroundingResult | null>;
  onApplyGscMetrics: (
    entries: Array<{ domain: string; metrics: GscDomainMetrics }>
  ) => void;
  onSaveSerp: (
    domain: string,
    serp: SerpHealthInput,
    manualLevelOverride: ProgressCheckpointLevel | null
  ) => void;
  onOpenDailyForDomain: (domain: string) => void;
  onOpenVaultForDomain?: (domain: string) => void;
  onOpenBlueprintForDomain?: (domain: string, niche?: string) => void;
  onGoToBrief: (topic: string, niche: string) => void;
  onGoToWidget: (idea: string, niche: string) => void;
  onGoToToolIdeas?: (domain?: string, topic?: string, title?: string) => void;
  onCheckAiRisk: (title: string, niche: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

const STATUS_META: Record<
  DomainStockStatus,
  { label: string; className: string }
> = {
  priority: { label: "Prioritas Garap", className: "text-emerald-700 font-semibold" },
  available: { label: "Tersedia (Siap)", className: "text-slate-700 font-medium" },
  "in-use": { label: "Sudah Dipakai", className: "text-slate-500 font-medium" },
  "risk-skip": { label: "Waspada / Skip", className: "text-red-700 font-medium" },
};

const NICHE_OPTIONS: Array<"all" | DomainNicheCluster> = [
  "all",
  "Micro-Tools & Utilitas",
  "Keuangan & Asuransi",
  "AI & Karier Kerja",
  "Teknologi, Hosting & Web",
  "Pendidikan & Tryout",
  "Kesehatan & Medis",
  "Gaya Hidup, Bisnis & Umum",
];

type SortMode =
  | "expiry-asc"
  | "urgency-desc"
  | "level-desc"
  | "ai-desc"
  | "ai-asc"
  | "growth-desc"
  | "approval-desc"
  | "speed-desc"
  | "age-desc"
  | "alpha-asc";

type ExpiryAndHistoryFilter =
  | "all"
  | "expiring-60"
  | "expiring-120"
  | "aged-365"
  | "dropped-archive";

type RiskFilterMode =
  | "all"
  | "demonetization-high"
  | "deindex-high"
  | "legal-high"
  | "clean-only";

type AiResilienceFilterMode = "all" | "high" | "medium" | "low";

type TrackerFilterMode =
  | "all"
  | "L0"
  | "L1"
  | "L2-3"
  | "L4-5"
  | "stale"
  | "do-not-renew";

const NICHE_EN_MAP: Record<DomainNicheCluster, string> = {
  "Micro-Tools & Utilitas": "Micro-Tools & Utilities",
  "Keuangan & Asuransi": "Finance & Insurance",
  "AI & Karier Kerja": "AI & Careers",
  "Teknologi, Hosting & Web": "Tech, Hosting & Web",
  "Pendidikan & Tryout": "Education & Exam Prep",
  "Kesehatan & Medis": "Health & Medical",
  "Gaya Hidup, Bisnis & Umum": "Lifestyle, Business & General",
};

const RISK_EN_MAP: Record<RiskLevel, string> = {
  Rendah: "Low",
  Sedang: "Medium",
  Tinggi: "High",
};

const AI_RESILIENCE_EN_MAP: Record<AiResilienceLevel, string> = {
  "Kebal / Tinggi": "Resilient / High",
  "Sedang (Perlu Pivot)": "Moderate (Needs Pivot)",
  "Rentan / Tergerus AI": "Vulnerable / Eroded by AI",
};

const STATUS_EN_MAP: Record<DomainStockStatus, string> = {
  priority: "Priority Build",
  available: "Available (Ready)",
  "in-use": "In Use",
  "risk-skip": "Caution / Skip",
};

const VERDICT_EN_MAP: Record<string, string> = {
  "Jangan Perpanjang": "Do Not Renew",
  "Prioritas Garap / Perpanjang": "Priority Build / Renew",
  "Evaluasi / Abaikan": "Evaluate / Skip",
  "Garap Bertahap": "Incremental Build",
};

const SERP_STATUS_EN_MAP: Record<string, string> = {
  "Belum Dicek SERP": "SERP Not Checked",
  "Terkendala Indeks (Bottleneck)": "Index Bottleneck",
  "Sinyal Momentum": "Momentum Signal",
  "Risiko AI Overview": "AI Overview Risk",
  "Sehat & Siap Skala": "Healthy & Ready to Scale",
};

const CONFIDENCE_EN_MAP: Record<string, string> = {
  "Belum Dicek": "Unchecked",
  "Hibrida (GSC + 1-Klik)": "Hybrid (GSC + 1-Click)",
  "Akurat (Impor GSC)": "Verified (GSC Import)",
  "Cek Manual 1-Klik": "Manual 1-Click Check",
  "Estimasi Grounding (Non-Eksak)": "Grounding Estimate (Non-Exact)",
};

const LEVEL_EN_MAP: Record<string, string> = {
  "L0 Parkir": "L0 Parked",
  "L1 Fondasi": "L1 Foundation",
  "L2 Siap Indeks": "L2 Index Ready",
  "L3 Siap AdSense": "L3 AdSense Ready",
  "L4 AdSense Aktif": "L4 AdSense Live",
  "L5 Skala": "L5 Scaling",
};

const CHECKPOINT_TITLE_EN: Record<ProgressCheckpointLevel, string> = {
  0: "Level 0 — Parked / Empty",
  1: "Level 1 — Technical Foundation",
  2: "Level 2 — Index Ready",
  3: "Level 3 — AdSense Review Ready",
  4: "Level 4 — AdSense Active",
  5: "Level 5 — Optimizing & Scaling",
};

function getRiskColorClass(level: RiskLevel): string {
  if (level === "Tinggi") return "text-red-700 font-semibold";
  if (level === "Sedang") return "text-amber-700 font-medium";
  return "text-emerald-700";
}

function getAiResilienceColorClass(level: AiResilienceLevel): string {
  if (level === "Kebal / Tinggi") return "text-emerald-700 font-semibold";
  if (level === "Sedang (Perlu Pivot)") return "text-amber-700 font-semibold";
  return "text-red-700 font-semibold";
}

function getAiResilienceShortTag(
  level: AiResilienceLevel,
  isEn = false
): string {
  if (isEn) {
    if (level === "Kebal / Tinggi") return "AI RESILIENT";
    if (level === "Sedang (Perlu Pivot)") return "PIVOT FOR AI";
    return "AI VULNERABLE";
  }
  if (level === "Kebal / Tinggi") return "TAHAN AI";
  if (level === "Sedang (Perlu Pivot)") return "PERLU PIVOT AI";
  return "ALERT RENTAN AI";
}

function getScoreColorClass(score: number): string {
  if (score >= 8) return "text-emerald-700 font-semibold";
  if (score >= 5) return "text-slate-800 font-medium";
  return "text-red-700 font-medium";
}

interface LiveAgeCheckResult {
  domain: string;
  registered: string;
  expires: string;
  lastChanged?: string;
  ageDays: number;
  ageYears: number;
  daysToExpiry: number;
  registrar: string;
  ianaId: string;
  domainStatus: string;
  firstArchived: string;
  archivedBeforeRegistration: "yes" | "no" | "";
  source: string;
  dnsrobotUrl: string;
  checkedAt: string;
  updatedInStock: boolean;
}

function buildDnsRobotUrl(domain: string): string {
  const cleaned = domain.trim().toLowerCase() || "test.com";
  return `https://dnsrobot.net/domain-age-checker?domain=${encodeURIComponent(
    cleaned
  )}`;
}

export const DomainStockPage: React.FC<DomainStockPageProps> = ({
  domains,
  onSetDomains: setDomains,
  trackerByDomain,
  auditingFootprintDomain,
  groundingLoadingDomain,
  onRunFootprintAudit,
  onRunSerpGrounding,
  onApplyGscMetrics,
  onSaveSerp,
  onOpenDailyForDomain,
  onOpenVaultForDomain,
  onOpenBlueprintForDomain,
  onGoToBrief,
  onGoToWidget,
  onGoToToolIdeas,
  onCheckAiRisk,
  activeSubNav,
  onSubNavChange,
}) => {
  const { isEn, tr } = useUiLanguage();
  const formatNumber = useCallback(
    (value: number) =>
      new Intl.NumberFormat(isEn ? "en-US" : "id-ID").format(value),
    [isEn]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const [extensionFilter, setExtensionFilter] = useState<string>("all");
  const [nicheFilter, setNicheFilter] = useState<"all" | DomainNicheCluster>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | DomainStockStatus>(
    "all"
  );
  const [expiryHistoryFilter, setExpiryHistoryFilter] =
    useState<ExpiryAndHistoryFilter>("all");
  const [riskFilter, setRiskFilter] = useState<RiskFilterMode>("all");
  const [aiResilienceFilter, setAiResilienceFilter] =
    useState<AiResilienceFilterMode>("all");
  const [trackerFilter, setTrackerFilter] = useState<TrackerFilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("expiry-asc");
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(null);
  const [serpModalItem, setSerpModalItem] = useState<DomainStockItem | null>(
    null
  );

  const [showImportForm, setShowImportForm] = useState(false);
  const [replaceExistingOnImport, setReplaceExistingOnImport] = useState(false);
  const [quickSingleDomain, setQuickSingleDomain] = useState("");
  const [showGscModal, setShowGscModal] = useState(false);
  const [bulkInput, setBulkInput] = useState("");
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);

  // Live domain age / RDAP + DNSRobot + Batch Footprint/Grounding state
  const [checkDomainInput, setCheckDomainInput] = useState("");
  const [checkDropdownOpen, setCheckDropdownOpen] = useState(false);
  const checkBoxRef = useRef<HTMLDivElement | null>(null);
  const lastAutoCheckedRef = useRef<string>("");
  const [checkingDomain, setCheckingDomain] = useState<string | null>(null);
  const [liveCheckResult, setLiveCheckResult] =
    useState<LiveAgeCheckResult | null>(null);
  const [liveCheckError, setLiveCheckError] = useState<{
    message: string;
    dnsrobotUrl: string;
  } | null>(null);
  const [batchSyncProgress, setBatchSyncProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [batchFootprintProgress, setBatchFootprintProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [batchGroundingProgress, setBatchGroundingProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [syncedDomains, setSyncedDomains] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    if (!activeSubNav) return;
    const id = activeSubNav.id;
    onSubNavChange?.(id);
    if (id === "expiring") {
      setExpiryHistoryFilter("expiring-60");
      requestAnimationFrame(() => {
        document
          .getElementById("domain-section-expiring")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (id === "ai-alert") {
      requestAnimationFrame(() => {
        document
          .getElementById("domain-section-ai-alert")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (id === "import") {
      setShowImportForm(true);
      requestAnimationFrame(() => {
        document
          .getElementById("domain-section-toolbar")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (id === "gsc") {
      setShowGscModal(true);
    } else if (id === "inventory") {
      setExpiryHistoryFilter("all");
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }, [activeSubNav, onSubNavChange]);

  const displayDomains = useMemo(
    () => (isEn ? domains.map((d) => localizeDomainStockItem(d, true)) : domains),
    [domains, isEn]
  );

  const evaluationMap = useMemo(() => {
    const map = new Map<string, DomainProgressEvaluation>();
    for (const item of displayDomains) {
      map.set(
        item.domain,
        evaluateDomainProgress(item, trackerByDomain[item.domain], isEn)
      );
    }
    return map;
  }, [displayDomains, trackerByDomain, isEn]);

  const expiringSoonDomains = useMemo(() => {
    return displayDomains
      .filter((d) => d.daysToExpiry <= 60)
      .sort((a, b) => a.daysToExpiry - b.daysToExpiry);
  }, [displayDomains]);

  const stats = useMemo(() => {
    const total = displayDomains.length;
    const expiring60Count = expiringSoonDomains.length;
    const highGrowthCount = displayDomains.filter(
      (d) => d.scores.adsenseRevenueGrowth >= 8 && d.status !== "risk-skip"
    ).length;
    const highRiskCount = displayDomains.filter(
      (d) =>
        d.risks.demonetization.level === "Tinggi" ||
        d.risks.deindex.level === "Tinggi" ||
        d.risks.legal.level === "Tinggi"
    ).length;
    const aiHighCount = displayDomains.filter(
      (d) => d.aiResilience.level === "Kebal / Tinggi"
    ).length;
    const aiMediumCount = displayDomains.filter(
      (d) => d.aiResilience.level === "Sedang (Perlu Pivot)"
    ).length;
    const aiLowCount = displayDomains.filter(
      (d) => d.aiResilience.level === "Rentan / Tergerus AI"
    ).length;
    return {
      total,
      expiring60Count,
      highGrowthCount,
      highRiskCount,
      aiHighCount,
      aiMediumCount,
      aiLowCount,
    };
  }, [displayDomains, expiringSoonDomains.length]);

  const filteredDomains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = displayDomains.filter((item) => {
      if (extensionFilter !== "all" && item.extension !== extensionFilter) {
        return false;
      }
      if (nicheFilter !== "all" && item.niche !== nicheFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (expiryHistoryFilter === "expiring-60" && item.daysToExpiry > 60) {
        return false;
      }
      if (expiryHistoryFilter === "expiring-120" && item.daysToExpiry > 120) {
        return false;
      }
      if (expiryHistoryFilter === "aged-365" && item.ageDays < 365) {
        return false;
      }
      if (
        expiryHistoryFilter === "dropped-archive" &&
        item.archivedBeforeRegistration !== "yes"
      ) {
        return false;
      }
      if (
        riskFilter === "demonetization-high" &&
        item.risks.demonetization.level !== "Tinggi"
      ) {
        return false;
      }
      if (riskFilter === "deindex-high" && item.risks.deindex.level !== "Tinggi") {
        return false;
      }
      if (riskFilter === "legal-high" && item.risks.legal.level !== "Tinggi") {
        return false;
      }
      if (
        riskFilter === "clean-only" &&
        (item.risks.demonetization.level !== "Rendah" ||
          item.risks.deindex.level !== "Rendah" ||
          item.risks.legal.level !== "Rendah")
      ) {
        return false;
      }
      if (
        aiResilienceFilter === "high" &&
        item.aiResilience.level !== "Kebal / Tinggi"
      ) {
        return false;
      }
      if (
        aiResilienceFilter === "medium" &&
        item.aiResilience.level !== "Sedang (Perlu Pivot)"
      ) {
        return false;
      }
      if (
        aiResilienceFilter === "low" &&
        item.aiResilience.level !== "Rentan / Tergerus AI"
      ) {
        return false;
      }
      if (trackerFilter !== "all") {
        const evalRes = evaluationMap.get(item.domain);
        if (!evalRes) return false;
        if (trackerFilter === "L0" && evalRes.effectiveLevel !== 0) return false;
        if (trackerFilter === "L1" && evalRes.effectiveLevel !== 1) return false;
        if (
          trackerFilter === "L2-3" &&
          evalRes.effectiveLevel !== 2 &&
          evalRes.effectiveLevel !== 3
        ) {
          return false;
        }
        if (
          trackerFilter === "L4-5" &&
          evalRes.effectiveLevel !== 4 &&
          evalRes.effectiveLevel !== 5
        ) {
          return false;
        }
        if (trackerFilter === "stale" && !evalRes.isStale) return false;
        if (
          trackerFilter === "do-not-renew" &&
          evalRes.renewalVerdict !== "Jangan Perpanjang"
        ) {
          return false;
        }
      }
      if (q) {
        return (
          item.domain.toLowerCase().includes(q) ||
          item.niche.toLowerCase().includes(q) ||
          item.registrar.toLowerCase().includes(q) ||
          item.suggestedConcept.toLowerCase().includes(q) ||
          item.aiResilience.headlineAlert.toLowerCase().includes(q) ||
          item.risks.demonetization.reason.toLowerCase().includes(q) ||
          item.risks.deindex.reason.toLowerCase().includes(q) ||
          item.risks.legal.reason.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "expiry-asc") return a.daysToExpiry - b.daysToExpiry;
      if (sortBy === "urgency-desc") {
        return (
          (evaluationMap.get(b.domain)?.urgencyScore ?? 0) -
          (evaluationMap.get(a.domain)?.urgencyScore ?? 0)
        );
      }
      if (sortBy === "level-desc") {
        return (
          (evaluationMap.get(b.domain)?.effectiveLevel ?? 0) -
          (evaluationMap.get(a.domain)?.effectiveLevel ?? 0)
        );
      }
      if (sortBy === "ai-desc") {
        return b.aiResilience.score - a.aiResilience.score;
      }
      if (sortBy === "ai-asc") {
        return a.aiResilience.score - b.aiResilience.score;
      }
      if (sortBy === "growth-desc") {
        return b.scores.adsenseRevenueGrowth - a.scores.adsenseRevenueGrowth;
      }
      if (sortBy === "approval-desc") {
        return b.scores.adsenseApproval - a.scores.adsenseApproval;
      }
      if (sortBy === "speed-desc") {
        return b.scores.buildSpeed - a.scores.buildSpeed;
      }
      if (sortBy === "age-desc") return b.ageDays - a.ageDays;
      return a.domain.localeCompare(b.domain);
    });
  }, [
    aiResilienceFilter,
    displayDomains,
    evaluationMap,
    expiryHistoryFilter,
    extensionFilter,
    nicheFilter,
    riskFilter,
    searchQuery,
    sortBy,
    statusFilter,
    trackerFilter,
  ]);

  const filteredIdSet = useMemo(
    () => new Set(filteredDomains.map((d) => d.id)),
    [filteredDomains]
  );

  const buildDomainSuggestions = useCallback(
    (rawQuery: string, limit: number) => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) return [];
      const scored: Array<{ item: DomainStockItem; rank: number }> = [];
      for (const item of displayDomains) {
        const dLower = item.domain.toLowerCase();
        const nLower = item.niche.toLowerCase();
        const rLower = item.registrar.toLowerCase();
        if (dLower === q) {
          scored.push({ item, rank: 0 });
        } else if (dLower.startsWith(q)) {
          scored.push({ item, rank: 1 });
        } else if (dLower.includes(q)) {
          scored.push({ item, rank: 2 });
        } else if (nLower.includes(q) || rLower.includes(q)) {
          scored.push({ item, rank: 3 });
        }
      }
      scored.sort((a, b) =>
        a.rank !== b.rank
          ? a.rank - b.rank
          : a.item.domain.localeCompare(b.item.domain)
      );
      return scored.slice(0, limit).map((entry) => entry.item);
    },
    [displayDomains]
  );

  const searchSuggestions = useMemo(
    () => buildDomainSuggestions(searchQuery, 8),
    [buildDomainSuggestions, searchQuery]
  );

  const checkSuggestions = useMemo(
    () => buildDomainSuggestions(checkDomainInput, 6),
    [buildDomainSuggestions, checkDomainInput]
  );

  const isCompleteDomainQuery = useCallback((raw: string) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cleaned) && /\.[a-z]{2,}$/.test(cleaned);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchDropdownOpen(false);
      }
      if (checkBoxRef.current && !checkBoxRef.current.contains(target)) {
        setCheckDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleStatusChange = (id: string, nextStatus: DomainStockStatus) => {
    setDomains((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: nextStatus } : d))
    );
  };

  const handleDeleteDomain = (id: string) => {
    setDomains((prev) => prev.filter((d) => d.id !== id));
    if (expandedDomainId === id) setExpandedDomainId(null);
  };

  const handleResetStock = () => {
    setDomains(INITIAL_DOMAIN_STOCK);
    setReplaceExistingOnImport(false);
    setImportFeedback(
      tr(
        "Data contoh (204 domain) berhasil dimuat ulang ke workspace Anda.",
        "Example portfolio (204 domains) reloaded into your workspace."
      )
    );
    setTimeout(() => setImportFeedback(null), 3500);
  };

  const handleClearToOwnWorkspace = () => {
    setDomains([]);
    setExpandedDomainId(null);
    setReplaceExistingOnImport(false);
    setShowImportForm(false);
    setImportFeedback(
      tr(
        "Daftar domain dikosongkan. Silakan masukkan domain milik Anda sendiri (tidak memakai stok contoh).",
        "Domain list cleared. Enter your own domains below (example portfolio removed)."
      )
    );
    setTimeout(() => setImportFeedback(null), 4000);
  };

  const handleQuickAddSingleDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickSingleDomain.trim();
    if (!cleaned) return;
    const { items: parsedItems } = parseDomainStockInput(cleaned);
    if (parsedItems.length === 0) {
      setImportFeedback(
        tr(
          "Format domain tidak dikenali. Contoh: namadomain.com atau blog.my.id",
          "Unrecognized domain format. Example: mydomain.com or blog.org"
        )
      );
      setTimeout(() => setImportFeedback(null), 3500);
      return;
    }
    setDomains((prev) => {
      const existingMap = new Map(prev.map((d) => [d.domain, d]));
      for (const incoming of parsedItems) {
        if (!existingMap.has(incoming.domain)) {
          existingMap.set(incoming.domain, incoming);
        }
      }
      return Array.from(existingMap.values());
    });
    setQuickSingleDomain("");
    setImportFeedback(
      tr(
        `${parsedItems[0].domain} ditambahkan ke workspace Anda. Gunakan tombol Cek Umur / RDAP untuk melengkapi data otomatis.`,
        `${parsedItems[0].domain} added to your workspace. Use RDAP age check to fetch live metadata.`
      )
    );
    setTimeout(() => setImportFeedback(null), 4000);
  };

  const handleImportDomains = (e: React.FormEvent) => {
    e.preventDefault();
    const { items: parsedItems, ignoredCount } = parseDomainStockInput(bulkInput);

    if (parsedItems.length === 0) {
      setImportFeedback(
        tr(
          "Tidak ditemukan nama domain valid pada teks yang ditempel.",
          "No valid domain names found in the pasted text."
        )
      );
      setTimeout(() => setImportFeedback(null), 3500);
      return;
    }

    const baseList = replaceExistingOnImport ? [] : domains;
    const existingMap = new Map(baseList.map((d) => [d.domain, d]));
    let addedCount = 0;
    let updatedCount = 0;

    for (const incoming of parsedItems) {
      if (existingMap.has(incoming.domain)) {
        const prev = existingMap.get(incoming.domain)!;
        existingMap.set(incoming.domain, {
          ...incoming,
          status: prev.status,
        });
        updatedCount += 1;
      } else {
        existingMap.set(incoming.domain, incoming);
        addedCount += 1;
      }
    }

    setDomains(Array.from(existingMap.values()));
    setBulkInput("");
    setShowImportForm(false);
    setReplaceExistingOnImport(false);
    setImportFeedback(
      tr(
        `Impor selesai: ${addedCount} domain baru ditambahkan, ${updatedCount} data domain diperbarui (${ignoredCount} baris bukan domain diabaikan).${replaceExistingOnImport ? " Data sebelumnya telah diganti." : ""}`,
        `Import finished: ${addedCount} new domain(s) added, ${updatedCount} updated (${ignoredCount} non-domain rows ignored).${replaceExistingOnImport ? " Previous list replaced." : ""}`
      )
    );
    setTimeout(() => setImportFeedback(null), 4500);
  };

  const handleCopyDomain = async (domainName: string) => {
    await navigator.clipboard.writeText(domainName);
    setCopiedDomain(domainName);
    setTimeout(() => setCopiedDomain(null), 1500);
  };

  const applyLiveRdapToStock = useCallback(
    (data: Omit<LiveAgeCheckResult, "updatedInStock">, addIfMissing = false): boolean => {
      let updatedExisting = false;
      setDomains((prev) => {
        const idx = prev.findIndex((d) => d.domain === data.domain);
        if (idx === -1 && !addIfMissing) {
          return prev;
        }
        const existing = idx >= 0 ? prev[idx] : undefined;
        const firstArchived = data.firstArchived || existing?.firstArchived || "";
        const archivedBeforeRegistration =
          data.archivedBeforeRegistration ||
          existing?.archivedBeforeRegistration ||
          "";

        const rebuilt = classifyDomainEntry(data.domain, {
          domainStatus: data.domainStatus || existing?.domainStatus || "ok",
          registered: data.registered || existing?.registered || "",
          ageDays: data.registered ? data.ageDays : existing?.ageDays ?? 0,
          ageYears: data.registered ? data.ageYears : existing?.ageYears ?? 0,
          expires: data.expires || existing?.expires || "",
          daysToExpiry: data.expires
            ? data.daysToExpiry
            : existing?.daysToExpiry ?? 365,
          registrar: data.registrar || existing?.registrar || "",
          ianaId: data.ianaId || existing?.ianaId || "",
          firstArchived,
          archivedBeforeRegistration,
        });

        if (existing) {
          updatedExisting = true;
          const next = [...prev];
          next[idx] = { ...rebuilt, status: existing.status };
          return next;
        }
        return [rebuilt, ...prev];
      });

      return updatedExisting;
    },
    []
  );

  const runLiveDomainAgeCheck = useCallback(
    async (
      targetDomain: string,
      silentBanner = false,
      signal?: AbortSignal
    ) => {
      const trimmed = targetDomain.trim();
      if (!trimmed) return false;
      const normalized = trimmed
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0];
      lastAutoCheckedRef.current = normalized;
      setCheckingDomain(normalized);
      if (!silentBanner) {
        setLiveCheckError(null);
      }

      try {
        const resp = await fetch(
          `/api/domains/check-age?domain=${encodeURIComponent(normalized)}`,
          { signal }
        );
        const payload = await resp.json();
        if (signal?.aborted) return false;
        if (!resp.ok) {
          if (!silentBanner) {
            setLiveCheckError({
              message:
                payload.error ||
                tr(
                  `Gagal mengambil data RDAP untuk ${normalized}.`,
                  `Failed to fetch RDAP data for ${normalized}.`
                ),
              dnsrobotUrl:
                payload.dnsrobotUrl || buildDnsRobotUrl(normalized),
            });
          }
          return false;
        }

        const existedInStock = domains.some((d) => d.domain === payload.domain);
        applyLiveRdapToStock(payload, false);
        setSyncedDomains((prev) => ({
          ...prev,
          [payload.domain]: payload.source || "RDAP Live",
        }));

        if (!silentBanner) {
          setLiveCheckResult({
            ...payload,
            updatedInStock: existedInStock,
          });
          setCheckDomainInput(payload.domain);
        }
        return true;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return false;
        if (!silentBanner) {
          setLiveCheckError({
            message: tr(
              `Tidak dapat terhubung ke endpoint RDAP saat memeriksa ${normalized}. Gunakan tautan DNSRobot untuk cek manual.`,
              `Unable to reach RDAP endpoint while checking ${normalized}. Use the DNSRobot link for a manual lookup.`
            ),
            dnsrobotUrl: buildDnsRobotUrl(normalized),
          });
        }
        return false;
      } finally {
        if (!signal?.aborted) {
          setCheckingDomain(null);
        }
      }
    },
    [applyLiveRdapToStock, domains, tr]
  );

  // Debounced live RDAP auto-lookup when user finishes typing a valid full domain
  useEffect(() => {
    const cleaned = checkDomainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];
    if (!cleaned || !isCompleteDomainQuery(cleaned)) return;
    if (lastAutoCheckedRef.current === cleaned) return;
    if (batchSyncProgress !== null) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      runLiveDomainAgeCheck(cleaned, false, controller.signal);
    }, 650);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    batchSyncProgress,
    checkDomainInput,
    isCompleteDomainQuery,
    runLiveDomainAgeCheck,
  ]);

  const handleBatchSyncTopVisible = async () => {
    if (batchSyncProgress) return;
    const targets = filteredDomains.slice(0, 10);
    if (targets.length === 0) return;

    setBatchSyncProgress({ done: 0, total: targets.length });
    let successCount = 0;

    for (let i = 0; i < targets.length; i += 1) {
      const ok = await runLiveDomainAgeCheck(targets[i].domain, true);
      if (ok) successCount += 1;
      setBatchSyncProgress({ done: i + 1, total: targets.length });
      if (i < targets.length - 1) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    setBatchSyncProgress(null);
    setImportFeedback(
      tr(
        `Sinkronisasi RDAP selesai: ${successCount} dari ${targets.length} domain teratas berhasil diperbarui umur & masa berlakunya.`,
        `RDAP sync finished: ${successCount} of top ${targets.length} domains updated with live age & expiry dates.`
      )
    );
    setTimeout(() => setImportFeedback(null), 4500);
  };

  const handleBatchFootprintTop5 = async () => {
    if (batchFootprintProgress || auditingFootprintDomain) return;
    const targets = filteredDomains.slice(0, 5);
    if (targets.length === 0) return;

    setBatchFootprintProgress({ done: 0, total: targets.length });
    let completedCount = 0;

    for (let i = 0; i < targets.length; i += 1) {
      const fp = await onRunFootprintAudit(targets[i].domain);
      if (fp) completedCount += 1;
      setBatchFootprintProgress({ done: i + 1, total: targets.length });
      if (i < targets.length - 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    setBatchFootprintProgress(null);
    setImportFeedback(
      tr(
        `Audit Footprint Batch selesai: ${completedCount} dari ${targets.length} domain teratas selesai diperiksa (fail-soft aktif).`,
        `Batch Footprint Audit finished: ${completedCount} of top ${targets.length} domains checked (fail-soft enabled).`
      )
    );
    setTimeout(() => setImportFeedback(null), 4500);
  };

  const handleBatchGroundingTop5 = async () => {
    if (batchGroundingProgress || groundingLoadingDomain) return;
    const targets = filteredDomains.slice(0, 5);
    if (targets.length === 0) return;

    setBatchGroundingProgress({ done: 0, total: targets.length });
    let liveCount = 0;
    let cacheCount = 0;
    let errorCount = 0;

    for (let i = 0; i < targets.length; i += 1) {
      const targetItem = targets[i];
      const existingSerp = trackerByDomain[targetItem.domain]?.serp;
      const hadCache = isGroundingCacheFresh(existingSerp);
      const res = await onRunSerpGrounding(
        targetItem,
        existingSerp?.mainKeyword || deriveDefaultKeywordFromDomain(targetItem),
        false
      );
      if (hadCache || res?.fromCache) {
        cacheCount += 1;
      } else if (res && !res.error) {
        liveCount += 1;
      } else {
        errorCount += 1;
      }
      setBatchGroundingProgress({ done: i + 1, total: targets.length });
      if (!hadCache && i < targets.length - 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    setBatchGroundingProgress(null);
    setImportFeedback(
      tr(
        `Cek Cepat SERP Grounding (Maks 5) selesai: ${liveCount} live, ${cacheCount} dari cache, ${errorCount} fallback fail-soft.`,
        `Quick SERP Grounding (Max 5) done: ${liveCount} live, ${cacheCount} cached, ${errorCount} fail-soft fallback.`
      )
    );
    setTimeout(() => setImportFeedback(null), 5000);
  };

  const handleExportD1Json = () => {
    const payload = buildCloudflareD1ExportPayload(
      filteredDomains,
      trackerByDomain
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "stock-domain-cloudflare-d1.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const header = [
      "domain",
      "registered",
      "age_days",
      "expires",
      "days_to_expiry",
      "registrar",
      "first_archived",
      "archived_before_registration",
      "niche",
      "status_garapan",
      "skor_kecepatan_buat",
      "skor_kemudahan_buat",
      "skor_approval_adsense",
      "skor_pertumbuhan_adsense",
      "risiko_demonetisasi",
      "risiko_deindex",
      "risiko_legal",
      "daya_tahan_era_ai",
      "skor_tahan_ai",
      "alert_era_ai",
      "checkpoint_level",
      "serp_health",
      "urgency_score",
      "renewal_verdict",
    ].join(",");

    const rows = filteredDomains.map((d) => {
      const ev = evaluationMap.get(d.domain);
      return [
        `"${d.domain}"`,
        `"${d.registered}"`,
        d.ageDays,
        `"${d.expires}"`,
        d.daysToExpiry,
        `"${d.registrar}"`,
        `"${d.firstArchived}"`,
        `"${d.archivedBeforeRegistration}"`,
        `"${isEn ? NICHE_EN_MAP[d.niche] || d.niche : d.niche}"`,
        `"${isEn ? STATUS_EN_MAP[d.status] || STATUS_META[d.status].label : STATUS_META[d.status].label}"`,
        d.scores.buildSpeed,
        d.scores.buildEase,
        d.scores.adsenseApproval,
        d.scores.adsenseRevenueGrowth,
        `"${isEn ? RISK_EN_MAP[d.risks.demonetization.level] : d.risks.demonetization.level}"`,
        `"${isEn ? RISK_EN_MAP[d.risks.deindex.level] : d.risks.deindex.level}"`,
        `"${isEn ? RISK_EN_MAP[d.risks.legal.level] : d.risks.legal.level}"`,
        `"${isEn ? AI_RESILIENCE_EN_MAP[d.aiResilience.level] : d.aiResilience.level}"`,
        d.aiResilience.score,
        `"${d.aiResilience.headlineAlert.replace(/"/g, '""')}"`,
        ev?.effectiveLevel ?? 0,
        `"${isEn ? SERP_STATUS_EN_MAP[ev?.serpStatus ?? "Belum Dicek SERP"] || ev?.serpStatus || "SERP Not Checked" : ev?.serpStatus ?? "Belum Dicek SERP"}"`,
        ev?.urgencyScore ?? 0,
        `"${isEn ? VERDICT_EN_MAP[ev?.renewalVerdict ?? "Garap Bertahap"] || ev?.renewalVerdict || "Phased Build" : ev?.renewalVerdict ?? "Garap Bertahap"}"`,
      ].join(",");
    });

    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isEn
      ? "domain-inventory-figxo.csv"
      : "stock-domain-lengkap-figxo.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const buildAiPrompt = useCallback(() => {
    const urgentList = expiringSoonDomains
      .map(
        (d) =>
          `- ${d.domain} (Expired: ${d.expires}, ${d.daysToExpiry}d left, Age ${d.ageDays}d, AI Resilience: ${isEn ? AI_RESILIENCE_EN_MAP[d.aiResilience.level] : d.aiResilience.level} ${d.aiResilience.score}/10, AdSense Approval/Growth: ${d.scores.adsenseApproval}/${d.scores.adsenseRevenueGrowth})`
      )
      .join("\n");

    const topSample = filteredDomains
      .slice(0, 15)
      .map(
        (d) =>
          `- ${d.domain} | Exp: ${d.expires} (${d.daysToExpiry}d) | Age: ${d.ageDays}d | AI Resilience: ${d.aiResilience.score}/10 (${isEn ? AI_RESILIENCE_EN_MAP[d.aiResilience.level] : d.aiResilience.level}) | Speed:${d.scores.buildSpeed} Ease:${d.scores.buildEase} Approval:${d.scores.adsenseApproval} Growth:${d.scores.adsenseRevenueGrowth} | Risks(Demo:${isEn ? RISK_EN_MAP[d.risks.demonetization.level] : d.risks.demonetization.level}, Deindex:${isEn ? RISK_EN_MAP[d.risks.deindex.level] : d.risks.deindex.level}, Legal:${isEn ? RISK_EN_MAP[d.risks.legal.level] : d.risks.legal.level})`
      )
      .join("\n");

    if (isEn) {
      return `Act as a Domain Acquisition Consultant, Google AdSense Policy Auditor, and AI-Answer & AI-Chat Traffic Resilience Strategist.

MY DOMAIN INVENTORY SUMMARY (${domains.length} DOMAINS):
- Resilient to AI Answer & AI Chat (Micro-Tools/Exams): ${stats.aiHighCount} domains
- Moderate / Must Pivot to Local Simulators & First-Hand Data: ${stats.aiMediumCount} domains
- Vulnerable to Zero-Click AI Answers & User Shift to AI Chat: ${stats.aiLowCount} domains

1. DOMAINS EXPIRING SOON (<= 60 DAYS / <= 2 MONTHS):
${urgentList || "- No domains expiring within 60 days."}

2. CURRENT FILTERED DOMAIN SAMPLE (max 15 of ${filteredDomains.length} domains):
${topSample || "- (No domains match active filters)"}

YOUR TASKS:
1. For domains expiring <= 60 days, recommend which ones MUST be renewed based on domain age, durability against AI Answers & AI Chat migration, and AdSense RPM growth—and which ones should be allowed to expire.
2. From the sample above, pick the top 5 domains with the strongest AI-era durability plus high build speed, AdSense approval ease, and zero demonetization/deindex/legal red flags.
3. Outline a concrete content/utility pivot for 1 domain flagged "Vulnerable / Eroded by AI" or "Moderate (Needs Pivot)" so it retains direct clicks and repeat visits.`;
    }

    return `Bertindaklah sebagai Konsultan Akuisisi Domain, Auditor Kebijakan Google AdSense, dan Pakar Ketahanan Trafik di Era AI Answer & AI Chat.

RINGKASAN STOK DOMAIN SAYA (${domains.length} DOMAIN):
- Kebal AI Answer & AI Chat (Micro-Tools/Tryout): ${stats.aiHighCount} domain
- Sedang / Wajib Pivot ke Alat Simulasi & Data Lokal: ${stats.aiMediumCount} domain
- Rentan Tergerus AI Answer & User Pindah ke AI Chat: ${stats.aiLowCount} domain

1. DOMAIN SEGERA EXPIRED (<= 60 HARI / 2 BULAN LAGI):
${urgentList || "- Tidak ada domain yang expired dalam 60 hari."}

2. SAMPEL DOMAIN TERFILTER SAAT INI (maks 15 dari ${filteredDomains.length} domain):
${topSample || "- (Tidak ada domain sesuai filter)"}

TUGAS ANDA:
1. Untuk daftar domain yang segera expired (<= 60 hari), rekomendasikan mana yang WAJIB diperpanjang (renewal) berdasarkan umur domain, ketahanan menghadapi AI Answer & perpindahan user ke AI Chat, serta potensi RPM AdSense, dan mana yang sebaiknya dibiarkan hangus.
2. Dari daftar sampel di atas, pilih 5 domain dengan daya tahan terbaik di era AI (tidak mudah digantikan rangkuman AI atau AI Chat), sekaligus unggul dalam kecepatan pembuatan tools/konten, kemudahan lolos AdSense, dan bebas risiko demonetisasi/deindex/legal.
3. Berikan rencana pivot konten/fitur konkret untuk 1 domain yang berstatus "Rentan / Tergerus AI" atau "Perlu Pivot" agar tetap mendapatkan klik dan trafik berulang.`;
  }, [
    domains.length,
    expiringSoonDomains,
    filteredDomains,
    isEn,
    stats.aiHighCount,
    stats.aiLowCount,
    stats.aiMediumCount,
  ]);

  return (
    <div className="w-full space-y-7">
      {/* Public / Own Domain Workspace Switcher */}
      <section className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-900">
              {tr("Sumber Data Domain:", "Domain Data Source:")}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tabular-nums">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  domains.length === 0
                    ? "bg-slate-400"
                    : domains.length === INITIAL_DOMAIN_STOCK.length
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                aria-hidden="true"
              />
              {domains.length === 0
                ? tr("Workspace Kosong (Siap Input Domain Sendiri)", "Empty Workspace (Ready for Your Domains)")
                : domains.length === INITIAL_DOMAIN_STOCK.length
                ? tr(`Portofolio Contoh (${domains.length} domain)`, `Example Portfolio (${domains.length} domains)`)
                : tr(`Daftar Domain Anda (${domains.length} domain)`, `Your Domain List (${domains.length} domains)`)}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {tr(
              "Pengguna publik dapat mengosongkan daftar contoh dan memasukkan nama domain milik sendiri (disimpan privat di browser Anda).",
              "Public users can clear the sample portfolio and enter their own domains (stored privately in your browser)."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setReplaceExistingOnImport(domains.length > 0);
              setShowImportForm(true);
              const tableEl = document.getElementById("domain-section-toolbar");
              tableEl?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="btn-cta-accent inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {tr("Input Domain Sendiri", "Use My Own Domains")}
          </button>
          {domains.length > 0 && (
            <button
              type="button"
              onClick={handleClearToOwnWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {tr("Kosongkan Daftar", "Clear List")}
            </button>
          )}
          {domains.length !== INITIAL_DOMAIN_STOCK.length && (
            <button
              type="button"
              onClick={handleResetStock}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tr("Muat Contoh (204)", "Load Examples (204)")}
            </button>
          )}
        </div>
      </section>

      {/* Urgent Expiry Alert Banner (<= 60 days / ~2 months) */}
      {expiringSoonDomains.length > 0 && (
        <section
          id="domain-section-expiring"
          className="expiry-alert-banner border rounded-lg p-5 sm:p-6 space-y-4 scroll-mt-20"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 expiry-alert-text shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold expiry-alert-text">
                  {tr(
                    "Peringatan Domain Segera Expired (≤ 60 Hari / 2 Bulan Lagi)",
                    "Urgent Expiring Domains Alert (≤ 60 Days / 2 Months Left)"
                  )}
                </h2>
                <p className="text-xs expiry-alert-text mt-1 leading-relaxed opacity-90">
                  {tr("Terdapat", "Found")}{" "}
                  <strong className="font-semibold tabular-nums">
                    {expiringSoonDomains.length} {tr("domain", "domain(s)")}
                  </strong>{" "}
                  {tr(
                    "yang masa aktifnya tersisa 2 bulan atau kurang. Putuskan apakah ingin diperpanjang sebelum masuk masa redemption period:",
                    "with 2 months or less remaining before expiration. Decide whether to renew before entering the redemption period:"
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setExpiryHistoryFilter((prev) =>
                  prev === "expiring-60" ? "all" : "expiring-60"
                )
              }
              className="expiry-alert-btn px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {expiryHistoryFilter === "expiring-60"
                ? tr("Tampilkan Semua Domain", "Show All Domains")
                : tr("Filter Hanya Akan Expired", "Filter Expiring Only")}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {expiringSoonDomains.map((dom) => (
              <div
                key={dom.id}
                className="expiry-alert-item border rounded-md p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-slate-900 truncate">
                    {dom.domain}
                  </span>
                  <span className="text-xs font-semibold tabular-nums expiry-alert-text shrink-0">
                    {dom.daysToExpiry <= 0
                      ? "Expired"
                      : tr(`${dom.daysToExpiry} hari`, `${dom.daysToExpiry} days`)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  Exp: <span className="font-mono">{dom.expires}</span>{" "}
                  <span aria-hidden="true">·</span>{" "}
                  {tr("Umur", "Age")} {dom.ageDays}
                  {tr("h", "d")}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {dom.registrar}
                </p>
                <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => runLiveDomainAgeCheck(dom.domain)}
                    disabled={checkingDomain !== null}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        checkingDomain === dom.domain ? "animate-spin" : ""
                      }`}
                    />
                    {tr("Update Umur", "Update Age")}
                  </button>
                  <a
                    href={buildDnsRobotUrl(dom.domain)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium expiry-alert-text hover:underline"
                  >
                    DNSRobot
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {tr("Total Stok Domain WHOIS", "Total WHOIS Domain Stock")}
          </p>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumber(stats.total)} {tr("domain", "domains")}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {tr(
              "Lengkap dengan tanggal registrasi, expired & riwayat arsip",
              "Includes registration date, expiry window & archive history"
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setExpiryHistoryFilter((prev) =>
              prev === "expiring-60" ? "all" : "expiring-60"
            )
          }
          className="text-left bg-white border border-slate-200 hover:border-amber-300 rounded-lg p-5 sm:p-6 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>
              {tr("Segera Expired (≤ 60 Hari)", "Expiring Soon (≤ 60 Days)")}
            </span>
            <Clock className="w-3.5 h-3.5 expiry-alert-text shrink-0" />
          </p>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight expiry-alert-text tabular-nums">
            {formatNumber(stats.expiring60Count)} {tr("domain", "domains")}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {tr(
              "Klik kartu ini untuk memfilter domain mendekati kedaluwarsa",
              "Click to filter domains nearing expiration"
            )}
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>
              {tr(
                "Potensi Pertumbuhan AdSense ≥ 8/10",
                "AdSense Revenue Growth ≥ 8/10"
              )}
            </span>
            <span className="w-2 h-2 rounded-full ai-dot-high shrink-0" aria-hidden="true" />
          </p>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumber(stats.highGrowthCount)} {tr("domain", "domains")}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {tr(
              "Micro-Tool & High-CPC Komersial bebas hambatan besar",
              "Micro-Tools & Commercial High-CPC with low friction"
            )}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>
              {tr(
                "Ada Peringatan Risiko Tinggi",
                "High Risk Warnings Flagged"
              )}
            </span>
            <span className="w-2 h-2 rounded-full ai-dot-medium shrink-0" aria-hidden="true" />
          </p>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatNumber(stats.highRiskCount)} {tr("domain", "domains")}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {tr(
              "Berpotensi Demonetisasi, Deindex YMYL/Drop, atau Legal",
              "Potential Demonetization, YMYL/Drop Deindex, or Legal exposure"
            )}
          </p>
        </div>
      </section>

      {/* AI Answer & AI Chat Shift Resilience Alert Strip across ALL Domains */}
      <section
        id="domain-section-ai-alert"
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 scroll-mt-20"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Bot className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {tr(
                  "Alert Daya Tahan Semua Domain di Era AI Answer & Perpindahan User ke AI Chat",
                  "AI-Answer & AI-Chat Migration Resilience Alerts (All Domains)"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {tr(
                  "Setiap domain dinilai ketahanannya terhadap ringkasan Zero-Click AI Overviews dan kebiasaan pengguna bertanya langsung ke ChatGPT/Gemini/Perplexity. Klik kartu status di bawah untuk memfilter:",
                  "Every domain is scored for resilience against zero-click AI Overviews and users shifting to ChatGPT/Gemini/Perplexity. Click a card below to filter:"
                )}
              </p>
            </div>
          </div>
          {aiResilienceFilter !== "all" && (
            <button
              type="button"
              onClick={() => setAiResilienceFilter("all")}
              className="text-xs font-medium expiry-alert-text hover:underline shrink-0"
            >
              {tr("Tampilkan Semua Ketahanan AI", "Show All AI Resilience")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              setAiResilienceFilter((prev) => (prev === "high" ? "all" : "high"))
            }
            className={`text-left p-4 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100/70 transition-all ${
              aiResilienceFilter === "high" ? "ai-card-active-high" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full ai-dot-high shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {tr(
                    "Kebal / Tahan Era AI (Skor 8–10)",
                    "AI Resilient / Strong (Score 8–10)"
                  )}
                </span>
              </span>
              <span className="ai-badge-high text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md shrink-0">
                {formatNumber(stats.aiHighCount)} {tr("domain", "domains")}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              {tr(
                "Micro-tool, kalkulator, konverter & tryout CAT ber-timer: AI Chat hanya memberi teks, user tetap butuh UI web instan & bookmark.",
                "Micro-tools, calculators, converters & timed mock exams: AI chat gives plain text, while users still need an instant interactive web UI."
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setAiResilienceFilter((prev) =>
                prev === "medium" ? "all" : "medium"
              )
            }
            className={`text-left p-4 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100/70 transition-all ${
              aiResilienceFilter === "medium" ? "ai-card-active-medium" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full ai-dot-medium shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {tr(
                    "Sedang / Wajib Pivot (Skor 5–7)",
                    "Moderate / Must Pivot (Score 5–7)"
                  )}
                </span>
              </span>
              <span className="ai-badge-medium text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md shrink-0">
                {formatNumber(stats.aiMediumCount)} {tr("domain", "domains")}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              {tr(
                "Keuangan, loker, hosting & brandable: artikel teori habis dimakan AI Answer — wajib diisi simulasi lokal, loker kurasi, atau benchmark live.",
                "Finance, job boards, hosting & brandables: theory posts get eaten by AI Answers — pivot to local simulators, curated listings, or live benchmarks."
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setAiResilienceFilter((prev) => (prev === "low" ? "all" : "low"))
            }
            className={`text-left p-4 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100/70 transition-all ${
              aiResilienceFilter === "low" ? "ai-card-active-low" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full ai-dot-low shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {tr(
                    "ALERT: Rentan Tergerus AI (Skor 1–4)",
                    "ALERT: Eroded by AI (Score 1–4)"
                  )}
                </span>
              </span>
              <span className="ai-badge-low text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md shrink-0">
                {formatNumber(stats.aiLowCount)} {tr("domain", "domains")}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              {tr(
                "Berita/buletin, tanya-jawab \"Apa/How\", tutorial koding & gejala medis: korban utama Zero-Click AI Answer & perpindahan user ke AI Chat.",
                "News/bulletins, generic \"What/How\" explainers, basic coding & symptoms: prime casualties of Zero-Click AI Answers and AI chat shifts."
              )}
            </p>
          </button>
        </div>
      </section>

      {/* Live Domain Age Checker (RDAP + DNSRobot Shortcut) */}
      <section
        id="domain-section-age-checker"
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 scroll-mt-20"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {tr(
                "Cek & Update Umur Domain Live (RDAP + DNSRobot)",
                "Live Domain Age Checker & Updater (RDAP + DNSRobot)"
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                "Periksa tanggal registrasi, umur domain, tanggal expired, dan registrar secara langsung via RDAP (otomatis memperbarui baris di stok bila domain ada di daftar) atau buka langsung di",
                "Check registration date, age, expiry date, and registrar live via RDAP (auto-updates matching stock rows) or open directly on"
              )}{" "}
              <span className="font-mono text-slate-700">dnsrobot.net</span>.
            </p>
          </div>
          <a
            href={buildDnsRobotUrl(checkDomainInput || "test.com")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            {tr("Buka DNSRobot", "Open DNSRobot")} (
            {checkDomainInput.trim() || "test.com"})
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCheckDropdownOpen(false);
            runLiveDomainAgeCheck(checkDomainInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div ref={checkBoxRef} className="relative flex-1 min-w-0">
            <input
              type="text"
              maxLength={253}
              value={checkDomainInput}
              onFocus={() => setCheckDropdownOpen(true)}
              onChange={(e) => {
                const val = e.target.value;
                setCheckDomainInput(val);
                setCheckDropdownOpen(true);
                if (!val.trim()) {
                  lastAutoCheckedRef.current = "";
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setCheckDropdownOpen(false);
              }}
              placeholder={tr(
                "Ketik domain apa saja, misal: test.com atau calculator.my.id",
                "Enter any domain, e.g., example.com or calculator.net"
              )}
              autoComplete="off"
              className="w-full px-3 pr-8 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
            {checkDomainInput && (
              <button
                type="button"
                aria-label={tr("Hapus input domain", "Clear domain input")}
                onClick={() => {
                  setCheckDomainInput("");
                  lastAutoCheckedRef.current = "";
                  setCheckDropdownOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {checkDropdownOpen && checkDomainInput.trim() && checkSuggestions.length > 0 && (
              <div
                role="listbox"
                aria-label={tr("Saran domain", "Domain suggestions")}
                className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-md shadow-lg overflow-hidden divide-y divide-slate-100"
              >
                {checkSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      setCheckDomainInput(s.domain);
                      setCheckDropdownOpen(false);
                      runLiveDomainAgeCheck(s.domain);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-900 block truncate">
                        {s.domain}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">
                        {s.niche} · {s.registrar}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-700 shrink-0">
                      {tr("Cek RDAP", "Check RDAP")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!checkDomainInput.trim() || checkingDomain !== null}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                checkingDomain &&
                checkingDomain === checkDomainInput.trim().toLowerCase()
                  ? "animate-spin"
                  : ""
              }`}
            />
            {tr("Cek & Update Live", "Check & Live Update")}
          </button>
        </form>

        {liveCheckError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs text-red-800">
            <span>{liveCheckError.message}</span>
            <a
              href={liveCheckError.dnsrobotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-red-900 underline shrink-0"
            >
              {tr("Cek di DNSRobot", "Check on DNSRobot")}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {liveCheckResult && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  {liveCheckResult.domain}
                </span>
                <span className="text-xs text-slate-500">
                  {tr("Sumber:", "Source:")} {liveCheckResult.source}
                </span>
                {liveCheckResult.updatedInStock && (
                  <span className="text-xs font-medium text-emerald-700">
                    · {tr("Stok diperbarui", "Stock updated")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!liveCheckResult.updatedInStock && (
                  <button
                    type="button"
                    onClick={() => {
                      applyLiveRdapToStock(liveCheckResult, true);
                      setLiveCheckResult((prev) =>
                        prev ? { ...prev, updatedInStock: true } : null
                      );
                      setImportFeedback(
                        tr(
                          `Domain ${liveCheckResult.domain} berhasil ditambahkan ke daftar stok dengan data RDAP terbaru.`,
                          `Domain ${liveCheckResult.domain} added to stock with latest RDAP data.`
                        )
                      );
                      setTimeout(() => setImportFeedback(null), 4000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {tr("Tambah ke Stok", "Add to Stock")}
                  </button>
                )}
                <a
                  href={liveCheckResult.dnsrobotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded transition-colors"
                >
                  {tr("Verifikasi di DNSRobot", "Verify on DNSRobot")}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
              <div>
                <p className="text-slate-500">
                  {tr("Tanggal Daftar", "Registered")}
                </p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">
                  {liveCheckResult.registered || "-"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{tr("Umur Domain", "Age")}</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">
                  {formatNumber(liveCheckResult.ageDays)}{" "}
                  {tr("hari", "days")}
                  {liveCheckResult.ageYears > 0
                    ? ` (${liveCheckResult.ageYears} ${tr("thn", "yr")})`
                    : ""}
                </p>
              </div>
              <div>
                <p className="text-slate-500">
                  {tr("Tanggal Expired", "Expires")}
                </p>
                <p
                  className={`font-mono font-semibold mt-0.5 ${
                    liveCheckResult.daysToExpiry <= 60
                      ? "text-red-700"
                      : "text-slate-900"
                  }`}
                >
                  {liveCheckResult.expires || "-"} ({liveCheckResult.daysToExpiry}
                  {tr("h", "d")})
                </p>
              </div>
              <div>
                <p className="text-slate-500">Registrar</p>
                <p className="font-medium text-slate-900 mt-0.5 truncate">
                  {liveCheckResult.registrar || "-"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">
                  {tr("Arsip Wayback", "Wayback Archive")}
                </p>
                <p className="font-mono font-medium text-slate-900 mt-0.5">
                  {liveCheckResult.firstArchived
                    ? `${liveCheckResult.firstArchived}${
                        liveCheckResult.archivedBeforeRegistration === "yes"
                          ? tr(" (Pra-Reg)", " (Pre-Reg)")
                          : ""
                      }`
                    : tr("Tidak terdeteksi / skip", "Not detected / skipped")}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Inventory Table */}
      <section
        id="domain-section-toolbar"
        className="bg-white border border-slate-200 rounded-lg scroll-mt-20"
      >
        <div className="p-5 border-b border-slate-200 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {tr(
                  "Inventaris Stok Domain, Skor AdSense & Peringatan Risiko",
                  "Domain Stock Inventory, AdSense Scores & Risk Alerts"
                )}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  'Menampilkan 4 nilai kelayakan (skala 1–10) dan 3 peringatan risiko (Demonetisasi, Deindex Google, Legal Reasons). Klik "Rincian Risiko" pada baris domain untuk membaca alasan lengkapnya.',
                  'Shows 4 feasibility scores (1–10 scale) and 3 risk alerts (Demonetization, Google Deindex, Legal Reasons). Click "Risk & Score Details" on any row to expand full diagnostics.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBatchFootprintTop5}
                disabled={
                  batchFootprintProgress !== null ||
                  auditingFootprintDomain !== null ||
                  filteredDomains.length === 0
                }
                title={tr(
                  "Audit teknis DNS/SSL/Parkir/AdSense secara aman untuk 5 domain teratas yang tampil",
                  "Safely audit DNS/SSL/Parking/AdSense for top 5 visible domains"
                )}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Activity
                  className={`w-3.5 h-3.5 ${
                    batchFootprintProgress ? "animate-spin" : ""
                  }`}
                />
                {batchFootprintProgress
                  ? `Footprint ${batchFootprintProgress.done}/${batchFootprintProgress.total}`
                  : tr("Audit Footprint 5 Teratas", "Audit Top 5 Footprints")}
              </button>
              <button
                type="button"
                onClick={handleBatchGroundingTop5}
                disabled={
                  batchGroundingProgress !== null ||
                  groundingLoadingDomain !== null ||
                  filteredDomains.length === 0
                }
                title={tr(
                  "Cek Cepat SERP Grounding (Estimasi Non-Eksak, Cache 6 Jam) maksimal 5 domain teratas",
                  "Quick SERP Grounding Check (Non-Exact Estimate, 6h Cache) max top 5 domains"
                )}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {batchGroundingProgress ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {batchGroundingProgress
                  ? `Grounding ${batchGroundingProgress.done}/${batchGroundingProgress.total}`
                  : tr("Cek SERP (Maks 5)", "Check SERP (Max 5)")}
              </button>
              <button
                type="button"
                onClick={() => setShowGscModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                {tr("Impor Metrik GSC", "Import GSC Metrics")}
              </button>
              <button
                type="button"
                onClick={handleBatchSyncTopVisible}
                disabled={batchSyncProgress !== null || filteredDomains.length === 0}
                title={tr(
                  "Cek dan perbarui umur domain untuk 10 domain teratas yang tampil di tabel",
                  "Check and update domain age for top 10 visible rows"
                )}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    batchSyncProgress ? "animate-spin" : ""
                  }`}
                />
                {batchSyncProgress
                  ? `Sync RDAP ${batchSyncProgress.done}/${batchSyncProgress.total}`
                  : tr("Update Umur 10 Teratas", "Update Age Top 10")}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {tr("Ekspor CSV", "Export CSV")}
              </button>
              <button
                type="button"
                onClick={handleExportD1Json}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                JSON D1
              </button>
              <button
                type="button"
                onClick={handleResetStock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tr("Muat Contoh (204)", "Load Examples (204)")}
              </button>
              <button
                type="button"
                onClick={() => setShowImportForm((prev) => !prev)}
                className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {tr("Impor CSV / Domain Baru", "Import CSV / New Domains")}
              </button>
            </div>
          </div>

          {/* Filters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div ref={searchBoxRef} className="lg:col-span-3 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearchDropdownOpen(false);
                  }
                }}
                placeholder={tr(
                  "Cari domain, registrar, atau risiko...",
                  "Search domain, registrar, or risk..."
                )}
                autoComplete="off"
                className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={tr("Hapus pencarian domain", "Clear domain search")}
                  onClick={() => {
                    setSearchQuery("");
                    setSearchDropdownOpen(false);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {searchDropdownOpen && searchQuery.trim() && (
                <div
                  role="listbox"
                  aria-label={tr("Hasil pencarian cepat domain", "Instant domain lookup results")}
                  className="absolute left-0 right-0 sm:w-[340px] top-full mt-1 z-30 bg-white border border-slate-200 rounded-md shadow-lg overflow-hidden"
                >
                  {searchSuggestions.length > 0 ? (
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                      {searchSuggestions.map((s) => {
                        const evalRes = evaluationMap.get(s.domain);
                        const hiddenByFilter = !filteredIdSet.has(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => {
                              if (hiddenByFilter) {
                                setExtensionFilter("all");
                                setNicheFilter("all");
                                setStatusFilter("all");
                                setExpiryHistoryFilter("all");
                                setRiskFilter("all");
                                setAiResilienceFilter("all");
                                setTrackerFilter("all");
                              }
                              setSearchQuery(s.domain);
                              setExpandedDomainId(s.id);
                              setSearchDropdownOpen(false);
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-start justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-xs font-semibold text-slate-900 block truncate">
                                {s.domain}
                              </span>
                              <span className="text-[11px] text-slate-500 block truncate">
                                {s.niche} · {tr("Sisa", "Exp")} {s.daysToExpiry}d
                              </span>
                              {hiddenByFilter && (
                                <span className="text-[10px] font-medium text-amber-700 block">
                                  {tr(
                                    "Tersembunyi oleh filter aktif — klik untuk tampilkan",
                                    "Hidden by active filter — click to show"
                                  )}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                              L{evalRes?.effectiveLevel ?? 0} · AdS {s.scores.adsenseApproval}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-slate-500">
                      {tr(
                        `Tidak ada domain cocok di stok untuk "${searchQuery.trim()}".`,
                        `No stock domain matches "${searchQuery.trim()}".`
                      )}
                    </div>
                  )}

                  {isCompleteDomainQuery(searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = searchQuery.trim();
                        setSearchDropdownOpen(false);
                        setCheckDomainInput(target);
                        runLiveDomainAgeCheck(target);
                        document
                          .getElementById("domain-section-age-checker")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 border-t border-emerald-200 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">
                        {tr("Cek RDAP live:", "Live RDAP lookup:")}{" "}
                        <strong className="font-mono">{searchQuery.trim().toLowerCase()}</strong>
                      </span>
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <select
                value={extensionFilter}
                onChange={(e) => setExtensionFilter(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="all">{tr("Semua Ekstensi", "All TLDs")}</option>
                <option value=".web.id">.web.id</option>
                <option value=".my.id">.my.id</option>
                <option value=".biz.id">.biz.id</option>
                <option value=".com">.com</option>
                <option value="other">
                  {tr("Lainnya (.site/.space)", "Others (.site/.space)")}
                </option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={nicheFilter}
                onChange={(e) =>
                  setNicheFilter(e.target.value as "all" | DomainNicheCluster)
                }
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                {NICHE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === "all"
                      ? tr("Semua Niche", "All Niches")
                      : isEn
                      ? NICHE_EN_MAP[opt]
                      : opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={expiryHistoryFilter}
                onChange={(e) =>
                  setExpiryHistoryFilter(
                    e.target.value as ExpiryAndHistoryFilter
                  )
                }
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="all">
                  {tr("Semua Umur & Expired", "All Ages & Expiry")}
                </option>
                <option value="expiring-60">
                  {tr("Alert: Expired ≤ 60 Hari", "Alert: Expires ≤ 60 Days")}
                </option>
                <option value="expiring-120">
                  {tr("Pantau: Expired ≤ 120 Hari", "Watch: Expires ≤ 120 Days")}
                </option>
                <option value="aged-365">
                  {tr("Umur Domain ≥ 1 Tahun", "Domain Age ≥ 1 Year")}
                </option>
                <option value="dropped-archive">
                  {tr(
                    "Pernah Diarsip Pra-Reg (Drop)",
                    "Pre-Registration Archive (Drop)"
                  )}
                </option>
              </select>
            </div>

            <div className="lg:col-span-3 grid grid-cols-2 gap-2">
              <select
                value={riskFilter}
                onChange={(e) =>
                  setRiskFilter(e.target.value as RiskFilterMode)
                }
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="all">
                  {tr("Semua Profil Risiko", "All Risk Profiles")}
                </option>
                <option value="clean-only">
                  {tr("Bersih (Semua Rendah)", "Clean (All Low Risk)")}
                </option>
                <option value="demonetization-high">
                  {tr("Demonetisasi Tinggi", "High Demonetization")}
                </option>
                <option value="deindex-high">
                  {tr("Deindex Tinggi", "High Deindex Risk")}
                </option>
                <option value="legal-high">
                  {tr("Legal Tinggi", "High Legal Risk")}
                </option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="expiry-asc">
                  {tr("Urut: Segera Expired", "Sort: Expiring Soon")}
                </option>
                <option value="urgency-desc">
                  {tr("Urut: Urgency Tertinggi", "Sort: Highest Urgency")}
                </option>
                <option value="level-desc">
                  {tr("Urut: Checkpoint Tertinggi", "Sort: Highest Checkpoint")}
                </option>
                <option value="ai-desc">
                  {tr("Urut: Paling Tahan AI", "Sort: Most AI Resilient")}
                </option>
                <option value="ai-asc">
                  {tr("Urut: Paling Rentan AI", "Sort: Most AI Vulnerable")}
                </option>
                <option value="growth-desc">
                  {tr("Urut: Tumbuh AdSense", "Sort: AdSense Growth")}
                </option>
                <option value="approval-desc">
                  {tr("Urut: Lolos AdSense", "Sort: AdSense Approval")}
                </option>
                <option value="speed-desc">
                  {tr("Urut: Cepat Dibuat", "Sort: Build Speed")}
                </option>
                <option value="age-desc">
                  {tr("Urut: Umur Tertua", "Sort: Oldest Age")}
                </option>
                <option value="alpha-asc">
                  {tr("Urut: Nama A–Z", "Sort: Name A–Z")}
                </option>
              </select>
            </div>
          </div>

          {importFeedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800">
              {importFeedback}
            </div>
          )}
        </div>

        {/* Batch CSV / Plain Domain Import */}
        {showImportForm && (
          <form
            onSubmit={handleImportDomains}
            className="p-5 bg-slate-50 border-b border-slate-200 space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr(
                  "Tempel Baris CSV Lengkap (domain,status,registered,age_days,...) atau Daftar Nama Domain Biasa",
                  "Paste Full CSV Rows (domain,status,registered,age_days,...) or a Plain List of Domains"
                )}
              </label>
              <textarea
                rows={4}
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder={
                  tr(
                    "Satu domain per baris (mis. myblog.com) atau baris CSV lengkap:\ncontoh.com,ok,2026-12-14,4,0,2027-12-14,362,Registrar Anda,1,,no",
                    "One domain per line (e.g. myblog.com) or full CSV rows:\nexample.com,ok,2026-12-14,4,0,2027-12-14,362,Your Registrar,1,,no"
                  )
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExistingOnImport}
                  onChange={(e) => setReplaceExistingOnImport(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span>
                  {tr(
                    "Ganti seluruh daftar yang ada (hapus stok contoh / lama)",
                    "Replace entire existing list (remove example / old domains)"
                  )}
                </span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportForm(false);
                    setReplaceExistingOnImport(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  {tr("Batal", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
                >
                  {replaceExistingOnImport
                    ? tr("Ganti & Impor Domain", "Replace & Import")
                    : tr("Proses Impor", "Import Domains")}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Table Status Line */}
        <div className="px-5 py-2.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              {tr(
                `Menampilkan ${formatNumber(filteredDomains.length)} dari ${formatNumber(domains.length)} domain`,
                `Showing ${formatNumber(filteredDomains.length)} of ${formatNumber(domains.length)} domains`
              )}
            </span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | DomainStockStatus)
              }
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="all">
                {tr("Semua Status Garap", "All Work Statuses")}
              </option>
              <option value="priority">
                {tr("Hanya Prioritas Garap", "Priority Build Only")}
              </option>
              <option value="available">
                {tr("Hanya Tersedia (Siap)", "Available (Ready) Only")}
              </option>
              <option value="in-use">
                {tr("Hanya Sudah Dipakai", "In Use Only")}
              </option>
              <option value="risk-skip">
                {tr("Hanya Waspada / Skip", "Caution / Skip Only")}
              </option>
            </select>
            <select
              value={aiResilienceFilter}
              onChange={(e) =>
                setAiResilienceFilter(e.target.value as AiResilienceFilterMode)
              }
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="all">
                {tr("Semua Ketahanan Era AI", "All AI-Era Resilience")}
              </option>
              <option value="high">
                {tr("Kebal / Tinggi (8–10)", "Resilient / High (8–10)")}
              </option>
              <option value="medium">
                {tr("Sedang / Wajib Pivot (5–7)", "Moderate / Must Pivot (5–7)")}
              </option>
              <option value="low">
                {tr("Alert: Rentan Tergerus AI (1–4)", "Alert: AI Vulnerable (1–4)")}
              </option>
            </select>
            <select
              value={trackerFilter}
              onChange={(e) =>
                setTrackerFilter(e.target.value as TrackerFilterMode)
              }
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="all">
                {tr("Semua Checkpoint & SERP", "All Checkpoints & SERP")}
              </option>
              <option value="L0">
                {tr("Level 0 (Parkir / Kosong)", "Level 0 (Parked / Empty)")}
              </option>
              <option value="L1">
                {tr("Level 1 (Fondasi Teknis)", "Level 1 (Tech Foundation)")}
              </option>
              <option value="L2-3">
                {tr("Level 2–3 (Siap Indeks / AdSense)", "Level 2–3 (Index / AdSense Ready)")}
              </option>
              <option value="L4-5">
                {tr("Level 4–5 (AdSense Aktif / Skala)", "Level 4–5 (AdSense Live / Scale)")}
              </option>
              <option value="stale">
                {tr("Stale Alert (> 14 Hari)", "Stale Alert (> 14 Days)")}
              </option>
              <option value="do-not-renew">
                {tr("Verdict: Jangan Perpanjang", "Verdict: Do Not Renew")}
              </option>
            </select>
          </div>

          {(searchQuery ||
            extensionFilter !== "all" ||
            nicheFilter !== "all" ||
            statusFilter !== "all" ||
            expiryHistoryFilter !== "all" ||
            riskFilter !== "all" ||
            aiResilienceFilter !== "all" ||
            trackerFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setExtensionFilter("all");
                setNicheFilter("all");
                setStatusFilter("all");
                setExpiryHistoryFilter("all");
                setRiskFilter("all");
                setAiResilienceFilter("all");
                setTrackerFilter("all");
              }}
              className="text-emerald-700 font-medium hover:underline"
            >
              {tr("Reset Semua Filter", "Reset All Filters")}
            </button>
          )}
        </div>

        {/* Table Content */}
        {domains.length === 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-4">
            <Globe className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="max-w-lg mx-auto">
              <p className="text-sm font-semibold text-slate-900">
                {tr(
                  "Workspace Domain Anda Masih Kosong",
                  "Your Domain Workspace Is Empty"
                )}
              </p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {tr(
                  "Tambahkan satu nama domain cepat di bawah, tempel banyak domain sekaligus / CSV, atau muat data contoh jika hanya ingin mencoba fitur.",
                  "Add a single domain below, paste multiple domains / CSV at once, or load the example dataset to explore."
                )}
              </p>
            </div>
            <form
              onSubmit={handleQuickAddSingleDomain}
              className="max-w-md mx-auto flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={quickSingleDomain}
                onChange={(e) => setQuickSingleDomain(e.target.value)}
                placeholder={tr("contoh: mynicheblog.com", "e.g., mynicheblog.com")}
                className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              <button
                type="submit"
                className="btn-cta-accent px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap"
              >
                {tr("Tambah Domain", "Add Domain")}
              </button>
            </form>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowImportForm(true)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
              >
                {tr("Tempel Banyak Domain / CSV", "Paste Multiple Domains / CSV")}
              </button>
              <button
                type="button"
                onClick={handleResetStock}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 underline"
              >
                {tr("Atau muat data contoh (204 domain)", "Or load example dataset (204 domains)")}
              </button>
            </div>
          </div>
        ) : filteredDomains.length === 0 ? (
          <div className="p-10 text-center">
            <Globe className="w-6 h-6 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800">
              {tr(
                "Tidak ada domain yang sesuai dengan kombinasi filter ini.",
                "No domains match the current filter combination."
              )}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {tr(
                `Reset filter untuk melihat kembali seluruh ${domains.length} domain inventaris Anda.`,
                `Reset filters to view all ${domains.length} domains in your inventory.`
              )}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[760px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">
                    {tr("Domain & Data WHOIS", "Domain & WHOIS Data")}
                  </th>
                  <th className="py-3 px-4 w-[165px]">
                    {tr("Status", "Status")}
                  </th>
                  <th className="py-3 px-5 text-right w-[230px]">
                    {tr("Aksi", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="domain-table-body text-sm">
                {filteredDomains.map((item, rowIndex) => {
                  const rowToneClass =
                    rowIndex % 2 === 0 ? "domain-row-even" : "domain-row-odd";
                  const isExpiringUrgent = item.daysToExpiry <= 60;
                  const isExpiringWatch =
                    item.daysToExpiry > 60 && item.daysToExpiry <= 120;
                  const isExpanded = expandedDomainId === item.id;
                  const statusMeta = STATUS_META[item.status];
                  const trackerState = trackerByDomain[item.domain];
                  const evalRes =
                    evaluationMap.get(item.domain) ??
                    evaluateDomainProgress(item, trackerState, isEn);
                  const fp = trackerState?.footprint ?? null;
                  const serp = trackerState?.serp;
                  const isAuditingThis = auditingFootprintDomain === item.domain;
                  const googleUrls = buildGoogleSearchUrls(
                    item.domain,
                    serp?.mainKeyword || deriveDefaultKeywordFromDomain(item)
                  );

                  return (
                    <React.Fragment key={item.id}>
                      <tr className={`${rowToneClass} transition-colors align-top`}>
                        {/* Col 1: Consolidated Domain & WHOIS + Read-only Niche, Scores, Risks, AI Alert & Tracker Status */}
                        <td className="py-3.5 px-5 min-w-0">
                          {/* Row 1: Domain + Copy + Niche + Expand Toggle */}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono font-semibold text-slate-900 text-sm sm:text-[15px]">
                                {item.domain}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyDomain(item.domain)}
                                title={tr("Salin nama domain", "Copy domain name")}
                                className="p-1 text-slate-400 hover:text-slate-800 rounded transition-colors"
                              >
                                {copiedDomain === item.domain ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            <span className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                              {isEn ? NICHE_EN_MAP[item.niche] || item.niche : item.niche}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedDomainId(isExpanded ? null : item.id)
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline ml-auto"
                            >
                              {isExpanded ? (
                                <>
                                  {tr(
                                    "Tutup Rincian",
                                    "Hide Details"
                                  )}
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  {tr(
                                    "Rincian Risiko & Skor",
                                    "Risk & Score Details"
                                  )}
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          </div>

                          {/* Row 2: WHOIS (left) + Concept & Tracker Summary (right) */}
                          <div className="mt-2 grid grid-cols-1 xl:grid-cols-12 gap-x-5 gap-y-2 text-xs">
                            <div className="xl:col-span-5 space-y-0.5 tabular-nums">
                              <p
                                className={
                                  isExpiringUrgent
                                    ? "font-semibold expiry-alert-text"
                                    : isExpiringWatch
                                    ? "font-medium text-amber-700"
                                    : "text-slate-600"
                                }
                              >
                                {isExpiringUrgent ? "ALERT EXPIRED: " : "Exp: "}
                                <span className="font-mono">
                                  {item.expires || "-"}
                                </span>{" "}
                                ({item.daysToExpiry} {tr("hari", "days")})
                              </p>
                              <p className="text-slate-500">
                                Reg: <span className="font-mono">{item.registered || "-"}</span>{" "}
                                <span aria-hidden="true">·</span>{" "}
                                {tr("Umur", "Age")}{" "}
                                <span className="font-mono">
                                  {item.ageDays}
                                  {tr("h", "d")}
                                </span>
                                {item.ageYears > 0
                                  ? ` (${item.ageYears} ${tr("thn", "yr")})`
                                  : ""}
                              </p>
                              <p className="text-slate-400 truncate">
                                {item.registrar || "-"}
                              </p>
                              {item.archivedBeforeRegistration === "yes" && (
                                <p className="text-amber-700 font-medium">
                                  {tr("Arsip Pra-Reg:", "Pre-Reg Archive:")}{" "}
                                  {item.firstArchived || tr("Ya", "Yes")} (Drop)
                                </p>
                              )}
                              <div className="pt-0.5 flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => runLiveDomainAgeCheck(item.domain)}
                                  disabled={checkingDomain !== null}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-emerald-700 disabled:opacity-50"
                                >
                                  <RefreshCw
                                    className={`w-3 h-3 ${
                                      checkingDomain === item.domain
                                        ? "animate-spin"
                                        : ""
                                    }`}
                                  />
                                  {checkingDomain === item.domain
                                    ? tr("Mengecek...", "Checking...")
                                    : tr("Update Umur", "Update Age")}
                                </button>
                                <a
                                  href={buildDnsRobotUrl(item.domain)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                                >
                                  DNSRobot
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                                {syncedDomains[item.domain] && (
                                  <span className="text-[11px] text-emerald-700">
                                    {tr("Tersinkron", "Synced")}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="xl:col-span-7 space-y-1.5 min-w-0">
                              <p className="text-slate-600 leading-relaxed">
                                {item.suggestedConcept}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                                <span className="font-semibold text-slate-900">
                                  {isEn
                                    ? LEVEL_EN_MAP[evalRes.levelLabel] || evalRes.levelLabel
                                    : evalRes.levelLabel}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span
                                  className={`font-semibold ${
                                    evalRes.urgencyScore >= 75
                                      ? "expiry-alert-text"
                                      : evalRes.urgencyScore >= 55
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  U:{evalRes.urgencyScore}/100
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-slate-600">
                                  SERP:{" "}
                                  <span className="font-medium text-slate-800">
                                    {isEn
                                      ? SERP_STATUS_EN_MAP[evalRes.serpStatus] ||
                                        evalRes.serpStatus
                                      : evalRes.serpStatus}
                                  </span>
                                  {" "}({isEn
                                    ? CONFIDENCE_EN_MAP[evalRes.serpConfidenceLabel] ||
                                      evalRes.serpConfidenceLabel
                                    : evalRes.serpConfidenceLabel}
                                  {evalRes.indexRatio !== null
                                    ? ` · ${Math.round(evalRes.indexRatio * 100)}%`
                                    : ""})
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span
                                  className={`font-medium ${
                                    evalRes.renewalVerdict === "Jangan Perpanjang"
                                      ? "text-red-700"
                                      : evalRes.renewalVerdict ===
                                        "Prioritas Garap / Perpanjang"
                                      ? "text-emerald-700"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {isEn
                                    ? VERDICT_EN_MAP[evalRes.renewalVerdict] ||
                                      evalRes.renewalVerdict
                                    : evalRes.renewalVerdict}
                                  {evalRes.isStale ? " · Stale" : ""}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Row 3: Scannable High-Contrast Side-by-Side Metric Columns (4 Scores, 3 Risks, AI Resilience Alert) */}
                          <div className="mt-2.5 pt-2.5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2 text-[11px] tabular-nums">
                            {/* Column A: 4 Viability Scores */}
                            <div className="md:col-span-4 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 min-w-0">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                                {tr("Skor Kelayakan", "Viability Scores")}
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                                <div className="flex items-center justify-between gap-1.5 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    {tr("Cepat", "Speed")}
                                  </span>
                                  <span className={`font-bold ${getScoreColorClass(item.scores.buildSpeed)}`}>
                                    {item.scores.buildSpeed}/10
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-1.5 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    {tr("Mudah", "Ease")}
                                  </span>
                                  <span className={`font-bold ${getScoreColorClass(item.scores.buildEase)}`}>
                                    {item.scores.buildEase}/10
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-1.5 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    {tr("Lolos", "AdS")}
                                  </span>
                                  <span className={`font-bold ${getScoreColorClass(item.scores.adsenseApproval)}`}>
                                    {item.scores.adsenseApproval}/10
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-1.5 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    {tr("Tumbuh", "Rev")}
                                  </span>
                                  <span className={`font-bold ${getScoreColorClass(item.scores.adsenseRevenueGrowth)}`}>
                                    {item.scores.adsenseRevenueGrowth}/10
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Column B: 3 Risks */}
                            <div className="md:col-span-4 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 min-w-0">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                                {tr("Risiko", "Risks")}
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    {tr("Demonetisasi", "Demonetization")}
                                  </span>
                                  <span className={`font-semibold shrink-0 ${getRiskColorClass(item.risks.demonetization.level)}`}>
                                    {isEn
                                      ? RISK_EN_MAP[item.risks.demonetization.level]
                                      : item.risks.demonetization.level}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    Deindex
                                  </span>
                                  <span className={`font-semibold shrink-0 ${getRiskColorClass(item.risks.deindex.level)}`}>
                                    {isEn
                                      ? RISK_EN_MAP[item.risks.deindex.level]
                                      : item.risks.deindex.level}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <span className="text-slate-700 font-medium">
                                    Legal
                                  </span>
                                  <span className={`font-semibold shrink-0 ${getRiskColorClass(item.risks.legal.level)}`}>
                                    {isEn
                                      ? RISK_EN_MAP[item.risks.legal.level]
                                      : item.risks.legal.level}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Column C: AI Answer & Chat Resilience Alert (neutral surface + colored dot/badge, full wrap) */}
                            <div className="md:col-span-4 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                    item.aiResilience.level === "Kebal / Tinggi"
                                      ? "ai-badge-high"
                                      : item.aiResilience.level === "Sedang (Perlu Pivot)"
                                      ? "ai-badge-medium"
                                      : "ai-badge-low"
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      item.aiResilience.level === "Kebal / Tinggi"
                                        ? "ai-dot-high"
                                        : item.aiResilience.level === "Sedang (Perlu Pivot)"
                                        ? "ai-dot-medium"
                                        : "ai-dot-low"
                                    }`}
                                  />
                                  {getAiResilienceShortTag(item.aiResilience.level, isEn)}
                                </span>
                                <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                                  {item.aiResilience.score}/10
                                </span>
                              </div>
                              <p className="text-slate-700 whitespace-normal break-words leading-snug">
                                {item.aiResilience.headlineAlert}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Col 2: Status (Selectable dropdown) */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(
                                item.id,
                                e.target.value as DomainStockStatus
                              )
                            }
                            aria-label={`Status ${item.domain}`}
                            className={`w-full min-w-[140px] px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600 ${statusMeta.className}`}
                          >
                            <option value="priority">
                              {isEn ? STATUS_EN_MAP.priority : "Prioritas Garap"}
                            </option>
                            <option value="available">
                              {isEn ? STATUS_EN_MAP.available : "Tersedia (Siap)"}
                            </option>
                            <option value="in-use">
                              {isEn ? STATUS_EN_MAP["in-use"] : "Sudah Dipakai"}
                            </option>
                            <option value="risk-skip">
                              {isEn ? STATUS_EN_MAP["risk-skip"] : "Waspada / Skip"}
                            </option>
                          </select>
                        </td>

                        {/* Col 3: All Actions (Primary + Tracker Checks) */}
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex flex-col items-end gap-2">
                            <div className="inline-flex items-center gap-1.5">
                              {item.strategyType === "Micro-Tool Magnet" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onGoToWidget(
                                      `${item.domain} — ${item.suggestedConcept}`,
                                      item.niche
                                    )
                                  }
                                  title={tr(
                                    "Buat micro-tool untuk domain ini",
                                    "Build micro-tool for this domain"
                                  )}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                  Tool
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  onGoToBrief(
                                    tr(
                                      `Artikel Pilar Utama untuk ${item.domain}: ${item.suggestedConcept}`,
                                      `Core Pillar Article for ${item.domain}: ${item.suggestedConcept}`
                                    ),
                                    item.niche
                                  )
                                }
                                title={tr(
                                  "Susun brief artikel pilar",
                                  "Build pillar article brief"
                                )}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                Brief
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onCheckAiRisk(
                                    `${item.suggestedConcept} (${item.domain})`,
                                    item.niche
                                  )
                                }
                                title={tr(
                                  "Cek risiko terhadap AI Search",
                                  "Check AI Search replacement risk"
                                )}
                                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDomain(item.id)}
                                aria-label={tr(
                                  `Hapus ${item.domain}`,
                                  `Delete ${item.domain}`
                                )}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="inline-flex flex-wrap justify-end items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => onRunFootprintAudit(item.domain)}
                                disabled={auditingFootprintDomain !== null}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-emerald-700 disabled:opacity-50"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${
                                    isAuditingThis ? "animate-spin" : ""
                                  }`}
                                />
                                {isAuditingThis
                                  ? tr("Audit...", "Auditing...")
                                  : "Footprint"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onRunSerpGrounding(
                                    item,
                                    serp?.mainKeyword ||
                                      deriveDefaultKeywordFromDomain(item),
                                    false
                                  )
                                }
                                disabled={groundingLoadingDomain !== null}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 hover:underline disabled:opacity-50"
                              >
                                <Sparkles className="w-3 h-3" />
                                {groundingLoadingDomain === item.domain
                                  ? "Grounding..."
                                  : "Grounding"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSerpModalItem(item)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                              >
                                <Activity className="w-3 h-3" />
                                SERP/GSC
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Full Detail Row: 4 Scores Breakdown + 3 Explicit Risk Reasons + AI Era Resilience + Webmaster Footprint & SERP */}
                      {isExpanded && (
                        <tr className={`${rowToneClass} domain-row-expanded transition-colors`}>
                          <td colSpan={3} className="px-5 py-4 border-t border-slate-200/70 space-y-4">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                              {/* Left: 4 Scores Meter */}
                              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-4 space-y-3">
                                <h4 className="text-xs font-semibold text-slate-900">
                                  {tr(
                                    `Evaluasi 4 Nilai Kelayakan: ${item.domain}`,
                                    `4 Viability Scores Breakdown: ${item.domain}`
                                  )}
                                </h4>
                                <div className="space-y-2.5 text-xs">
                                  {(
                                    [
                                      {
                                        label: tr(
                                          "Kecepatan Pembuatan Konten/Tools",
                                          "Content / Micro-Tool Build Speed"
                                        ),
                                        val: item.scores.buildSpeed,
                                      },
                                      {
                                        label: tr(
                                          "Kemudahan Pembuatan Konten/Tools",
                                          "Content / Micro-Tool Build Ease"
                                        ),
                                        val: item.scores.buildEase,
                                      },
                                      {
                                        label: tr(
                                          "Kemudahan Persetujuan AdSense",
                                          "AdSense Approval Ease"
                                        ),
                                        val: item.scores.adsenseApproval,
                                      },
                                      {
                                        label: tr(
                                          "Kemudahan Pertumbuhan Pendapatan AdSense",
                                          "AdSense Revenue Growth Potential"
                                        ),
                                        val: item.scores.adsenseRevenueGrowth,
                                      },
                                    ] as const
                                  ).map((metric) => (
                                    <div key={metric.label} className="space-y-1">
                                      <div className="flex items-center justify-between">
                                        <span className="text-slate-600">
                                          {metric.label}
                                        </span>
                                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                                          {metric.val} / 10
                                        </span>
                                      </div>
                                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full ${
                                            metric.val >= 8
                                              ? "bg-emerald-600"
                                              : metric.val >= 5
                                              ? "bg-slate-600"
                                              : "bg-red-600"
                                          }`}
                                          style={{ width: `${metric.val * 10}%` }}
                                        />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Right: 3 Explicit Risk Reasons */}
                              <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-slate-900">
                                      {tr(
                                        "Risiko Demonetisasi",
                                        "Demonetization Risk"
                                      )}
                                    </span>
                                    <span
                                      className={getRiskColorClass(
                                        item.risks.demonetization.level
                                      )}
                                    >
                                      {isEn
                                        ? RISK_EN_MAP[item.risks.demonetization.level]
                                        : item.risks.demonetization.level}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.risks.demonetization.reason}
                                  </p>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-slate-900">
                                      {tr(
                                        "Risiko Deindex Search",
                                        "Search Deindex Risk"
                                      )}
                                    </span>
                                    <span
                                      className={getRiskColorClass(
                                        item.risks.deindex.level
                                      )}
                                    >
                                      {isEn
                                        ? RISK_EN_MAP[item.risks.deindex.level]
                                        : item.risks.deindex.level}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.risks.deindex.reason}
                                  </p>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-slate-900">
                                      {tr(
                                        "Risiko Legal Reasons",
                                        "Legal & Trademark Risk"
                                      )}
                                    </span>
                                    <span
                                      className={getRiskColorClass(
                                        item.risks.legal.level
                                      )}
                                    >
                                      {isEn
                                        ? RISK_EN_MAP[item.risks.legal.level]
                                        : item.risks.legal.level}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.risks.legal.reason}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* AI Answer & AI Chat Shift Survival Breakdown */}
                            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <Bot className="w-4 h-4 text-slate-700" />
                                  <span className="font-semibold text-slate-900">
                                    {tr(
                                      "Analisis Daya Tahan Era AI Answer & User Pindah ke AI Chat",
                                      "AI-Answer & AI-Chat Migration Resilience Breakdown"
                                    )}
                                  </span>
                                  <span
                                    className={getAiResilienceColorClass(
                                      item.aiResilience.level
                                    )}
                                  >
                                    {isEn
                                      ? AI_RESILIENCE_EN_MAP[item.aiResilience.level]
                                      : item.aiResilience.level}{" "}
                                    ({item.aiResilience.score}/10)
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  {onGoToToolIdeas && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onGoToToolIdeas(
                                          item.domain,
                                          `${isEn ? NICHE_EN_MAP[item.niche] || item.niche : item.niche} — ${item.suggestedConcept}`,
                                          ""
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-800 hover:text-emerald-700 hover:underline"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      {tr(
                                        "Cari Peluang Micro-Tool",
                                        "Find Micro-Tool Ideas"
                                      )}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onCheckAiRisk(
                                        `${item.suggestedConcept} (${item.domain})`,
                                        item.niche
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5" />
                                    {tr(
                                      "Uji Ide Topik di Guard AI",
                                      "Test Topic in AI Guard"
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
                                  <p className="font-semibold text-slate-900">
                                    {tr(
                                      "Ancaman AI Answer (Zero-Click)",
                                      "AI Answer Threat (Zero-Click)"
                                    )}
                                  </p>
                                  <p className="text-slate-600 leading-relaxed">
                                    {item.aiResilience.aiAnswerThreat}
                                  </p>
                                </div>
                                <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
                                  <p className="font-semibold text-slate-900">
                                    {tr(
                                      "Ancaman User Pindah ke AI Chat",
                                      "AI Chat Migration Threat"
                                    )}
                                  </p>
                                  <p className="text-slate-600 leading-relaxed">
                                    {item.aiResilience.aiChatShiftThreat}
                                  </p>
                                </div>
                                <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded space-y-1">
                                  <p className="font-semibold text-emerald-900">
                                    {tr(
                                      "Strategi Bertahan (Wajib Dilakukan)",
                                      "Survival Playbook (Must Execute)"
                                    )}
                                  </p>
                                  <p className="text-emerald-950 leading-relaxed">
                                    {item.aiResilience.survivalPlaybook}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Webmaster Footprint Audit, SERP & Audit History */}
                            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <Activity className="w-4 h-4 text-slate-700" />
                                  <span className="font-semibold text-slate-900">
                                    {tr(
                                      "Webmaster Footprint, SERP & Rekomendasi Eksekusi",
                                      "Webmaster Footprint, SERP & Execution Plan"
                                    )}{" "}
                                    (
                                    {isEn
                                      ? CHECKPOINT_TITLE_EN[evalRes.effectiveLevel]
                                      : CHECKPOINT_META[evalRes.effectiveLevel].title}
                                    )
                                  </span>
                                  <span className="font-mono font-semibold text-slate-800">
                                    · Urgency {evalRes.urgencyScore}/100 (
                                    {evalRes.recommendedMinutes}{" "}
                                    {tr("mnt", "min")})
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onRunFootprintAudit(item.domain)}
                                    disabled={auditingFootprintDomain !== null}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                                  >
                                    <RefreshCw
                                      className={`w-3 h-3 ${
                                        isAuditingThis ? "animate-spin" : ""
                                      }`}
                                    />
                                    {tr("Cek Footprint Live", "Live Footprint Check")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSerpModalItem(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                                  >
                                    {tr("Input / Update SERP", "Input / Update SERP")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onOpenDailyForDomain(item.domain)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
                                  >
                                    <ListChecks className="w-3 h-3" />
                                    {tr(
                                      "Buka di Instruksi Harian",
                                      "Open in Daily Instructions"
                                    )}
                                  </button>
                                  {onOpenBlueprintForDomain && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenBlueprintForDomain(
                                          item.domain,
                                          `${isEn ? NICHE_EN_MAP[item.niche] || item.niche : item.niche} — ${item.suggestedConcept}`
                                        )
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors btn-cta-accent"
                                    >
                                      <Rocket className="w-3 h-3" />
                                      {tr(
                                        "Cetak Biru 2026–2027",
                                        "2026–2027 Blueprint"
                                      )}
                                    </button>
                                  )}
                                  {onOpenVaultForDomain && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenVaultForDomain(item.domain)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors"
                                    >
                                      <FolderSearch className="w-3 h-3" />
                                      {tr(
                                        "Brankas Riset AI",
                                        "AI Research Vault"
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
                                {/* Footprint Matrix */}
                                <div className="lg:col-span-6 p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-900">
                                      {tr(
                                        "Hasil Audit Footprint Teknis",
                                        "Technical Footprint Audit Results"
                                      )}
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-500">
                                      {fp
                                        ? fp.auditedAt.slice(0, 16).replace("T", " ")
                                        : tr("Belum pernah diaudit", "Not audited yet")}
                                    </span>
                                  </div>

                                  {fp ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] tabular-nums">
                                      <div>
                                        <span className="text-slate-500 block">DNS / HTTP</span>
                                        <span className="font-mono font-semibold text-slate-900">
                                          {fp.dnsResolved
                                            ? tr("Aktif", "Active")
                                            : tr("Mati", "Down")}{" "}
                                          · {fp.httpStatus ?? "-"}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500 block">SSL / HTTPS</span>
                                        <span className="font-mono font-semibold text-slate-900">
                                          {fp.sslValid
                                            ? tr("Valid", "Valid")
                                            : tr("Tidak valid", "Invalid")}{" "}
                                          {fp.sslExpiresAt ? `(${fp.sslExpiresAt})` : ""}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500 block">
                                          {tr("Status Parkir", "Parking Status")}
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            fp.isParked
                                              ? "text-red-700"
                                              : "text-emerald-700"
                                          }`}
                                        >
                                          {fp.isParked
                                            ? tr("Ya (Parkir)", "Yes (Parked)")
                                            : tr("Non-Parkir", "Non-Parked")}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500 block">robots.txt</span>
                                        <span className="font-mono text-slate-900">
                                          {fp.robotsTxt.found
                                            ? fp.robotsTxt.blocksAll
                                              ? tr("BLOKIR /", "BLOCKS /")
                                              : tr("Ada (Aman)", "Found (OK)")
                                            : tr("Tidak ada", "Missing")}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500 block">sitemap.xml</span>
                                        <span className="font-mono text-slate-900">
                                          {fp.sitemapXml.found
                                            ? tr(
                                                `Ada (~${fp.sitemapXml.estimatedUrls} URL)`,
                                                `Found (~${fp.sitemapXml.estimatedUrls} URLs)`
                                              )
                                            : tr("Tidak ada", "Missing")}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-slate-500 block">
                                          {tr("ads.txt & Script", "ads.txt & Scripts")}
                                        </span>
                                        <span className="font-mono text-slate-900">
                                          {fp.adsTxt.hasGoogleLine ? "ads.txt OK" : "no ads.txt"} ·{" "}
                                          {fp.scripts.adsbygoogle ? "ads.js" : "-"} ·{" "}
                                          {fp.scripts.gtag ? "gtag" : "-"}
                                        </span>
                                      </div>
                                      <div className="col-span-2 sm:col-span-3 pt-1 border-t border-slate-200">
                                        <span className="text-slate-500">
                                          {tr(
                                            "Halaman Wajib AdSense: ",
                                            "Mandatory AdSense Pages: "
                                          )}
                                        </span>
                                        <span className="font-mono text-slate-900">
                                          About ({fp.requiredPages.about ? tr("Ya", "Yes") : tr("Tidak", "No")}) · Contact (
                                          {fp.requiredPages.contact ? tr("Ya", "Yes") : tr("Tidak", "No")}) · Privacy (
                                          {fp.requiredPages.privacyPolicy ? tr("Ya", "Yes") : tr("Tidak", "No")}) · Disclaimer (
                                          {fp.requiredPages.disclaimer ? tr("Ya", "Yes") : tr("Tidak", "No")})
                                        </span>
                                      </div>
                                      {fp.errors.length > 0 && (
                                        <div className="col-span-2 sm:col-span-3 text-amber-800">
                                          {tr("Log Fail-Soft:", "Fail-Soft Log:")}{" "}
                                          {fp.errors.join(" | ")}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-600">
                                      {tr(
                                        "Jalankan Cek Footprint Live untuk memeriksa DNS, SSL, halaman parkir, robots.txt, sitemap, 4 halaman AdSense, dan ads.txt.",
                                        "Run Live Footprint Check to inspect DNS, SSL, parking pages, robots.txt, sitemap, 4 AdSense pages, and ads.txt."
                                      )}
                                    </p>
                                  )}
                                </div>

                                {/* SERP + Verdict + Short History */}
                                <div className="lg:col-span-6 p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900">
                                      SERP (
                                      {isEn
                                        ? SERP_STATUS_EN_MAP[evalRes.serpStatus] ||
                                          evalRes.serpStatus
                                        : evalRes.serpStatus}
                                      ) &amp; {tr("Riwayat Audit", "Audit History")}
                                    </span>
                                    <div className="flex items-center gap-2 text-[11px]">
                                      <a
                                        href={googleUrls.siteQueryUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-mono text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                      >
                                        site: <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                      <a
                                        href={googleUrls.brandedQueryUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-mono text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                      >
                                        &ldquo;brand&rdquo; <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                      <a
                                        href={googleUrls.mainKeywordUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                      >
                                        Keyword <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    </div>
                                  </div>

                                  <p className="text-[11px] text-slate-700 leading-relaxed">
                                    <strong>
                                      {tr("Rekomendasi", "Verdict")} (
                                      {isEn
                                        ? VERDICT_EN_MAP[evalRes.renewalVerdict] ||
                                          evalRes.renewalVerdict
                                        : evalRes.renewalVerdict}
                                      ):
                                    </strong>{" "}
                                    {evalRes.renewalReason}
                                  </p>

                                  <p className="text-[11px] text-slate-600 tabular-nums">
                                    {tr("Terindeks:", "Indexed:")}{" "}
                                    <strong className="font-mono">
                                      {evalRes.effectiveIndexedCount ?? "-"}
                                      {evalRes.submittedUrlCount
                                        ? ` / ${evalRes.submittedUrlCount}`
                                        : ""}
                                    </strong>{" "}
                                    · {tr("Akurasi:", "Confidence:")}{" "}
                                    <strong>
                                      {isEn
                                        ? CONFIDENCE_EN_MAP[
                                            evalRes.serpConfidenceLabel
                                          ] || evalRes.serpConfidenceLabel
                                        : evalRes.serpConfidenceLabel}
                                    </strong>{" "}
                                    · Branded Pos:{" "}
                                    <strong className="font-mono">
                                      {serp?.brandedPosition ?? "-"}
                                    </strong>{" "}
                                    · AI Overview:{" "}
                                    <strong>{serp?.hasAiOverview ?? "unknown"}</strong>
                                  </p>

                                  {serp?.gscMetrics && (
                                    <p className="text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
                                      GSC: {tr("Klik", "Clicks")}{" "}
                                      {serp.gscMetrics.clicks28d ?? "-"} · Imp{" "}
                                      {serp.gscMetrics.impressions28d ?? "-"} · Pos{" "}
                                      {serp.gscMetrics.avgPosition ?? "-"}
                                      {evalRes.indexRatio !== null
                                        ? ` · ${tr("Rasio", "Ratio")} ${Math.round(
                                            evalRes.indexRatio * 100
                                          )}%`
                                        : ""}
                                    </p>
                                  )}

                                  {serp?.groundingAudit && (
                                    <div className="p-2 bg-white border border-slate-200 rounded space-y-1 text-[11px]">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-amber-800">
                                          {tr(
                                            "Cek Cepat Grounding (Estimasi Non-Eksak)",
                                            "Quick Grounding Check (Non-Exact Estimate)"
                                          )}
                                        </span>
                                        <span className="font-mono text-slate-500">
                                          {serp.groundingAudit.checkedAt.slice(0, 10)}
                                          {serp.groundingAudit.fromCache
                                            ? tr(" · Cache", " · Cached")
                                            : ""}
                                        </span>
                                      </div>
                                      {serp.groundingAudit.error ? (
                                        <p className="text-red-700">
                                          {tr("Fallback Fail-Soft:", "Fail-Soft Fallback:")}{" "}
                                          {serp.groundingAudit.error}
                                        </p>
                                      ) : (
                                        <p className="text-slate-700">
                                          {tr("Kehadiran:", "Presence:")}{" "}
                                          <strong>
                                            {
                                              serp.groundingAudit
                                                .domainPresenceIndication
                                            }
                                          </strong>{" "}
                                          · AIO:{" "}
                                          <strong>
                                            {serp.groundingAudit.aiOverviewRisk}
                                          </strong>{" "}
                                          — {serp.groundingAudit.mainQueryNotes}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {trackerState?.history && trackerState.history.length > 0 && (
                                    <div className="pt-1 border-t border-slate-200 space-y-1">
                                      <p className="text-[11px] font-medium text-slate-700">
                                        {tr(
                                          "Riwayat Audit Terakhir:",
                                          "Latest Audit History:"
                                        )}
                                      </p>
                                      {trackerState.history.slice(0, 3).map((h) => (
                                        <p
                                          key={h.id}
                                          className="text-[11px] text-slate-600 font-mono truncate"
                                        >
                                          [{h.timestamp.slice(0, 10)}] L{h.levelAtTime} — {h.summary}
                                        </p>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Auto-Generate AI Prompt Bridge */}
      <AiPromptBridgeBox
        toolLabel={tr(
          "Stok Domain & Penilaian Risiko",
          "Domain Stock & Risk Valuation"
        )}
        buildPrompt={buildAiPrompt}
      />

      {/* Quick SERP Verification Modal (3 Tiers) */}
      <SerpCheckModal
        item={serpModalItem}
        trackerState={
          serpModalItem ? trackerByDomain[serpModalItem.domain] : undefined
        }
        groundingLoadingDomain={groundingLoadingDomain}
        onRunGrounding={onRunSerpGrounding}
        onClose={() => setSerpModalItem(null)}
        onSave={onSaveSerp}
      />

      {/* Batch / Single GSC CSV/JSON Import Modal */}
      <GscImportModal
        open={showGscModal}
        domains={domains}
        onClose={() => setShowGscModal(false)}
        onApplyGscMetrics={(entries) => {
          onApplyGscMetrics(entries);
          setImportFeedback(
            tr(
              `Berhasil mengimpor metrik GSC akurat untuk ${entries.length} domain.`,
              `Successfully imported verified GSC metrics for ${entries.length} domain(s).`
            )
          );
          setTimeout(() => setImportFeedback(null), 5000);
        }}
      />
    </div>
  );
};
