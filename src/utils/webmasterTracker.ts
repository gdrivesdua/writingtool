import {
  classifyDomainEntry,
  computeLiveDaysToExpiry,
  INITIAL_DOMAIN_STOCK,
  type DomainStockItem,
  type DomainStockStatus,
} from "../data/domainStock";
import type {
  DomainProgressEvaluation,
  DomainWebmasterState,
  FootprintAuditSnapshot,
  GscDomainMetrics,
  ProgressCheckpointLevel,
  RenewalVerdict,
  SerpHealthInput,
  SerpHealthStatus,
} from "../types/webmaster";

export const STORAGE_DOMAIN_STOCK_KEY_V2 = "writing_tool_domain_stock_v2";
export const STORAGE_DOMAIN_STOCK_KEY_V1 = "writing_tool_domain_stock_v1";
export const STORAGE_WEBMASTER_TRACKER_KEY = "writing_tool_webmaster_tracker_v1";

export function loadStoredDomainStock(): DomainStockItem[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_DOMAIN_STOCK_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as DomainStockItem[];
      if (Array.isArray(parsed)) {
        return parsed.map((d) => {
          const aiResilience =
            d.aiResilience ??
            classifyDomainEntry(d.domain, {
              domainStatus: d.domainStatus,
              registered: d.registered,
              ageDays: d.ageDays,
              ageYears: d.ageYears,
              expires: d.expires,
              daysToExpiry: d.daysToExpiry,
              registrar: d.registrar,
              ianaId: d.ianaId,
              firstArchived: d.firstArchived,
              archivedBeforeRegistration: d.archivedBeforeRegistration,
            }).aiResilience;
          return {
            ...d,
            daysToExpiry: computeLiveDaysToExpiry(d.expires, d.daysToExpiry),
            aiResilience,
          };
        });
      }
    }

    const rawV1 = localStorage.getItem(STORAGE_DOMAIN_STOCK_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Array<{
        domain: string;
        status: DomainStockStatus;
      }>;
      const statusMap = new Map(parsedV1.map((item) => [item.domain, item.status]));
      return INITIAL_DOMAIN_STOCK.map((item) => ({
        ...item,
        status: statusMap.get(item.domain) ?? item.status,
      }));
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_DOMAIN_STOCK;
}

export function loadWebmasterTrackerMap(): Record<string, DomainWebmasterState> {
  try {
    const raw = localStorage.getItem(STORAGE_WEBMASTER_TRACKER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DomainWebmasterState>;
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export const CHECKPOINT_META: Record<
  ProgressCheckpointLevel,
  { title: string; shortLabel: string; criteria: string }
> = {
  0: {
    title: "Level 0 — Parkir / Kosong",
    shortLabel: "L0 Parkir",
    criteria: "DNS belum terhubung, halaman parkir/for sale, atau belum diaudit aktif.",
  },
  1: {
    title: "Level 1 — Fondasi Teknis",
    shortLabel: "L1 Fondasi",
    criteria: "DNS + HTTP + SSL aktif, bukan halaman parkir, serta robots/sitemap mulai tersedia.",
  },
  2: {
    title: "Level 2 — Siap Indeks",
    shortLabel: "L2 Siap Indeks",
    criteria: "Robots tidak memblokir, sitemap XML valid, dan struktur halaman dasar siap dirayapi.",
  },
  3: {
    title: "Level 3 — Siap Daftar AdSense",
    shortLabel: "L3 Siap AdSense",
    criteria: "4 halaman wajib (About, Contact, Privacy, Disclaimer) lengkap & siap review AdSense.",
  },
  4: {
    title: "Level 4 — Terpasang AdSense",
    shortLabel: "L4 AdSense Aktif",
    criteria: "ads.txt valid (google.com, pub-) dan/atau skrip adsbygoogle.js aktif terpasang.",
  },
  5: {
    title: "Level 5 — Optimasi & Skala",
    shortLabel: "L5 Skala",
    criteria: "AdSense aktif + status SERP sehat/momentum dengan indeksasi stabil (>= 10 URL).",
  },
};

export const EMPTY_SERP_INPUT: SerpHealthInput = {
  indexedUrlsCount: null,
  brandedPosition: null,
  mainKeyword: "",
  hasAiOverview: "unknown",
  momentumNotes: "",
  lastSerpCheckAt: "",
  verificationSource: "none",
  groundingAudit: null,
  gscMetrics: null,
};

export function createInitialTrackerState(domain: string): DomainWebmasterState {
  return {
    domain,
    footprint: null,
    serp: { ...EMPTY_SERP_INPUT },
    manualLevelOverride: null,
    history: [],
    updatedAt: "",
  };
}

export function isGroundingCacheFresh(
  serp?: SerpHealthInput,
  ttlHours = 6
): boolean {
  const checkedAt = serp?.groundingAudit?.checkedAt;
  if (!checkedAt || serp?.groundingAudit?.error) return false;
  const ms = Date.parse(checkedAt);
  if (Number.isNaN(ms)) return false;
  return Date.now() - ms < ttlHours * 3600 * 1000;
}

export function deriveDefaultKeywordFromDomain(item: DomainStockItem): string {
  const sld = item.domain.split(".")[0] || item.domain;
  if (item.strategyType === "Micro-Tool Magnet") {
    return `${sld.replace(/-/g, " ")} online`;
  }
  return sld.replace(/-/g, " ");
}

export function buildGoogleSearchUrls(
  domain: string,
  mainKeyword?: string
): {
  siteQueryUrl: string;
  brandedQueryUrl: string;
  mainKeywordUrl: string;
} {
  const cleanDomain = domain.trim().toLowerCase();
  const sld = cleanDomain.split(".")[0] || cleanDomain;
  const kw = (mainKeyword || sld.replace(/-/g, " ")).trim();
  return {
    siteQueryUrl: `https://www.google.com/search?q=${encodeURIComponent(
      `site:${cleanDomain}`
    )}`,
    brandedQueryUrl: `https://www.google.com/search?q=${encodeURIComponent(
      `"${cleanDomain}"`
    )}`,
    mainKeywordUrl: `https://www.google.com/search?q=${encodeURIComponent(kw)}`,
  };
}

export function computeSerpHealthStatus(
  item: DomainStockItem,
  footprint: FootprintAuditSnapshot | null,
  serp: SerpHealthInput
): {
  status: SerpHealthStatus;
  indexRatio: number | null;
  effectiveIndexedCount: number | null;
  submittedUrlCount: number | null;
  serpConfidenceLabel: string;
} {
  const sitemapUrls = footprint?.sitemapXml?.estimatedUrls ?? 0;
  const submittedUrlCount =
    serp.gscMetrics?.gscSubmittedCount !== null &&
    serp.gscMetrics?.gscSubmittedCount !== undefined &&
    serp.gscMetrics.gscSubmittedCount > 0
      ? serp.gscMetrics.gscSubmittedCount
      : sitemapUrls > 0
      ? sitemapUrls
      : null;

  const effectiveIndexedCount =
    serp.gscMetrics?.gscIndexedCount !== null &&
    serp.gscMetrics?.gscIndexedCount !== undefined
      ? serp.gscMetrics.gscIndexedCount
      : serp.indexedUrlsCount;

  const indexRatio =
    submittedUrlCount && effectiveIndexedCount !== null
      ? Number((effectiveIndexedCount / submittedUrlCount).toFixed(2))
      : null;

  const hasGsc = Boolean(
    serp.gscMetrics &&
      (serp.gscMetrics.gscIndexedCount !== null ||
        serp.gscMetrics.impressions28d !== null ||
        serp.gscMetrics.clicks28d !== null)
  );
  const hasManual =
    Boolean(serp.lastSerpCheckAt) ||
    serp.indexedUrlsCount !== null ||
    serp.brandedPosition !== null ||
    serp.hasAiOverview !== "unknown" ||
    serp.momentumNotes.trim().length > 0;
  const hasValidGrounding = Boolean(
    serp.groundingAudit && !serp.groundingAudit.error
  );

  let serpConfidenceLabel = "Belum Dicek";
  if (hasGsc && hasManual) {
    serpConfidenceLabel = "Hibrida (GSC + 1-Klik)";
  } else if (hasGsc) {
    serpConfidenceLabel = "Akurat (Impor GSC)";
  } else if (hasManual) {
    serpConfidenceLabel = "Cek Manual 1-Klik";
  } else if (hasValidGrounding) {
    serpConfidenceLabel = "Estimasi Grounding (Non-Eksak)";
  }

  if (!hasGsc && !hasManual && !hasValidGrounding) {
    return {
      status: "Belum Dicek SERP",
      indexRatio,
      effectiveIndexedCount,
      submittedUrlCount,
      serpConfidenceLabel,
    };
  }

  const effectiveAiOverview: "yes" | "no" | "unknown" =
    serp.hasAiOverview !== "unknown"
      ? serp.hasAiOverview
      : serp.groundingAudit?.aiOverviewRisk ?? "unknown";

  if (
    footprint?.robotsTxt?.blocksAll ||
    effectiveIndexedCount === 0 ||
    (indexRatio !== null && (submittedUrlCount ?? 0) >= 5 && indexRatio < 0.25) ||
    (effectiveIndexedCount === null &&
      hasValidGrounding &&
      serp.groundingAudit?.domainPresenceIndication === "minim-atau-belum" &&
      footprint &&
      !footprint.isParked)
  ) {
    return {
      status: "Terkendala Indeks (Bottleneck)",
      indexRatio,
      effectiveIndexedCount,
      submittedUrlCount,
      serpConfidenceLabel,
    };
  }

  if (
    effectiveAiOverview === "yes" &&
    (item.aiResilience.score <= 6 ||
      serp.brandedPosition === null ||
      serp.brandedPosition > 10)
  ) {
    return {
      status: "Risiko AI Overview",
      indexRatio,
      effectiveIndexedCount,
      submittedUrlCount,
      serpConfidenceLabel,
    };
  }

  const gscPos = serp.gscMetrics?.avgPosition ?? null;
  if (
    serp.momentumNotes.trim().length > 0 ||
    (serp.brandedPosition !== null &&
      serp.brandedPosition >= 11 &&
      serp.brandedPosition <= 25) ||
    (gscPos !== null && gscPos >= 11 && gscPos <= 25)
  ) {
    return {
      status: "Sinyal Momentum",
      indexRatio,
      effectiveIndexedCount,
      submittedUrlCount,
      serpConfidenceLabel,
    };
  }

  if (effectiveAiOverview === "yes") {
    return {
      status: "Risiko AI Overview",
      indexRatio,
      effectiveIndexedCount,
      submittedUrlCount,
      serpConfidenceLabel,
    };
  }

  return {
    status: "Sehat & Siap Skala",
    indexRatio,
    effectiveIndexedCount,
    submittedUrlCount,
    serpConfidenceLabel,
  };
}

export function computeAutoCheckpointLevel(
  footprint: FootprintAuditSnapshot | null,
  serp: SerpHealthInput,
  serpStatus: SerpHealthStatus
): ProgressCheckpointLevel {
  if (!footprint || !footprint.dnsResolved || footprint.isParked) {
    return 0;
  }

  const httpOk =
    footprint.httpStatus !== null &&
    footprint.httpStatus >= 200 &&
    footprint.httpStatus < 400;

  if (!httpOk) {
    return 0;
  }

  const effectiveIndexed =
    serp.gscMetrics?.gscIndexedCount ?? serp.indexedUrlsCount ?? 0;

  const hasAdsenseLive =
    (footprint.adsTxt.found && footprint.adsTxt.hasGoogleLine) ||
    footprint.scripts.adsbygoogle;

  if (hasAdsenseLive) {
    const indexedOkForScale = effectiveIndexed >= 10;
    if (
      indexedOkForScale &&
      (serpStatus === "Sehat & Siap Skala" || serpStatus === "Sinyal Momentum")
    ) {
      return 5;
    }
    return 4;
  }

  const pages = footprint.requiredPages;
  const requiredCount = [
    pages.about,
    pages.contact,
    pages.privacyPolicy,
    pages.disclaimer,
  ].filter(Boolean).length;

  const readyToIndex =
    !footprint.robotsTxt.blocksAll &&
    footprint.robotsTxt.found &&
    footprint.sitemapXml.found;

  if (
    readyToIndex &&
    requiredCount === 4 &&
    (footprint.sitemapXml.estimatedUrls >= 5 || effectiveIndexed >= 1)
  ) {
    return 3;
  }

  if (readyToIndex && (requiredCount >= 2 || footprint.sitemapXml.estimatedUrls >= 3)) {
    return 2;
  }

  return 1;
}

export function evaluateDomainProgress(
  item: DomainStockItem,
  state?: DomainWebmasterState,
  isEn = false
): DomainProgressEvaluation {
  const tr = (idText: string, enText: string) => (isEn ? enText : idText);
  const footprint = state?.footprint ?? null;
  const serp = state?.serp ?? EMPTY_SERP_INPUT;
  const {
    status: serpStatus,
    indexRatio,
    effectiveIndexedCount,
    submittedUrlCount,
    serpConfidenceLabel,
  } = computeSerpHealthStatus(item, footprint, serp);
  const autoLevel = computeAutoCheckpointLevel(footprint, serp, serpStatus);
  const effectiveLevel =
    state?.manualLevelOverride !== null && state?.manualLevelOverride !== undefined
      ? state.manualLevelOverride
      : autoLevel;

  // Compute Stale status (> 14 days without footprint audit, SERP check, grounding, or GSC import)
  const timestamps = [
    footprint?.auditedAt,
    serp.lastSerpCheckAt,
    serp.groundingAudit?.checkedAt,
    serp.gscMetrics?.importedAt,
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => Date.parse(v))
    .filter((ms) => !Number.isNaN(ms));

  let daysSinceLastUpdate: number | null = null;
  let isStale = true;
  if (timestamps.length > 0) {
    const latestMs = Math.max(...timestamps);
    daysSinceLastUpdate = Math.max(
      0,
      Math.floor((Date.now() - latestMs) / 86400000)
    );
    isStale = daysSinceLastUpdate > 14;
  }

  // Renewal / Strategic Verdict
  let renewalVerdict: RenewalVerdict = "Garap Bertahap";
  let renewalReason = tr(
    "Domain dalam kondisi stabil; lanjutkan pembangunan bertahap sesuai prioritas niche.",
    "Domain is in stable shape; continue phased rollout according to niche priority."
  );

  const isExpiring60 = item.daysToExpiry <= 60;
  const isLowValue =
    item.scores.adsenseRevenueGrowth <= 5 ||
    item.scores.adsenseApproval <= 4 ||
    item.status === "risk-skip" ||
    item.risks.legal.level === "Tinggi";

  if (isExpiring60 && effectiveLevel === 0 && isLowValue) {
    renewalVerdict = "Jangan Perpanjang";
    renewalReason = tr(
      `Sisa masa aktif ${item.daysToExpiry} hari, masih Level 0 (Parkir/Kosong), dan skor AdSense/keamanan rendah (${item.scores.adsenseRevenueGrowth}/10). Lebih hemat membiarkan hangus daripada memperpanjang.`,
      `${item.daysToExpiry} days left, still at Level 0 (Parked/Empty), and low AdSense/safety score (${item.scores.adsenseRevenueGrowth}/10). Cheaper to let expire than renew.`
    );
  } else if (
    isExpiring60 &&
    (effectiveLevel >= 2 ||
      item.scores.adsenseRevenueGrowth >= 7 ||
      item.aiResilience.score >= 7)
  ) {
    renewalVerdict = "Prioritas Garap / Perpanjang";
    renewalReason = tr(
      `Kedaluwarsa ${item.daysToExpiry} hari lagi, namun punya skor potensi AdSense ${item.scores.adsenseRevenueGrowth}/10 & daya tahan AI ${item.aiResilience.score}/10. Segera amankan perpanjangan dan dorong monetisasi.`,
      `Expires in ${item.daysToExpiry} days, with strong AdSense potential (${item.scores.adsenseRevenueGrowth}/10) & AI resilience (${item.aiResilience.score}/10). Renew promptly and push monetization.`
    );
  } else if (item.status === "risk-skip") {
    renewalVerdict = "Evaluasi / Abaikan";
    renewalReason = tr(
      "Domain ditandai Waspada/Skip (risiko merek dagang, instansi, atau kebijakan AdSense).",
      "Domain flagged Risk / Skip (trademark, government impersonation, or AdSense policy risk)."
    );
  } else if (
    (effectiveLevel === 2 || effectiveLevel === 3) &&
    item.scores.adsenseApproval >= 6
  ) {
    renewalVerdict = "Prioritas Garap / Perpanjang";
    renewalReason = tr(
      `Sudah berada di Level ${effectiveLevel} (dekat monetisasi AdSense) dengan skor lolos ${item.scores.adsenseApproval}/10.`,
      `Already at Level ${effectiveLevel} (close to AdSense monetization) with approval score ${item.scores.adsenseApproval}/10.`
    );
  } else if (item.status === "priority" && item.aiResilience.score >= 7) {
    renewalVerdict = "Prioritas Garap / Perpanjang";
    renewalReason = tr(
      `Aset prioritas bernilai tinggi (Ketahanan AI ${item.aiResilience.score}/10, Tumbuh AdSense ${item.scores.adsenseRevenueGrowth}/10).`,
      `High-value priority asset (AI Resilience ${item.aiResilience.score}/10, AdSense Revenue ${item.scores.adsenseRevenueGrowth}/10).`
    );
  }

  // Urgency Score (0-100)
  let score = 0;

  // 1. Expiry pressure (0-28)
  if (item.daysToExpiry <= 14) score += 28;
  else if (item.daysToExpiry <= 60) score += 22;
  else if (item.daysToExpiry <= 120) score += 10;
  else score += 3;

  // 2. Potential AdSense + AI resilience (0-25)
  const potentialNorm =
    (item.scores.adsenseRevenueGrowth +
      item.scores.adsenseApproval +
      item.aiResilience.score) /
    30;
  score += Math.round(potentialNorm * 25);

  // 3. Proximity to monetization (Level 2-3 highest!) (0-24)
  if (effectiveLevel === 3) score += 24;
  else if (effectiveLevel === 2) score += 22;
  else if (effectiveLevel === 4) score += 16;
  else if (effectiveLevel === 1) score += 14;
  else if (effectiveLevel === 5) score += 10;
  else score += item.status === "priority" ? 12 : 4;

  // 4. Stale alert (>14 days or never checked) (+13)
  if (isStale) score += 13;

  // 5. SERP bottleneck / momentum opportunity (+10)
  if (
    serpStatus === "Terkendala Indeks (Bottleneck)" ||
    serpStatus === "Sinyal Momentum" ||
    serpStatus === "Risiko AI Overview"
  ) {
    score += 10;
  } else if (serpStatus === "Belum Dicek SERP" && effectiveLevel >= 1) {
    score += 6;
  }

  if (item.status === "risk-skip" && !isExpiring60) {
    score = Math.min(score, 32);
  }

  const urgencyScore = Math.max(0, Math.min(100, score));

  // Actionable Daily Instruction Generation
  let recommendedMinutes = 30;
  let dailyTaskTitle = "Audit Footprint & Rencana Konten Awal";
  let dailyTaskCategory: DomainProgressEvaluation["dailyTaskCategory"] =
    "Fondasi Teknis";
  let technicalAndSerpReason = "";
  let actionChecklist: string[] = [];

  const missingPages: string[] = [];
  if (footprint) {
    if (!footprint.requiredPages.about) missingPages.push("About");
    if (!footprint.requiredPages.contact) missingPages.push("Contact");
    if (!footprint.requiredPages.privacyPolicy) missingPages.push("Privacy Policy");
    if (!footprint.requiredPages.disclaimer) missingPages.push("Disclaimer");
  }

  if (renewalVerdict === "Jangan Perpanjang") {
    recommendedMinutes = 10;
    dailyTaskCategory = "Keputusan Renewal";
    dailyTaskTitle = tr(
      `Evaluasi Akhir: Jangan Perpanjang ${item.domain}`,
      `Final Review: Do Not Renew ${item.domain}`
    );
    technicalAndSerpReason = renewalReason;
    actionChecklist = isEn
      ? [
          "Confirm there are no valuable backlinks/assets before disabling auto-renew.",
          "Reallocate renewal budget to Level 2–3 Micro-Tool or High-CPC domains.",
          "Mark status as 'Risk / Skip' once finalized.",
        ]
      : [
          "Pastikan tidak ada backlink/aset berharga sebelum menonaktifkan auto-renew.",
          "Alihkan anggaran perpanjangan ke domain Micro-Tool atau High-CPC Level 2–3.",
          "Ubah status garapan menjadi 'Waspada / Skip' bila sudah final dilepas.",
        ];
  } else if (!footprint) {
    recommendedMinutes = 15;
    dailyTaskCategory = "Fondasi Teknis";
    dailyTaskTitle = tr(
      `Jalankan Cek Footprint & Validasi Awal ${item.domain}`,
      `Run Footprint Check & Initial Audit for ${item.domain}`
    );
    technicalAndSerpReason = tr(
      `Belum ada catatan audit teknis terbaru (${
        isExpiring60 ? `sisa ${item.daysToExpiry} hari kedaluwarsa` : "status Stale > 14 hari"
      }). Potensi AdSense ${item.scores.adsenseRevenueGrowth}/10 & ketahanan AI ${
        item.aiResilience.score
      }/10.`,
      `No recent technical audit recorded (${
        isExpiring60 ? `${item.daysToExpiry} days until expiry` : "Stale > 14 days"
      }). AdSense potential ${item.scores.adsenseRevenueGrowth}/10 & AI resilience ${
        item.aiResilience.score
      }/10.`
    );
    actionChecklist = isEn
      ? [
          "Click 'Live Footprint Check' to inspect DNS, SSL, parking pages, robots.txt & ads.txt.",
          "Run a quick Google check (site:domain) and save indexed URL count.",
          `Prepare core concept: ${item.suggestedConcept}`,
        ]
      : [
          "Klik 'Cek Footprint Live' untuk memeriksa DNS, SSL, halaman parkir, robots.txt & ads.txt.",
          "Lakukan cek cepat Google (site:domain) lalu simpan jumlah URL terindeks.",
          `Siapkan konsep inti: ${item.suggestedConcept}`,
        ];
  } else if (effectiveLevel === 0) {
    recommendedMinutes = 45;
    dailyTaskCategory = "Fondasi Teknis";
    dailyTaskTitle = tr(
      `Aktifkan Hosting, SSL & Deploy Tool/Artikel Pembuka`,
      `Activate Hosting, SSL & Launch Starter Tool/Article`
    );
    technicalAndSerpReason = tr(
      `${
        footprint.parkedReason || "Domain masih berada di Level 0 (Parkir/Offline)."
      } Potensi pertumbuhan AdSense ${item.scores.adsenseRevenueGrowth}/10.`,
      `${
        footprint.parkedReason || "Domain is still at Level 0 (Parked/Offline)."
      } AdSense revenue growth score: ${item.scores.adsenseRevenueGrowth}/10.`
    );
    actionChecklist = isEn
      ? [
          "Point DNS to active hosting and verify valid SSL (HTTPS 200 OK).",
          "Publish homepage + micro-tool or pillar guide to exit parked status.",
          "Add robots.txt & sitemap.xml, then rerun Live Footprint Check.",
        ]
      : [
          "Arahkan DNS ke hosting aktif dan pastikan sertifikat SSL (HTTPS 200 OK) valid.",
          "Pasang halaman utama + micro-tool/artikel pilar agar lepas dari status parkir.",
          "Tambahkan robots.txt & sitemap.xml lalu jalankan ulang Cek Footprint Live.",
        ];
  } else if (serpStatus === "Terkendala Indeks (Bottleneck)") {
    recommendedMinutes = 35;
    dailyTaskCategory = "Perbaikan Indeks SERP";
    dailyTaskTitle = tr(
      `Atasi Bottleneck Indeksasi (${
        footprint.robotsTxt.blocksAll
          ? "robots.txt memblokir"
          : `${serp.indexedUrlsCount ?? 0} terindeks`
      })`,
      `Resolve Indexing Bottleneck (${
        footprint.robotsTxt.blocksAll
          ? "robots.txt blocking"
          : `${serp.indexedUrlsCount ?? 0} indexed`
      })`
    );
    technicalAndSerpReason = tr(
      `Status SERP mendeteksi hambatan indeksasi (${
        indexRatio !== null
          ? `rasio ${Math.round(indexRatio * 100)}% dari ${footprint.sitemapXml.estimatedUrls} URL sitemap`
          : "0 URL terindeks pada site:"
      }).`,
      `SERP status indicates an indexing bottleneck (${
        indexRatio !== null
          ? `${Math.round(indexRatio * 100)}% ratio of ${footprint.sitemapXml.estimatedUrls} sitemap URLs`
          : "0 indexed URLs on site:"
      }).`
    );
    actionChecklist = isEn
      ? [
          footprint.robotsTxt.blocksAll
            ? "Remove 'Disallow: /' from robots.txt immediately so Googlebot can crawl."
            : "Inspect Google Search Console ('Crawled - currently not indexed') and strengthen unique content.",
          "Resubmit sitemap.xml and add internal links from homepage to deeper URLs.",
          "Retest site:domain in 3–5 days and update the SERP health form.",
        ]
      : [
          footprint.robotsTxt.blocksAll
            ? "Segera hapus 'Disallow: /' di robots.txt agar Googlebot dapat merayapi situs."
            : "Periksa Google Search Console (Crawled - currently not indexed) dan perkuat konten unik.",
          "Submit ulang sitemap.xml dan hubungkan internal link dari halaman beranda ke URL terdalam.",
          "Uji ulang query site:domain dalam 3–5 hari dan perbarui form hasil SERP.",
        ];
  } else if (effectiveLevel === 1 || effectiveLevel === 2) {
    recommendedMinutes = 40;
    dailyTaskCategory = "Kejar Approval AdSense";
    dailyTaskTitle = tr(
      `Lengkapi ${
        missingPages.length > 0 ? missingPages.join(", ") : "Konten & Sitemap"
      } menuju Level 3`,
      `Complete ${
        missingPages.length > 0 ? missingPages.join(", ") : "Content & Sitemap"
      } toward Level 3`
    );
    technicalAndSerpReason = tr(
      `Domain sudah aktif (HTTP ${
        footprint.httpStatus ?? "-"
      }) namun masih kurang kelengkapan AdSense (${
        missingPages.length > 0
          ? `belum terdeteksi: ${missingPages.join(", ")}`
          : "perlu memperbanyak URL terindeks"
      }).`,
      `Domain is live (HTTP ${
        footprint.httpStatus ?? "-"
      }) but still missing AdSense readiness items (${
        missingPages.length > 0
          ? `missing: ${missingPages.join(", ")}`
          : "needs more indexed URLs"
      }).`
    );
    actionChecklist = isEn
      ? [
          missingPages.length > 0
            ? `Create and footer-link required pages: ${missingPages.join(", ")}.`
            : "Verify sitemap.xml lists at least 10–15 high-value pages.",
          "Use Link & Structure Architect to ensure sitemap, JSON-LD, and author bio are live.",
          "Rerun Live Footprint Check to advance to Level 3 (AdSense Ready).",
        ]
      : [
          missingPages.length > 0
            ? `Buat dan tautkan di footer halaman wajib: ${missingPages.join(", ")}.`
            : "Verifikasi sitemap.xml berisi minimal 10–15 halaman bernilai tinggi.",
          "Gunakan Arsitek Link & Struktur untuk memastikan sitemap, JSON-LD, dan profil penulis aktif.",
          "Jalankan Cek Footprint Live kembali untuk naik ke Level 3 (Siap Daftar AdSense).",
        ];
  } else if (effectiveLevel === 3) {
    recommendedMinutes = 25;
    dailyTaskCategory = "Kejar Approval AdSense";
    dailyTaskTitle = tr(
      `Finalisasi Pendaftaran AdSense & Verifikasi ads.txt`,
      `Finalize AdSense Submission & Verify ads.txt`
    );
    technicalAndSerpReason = tr(
      `Fondasi & 4 halaman wajib sudah lengkap (Level 3). Cek SERP: ${serpStatus}. Selangkah lagi menuju monetisasi aktif!`,
      `Foundation & 4 mandatory pages are complete (Level 3). SERP: ${serpStatus}. One step from active monetization!`
    );
    actionChecklist = isEn
      ? [
          "Add domain inside Google AdSense dashboard and place verification <head> code / ads.txt.",
          "Check for broken links and clean mobile navigation.",
          "Once installed, rerun Live Footprint Check to advance automatically to Level 4.",
        ]
      : [
          "Daftarkan domain di dashboard Google AdSense dan pasang kode verifikasi <head> / ads.txt.",
          "Pastikan tidak ada tautan rusak dan menu navigasi mobile rapi.",
          "Setelah kode terpasang, klik Cek Footprint Live untuk naik otomatis ke Level 4.",
        ];
  } else if (serpStatus === "Sinyal Momentum") {
    recommendedMinutes = 45;
    dailyTaskCategory = "Optimasi Momentum & Skala";
    dailyTaskTitle = tr(
      `Dorong Keyword Momentum (Posisi 11–25) Masuk Halaman 1`,
      `Push Momentum Keywords (Pos 11–25) onto Page 1`
    );
    technicalAndSerpReason = tr(
      `Terdeteksi sinyal momentum SERP (${
        serp.momentumNotes || `Posisi brand #${serp.brandedPosition}`
      }). Peningkatan CTR & internal link berpeluang melipatgandakan RPM.`,
      `SERP momentum detected (${
        serp.momentumNotes || `Branded rank #${serp.brandedPosition}`
      }). Improving CTR & internal links can multiply RPM.`
    );
    actionChecklist = isEn
      ? [
          "Publish 2–3 supporting spoke posts with descriptive internal links to the momentum page.",
          "Refresh headline CTR, add JSON-LD schema & an interactive micro-tool.",
          "Review above-the-fold AdSense unit placement safely.",
        ]
      : [
          "Tambahkan 2–3 artikel Spoke pendukung dan tautkan dengan anchor deskriptif ke halaman momentum.",
          "Perbarui judul (CTR), tambah FAQ JSON-LD & micro-tool kalkulator interaktif.",
          "Pantau posisi dan penempatan unit iklan AdSense above-the-fold secara aman.",
        ];
  } else if (serpStatus === "Risiko AI Overview") {
    recommendedMinutes = 40;
    dailyTaskCategory = "Optimasi Momentum & Skala";
    dailyTaskTitle = tr(
      `Suntik Micro-Tool / Data Unik untuk Melawan AI Overview`,
      `Add Micro-Tool / Unique Data to Counter AI Overview`
    );
    technicalAndSerpReason = tr(
      `AI Overview muncul pada keyword utama (${
        serp.mainKeyword || item.domain
      }) sedangkan skor ketahanan AI saat ini ${item.aiResilience.score}/10.`,
      `AI Overview appears on primary keyword (${
        serp.mainKeyword || item.domain
      }) while current AI resilience score is ${item.aiResilience.score}/10.`
    );
    actionChecklist = isEn
      ? [
          item.aiResilience.survivalPlaybook,
          "Embed original benchmark tables or an interactive calculator so AI Overview doesn't absorb all clicks.",
          "Recheck SERP movement after updating the page.",
        ]
      : [
          item.aiResilience.survivalPlaybook,
          "Sematkan tabel data uji coba pribadi atau kalkulator interaktif agar AI Overview tidak mencuri semua klik.",
          "Catat ulang pergerakan posisi SERP setelah pembaruan konten.",
        ];
  } else {
    recommendedMinutes = 25;
    dailyTaskCategory =
      effectiveLevel >= 4 ? "Optimasi Momentum & Skala" : "Validasi SERP Berkala";
    dailyTaskTitle =
      effectiveLevel >= 4
        ? tr(
            `Skalakan Kluster Topik & Audit RPM AdSense`,
            `Scale Topic Clusters & Audit AdSense RPM`
          )
        : tr(
            `Perbarui Cek SERP & Tambah Artikel Pilar`,
            `Refresh SERP Check & Add Pillar Article`
          );
    technicalAndSerpReason = isStale
      ? tr(
          `Data terakhir sudah berumur ${daysSinceLastUpdate ?? ">14"} hari (Stale Alert). Perlu validasi SERP terbaru.`,
          `Last update is ${daysSinceLastUpdate ?? ">14"} days old (Stale Alert). Fresh SERP check recommended.`
        )
      : tr(
          `Domain sehat (${CHECKPOINT_META[effectiveLevel].shortLabel}, SERP: ${serpStatus}).`,
          `Domain is healthy (${CHECKPOINT_META[effectiveLevel].shortLabel}, SERP: ${serpStatus}).`
        );
    actionChecklist = isEn
      ? [
          "Use Google quick links (site:domain & primary keyword) to log fresh index & rank data.",
          "Add contextual internal links between pages inside the same topic cluster.",
          "Save updated SERP metrics so urgency scoring stays accurate.",
        ]
      : [
          "Buka tombol pintas Google (site:domain & keyword utama) untuk mencatat indeks & posisi terbaru.",
          "Tambahkan internal link antar-artikel dalam kluster niche yang sama.",
          "Simpan pembaruan SERP agar skor urgensi tetap akurat.",
        ];
  }

  return {
    effectiveLevel,
    autoLevel,
    levelLabel: CHECKPOINT_META[effectiveLevel].shortLabel,
    serpStatus,
    serpConfidenceLabel,
    effectiveIndexedCount,
    submittedUrlCount,
    urgencyScore,
    isStale,
    daysSinceLastUpdate,
    indexRatio,
    renewalVerdict,
    renewalReason,
    recommendedMinutes,
    dailyTaskTitle,
    dailyTaskCategory,
    technicalAndSerpReason,
    actionChecklist,
  };
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "," || ch === ";") && !inQuotes) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function extractHostname(value: string): string {
  const trimmed = value
    .trim()
    .toLowerCase()
    .replace(/^sc-domain:/, "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "");
  const host = trimmed.split("/")[0]?.split("?")[0]?.split(":")[0] ?? "";
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : "";
}

function parseOptionalInt(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const cleaned = String(val).replace(/[^\d.-]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : null;
}

function parseOptionalFloat(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const cleaned = String(val).replace(",", ".").replace(/[^\d.-]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Number(n.toFixed(1)) : null;
}

export function looksLikeBinaryOrZip(text: string): boolean {
  if (!text) return false;
  if (
    text.startsWith("PK\x03\x04") ||
    text.startsWith("PK\x05\x06") ||
    text.startsWith("PK\x07\x08") ||
    text.startsWith("%PDF-") ||
    text.startsWith("\xD0\xCF\x11\xE0")
  ) {
    return true;
  }
  const sample = text.slice(0, 2000);
  if (sample.includes("\u0000")) return true;
  if (
    /^PK[\s\S]{0,80}(chart|pages|queries|countries|devices|filters|dates|search appearance|halaman|kueri|tanggal)\.csv/i.test(
      sample
    )
  ) {
    return true;
  }
  let suspiciousCount = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (
      code === 0xfffd ||
      (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d)
    ) {
      suspiciousCount++;
    }
  }
  return sample.length >= 20 && suspiciousCount / sample.length >= 0.08;
}

export interface ParsedGscImportResult {
  matched: Array<{ domain: string; metrics: GscDomainMetrics }>;
  ignoredRows: number;
  needsFallbackDomain?: boolean;
  error?: string;
}

export function parseGscImportText(
  rawText: string,
  knownDomains: DomainStockItem[],
  fallbackDomain?: string
): ParsedGscImportResult {
  const trimmed = rawText.replace(/^\uFEFF/, "").trim();
  if (!trimmed) {
    return { matched: [], ignoredRows: 0, error: "Input CSV/JSON GSC masih kosong." };
  }

  if (looksLikeBinaryOrZip(trimmed)) {
    return {
      matched: [],
      ignoredRows: 0,
      error:
        "File ZIP/biner terdeteksi. Unggah file .zip resmi GSC lewat tombol Pilih File atau ekstrak terlebih dahulu menjadi .csv/.json.",
    };
  }

  const knownSet = new Set(knownDomains.map((d) => d.domain.toLowerCase()));
  const importedAt = new Date().toISOString();
  const byDomain = new Map<
    string,
    {
      indexed: number | null;
      submitted: number | null;
      clicks: number;
      hasClicks: boolean;
      impressions: number;
      hasImpressions: boolean;
      posSum: number;
      posCount: number;
      pageCount: number;
      topQuery: string;
    }
  >();

  let ignoredRows = 0;
  let canInferIndexedFromRows = true;
  let needsFallbackDomain = false;

  const ensureBucket = (dom: string) => {
    let entry = byDomain.get(dom);
    if (!entry) {
      entry = {
        indexed: null,
        submitted: null,
        clicks: 0,
        hasClicks: false,
        impressions: 0,
        hasImpressions: false,
        posSum: 0,
        posCount: 0,
        pageCount: 0,
        topQuery: "",
      };
      byDomain.set(dom, entry);
    }
    return entry;
  };

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      for (const row of rows) {
        if (!row || typeof row !== "object") {
          ignoredRows++;
          continue;
        }
        const rec = row as Record<string, unknown>;
        const rawTarget =
          String(
            rec.domain ??
              rec.site ??
              rec.url ??
              rec.page ??
              rec.topPage ??
              fallbackDomain ??
              ""
          ) || "";
        const dom = extractHostname(rawTarget);
        if (!dom || (knownSet.size > 0 && !knownSet.has(dom))) {
          ignoredRows++;
          continue;
        }
        const bucket = ensureBucket(dom);
        const idx = parseOptionalInt(
          rec.gscIndexedCount ?? rec.indexed ?? rec.indexed_urls ?? rec.validPages
        );
        const sub = parseOptionalInt(
          rec.gscSubmittedCount ?? rec.submitted ?? rec.sitemap_urls ?? rec.totalSitemapUrls
        );
        const clk = parseOptionalInt(rec.clicks28d ?? rec.clicks ?? rec.Clicks);
        const imp = parseOptionalInt(
          rec.impressions28d ?? rec.impressions ?? rec.Impressions
        );
        const pos = parseOptionalFloat(
          rec.avgPosition ?? rec.position ?? rec.Position
        );
        const q = String(rec.topQuery ?? rec.query ?? rec.Query ?? "").trim();

        if (idx !== null) bucket.indexed = idx;
        if (sub !== null) bucket.submitted = sub;
        if (clk !== null) {
          bucket.clicks += clk;
          bucket.hasClicks = true;
        }
        if (imp !== null) {
          bucket.impressions += imp;
          bucket.hasImpressions = true;
        }
        if (pos !== null) {
          bucket.posSum += pos;
          bucket.posCount += 1;
        }
        if (q && !bucket.topQuery) bucket.topQuery = q;
        bucket.pageCount += 1;
      }
    } catch {
      return {
        matched: [],
        ignoredRows: 0,
        error: "Format JSON GSC tidak valid. Pastikan tanda kutip dan kurung kurawal lengkap.",
      };
    }
  } else {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return {
        matched: [],
        ignoredRows: 0,
        error: "CSV GSC minimal membutuhkan 1 baris header dan 1 baris data.",
      };
    }

    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    const findCol = (candidates: string[]) =>
      headers.findIndex((h) => candidates.some((c) => h.includes(c)));

    const domainCol = findCol(["domain", "site", "top pages", "page", "url", "halaman"]);
    const indexedCol = findCol(["indexed", "terindeks", "valid"]);
    const submittedCol = findCol(["submitted", "sitemap", "dikirim"]);
    const clicksCol = findCol(["click", "klik"]);
    const imprCol = findCol(["impression", "tayangan"]);
    const posCol = findCol(["position", "posisi"]);
    const queryCol = findCol(["query", "queries", "kueri", "keyword"]);

    // Chart.csv (Date) / Queries.csv (Top queries) lack URL/domain columns:
    // don't count daily/query rows as indexed pages, and prompt user for Default Domain if missing.
    canInferIndexedFromRows = domainCol >= 0;
    if (domainCol < 0 && !fallbackDomain) {
      needsFallbackDomain = true;
    }

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      const rawDomVal =
        domainCol >= 0 ? cols[domainCol] ?? "" : fallbackDomain ?? "";
      const dom = extractHostname(rawDomVal);
      if (!dom || (knownSet.size > 0 && !knownSet.has(dom))) {
        ignoredRows++;
        continue;
      }
      const bucket = ensureBucket(dom);
      const idx = indexedCol >= 0 ? parseOptionalInt(cols[indexedCol]) : null;
      const sub = submittedCol >= 0 ? parseOptionalInt(cols[submittedCol]) : null;
      const clk = clicksCol >= 0 ? parseOptionalInt(cols[clicksCol]) : null;
      const imp = imprCol >= 0 ? parseOptionalInt(cols[imprCol]) : null;
      const pos = posCol >= 0 ? parseOptionalFloat(cols[posCol]) : null;
      const q = queryCol >= 0 ? (cols[queryCol] ?? "").trim() : "";

      if (idx !== null) bucket.indexed = idx;
      if (sub !== null) bucket.submitted = sub;
      if (clk !== null) {
        bucket.clicks += clk;
        bucket.hasClicks = true;
      }
      if (imp !== null) {
        bucket.impressions += imp;
        bucket.hasImpressions = true;
      }
      if (pos !== null) {
        bucket.posSum += pos;
        bucket.posCount += 1;
      }
      if (q && !bucket.topQuery) bucket.topQuery = q;
      bucket.pageCount += 1;
    }
  }

  const matched = Array.from(byDomain.entries()).map(([domain, b]) => {
    const avgPos =
      b.posCount > 0 ? Number((b.posSum / b.posCount).toFixed(1)) : null;
    // If GSC Top Pages CSV was pasted (no explicit indexed column, URL column present, >0 rows with impressions),
    // use row count as minimum known indexed pages if user omitted explicit indexed column.
    const inferredIndexed =
      b.indexed !== null
        ? b.indexed
        : canInferIndexedFromRows && b.hasImpressions
          ? b.pageCount
          : null;
    return {
      domain,
      metrics: {
        importedAt,
        gscIndexedCount: inferredIndexed,
        gscSubmittedCount: b.submitted,
        clicks28d: b.hasClicks ? b.clicks : null,
        impressions28d: b.hasImpressions ? b.impressions : null,
        avgPosition: avgPos,
        topQuery: b.topQuery,
      },
    };
  });

  return {
    matched,
    ignoredRows,
    ...(needsFallbackDomain ? { needsFallbackDomain: true } : {}),
  };
}

export const CLOUDFLARE_D1_SCHEMA_SQL = `-- Skema Cloudflare D1 (SQLite) untuk Webmaster Tracker FIGXO
CREATE TABLE IF NOT EXISTS domains_inventory (
  domain TEXT PRIMARY KEY,
  niche TEXT NOT NULL,
  strategy_type TEXT NOT NULL,
  status_garapan TEXT NOT NULL,
  registered_at TEXT,
  expires_at TEXT,
  days_to_expiry INTEGER,
  adsense_approval_score INTEGER,
  adsense_growth_score INTEGER,
  ai_resilience_score INTEGER,
  effective_level INTEGER NOT NULL DEFAULT 0,
  urgency_score INTEGER NOT NULL DEFAULT 0,
  renewal_verdict TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS domain_footprint_audits (
  id TEXT PRIMARY KEY,
  domain TEXT NOT NULL,
  audited_at TEXT NOT NULL,
  dns_resolved INTEGER NOT NULL,
  http_status INTEGER,
  ssl_valid INTEGER NOT NULL,
  is_parked INTEGER NOT NULL,
  robots_found INTEGER NOT NULL,
  sitemap_found INTEGER NOT NULL,
  sitemap_estimated_urls INTEGER NOT NULL DEFAULT 0,
  has_about INTEGER NOT NULL,
  has_contact INTEGER NOT NULL,
  has_privacy INTEGER NOT NULL,
  has_disclaimer INTEGER NOT NULL,
  ads_txt_valid INTEGER NOT NULL,
  has_adsbygoogle INTEGER NOT NULL,
  has_gtag INTEGER NOT NULL,
  errors_json TEXT,
  FOREIGN KEY (domain) REFERENCES domains_inventory(domain)
);

CREATE TABLE IF NOT EXISTS domain_serp_snapshots (
  id TEXT PRIMARY KEY,
  domain TEXT NOT NULL,
  checked_at TEXT NOT NULL,
  indexed_urls_count INTEGER,
  branded_position INTEGER,
  main_keyword TEXT,
  has_ai_overview TEXT NOT NULL DEFAULT 'unknown',
  momentum_notes TEXT,
  serp_health_status TEXT NOT NULL,
  FOREIGN KEY (domain) REFERENCES domains_inventory(domain)
);`;

export function buildCloudflareD1ExportPayload(
  domains: DomainStockItem[],
  trackerMap: Record<string, DomainWebmasterState>
) {
  const exportedAt = new Date().toISOString();

  const domainsInventory = domains.map((item) => {
    const state = trackerMap[item.domain];
    const evalRes = evaluateDomainProgress(item, state);
    return {
      domain: item.domain,
      niche: item.niche,
      strategy_type: item.strategyType,
      status_garapan: item.status,
      registered_at: item.registered || null,
      expires_at: item.expires || null,
      days_to_expiry: item.daysToExpiry,
      adsense_approval_score: item.scores.adsenseApproval,
      adsense_growth_score: item.scores.adsenseRevenueGrowth,
      ai_resilience_score: item.aiResilience.score,
      effective_level: evalRes.effectiveLevel,
      urgency_score: evalRes.urgencyScore,
      renewal_verdict: evalRes.renewalVerdict,
      updated_at: state?.updatedAt || exportedAt,
    };
  });

  const footprintAudits = domains
    .map((item) => trackerMap[item.domain]?.footprint)
    .filter((fp): fp is FootprintAuditSnapshot => Boolean(fp))
    .map((fp) => ({
      id: `fp-${fp.domain}-${fp.auditedAt}`,
      domain: fp.domain,
      audited_at: fp.auditedAt,
      dns_resolved: fp.dnsResolved ? 1 : 0,
      http_status: fp.httpStatus,
      ssl_valid: fp.sslValid ? 1 : 0,
      is_parked: fp.isParked ? 1 : 0,
      robots_found: fp.robotsTxt.found ? 1 : 0,
      sitemap_found: fp.sitemapXml.found ? 1 : 0,
      sitemap_estimated_urls: fp.sitemapXml.estimatedUrls,
      has_about: fp.requiredPages.about ? 1 : 0,
      has_contact: fp.requiredPages.contact ? 1 : 0,
      has_privacy: fp.requiredPages.privacyPolicy ? 1 : 0,
      has_disclaimer: fp.requiredPages.disclaimer ? 1 : 0,
      ads_txt_valid: fp.adsTxt.found && fp.adsTxt.hasGoogleLine ? 1 : 0,
      has_adsbygoogle: fp.scripts.adsbygoogle ? 1 : 0,
      has_gtag: fp.scripts.gtag ? 1 : 0,
      errors_json: JSON.stringify(fp.errors),
    }));

  const serpSnapshots = domains
    .map((item) => {
      const state = trackerMap[item.domain];
      if (!state?.serp?.lastSerpCheckAt) return null;
      const evalRes = evaluateDomainProgress(item, state);
      return {
        id: `serp-${item.domain}-${state.serp.lastSerpCheckAt}`,
        domain: item.domain,
        checked_at: state.serp.lastSerpCheckAt,
        indexed_urls_count: state.serp.indexedUrlsCount,
        branded_position: state.serp.brandedPosition,
        main_keyword:
          state.serp.mainKeyword || deriveDefaultKeywordFromDomain(item),
        has_ai_overview: state.serp.hasAiOverview,
        momentum_notes: state.serp.momentumNotes,
        serp_health_status: evalRes.serpStatus,
      };
    })
    .filter(Boolean);

  return {
    schemaVersion: "figxo-d1-v1",
    targetPlatform: "Cloudflare Workers + D1",
    exportedAt,
    counts: {
      domains_inventory: domainsInventory.length,
      domain_footprint_audits: footprintAudits.length,
      domain_serp_snapshots: serpSnapshots.length,
    },
    tables: {
      domains_inventory: domainsInventory,
      domain_footprint_audits: footprintAudits,
      domain_serp_snapshots: serpSnapshots,
    },
  };
}
