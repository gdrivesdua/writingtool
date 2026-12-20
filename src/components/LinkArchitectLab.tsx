import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Network,
  Check,
  Copy,
  AlertTriangle,
  ExternalLink,
  Code2,
  Handshake,
  GitBranch,
} from "lucide-react";
import type {
  BlogArticle,
  InternalLinkArchitectureResult,
  NetworkLinkingStrategyResult,
} from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface LinkArchitectLabProps {
  articles: BlogArticle[];
  checkedBlogKitIds: string[];
  onToggleBlogKit: (id: string) => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

export const LinkArchitectLab: React.FC<LinkArchitectLabProps> = ({
  articles,
  checkedBlogKitIds,
  onToggleBlogKit,
  activeSubNav,
  onSubNavChange,
}) => {
  const { isEn, tr } = useUiLanguage();

  const blogCompletenessItems = useMemo(
    () => [
      {
        id: "kit-tags",
        category: tr("Taksonomi & Crawl", "Taxonomy & Crawl"),
        title: tr(
          "Tags / Label Terkendali (Noindex Tag Tipis)",
          "Controlled Tags (Noindex Thin Tag Archives)"
        ),
        detail: tr(
          "Batasi maksimal 3–5 tag relevan per artikel. Pasang noindex pada halaman arsip tag yang hanya berisi 1–2 artikel agar tidak dianggap thin content oleh Google.",
          "Limit to 3–5 relevant tags per post. Set noindex on tag archives containing fewer than 3 posts to avoid thin-content dilution."
        ),
      },
      {
        id: "kit-writer",
        category: tr("EEAT & Kredibilitas", "E-E-A-T & Trust"),
        title: tr(
          "Writer Name, Author Box & Halaman Profil Penulis",
          "Writer Name, Author Box & Dedicated Author Profile"
        ),
        detail: tr(
          "Tampilkan nama penulis asli, ringkasan keahlian, tanggal pembaruan artikel, dan tautan profil profesional (LinkedIn/GitHub/X) di JSON-LD sameAs.",
          "Display real writer name, credentials summary, last-updated date, and verifiable profile links (LinkedIn/GitHub/X) in JSON-LD sameAs."
        ),
      },
      {
        id: "kit-comments",
        category: tr("Interaksi & Keamanan", "Engagement & Safety"),
        title: tr(
          'Sistem Komentar Termoderasi (rel="ugc nofollow")',
          'Moderated Comment System (rel="ugc nofollow")'
        ),
        detail: tr(
          'Aktifkan moderasi komentar dan pastikan semua tautan di kolom komentar otomatis memakai atribut rel="ugc nofollow" untuk mencegah serangan link spam.',
          'Hold comment links for moderation and enforce rel="ugc nofollow" on comment URLs to prevent spam footprints.'
        ),
      },
      {
        id: "kit-share",
        category: tr("Distribusi Ringan", "Lightweight Sharing"),
        title: tr(
          "Share Buttons Tanpa Script Pihak Ketiga Berat",
          "Share Buttons Without Heavy Third-Party Scripts"
        ),
        detail: tr(
          "Gunakan link berbagi statis (WhatsApp, X, LinkedIn, Salin Tautan) atau navigator.share bawaan browser agar tidak memperlambat skor INP/LCP.",
          "Use zero-script static share links (WhatsApp, X, LinkedIn, Copy Link) or navigator.share so INP and LCP stay fast."
        ),
      },
      {
        id: "kit-search",
        category: tr("Navigasi Pengguna", "Site Navigation"),
        title: tr(
          "Internal Site Search + Breadcrumb Terstruktur",
          "Internal Site Search + Structured Breadcrumbs"
        ),
        detail: tr(
          "Sediakan kotak pencarian internal yang cepat dan breadcrumb Kategori > Judul Artikel lengkap dengan Schema BreadcrumbList.",
          "Provide fast internal search and Category > Post breadcrumbs backed by BreadcrumbList JSON-LD."
        ),
      },
      {
        id: "kit-sitemap",
        category: tr("Indeksasi", "Indexing"),
        title: tr(
          "Sitemap XML Terstruktur (Terpisah dari Arsip Tipis)",
          "Clean XML Sitemap (Excluding Thin Archives)"
        ),
        detail: tr(
          "Pisahkan sitemap artikel utama dan halaman statis, sertakan tag <lastmod> yang akurat, lalu daftarkan ke Google Search Console.",
          "Include canonical posts and core static pages with accurate <lastmod> dates and submit directly in Google Search Console."
        ),
      },
      {
        id: "kit-jsonld",
        category: "Structured Data",
        title: tr(
          "Schema JSON-LD Lengkap (BlogPosting + Person + FAQ)",
          "Full Schema JSON-LD (BlogPosting + Person + FAQ)"
        ),
        detail: tr(
          "Bantu mesin pencari memahami entitas penulis, penerbit, topik utama, dan FAQ agar berpeluang tampil sebagai Rich Results.",
          "Explicitly define Author, Publisher, Breadcrumb, and FAQ entities so search engines parse topical authority cleanly."
        ),
      },
      {
        id: "kit-canonical",
        category: tr("Teknis Duplikasi", "Duplicate Control"),
        title: tr(
          "Self-Referencing Canonical & Robots.txt Bersih",
          "Self-Referencing Canonical & Clean Robots.txt"
        ),
        detail: tr(
          "Pastikan parameter URL seperti ?m=1 (Blogger) atau ?replytocom= (WordPress) mengarah ke URL kanonikal bersih.",
          "Ensure query variants like ?m=1 or ?replytocom= canonicalize cleanly back to the primary permalink."
        ),
      },
      {
        id: "kit-legal",
        category: tr("Kepatuhan AdSense", "AdSense Compliance"),
        title: tr(
          "Halaman Wajib Trust (About, Contact, Privacy Policy, Disclaimer)",
          "Mandatory Trust Pages (About, Contact, Privacy, Disclaimer)"
        ),
        detail: tr(
          "Wajib ada dan tertaut jelas di footer sebelum pengajuan atau peninjauan ulang kualitas situs AdSense.",
          "Must exist and be linked cleanly in the header/footer prior to AdSense site review."
        ),
      },
      {
        id: "kit-related",
        category: tr("Retensi Pembaca", "Reader Retention"),
        title: tr(
          "Related Posts Kontekstual per Silo Niche",
          "Contextual Related Posts per Niche Silo"
        ),
        detail: tr(
          "Tampilkan artikel terkait dari kluster topik yang sama di tengah dan akhir artikel untuk menaikkan pageviews per sesi.",
          "Link topically matching posts within the same silo inline and after the conclusion to lift pages per session."
        ),
      },
    ],
    [tr]
  );

  const [subTab, setSubTab] = useState<"internal" | "blogkit" | "network">(
    "internal"
  );

  useEffect(() => {
    if (!activeSubNav) return;
    if (
      activeSubNav.id === "internal" ||
      activeSubNav.id === "blogkit" ||
      activeSubNav.id === "network"
    ) {
      setSubTab(activeSubNav.id);
    }
  }, [activeSubNav]);

  useEffect(() => {
    onSubNavChange?.(subTab);
  }, [subTab, onSubNavChange]);

  // Tab 1: Internal Linking State
  const [architectureModel, setArchitectureModel] = useState(
    "Hub & Spoke (Pillar-Cluster)"
  );
  const [targetPillar, setTargetPillar] = useState("");
  const [extraArticlesText, setExtraArticlesText] = useState("");
  const [loadingInternal, setLoadingInternal] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [internalResult, setInternalResult] =
    useState<InternalLinkArchitectureResult | null>(null);

  // Tab 2: Blog Completeness & Code Generators State
  const [blogName, setBlogName] = useState(
    tr("Catatan Teknologi & Finansial", "Tech & Finance Notes")
  );
  const [domainUrl, setDomainUrl] = useState("https://yoursite.com");
  const [writerName, setWriterName] = useState("Roy Wikan");
  const [writerRole, setWriterRole] = useState(
    tr(
      "Praktisi IT, Analis Web Traffic & Blogger Multi-Niche",
      "IT Practitioner, Web Traffic Analyst & Multi-Niche Publisher"
    )
  );
  const [sampleTitle, setSampleTitle] = useState(
    tr(
      "Panduan Lengkap Optimasi Biaya Cloud Server untuk UMKM",
      "Complete Guide to Cloud Server Cost Optimization for SMBs"
    )
  );
  const [sampleSlug, setSampleSlug] = useState("cloud-cost-optimization");
  const [sampleTags, setSampleTags] = useState(
    tr(
      "Cloud Computing, Optimasi Biaya, VPS, Infrastruktur IT",
      "Cloud Computing, Cost Optimization, VPS, Infrastructure"
    )
  );
  const [codeView, setCodeView] = useState<
    "sitemap" | "jsonld" | "author-share" | "robots"
  >("sitemap");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 3: Multi-blog & Partner Collaboration State
  const [networkMode, setNetworkMode] = useState<
    "both" | "own-blogs" | "partner-blogs"
  >("both");
  const [ownBlogsDescription, setOwnBlogsDescription] = useState(
    tr(
      "Blog 1: Tutorial Web & AI (ID) | Blog 2: Keuangan Freelancer & Pajak Digital (ID) | Blog 3: SaaS Tools Comparison (EN)",
      "Site 1: Web & AI Workflows | Site 2: Freelancer Finance & Tax | Site 3: SaaS Cost Calculators"
    )
  );
  const [partnerProfile, setPartnerProfile] = useState(
    tr(
      "Blogger teknologi independen, komunitas developer lokal, dan media niche produktivitas kerja",
      "Independent tech publishers, developer communities, and workplace productivity blogs"
    )
  );
  const [collaborationGoal, setCollaborationGoal] = useState(
    tr(
      "Membangun otoritas topik lintas domain dan trafik rujukan berkualitas tanpa melanggar kebijakan Link Spam Google",
      "Build cross-domain topical authority and qualified referral traffic without violating Google Link Spam policies"
    )
  );
  const [loadingNetwork, setLoadingNetwork] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [networkResult, setNetworkResult] =
    useState<NetworkLinkingStrategyResult | null>(null);

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  // Tab 1 Handler
  const handleRunInternalArchitect = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const extraParsed = extraArticlesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((title) => ({
        title,
        niche: tr("Tambahan Manual", "Manual Addition"),
        monthlyViews: 20,
      }));

    const combined = [
      ...articles.map((a) => ({
        title: a.title,
        niche: a.niche,
        monthlyViews: a.monthlyViews,
        currentRpmIdr: a.currentRpmIdr,
      })),
      ...extraParsed,
    ];

    if (combined.length < 2) {
      setInternalError(
        tr(
          "Tambahkan minimal 2 artikel di portofolio atau kolom daftar tambahan.",
          "Add at least 2 articles in your portfolio or the extra URLs box."
        )
      );
      return;
    }

    setLoadingInternal(true);
    setInternalError(null);
    try {
      const resp = await apiFetch("/api/link-architect/internal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articlesList: combined,
          architectureModel,
          targetPillar,
          blogNicheSummary: Array.from(
            new Set(combined.map((c) => c.niche))
          ).join(", "),
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menyusun arsitektur link.",
              "Failed to design internal link map."
            )
        );
      }
      const typed = data as InternalLinkArchitectureResult;
      setInternalResult(typed);
      addAiHistoryEntry({
        moduleId: "links",
        subTab: "internal",
        toolLabelId: "Arsitek Link Internal",
        toolLabelEn: "Internal Link Map",
        title: targetPillar || tr("Peta Internal Link", "Internal Link Map"),
        inputSummary: `Model: ${architectureModel} · Articles: ${combined.length}`,
        resultSummary: typed.strategySummary || "",
        rawData: typed,
      });
    } catch (err) {
      setInternalError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal menghubungi arsitek link.",
              "Failed to contact link architect."
            )
      );
    } finally {
      setLoadingInternal(false);
    }
  };

  // Tab 3 Handler
  const handleRunNetworkStrategy = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoadingNetwork(true);
    setNetworkError(null);
    try {
      const resp = await apiFetch("/api/link-architect/network", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: networkMode,
          ownBlogsDescription,
          partnerProfile,
          collaborationGoal,
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menyusun strategi jaringan blog.",
              "Failed to generate network strategy."
            )
        );
      }
      const typed = data as NetworkLinkingStrategyResult;
      setNetworkResult(typed);
      addAiHistoryEntry({
        moduleId: "links",
        subTab: "network",
        toolLabelId: "Strategi Jaringan Blog",
        toolLabelEn: "Network Link Strategy",
        title: `${networkMode} · ${collaborationGoal.slice(0, 60)}`,
        inputSummary: `Mode: ${networkMode}`,
        resultSummary: typed.topologyRecommendation || "",
        rawData: typed,
      });
    } catch (err) {
      setNetworkError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal memproses strategi jaringan.",
              "Failed to process network strategy."
            )
      );
    } finally {
      setLoadingNetwork(false);
    }
  };

  // Deterministic Code Generators for Tab 2
  const cleanDomain = useMemo(() => {
    const trimmed = domainUrl.trim().replace(/\/+$/, "");
    return trimmed || "https://yoursite.com";
  }, [domainUrl]);

  const generatedSitemapXml = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const portfolioUrls = articles.map((a) => {
      const validUrl =
        a.url && /^https?:\/\//i.test(a.url)
          ? a.url
          : `${cleanDomain}/${a.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")}`;
      return `  <url>\n    <loc>${validUrl}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${a.status === "evergreen" ? "0.9" : "0.7"}</priority>\n  </url>`;
    });

    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      `  <url>\n    <loc>${cleanDomain}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      `  <url>\n    <loc>${cleanDomain}/${sampleSlug.trim() || "main-article"}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      ...portfolioUrls,
      `</urlset>`,
    ].join("\n");
  }, [articles, cleanDomain, sampleSlug]);

  const generatedJsonLd = useMemo(() => {
    const articleUrl = `${cleanDomain}/${sampleSlug.trim() || "main-article"}`;
    const tagsArr = sampleTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const schemaGraph = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${cleanDomain}/#website`,
          url: `${cleanDomain}/`,
          name: blogName.trim() || "My Site",
          potentialAction: {
            "@type": "SearchAction",
            target: `${cleanDomain}/?s={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@type": "Person",
          "@id": `${cleanDomain}/#author`,
          name: writerName.trim() || "Author",
          description: writerRole.trim(),
          url: `${cleanDomain}/about`,
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: isEn ? "Home" : "Beranda",
              item: `${cleanDomain}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: tagsArr[0] || "Articles",
              item: `${cleanDomain}/category/${(tagsArr[0] || "articles")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: sampleTitle.trim(),
              item: articleUrl,
            },
          ],
        },
        {
          "@type": "BlogPosting",
          headline: sampleTitle.trim(),
          mainEntityOfPage: articleUrl,
          datePublished: new Date().toISOString().split("T")[0],
          dateModified: new Date().toISOString().split("T")[0],
          keywords: tagsArr.join(", "),
          author: { "@id": `${cleanDomain}/#author` },
          publisher: {
            "@type": "Organization",
            name: blogName.trim() || "My Site",
          },
        },
      ],
    };

    return `<script type="application/ld+json">\n${JSON.stringify(
      schemaGraph,
      null,
      2
    )}\n</script>`;
  }, [
    blogName,
    cleanDomain,
    isEn,
    sampleSlug,
    sampleTags,
    sampleTitle,
    writerName,
    writerRole,
  ]);

  const generatedAuthorAndShareHtml = useMemo(() => {
    const articleUrl = encodeURIComponent(
      `${cleanDomain}/${sampleSlug.trim() || "main-article"}`
    );
    const encodedTitle = encodeURIComponent(sampleTitle.trim());
    const tagsHtml = sampleTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5)
      .map(
        (t) =>
          `<a href="${cleanDomain}/tag/${t
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}" rel="tag">${t}</a>`
      )
      .join(" · ");

    const relatedLbl = isEn ? "Related Topics:" : "Topik Terkait:";
    const shareLbl = isEn ? "Share:" : "Bagikan:";
    const copyLbl = isEn ? "Copy Link" : "Salin Tautan";
    const copiedLbl = isEn ? "Copied" : "Tautan Tersalin";
    const writtenByLbl = isEn ? "Written by" : "Ditulis oleh";

    return `<div id="wt-article-footer" style="margin-top:32px;padding-top:20px;border-top:1px solid #e2e8f0;font-family:system-ui,-apple-system,sans-serif;">
  <div style="font-size:13px;color:#475569;margin-bottom:14px;">
    <strong>${relatedLbl}</strong> ${tagsHtml}
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:20px;">
    <span style="font-size:13px;font-weight:600;color:#0f172a;">${shareLbl}</span>
    <a href="https://api.whatsapp.com/send?text=${encodedTitle}%20${articleUrl}" target="_blank" rel="noopener noreferrer" style="padding:6px 12px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;text-decoration:none;color:#0f172a;">WhatsApp</a>
    <a href="https://twitter.com/intent/tweet?text=${encodedTitle}&url=${articleUrl}" target="_blank" rel="noopener noreferrer" style="padding:6px 12px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;text-decoration:none;color:#0f172a;">X / Twitter</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${articleUrl}" target="_blank" rel="noopener noreferrer" style="padding:6px 12px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;text-decoration:none;color:#0f172a;">LinkedIn</a>
    <button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(window.location.href);this.innerText='${copiedLbl}';" style="padding:6px 12px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;cursor:pointer;color:#0f172a;">${copyLbl}</button>
  </div>
  <div style="padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
    <div style="font-size:14px;font-weight:700;color:#0f172a;">${writtenByLbl} ${
      writerName.trim() || "Author"
    }</div>
    <div style="font-size:13px;color:#475569;margin-top:4px;line-height:1.5;">${writerRole.trim()}</div>
  </div>
</div>`;
  }, [
    cleanDomain,
    isEn,
    sampleSlug,
    sampleTags,
    sampleTitle,
    writerName,
    writerRole,
  ]);

  const generatedRobotsTxt = useMemo(() => {
    const comment = isEn
      ? "# Prevent crawl budget waste on comment, search & duplicate mobile parameters"
      : "# Mencegah crawl budget terbuang pada parameter komentar, pencarian & duplikasi";
    return `User-agent: *
Allow: /

${comment}
Disallow: /search
Disallow: /*?s=
Disallow: /*?replytocom=
Disallow: /*?m=1

Sitemap: ${cleanDomain}/sitemap.xml`;
  }, [cleanDomain, isEn]);

  const activeCodeOutput =
    codeView === "sitemap"
      ? generatedSitemapXml
      : codeView === "jsonld"
      ? generatedJsonLd
      : codeView === "author-share"
      ? generatedAuthorAndShareHtml
      : generatedRobotsTxt;

  const kitProgress = Math.round(
    (checkedBlogKitIds.length / blogCompletenessItems.length) * 100
  );

  const buildAiPrompt = useCallback(() => {
    if (subTab === "blogkit") {
      const missingItems = blogCompletenessItems
        .filter((item) => !checkedBlogKitIds.includes(item.id))
        .map((item) => `- [${item.category}] ${item.title}`)
        .join("\n");

      return isEn
        ? `Act as a Technical Blog Architect (WordPress / Blogger), JSON-LD Structured Data Specialist, and AdSense Compliance Auditor.

MY SITE & AUTHOR PROFILE:
- Site Name: ${blogName}
- Primary Domain: ${cleanDomain}
- Author: ${writerName} (${writerRole})
- Sample Article & Tags: "${sampleTitle}" | Tags: ${sampleTags}
- Readiness Score: ${kitProgress}%

UNCHECKED TECHNICAL ITEMS:
${missingItems || "- All core readiness items are checked."}

YOUR TASK:
1. Give concise implementation instructions for the remaining unchecked items above (especially noindex thin tags, rel="ugc nofollow" comments, internal search, and mandatory AdSense trust pages).
2. Audit the JSON-LD schema graph (BlogPosting + Person + BreadcrumbList + WebSite SearchAction) and sitemap.xml setup for clean Google indexing.`
        : `Bertindaklah sebagai Arsitek Teknis Blog (WordPress / Blogger), Spesialis Structured Data JSON-LD, dan Auditor Kepatuhan AdSense.

PROFIL BLOG & PENULIS SAYA:
- Nama Blog: ${blogName}
- Domain Utama: ${cleanDomain}
- Nama Penulis: ${writerName} (${writerRole})
- Contoh Artikel & Tags: "${sampleTitle}" | Tags: ${sampleTags}
- Progres Kelengkapan Blog Saat Ini: ${kitProgress}%

ITEM KELENGKAPAN BLOG YANG BELUM TERCENTANG:
${missingItems || "- Semua item kelengkapan dasar sudah terpenuhi."}

TUGAS ANDA:
1. Berikan panduan teknis implementasi untuk item-item yang belum terpenuhi di atas (khususnya pengaturan tag noindex, moderasi komentar rel="ugc nofollow", internal site search, dan halaman wajib trust AdSense).
2. Audit kelengkapan Schema JSON-LD (BlogPosting + Person + BreadcrumbList + WebSite SearchAction) serta struktur sitemap.xml agar rapi diindeks Google Search Console.`;
    }

    if (subTab === "network") {
      return isEn
        ? `Act as a Multi-Site SEO Network Strategist, Digital PR Outreach Specialist, and Google Link Spam Policy Analyst.

MY NETWORK SETUP:
- Strategy Focus: ${
            networkMode === "both"
              ? "Owned Multi-Site Network + Partner Collaborations"
              : networkMode === "own-blogs"
              ? "Owned Multi-Site Cross-Linking Only"
              : "Partner Blog Collaborations Only"
          }
- Owned Sites Inventory: ${ownBlogsDescription}
- Target Partner Profile: ${partnerProfile}
- Primary Goal: ${collaborationGoal}

YOUR TASK:
1. Design a PBN-footprint-free cross-linking strategy between my owned sites: topical isolation, rel attribute rules, safe link caps, and avoiding sitewide footprints.
2. Write 2 natural outreach templates (Email/DM) for genuine editorial collaborations without sounding like backlink spam.
3. Outline collaboration mechanics (original research quotes, embedded utilities, guest guides), strict Google Link Spam prohibitions, and risk mitigation.`
        : `Bertindaklah sebagai Strategist SEO Jaringan Multi-Blog, Pakar Outreach Digital PR, dan Analis Kebijakan Link Spam Google.

KONFIGURASI JARINGAN BLOG SAYA:
- Fokus Strategi: ${
            networkMode === "both"
              ? "Multi-Blog Sendiri + Kerjasama Blog Partner"
              : networkMode === "own-blogs"
              ? "Antar-Blog Milik Sendiri"
              : "Kerjasama Blog Partner"
          }
- Daftar Blog Milik Sendiri: ${ownBlogsDescription}
- Profil Calon Partner Blog Lain: ${partnerProfile}
- Tujuan Jaringan: ${collaborationGoal}

TUGAS ANDA:
1. Rancang strategi linking antar-blog milik sendiri yang AMAN dari deteksi PBN (Private Blog Network): jelaskan cara memisahkan topik/funnel, aturan atribut rel, batas frekuensi link, dan pencegahan footprint teknis.
2. Buat 2 versi skrip pesan outreach (Email/DM) untuk mengajak kerjasama blog lain tanpa terdengar seperti spam penukar backlink.
3. Susun aturan teknis kerjasama (guest post, kolaborasi riset data, widget/sumber kutipan), daftar LARANGAN KERAS agar tidak terkena penalti Google Link Spam, dan langkah mitigasi risiko jika ada partner bermasalah.`;
    }

    const articleLines = [
      ...articles.map(
        (a) =>
          `- ${a.title} [Niche: ${a.niche}, ${a.monthlyViews} PV/${tr(
            "bln",
            "mo"
          )}]`
      ),
      ...extraArticlesText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((t) => `- ${t} [${tr("Tambahan", "Added")}]`),
    ].join("\n");

    return isEn
      ? `Act as an Internal Linking SEO Architect and Topical Silo Strategist.

SITE ARTICLE STRUCTURE:
- Chosen Architecture Model: ${architectureModel}
- Target Pillar / Money Page: ${
          targetPillar.trim() || "(Auto-select highest-RPM asset)"
        }
- Current Articles List:
${articleLines || "- (No articles registered yet)"}

YOUR TASK:
1. Group the articles above into clean topical silos, identifying which posts act as Pillar Hubs and which act as Supporting Spokes.
2. Output an internal link execution table (Source -> Target -> Natural Anchor Text -> Rationale).
3. Flag orphan pages or keyword cannibalization risks with exact merge/redirect or link fixes.`
      : `Bertindaklah sebagai Arsitek Internal Link SEO dan Strategist Content Silo.

DATA STRUKTUR ARTIKEL BLOG SAYA:
- Model Arsitektur Dipilih: ${architectureModel}
- Target Artikel Pilar / Money Page: ${
          targetPillar.trim() ||
          "(Pilih otomatis dari artikel berpotensi RPM tertinggi)"
        }
- Daftar Artikel Saat Ini:
${articleLines || "- (Belum ada artikel yang didaftarkan)"}

TUGAS ANDA:
1. Kelompokkan artikel-artikel di atas menjadi kluster topik / silo yang rapi, dan tunjuk artikel mana yang menjadi Pilar (Hub) serta mana yang menjadi Penopang (Spoke).
2. Buatkan matriks tabel eksekusi internal link (Dari Artikel -> Menuju Artikel -> Anchor Text natural yang disarankan -> Alasan penempatan).
3. Deteksi artikel yang berisiko terisolasi (orphan page) atau saling kanibal kata kunci, lalu jelaskan cara perbaikannya.`;
  }, [
    architectureModel,
    articles,
    blogCompletenessItems,
    blogName,
    checkedBlogKitIds,
    cleanDomain,
    collaborationGoal,
    extraArticlesText,
    isEn,
    kitProgress,
    networkMode,
    ownBlogsDescription,
    partnerProfile,
    sampleTags,
    sampleTitle,
    subTab,
    targetPillar,
    tr,
    writerName,
    writerRole,
  ]);

  return (
    <div className="space-y-6 w-full">
      {/* Segmented Sub-Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab("internal")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "internal"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr(
              "01. Struktur Link & Silo Artikel",
              "01. Internal Links & Content Silos"
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("blogkit")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "blogkit"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr(
              "02. Kelengkapan Blog & Generator Kode",
              "02. Site Readiness & Code Generators"
            )}{" "}
            ({checkedBlogKitIds.length}/{blogCompletenessItems.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("network")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === "network"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr(
              "03. Strategi Multi-Blog & Kerjasama",
              "03. Multi-Site & Partner Outreach"
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: INTERNAL LINKING ARCHITECTURE */}
      {subTab === "internal" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleRunInternalArchitect}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                {tr("Arsitek Internal Link & Silo", "Internal Link & Silo Architect")}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  `Membaca ${articles.length} artikel dari portofolio Anda untuk menyusun peta link antar artikel, anchor text aman, dan deteksi orphan page`,
                  `Reads ${articles.length} portfolio articles to map contextual internal links, safe anchor ratios, and orphan risks`
                )}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Model Arsitektur Silo", "Silo Architecture Model")}
              </label>
              <select
                value={architectureModel}
                onChange={(e) => setArchitectureModel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="Hub & Spoke (Pillar-Cluster)">
                  {tr(
                    "Hub & Spoke (Artikel Pilar + Penopang)",
                    "Hub & Spoke (Pillar + Supporting)"
                  )}
                </option>
                <option value="Topic Silo Ketat (Per Niche)">
                  {tr(
                    "Topic Silo Ketat (Isolasi per Niche)",
                    "Strict Topic Silo (Per-Niche Isolation)"
                  )}
                </option>
                <option value="Bridge Linking (Multi-Niche)">
                  {tr(
                    "Bridge Linking (Jembatan Blog Multi-Niche)",
                    "Bridge Linking (Multi-Niche Connection)"
                  )}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr(
                  "Artikel Pilar / Money Page Target (Opsional)",
                  "Target Pillar / Money Page (Optional)"
                )}
              </label>
              <input
                type="text"
                maxLength={220}
                value={targetPillar}
                onChange={(e) => setTargetPillar(e.target.value)}
                placeholder={tr(
                  "Kosongkan agar dipilih otomatis dari RPM tertinggi",
                  "Leave blank to auto-pick highest RPM page"
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr(
                  "Tambahan Daftar Judul Artikel Lain (Opsional, 1 per baris)",
                  "Additional Article Titles (Optional, 1 per line)"
                )}
              </label>
              <textarea
                rows={4}
                maxLength={4000}
                value={extraArticlesText}
                onChange={(e) => setExtraArticlesText(e.target.value)}
                placeholder={tr(
                  "Tempel judul artikel lain di blog Anda yang belum tercatat di portofolio...",
                  "Paste other published post titles not yet in your portfolio..."
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>

            {internalError && (
              <AiErrorNotice
                message={internalError}
                onRetry={() => handleRunInternalArchitect()}
                isRetrying={loadingInternal}
                onDismiss={() => setInternalError(null)}
              />
            )}

            <button
              type="submit"
              disabled={loadingInternal}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors"
            >
              <GitBranch className="w-4 h-4" />
              {loadingInternal
                ? tr("Merancang Peta Link...", "Mapping Link Structure...")
                : tr("Susun Peta Internal Link", "Generate Internal Link Map")}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-5">
            {loadingInternal ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
                <div className="h-5 bg-slate-200 rounded w-1/3" />
                <div className="h-32 bg-slate-100 rounded" />
                <div className="h-44 bg-slate-100 rounded" />
              </div>
            ) : !internalResult ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
                <h3 className="text-base font-semibold text-slate-900">
                  {tr(
                    "Peta Struktur Link Antar Artikel Siap Dirancang",
                    "Article Internal Link Map Ready"
                  )}
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                  {tr(
                    "Pilih model arsitektur di panel kiri untuk memetakan artikel mana yang harus memberi link ke artikel pilar, anchor text yang aman, serta artikel yang terancam terisolasi (orphan page).",
                    "Choose a silo model on the left to generate contextual link paths toward pillar hubs, natural anchor ratios, and orphan/cannibal fixes."
                  )}
                </p>
              </div>
            ) : (
              <>
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <div>
                    <span className="text-xs font-medium text-emerald-700">
                      Model: {internalResult.architectureModel}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">
                      {tr(
                        "Strategi Aliran Otoritas & Pembaca",
                        "Authority & Reader Flow Strategy"
                      )}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                      {internalResult.strategySummary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {tr(
                          "Rasio Distribusi Anchor Text Aman",
                          "Safe Anchor Text Ratio"
                        )}
                      </span>
                      <span className="text-slate-500 font-mono tabular-nums">
                        {tr("Exact Match Maks.", "Max Exact Match")}{" "}
                        {internalResult.anchorDistributionRule.exactMatchMaxPercent}
                        %
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-100">
                      <div
                        className="bg-emerald-600 h-full"
                        style={{
                          width: `${internalResult.anchorDistributionRule.naturalContextualPercent}%`,
                        }}
                      />
                      <div
                        className="bg-slate-700 h-full"
                        style={{
                          width: `${internalResult.anchorDistributionRule.partialMatchPercent}%`,
                        }}
                      />
                      <div
                        className="bg-slate-400 h-full"
                        style={{
                          width: `${internalResult.anchorDistributionRule.brandedOrUrlPercent}%`,
                        }}
                      />
                      <div
                        className="bg-amber-500 h-full"
                        style={{
                          width: `${internalResult.anchorDistributionRule.exactMatchMaxPercent}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                      <span>
                        {tr("Kontekstual Natural:", "Natural Contextual:")}{" "}
                        {
                          internalResult.anchorDistributionRule
                            .naturalContextualPercent
                        }
                        %
                      </span>
                      <span>
                        Partial Match:{" "}
                        {internalResult.anchorDistributionRule.partialMatchPercent}
                        %
                      </span>
                      <span>
                        Branded/URL:{" "}
                        {internalResult.anchorDistributionRule.brandedOrUrlPercent}
                        %
                      </span>
                      <span>
                        Exact Match:{" "}
                        {internalResult.anchorDistributionRule.exactMatchMaxPercent}
                        %
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {internalResult.anchorDistributionRule.explanation}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    {tr(
                      "Peta Kluster Silo & Halaman Pilar",
                      "Silo Clusters & Pillar Pages"
                    )}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {internalResult.siloClusters.map((cluster, idx) => (
                      <div
                        key={idx}
                        className="border border-slate-200 rounded-md p-4 space-y-2.5"
                      >
                        <span className="text-xs font-medium text-emerald-700">
                          {tr("Pilar Kluster", "Cluster Pillar")}{" "}
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-900">
                          {cluster.pillarTitle}
                        </h4>
                        <p className="text-xs text-slate-600">
                          {cluster.pillarRole}
                        </p>
                        <div className="pt-2 border-t border-slate-100">
                          <span className="block text-xs font-medium text-slate-700 mb-1">
                            {tr(
                              "Artikel Penopang (Wajib Tautkan ke Pilar):",
                              "Supporting Spokes (Must Link to Pillar):"
                            )}
                          </span>
                          <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                            {cluster.supportingArticles.map((art, aIdx) => (
                              <li key={aIdx}>{art}</li>
                            ))}
                          </ul>
                        </div>
                        <p className="text-xs text-slate-500">
                          {tr("Fokus Monetisasi:", "Monetization Focus:")}{" "}
                          {cluster.monetizationFocus}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="p-5 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-slate-900">
                      {tr(
                        "Matriks Eksekusi Internal Link Antar Artikel",
                        "Internal Link Execution Matrix"
                      )}
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                          <th className="py-3 px-4">
                            {tr("Dari Artikel", "From Article")}
                          </th>
                          <th className="py-3 px-4">
                            {tr("Menuju Artikel", "To Article")}
                          </th>
                          <th className="py-3 px-4">Anchor Text</th>
                          <th className="py-3 px-4">
                            {tr("Penempatan & Dampak", "Placement & Impact")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {internalResult.linkMatrix.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-medium text-slate-900">
                              {row.sourceArticle}
                            </td>
                            <td className="py-3 px-4 text-emerald-700 font-medium">
                              {row.targetArticle}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-800">
                              &ldquo;{row.recommendedAnchor}&rdquo;
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              <div>{row.placementNote}</div>
                              <div className="text-slate-500 mt-0.5">
                                {row.seoAndRpmImpact}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {internalResult.orphanOrCannibalWarnings.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {tr(
                        "Deteksi Orphan Pages & Kanibalisasi Kata Kunci",
                        "Orphan Pages & Keyword Cannibalization Alerts"
                      )}
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {internalResult.orphanOrCannibalWarnings.map(
                        (warn, idx) => (
                          <div
                            key={idx}
                            className="py-2.5 first:pt-0 last:pb-0 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {warn.articleTitle}
                              </span>
                              <span className="text-amber-700 font-medium">
                                {warn.issueType}
                              </span>
                            </div>
                            <p className="text-slate-600 mt-1">
                              {warn.fixAction}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BLOG COMPLETENESS CHECKLIST & CODE GENERATORS */}
      {subTab === "blogkit" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {tr(
                    "Audit Kelengkapan Teknis Blog",
                    "Technical Site Readiness Audit"
                  )}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    "Fondasi struktur, EEAT, komentar, sitemap & retensi",
                    "Structure, E-E-A-T, comments, XML sitemap & retention"
                  )}
                </p>
              </div>
              <span className="text-sm font-mono font-semibold tabular-nums text-emerald-700">
                {kitProgress}%
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto pr-1">
              {blogCompletenessItems.map((item) => {
                const checked = checkedBlogKitIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="py-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50/70 px-1.5 rounded transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleBlogKit(item.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    <div className="flex-1">
                      <span className="text-xs text-slate-500">
                        {item.category}
                      </span>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          checked
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-700" />
                {tr(
                  "Generator Kelengkapan Blogging Siap Pakai",
                  "Ready-to-Use Publishing Code Generators"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "Isi profil blog Anda untuk menghasilkan XML Sitemap dari portofolio, Schema JSON-LD lengkap, Author Box + Share Buttons ringan, dan Robots.txt",
                  "Generate a portfolio XML Sitemap, full Schema JSON-LD graph, lightweight Author Box + Share Buttons, and Robots.txt"
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Nama Blog", "Site Name")}
                </label>
                <input
                  type="text"
                  value={blogName}
                  onChange={(e) => setBlogName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Domain Utama", "Primary Domain URL")}
                </label>
                <input
                  type="url"
                  value={domainUrl}
                  onChange={(e) => setDomainUrl(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Nama Penulis (Writer Name)", "Writer Name")}
                </label>
                <input
                  type="text"
                  value={writerName}
                  onChange={(e) => setWriterName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Kredensial / Bio Singkat Penulis", "Author Credentials / Bio")}
                </label>
                <input
                  type="text"
                  value={writerRole}
                  onChange={(e) => setWriterRole(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Judul Artikel Contoh", "Sample Article Title")}
                </label>
                <input
                  type="text"
                  value={sampleTitle}
                  onChange={(e) => setSampleTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr(
                    "Slug URL & Tags (pisahkan koma)",
                    "URL Slug & Tags (comma-separated)"
                  )}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={sampleSlug}
                    onChange={(e) => setSampleSlug(e.target.value)}
                    placeholder="article-slug"
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                  <input
                    type="text"
                    value={sampleTags}
                    onChange={(e) => setSampleTags(e.target.value)}
                    placeholder="tag1, tag2"
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-md">
                {(
                  [
                    { id: "sitemap", label: "sitemap.xml" },
                    {
                      id: "jsonld",
                      label: tr("JSON-LD Lengkap", "Full JSON-LD"),
                    },
                    { id: "author-share", label: "Author + Share HTML" },
                    { id: "robots", label: "robots.txt" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCodeView(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                      codeView === item.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(codeView, activeCodeOutput)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
              >
                {copiedKey === codeView ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    {tr("Tersalin", "Copied")}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {tr("Salin Kode", "Copy Code")}
                  </>
                )}
              </button>
            </div>

            <pre className="p-4 code-terminal-surface rounded-md text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
              <code>{activeCodeOutput}</code>
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: MULTI-BLOG (OWNED) & PARTNER BLOG COLLABORATION */}
      {subTab === "network" && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunNetworkStrategy}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                {tr(
                  "Strategi Linking Antar-Blog Sendiri & Kerjasama Blog Lain",
                  "Safe Cross-Site Linking & Partner Collaboration Strategy"
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "Rancang jembatan antar-blog tanpa jejak PBN, skrip outreach kerjasama profesional, aturan teknis rel-attribute, larangan keras, dan mitigasi risiko",
                  "Build PBN-free bridges across owned properties, editorial outreach scripts, proper rel-attributes, and spam-penalty safeguards"
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr("Fokus Strategi", "Strategy Focus")}
                </label>
                <select
                  value={networkMode}
                  onChange={(e) =>
                    setNetworkMode(
                      e.target.value as "both" | "own-blogs" | "partner-blogs"
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="both">
                    {tr(
                      "Multi-Blog Sendiri + Kerjasama Luar",
                      "Owned Multi-Site + Partner Outreach"
                    )}
                  </option>
                  <option value="own-blogs">
                    {tr(
                      "Hanya Antar-Blog Milik Sendiri",
                      "Owned Properties Only"
                    )}
                  </option>
                  <option value="partner-blogs">
                    {tr("Hanya Kerjasama Blog Partner", "Partner Outreach Only")}
                  </option>
                </select>
              </div>

              <div className="lg:col-span-9">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr(
                    "Daftar Blog yang Anda Kelola Sendiri (Niche & Bahasa)",
                    "Owned Sites Description (Niche & Language)"
                  )}
                </label>
                <input
                  type="text"
                  maxLength={600}
                  value={ownBlogsDescription}
                  onChange={(e) => setOwnBlogsDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-6">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {tr(
                    "Profil Calon Partner Blog Lain",
                    "Target Partner Profile"
                  )}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={partnerProfile}
                  onChange={(e) => setPartnerProfile(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {tr("Tujuan Utama Jaringan", "Primary Network Goal")}
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={collaborationGoal}
                    onChange={(e) => setCollaborationGoal(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingNetwork}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Handshake className="w-4 h-4" />
                  {loadingNetwork
                    ? tr("Menyusun Blueprint...", "Drafting Blueprint...")
                    : tr("Buat Strategi Aman", "Build Safe Strategy")}
                </button>
              </div>
            </div>

            {networkError && (
              <AiErrorNotice
                message={networkError}
                onRetry={() => handleRunNetworkStrategy()}
                isRetrying={loadingNetwork}
                onDismiss={() => setNetworkError(null)}
              />
            )}
          </form>

          {loadingNetwork && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-36 bg-slate-100 rounded" />
              <div className="h-44 bg-slate-100 rounded" />
            </div>
          )}

          {!loadingNetwork && !networkResult && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <Network className="w-6 h-6 text-slate-400 mx-auto mb-2" />
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Blueprint Jaringan Blog & Kerjasama Siap Disusun",
                  "Multi-Site & Outreach Blueprint Ready"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2">
                {tr(
                  "Dapatkan pola linking lintas-blog milik sendiri yang bebas penalti PBN, template outreach kerjasama blog lain, aturan atribut HTML (rel), daftar larangan keras, dan langkah mitigasi risiko.",
                  "Generate footprint-free cross-site linking rules, partner pitch templates, rel-attribute specs, and Link Spam guardrails."
                )}
              </p>
            </div>
          )}

          {!loadingNetwork && networkResult && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-sm font-semibold text-slate-900">
                  {tr(
                    "Rekomendasi Topologi Jaringan Aman",
                    "Safe Network Topology Recommendation"
                  )}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed mt-2">
                  {networkResult.topologyRecommendation}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {tr(
                      "A. Strategi Linking Antar-Blog yang Dikelola Sendiri",
                      "A. Safe Linking Across Owned Sites"
                    )}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {networkResult.ownBlogsStrategy.safeLinkingPattern}
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                        <th className="py-2.5 px-4">
                          {tr("Dari Blog", "From Site")}
                        </th>
                        <th className="py-2.5 px-4">
                          {tr("Menuju Blog", "To Site")}
                        </th>
                        <th className="py-2.5 px-4">
                          {tr("Jembatan Kontekstual", "Contextual Bridge")}
                        </th>
                        <th className="py-2.5 px-4">
                          {tr("Atribut & Batas", "Rel & Cap")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {networkResult.ownBlogsStrategy.crossBlogBridges.map(
                        (br, idx) => (
                          <tr key={idx}>
                            <td className="py-3 px-4 font-medium text-slate-900">
                              {br.fromBlog}
                            </td>
                            <td className="py-3 px-4 font-medium text-emerald-700">
                              {br.toBlog}
                            </td>
                            <td className="py-3 px-4 text-slate-700">
                              {br.contextualBridgeIdea}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              <div className="font-mono text-slate-900">
                                {br.relAttribute}
                              </div>
                              <div className="text-slate-500 mt-0.5">
                                {br.frequencyLimit}
                              </div>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-900 mb-2">
                    {tr(
                      "Aturan Menghindari Jejak PBN (Footprint Avoidance)",
                      "PBN Footprint Avoidance Rules"
                    )}
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {networkResult.ownBlogsStrategy.footprintAndPbnAvoidance.map(
                      (rule, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-slate-400">
                            {String(idx + 1).padStart(2, "0")}.
                          </span>
                          <span>{rule}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {tr(
                        "B. Kerjasama dengan Blog Lain (Outreach, Teknis & Mitigasi)",
                        "B. Partner Collaboration (Outreach, Specs & Mitigation)"
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tr(
                        "Gunakan pendekatan nilai tambah nyata, bukan pesan massal meminta backlink",
                        "Lead with genuine editorial value rather than mass backlink swap requests"
                      )}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {tr(
                        "Template Cara Minta Kerjasama (Email / DM Outreach)",
                        "Outreach Pitch Template (Email / DM)"
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          "outreach",
                          networkResult.partnerCollaborationStrategy
                            .outreachPitchTemplate
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      {copiedKey === "outreach" ? (
                        <>
                          <Check className="w-3.5 h-3.5" />{" "}
                          {tr("Tersalin", "Copied")}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />{" "}
                          {tr("Salin Template", "Copy Template")}
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-xs font-sans whitespace-pre-wrap text-slate-700 leading-relaxed">
                    {
                      networkResult.partnerCollaborationStrategy
                        .outreachPitchTemplate
                    }
                  </pre>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Teknis & Strategi Model Kerjasama",
                      "Collaboration Models & Technical Specs"
                    )}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {networkResult.partnerCollaborationStrategy.collaborationModels.map(
                      (model, idx) => (
                        <div
                          key={idx}
                          className="border border-slate-200 rounded-md p-4 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 text-sm">
                              {model.modelName}
                            </span>
                            <span className="font-mono text-emerald-700">
                              {model.requiredRelAttribute}
                            </span>
                          </div>
                          <p className="text-slate-700">
                            <span className="font-semibold">
                              {tr("Teknis:", "Technical Setup:")}
                            </span>{" "}
                            {model.howItWorksTechnically}
                          </p>
                          <p className="text-slate-600">
                            <span className="font-semibold">
                              {tr("Manfaat Timbal Balik:", "Mutual Value:")}
                            </span>{" "}
                            {model.mutualBenefit}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div className="p-4 bg-red-50/70 border border-red-200 rounded-md space-y-2">
                    <h4 className="text-xs font-semibold text-red-800">
                      {tr(
                        "Larangan Keras (Risiko Penalti Link Spam Google)",
                        "Strict Prohibitions (Google Link Spam Risk)"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {networkResult.partnerCollaborationStrategy.strictProhibitions.map(
                        (ban, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-red-600">!</span>
                            <span>{ban}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <h4 className="text-xs font-semibold text-slate-900">
                      {tr(
                        "Mitigasi Risiko & Pengamanan Jangka Panjang",
                        "Long-Term Risk Mitigation"
                      )}
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {networkResult.partnerCollaborationStrategy.riskMitigationSteps.map(
                        (step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-emerald-700">
                              {String(idx + 1).padStart(2, "0")}.
                            </span>
                            <span>{step}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {networkResult.sources && networkResult.sources.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h4 className="text-xs font-medium text-slate-500 mb-2">
                    {tr(
                      "Referensi Kebijakan & Riset Web Langsung",
                      "Live Policy & Web Sources"
                    )}
                  </h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {networkResult.sources.map((src, idx) => (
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

      <AiPromptBridgeBox
        toolLabel={
          subTab === "blogkit"
            ? tr(
                "Kelengkapan Blog & Generator Kode",
                "Site Readiness & Code Generators"
              )
            : subTab === "network"
            ? tr("Strategi Multi-Blog & Kerjasama", "Multi-Site & Outreach")
            : tr("Arsitek Internal Link & Silo", "Internal Link & Silo Architect")
        }
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
