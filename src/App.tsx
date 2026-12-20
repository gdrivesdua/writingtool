import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  Activity,
  Compass,
  TrendingUp,
  DollarSign,
  FileText,
  ShieldAlert,
  BookOpen,
  BookOpenCheck,
  BookMarked,
  Network,
  Globe,
  ListChecks,
  FolderSearch,
  HelpCircle,
  Calculator,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Terminal,
  Contrast,
  X,
  Rocket,
  ChevronDown,
  ChevronRight,
  Mountain,
  Check,
  Search,
  History,
} from "lucide-react";
import {
  UiLanguageContext,
  type UiLanguage,
} from "./i18n/UiLanguageContext";
import { ToolNavigationContext } from "./i18n/ToolNavigationContext";
import type {
  ArticleAuditResult,
  BlogArticle,
  SurvivalConfig,
} from "./types/blogger";
import {
  localizeDomainStockItem,
  type DomainStockItem,
  type DomainStockStatus,
} from "./data/domainStock";
import type {
  AuditHistoryEntry,
  DomainWebmasterState,
  FootprintAuditSnapshot,
  GscDomainMetrics,
  ProgressCheckpointLevel,
  SerpGroundingResult,
  SerpHealthInput,
} from "./types/webmaster";
import {
  DEFAULT_SURVIVAL_CONFIG,
  getStarterArticles,
  SYSTEM_INTEGRATOR_CHECKLIST,
} from "./data/presets";
import {
  createInitialTrackerState,
  deriveDefaultKeywordFromDomain,
  evaluateDomainProgress,
  isGroundingCacheFresh,
  loadStoredDomainStock,
  loadWebmasterTrackerMap,
  STORAGE_DOMAIN_STOCK_KEY_V2,
  STORAGE_WEBMASTER_TRACKER_KEY,
} from "./utils/webmasterTracker";
import { SurvivalDashboard } from "./components/SurvivalDashboard";
import { TrafficRescueLab } from "./components/TrafficRescueLab";
import { TrendRadarLab } from "./components/TrendRadarLab";
import { GoogleTrendsValidatorLab } from "./components/GoogleTrendsValidatorLab";
import { AiReplacementGuardLab } from "./components/AiReplacementGuardLab";
import { AdSenseMonetizationLab } from "./components/AdSenseMonetizationLab";
import { ContentBriefStudio } from "./components/ContentBriefStudio";
import { LinkArchitectLab } from "./components/LinkArchitectLab";
import { DomainStockPage } from "./components/DomainStockPage";
import { DomainFutureBlueprintLab } from "./components/DomainFutureBlueprintLab";
import { DailyInstructionsPage } from "./components/DailyInstructionsPage";
import { DomainAiVaultPage } from "./components/DomainAiVaultPage";
import { UseCaseQuizPage, type QuizNavigationTarget } from "./components/UseCaseQuizPage";
import { MicroToolOpportunityLab } from "./components/MicroToolOpportunityLab";
import { GlossaryPage } from "./components/GlossaryPage";
import { HowToPage } from "./components/HowToPage";
import { DocumentationPage } from "./components/DocumentationPage";
import {
  AboutPage,
  ContactPage,
  DisclaimerPage,
  MethodologyPage,
  PrivacyPolicyPage,
  TermsPage,
} from "./components/TrustPages";
import {
  CookieConsentBanner,
  openCookieSettings,
} from "./components/CookieConsentBanner";
import { AiHistoryDrawer } from "./components/AiHistoryDrawer";
import { QuickJumpModal } from "./components/QuickJumpModal";
import {
  AI_HISTORY_EVENT,
  getAiHistoryEntries,
} from "./utils/aiHistory";
import { apiFetch } from "./utils/turnstileClient";
import { GlobalWpBoxToggles } from "./components/GlobalWpBoxToggles";
import { BrandLogo } from "./components/BrandLogo";
import {
  applyFontContrastToDocument,
  clampContrastValue,
} from "./utils/contrastTheme";
import {
  SITE_BRAND,
  SITE_OG_IMAGE,
  buildJsonLdGraph,
  getPageSeoByModule,
  getPageSeoByPath,
  normalizePathname,
} from "./seo/pageMeta";

type ActiveModule =
  | "dashboard"
  | "quiz"
  | "aiguard"
  | "rescue"
  | "gtrends"
  | "trends"
  | "adsense"
  | "toolideas"
  | "brief"
  | "links"
  | "domains"
  | "blueprint"
  | "daily"
  | "vault"
  | "glossary"
  | "howto"
  | "docs"
  | "about"
  | "contact"
  | "privacy"
  | "terms"
  | "disclaimer"
  | "methodology";

const STORAGE_ARTICLES_KEY = "penarevenue_articles_v1";
const STORAGE_CONFIG_KEY = "penarevenue_config_v1";
const STORAGE_CHECKLIST_KEY = "penarevenue_checklist_v1";
const STORAGE_BLOGKIT_KEY = "writing_tool_blogkit_v1";
const STORAGE_UI_PREFS_KEY = "writing_tool_ui_prefs_v1";
const STORAGE_SIDEBAR_EXPANDED_KEY = "writing_tool_sidebar_expanded_v1";

type ThemePalette = "pale-white" | "desert-storm" | "dark-navy" | "dark-green";
type FontScaleMode = "normal" | "senior" | "xlarge";

interface UiPreferences {
  themePalette: ThemePalette;
  fontScale: FontScaleMode;
  fontContrast: number;
  sidebarCollapsed: boolean;
  language: UiLanguage;
}

const DEFAULT_UI_PREFS: UiPreferences = {
  themePalette: "pale-white",
  fontScale: "normal",
  fontContrast: 50,
  sidebarCollapsed: false,
  language: "en",
};

interface NavSubItem {
  id: string;
  label: string;
  labelEn: string;
}

const NAV_ITEMS: Array<{
  id: ActiveModule;
  label: string;
  labelEn: string;
  breadcrumb: string;
  breadcrumbEn: string;
  icon: React.ComponentType<{ className?: string }>;
  subItems?: NavSubItem[];
}> = [
  {
    id: "dashboard",
    label: "Content Advisors",
    labelEn: "Content Advisors",
    breadcrumb: "Content Advisors / Kalkulator & Portofolio",
    breadcrumbEn: "Content Advisors / Calculator & Portfolio",
    icon: LayoutDashboard,
  },
  {
    id: "quiz",
    label: "Quiz Pilih Tool",
    labelEn: "Tool Picker Quiz",
    breadcrumb: "Panduan Cepat / Quiz Skenario & Shortcut Tool",
    breadcrumbEn: "Quick Guide / Scenario Quiz & Shortcuts",
    icon: HelpCircle,
  },
  {
    id: "aiguard",
    label: "Detektor Risiko AI",
    labelEn: "AI Risk Guard",
    breadcrumb: "Peringatan Dini / Anti-AI Search Resume",
    breadcrumbEn: "Early Warning / Anti-AI Search Summary",
    icon: ShieldAlert,
  },
  {
    id: "rescue",
    label: "Bedah Traffic",
    labelEn: "Traffic Rescue",
    breadcrumb: "Traffic Rescue / Audit Artikel Sepi",
    breadcrumbEn: "Traffic Rescue / Low-View Article Audit",
    icon: Activity,
  },
  {
    id: "gtrends",
    label: "Validator Google Trends",
    labelEn: "Google Trends Validator",
    breadcrumb: "Google Trends / Rekomendasi & Validasi Ide",
    breadcrumbEn: "Google Trends / Topic Validation & Balance",
    icon: TrendingUp,
    subItems: [
      {
        id: "validator",
        label: "01. Otomatisasi & Validator Ide",
        labelEn: "01. Trend Ideas & Batch Validator",
      },
      {
        id: "balance",
        label: "02. Spike Harian vs Evergreen",
        labelEn: "02. Spike vs Evergreen Balancer",
      },
    ],
  },
  {
    id: "trends",
    label: "Radar Tren & IT",
    labelEn: "Trend & IT Radar",
    breadcrumb: "Trend Radar / Pembaca & Teknologi",
    breadcrumbEn: "Trend Radar / Reader Shifts & Tech",
    icon: Compass,
  },
  {
    id: "adsense",
    label: "Lab AdSense & Tool",
    labelEn: "AdSense & Micro-Tool Lab",
    breadcrumb: "Monetisasi / Niche Bridging & Micro-Tools",
    breadcrumbEn: "Monetization / Niche Bridging & Micro-Tools",
    icon: DollarSign,
    subItems: [
      {
        id: "monetization",
        label: "01. Optimasi Niche & CPC AdSense",
        labelEn: "01. Niche & AdSense CPC Optimizer",
      },
      {
        id: "widget",
        label: "02. Generator Micro-Tool Blog",
        labelEn: "02. Blog Micro-Tool Generator",
      },
      {
        id: "checklist",
        label: "03. Arsitektur & Teknis AdSense",
        labelEn: "03. AdSense Tech & Architecture",
      },
    ],
  },
  {
    id: "toolideas",
    label: "Ideator Micro-Tool",
    labelEn: "Micro-Tool Ideator",
    breadcrumb: "Ideator Tool / Analisis Domain, Tema & Judul",
    breadcrumbEn: "Tool Ideator / Domain, Theme & Title Analysis",
    icon: Calculator,
  },
  {
    id: "brief",
    label: "Arsitek Brief",
    labelEn: "Content Brief Studio",
    breadcrumb: "Studio Brief / Outline & Schema JSON-LD",
    breadcrumbEn: "Brief Studio / Outline & JSON-LD Schema",
    icon: FileText,
  },
  {
    id: "links",
    label: "Arsitek Link & Struktur",
    labelEn: "Link & Structure Architect",
    breadcrumb: "Link & Struktur / Silo, Kelengkapan & Jaringan Blog",
    breadcrumbEn: "Links & Structure / Silos, Blog Kit & Network",
    icon: Network,
    subItems: [
      {
        id: "internal",
        label: "01. Struktur Link & Silo Artikel",
        labelEn: "01. Internal Links & Content Silos",
      },
      {
        id: "blogkit",
        label: "02. Kelengkapan Blog & Generator Kode",
        labelEn: "02. Site Readiness & Code Generators",
      },
      {
        id: "network",
        label: "03. Strategi Multi-Blog & Kerjasama",
        labelEn: "03. Multi-Site & Partner Outreach",
      },
    ],
  },
  {
    id: "domains",
    label: "Stok Domain",
    labelEn: "Domain Stock",
    breadcrumb: "Stok Domain / Inventaris & Audit Footprint",
    breadcrumbEn: "Domain Stock / Inventory & Footprint Audit",
    icon: Globe,
    subItems: [
      {
        id: "inventory",
        label: "01. Daftar & Audit Stok Domain",
        labelEn: "01. Domain List & Footprint Audit",
      },
      {
        id: "expiring",
        label: "02. Peringatan Segera Expired",
        labelEn: "02. Expiring Soon Alert (≤60d)",
      },
      {
        id: "ai-alert",
        label: "03. Alert Daya Tahan Era AI",
        labelEn: "03. AI-Era Resilience Alerts",
      },
      {
        id: "import",
        label: "04. Impor CSV / Domain Baru",
        labelEn: "04. Import CSV / New Domains",
      },
      {
        id: "gsc",
        label: "05. Impor Metrik GSC",
        labelEn: "05. Import GSC Metrics",
      },
    ],
  },
  {
    id: "blueprint",
    label: "Cetak Biru Domain",
    labelEn: "Domain Blueprint",
    breadcrumb: "Cetak Biru Domain / Strategi Anti-AI 2026–2027",
    breadcrumbEn: "Domain Blueprint / 2026–2027 Anti-AI Strategy",
    icon: Rocket,
    subItems: [
      {
        id: "form",
        label: "01. Input & Geotargeting",
        labelEn: "01. Input & Geotargeting",
      },
      {
        id: "s1",
        label: "02. Potensi & Pilar Topikal",
        labelEn: "02. Potential & Topical Pillars",
      },
      {
        id: "s3",
        label: "03. Judul Tambang Klik (A/B/C)",
        labelEn: "03. High-Intent Titles (A/B/C)",
      },
      {
        id: "s5",
        label: "04. Monetisasi Ganda & Produk",
        labelEn: "04. Dual Monetization & Products",
      },
      {
        id: "s6",
        label: "05. Checklist Lolos AdSense",
        labelEn: "05. AdSense Readiness Checklist",
      },
    ],
  },
  {
    id: "daily",
    label: "Instruksi Harian",
    labelEn: "Daily Instructions",
    breadcrumb: "Instruksi Harian / Action Plan & Tracker Domain",
    breadcrumbEn: "Daily Instructions / Action Plan & SERP Tracker",
    icon: ListChecks,
    subItems: [
      {
        id: "all",
        label: "01. Semua Antrean Domain",
        labelEn: "01. All Domain Queue",
      },
      {
        id: "near-adsense",
        label: "02. Hampir Siap AdSense",
        labelEn: "02. Near AdSense Ready",
      },
      {
        id: "expiring-60",
        label: "03. Segera Expired (≤60 hr)",
        labelEn: "03. Expiring Soon (≤60d)",
      },
      {
        id: "serp-issues",
        label: "04. Kendala SERP & Indeks",
        labelEn: "04. SERP & Index Issues",
      },
      {
        id: "do-not-renew",
        label: "05. Evaluasi Jangan Perpanjang",
        labelEn: "05. Do Not Renew Review",
      },
    ],
  },
  {
    id: "vault",
    label: "Brankas Riset AI",
    labelEn: "AI Research Vault",
    breadcrumb: "Brankas Riset AI / Arsip Diskusi Multi-AI per Domain",
    breadcrumbEn: "AI Research Vault / Per-Domain Multi-AI Archives",
    icon: FolderSearch,
    subItems: [
      {
        id: "prompt",
        label: "01. Arsip & Prompt Riset",
        labelEn: "01. Archives & Research Prompt",
      },
      {
        id: "answers",
        label: "02. Tab Jawaban Multi-AI",
        labelEn: "02. Multi-AI Answer Tabs",
      },
      {
        id: "synthesis",
        label: "03. Sintesis & Perbandingan AI",
        labelEn: "03. AI Synthesis & Comparison",
      },
      {
        id: "consult",
        label: "04. Tanya-Jawab Lanjutan",
        labelEn: "04. Follow-Up Consultation",
      },
    ],
  },
  {
    id: "glossary",
    label: "Kamus & Miskonsepsi",
    labelEn: "Glossary & Myths",
    breadcrumb: "Kamus / Istilah AdSense, Konten & Traffic",
    breadcrumbEn: "Glossary / AdSense, Content & Traffic Terms",
    icon: BookMarked,
  },
  {
    id: "howto",
    label: "Panduan How To",
    labelEn: "How To Guide",
    breadcrumb: "Panduan / Cara Pakai, Contoh & Batasan Fitur",
    breadcrumbEn: "Guide / How To, Examples & Boundaries",
    icon: BookOpenCheck,
    subItems: [
      {
        id: "all",
        label: "Semua Halaman (16)",
        labelEn: "All Pages (16)",
      },
      {
        id: "content",
        label: "01. Artikel & Micro-Tool",
        labelEn: "01. Content & Micro-Tools",
      },
      {
        id: "trends",
        label: "02. Tren & Monetisasi",
        labelEn: "02. Trends & Monetization",
      },
      {
        id: "domain",
        label: "03. Domain & AI Vault",
        labelEn: "03. Domains & AI Vault",
      },
      {
        id: "reference",
        label: "04. Panduan & Referensi",
        labelEn: "04. Guides & Reference",
      },
    ],
  },
  {
    id: "docs",
    label: "Dokumentasi",
    labelEn: "Documentation",
    breadcrumb: "Panduan / Teknis, Asumsi & Deploy",
    breadcrumbEn: "Guide / Specs, Limits & Deployment",
    icon: BookOpen,
    subItems: [
      {
        id: "all",
        label: "Semua Bagian",
        labelEn: "All Sections",
      },
      {
        id: "usage",
        label: "01. Cara Pakai & Kasus",
        labelEn: "01. Usage & Workflows",
      },
      {
        id: "specs",
        label: "02. Teknis & Batasan",
        labelEn: "02. Specs & Limits",
      },
      {
        id: "deploy",
        label: "03. Panduan Deploy",
        labelEn: "03. Deployment Guide",
      },
    ],
  },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>(() => {
    if (typeof window === "undefined") return "dashboard";
    return getPageSeoByPath(window.location.pathname).id;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [historySelectedId, setHistorySelectedId] = useState<string | null>(null);
  const [historyCount, setHistoryCount] = useState<number>(() =>
    typeof window === "undefined" ? 0 : getAiHistoryEntries().length
  );
  const [hoveredFlyout, setHoveredFlyout] = useState<{
    moduleId: ActiveModule;
    label: string;
    top: number;
    left: number;
    subItems?: NavSubItem[];
  } | null>(null);
  const flyoutCloseTimerRef = useRef<number | null>(null);
  const [expandedNavGroups, setExpandedNavGroups] = useState<
    Partial<Record<ActiveModule, boolean>>
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SIDEBAR_EXPANDED_KEY);
      if (raw) return JSON.parse(raw) as Partial<Record<ActiveModule, boolean>>;
    } catch {
      // ignore storage errors
    }
    return { links: true };
  });
  const [activeSubByModule, setActiveSubByModule] = useState<
    Partial<Record<ActiveModule, string>>
  >({
    gtrends: "validator",
    adsense: "monetization",
    links: "internal",
    domains: "inventory",
    blueprint: "form",
    daily: "all",
    vault: "prompt",
    docs: "all",
  });
  const [subNavRequest, setSubNavRequest] = useState<{
    module: ActiveModule;
    id: string;
    nonce: number;
  } | null>(null);
  const [contrastPopoverOpen, setContrastPopoverOpen] = useState(false);
  const [themePopoverOpen, setThemePopoverOpen] = useState(false);
  const [fontPopoverOpen, setFontPopoverOpen] = useState(false);
  const contrastPopoverRef = useRef<HTMLDivElement | null>(null);
  const themePopoverRef = useRef<HTMLDivElement | null>(null);
  const fontPopoverRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const [uiPrefs, setUiPrefs] = useState<UiPreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_UI_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UiPreferences>;
        return {
          themePalette:
            parsed.themePalette === "desert-storm" ||
            parsed.themePalette === "dark-navy" ||
            parsed.themePalette === "dark-green" ||
            parsed.themePalette === "pale-white"
              ? parsed.themePalette
              : "pale-white",
          fontScale:
            parsed.fontScale === "senior" ||
            parsed.fontScale === "xlarge" ||
            parsed.fontScale === "normal"
              ? parsed.fontScale
              : "normal",
          fontContrast:
            typeof parsed.fontContrast === "number"
              ? clampContrastValue(parsed.fontContrast)
              : 50,
          sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
          language: parsed.language === "id" ? "id" : "en",
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_UI_PREFS;
  });

  const [articles, setArticles] = useState<BlogArticle[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ARTICLES_KEY);
      if (raw) return JSON.parse(raw) as BlogArticle[];
    } catch {
      // ignore storage errors
    }
    return getStarterArticles(uiPrefs.language === "en");
  });

  const [config, setConfig] = useState<SurvivalConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (raw) return JSON.parse(raw) as SurvivalConfig;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SURVIVAL_CONFIG;
  });

  const [checkedChecklistIds, setCheckedChecklistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CHECKLIST_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore storage errors
    }
    return [SYSTEM_INTEGRATOR_CHECKLIST[0].id];
  });

  const [checkedBlogKitIds, setCheckedBlogKitIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BLOGKIT_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore storage errors
    }
    return ["kit-writer", "kit-legal"];
  });

  const [selectedRescueArticle, setSelectedRescueArticle] =
    useState<BlogArticle | null>(null);

  const [briefDraft, setBriefDraft] = useState<{
    topic?: string;
    niche?: string;
  }>({});

  const [widgetDraft, setWidgetDraft] = useState<{
    idea?: string;
    niche?: string;
    subTab?: "monetization" | "widget" | "checklist";
  }>({});

  const [aiGuardDraft, setAiGuardDraft] = useState<{
    title?: string;
    niche?: string;
    language?: "id" | "en";
  }>({});

  const [toolIdeaDraft, setToolIdeaDraft] = useState<{
    domain?: string;
    topic?: string;
    title?: string;
  }>({});

  const [domains, setDomains] = useState<DomainStockItem[]>(() =>
    loadStoredDomainStock()
  );
  const [trackerByDomain, setTrackerByDomain] = useState<
    Record<string, DomainWebmasterState>
  >(() => loadWebmasterTrackerMap());
  const [auditingFootprintDomain, setAuditingFootprintDomain] = useState<
    string | null
  >(null);
  const [groundingLoadingDomain, setGroundingLoadingDomain] = useState<
    string | null
  >(null);
  const [focusedDailyDomain, setFocusedDailyDomain] = useState<string | null>(
    null
  );
  const [focusedVaultDomain, setFocusedVaultDomain] = useState<string | null>(
    null
  );
  const [blueprintDraft, setBlueprintDraft] = useState<{
    domain?: string;
    niche?: string;
  }>({});


  useEffect(() => {
    document.documentElement.setAttribute("data-theme", uiPrefs.themePalette);
    document.documentElement.setAttribute("data-font-scale", uiPrefs.fontScale);
    document.documentElement.lang = uiPrefs.language;
    applyFontContrastToDocument(uiPrefs.themePalette, uiPrefs.fontContrast);
    try {
      localStorage.setItem(STORAGE_UI_PREFS_KEY, JSON.stringify(uiPrefs));
    } catch {
      // ignore
    }
  }, [uiPrefs]);

  useEffect(() => {
    const onPopState = () => {
      setActiveModule(getPageSeoByPath(window.location.pathname).id);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    const onHistoryUpdate = () => {
      setHistoryCount(getAiHistoryEntries().length);
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(AI_HISTORY_EVENT, onHistoryUpdate);
    window.addEventListener("storage", onHistoryUpdate);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(AI_HISTORY_EVENT, onHistoryUpdate);
      window.removeEventListener("storage", onHistoryUpdate);
    };
  }, []);

  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    const page = getPageSeoByModule(activeModule);
    const lang: "en" | "id" = uiPrefs.language === "id" ? "id" : "en";
    const meta = lang === "id" ? page.idLang : page.en;
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${page.path}`;
    const ogImageUrl = `${origin}${SITE_OG_IMAGE}`;

    if (normalizePathname(window.location.pathname) !== page.path) {
      window.history.pushState({ module: activeModule }, "", page.path);
    }

    document.title = meta.title;

    if (lastTrackedPathRef.current === null) {
      // Initial page_view is already fired by gtag('config', 'G-FNVWHWTMN5') in index.html
      lastTrackedPathRef.current = page.path;
    } else if (lastTrackedPathRef.current !== page.path) {
      lastTrackedPathRef.current = page.path;
      const gtagFn = (
        window as Window & {
          gtag?: (...args: unknown[]) => void;
        }
      ).gtag;
      if (typeof gtagFn === "function") {
        gtagFn("event", "page_view", {
          page_title: meta.title,
          page_path: page.path,
          page_location: canonicalUrl,
        });
      }
    }

    const setMetaTag = (
      selector: string,
      attrs: Record<string, string>,
      content: string
    ) => {
      let el = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const setLinkTag = (rel: string, href: string) => {
      let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        document.head.appendChild(el);
      }
      el.setAttribute("href", href);
    };

    setMetaTag('meta[name="description"]', { name: "description" }, meta.description);
    setMetaTag('meta[name="keywords"]', { name: "keywords" }, meta.keywords);
    setMetaTag(
      'meta[name="robots"]',
      { name: "robots" },
      "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
    );
    setLinkTag("canonical", canonicalUrl);

    setMetaTag('meta[property="og:type"]', { property: "og:type" }, "website");
    setMetaTag('meta[property="og:site_name"]', { property: "og:site_name" }, SITE_BRAND);
    setMetaTag(
      'meta[property="og:locale"]',
      { property: "og:locale" },
      lang === "id" ? "id_ID" : "en_US"
    );
    setMetaTag('meta[property="og:title"]', { property: "og:title" }, meta.title);
    setMetaTag('meta[property="og:description"]', { property: "og:description" }, meta.description);
    setMetaTag('meta[property="og:url"]', { property: "og:url" }, canonicalUrl);
    setMetaTag('meta[property="og:image"]', { property: "og:image" }, ogImageUrl);
    setMetaTag('meta[property="og:image:alt"]', { property: "og:image:alt" }, meta.title);

    setMetaTag('meta[name="twitter:card"]', { name: "twitter:card" }, "summary_large_image");
    setMetaTag('meta[name="twitter:title"]', { name: "twitter:title" }, meta.title);
    setMetaTag('meta[name="twitter:description"]', { name: "twitter:description" }, meta.description);
    setMetaTag('meta[name="twitter:image"]', { name: "twitter:image" }, ogImageUrl);
    setMetaTag('meta[name="twitter:image:alt"]', { name: "twitter:image:alt" }, meta.title);

    let jsonLdScript = document.getElementById("app-jsonld") as HTMLScriptElement | null;
    if (!jsonLdScript) {
      jsonLdScript = document.createElement("script");
      jsonLdScript.type = "application/ld+json";
      jsonLdScript.id = "app-jsonld";
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(
      buildJsonLdGraph(page, origin, lang),
      null,
      2
    );
  }, [activeModule, uiPrefs.language]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SIDEBAR_EXPANDED_KEY,
        JSON.stringify(expandedNavGroups)
      );
    } catch {
      // ignore
    }
  }, [expandedNavGroups]);

  useEffect(() => {
    return () => {
      if (flyoutCloseTimerRef.current !== null) {
        window.clearTimeout(flyoutCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!contrastPopoverOpen && !themePopoverOpen && !fontPopoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        contrastPopoverOpen &&
        contrastPopoverRef.current &&
        !contrastPopoverRef.current.contains(target)
      ) {
        setContrastPopoverOpen(false);
      }
      if (
        themePopoverOpen &&
        themePopoverRef.current &&
        !themePopoverRef.current.contains(target)
      ) {
        setThemePopoverOpen(false);
      }
      if (
        fontPopoverOpen &&
        fontPopoverRef.current &&
        !fontPopoverRef.current.contains(target)
      ) {
        setFontPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContrastPopoverOpen(false);
        setThemePopoverOpen(false);
        setFontPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [contrastPopoverOpen, themePopoverOpen, fontPopoverOpen]);

  const isEn = uiPrefs.language === "en";
  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const localizedDomains = useMemo(
    () => (isEn ? domains.map((d) => localizeDomainStockItem(d, true)) : domains),
    [domains, isEn]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ARTICLES_KEY, JSON.stringify(articles));
    } catch {
      // ignore
    }
  }, [articles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CHECKLIST_KEY,
        JSON.stringify(checkedChecklistIds)
      );
    } catch {
      // ignore
    }
  }, [checkedChecklistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_BLOGKIT_KEY,
        JSON.stringify(checkedBlogKitIds)
      );
    } catch {
      // ignore
    }
  }, [checkedBlogKitIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOMAIN_STOCK_KEY_V2, JSON.stringify(domains));
    } catch {
      // ignore
    }
  }, [domains]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_WEBMASTER_TRACKER_KEY,
        JSON.stringify(trackerByDomain)
      );
    } catch {
      // ignore
    }
  }, [trackerByDomain]);

  const handleAddArticle = (article: BlogArticle) => {
    setArticles((prev) => [article, ...prev]);
  };

  const handleDeleteArticle = (id: string) => {
    setArticles((prev) => prev.filter((a) => a.id !== id));
    if (selectedRescueArticle?.id === id) {
      setSelectedRescueArticle(null);
    }
  };

  const handleResetSampleData = () => {
    setArticles(getStarterArticles(uiPrefs.language === "en"));
    setConfig(DEFAULT_SURVIVAL_CONFIG);
  };

  const handleOpenRescue = (article: BlogArticle) => {
    setSelectedRescueArticle(article);
    setActiveModule("rescue");
    setMobileMenuOpen(false);
  };

  const handleCheckAiRisk = (article: BlogArticle) => {
    setAiGuardDraft({
      title: article.title,
      niche: article.niche,
      language: article.language,
    });
    setActiveModule("aiguard");
    setMobileMenuOpen(false);
  };

  const handleSaveAudit = (
    articleId: string,
    audit: ArticleAuditResult,
    newTitle?: string
  ) => {
    setArticles((prev) =>
      prev.map((a) =>
        a.id === articleId
          ? {
              ...a,
              title: newTitle ?? a.title,
              status: a.monthlyViews < 50 ? "recovering" : a.status,
              lastAuditedAt: new Date().toISOString(),
              savedAudit: audit,
            }
          : a
      )
    );
  };

  const handleGoToBrief = (topic: string, niche: string) => {
    setBriefDraft({ topic, niche });
    setActiveModule("brief");
    setMobileMenuOpen(false);
  };

  const handleGoToWidget = (idea: string, niche: string) => {
    setWidgetDraft({ idea, niche, subTab: "widget" });
    setActiveModule("adsense");
    setMobileMenuOpen(false);
  };

  const handleGoToToolIdeas = (
    domain?: string,
    topic?: string,
    title?: string
  ) => {
    setToolIdeaDraft({ domain, topic, title });
    setActiveModule("toolideas");
    setMobileMenuOpen(false);
  };

  const handleToggleChecklist = (id: string) => {
    setCheckedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleBlogKit = (id: string) => {
    setCheckedBlogKitIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRunFootprintAudit = async (
    domain: string
  ): Promise<FootprintAuditSnapshot | null> => {
    setAuditingFootprintDomain(domain);
    const domainItem = domains.find((d) => d.domain === domain);
    let snapshot: FootprintAuditSnapshot;

    try {
      const response = await fetch(
        `/api/domains/footprint-audit?domain=${encodeURIComponent(domain)}`
      );
      if (!response.ok) {
        let errorMsg = `HTTP ${response.status} saat audit footprint.`;
        try {
          const errPayload = (await response.json()) as { error?: string };
          if (errPayload?.error) errorMsg = errPayload.error;
        } catch {
          // ignore non-json error response
        }
        snapshot = {
          domain,
          auditedAt: new Date().toISOString(),
          dnsResolved: false,
          ips: [],
          nameservers: [],
          httpStatus: response.status,
          finalUrl: "",
          responseTimeMs: null,
          sslValid: false,
          sslExpiresAt: "",
          sslIssuer: "",
          isParked: true,
          parkedReason: errorMsg,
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
          errors: [errorMsg],
        };
      } else {
        snapshot = (await response.json()) as FootprintAuditSnapshot;
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal terhubung ke proxy audit server.";
      snapshot = {
        domain,
        auditedAt: new Date().toISOString(),
        dnsResolved: false,
        ips: [],
        nameservers: [],
        httpStatus: null,
        finalUrl: "",
        responseTimeMs: null,
        sslValid: false,
        sslExpiresAt: "",
        sslIssuer: "",
        isParked: true,
        parkedReason: `Koneksi audit terputus (${message}).`,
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
        errors: [message],
      };
    }

    setTrackerByDomain((prev) => {
      const existing = prev[domain] ?? createInitialTrackerState(domain);
      const draftState: DomainWebmasterState = {
        ...existing,
        domain,
        footprint: snapshot,
        updatedAt: snapshot.auditedAt,
      };
      const evalRes = domainItem
        ? evaluateDomainProgress(domainItem, draftState)
        : null;
      const levelAtTime = evalRes?.effectiveLevel ?? existing.manualLevelOverride ?? 0;

      const summaryParts =
        uiPrefs.language === "en"
          ? [
              snapshot.dnsResolved ? "DNS OK" : "DNS empty",
              snapshot.httpStatus ? `HTTP ${snapshot.httpStatus}` : "HTTP failed",
              snapshot.sslValid ? "SSL OK" : "SSL off",
              snapshot.isParked ? "Parked/Empty" : "Active Content",
              `Sitemap: ${snapshot.sitemapXml.estimatedUrls} URLs`,
            ]
          : [
              snapshot.dnsResolved ? `DNS OK` : `DNS kosong`,
              snapshot.httpStatus ? `HTTP ${snapshot.httpStatus}` : `HTTP gagal`,
              snapshot.sslValid ? `SSL OK` : `SSL off`,
              snapshot.isParked ? `Parkir/Kosong` : `Konten Aktif`,
              `Sitemap: ${snapshot.sitemapXml.estimatedUrls} URL`,
            ];
      if (snapshot.errors.length > 0) {
        summaryParts.push(
          `${uiPrefs.language === "en" ? "Note" : "Catatan"}: ${snapshot.errors[0]}`
        );
      }

      const historyEntry: AuditHistoryEntry = {
        id: `fp-${Date.now()}`,
        timestamp: snapshot.auditedAt,
        type: "footprint",
        summary: summaryParts.join(" · "),
        levelAtTime,
      };

      return {
        ...prev,
        [domain]: {
          ...draftState,
          history: [historyEntry, ...(existing.history ?? [])].slice(0, 10),
        },
      };
    });

    setAuditingFootprintDomain((cur) => (cur === domain ? null : cur));
    return snapshot;
  };

  const handleSaveSerp = (
    domain: string,
    serp: SerpHealthInput,
    manualLevelOverride: ProgressCheckpointLevel | null
  ) => {
    const nowIso = new Date().toISOString();
    const domainItem = domains.find((d) => d.domain === domain);

    setTrackerByDomain((prev) => {
      const existing = prev[domain] ?? createInitialTrackerState(domain);
      const draftState: DomainWebmasterState = {
        ...existing,
        domain,
        serp,
        manualLevelOverride,
        updatedAt: nowIso,
      };
      const evalRes = domainItem
        ? evaluateDomainProgress(domainItem, draftState)
        : null;
      const levelAtTime = evalRes?.effectiveLevel ?? manualLevelOverride ?? 0;

      const summary = [
        serp.indexedUrlsCount !== null
          ? `site: ${serp.indexedUrlsCount} ${uiPrefs.language === "en" ? "URLs" : "URL"}`
          : uiPrefs.language === "en"
          ? "site: not set"
          : "site: belum diisi",
        serp.brandedPosition !== null
          ? `Branded #${serp.brandedPosition}`
          : uiPrefs.language === "en"
          ? "Branded: not set"
          : "Branded: belum",
        `AIO: ${
          serp.hasAiOverview === "yes"
            ? uiPrefs.language === "en"
              ? "Present"
              : "Ada"
            : serp.hasAiOverview === "no"
            ? uiPrefs.language === "en"
              ? "Clear"
              : "Aman"
            : "?"
        }`,
        evalRes ? `Status: ${evalRes.serpStatus}` : "",
      ]
        .filter(Boolean)
        .join(" · ");

      const historyEntry: AuditHistoryEntry = {
        id: `serp-${Date.now()}`,
        timestamp: nowIso,
        type: manualLevelOverride !== null ? "checkpoint" : "serp",
        summary,
        levelAtTime,
      };

      return {
        ...prev,
        [domain]: {
          ...draftState,
          history: [historyEntry, ...(existing.history ?? [])].slice(0, 10),
        },
      };
    });
  };

  const handleUpdateDomainStatus = (
    domain: string,
    status: DomainStockStatus
  ) => {
    setDomains((prev) =>
      prev.map((d) => (d.domain === domain ? { ...d, status } : d))
    );
  };

  const handleOpenDailyForDomain = (domain: string) => {
    setFocusedDailyDomain(domain);
    setActiveModule("daily");
    setMobileMenuOpen(false);
  };

  const handleRunSerpGrounding = async (
    item: DomainStockItem,
    mainKeyword?: string,
    forceRefresh = false
  ): Promise<SerpGroundingResult | null> => {
    const existingState = trackerByDomain[item.domain];
    const kw = (
      mainKeyword ||
      existingState?.serp?.mainKeyword ||
      deriveDefaultKeywordFromDomain(item)
    ).trim();

    if (
      !forceRefresh &&
      isGroundingCacheFresh(existingState?.serp) &&
      existingState?.serp?.groundingAudit &&
      existingState.serp.groundingAudit.mainKeywordUsed.toLowerCase() ===
        kw.toLowerCase()
    ) {
      return {
        ...existingState.serp.groundingAudit,
        fromCache: true,
      };
    }

    setGroundingLoadingDomain(item.domain);
    let result: SerpGroundingResult;

    try {
      const response = await apiFetch("/api/domains/serp-grounding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: item.domain,
          mainKeyword: kw,
          niche: item.niche,
          concept: item.suggestedConcept,
          forceRefresh,
          uiLanguage: isEn ? "en" : "id",
        }),
      });

      if (!response.ok) {
        let errorMsg = isEn
          ? `HTTP ${response.status} during SERP Grounding quick check.`
          : `HTTP ${response.status} saat Cek Cepat SERP Grounding.`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) errorMsg = errJson.error;
        } catch {
          // ignore invalid json
        }
        result = {
          domain: item.domain,
          checkedAt: new Date().toISOString(),
          mainKeywordUsed: kw,
          domainPresenceIndication: "tidak-pasti",
          aiOverviewRisk: "unknown",
          mainQueryNotes: "",
          summary: "",
          estimatedIndexedHint: "",
          sources: [],
          isEstimate: true,
          error: errorMsg,
        };
      } else {
        result = (await response.json()) as SerpGroundingResult;
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : uiPrefs.language === "en"
          ? "Server connection failed during Quick SERP Grounding."
          : "Koneksi server gagal saat Cek Cepat SERP Grounding.";
      result = {
        domain: item.domain,
        checkedAt: new Date().toISOString(),
        mainKeywordUsed: kw,
        domainPresenceIndication: "tidak-pasti",
        aiOverviewRisk: "unknown",
        mainQueryNotes: "",
        summary: "",
        estimatedIndexedHint: "",
        sources: [],
        isEstimate: true,
        error: message,
      };
    }

    setTrackerByDomain((prev) => {
      const existing = prev[item.domain] ?? createInitialTrackerState(item.domain);
      const prevSerp = existing.serp;
      const nextHasAi =
        prevSerp.hasAiOverview !== "unknown"
          ? prevSerp.hasAiOverview
          : result.error
          ? prevSerp.hasAiOverview
          : result.aiOverviewRisk;

      const nextSource =
        prevSerp.gscMetrics
          ? prevSerp.verificationSource || "gsc-import"
          : prevSerp.lastSerpCheckAt || prevSerp.indexedUrlsCount !== null
          ? "manual"
          : "grounding-estimate";

      const draftState: DomainWebmasterState = {
        ...existing,
        domain: item.domain,
        serp: {
          ...prevSerp,
          mainKeyword: prevSerp.mainKeyword || kw,
          hasAiOverview: nextHasAi,
          verificationSource: nextSource,
          groundingAudit: result,
        },
        updatedAt: result.checkedAt,
      };

      const evalRes = evaluateDomainProgress(item, draftState);
      const summary = result.error
        ? `[Estimasi Gagal Fail-Soft] ${result.error}`
        : `[Estimasi Grounding${result.fromCache ? " · Cache" : ""}] Kehadiran: ${
            result.domainPresenceIndication
          } · AIO: ${result.aiOverviewRisk} · Kueri: ${result.mainKeywordUsed}`;

      const historyEntry: AuditHistoryEntry = {
        id: `grd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: result.checkedAt,
        type: "grounding",
        summary,
        levelAtTime: evalRes.effectiveLevel,
      };

      return {
        ...prev,
        [item.domain]: {
          ...draftState,
          history: [historyEntry, ...(existing.history ?? [])].slice(0, 10),
        },
      };
    });

    setGroundingLoadingDomain((cur) => (cur === item.domain ? null : cur));
    return result;
  };

  const handleApplyGscMetrics = (
    entries: Array<{ domain: string; metrics: GscDomainMetrics }>
  ) => {
    if (entries.length === 0) return;

    setTrackerByDomain((prev) => {
      const nextMap = { ...prev };
      for (const { domain, metrics } of entries) {
        const domainItem = domains.find((d) => d.domain === domain);
        const existing = nextMap[domain] ?? createInitialTrackerState(domain);
        const prevSerp = existing.serp;
        const hasManual =
          prevSerp.indexedUrlsCount !== null ||
          prevSerp.brandedPosition !== null ||
          Boolean(prevSerp.momentumNotes.trim());

        const draftState: DomainWebmasterState = {
          ...existing,
          domain,
          serp: {
            ...prevSerp,
            indexedUrlsCount:
              metrics.gscIndexedCount !== null
                ? metrics.gscIndexedCount
                : prevSerp.indexedUrlsCount,
            mainKeyword: prevSerp.mainKeyword || metrics.topQuery || "",
            lastSerpCheckAt:
              prevSerp.lastSerpCheckAt || metrics.importedAt.slice(0, 10),
            verificationSource: hasManual ? "hybrid" : "gsc-import",
            gscMetrics: metrics,
          },
          updatedAt: metrics.importedAt,
        };

        const evalRes = domainItem
          ? evaluateDomainProgress(domainItem, draftState)
          : null;
        const ratioText =
          evalRes?.indexRatio !== null && evalRes?.indexRatio !== undefined
            ? ` (${Math.round(evalRes.indexRatio * 100)}%)`
            : "";

        const historyEntry: AuditHistoryEntry = {
          id: `gsc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: metrics.importedAt,
          type: "gsc",
          summary: `Impor GSC: ${metrics.gscIndexedCount ?? "-"} / ${
            metrics.gscSubmittedCount ?? "-"
          } terindeks${ratioText} · Klik ${metrics.clicks28d ?? "-"} · Pos ${
            metrics.avgPosition ?? "-"
          }`,
          levelAtTime:
            evalRes?.effectiveLevel ?? existing.manualLevelOverride ?? 0,
        };

        nextMap[domain] = {
          ...draftState,
          history: [historyEntry, ...(existing.history ?? [])].slice(0, 10),
        };
      }
      return nextMap;
    });
  };

  const handleQuizNavigate = (target: QuizNavigationTarget) => {
    if (target.module === "adsense" && target.adsenseSubTab) {
      setWidgetDraft((prev) => ({ ...prev, subTab: target.adsenseSubTab }));
    }
    setActiveModule(target.module);
    setMobileMenuOpen(false);
  };

  const clearFlyoutTimer = () => {
    if (flyoutCloseTimerRef.current !== null) {
      window.clearTimeout(flyoutCloseTimerRef.current);
      flyoutCloseTimerRef.current = null;
    }
  };

  const scheduleFlyoutClose = () => {
    clearFlyoutTimer();
    flyoutCloseTimerRef.current = window.setTimeout(() => {
      setHoveredFlyout(null);
    }, 180);
  };

  const toggleNavGroup = (moduleId: ActiveModule) => {
    setExpandedNavGroups((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  };

  const handleSelectSubNav = (moduleId: ActiveModule, subId: string) => {
    clearFlyoutTimer();
    setHoveredFlyout(null);
    setActiveModule(moduleId);
    setActiveSubByModule((prev) => ({ ...prev, [moduleId]: subId }));
    setExpandedNavGroups((prev) => ({ ...prev, [moduleId]: true }));
    setSubNavRequest({ module: moduleId, id: subId, nonce: Date.now() });
    setMobileMenuOpen(false);
  };

  const navigateToModule = (moduleId: ActiveModule) => {
    clearFlyoutTimer();
    setHoveredFlyout(null);
    setActiveModule(moduleId);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const subNavCallbacks = useMemo(() => {
    const make = (mod: ActiveModule) => (subId: string) => {
      setActiveSubByModule((prev) =>
        prev[mod] === subId ? prev : { ...prev, [mod]: subId }
      );
    };
    return {
      gtrends: make("gtrends"),
      adsense: make("adsense"),
      links: make("links"),
      domains: make("domains"),
      blueprint: make("blueprint"),
      daily: make("daily"),
      vault: make("vault"),
      howto: make("howto"),
      docs: make("docs"),
    };
  }, []);

  const trustNavMap: Partial<
    Record<
      ActiveModule,
      { label: string; labelEn: string; breadcrumb: string; breadcrumbEn: string }
    >
  > = {
    about: {
      label: "Tentang Kami",
      labelEn: "About Us",
      breadcrumb: "FIGXO / Profil & Pendiri",
      breadcrumbEn: "FIGXO / Profile & Founder",
    },
    contact: {
      label: "Kontak",
      labelEn: "Contact",
      breadcrumb: "FIGXO / Dukungan & Pertanyaan",
      breadcrumbEn: "FIGXO / Support & Inquiries",
    },
    privacy: {
      label: "Kebijakan Privasi",
      labelEn: "Privacy Policy",
      breadcrumb: "FIGXO / Privasi & Cookie",
      breadcrumbEn: "FIGXO / Privacy & Cookies",
    },
    terms: {
      label: "Ketentuan Layanan",
      labelEn: "Terms of Service",
      breadcrumb: "FIGXO / Syarat Penggunaan",
      breadcrumbEn: "FIGXO / Terms of Service",
    },
    disclaimer: {
      label: "Disclaimer",
      labelEn: "Disclaimer",
      breadcrumb: "FIGXO / Batasan & Penafian",
      breadcrumbEn: "FIGXO / Limitations & Notice",
    },
  };

  const currentNav =
    NAV_ITEMS.find((n) => n.id === activeModule) ??
    trustNavMap[activeModule] ??
    NAV_ITEMS[0];

  return (
    <UiLanguageContext.Provider
      value={{
        lang: uiPrefs.language,
        isEn,
        setLang: (language) => setUiPrefs((prev) => ({ ...prev, language })),
        tr,
      }}
    >
    <ToolNavigationContext.Provider
      value={{
        activeModule,
        navigateToModule,
      }}
    >
    <div className="min-h-screen bg-slate-50 text-slate-900 flex w-full">
      {/* Desktop Sidebar (Expandable / WordPress-style Icon-only Rail) */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:z-40 bg-white border-r border-slate-200 transition-all duration-150 ${
          uiPrefs.sidebarCollapsed
            ? "lg:w-16"
            : uiPrefs.fontScale === "normal"
            ? "lg:w-64"
            : "lg:w-72"
        }`}
      >
        <div
          className={`h-14 sm:h-16 shrink-0 flex items-center border-b border-slate-200 ${
            uiPrefs.sidebarCollapsed ? "px-2 justify-center" : "px-5 justify-between"
          }`}
        >
          {!uiPrefs.sidebarCollapsed && <BrandLogo />}
          <button
            type="button"
            onClick={() =>
              setUiPrefs((prev) => ({
                ...prev,
                sidebarCollapsed: !prev.sidebarCollapsed,
              }))
            }
            title={
              uiPrefs.sidebarCollapsed
                ? tr("Lebarkan Menu Kiri", "Expand Left Menu")
                : tr("Ciutkan Menu ke Ikon Saja", "Collapse Menu to Icons")
            }
            aria-label={
              uiPrefs.sidebarCollapsed
                ? tr("Lebarkan Menu Kiri", "Expand Left Menu")
                : tr("Ciutkan Menu ke Ikon Saja", "Collapse Menu to Icons")
            }
            className={`rounded-md transition-all shrink-0 ${
              uiPrefs.sidebarCollapsed
                ? "p-1.5 hover:bg-slate-100 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
                : "p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            {uiPrefs.sidebarCollapsed ? (
              <BrandLogo compact />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav
          onScroll={() => {
            clearFlyoutTimer();
            setHoveredFlyout(null);
          }}
          className={`sidebar-scroll flex-1 min-h-0 px-2 overflow-y-auto overflow-x-hidden overscroll-contain ${
            uiPrefs.sidebarCollapsed ? "py-2 space-y-0.5" : "py-4 space-y-1"
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const navLabel = isEn ? item.labelEn : item.label;
            const hasSub = Boolean(item.subItems && item.subItems.length > 0);
            const isExpanded = Boolean(expandedNavGroups[item.id]);
            const activeSubId = activeSubByModule[item.id];

            return (
              <div key={item.id} className="space-y-0.5">
                <div className="flex items-center gap-0.5">
                  <a
                    href={getPageSeoByModule(item.id).path}
                    onClick={(e) => {
                      if (
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey ||
                        e.button !== 0
                      ) {
                        return;
                      }
                      e.preventDefault();
                      clearFlyoutTimer();
                      setHoveredFlyout(null);
                      setActiveModule(item.id);
                      if (hasSub && !uiPrefs.sidebarCollapsed) {
                        setExpandedNavGroups((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }));
                      }
                    }}
                    onMouseEnter={(e) => {
                      if (!uiPrefs.sidebarCollapsed) return;
                      clearFlyoutTimer();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const estHeight = hasSub
                        ? 44 + (item.subItems?.length ?? 0) * 32
                        : 36;
                      const safeTop = Math.min(
                        Math.max(8, rect.top - 4),
                        Math.max(8, window.innerHeight - estHeight - 12)
                      );
                      setHoveredFlyout({
                        moduleId: item.id,
                        label: navLabel,
                        top: safeTop,
                        left: rect.right + 10,
                        subItems: item.subItems,
                      });
                    }}
                    onMouseLeave={() => {
                      if (!uiPrefs.sidebarCollapsed) return;
                      scheduleFlyoutClose();
                    }}
                    title={uiPrefs.sidebarCollapsed ? undefined : navLabel}
                    aria-label={navLabel}
                    aria-current={isActive ? "page" : undefined}
                    aria-expanded={hasSub ? isExpanded : undefined}
                    className={`relative flex-1 min-w-0 flex items-center text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      uiPrefs.sidebarCollapsed
                        ? "justify-center px-0 py-2"
                        : "gap-2.5 px-3 py-2"
                    } ${
                      isActive
                        ? hasSub && !uiPrefs.sidebarCollapsed
                          ? "nav-parent-active border"
                          : "btn-cta-accent"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!uiPrefs.sidebarCollapsed && (
                      <span className="truncate flex-1 text-left">
                        {navLabel}
                      </span>
                    )}
                  </a>

                  {!uiPrefs.sidebarCollapsed && hasSub && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNavGroup(item.id);
                      }}
                      aria-label={
                        isExpanded
                          ? tr(`Tutup submenu ${navLabel}`, `Collapse ${navLabel} submenu`)
                          : tr(`Buka submenu ${navLabel}`, `Expand ${navLabel} submenu`)
                      }
                      aria-expanded={isExpanded}
                      className={`p-1.5 rounded-md transition-colors shrink-0 ${
                        isActive
                          ? "nav-parent-active border border-transparent"
                          : "text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {!uiPrefs.sidebarCollapsed && hasSub && isExpanded && (
                  <div className="ml-4 pl-2.5 border-l border-slate-200 space-y-0.5 py-0.5">
                    {item.subItems!.map((sub) => {
                      const subLabel = isEn ? sub.labelEn : sub.label;
                      const isSubActive = isActive && activeSubId === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSelectSubNav(item.id, sub.id)}
                          title={subLabel}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors text-left ${
                            isSubActive
                              ? "btn-cta-accent font-semibold"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                          }`}
                        >
                          <span className="truncate">{subLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {uiPrefs.sidebarCollapsed && hoveredFlyout && (
          <div
            role={hoveredFlyout.subItems ? "menu" : "tooltip"}
            onMouseEnter={clearFlyoutTimer}
            onMouseLeave={scheduleFlyoutClose}
            style={{
              top: `${hoveredFlyout.top}px`,
              left: `${hoveredFlyout.left}px`,
            }}
            className="hidden lg:block fixed bg-white text-slate-900 border border-slate-200 rounded-lg shadow-xl z-[60] overflow-hidden min-w-[200px] max-w-[280px]"
          >
            <button
              type="button"
              onClick={() => {
                clearFlyoutTimer();
                setActiveModule(hoveredFlyout.moduleId);
                setHoveredFlyout(null);
              }}
              className={`w-full text-left px-3 py-2 text-xs font-bold transition-colors flex items-center justify-between gap-2 ${
                hoveredFlyout.subItems
                  ? "border-b border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-900"
                  : activeModule === hoveredFlyout.moduleId
                  ? "btn-cta-accent"
                  : "hover:bg-slate-50 text-slate-900"
              }`}
            >
              <span className="truncate">{hoveredFlyout.label}</span>
              {hoveredFlyout.subItems && (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </button>

            {hoveredFlyout.subItems && (
              <div className="p-1.5 space-y-0.5">
                {hoveredFlyout.subItems.map((sub) => {
                  const subLabel = isEn ? sub.labelEn : sub.label;
                  const isSubActive =
                    activeModule === hoveredFlyout.moduleId &&
                    activeSubByModule[hoveredFlyout.moduleId] === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        handleSelectSubNav(hoveredFlyout.moduleId, sub.id)
                      }
                      className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md transition-colors truncate ${
                        isSubActive
                          ? "btn-cta-accent font-semibold"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                      }`}
                    >
                      {subLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="shrink-0 p-3 bg-white border-t border-slate-200 text-xs text-slate-500 space-y-2 relative z-10">
          {!uiPrefs.sidebarCollapsed && (
            <div className="px-1 space-y-1">
              <p className="font-medium text-slate-700">
                {tr("Ringkasan Portofolio", "Portfolio Summary")}
              </p>
              <p className="tabular-nums">
                {articles.length} {tr("artikel tercatat", "tracked articles")}{" "}
                <span aria-hidden="true">·</span>{" "}
                {articles.filter((a) => a.monthlyViews < 50).length}{" "}
                {tr("kritis", "critical")}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              setUiPrefs((prev) => ({
                ...prev,
                sidebarCollapsed: !prev.sidebarCollapsed,
              }))
            }
            title={
              uiPrefs.sidebarCollapsed
                ? tr("Lebarkan Menu Kiri", "Expand Left Menu")
                : tr("Ciutkan Menu (Ikon Saja)", "Collapse Menu (Icons Only)")
            }
            className={`w-full flex items-center text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md py-2 transition-colors ${
              uiPrefs.sidebarCollapsed ? "justify-center px-0" : "gap-2 px-2.5"
            }`}
          >
            {uiPrefs.sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" />
                <span>{tr("Ciutkan Menu", "Collapse Menu")}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-full bg-white h-full border-r border-slate-200 flex flex-col z-10 overflow-y-auto">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label={tr("Tutup menu", "Close menu")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                const navLabel = isEn ? item.labelEn : item.label;
                const hasSub = Boolean(item.subItems && item.subItems.length > 0);
                const isExpanded = Boolean(expandedNavGroups[item.id]);
                const activeSubId = activeSubByModule[item.id];
                return (
                  <div key={item.id} className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <a
                        href={getPageSeoByModule(item.id).path}
                        onClick={(e) => {
                          if (
                            e.metaKey ||
                            e.ctrlKey ||
                            e.shiftKey ||
                            e.altKey ||
                            e.button !== 0
                          ) {
                            return;
                          }
                          e.preventDefault();
                          setActiveModule(item.id);
                          if (hasSub) {
                            setExpandedNavGroups((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }));
                          } else {
                            setMobileMenuOpen(false);
                          }
                        }}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                          isActive
                            ? hasSub
                              ? "nav-parent-active border"
                              : "btn-cta-accent"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{navLabel}</span>
                      </a>
                      {hasSub && (
                        <button
                          type="button"
                          onClick={() => toggleNavGroup(item.id)}
                          aria-expanded={isExpanded}
                          className="p-2 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 shrink-0"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                    {hasSub && isExpanded && (
                      <div className="ml-4 pl-2.5 border-l border-slate-200 space-y-0.5 py-0.5">
                        {item.subItems!.map((sub) => {
                          const subLabel = isEn ? sub.labelEn : sub.label;
                          const isSubActive = isActive && activeSubId === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleSelectSubNav(item.id, sub.id)}
                              className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md transition-colors truncate ${
                                isSubActive
                                  ? "btn-cta-accent font-semibold"
                                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                              }`}
                            >
                              {subLabel}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Static Sticky Header Bar: Left Shield/Menu Toggle + Breadcrumb, Right Responsive Controls + CTA */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {/* Mobile Left Sidebar Trigger: Shield Emblem only */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center p-1 hover:bg-slate-100 rounded-md transition-all hover:scale-105 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              title={tr("Buka Menu Samping", "Open Sidebar Menu")}
              aria-label={tr("Buka navigasi", "Open navigation")}
            >
              <BrandLogo compact />
            </button>
            <div className="hidden sm:block text-sm text-slate-500 truncate min-w-0">
              <span className="font-semibold text-slate-900">
                {isEn ? currentNav.labelEn : currentNav.label}
              </span>
              <span className="hidden xl:inline">
                {" "}
                <span aria-hidden="true">/</span>{" "}
                {(isEn ? currentNav.breadcrumbEn : currentNav.breadcrumb)
                  .split("/")[1]
                  ?.trim()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2.5 shrink-0">
            {/* Quick Jump (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setQuickJumpOpen(true)}
              title={tr("Pencarian Cepat (Ctrl+K)", "Quick Jump (Ctrl+K)")}
              aria-label={tr("Pencarian Cepat", "Quick Jump")}
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 h-8 sm:h-9 bg-slate-100 border border-slate-200 rounded-md text-slate-600 hover:bg-white hover:border-slate-300 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-xs font-medium">
                {tr("Cari...", "Jump...")}
              </span>
              <kbd className="hidden xl:inline-block px-1 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-400">
                Ctrl+K
              </kbd>
            </button>

            {/* AI History Drawer */}
            <button
              type="button"
              onClick={() => {
                setHistorySelectedId(null);
                setHistoryDrawerOpen(true);
              }}
              title={tr("Riwayat Hasil AI", "AI Result History")}
              aria-label={tr("Riwayat Hasil AI", "AI Result History")}
              className="relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 border border-slate-200 rounded-md text-slate-700 hover:bg-white hover:border-slate-300 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {historyCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  {historyCount > 99 ? "99+" : historyCount}
                </span>
              )}
            </button>

            {/* Link ke Website Pencari Ide Nama Domain: domainname.web.id */}
            <a
              href="https://domainname.web.id"
              target="_blank"
              rel="noopener noreferrer"
              title={tr(
                "Cari Ide Nama Domain Baru (domainname.web.id)",
                "Find New Domain Name Ideas (domainname.web.id)"
              )}
              aria-label={tr(
                "Cari Ide Nama Domain Baru di domainname.web.id",
                "Find New Domain Name Ideas at domainname.web.id"
              )}
              className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md shrink-0 hover:border-slate-300 transition-colors"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded text-slate-700 hover:bg-white hover:text-slate-900 transition-colors">
                <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </a>

            {/* Tema: Mobile & Tablet single dropdown button, Desktop 4 icon buttons */}
            {(() => {
              const themeOptions = [
                {
                  id: "pale-white" as const,
                  label: "Normal Pale White",
                  Icon: Sun,
                },
                {
                  id: "desert-storm" as const,
                  label: "Desert Storm",
                  Icon: Mountain,
                },
                {
                  id: "dark-navy" as const,
                  label: "Dark Navy Future",
                  Icon: Moon,
                },
                {
                  id: "dark-green" as const,
                  label: "Dark Green Hacker",
                  Icon: Terminal,
                },
              ];
              const activeTheme =
                themeOptions.find((t) => t.id === uiPrefs.themePalette) ||
                themeOptions[0];
              const ActiveThemeIcon = activeTheme.Icon;

              return (
                <>
                  {/* Mobile & Tablet compact theme dropdown */}
                  <div ref={themePopoverRef} className="relative lg:hidden shrink-0">
                    <div
                      role="group"
                      aria-label={tr("Pilih Tema Warna", "Select Color Theme")}
                      className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFontPopoverOpen(false);
                          setContrastPopoverOpen(false);
                          setThemePopoverOpen((prev) => !prev);
                        }}
                        title={`${tr("Tema", "Theme")}: ${activeTheme.label}`}
                        aria-label={`${tr("Tema", "Theme")}: ${activeTheme.label}`}
                        aria-expanded={themePopoverOpen}
                        aria-haspopup="menu"
                        className={`w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded transition-colors ${
                          themePopoverOpen
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-700 hover:text-slate-900"
                        }`}
                      >
                        <ActiveThemeIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                    {themePopoverOpen && (
                      <div
                        role="menu"
                        aria-label={tr("Pilih Tema Warna", "Select Color Theme")}
                        className="absolute right-0 top-full mt-2 w-48 max-w-[calc(100vw-1rem)] bg-white border border-slate-200 rounded-lg shadow-xl p-1.5 z-50 space-y-0.5"
                      >
                        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {tr("Palet Warna", "Color Theme")}
                        </div>
                        {themeOptions.map(({ id, label, Icon }) => {
                          const isSelected = uiPrefs.themePalette === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={isSelected}
                              onClick={() => {
                                setUiPrefs((prev) => ({
                                  ...prev,
                                  themePalette: id,
                                }));
                                setThemePopoverOpen(false);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                                isSelected
                                  ? "bg-slate-100 text-slate-900 font-semibold"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{label}</span>
                              </span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Desktop expanded 4 theme icons */}
                  <div
                    role="group"
                    aria-label={tr("Pilih Tema Warna", "Select Color Theme")}
                    className="hidden lg:inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-md shrink-0"
                  >
                    {themeOptions.map(({ id, label, Icon }) => {
                      const isSelected = uiPrefs.themePalette === id;
                      const fullTitle = `${tr("Tema", "Theme")}: ${label}`;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            setUiPrefs((prev) => ({
                              ...prev,
                              themePalette: id,
                            }))
                          }
                          title={fullTitle}
                          aria-label={fullTitle}
                          aria-pressed={isSelected}
                          className={`w-8 h-8 inline-flex items-center justify-center rounded transition-colors shrink-0 ${
                            isSelected
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-500 hover:text-slate-900"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()}

            {/* Bahasa: Mobile & Tablet 1 toggle flag, Desktop 2 flag buttons */}
            <div
              role="group"
              aria-label={tr("Pilih Bahasa", "Select Language")}
              className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-md shrink-0"
            >
              {/* Mobile & Tablet single toggle button */}
              <button
                type="button"
                onClick={() =>
                  setUiPrefs((prev) => ({
                    ...prev,
                    language: prev.language === "id" ? "en" : "id",
                  }))
                }
                title={
                  uiPrefs.language === "id"
                    ? "Bahasa: Indonesia (klik untuk English)"
                    : "Language: English (tap for Indonesian)"
                }
                aria-label={
                  uiPrefs.language === "id"
                    ? "Switch language to English"
                    : "Switch language to Indonesian"
                }
                className="lg:hidden w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded bg-white shadow-xs shrink-0"
              >
                {uiPrefs.language === "id" ? (
                  <svg
                    viewBox="0 0 18 12"
                    className="w-4 h-3 rounded-[2px] border border-slate-300"
                    aria-hidden="true"
                  >
                    <rect width="18" height="6" y="0" fill="#DC2626" />
                    <rect width="18" height="6" y="6" fill="#FFFFFF" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 18 12"
                    className="w-4 h-3 rounded-[2px] border border-slate-300"
                    aria-hidden="true"
                  >
                    <rect width="18" height="12" fill="#1D4ED8" />
                    <path d="M0 0L18 12M18 0L0 12" stroke="#FFFFFF" strokeWidth="2.2" />
                    <path d="M0 0L18 12M18 0L0 12" stroke="#DC2626" strokeWidth="1" />
                    <path d="M9 0V12M0 6H18" stroke="#FFFFFF" strokeWidth="3.4" />
                    <path d="M9 0V12M0 6H18" stroke="#DC2626" strokeWidth="2" />
                  </svg>
                )}
              </button>

              {/* Desktop 2 flag buttons (English primary, Indonesian secondary) */}
              <button
                type="button"
                onClick={() =>
                  setUiPrefs((prev) => ({ ...prev, language: "en" }))
                }
                title="Language: English"
                aria-label="Language: English"
                aria-pressed={uiPrefs.language === "en"}
                className={`hidden lg:inline-flex w-8 h-8 items-center justify-center rounded transition-colors shrink-0 ${
                  uiPrefs.language === "en"
                    ? "bg-white shadow-xs"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                <svg
                  viewBox="0 0 18 12"
                  className="w-4 h-3 rounded-[2px] border border-slate-300"
                  aria-hidden="true"
                >
                  <rect width="18" height="12" fill="#1D4ED8" />
                  <path d="M0 0L18 12M18 0L0 12" stroke="#FFFFFF" strokeWidth="2.2" />
                  <path d="M0 0L18 12M18 0L0 12" stroke="#DC2626" strokeWidth="1" />
                  <path d="M9 0V12M0 6H18" stroke="#FFFFFF" strokeWidth="3.4" />
                  <path d="M9 0V12M0 6H18" stroke="#DC2626" strokeWidth="2" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() =>
                  setUiPrefs((prev) => ({ ...prev, language: "id" }))
                }
                title="Bahasa: Indonesia"
                aria-label="Bahasa: Indonesia"
                aria-pressed={uiPrefs.language === "id"}
                className={`hidden lg:inline-flex w-8 h-8 items-center justify-center rounded transition-colors shrink-0 ${
                  uiPrefs.language === "id"
                    ? "bg-white shadow-xs"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                <svg
                  viewBox="0 0 18 12"
                  className="w-4 h-3 rounded-[2px] border border-slate-300"
                  aria-hidden="true"
                >
                  <rect width="18" height="6" y="0" fill="#DC2626" />
                  <rect width="18" height="6" y="6" fill="#FFFFFF" />
                </svg>
              </button>
            </div>

            {/* Huruf: Mobile single dropdown button, Desktop 3 A-size buttons */}
            {(() => {
              const fontOptions = [
                {
                  id: "normal" as const,
                  label: tr("Normal", "Normal"),
                  fullLabel: tr("Huruf: Normal", "Text: Normal"),
                  iconSize: "w-3 h-3",
                  strokeWidth: 2,
                  plus: false,
                },
                {
                  id: "senior" as const,
                  label: tr("Besar (52+)", "Large (52+)"),
                  fullLabel: tr("Huruf: Besar (52+)", "Text: Large (52+)"),
                  iconSize: "w-4 h-4",
                  strokeWidth: 2.25,
                  plus: false,
                },
                {
                  id: "xlarge" as const,
                  label: tr("Ekstra (52+)", "Extra (52+)"),
                  fullLabel: tr("Huruf: Ekstra (52+)", "Text: Extra (52+)"),
                  iconSize: "w-[18px] h-[18px]",
                  strokeWidth: 2.4,
                  plus: true,
                },
              ];
              const activeFont =
                fontOptions.find((f) => f.id === uiPrefs.fontScale) ||
                fontOptions[0];

              const renderAGlyph = (
                iconSize: string,
                strokeWidth: number,
                plus: boolean
              ) => (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={iconSize}
                  aria-hidden="true"
                >
                  <path d={plus ? "M3.5 19L9 5L14.5 19" : "M5 19L12 5L19 19"} />
                  <path d={plus ? "M5.5 14.5H12.5" : "M7.5 14.5H16.5"} />
                  {plus && <path d="M18.5 7V13M15.5 10H21.5" />}
                </svg>
              );

              return (
                <>
                  {/* Mobile & Tablet compact font-size dropdown */}
                  <div ref={fontPopoverRef} className="relative lg:hidden shrink-0">
                    <div
                      role="group"
                      aria-label={tr("Pilih Ukuran Huruf", "Select Text Size")}
                      className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setThemePopoverOpen(false);
                          setContrastPopoverOpen(false);
                          setFontPopoverOpen((prev) => !prev);
                        }}
                        title={activeFont.fullLabel}
                        aria-label={activeFont.fullLabel}
                        aria-expanded={fontPopoverOpen}
                        aria-haspopup="menu"
                        className={`w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded transition-colors ${
                          fontPopoverOpen
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-700 hover:text-slate-900"
                        }`}
                      >
                        {renderAGlyph(
                          activeFont.iconSize,
                          activeFont.strokeWidth,
                          activeFont.plus
                        )}
                      </button>
                    </div>
                    {fontPopoverOpen && (
                      <div
                        role="menu"
                        aria-label={tr("Pilih Ukuran Huruf", "Select Text Size")}
                        className="absolute right-0 top-full mt-2 w-44 max-w-[calc(100vw-1rem)] bg-white border border-slate-200 rounded-lg shadow-xl p-1.5 z-50 space-y-0.5"
                      >
                        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {tr("Ukuran Huruf", "Text Size")}
                        </div>
                        {fontOptions.map(
                          ({ id, label, iconSize, strokeWidth, plus }) => {
                            const isSelected = uiPrefs.fontScale === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={isSelected}
                                onClick={() => {
                                  setUiPrefs((prev) => ({
                                    ...prev,
                                    fontScale: id,
                                  }));
                                  setFontPopoverOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                                  isSelected
                                    ? "bg-slate-100 text-slate-900 font-semibold"
                                    : "text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <span className="w-5 inline-flex items-center justify-center shrink-0">
                                    {renderAGlyph(iconSize, strokeWidth, plus)}
                                  </span>
                                  <span>{label}</span>
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                )}
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>

                  {/* Desktop expanded 3 font-size icons */}
                  <div
                    role="group"
                    aria-label={tr("Pilih Ukuran Huruf", "Select Text Size")}
                    className="hidden lg:inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-md shrink-0"
                  >
                    {fontOptions.map(
                      ({ id, fullLabel, iconSize, strokeWidth, plus }) => {
                        const isSelected = uiPrefs.fontScale === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              setUiPrefs((prev) => ({
                                ...prev,
                                fontScale: id,
                              }))
                            }
                            title={fullLabel}
                            aria-label={fullLabel}
                            aria-pressed={isSelected}
                            className={`w-8 h-8 inline-flex items-center justify-center rounded transition-colors shrink-0 ${
                              isSelected
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-500 hover:text-slate-900"
                            }`}
                          >
                            {renderAGlyph(iconSize, strokeWidth, plus)}
                          </button>
                        );
                      }
                    )}
                  </div>
                </>
              );
            })()}

            {/* Kontras Font vs Latar (0-100) */}
            <div ref={contrastPopoverRef} className="relative shrink-0">
              <div
                role="group"
                aria-label={tr(
                  "Atur Kontras Huruf & Latar",
                  "Adjust Font & Background Contrast"
                )}
                className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md shrink-0"
              >
                <button
                  type="button"
                  onClick={() => {
                    setThemePopoverOpen(false);
                    setFontPopoverOpen(false);
                    setContrastPopoverOpen((prev) => !prev);
                  }}
                  title={`${tr("Kontras Huruf/Latar", "Font/BG Contrast")}: ${uiPrefs.fontContrast}/100`}
                  aria-label={`${tr("Kontras Huruf/Latar", "Font/BG Contrast")}: ${uiPrefs.fontContrast}/100`}
                  aria-expanded={contrastPopoverOpen}
                  aria-haspopup="dialog"
                  className={`relative w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded transition-colors shrink-0 ${
                    contrastPopoverOpen || uiPrefs.fontContrast !== 50
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Contrast className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  {uiPrefs.fontContrast !== 50 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-600"
                    />
                  )}
                </button>
              </div>

              {contrastPopoverOpen && (
                <div
                  role="dialog"
                  aria-label={tr(
                    "Pengaturan Kontras Huruf vs Latar",
                    "Font vs Background Contrast Settings"
                  )}
                  className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-lg shadow-xl p-3.5 z-50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {tr("Kontras Huruf / Latar", "Font / BG Contrast")}
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                      {uiPrefs.fontContrast} / 100
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={uiPrefs.fontContrast}
                      onChange={(e) =>
                        setUiPrefs((prev) => ({
                          ...prev,
                          fontContrast: clampContrastValue(e.target.value),
                        }))
                      }
                      aria-label={tr(
                        "Skala kontras huruf dan latar 0 sampai 100",
                        "Font and background contrast scale 0 to 100"
                      )}
                      className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                      <span>0 · {tr("Lembut", "Soft")}</span>
                      <span>50 · {tr("Standar", "Default")}</span>
                      <span>100 · {tr("Tajam", "Sharp")}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {([20, 50, 80, 100] as const).map((preset) => {
                      const active = uiPrefs.fontContrast === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setUiPrefs((prev) => ({
                              ...prev,
                              fontContrast: preset,
                            }))
                          }
                          className={`py-1 px-1.5 text-[11px] font-mono font-medium rounded border transition-colors ${
                            active
                              ? "btn-cta-accent border-transparent"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2 space-y-0.5">
                    <p className="text-xs font-semibold text-slate-900 leading-snug">
                      {tr("Contoh Teks Utama", "Primary Sample Text")}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {tr(
                        "Keterangan sekunder vs latar belakang saat ini.",
                        "Secondary caption against current background."
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedRescueArticle(null);
                setActiveModule("rescue");
              }}
              title={tr("Audit Artikel Baru", "Audit New Article")}
              aria-label={tr("Audit Artikel Baru", "Audit New Article")}
              className="btn-cta-accent px-2.5 sm:px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 sm:hidden" />
              <span className="hidden sm:inline">
                {tr("Audit Artikel Baru", "Audit New Article")}
              </span>
            </button>
          </div>
        </header>

        <main ref={mainRef} className="relative flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8">
          <GlobalWpBoxToggles containerRef={mainRef} activeModule={activeModule} />
          {activeModule === "dashboard" && (
            <SurvivalDashboard
              articles={articles}
              config={config}
              onUpdateConfig={setConfig}
              onAddArticle={handleAddArticle}
              onDeleteArticle={handleDeleteArticle}
              onResetSampleData={handleResetSampleData}
              onOpenRescue={handleOpenRescue}
              onCheckAiRisk={handleCheckAiRisk}
              onGoToBrief={handleGoToBrief}
            />
          )}

          {activeModule === "quiz" && (
            <UseCaseQuizPage onNavigateTarget={handleQuizNavigate} />
          )}

          {activeModule === "aiguard" && (
            <AiReplacementGuardLab
              initialTitle={aiGuardDraft.title}
              initialNiche={aiGuardDraft.niche}
              initialLanguage={aiGuardDraft.language}
              onGoToBrief={handleGoToBrief}
              onGoToWidget={handleGoToWidget}
            />
          )}

          {activeModule === "rescue" && (
            <TrafficRescueLab
              articles={articles}
              selectedArticle={selectedRescueArticle}
              onSelectArticle={setSelectedRescueArticle}
              onSaveAudit={handleSaveAudit}
              onGoToBrief={handleGoToBrief}
            />
          )}

          {activeModule === "gtrends" && (
            <GoogleTrendsValidatorLab
              onGoToBrief={handleGoToBrief}
              activeSubNav={
                subNavRequest?.module === "gtrends" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.gtrends}
            />
          )}

          {activeModule === "trends" && (
            <TrendRadarLab
              onGoToBrief={handleGoToBrief}
              onGoToWidget={handleGoToWidget}
            />
          )}

          {activeModule === "adsense" && (
            <AdSenseMonetizationLab
              monthlyTargetIdr={config.targetMonthlyIncomeIdr}
              initialWidgetIdea={widgetDraft.idea}
              initialWidgetNiche={widgetDraft.niche}
              initialSubTab={widgetDraft.subTab}
              checkedChecklistIds={checkedChecklistIds}
              onToggleChecklist={handleToggleChecklist}
              onGoToBrief={handleGoToBrief}
              activeSubNav={
                subNavRequest?.module === "adsense" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.adsense}
            />
          )}

          {activeModule === "toolideas" && (
            <MicroToolOpportunityLab
              domains={localizedDomains}
              initialDomain={toolIdeaDraft.domain}
              initialTopic={toolIdeaDraft.topic}
              initialTitle={toolIdeaDraft.title}
              onGoToWidget={handleGoToWidget}
              onGoToBrief={handleGoToBrief}
            />
          )}

          {activeModule === "brief" && (
            <ContentBriefStudio
              articles={articles}
              initialTopic={briefDraft.topic}
              initialNiche={briefDraft.niche}
            />
          )}

          {activeModule === "links" && (
            <LinkArchitectLab
              articles={articles}
              checkedBlogKitIds={checkedBlogKitIds}
              onToggleBlogKit={handleToggleBlogKit}
              activeSubNav={
                subNavRequest?.module === "links" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.links}
            />
          )}

          {activeModule === "domains" && (
            <DomainStockPage
              domains={domains}
              onSetDomains={setDomains}
              trackerByDomain={trackerByDomain}
              auditingFootprintDomain={auditingFootprintDomain}
              groundingLoadingDomain={groundingLoadingDomain}
              onRunFootprintAudit={handleRunFootprintAudit}
              onRunSerpGrounding={handleRunSerpGrounding}
              onApplyGscMetrics={handleApplyGscMetrics}
              onSaveSerp={handleSaveSerp}
              onOpenDailyForDomain={handleOpenDailyForDomain}
              onOpenVaultForDomain={(domain) => {
                setFocusedVaultDomain(domain);
                setActiveModule("vault");
                setMobileMenuOpen(false);
              }}
              onOpenBlueprintForDomain={(domain, niche) => {
                setBlueprintDraft({ domain, niche });
                setActiveModule("blueprint");
                setMobileMenuOpen(false);
              }}
              onGoToBrief={handleGoToBrief}
              onGoToWidget={handleGoToWidget}
              onGoToToolIdeas={handleGoToToolIdeas}
              onCheckAiRisk={(title, niche) => {
                setAiGuardDraft({ title, niche, language: uiPrefs.language });
                setActiveModule("aiguard");
                setMobileMenuOpen(false);
              }}
              activeSubNav={
                subNavRequest?.module === "domains" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.domains}
            />
          )}

          {activeModule === "blueprint" && (
            <DomainFutureBlueprintLab
              domains={localizedDomains}
              initialDomain={blueprintDraft.domain}
              initialNiche={blueprintDraft.niche}
              onGoToBrief={handleGoToBrief}
              onGoToWidget={handleGoToWidget}
              onGoToToolIdeas={handleGoToToolIdeas}
              onCheckAiRisk={(title, niche) => {
                setAiGuardDraft({ title, niche, language: uiPrefs.language });
                setActiveModule("aiguard");
                setMobileMenuOpen(false);
              }}
              onOpenVaultForDomain={(domain) => {
                setFocusedVaultDomain(domain);
                setActiveModule("vault");
                setMobileMenuOpen(false);
              }}
              activeSubNav={
                subNavRequest?.module === "blueprint" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.blueprint}
            />
          )}

          {activeModule === "daily" && (
            <DailyInstructionsPage
              domains={localizedDomains}
              trackerByDomain={trackerByDomain}
              auditingDomain={auditingFootprintDomain}
              groundingLoadingDomain={groundingLoadingDomain}
              focusedDomain={focusedDailyDomain}
              onFocusDomain={setFocusedDailyDomain}
              onRunFootprintAudit={handleRunFootprintAudit}
              onRunSerpGrounding={handleRunSerpGrounding}
              onApplyGscMetrics={handleApplyGscMetrics}
              onSaveSerp={handleSaveSerp}
              onUpdateDomainStatus={handleUpdateDomainStatus}
              onGoToBrief={handleGoToBrief}
              onGoToWidget={handleGoToWidget}
              onGoToDomainStock={() => {
                setActiveModule("domains");
                setMobileMenuOpen(false);
              }}
              activeSubNav={
                subNavRequest?.module === "daily" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.daily}
            />
          )}

          {activeModule === "vault" && (
            <DomainAiVaultPage
              domains={localizedDomains}
              focusedDomain={focusedVaultDomain}
              onClearFocusedDomain={() => setFocusedVaultDomain(null)}
              activeSubNav={
                subNavRequest?.module === "vault" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.vault}
            />
          )}

          {activeModule === "glossary" && (
            <GlossaryPage
              onNavigateModule={(mod) => {
                setActiveModule(mod);
                setMobileMenuOpen(false);
              }}
            />
          )}

          {activeModule === "howto" && (
            <HowToPage
              onOpenTarget={(mod, subId) => {
                if (subId) {
                  handleSelectSubNav(mod, subId);
                } else {
                  navigateToModule(mod);
                }
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              activeSubNav={
                subNavRequest?.module === "howto" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.howto}
            />
          )}

          {activeModule === "docs" && (
            <DocumentationPage
              onNavigateModule={(mod) => {
                setActiveModule(mod);
                setMobileMenuOpen(false);
              }}
              activeSubNav={
                subNavRequest?.module === "docs" ? subNavRequest : null
              }
              onSubNavChange={subNavCallbacks.docs}
            />
          )}
          {activeModule === "about" && (
            <AboutPage onNavigateModule={navigateToModule} />
          )}

          {activeModule === "contact" && (
            <ContactPage onNavigateModule={navigateToModule} />
          )}

          {activeModule === "privacy" && (
            <PrivacyPolicyPage onNavigateModule={navigateToModule} />
          )}

          {activeModule === "terms" && (
            <TermsPage onNavigateModule={navigateToModule} />
          )}

          {activeModule === "disclaimer" && (
            <DisclaimerPage onNavigateModule={navigateToModule} />
          )}

          {activeModule === "methodology" && (
            <MethodologyPage onNavigateModule={navigateToModule} />
          )}
        </main>

        <footer className="mt-auto border-t border-slate-200 bg-white px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
              <button
                type="button"
                onClick={() => navigateToModule("about")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "about" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Tentang Kami", "About Us")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("contact")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "contact" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Kontak", "Contact")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("privacy")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "privacy" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Kebijakan Privasi", "Privacy Policy")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("terms")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "terms" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Ketentuan Layanan", "Terms")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("disclaimer")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "disclaimer" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                Disclaimer
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("methodology")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "methodology" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Metodologi & Changelog", "Methodology")}
              </button>
              <button
                type="button"
                onClick={() => openCookieSettings()}
                className="cursor-pointer transition-colors hover:text-slate-900"
              >
                {tr("Pengaturan Cookie", "Cookie Settings")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("howto")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "howto" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Panduan", "How To Guide")}
              </button>
              <button
                type="button"
                onClick={() => navigateToModule("glossary")}
                className={`cursor-pointer transition-colors hover:text-slate-900 ${
                  activeModule === "glossary" ? "font-semibold text-slate-900 underline" : ""
                }`}
              >
                {tr("Glosarium", "Glossary")}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <a
                href="mailto:figxo.com@gmail.com"
                className="hover:text-slate-900 transition-colors"
              >
                figxo.com@gmail.com
              </a>
              <span aria-hidden="true">·</span>
              <span>© 2026 FIGXO</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
    <CookieConsentBanner onNavigateModule={navigateToModule} />
    <AiHistoryDrawer
      open={historyDrawerOpen}
      onClose={() => setHistoryDrawerOpen(false)}
      initialSelectedId={historySelectedId}
      onOpenLab={(mod, subTab) => {
        if (subTab) {
          handleSelectSubNav(mod, subTab);
        } else {
          navigateToModule(mod);
        }
      }}
    />
    <QuickJumpModal
      open={quickJumpOpen}
      onClose={() => setQuickJumpOpen(false)}
      navItems={NAV_ITEMS}
      onNavigatePage={(mod) => navigateToModule(mod)}
      onNavigateSubTab={(mod, subId) => handleSelectSubNav(mod, subId)}
      onOpenHistory={(entryId) => {
        setHistorySelectedId(entryId ?? null);
        setHistoryDrawerOpen(true);
      }}
      onToggleLanguage={() =>
        setUiPrefs((prev) => ({
          ...prev,
          language: prev.language === "en" ? "id" : "en",
        }))
      }
      onOpenCookieSettings={() => openCookieSettings()}
    />
    </ToolNavigationContext.Provider>
    </UiLanguageContext.Provider>
  );
}
