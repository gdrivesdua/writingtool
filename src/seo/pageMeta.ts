export type SeoModuleId =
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
  | "methodology"
  | "wordcounter"
  | "slugcase"
  | "utm"
  | "serp"
  | "schema"
  | "adstxt"
  | "adpreview"
  | "diffchecker"
  | "htmltomd"
  | "robotssitemap"
  | "imgcompress"
  | "webpconvert"
  | "exifcleaner";

export interface LocalizedPageSeo {
  title: string;
  description: string;
  keywords: string;
  breadcrumbName: string;
}

export interface PageSeoEntry {
  id: SeoModuleId;
  path: string;
  schemaType: "WebApplication" | "SoftwareApplication" | "CollectionPage" | "TechArticle";
  applicationCategory: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
  featureList: string[];
  en: LocalizedPageSeo;
  idLang: LocalizedPageSeo;
}

export const SITE_BRAND = "FIGXO";
export const SITE_TAGLINE = "Fight Zero-Click. Fix Your Traffic.";
export const SITE_OG_IMAGE = "/og-image.jpg";
export const SITE_DEFAULT_ORIGIN = "https://figxo.com";

export const PAGE_SEO_LIST: PageSeoEntry[] = [
  {
    id: "dashboard",
    path: "/",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "1.0",
    featureList: [
      "AdSense & RPM Revenue Calculator",
      "Multi-Niche Portfolio Health Tracker",
      "AI Summary Risk Heuristic Screening",
      "CSV Portfolio Export",
    ],
    en: {
      title: "FIGXO – Fight Zero-Click. Fix Your Traffic.",
      description:
        "Fight Zero-Click. Fix Your Traffic. Audit AI Overview risks, rescue drops, optimize AdSense RPM, track domains, and build SEO micro-tools with FIGXO.",
      keywords:
        "FIGXO, AdSense RPM calculator, SEO workbench, AI Overview risk, zero-click SEO, blogging revenue tracker, micro-tool SEO, niche site portfolio",
      breadcrumbName: "Content Advisors",
    },
    idLang: {
      title: "FIGXO – Fight Zero-Click. Fix Your Traffic.",
      description:
        "Fight Zero-Click. Fix Your Traffic. Audit risiko AI Overview, selamatkan trafik, optimasi RPM AdSense, kelola domain, dan bangun micro-tool di FIGXO.",
      keywords:
        "FIGXO, kalkulator RPM AdSense, workbench SEO blogger, risiko AI Overview, audit portofolio artikel, micro-tool SEO",
      breadcrumbName: "Content Advisors",
    },
  },
  {
    id: "quiz",
    path: "/tool-picker-quiz",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "monthly",
    priority: "0.7",
    featureList: [
      "Scenario-Based Tool Recommendation Quiz",
      "Direct Workflow Shortcuts",
    ],
    en: {
      title: "Tool Picker Quiz – FIGXO",
      description:
        "Answer quick scenario questions to jump straight to the right SEO, AdSense, AI risk, or domain audit tool inside the FIGXO publisher workbench.",
      keywords:
        "SEO tool finder, publisher workflow quiz, AdSense tool chooser, blogging audit guide",
      breadcrumbName: "Tool Picker Quiz",
    },
    idLang: {
      title: "Quiz Pilih Tool – FIGXO",
      description:
        "Jawab beberapa pertanyaan singkat untuk langsung menuju tool SEO, AdSense, risiko AI, atau audit domain paling tepat di FIGXO.",
      keywords:
        "quiz pilih tool SEO, panduan alur blogger, alat audit AdSense",
      breadcrumbName: "Quiz Pilih Tool",
    },
  },
  {
    id: "aiguard",
    path: "/ai-replacement-guard",
    schemaType: "SoftwareApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.9",
    featureList: [
      "AI Search Resume Simulation",
      "Zero-Click Replacement Probability Score",
      "Anti-AI Pivot Angle Recommendations",
    ],
    en: {
      title: "AI Replacement Guard – FIGXO",
      description:
        "Test article titles and keywords before writing to estimate AI Overview cannibalization, zero-click risk, and stronger anti-AI angles with FIGXO.",
      keywords:
        "AI Overview checker, zero-click SEO test, AI replacement warning, content viability guard",
      breadcrumbName: "AI Replacement Guard",
    },
    idLang: {
      title: "Guard Penggantian AI – FIGXO",
      description:
        "Uji judul artikel dan kata kunci sebelum menulis untuk mendeteksi risiko kanibalisasi AI Overview, zero-click, dan pivot anti-AI di FIGXO.",
      keywords:
        "cek risiko AI Overview, deteksi zero-click SEO, peringatan konten AI, validasi topik blog",
      breadcrumbName: "AI Replacement Guard",
    },
  },
  {
    id: "rescue",
    path: "/traffic-rescue",
    schemaType: "SoftwareApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.9",
    featureList: [
      "Live SERP Grounded Article Audit",
      "Information Gain Upgrade Plan",
      "AdSense RPM Optimization Checklist",
    ],
    en: {
      title: "Traffic Rescue Lab – FIGXO",
      description:
        "Audit underperforming blog posts against live SERPs, uncover zero-click causes, and generate concrete Information Gain upgrades using FIGXO.",
      keywords:
        "blog traffic rescue, SERP audit tool, recover lost Google traffic, Information Gain SEO",
      breadcrumbName: "Traffic Rescue Lab",
    },
    idLang: {
      title: "Lab Penyelamatan Trafik – FIGXO",
      description:
        "Audit artikel sepi pembaca berdasarkan SERP terkini, temukan penyebab zero-click, dan susun upgrade Information Gain praktis di FIGXO.",
      keywords:
        "penyelamatan trafik blog, audit artikel SERP, pulihkan trafik Google, Information Gain SEO",
      breadcrumbName: "Traffic Rescue Lab",
    },
  },
  {
    id: "gtrends",
    path: "/google-trends-validator",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "daily",
    priority: "0.9",
    featureList: [
      "Live Google Trends RSS Feed",
      "Batch Idea Validation with Autocomplete",
      "Spike vs Evergreen Balance Planner",
    ],
    en: {
      title: "Google Trends Validator – FIGXO",
      description:
        "Monitor live Google Trends feeds, batch-validate article ideas with autocomplete data, and balance spike vs evergreen topics inside FIGXO.",
      keywords:
        "Google Trends validator, live trend ideas, evergreen vs spike SEO, keyword autocomplete validator",
      breadcrumbName: "Google Trends Validator",
    },
    idLang: {
      title: "Validator Google Trends – FIGXO",
      description:
        "Pantau feed Google Trends live, validasi batch ide artikel dengan Autocomplete, dan atur rasio konten lonjakan vs evergreen di FIGXO.",
      keywords:
        "validator Google Trends, ide tren live, evergreen vs spike, riset keyword cepat",
      breadcrumbName: "Validator Google Trends",
    },
  },
  {
    id: "trends",
    path: "/trend-radar",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Reader Behavior Shift Radar",
      "IT & AI Tooling Trend Scanner",
      "Interactive Micro-Tool Opportunity Leads",
    ],
    en: {
      title: "Trend Radar – FIGXO",
      description:
        "Scan emerging reader behavior shifts, tech trends, and AI-resilient topic angles grounded in live web search results with FIGXO Trend Radar.",
      keywords:
        "SEO trend radar, reader behavior shifts, tech blogging trends, micro-tool opportunities",
      breadcrumbName: "Trend Radar",
    },
    idLang: {
      title: "Radar Tren – FIGXO",
      description:
        "Pindai pergeseran perilaku pembaca, tren teknologi terbaru, dan peluang sudut konten tahan AI berbasis riset web terkini di FIGXO.",
      keywords:
        "radar tren SEO, tren pembaca blog, tren teknologi informasi, peluang micro-tool",
      breadcrumbName: "Radar Tren",
    },
  },
  {
    id: "adsense",
    path: "/adsense-lab",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.9",
    featureList: [
      "Multi-Niche AdSense Monetization Audit",
      "SEO Micro-Tool HTML/JS Widget Generator",
      "AdSense Readiness & Policy Checklist",
    ],
    en: {
      title: "AdSense & Widget Lab – FIGXO",
      description:
        "Run layered AdSense monetization audits, check approval readiness, and generate lightweight SEO micro-tool HTML/JS widgets with FIGXO.",
      keywords:
        "AdSense monetization lab, SEO widget generator, AdSense approval checklist, niche bridging",
      breadcrumbName: "AdSense & Widget Lab",
    },
    idLang: {
      title: "Lab AdSense & Widget – FIGXO",
      description:
        "Audit monetisasi AdSense berlapis, cek kesiapan persetujuan, dan buat widget micro-tool HTML/JS ramah SEO ringan di FIGXO.",
      keywords:
        "lab monetisasi AdSense, generator widget SEO, checklist lolos AdSense, niche bridging",
      breadcrumbName: "Lab AdSense & Widget",
    },
  },
  {
    id: "toolideas",
    path: "/micro-tool-ideas",
    schemaType: "SoftwareApplication",
    applicationCategory: "DeveloperApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Domain & Topic Micro-Tool Ideator",
      "Subdomain & 1-URL SEO Strategy",
      "Ready-to-Build Widget Prompts",
    ],
    en: {
      title: "Micro-Tool Opportunity Lab – FIGXO",
      description:
        "Turn any domain, niche theme, or article title into 4–5 interactive calculator and micro-tool ideas designed for high RPM and AI-resilient SEO traffic.",
      keywords:
        "micro-tool ideas generator, engineering as marketing, calculator SEO ideas, interactive web utility",
      breadcrumbName: "Micro-Tool Ideas",
    },
    idLang: {
      title: "Peluang Micro-Tool – FIGXO",
      description:
        "Ubah nama domain, tema, atau judul artikel menjadi 4–5 ide kalkulator dan micro-tool interaktif tahan AI Overview dengan RPM tinggi di FIGXO.",
      keywords:
        "ide micro-tool blog, engineering as marketing, ide kalkulator web SEO, utilitas interaktif",
      breadcrumbName: "Peluang Micro-Tool",
    },
  },
  {
    id: "brief",
    path: "/content-brief-studio",
    schemaType: "SoftwareApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Anti-AI Content Brief Generator",
      "Information Gain Outline & Ad Slots",
      "JSON-LD Schema Snippet Export",
    ],
    en: {
      title: "Content Brief Studio – FIGXO",
      description:
        "Generate structured E-E-A-T content briefs with anti-bounce hooks, Information Gain outlines, internal link ideas, and JSON-LD schema in FIGXO.",
      keywords:
        "SEO content brief generator, E-E-A-T outline builder, JSON-LD schema brief, anti-AI writing brief",
      breadcrumbName: "Content Brief Studio",
    },
    idLang: {
      title: "Studio Content Brief – FIGXO",
      description:
        "Susun content brief SEO berstandar E-E-A-T lengkap dengan hook anti-bounce, outline Information Gain, saran internal link, dan skema JSON-LD.",
      keywords:
        "generator content brief SEO, outline artikel E-E-A-T, skema JSON-LD, brief anti-AI",
      breadcrumbName: "Studio Content Brief",
    },
  },
  {
    id: "links",
    path: "/link-architect",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Hub & Spoke Internal Link Architect",
      "JSON-LD, Sitemap & Robots.txt Kit",
      "Multi-Blog White-Hat Link Policy Planner",
    ],
    en: {
      title: "Link & Structure Architect – FIGXO",
      description:
        "Design hub-and-spoke internal link maps, generate sitemap/robots/JSON-LD starter kits, and plan compliant multi-blog linking with FIGXO.",
      keywords:
        "internal linking architect, hub and spoke SEO, sitemap generator, robots.txt kit, link spam compliance",
      breadcrumbName: "Link Architect",
    },
    idLang: {
      title: "Arsitek Link & Struktur – FIGXO",
      description:
        "Rancang peta internal link Hub & Spoke, buat kit robots.txt/sitemap/JSON-LD, dan susun strategi linking multi-blog patuh kebijakan Google.",
      keywords:
        "arsitek internal link, hub and spoke SEO, kit sitemap robots, kepatuhan Google link spam",
      breadcrumbName: "Arsitek Link",
    },
  },
  {
    id: "domains",
    path: "/domain-stock",
    schemaType: "WebApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "daily",
    priority: "0.9",
    featureList: [
      "Domain Inventory & Expiry Tracker",
      "Live RDAP Age & Footprint Audits",
      "AI Resilience & Risk Scoring",
      "GSC CSV Import & SERP Grounding",
    ],
    en: {
      title: "Domain Stock & Footprint Audit – FIGXO",
      description:
        "Track domain expirations, run live DNS/SSL/robots/sitemap footprint checks, score AI resilience and AdSense risk, and import your own CSV domain list.",
      keywords:
        "domain portfolio tracker, footprint audit tool, domain expiry monitor, RDAP age check, AdSense domain risk",
      breadcrumbName: "Domain Stock",
    },
    idLang: {
      title: "Stok Domain & Audit Footprint – FIGXO",
      description:
        "Pantau masa aktif domain, jalankan audit live DNS/SSL/robots/sitemap, nilai risiko AdSense serta ketahanan AI, dan impor daftar CSV milik Anda.",
      keywords:
        "manajemen stok domain, audit footprint web, pantau expired domain, cek umur RDAP, risiko AdSense",
      breadcrumbName: "Stok Domain",
    },
  },
  {
    id: "blueprint",
    path: "/domain-blueprint",
    schemaType: "SoftwareApplication",
    applicationCategory: "BusinessApplication",
    changefreq: "weekly",
    priority: "0.9",
    featureList: [
      "6-Section Domain Strategy Blueprint",
      "AI-Safe Article Cluster Ideas",
      "Dual AdSense + Affiliate Monetization Plan",
    ],
    en: {
      title: "Domain Future Blueprint – FIGXO",
      description:
        "Build a 6-part 2026–2027 domain strategy with geotargeting, zero-click warnings, AI-safe article clusters, widgets, and dual monetization plans.",
      keywords:
        "domain strategy blueprint, niche site plan 2026, AI-safe keywords, AdSense affiliate monetization",
      breadcrumbName: "Domain Blueprint",
    },
    idLang: {
      title: "Cetak Biru Domain – FIGXO",
      description:
        "Susun cetak biru strategi domain 6 bagian 2026–2027 mencakup geotargeting, topik tahan AI, ide widget interaktif, dan monetisasi ganda.",
      keywords:
        "cetak biru domain, rencana niche site 2026, keyword tahan AI, monetisasi AdSense afiliasi",
      breadcrumbName: "Cetak Biru Domain",
    },
  },
  {
    id: "daily",
    path: "/daily-instructions",
    schemaType: "WebApplication",
    applicationCategory: "ProductivityApplication",
    changefreq: "daily",
    priority: "0.8",
    featureList: [
      "Urgency-Ranked Daily Action Queue",
      "Time-Boxed Webmaster Sprint Checklist",
      "Per-Domain Execution Tracking",
    ],
    en: {
      title: "Daily Instructions – FIGXO",
      description:
        "Prioritize daily SEO and domain maintenance tasks ranked by expiry urgency, monetization readiness, and SERP health with clear time-boxed checklists.",
      keywords:
        "daily SEO checklist, webmaster task queue, domain maintenance workflow, AdSense sprint planner",
      breadcrumbName: "Daily Instructions",
    },
    idLang: {
      title: "Instruksi Harian – FIGXO",
      description:
        "Prioritaskan tugas SEO dan perawatan domain harian berdasarkan urgensi kedaluwarsa, kesiapan monetisasi, dan kesehatan SERP secara terukur.",
      keywords:
        "checklist SEO harian, antrean tugas webmaster, perawatan domain, sprint AdSense",
      breadcrumbName: "Instruksi Harian",
    },
  },
  {
    id: "vault",
    path: "/domain-ai-vault",
    schemaType: "WebApplication",
    applicationCategory: "ProductivityApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Multi-AI Response Archive",
      "Cross-Model Synthesis & Risk Diff",
      "Follow-Up Consultation Thread",
    ],
    en: {
      title: "Domain AI Vault – FIGXO",
      description:
        "Archive multi-AI research answers per domain, synthesize consensus and blind spots, and run follow-up strategic consultations in one organized vault.",
      keywords:
        "AI research vault, multi-model synthesis, domain strategy archive, publisher knowledge base",
      breadcrumbName: "Domain AI Vault",
    },
    idLang: {
      title: "Brankas Riset AI Domain – FIGXO",
      description:
        "Simpan arsip jawaban multi-AI per domain, sintesis konsensus serta blind spot, dan lanjutkan konsultasi strategis dalam satu brankas terstruktur.",
      keywords:
        "arsip riset AI domain, sintesis multi-AI, basis pengetahuan webmaster, catatan strategi domain",
      breadcrumbName: "Domain AI Vault",
    },
  },
  {
    id: "glossary",
    path: "/glossary",
    schemaType: "CollectionPage",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.8",
    featureList: [
      "Searchable SEO, AdSense & AI Terms",
      "Interactive CPM, RPM & CPC Simulator",
    ],
    en: {
      title: "SEO & AdSense Glossary – FIGXO",
      description:
        "Explore plain-English definitions for SEO, AdSense, E-E-A-T, Core Web Vitals, and AI Overview terms plus an interactive CPM/RPM/CPC simulator.",
      keywords:
        "SEO glossary, AdSense terminology, RPM vs CPM vs CPC, E-E-A-T definition, Core Web Vitals guide",
      breadcrumbName: "Glossary",
    },
    idLang: {
      title: "Glosarium SEO & AdSense – FIGXO",
      description:
        "Pelajari definisi praktis istilah SEO, AdSense, E-E-A-T, Core Web Vitals, dan AI Overview lengkap dengan simulator interaktif CPM, RPM, dan CPC.",
      keywords:
        "glosarium SEO, istilah AdSense, beda RPM CPM CPC, definisi E-E-A-T, panduan Core Web Vitals",
      breadcrumbName: "Glosarium",
    },
  },
  {
    id: "howto",
    path: "/how-to",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "weekly",
    priority: "0.9",
    featureList: [
      "Step-by-Step Guides for All 16 FIGXO Pages",
      "Real-World Case Examples per Feature",
      "Clear Can-Do vs Cannot-Do Boundaries",
      "Direct Deep-Links to Every Page and Sub-Tab",
    ],
    en: {
      title: "How To Guide – Complete Feature Manual – FIGXO",
      description:
        "Learn how to use every FIGXO page and sub-feature with step-by-step instructions, real examples, honest limitations, and direct shortcuts.",
      keywords:
        "FIGXO how to guide, feature manual, SEO workflow tutorial, AdSense tool guide, domain audit instructions",
      breadcrumbName: "How To Guide",
    },
    idLang: {
      title: "Panduan How To – Cara Pakai Semua Fitur – FIGXO",
      description:
        "Panduan lengkap cara memakai setiap halaman dan fitur di FIGXO lengkap dengan contoh kasus, batas kemampuan (bisa & tidak bisa), dan link langsung.",
      keywords:
        "panduan FIGXO, how to FIGXO, cara pakai fitur SEO, tutorial AdSense, panduan audit domain",
      breadcrumbName: "Panduan How To",
    },
  },
  {
    id: "docs",
    path: "/documentation",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.8",
    featureList: [
      "Complete Module Reference Guide",
      "API & Architecture Documentation",
      "Cloud Deployment Checklist",
    ],
    en: {
      title: "Documentation – FIGXO",
      description:
        "Read complete documentation covering every FIGXO module, SEO micro-tool best practices, architecture notes, and deployment setup instructions.",
      keywords:
        "FIGXO documentation, SEO micro-tool SOP, deployment guide, publisher workbench docs",
      breadcrumbName: "Documentation",
    },
    idLang: {
      title: "Dokumentasi – FIGXO",
      description:
        "Baca dokumentasi lengkap setiap modul FIGXO, standar SEO micro-tool, arsitektur aplikasi, dan panduan deployment ke cloud.",
      keywords:
        "dokumentasi FIGXO, SOP micro-tool SEO, panduan deploy, referensi workbench blogger",
      breadcrumbName: "Dokumentasi",
    },
  },
  {
    id: "about",
    path: "/about",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.7",
    featureList: [
      "Platform Mission & Editorial Principles",
      "Founder & Author Bio (E-E-A-T)",
    ],
    en: {
      title: "About Us – Andreas Roy Wikan – FIGXO",
      description:
        "Meet Andreas Roy Wikan, founder of FIGXO and Senior Web Developer with 15+ years of experience building data-driven websites, SEO frameworks, and publisher tools.",
      keywords:
        "about FIGXO, Andreas Roy Wikan, founder, web developer Yogyakarta, SEO workbench author",
      breadcrumbName: "About Us",
    },
    idLang: {
      title: "Tentang Kami – Andreas Roy Wikan – FIGXO",
      description:
        "Kenali Andreas Roy Wikan, pendiri FIGXO dan Senior Web Developer berpengalaman 15+ tahun di bidang pengembangan web, struktur data, dan SEO.",
      keywords:
        "tentang FIGXO, Andreas Roy Wikan, pendiri FIGXO, web developer Yogyakarta, profil penulis",
      breadcrumbName: "Tentang Kami",
    },
  },
  {
    id: "contact",
    path: "/contact",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.6",
    featureList: [
      "Direct Editorial & Technical Support Email",
      "Partnerships, Feedback & Privacy Inquiries",
    ],
    en: {
      title: "Contact – FIGXO",
      description:
        "Contact the FIGXO team at figxo.com@gmail.com for product feedback, bug reports, collaboration inquiries, or privacy and data questions.",
      keywords:
        "contact FIGXO, figxo.com@gmail.com, publisher workbench support, collaboration",
      breadcrumbName: "Contact",
    },
    idLang: {
      title: "Kontak – FIGXO",
      description:
        "Hubungi tim FIGXO melalui figxo.com@gmail.com untuk masukan fitur, laporan kendala, kerjasama, atau pertanyaan privasi data.",
      keywords:
        "kontak FIGXO, figxo.com@gmail.com, dukungan teknis FIGXO, kerjasama",
      breadcrumbName: "Kontak",
    },
  },
  {
    id: "privacy",
    path: "/privacy-policy",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.5",
    featureList: [
      "Google Analytics 4 & AdSense Cookie Disclosure",
      "LocalStorage, Firebase Auth & Firestore Scope",
    ],
    en: {
      title: "Privacy Policy – FIGXO",
      description:
        "Read how FIGXO handles local browser storage, optional Google Sign-In/Firestore, Google Analytics 4, and Google AdSense advertising cookies.",
      keywords:
        "FIGXO privacy policy, AdSense cookies policy, Google Analytics disclosure, data privacy",
      breadcrumbName: "Privacy Policy",
    },
    idLang: {
      title: "Kebijakan Privasi – FIGXO",
      description:
        "Pelajari bagaimana FIGXO mengelola penyimpanan lokal browser, login Google/Firestore opsional, Google Analytics 4, dan cookie iklan Google AdSense.",
      keywords:
        "kebijakan privasi FIGXO, cookie AdSense, Google Analytics, privasi data",
      breadcrumbName: "Kebijakan Privasi",
    },
  },
  {
    id: "terms",
    path: "/terms",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.5",
    featureList: [
      "Acceptable Use & Fair Quota Policy",
      "Account Access, IP Rights & Liability Terms",
    ],
    en: {
      title: "Terms of Service – FIGXO",
      description:
        "Review FIGXO's Terms of Service covering acceptable use, AI API fair usage, localStorage & optional account terms, intellectual property, and Indonesian governing law.",
      keywords:
        "FIGXO terms of service, terms of use, acceptable use policy, fair usage AI tools",
      breadcrumbName: "Terms of Service",
    },
    idLang: {
      title: "Ketentuan Layanan – FIGXO",
      description:
        "Baca Ketentuan Layanan FIGXO mengenai aturan penggunaan wajar, kuota AI/API, penyimpanan lokal & akses akun opsional, hak kekayaan intelektual, dan hukum Indonesia.",
      keywords:
        "ketentuan layanan FIGXO, terms of service, syarat penggunaan, aturan kuota AI",
      breadcrumbName: "Ketentuan Layanan",
    },
  },
  {
    id: "disclaimer",
    path: "/disclaimer",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "monthly",
    priority: "0.5",
    featureList: [
      "AI & Calculator Estimate Limitations",
      "Third-Party Trademark Notice",
    ],
    en: {
      title: "Disclaimer – FIGXO",
      description:
        "Important disclaimers covering AI-assisted audits, AdSense RPM estimates, external data checks, and third-party trademarks on FIGXO.",
      keywords:
        "FIGXO disclaimer, SEO tool limitations, AdSense estimate disclaimer",
      breadcrumbName: "Disclaimer",
    },
    idLang: {
      title: "Disclaimer – FIGXO",
      description:
        "Penafian resmi terkait hasil analisis AI, simulasi RPM AdSense, pengecekan data eksternal, dan merek dagang pihak ketiga di FIGXO.",
      keywords:
        "disclaimer FIGXO, batas estimasi AI, penafian simulasi AdSense",
      breadcrumbName: "Disclaimer",
    },
  },
  {
    id: "methodology",
    path: "/methodology",
    schemaType: "TechArticle",
    applicationCategory: "ReferenceApplication",
    changefreq: "weekly",
    priority: "0.7",
    featureList: [
      "Transparent RPM & Pageviews Formulas",
      "AI Overview Zero-Click Risk Heuristics",
      "Editorial Policy & Product Changelog",
    ],
    en: {
      title: "Methodology, Editorial Policy & Changelog – FIGXO",
      description:
        "Inspect FIGXO's transparent RPM/revenue formulas, AI Overview zero-click risk heuristics, editorial standards, and platform changelog.",
      keywords:
        "FIGXO methodology, editorial policy, RPM formula, AI Overview risk heuristic, changelog, E-E-A-T",
      breadcrumbName: "Methodology & Changelog",
    },
    idLang: {
      title: "Metodologi, Kebijakan Editorial & Changelog – FIGXO",
      description:
        "Lihat rumus transparan kalkulator RPM/pendapatan, aturan heuristik risiko AI Overview, standar editorial, dan catatan pembaruan FIGXO.",
      keywords:
        "metodologi FIGXO, kebijakan editorial, rumus RPM AdSense, heuristik risiko AI Overview, changelog",
      breadcrumbName: "Metodologi & Changelog",
    },
  },
  {
    id: "wordcounter",
    path: "/word-counter",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Real-Time Word, Character, Sentence & Paragraph Counter",
      "Estimated Reading Time (200 WPM) & Speaking Time (130 WPM)",
      "Top 10 1-Word, Bigram & Trigram Keyword Density Analyzer",
      "Indonesian & English Stop-Word Filter",
    ],
    en: {
      title: "SEO Word & Keyword Density Counter – FIGXO",
      description:
        "Count words, characters (with/without spaces), sentences, paragraphs, reading time, and Top 10 1–3 word keyword density with ID/EN stop-word filtering.",
      keywords:
        "word counter, keyword density checker, reading time calculator, bigram trigram analyzer, SEO writing tool",
      breadcrumbName: "Word & Density Counter",
    },
    idLang: {
      title: "Penghitung Kata & Kepadatan Keyword SEO – FIGXO",
      description:
        "Hitung jumlah kata, karakter (dengan/tanpa spasi), kalimat, paragraf, waktu baca/bicara, serta Top 10 kepadatan frasa 1–3 kata dengan filter stop words ID & EN.",
      keywords:
        "penghitung kata, cek keyword density, kalkulator waktu baca, analisis bigram trigram, tool penulisan SEO",
      breadcrumbName: "Penghitung Kata & Density",
    },
  },
  {
    id: "slugcase",
    path: "/slug-case-converter",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Batch Multi-Line SEO URL Slug Generator",
      "Indonesian & English Stop-Word and Number Removal",
      "Title Case, Sentence case, UPPERCASE, lowercase, snake_case & camelCase Converter",
    ],
    en: {
      title: "SEO Slug & Text Case Converter – FIGXO",
      description:
        "Convert single or multi-line titles into clean SEO URL slugs (with ID/EN stop-word & number toggles) and switch between Title, Sentence, UPPER, lower, snake, and camelCase.",
      keywords:
        "SEO slug generator, URL slug converter, text case converter, title case, snake_case, camelCase",
      breadcrumbName: "Slug & Case Converter",
    },
    idLang: {
      title: "Konverter Slug SEO & Text Case – FIGXO",
      description:
        "Ubah judul artikel satuan atau multi-baris menjadi URL slug SEO bersih (dengan opsi hapus stop words ID/EN & angka) serta konversi Title, Sentence, UPPER, lower, snake, dan camelCase.",
      keywords:
        "generator slug SEO, konverter URL slug, pengubah huruf besar kecil, title case, snake_case, camelCase",
      breadcrumbName: "Slug & Text Case",
    },
  },
  {
    id: "utm",
    path: "/utm-builder",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "GA4 UTM Campaign URL Builder with Presets",
      "Custom Query Parameter Support",
      "URLSearchParams Parser & Clean URL Extractor",
    ],
    en: {
      title: "UTM Builder & URL Parser – FIGXO",
      description:
        "Build GA4-ready UTM campaign links with quick presets and lowercase normalization, or parse and clean existing URL query parameters locally in your browser.",
      keywords:
        "UTM builder, GA4 campaign URL builder, URL parser, URLSearchParams tool, tracking link generator",
      breadcrumbName: "UTM Builder & Parser",
    },
    idLang: {
      title: "UTM Builder & URL Parser – FIGXO",
      description:
        "Rakit tautan kampanye UTM standar GA4 lengkap dengan preset cepat dan normalisasi huruf kecil, atau urai parameter URL secara lokal di browser.",
      keywords:
        "UTM builder, pembuat URL kampanye GA4, URL parser, cek parameter UTM, pembersih URL",
      breadcrumbName: "UTM Builder & Parser",
    },
  },
  {
    id: "serp",
    path: "/serp-simulator",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "HTML5 Canvas Pixel Width Measurement (580px Title / 920px Desc)",
      "Desktop & Mobile Google SERP Snippet Preview",
      "Keyword Highlighting & Copyable HTML Meta Tags",
    ],
    en: {
      title: "Google SERP Snippet Simulator – FIGXO",
      description:
        "Measure title and meta description pixel widths via HTML5 Canvas, preview Desktop and Mobile Google SERP snippets, highlight keywords, and copy clean meta tags.",
      keywords:
        "SERP simulator, Google snippet preview, title pixel width checker, meta description length tool",
      breadcrumbName: "SERP Snippet Simulator",
    },
    idLang: {
      title: "Simulator Snippet SERP Google – FIGXO",
      description:
        "Ukur lebar piksel judul dan meta deskripsi dengan HTML5 Canvas, pratinjau tampilan SERP Google Desktop & Mobile, sorot keyword, dan salin tag meta HTML.",
      keywords:
        "simulator SERP, preview snippet Google, cek lebar piksel judul, panjang meta deskripsi",
      breadcrumbName: "Simulator SERP",
    },
  },
  {
    id: "schema",
    path: "/schema-generator",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Article, BlogPosting & NewsArticle JSON-LD Generator",
      "FAQPage Structured Data Builder",
      "Reorderable BreadcrumbList Schema Generator",
    ],
    en: {
      title: "Schema Markup (JSON-LD) Generator – FIGXO",
      description:
        "Generate valid JSON-LD structured data for Article, BlogPosting, NewsArticle, FAQPage, and BreadcrumbList with instant validation warnings and safe script export.",
      keywords:
        "schema markup generator, JSON-LD generator, Article schema, FAQPage schema, BreadcrumbList schema",
      breadcrumbName: "Schema Generator",
    },
    idLang: {
      title: "Generator Schema Markup (JSON-LD) – FIGXO",
      description:
        "Buat kode structured data JSON-LD valid untuk Article, BlogPosting, NewsArticle, FAQPage, dan BreadcrumbList lengkap dengan validasi dan ekspor aman.",
      keywords:
        "generator schema markup, JSON-LD generator, schema artikel, schema FAQ, schema breadcrumb",
      breadcrumbName: "Generator Schema",
    },
  },
  {
    id: "adstxt",
    path: "/ads-txt-validator",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "IAB 3–4 Column ads.txt Line-by-Line Validator",
      "Google AdSense DIRECT Line Detection",
      "Multi-File Merger & Set() Deduplicator",
    ],
    en: {
      title: "Ads.txt Validator & Merger – FIGXO",
      description:
        "Validate IAB 3–4 column ads.txt formatting line by line, detect Google AdSense DIRECT status, merge snippets, and remove duplicates cleanly with Set().",
      keywords:
        "ads.txt validator, ads.txt merger, ads.txt deduplicator, AdSense earnings at risk fix, IAB ads.txt checker",
      breadcrumbName: "Ads.txt Validator",
    },
    idLang: {
      title: "Ads.txt Validator & Merger – FIGXO",
      description:
        "Validasi format 3–4 kolom standar IAB per baris, cek baris Google AdSense DIRECT, gabungkan file ads.txt, dan hapus duplikat otomatis menggunakan Set().",
      keywords:
        "validator ads.txt, gabung ads.txt, hapus duplikat ads.txt, perbaiki ads.txt AdSense, cek format IAB",
      breadcrumbName: "Ads.txt Validator",
    },
  },
  {
    id: "adpreview",
    path: "/ad-unit-previewer",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Interactive IAB Ad Unit Size Previewer (300x250, 728x90, etc.)",
      "Multi-Viewport Overflow Detection & Compatibility Matrix",
      "Copyable CLS-Safe CSS Placeholder Snippet",
    ],
    en: {
      title: "Ad Unit Size & Responsive Previewer – FIGXO",
      description:
        "Preview standard IAB ad sizes (300x250, 336x280, 728x90, 320x100, and custom) across Mobile, Tablet, and Desktop viewports with overflow checks and CLS-safe CSS.",
      keywords:
        "ad unit size previewer, IAB ad sizes, responsive AdSense preview, CLS safe ad CSS, banner size simulator",
      breadcrumbName: "Ad Unit Previewer",
    },
    idLang: {
      title: "Pratinjau Ukuran Unit Iklan IAB – FIGXO",
      description:
        "Uji dimensi standar IAB (300x250, 336x280, 728x90, 320x100, dan kustom) pada berbagai layar Mobile, Tablet, dan Desktop lengkap dengan deteksi overflow & CSS anti-CLS.",
      keywords:
        "preview ukuran iklan IAB, simulator ukuran AdSense, CSS iklan anti CLS, cek overflow banner mobile",
      breadcrumbName: "Preview Unit Iklan",
    },
  },
  {
    id: "diffchecker",
    path: "/diff-checker",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Word, Line & Character Article Diff Checker",
      "Unified & Side-by-Side Comparison Views",
      "Added/Removed Word Count & Similarity Score",
    ],
    en: {
      title: "SEO Content Diff Checker – FIGXO",
      description:
        "Compare two article versions by word, line, or character privately in your browser with color-coded highlights, word deltas, and similarity scoring.",
      keywords:
        "diff checker, text compare tool, article revision compare, SEO content diff, similarity score",
      breadcrumbName: "Diff Checker",
    },
    idLang: {
      title: "SEO Content Diff Checker – FIGXO",
      description:
        "Bandingkan dua versi artikel per kata, per baris, atau per karakter secara lokal di browser lengkap dengan sorotan perubahan dan skor kemiripan.",
      keywords:
        "diff checker, bandingkan teks, cek perubahan artikel, perbandingan naskah SEO",
      breadcrumbName: "Diff Checker",
    },
  },
  {
    id: "htmltomd",
    path: "/html-to-markdown",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Paste Directly from Google Docs & Microsoft Word",
      "Clean Semantic HTML, Markdown & Plain Text Outputs",
      "Strip Links, Strip Images & <b> to <strong> Toggles",
    ],
    en: {
      title: "Docs to Clean HTML & Markdown Converter – FIGXO",
      description:
        "Clean messy Google Docs or Word paste into semantic HTML, Markdown (.md), or plain text in your browser while stripping all inline CSS bloat.",
      keywords:
        "HTML to Markdown converter, Google Docs to clean HTML, Word HTML cleaner, strip inline styles",
      breadcrumbName: "HTML to Markdown",
    },
    idLang: {
      title: "Konverter Docs ke HTML Bersih & Markdown – FIGXO",
      description:
        "Bersihkan tempelan dari Google Docs atau MS Word menjadi HTML semantik, Markdown (.md), atau teks polos tanpa inline CSS sampah langsung di browser.",
      keywords:
        "konverter HTML ke Markdown, bersihkan HTML Google Docs, Word ke HTML bersih, hapus inline CSS",
      breadcrumbName: "HTML ke Markdown",
    },
  },
  {
    id: "robotssitemap",
    path: "/robots-sitemap-tester",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "RFC 9309 Robots.txt Allow/Disallow Tester (* and $ Support)",
      "User-Agent Specificity & Rule Winner Highlight",
      "DOMParser Sitemap XML Syntax, Duplicate & lastmod Validator",
    ],
    en: {
      title: "Robots.txt & Sitemap XML Validator – FIGXO",
      description:
        "Test robots.txt Allow/Disallow rules with wildcard (*) and end-anchor ($) support, and validate sitemap.xml syntax, duplicates, and lastmod dates locally.",
      keywords:
        "robots.txt tester, sitemap XML validator, Allow Disallow checker, RFC 9309 robots tester, lastmod validator",
      breadcrumbName: "Robots & Sitemap Tester",
    },
    idLang: {
      title: "Validator Robots.txt & Sitemap XML – FIGXO",
      description:
        "Uji aturan Allow/Disallow robots.txt (dukungan wildcard * dan $) serta validasi sintaks, duplikat URL, dan tanggal lastmod sitemap.xml di browser.",
      keywords:
        "cek robots.txt, validator sitemap XML, uji Allow Disallow Googlebot, cek lastmod sitemap",
      breadcrumbName: "Robots & Sitemap",
    },
  },
  {
    id: "imgcompress",
    path: "/image-compressor",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Client-Side Bulk JPG, PNG & WebP Compression",
      "Aspect-Ratio Safe Max-Width Resizer (Never Upscales)",
      "One-Click Download All as ZIP via JSZip",
    ],
    en: {
      title: "Bulk SEO Image Compressor & Resizer – FIGXO",
      description:
        "Compress and resize multiple JPG, PNG, and WebP images locally in your browser with quality control, max-width limits, and batch ZIP export.",
      keywords:
        "bulk image compressor, online image resizer, compress JPG PNG WebP locally, ZIP image optimizer",
      breadcrumbName: "Image Compressor",
    },
    idLang: {
      title: "Kompresor & Resizer Gambar Massal SEO – FIGXO",
      description:
        "Kompres dan perkecil banyak gambar JPG, PNG, atau WebP sekaligus di browser dengan kontrol kualitas, max-width, dan unduh ZIP otomatis.",
      keywords:
        "kompres gambar massal, perkecil ukuran foto online, resizer gambar SEO, kompres WebP lokal",
      breadcrumbName: "Kompresor Gambar",
    },
  },
  {
    id: "webpconvert",
    path: "/webp-converter",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Bulk JPG, PNG & Static GIF to WebP Converter",
      "SEO-Friendly Hyphenated Lowercase Filename Option",
      "Total Savings Report & Download All (.ZIP)",
    ],
    en: {
      title: "Bulk WebP Image Converter – FIGXO",
      description:
        "Convert JPG, PNG, and static GIF images to modern WebP format locally for faster LCP and Core Web Vitals, with SEO-friendly filenames and ZIP export.",
      keywords:
        "JPG to WebP converter, PNG to WebP bulk, WebP converter Core Web Vitals, SEO image converter",
      breadcrumbName: "WebP Converter",
    },
    idLang: {
      title: "Konverter JPG/PNG ke WebP Massal – FIGXO",
      description:
        "Ubah banyak gambar JPG, PNG, atau GIF statis ke format WebP secara lokal untuk mempercepat LCP & Core Web Vitals lengkap dengan nama file SEO & unduh ZIP.",
      keywords:
        "ubah JPG ke WebP massal, konverter PNG ke WebP, optimasi LCP gambar, konverter WebP lokal",
      breadcrumbName: "Konverter WebP",
    },
  },
  {
    id: "exifcleaner",
    path: "/exif-cleaner",
    schemaType: "WebApplication",
    applicationCategory: "UtilitiesApplication",
    changefreq: "weekly",
    priority: "0.8",
    featureList: [
      "Local EXIF Camera, Lens, Software & GPS Metadata Viewer",
      "GPS Privacy Risk Warning Alert",
      "Permanent HTML5 Canvas Metadata Stripper & Size Comparison",
    ],
    en: {
      title: "EXIF Metadata Viewer & Privacy Cleaner – FIGXO",
      description:
        "Inspect hidden camera and GPS metadata inside JPG/WebP photos locally, and strip all EXIF/XMP/IPTC headers permanently via HTML5 Canvas.",
      keywords:
        "EXIF viewer, remove EXIF metadata, strip GPS from photo, online privacy photo cleaner",
      breadcrumbName: "EXIF Cleaner",
    },
    idLang: {
      title: "Viewer & Pembersih Metadata EXIF Foto – FIGXO",
      description:
        "Cek metadata kamera, software, dan koordinat GPS tersembunyi di foto JPG/WebP, lalu hapus permanen secara lokal tanpa upload ke server.",
      keywords:
        "cek EXIF foto, hapus metadata GPS foto, pembersih EXIF online, privasi foto blog",
      breadcrumbName: "Pembersih EXIF",
    },
  },
];

export const PAGE_SEO_BY_ID: Record<SeoModuleId, PageSeoEntry> = Object.fromEntries(
  PAGE_SEO_LIST.map((entry) => [entry.id, entry])
) as Record<SeoModuleId, PageSeoEntry>;

export const PAGE_SEO_BY_PATH: Record<string, PageSeoEntry> = Object.fromEntries(
  PAGE_SEO_LIST.map((entry) => [entry.path, entry])
);

export const NOT_FOUND_SEO: {
  en: LocalizedPageSeo;
  idLang: LocalizedPageSeo;
} = {
  en: {
    title: "404 – Page Not Found – FIGXO",
    description:
      "The page you requested does not exist on FIGXO. Return to the dashboard or browse our SEO, AdSense, and domain audit tools.",
    keywords: "404, page not found, FIGXO",
    breadcrumbName: "Page Not Found",
  },
  idLang: {
    title: "404 – Halaman Tidak Ditemukan – FIGXO",
    description:
      "Halaman yang Anda cari tidak tersedia di FIGXO. Kembali ke dashboard atau jelajahi semua alat SEO, AdSense, dan audit domain kami.",
    keywords: "404, halaman tidak ditemukan, FIGXO",
    breadcrumbName: "Halaman Tidak Ditemukan",
  },
};

export function normalizePathname(rawPathname: string): string {
  const clean = (rawPathname || "/").split("?")[0].split("#")[0].trim();
  if (!clean || clean === "/") return "/";
  return clean.replace(/\/+$/, "").toLowerCase() || "/";
}

export function resolvePageSeoByPath(rawPathname: string): {
  page: PageSeoEntry | null;
  isNotFound: boolean;
  normalizedPath: string;
} {
  const normalizedPath = normalizePathname(rawPathname);
  const matched = Object.prototype.hasOwnProperty.call(
    PAGE_SEO_BY_PATH,
    normalizedPath
  )
    ? PAGE_SEO_BY_PATH[normalizedPath]
    : null;
  return {
    page: matched,
    isNotFound: matched === null,
    normalizedPath,
  };
}

export function getPageSeoByPath(rawPathname: string): PageSeoEntry {
  const norm = normalizePathname(rawPathname);
  return PAGE_SEO_BY_PATH[norm] ?? PAGE_SEO_BY_ID.dashboard;
}

export function isKnownPagePath(rawPathname: string): boolean {
  const norm = normalizePathname(rawPathname);
  return Object.prototype.hasOwnProperty.call(PAGE_SEO_BY_PATH, norm);
}

export function getPageSeoByModule(moduleId: SeoModuleId): PageSeoEntry {
  return PAGE_SEO_BY_ID[moduleId] ?? PAGE_SEO_BY_ID.dashboard;
}

export function buildJsonLdGraph(
  page: PageSeoEntry,
  origin: string,
  lang: "en" | "id" = "en"
) {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const loc = lang === "id" ? page.idLang : page.en;
  const pageUrl = `${cleanOrigin}${page.path}`;
  const ogImageUrl = `${cleanOrigin}${SITE_OG_IMAGE}`;

  const breadcrumbItems = [
    {
      "@type": "ListItem",
      position: 1,
      name: SITE_BRAND,
      item: `${cleanOrigin}/`,
    },
  ];
  if (page.id !== "dashboard") {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 2,
      name: loc.breadcrumbName,
      item: pageUrl,
    });
  }

  const primaryEntity =
    page.schemaType === "CollectionPage"
      ? {
          "@type": "CollectionPage",
          "@id": `${pageUrl}#page`,
          url: pageUrl,
          name: loc.title,
          description: loc.description,
          inLanguage: lang === "id" ? "id-ID" : "en-US",
          isPartOf: { "@id": `${cleanOrigin}/#website` },
        }
      : page.schemaType === "TechArticle"
      ? {
          "@type": "TechArticle",
          "@id": `${pageUrl}#article`,
          headline: loc.title,
          description: loc.description,
          url: pageUrl,
          image: ogImageUrl,
          inLanguage: lang === "id" ? "id-ID" : "en-US",
          author: { "@id": `${cleanOrigin}/#organization` },
          publisher: { "@id": `${cleanOrigin}/#organization` },
          mainEntityOfPage: pageUrl,
        }
      : {
          "@type": page.schemaType,
          "@id": `${pageUrl}#app`,
          name: page.id === "dashboard" ? SITE_BRAND : `${SITE_BRAND} – ${loc.breadcrumbName}`,
          url: pageUrl,
          applicationCategory: page.applicationCategory,
          operatingSystem: "All",
          browserRequirements: "Requires JavaScript and a modern web browser",
          description: loc.description,
          featureList: page.featureList,
          image: ogImageUrl,
          inLanguage: ["en", "id"],
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          publisher: { "@id": `${cleanOrigin}/#organization` },
        };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${cleanOrigin}/#organization`,
        name: SITE_BRAND,
        url: `${cleanOrigin}/`,
        logo: {
          "@type": "ImageObject",
          url: `${cleanOrigin}/favicon.ico`,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${cleanOrigin}/#website`,
        url: `${cleanOrigin}/`,
        name: SITE_BRAND,
        description: PAGE_SEO_BY_ID.dashboard.en.description,
        inLanguage: ["en", "id"],
        publisher: { "@id": `${cleanOrigin}/#organization` },
      },
      primaryEntity,
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  };
}
