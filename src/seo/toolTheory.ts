import type { SeoModuleId } from "./pageMeta.ts";

export interface NextToolRecommendation {
  id: SeoModuleId;
  reason: string;
}

export interface ToolTheoryContent {
  headline: string;
  foundation: string;
  misconceptionMyth: string;
  misconceptionReality: string;
  whatItDoes: string;
  goal: string;
  limitations: string[];
  homework: string[];
  nextTools: NextToolRecommendation[];
}

export interface ToolTheoryEntry {
  id: SeoModuleId;
  lenses: string[];
  en: ToolTheoryContent;
  idLang: ToolTheoryContent;
}

export const TOOL_THEORY_BY_ID: Record<SeoModuleId, ToolTheoryEntry> = {
  dashboard: {
    id: "dashboard",
    lenses: ["AdSense", "Strategy", "SEO"],
    en: {
      headline: "Theory & Misconceptions: AdSense RPM & Portfolio Planning",
      foundation:
        "Display ad revenue obeys a simple unit-economics equation: Monthly Earnings = (Pageviews / 1,000) × Page RPM. In Google AdSense's real-time auction, RPM is driven primarily by visitor geography (Tier-1 vs developing markets), commercial advertiser intent, ad viewability, and session depth—not raw article count. Treating a blog as a portfolio lets you allocate effort toward high-RPM, AI-resilient pages instead of publishing evenly across dying topics.",
      misconceptionMyth:
        "\"If I just publish more articles and chase higher total pageviews, my AdSense income will grow linearly.\"",
      misconceptionReality:
        "10,000 visits to a Tier-1 comparison or calculator page at $18 RPM earns far more than 100,000 visits to a generic trivia post at $0.80 RPM—and faces far less zero-click loss from AI Overviews. Quality of intent and audience geography beat raw volume.",
      whatItDoes:
        "Models the pageviews and daily/monthly publishing pace required to hit your revenue target based on your RPM assumptions, while screening your saved article portfolio with fast heuristic AI-summary risk flags.",
      goal:
        "Turn vague income goals into a realistic traffic-and-RPM target and pinpoint which existing articles deserve rescue, expansion, or retirement first.",
      limitations: [
        "RPM inputs are assumptions—actual earnings fluctuate seasonally (e.g., Q4 spikes vs Q1 dips), by device mix, and by ad-blocker share.",
        "The portfolio risk badge uses local heuristic rules, not live Google Search Console clicks or real-time AI Overview presence.",
        "Revenue math models display ads only unless you separately track affiliate commissions or digital product sales.",
      ],
      homework: [
        "Replace sample RPM and traffic figures with your real last-90-day AdSense and GA4 averages.",
        "Import or add your top 10 revenue-driving and top 10 declining URLs so priorities reflect real data.",
        "Export a CSV backup periodically, especially before clearing browser storage.",
      ],
      nextTools: [
        {
          id: "rescue",
          reason: "Audit declining articles against live SERPs with Information Gain upgrades.",
        },
        {
          id: "adsense",
          reason: "Stress-test layered monetization and AdSense approval readiness.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: RPM AdSense & Perencanaan Portofolio",
      foundation:
        "Pendapatan iklan display mengikuti rumus ekonomi unit sederhana: Pendapatan Bulanan = (Pageviews / 1.000) × Page RPM. Dalam lelang real-time Google AdSense, RPM terutama ditentukan oleh geografi pengunjung (Tier-1 vs berkembang), niat komersial pengiklan, viewability iklan, dan kedalaman sesi—bukan sekadar jumlah artikel.",
      misconceptionMyth:
        "\"Kalau saya terus menambah artikel dan mengejar pageviews setinggi mungkin, penghasilan AdSense pasti naik sebanding.\"",
      misconceptionReality:
        "10.000 kunjungan di halaman kalkulator atau perbandingan audiens Tier-1 dengan RPM $18 jauh lebih menguntungkan daripada 100.000 kunjungan trivia umum dengan RPM $0,80—serta lebih tahan zero-click AI Overview.",
      whatItDoes:
        "Menghitung kebutuhan trafik dan ritme konten untuk mencapai target pendapatan berdasarkan asumsi RPM Anda, sekaligus menyaring daftar artikel dengan indikator heuristik risiko AI.",
      goal:
        "Mengubah target penghasilan menjadi angka trafik & RPM yang realistis serta memprioritaskan artikel mana yang perlu diselamatkan lebih dulu.",
      limitations: [
        "Angka RPM adalah asumsi; realisasi berfluktuasi musiman (puncak Q4 vs turun Q1), jenis perangkat, dan pemakai ad-blocker.",
        "Badge risiko portofolio dihitung dengan aturan heuristik lokal, bukan klik live dari Google Search Console.",
        "Simulasi dasar berfokus pada iklan display; komisi afiliasi dan produk digital perlu dicatat terpisah.",
      ],
      homework: [
        "Ganti angka RPM dan trafik contoh dengan rata-rata asli 90 hari terakhir dari AdSense dan GA4.",
        "Masukkan minimal 10 URL penghasilan terbesar dan 10 URL yang trafiknya turun untuk prioritas nyata.",
        "Ekspor cadangan CSV secara rutin sebelum membersihkan cache browser.",
      ],
      nextTools: [
        {
          id: "rescue",
          reason: "Bedah artikel yang turun berdasarkan SERP live dan susun upgrade Information Gain.",
        },
        {
          id: "adsense",
          reason: "Uji strategi monetisasi berlapis dan kesiapan persetujuan AdSense.",
        },
      ],
    },
  },

  quiz: {
    id: "quiz",
    lenses: ["Strategy", "SEO"],
    en: {
      headline: "Theory & Misconceptions: Workflow Triage for Publishers",
      foundation:
        "In content operations, the constraint is almost always decision fatigue and misaligned sequencing—not lack of tools. Running a full keyword brief on a doomed zero-click topic wastes hours that should have gone to validation first. Proper triage follows a funnel: Validate Demand & AI Safety → Build Differentiated Asset → Technical Structure → Monetize & Track.",
      misconceptionMyth:
        "\"Every blog problem needs the same solution: write another SEO article using the same checklist.\"",
      misconceptionReality:
        "A parked domain with broken robots.txt needs technical diagnostics, a slipping post needs SERP intent realignment, and an AI-vulnerable topic needs an interactive calculator or niche pivot. Fixing the wrong layer yields zero return.",
      whatItDoes:
        "Maps your current blocker—idea validation, falling traffic, AdSense rejection, or domain management—directly to the exact module built for that bottleneck.",
      goal:
        "Stop bouncing between tabs and jump straight into the highest-leverage workflow step for your situation today.",
      limitations: [
        "Routing reflects general publisher best practices; it does not read your analytics or Search Console account automatically.",
        "Multi-layered problems (e.g., both slow hosting and thin content) usually require running 2–3 recommended modules sequentially.",
      ],
      homework: [
        "Pick your single biggest bottleneck for this week rather than trying to fix every site metric at once.",
        "Follow the recommended module, record one concrete decision, and only then move to the next stage.",
        "Re-take this quick triage whenever a site moves from Launch → Indexing → Monetization.",
      ],
      nextTools: [
        {
          id: "aiguard",
          reason: "Screen a new topic before spending hours drafting it.",
        },
        {
          id: "domains",
          reason: "Audit live DNS, SSL, robots.txt, sitemap, and expiry priorities.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Triage Alur Kerja Publisher",
      foundation:
        "Hambatan terbesar dalam operasi konten biasanya bukan kurangnya alat, melainkan urutan kerja yang salah. Menyusun brief panjang untuk topik yang sudah dimakan zero-click AI hanya membuang waktu. Urutan sehat selalu: Validasi Permintaan & Keamanan AI → Bangun Aset Pembeda → Struktur Teknis → Monetisasi & Pantau.",
      misconceptionMyth:
        "\"Semua masalah blog solusinya sama: tulis artikel SEO baru dengan checklist yang itu-itu saja.\"",
      misconceptionReality:
        "Domain parkir dengan robots.txt rusak butuh audit teknis, artikel yang turun butuh perbaikan intent SERP, dan topik rawan AI butuh micro-tool interaktif atau pivot sudut pandang.",
      whatItDoes:
        "Memetakan hambatan Anda saat ini langsung ke modul yang paling relevan tanpa perlu menebak menu mana yang harus dibuka.",
      goal:
        "Menghindari kerja melompat-lompat antar tab dan langsung fokus pada satu langkah paling berdampak hari ini.",
      limitations: [
        "Rekomendasi berdasarkan alur umum publisher, belum membaca otomatis data GA4 atau Search Console Anda.",
        "Masalah berlapis (mis. server lambat sekaligus konten tipis) tetap perlu ditangani berurutan di beberapa modul.",
      ],
      homework: [
        "Pilih satu hambatan terbesar minggu ini alih-alih mencoba memperbaiki semua metrik sekaligus.",
        "Jalankan modul yang disarankan sampai menghasilkan satu keputusan nyata.",
        "Ulangi triage saat situs berpindah fase dari Rilis → Indeks → Monetisasi.",
      ],
      nextTools: [
        {
          id: "aiguard",
          reason: "Uji risiko AI Overview pada ide artikel sebelum mulai menulis.",
        },
        {
          id: "domains",
          reason: "Audit DNS, SSL, robots.txt, sitemap, dan urgensi perpanjangan domain.",
        },
      ],
    },
  },

  aiguard: {
    id: "aiguard",
    lenses: ["SEO", "Writing", "Strategy"],
    en: {
      headline: "Theory & Misconceptions: Zero-Click Search & AI Overview Risk",
      foundation:
        "Search engines now answer static, factual, consensus queries directly on the results page through AI Overviews and Featured Snippets—creating zero-click searches. Under Google's Information Gain principle, articles that merely paraphrase existing top-10 facts carry low marginal value and get displaced fastest. Durable organic clicks come from tasks requiring live data, interactive computation, personal verification, visual proof, or nuanced commercial trade-offs.",
      misconceptionMyth:
        "\"If I write a longer 2,500-word comprehensive guide answering every basic question, Google will reward it over AI summaries.\"",
      misconceptionReality:
        "Length does not beat synthesis. If the core answer can be condensed into five bullet points of textbook fact, an AI summary will absorb the click whether your post is 600 words or 3,000 words.",
      whatItDoes:
        "Simulates how an AI search summary would answer your proposed title or keyword, estimates zero-click replacement probability, and suggests concrete anti-AI pivot angles.",
      goal:
        "Filter out doomed commodity topics before you invest writing time and reshape promising ideas into click-worthy, defensible angles.",
      limitations: [
        "AI Overview triggers vary by country, device, language, and ongoing Google experiments—scores are risk estimates, not guaranteed SERP behavior.",
        "Checking a title alone cannot evaluate your domain authority, backlink profile, or ability to produce original first-hand evidence.",
      ],
      homework: [
        "Manually search your exact target query in incognito mode (or target-country SERP) to verify whether an AI Overview or Snippet currently appears.",
        "Reject or pivot any topic where you cannot add at least one unique asset: real data, original photo/screenshot, personal test, or interactive calculator.",
        "Lock your strongest pivoted angle into a structured content brief before drafting.",
      ],
      nextTools: [
        {
          id: "brief",
          reason: "Turn a validated anti-AI angle into an E-E-A-T content brief.",
        },
        {
          id: "toolideas",
          reason: "Convert vulnerable informational queries into interactive micro-tools.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Zero-Click Search & Risiko AI Overview",
      foundation:
        "Mesin pencari kini menjawab pertanyaan faktual statis langsung di halaman hasil lewat AI Overview dan Featured Snippet (zero-click search). Berdasarkan prinsip Information Gain, artikel yang sekadar merangkum ulang fakta dari halaman 1 Google punya nilai tambah rendah dan paling cepat tergerus. Klik yang bertahan datang dari data dinamis, kalkulasi interaktif, bukti lapangan nyata, atau perbandingan komersial spesifik.",
      misconceptionMyth:
        "\"Kalau saya menulis panduan super panjang 2.500 kata yang menjawab semua pertanyaan dasar, Google akan mengalahkannya di atas ringkasan AI.\"",
      misconceptionReality:
        "Panjang kata tidak mengalahkan sintesis AI. Jika inti jawabannya bisa diringkas menjadi 5 poin teori umum, AI Overview tetap akan menyerap klik pembaca baik artikelnya 600 maupun 3.000 kata.",
      whatItDoes:
        "Mensimulasikan bagaimana ringkasan AI akan menjawab judul/keyword Anda, memperkirakan risiko zero-click, dan menyarankan sudut pivot tahan AI.",
      goal:
        "Menyaring topik komoditas sebelum membuang waktu menulis dan membentuk ulang ide menjadi sudut yang layak diklik.",
      limitations: [
        "Kemunculan AI Overview berbeda menurut negara, perangkat, dan eksperimen Google; skor adalah estimasi risiko, bukan jaminan mutlak.",
        "Menguji judul saja belum memperhitungkan otoritas domain, profil backlink, maupun ketersediaan bukti asli Anda.",
      ],
      homework: [
        "Cari keyword target langsung di mode penyamaran (incognito) sesuai negara target untuk memastikan apakah AI Overview benar-benar muncul.",
        "Tolak atau pivot topik yang tidak bisa Anda tambahkan minimal satu aset unik: data nyata, foto/screenshot asli, uji lapangan, atau alat interaktif.",
        "Kunci sudut terbaik menjadi content brief terstruktur sebelum menulis.",
      ],
      nextTools: [
        {
          id: "brief",
          reason: "Ubah sudut tahan AI menjadi content brief E-E-A-T siap tulis.",
        },
        {
          id: "toolideas",
          reason: "Konversi topik rawan AI menjadi ide kalkulator atau micro-tool interaktif.",
        },
      ],
    },
  },

  rescue: {
    id: "rescue",
    lenses: ["SEO", "Writing", "AdSense"],
    en: {
      headline: "Theory & Misconceptions: Traffic Decay & Information Gain Rescue",
      foundation:
        "Organic traffic declines usually stem from one of four forces: search intent drift (Google now rewards tools/videos/lists instead of essays), SERP feature compression (AI Overviews/forums/shopping blocks pushing links lower), content staleness (outdated figures/pricing/UX), or stronger competitor Information Gain. Recovering an indexed URL that already has age and trust is almost always faster than starting a fresh post from zero.",
      misconceptionMyth:
        "\"Updating the publish date and swapping a few synonyms makes a decaying post 'fresh' again.\"",
      misconceptionReality:
        "Modern ranking systems measure real substance changes and user engagement. Cosmetic date bumps without fresh data, updated intent alignment, or better UX can erode reader trust and fail to recover impressions.",
      whatItDoes:
        "Audits an existing article URL or excerpt against live search grounding to diagnose probable zero-click causes, missing Information Gain elements, and ad/UX upgrade opportunities.",
      goal:
        "Produce a focused, surgical refresh plan for an existing post rather than rewriting blindly or deleting valuable aged URLs.",
      limitations: [
        "Strict firewalls, paywalls, or Cloudflare Bot Fight Mode can block automated URL fetching—paste your article text manually if needed.",
        "Content fixes cannot reverse a manual spam action, site-wide crawl blocks, or severe server 5xx downtime.",
        "Live SERP grounding summarizes visible web patterns, not proprietary Search Console click/impression logs.",
      ],
      homework: [
        "Open Google Search Console → Performance → compare Last 3 Months vs Previous Period for this exact URL to separate rank drop from CTR drop.",
        "Ship 2–3 high-impact Information Gain upgrades (original screenshots, updated pricing/data table, interactive embed, or real experience box) and request re-indexing.",
        "Annotate the update date and re-check impressions and CTR after 28–45 days before deciding whether to prune or expand.",
      ],
      nextTools: [
        {
          id: "brief",
          reason: "Rebuild the rescued post's section outline with E-E-A-T proof slots.",
        },
        {
          id: "links",
          reason: "Re-connect the rescued URL to strong internal hub pages.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Penurunan Trafik & Pemulihan Information Gain",
      foundation:
        "Penurunan trafik organik umumnya disebabkan oleh empat hal: pergeseran search intent, padatnya fitur SERP (AI Overview/forum/belanja), konten kedaluwarsa, atau kompetitor dengan Information Gain lebih kuat. Memulihkan URL lama yang sudah terindeks hampir selalu jauh lebih cepat dibanding membuat artikel baru dari nol.",
      misconceptionMyth:
        "\"Cukup ganti tanggal terbit ke tahun terbaru dan ubah beberapa sinonim, artikel yang turun pasti naik lagi.\"",
      misconceptionReality:
        "Sistem peringkat modern menilai perubahan substansi nyata dan kepuasan pembaca. Mengganti tanggal tanpa pembaruan data, intent, atau bukti visual justru menurunkan kepercayaan pengguna.",
      whatItDoes:
        "Mengaudit URL atau cuplikan artikel dengan referensi SERP live untuk memetakan penyebab zero-click, kekurangan Information Gain, dan peluang perbaikan UX/iklan.",
      goal:
        "Menghasilkan rencana pembaruan yang presisi tanpa harus menulis ulang membabi buta atau menghapus URL berumur.",
      limitations: [
        "Firewall ketat atau Cloudflare Bot Fight Mode dapat memblokir pembacaan URL otomatis; tempel teks artikel secara manual jika terjadi.",
        "Perbaikan teks tidak dapat mengatasi penalti spam manual, blokir indeksasi, atau error server 5xx.",
        "Grounding SERP membaca pola web publik, bukan angka klik/impresi internal dari Google Search Console Anda.",
      ],
      homework: [
        "Buka Search Console → bandingkan 3 bulan terakhir vs periode sebelumnya khusus URL ini untuk membedakan turunnya posisi vs turunnya CTR.",
        "Terapkan 2–3 pembaruan nyata (screenshot baru, tabel data terbaru, kalkulator mini, atau catatan pengalaman asli) lalu ajukan re-indexing.",
        "Catat tanggal pembaruan dan evaluasi ulang impresi serta CTR dalam 28–45 hari.",
      ],
      nextTools: [
        {
          id: "brief",
          reason: "Susun ulang kerangka artikel yang diselamatkan dengan slot bukti E-E-A-T.",
        },
        {
          id: "links",
          reason: "Hubungkan kembali URL tersebut dengan halaman hub internal yang kuat.",
        },
      ],
    },
  },

  gtrends: {
    id: "gtrends",
    lenses: ["SEO", "Marketing", "Strategy"],
    en: {
      headline: "Theory & Misconceptions: Trend Velocity vs Evergreen Compounding",
      foundation:
        "Search demand falls into two distinct assets: Spike queries (breaking news, seasonal events, viral releases) deliver fast short-term traffic with steep decay, while Evergreen queries (persistent problems, calculators, workflows) compound reliably over 12–36 months. Resilient sites deliberately balance both—using trend velocity for discovery bursts and evergreen pillars for stable baseline revenue.",
      misconceptionMyth:
        "\"If a keyword is trending #1 on daily Google Trends RSS, it's guaranteed to be a profitable blog post topic.\"",
      misconceptionReality:
        "Daily RSS spikes are often dominated by major news publishers, celebrity gossip, or 48-hour interest cliffs with terrible ad RPM. Without checking 12-month seasonality and commercial intent, chasing spikes burns effort on flatlined pages.",
      whatItDoes:
        "Pulls live Google Trends RSS feeds, validates batches of topic ideas against autocomplete signals, and helps you plan a healthy spike-to-evergreen publishing ratio.",
      goal:
        "Separate fleeting noise from repeatable demand and lock in a balanced editorial mix that avoids traffic rollercoasters.",
      limitations: [
        "RSS reflects short-term 24-hour breakout spikes—not historical 12-month or 5-year demand stability.",
        "Autocomplete signals confirm query phrasing exists, not exact monthly search volume, keyword difficulty, or CPC.",
      ],
      homework: [
        "Click through to the 12-month Google Trends curve before committing a pillar article to any breakout topic.",
        "Check who currently ranks in the top 5 results—skip ultra-short news queries dominated solely by major broadcasters.",
        "Keep a clear split in your calendar (for example, 70–80% evergreen / 20–30% timely trend angles).",
      ],
      nextTools: [
        {
          id: "aiguard",
          reason: "Verify whether Google AI Overview steals clicks from your chosen trend.",
        },
        {
          id: "trends",
          reason: "Explore broader reader behavior shifts beyond single daily keywords.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Tren Cepat vs Aset Evergreen",
      foundation:
        "Permintaan pencarian terbagi dua: topik lonjakan (berita viral, musiman) memberi trafik cepat tetapi cepat padam, sedangkan topik evergreen (masalah berulang, kalkulator, panduan teknis) tumbuh stabil selama bertahun-tahun. Situs tangguh menyeimbangkan keduanya.",
      misconceptionMyth:
        "\"Kalau sebuah kata kunci sedang trending #1 di RSS Google Trends harian, pasti menguntungkan untuk dijadikan artikel blog.\"",
      misconceptionReality:
        "Lonjakan harian sering dikuasai media berita besar atau habis dalam 48 jam dengan RPM iklan rendah. Tanpa mengecek grafik 12 bulan dan niat komersial, mengejar tren hanya menghasilkan artikel yang cepat mati.",
      whatItDoes:
        "Menarik feed RSS Google Trends live, memvalidasi daftar ide dengan sinyal autocomplete, dan membantu mengatur rasio konten lonjakan vs evergreen.",
      goal:
        "Memisahkan kebisingan sesaat dari permintaan berkelanjutan agar trafik blog tidak seperti rollercoaster.",
      limitations: [
        "RSS hanya menunjukkan lonjakan 24 jam terakhir, bukan kestabilan permintaan 12 bulan hingga 5 tahun.",
        "Sinyal autocomplete memastikan frasa benar-benar dicari, tetapi tidak menunjukkan volume bulanan eksak maupun CPC.",
      ],
      homework: [
        "Buka grafik Google Trends 12 bulan sebelum memutuskan menulis artikel pilar pada topik yang sedang ramai.",
        "Cek siapa yang menguasai 5 hasil teratas; hindari berita singkat yang sepenuhnya didominasi portal berita raksasa.",
        "Jaga rasio kalender konten (mis. 70–80% evergreen dan 20–30% tren musiman/cepat).",
      ],
      nextTools: [
        {
          id: "aiguard",
          reason: "Pastikan apakah AI Overview mengambil klik dari kata kunci pilihan Anda.",
        },
        {
          id: "trends",
          reason: "Lihat pergeseran perilaku pembaca yang lebih luas dari sekadar keyword harian.",
        },
      ],
    },
  },

  trends: {
    id: "trends",
    lenses: ["Marketing", "Strategy", "SEO"],
    en: {
      headline: "Theory & Misconceptions: Reader Behavior Shifts & Market Positioning",
      foundation:
        "Keyword research tells you what people typed last month; trend and behavior scanning reveals where reader expectations are moving next—such as shifting from static blog lists to interactive checks, short-form proof, Reddit discussions, or local AI workflows. Early positioning in emerging sub-topics builds topical authority and backlinks before incumbent sites saturate the SERP.",
      misconceptionMyth:
        "\"My niche is already saturated, so the only way to win is to copy whatever big competitors published last year.\"",
      misconceptionReality:
        "Imitating last year's incumbent format guarantees you fight on their turf with fewer backlinks. Winning wedges emerge where reader habits just changed and older articles feel outdated or friction-heavy.",
      whatItDoes:
        "Scans web-grounded shifts in reader behavior, technology tooling, and emerging pain points to surface fresh angle leads and micro-tool concepts.",
      goal:
        "Spot underserved sub-topics and format shifts early so you can build differentiated assets before competition intensifies.",
      limitations: [
        "Live search syntheses capture emerging narratives, not validated purchase conversion rates or guaranteed future search volume.",
        "Some trending hype fades rapidly—always filter signals through genuine, recurring audience pain points.",
      ],
      homework: [
        "Cross-check 1–2 radar leads inside active communities (Reddit, niche forums, YouTube comments, support threads) to confirm real user wording.",
        "Test one low-effort prototype post or micro-widget before building an entire content cluster around a new trend.",
        "Note which distribution channels (Pinterest, Discover, Shorts, Email) fit the shifted behavior best.",
      ],
      nextTools: [
        {
          id: "toolideas",
          reason: "Turn a reader behavior shift into interactive micro-tool concepts.",
        },
        {
          id: "gtrends",
          reason: "Validate whether search interest shows repeating seasonality or growth.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Pergeseran Perilaku Pembaca & Positioning",
      foundation:
        "Riset keyword klasik menunjukkan apa yang dicari bulan lalu; pemindaian tren dan perilaku membaca ke mana ekspektasi audiens bergerak—seperti peralihan dari teks pasif ke alat interaktif, diskusi komunitas, atau bukti visual singkat. Masuk lebih awal pada sub-topik baru membantu membangun otoritas sebelum SERP jenuh.",
      misconceptionMyth:
        "\"Niche saya sudah terlalu ramai, jadi satu-satunya cara menang adalah meniru format artikel kompetitor besar tahun lalu.\"",
      misconceptionReality:
        "Meniru format lama justru membuat Anda bertarung di kandang kompetitor berotoritas tinggi. Celah menang biasanya muncul ketika kebiasaan pembaca berubah dan artikel lama terasa usang.",
      whatItDoes:
        "Memindai pergeseran perilaku pembaca, perkembangan teknologi, dan masalah baru berbasis riset web untuk menemukan peluang sudut konten dan micro-tool.",
      goal:
        "Menemukan sub-topik dan perubahan format lebih awal agar Anda bisa membangun aset pembeda sebelum persaingan memadat.",
      limitations: [
        "Sintesis riset web memotret narasi yang sedang muncul, bukan jaminan tingkat konversi maupun volume pencarian masa depan.",
        "Sebagian tren bersifat sesaat; selalu saring dengan masalah nyata yang berulang.",
      ],
      homework: [
        "Cek 1–2 temuan radar langsung di komunitas asli (Reddit, forum niche, komentar YouTube) untuk menangkap bahasa nyata pengguna.",
        "Uji satu prototipe artikel atau widget kecil sebelum membangun cluster besar.",
        "Tentukan kanal distribusi tambahan (Pinterest, Discover, Shorts, Email) yang paling cocok dengan perilaku audiens tersebut.",
      ],
      nextTools: [
        {
          id: "toolideas",
          reason: "Ubah temuan perilaku pembaca menjadi konsep micro-tool interaktif.",
        },
        {
          id: "gtrends",
          reason: "Validasi apakah minat pencarian terus tumbuh atau musiman.",
        },
      ],
    },
  },

  adsense: {
    id: "adsense",
    lenses: ["AdSense", "Affiliate", "Technical"],
    en: {
      headline: "Theory & Misconceptions: AdSense Readiness & Layered Monetization",
      foundation:
        "Google AdSense evaluates both policy/trust signals (clear ownership, About/Contact/Privacy/Disclaimer pages, clean navigation, original value) and monetization viability (brand safety, advertiser demand, UX). Sustainable publishers avoid relying 100% on display ads—they stack ad RPM with commercial affiliate offers ($15–$50+ per action) and lightweight owned digital products or interactive widgets that boost repeat sessions.",
      misconceptionMyth:
        "\"AdSense approves sites automatically once I hit 30 articles, and adding more ad slots always increases earnings.\"",
      misconceptionReality:
        "Approval hinges on original usefulness and site trust—not a magic post count. Overloading pages with intrusive ads degrades Core Web Vitals, triggers bounces, lowers viewability, and actually compresses auction RPM over time.",
      whatItDoes:
        "Audits monetization opportunities across layered channels, tracks mandatory AdSense approval readiness items, and generates lightweight HTML/JS micro-tool widgets you can embed on your pages.",
      goal:
        "Build a policy-safe, high-yield monetization setup while increasing engagement and session value with clean utility widgets.",
      limitations: [
        "Checklist completion improves readiness but never guarantees approval—final review is performed by Google.",
        "Generated HTML/JS widgets should be tested on your theme for mobile layout, accessibility, CSP rules, and real calculation edge cases before going live.",
        "Affiliate earnings depend on traffic intent and partner program approval, not just link placement.",
      ],
      homework: [
        "Confirm About, Contact, Privacy Policy (mentioning ad cookies/GDPR/CCPA), and Disclaimer pages are live and linked in your footer before submitting.",
        "Test every generated widget on both mobile (360px) and desktop viewports and verify formulas with known test inputs.",
        "Add one relevant commercial affiliate or digital lead-magnet CTA on your highest-intent pages instead of stuffing extra banner slots.",
      ],
      nextTools: [
        {
          id: "links",
          reason: "Wire proper sitemap, robots.txt, JSON-LD, and internal hubs for crawlers.",
        },
        {
          id: "domains",
          reason: "Run a live footprint audit checking ads.txt, SSL, and mandatory pages.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Kesiapan AdSense & Monetisasi Berlapis",
      foundation:
        "Google AdSense menilai sinyal kepercayaan/kebijakan (identitas jelas, halaman About/Contact/Privacy/Disclaimer, navigasi rapi, nilai orisinal) sekaligus kelayakan iklan. Publisher yang tahan lama tidak menggantungkan 100% pendapatan pada iklan display, tetapi menggabungkannya dengan afiliasi bernilai tinggi serta produk digital atau widget interaktif yang mendorong kunjungan ulang.",
      misconceptionMyth:
        "\"Begitu blog punya 30 artikel pasti otomatis lolos AdSense, dan semakin banyak slot iklan pasti penghasilan makin besar.\"",
      misconceptionReality:
        "Persetujuan bergantung pada nilai orisinal dan kepercayaan situs, bukan angka jumlah artikel. Terlalu banyak iklan mengganggu justru merusak Core Web Vitals, meningkatkan bounce rate, dan menurunkan RPM lelang.",
      whatItDoes:
        "Mengaudit potensi monetisasi berlapis, memantau checklist wajib kesiapan AdSense, serta menghasilkan kode widget micro-tool HTML/JS ringan untuk disematkan di blog.",
      goal:
        "Membangun fondasi monetisasi yang aman kebijakan dan bernilai lebih tinggi dengan tambahan utilitas interaktif.",
      limitations: [
        "Checklist lengkap meningkatkan kesiapan namun tidak menjamin persetujuan mutlak karena peninjauan akhir tetap oleh Google.",
        "Widget HTML/JS yang dibuat tetap wajib diuji di tampilan mobile, keamanan tema, dan ketepatan rumusnya sebelum dipublikasikan.",
        "Hasil afiliasi bergantung pada niat beli pembaca dan persetujuan program mitra.",
      ],
      homework: [
        "Pastikan halaman About, Contact, Privacy Policy (termasuk cookie iklan), dan Disclaimer aktif di footer sebelum mendaftar.",
        "Uji setiap widget pada layar mobile (360px) dan desktop dengan angka uji nyata.",
        "Pasang satu CTA afiliasi atau lead magnet relevan di halaman berniat beli tinggi daripada menambah banner iklan berlebihan.",
      ],
      nextTools: [
        {
          id: "links",
          reason: "Rapikan robots.txt, sitemap, JSON-LD, dan struktur internal link.",
        },
        {
          id: "domains",
          reason: "Jalankan audit footprint live untuk mengecek ads.txt, SSL, dan halaman wajib.",
        },
      ],
    },
  },

  toolideas: {
    id: "toolideas",
    lenses: ["Marketing", "SEO", "Technical"],
    en: {
      headline: "Theory & Misconceptions: Engineering-as-Marketing & Micro-Tool SEO",
      foundation:
        "Interactive utilities—calculators, checkers, estimators, generators—solve a user's exact calculation problem that static prose and AI text summaries handle poorly. In marketing, this strategy (Engineering as Marketing) earns higher repeat sessions, natural bookmarks, organic backlinks, and stronger dwell time, all of which buffer sites against zero-click SERPs.",
      misconceptionMyth:
        "\"Building an SEO web tool requires a huge engineering team, user accounts, and a complex SaaS backend.\"",
      misconceptionReality:
        "Single-URL, zero-login client-side calculators (unit converters, margin estimators, checklists, builders) often rank faster, cost almost nothing to host, and monetize cleanly with contextual ads or affiliate CTAs.",
      whatItDoes:
        "Translates a domain name, niche theme, or article title into focused micro-tool and calculator concepts tailored for repeat usage and AI-resilient search demand.",
      goal:
        "Pinpoint the simplest high-utility interactive tool you can ship quickly to capture sticky search traffic and natural links.",
      limitations: [
        "A clever tool concept will not rank if there is no underlying search intent or if it lacks clear surrounding explanation text and metadata for crawlers.",
        "Pure client-side tools lose their edge when accuracy depends on proprietary live data feeds you do not license or maintain.",
      ],
      homework: [
        "Verify exact search phrasing for your chosen tool (e.g., \"calculator\", \"checker\", \"estimator\", \"template\") in Google Autocomplete and SERPs.",
        "Scope the MVP to one crisp screen with instant output—skip login walls or unnecessary settings on version 1.",
        "Include concise usage instructions, worked examples, formulas, and limitations below the tool so both users and Googlebot understand the page.",
      ],
      nextTools: [
        {
          id: "adsense",
          reason: "Generate the starter HTML/JS widget code in the AdSense & Widget Lab.",
        },
        {
          id: "brief",
          reason: "Plan the surrounding SEO guide, examples, and schema for the tool URL.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Engineering as Marketing & Micro-Tool SEO",
      foundation:
        "Utilitas interaktif—kalkulator, pemeriksa, estimator, generator—menyelesaikan kebutuhan hitung pengguna yang tidak bisa digantikan dengan sempurna oleh paragraf teks atau ringkasan AI. Strategi ini mendorong kunjungan ulang, bookmark alami, backlink organik, serta waktu tinggal lebih lama.",
      misconceptionMyth:
        "\"Membuat web tool SEO pasti butuh tim developer besar, sistem login, dan backend SaaS yang rumit.\"",
      misconceptionReality:
        "Alat satu URL tanpa login yang berjalan di browser (kalkulator margin, estimator, checklist) sering jauh lebih cepat rilis, hampir gratis biaya hosting, dan mudah dimonetisasi dengan iklan kontekstual atau afiliasi.",
      whatItDoes:
        "Mengubah nama domain, tema niche, atau judul artikel menjadi ide micro-tool dan kalkulator interaktif yang tahan AI Overview.",
      goal:
        "Menemukan satu alat sederhana bernilai guna tinggi yang paling cepat Anda rilis untuk menarik trafik berulang dan tautan alami.",
      limitations: [
        "Ide alat yang unik tidak akan mendapat peringkat jika tidak ada permintaan pencarian atau tidak disertai teks penjelas bagi crawler.",
        "Alat murni sisi klien kurang akurat jika tugasnya bergantung pada data live berbayar atau resmi yang tidak tersedia.",
      ],
      homework: [
        "Cek frasa pencarian asli (mis. \"kalkulator\", \"cek\", \"simulasi\", \"estimator\") lewat Google Autocomplete dan hasil pencarian.",
        "Batasi versi 1 pada satu layar bersih dengan hasil instan tanpa wajib daftar akun.",
        "Tambahkan penjelasan cara pakai, contoh perhitungan, dan keterbatasan di bawah alat agar mudah dipahami manusia maupun Googlebot.",
      ],
      nextTools: [
        {
          id: "adsense",
          reason: "Bangun kode widget HTML/JS awal di Lab AdSense & Widget.",
        },
        {
          id: "brief",
          reason: "Susun panduan SEO, contoh, dan schema pendamping halaman tool tersebut.",
        },
      ],
    },
  },

  brief: {
    id: "brief",
    lenses: ["Writing", "SEO", "Strategy"],
    en: {
      headline: "Theory & Misconceptions: E-E-A-T & Structured Content Briefs",
      foundation:
        "High-performing editorial pages satisfy search intent above the fold, demonstrate Experience, Expertise, Authoritativeness, and Trustworthiness (E-E-A-T), and earn engagement through scannable hierarchy, visual proof, and clean structured data (JSON-LD). A content brief bridges keyword intent and finished writing so every section delivers concrete value instead of filler prose.",
      misconceptionMyth:
        "\"Pasting a generated outline directly into an AI writer gives me an SEO-ready article in five minutes.\"",
      misconceptionReality:
        "Unedited AI drafts tend to repeat consensus platitudes with zero real-world experience—putting pages straight in the firing line of Helpful Content/spam filters and AI Overview cannibalization. The brief is your blueprint for inserting human proof.",
      whatItDoes:
        "Produces an anti-AI structured content brief containing anti-bounce hooks, Information Gain section prompts, internal link ideas, ad placement cues, and starter JSON-LD markup.",
      goal:
        "Eliminate blank-page guesswork and ensure every draft ships with unique human proof, clear intent coverage, and machine-readable structure.",
      limitations: [
        "A brief cannot fabricate genuine first-hand testing, original photography, proprietary data, or real author credentials.",
        "JSON-LD schema snippets describe your page accurately to search engines but do not force rich snippets to appear.",
      ],
      homework: [
        "Fill every designated proof slot in the outline with your own screenshots, real numbers, quotes, or step-by-step observations before publishing.",
        "Keep the direct answer or interactive hook visible above the fold so visitors do not bounce back to the SERP.",
        "Validate any JSON-LD snippet in Google's Rich Results Test before deploying.",
      ],
      nextTools: [
        {
          id: "links",
          reason: "Map internal hub-and-spoke links pointing into and out of your new post.",
        },
        {
          id: "aiguard",
          reason: "Double-check your final headline against AI Overview cannibalization.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: E-E-A-T & Content Brief Terstruktur",
      foundation:
        "Artikel yang kuat menjawab intent pencarian sejak layar pertama, menampilkan bukti Pengalaman, Keahlian, Otoritas, dan Kepercayaan (E-E-A-T), serta memakai struktur rapi dan data terstruktur (JSON-LD). Content brief menjadi jembatan antara niat pencari dan tulisan akhir agar setiap bagian berisi nilai nyata, bukan basa-basi.",
      misconceptionMyth:
        "\"Tinggal tempel outline ke AI penulis, maka dalam lima menit artikel sudah siap menduduki halaman 1 Google.\"",
      misconceptionReality:
        "Draf AI mentah umumnya mengulang informasi umum tanpa pengalaman lapangan sehingga rentan filter kualitas dan mudah ditelan AI Overview. Brief berfungsi memandu di mana bukti manusia asli harus disisipkan.",
      whatItDoes:
        "Menghasilkan content brief anti-AI lengkap dengan hook pembuka, panduan bagian Information Gain, ide internal link, catatan posisi iklan, dan cuplikan JSON-LD.",
      goal:
        "Menghapus kebuntuan halaman kosong dan memastikan setiap artikel membawa bukti unik serta struktur yang mudah dibaca mesin pencari.",
      limitations: [
        "Brief tidak bisa menggantikan hasil uji langsung, foto orisinal, data lapangan, atau kredibilitas penulis nyata.",
        "Markup JSON-LD membantu pemahaman mesin pencari, namun tidak menjamin munculnya rich snippet.",
      ],
      homework: [
        "Isi setiap slot bukti dalam outline dengan screenshot, angka asli, atau catatan pengalaman sendiri sebelum terbit.",
        "Pastikan jawaban inti atau pengait utama langsung terlihat tanpa harus scroll jauh.",
        "Uji kode JSON-LD di Rich Results Test Google sebelum dipublikasikan.",
      ],
      nextTools: [
        {
          id: "links",
          reason: "Petakan tautan internal hub & spoke menuju dan dari artikel baru tersebut.",
        },
        {
          id: "aiguard",
          reason: "Uji ulang judul final Anda terhadap risiko AI Overview.",
        },
      ],
    },
  },

  links: {
    id: "links",
    lenses: ["Technical", "SEO", "Strategy"],
    en: {
      headline: "Theory & Misconceptions: Crawl Architecture & White-Hat Linking",
      foundation:
        "Search engines discover and prioritize pages through crawlable HTML <a href> links, clean XML sitemaps, and clear robots.txt directives. Hub-and-spoke internal linking concentrates topical relevance and distributes PageRank to your highest-value pillar and tool pages. Across multiple domains you own, linking must stay genuinely editorial, sparse, and transparent to comply with Google's Link Spam policies.",
      misconceptionMyth:
        "\"Interlinking all my blogs in footer blogrolls or stuffing exact-match anchor text everywhere boosts rankings safely.\"",
      misconceptionReality:
        "Sitewide cross-domain link rings resemble Private Blog Networks (PBNs) and risk manual spam actions or deindexing. Clean contextual internal links plus genuine external citations outperform manipulative networks every time.",
      whatItDoes:
        "Maps hub-and-spoke internal link plans, generates starter robots.txt/sitemap/JSON-LD kits, and checks multi-blog linking plans against Google Spam Policy compliance principles.",
      goal:
        "Eliminate orphan pages, make every key URL effortless for Googlebot to crawl, and keep cross-site linking strictly white-hat.",
      limitations: [
        "Starter robots.txt, sitemap, and JSON-LD files must be customized to your real production domain, canonical paths, and CMS routing rules.",
        "No internal link map can rescue thin content or compensate for pages blocked with accidental noindex tags.",
      ],
      homework: [
        "Verify your live sitemap.xml and robots.txt inside Google Search Console and resolve any blocked crawl errors.",
        "Ensure every revenue or micro-tool page sits within 2–3 clicks of the homepage using descriptive, natural anchor text.",
        "Remove any forced sitewide cross-domain footer links; link across owned sites only when truly helpful to readers (with rel=\"sponsored\" where commercial).",
      ],
      nextTools: [
        {
          id: "domains",
          reason: "Audit live robots.txt, sitemap.xml, and crawl signals on your actual domain.",
        },
        {
          id: "docs",
          reason: "Review technical deployment and full-stack SEO architecture checklists.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Arsitektur Crawl & Tautan White-Hat",
      foundation:
        "Mesin pencari menemukan dan menilai prioritas halaman melalui tautan HTML <a href>, sitemap.xml, dan aturan robots.txt. Struktur internal link Hub & Spoke memusatkan relevansi topik dan mengalirkan otoritas ke halaman pilar atau tool utama. Untuk beberapa domain milik sendiri, tautan antar situs wajib wajar, relevan secara editorial, dan patuh kebijakan Google Link Spam.",
      misconceptionMyth:
        "\"Menautkan semua blog saya secara berputar di footer atau memenuhi artikel dengan exact-match anchor akan menaikkan peringkat dengan aman.\"",
      misconceptionReality:
        "Jaringan tautan lintas domain di seluruh halaman menyerupai PBN dan berisiko penalti manual atau deindex. Internal link kontekstual yang rapi jauh lebih aman dan tahan lama.",
      whatItDoes:
        "Merancang peta internal link Hub & Spoke, menyiapkan template robots.txt/sitemap/JSON-LD, dan memeriksa rencana linking multi-blog agar patuh kebijakan Google.",
      goal:
        "Menghapus halaman yatim (orphan pages), memudahkan Googlebot merayapi URL penting, dan menjaga tautan tetap white-hat.",
      limitations: [
        "Template robots.txt, sitemap, dan JSON-LD tetap wajib disesuaikan dengan domain produksi dan routing CMS Anda.",
        "Struktur link yang baik tidak bisa menyelamatkan konten tipis atau halaman yang tak sengaja diberi tag noindex.",
      ],
      homework: [
        "Periksa sitemap.xml dan robots.txt asli Anda di Google Search Console serta bereskan error perayapan.",
        "Pastikan setiap halaman tool atau pilar berjarak maksimal 2–3 klik dari beranda dengan teks tautan alami.",
        "Hapus tautan footer silang yang dipaksakan antar blog sendiri; tautkan hanya saat benar-benar membantu pembaca.",
      ],
      nextTools: [
        {
          id: "domains",
          reason: "Uji live robots.txt, sitemap.xml, dan sinyal indeks langsung pada domain Anda.",
        },
        {
          id: "docs",
          reason: "Pelajari panduan teknis deploy dan arsitektur aplikasi secara lengkap.",
        },
      ],
    },
  },

  domains: {
    id: "domains",
    lenses: ["Technical", "Strategy", "AdSense"],
    en: {
      headline: "Theory & Misconceptions: Domain Portfolio Discipline & Footprint Audits",
      foundation:
        "Every domain carries a real carrying cost—annual renewals, hosting, SSL maintenance, and attention dilution. In portfolio management, technical readiness (live DNS, valid HTTPS, clean robots.txt, active sitemap, mandatory trust pages, ads.txt) separates revenue-generating assets from parked liabilities. Combining technical footprint checks with expiry timelines prevents wasting budget on low-viability domains while accelerating winners.",
      misconceptionMyth:
        "\"Hoarding lots of aged or keyword-rich domains automatically gives me a ranking advantage and passive value.\"",
      misconceptionReality:
        "Domain age or keywords in the URL alone carry minimal ranking weight without real content, authority, and active indexing. Unmaintained domains drain renewal budgets and split focus away from the 1–3 sites actually capable of earning revenue.",
      whatItDoes:
        "Tracks domain expirations, checks live RDAP registration dates, runs server-side DNS/SSL/robots/sitemap/ads.txt footprint audits, scores AI resilience and AdSense risk, and supports importing your own CSV domain list.",
      goal:
        "Decide clearly which domains to prioritize and build, which to renew on schedule, and which to drop—before renewal fees silently hit your card.",
      limitations: [
        "Hosts protected by strict WAFs or Cloudflare Bot Fight Mode may block automated footprint requests (403/timeout); use manual verification when flagged.",
        "Tier-1 SERP grounding checks provide non-exact visibility estimates rather than authoritative Google Search Console index counts.",
        "This tool cannot verify historical spam penalties, clean Wayback Machine history, or trademark disputes—check those manually before buying or renewing.",
      ],
      homework: [
        "Import your own domain list or CSV and clear out parked/low-score domains expiring within 60 days that you have no real plan to build.",
        "For priority domains, verify exact indexed URL counts in Google Search Console (or CSV import) and check Wayback Machine for past spam.",
        "Focus execution on 1–2 sites reaching Level 3–4 readiness before buying any new domain names.",
      ],
      nextTools: [
        {
          id: "blueprint",
          reason: "Generate a 6-part 2026–2027 growth and monetization plan for a priority domain.",
        },
        {
          id: "daily",
          reason: "Convert audit findings into an urgency-ranked daily action queue.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Disiplin Portofolio Domain & Audit Footprint",
      foundation:
        "Setiap domain memiliki biaya rutin—perpanjangan tahunan, hosting, SSL, dan fokus kerja yang terpecah. Kesiapan teknis (DNS aktif, HTTPS valid, robots.txt bersih, sitemap aktif, halaman wajib, dan ads.txt) membedakan aset produktif dari domain parkir yang membebani biaya.",
      misconceptionMyth:
        "\"Menimbun banyak domain berumur atau mengandung keyword otomatis memberi keuntungan SEO dan nilai pasif.\"",
      misconceptionReality:
        "Umur domain dan nama berkunci tanpa konten orisinal, otoritas, serta indeksasi aktif hampir tidak memberi dorongan peringkat. Domain yang dibiarkan menganggur hanya menguras biaya tahunan dan memecah fokus.",
      whatItDoes:
        "Memantau tanggal kedaluwarsa, memeriksa umur RDAP live, menjalankan audit teknis DNS/SSL/robots/sitemap/ads.txt lewat server, menilai risiko AdSense serta ketahanan AI, dan mendukung impor daftar CSV milik Anda.",
      goal:
        "Menentukan secara tegas domain mana yang diprioritaskan untuk dibangun, mana yang diperpanjang, dan mana yang sebaiknya dilepas.",
      limitations: [
        "Server dengan WAF ketat atau Cloudflare Bot Fight Mode dapat menolak permintaan audit otomatis (403/timeout); gunakan verifikasi manual bila perlu.",
        "Pengecekan SERP cepat bersifat estimasi non-eksak, bukan jumlah indeks resmi dari Google Search Console.",
        "Alat ini tidak dapat memeriksa riwayat penalti spam masa lalu, arsip Wayback Machine, atau konflik merek dagang.",
      ],
      homework: [
        "Impor daftar domain/CSV milik Anda dan putuskan apakah domain parkir yang kedaluwarsa <= 60 hari benar-benar layak diperpanjang.",
        "Untuk domain prioritas, cek jumlah URL terindeks asli di Search Console dan periksa arsip Wayback Machine.",
        "Fokus dorong 1–2 situs sampai siap monetisasi (Level 3–4) sebelum membeli domain baru.",
      ],
      nextTools: [
        {
          id: "blueprint",
          reason: "Susun cetak biru strategi 6 bagian untuk domain prioritas Anda.",
        },
        {
          id: "daily",
          reason: "Ubah temuan audit menjadi antrean kerja harian berdasar urgensi.",
        },
      ],
    },
  },

  blueprint: {
    id: "blueprint",
    lenses: ["Strategy", "Affiliate", "AdSense"],
    en: {
      headline: "Theory & Misconceptions: Strategic Geotargeting & Niche Roadmapping",
      foundation:
        "A domain's TLD (global gTLD like .com/.net vs a regional country-code ccTLD), audience language, and monetization model determine its ceiling long before the first article goes live. High-yield publishers align market selection (Tier-1 vs local commercial intent), AI-safe topic clusters, interactive assets, and dual monetization (ads + commercial affiliates/digital goods) into one coherent blueprint.",
      misconceptionMyth:
        "\"I should just launch the blog first, write whatever feels inspiring, and figure out the language, market, and monetization later.\"",
      misconceptionReality:
        "Retrofitting a local-language casual blog for Tier-1 commercial affiliates later usually forces a costly pivot or brand-new domain. Choosing the market wedge and monetization ladder upfront compounds every article you publish.",
      whatItDoes:
        "Generates a 6-part domain strategy blueprint covering market/language geotargeting, zero-click vulnerabilities, AI-safe topic clusters, widget concepts, dual AdSense + affiliate monetization, and AdSense readiness.",
      goal:
        "Turn a bare domain name into an actionable, sequenced roadmap you can execute cleanly over the next 90–180 days.",
      limitations: [
        "Strategic roadmaps rely on general market dynamics and web grounding—not your personal writing speed, budget, domain expertise, or local network.",
        "Affiliate commission ranges and RPM benchmarks are directional examples, not guaranteed revenue forecasts.",
      ],
      homework: [
        "Lock one primary market, one primary language, and one core problem before publishing your first 10 pages.",
        "Verify that at least 2 realistic affiliate programs or digital products actually exist in your target country/language.",
        "Move your top 3 AI-safe cluster titles straight into Content Brief Studio and save alternate AI opinions in the Vault.",
      ],
      nextTools: [
        {
          id: "toolideas",
          reason: "Expand the blueprint's widget section into concrete micro-tool specs.",
        },
        {
          id: "vault",
          reason: "Archive and compare multiple AI strategy takes for this domain.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Geotargeting & Peta Jalan Niche",
      foundation:
        "Ekstensi TLD (.com/.net vs ccTLD seperti .id), bahasa audiens, dan model monetisasi menentukan batas potensi domain sejak hari pertama. Strategi yang sehat menyatukan pemilihan pasar, cluster topik tahan AI, aset interaktif, serta monetisasi ganda (iklan + afiliasi/produk digital) dalam satu rencana utuh.",
      misconceptionMyth:
        "\"Luncurkan saja blognya dulu, tulis apa pun yang terlintas, nanti bahasa, target pasar, dan monetisasinya dipikir belakangan.\"",
      misconceptionReality:
        "Mengubah arah blog santai berbahasa lokal menjadi aset komersial Tier-1 di tengah jalan sering memaksa pivot mahal atau ganti domain baru. Menentukan pasar sejak awal membuat setiap artikel saling menguatkan.",
      whatItDoes:
        "Menyusun cetak biru strategi 6 bagian untuk satu domain mencakup geotargeting pasar/bahasa, ancaman zero-click, cluster topik tahan AI, ide widget, monetisasi ganda, dan kesiapan AdSense.",
      goal:
        "Mengubah nama domain mentah menjadi peta jalan terukur untuk dieksekusi selama 90–180 hari ke depan.",
      limitations: [
        "Rencana strategis berbasis dinamika pasar umum dan riset web, belum memperhitungkan kecepatan menulis, anggaran, atau keahlian spesifik Anda.",
        "Kisaran RPM dan komisi afiliasi bersifat panduan arah, bukan jaminan pendapatan.",
      ],
      homework: [
        "Kunci satu pasar utama, satu bahasa utama, dan satu masalah inti sebelum menerbitkan 10 halaman pertama.",
        "Pastikan minimal 2 program afiliasi atau produk digital benar-benar tersedia untuk negara/bahasa target Anda.",
        "Pindahkan 3 judul cluster terkuat ke Studio Content Brief dan simpan pembanding opini AI di Vault.",
      ],
      nextTools: [
        {
          id: "toolideas",
          reason: "Kembangkan bagian widget dalam cetak biru menjadi spesifikasi micro-tool.",
        },
        {
          id: "vault",
          reason: "Arsipkan dan bandingkan beberapa opini strategi AI untuk domain ini.",
        },
      ],
    },
  },

  daily: {
    id: "daily",
    lenses: ["Strategy", "Technical"],
    en: {
      headline: "Theory & Misconceptions: Prioritized Execution & Stale-Asset Recovery",
      foundation:
        "In multi-site operations, execution consistency beats sporadic marathon sessions. Prioritizing by urgency—combining monetization proximity (sites closest to earning), technical blockers, renewal deadlines, and staleness—applies the Pareto principle (80/20): small daily fixes on high-leverage assets compound far faster than spreading time evenly across every site.",
      misconceptionMyth:
        "\"Managing multiple domains well means touching every single site a little bit every single day.\"",
      misconceptionReality:
        "Context-switching across 10 domains leaves all 10 stuck half-finished. Concentrating daily sprints on the top 1–2 urgent blockers pushes sites across clear revenue milestones.",
      whatItDoes:
        "Ranks your domain tasks by expiry urgency, readiness level, and staleness into a structured, time-boxed daily execution queue with checkable milestones.",
      goal:
        "Remove daily \"what should I work on?\" friction so every 30–60 minute work block moves your closest-to-revenue assets forward.",
      limitations: [
        "Priority rankings depend on accurate status, expiry, and SERP data—stale manual entries distort the queue.",
        "Urgency scores cannot account for external events such as seasonal peak timing, client deadlines, or sudden Google Core Updates.",
      ],
      homework: [
        "Commit to finishing just the top 1–3 ranked tasks per session instead of scanning the entire queue.",
        "Re-run footprint or Search Console checks after shipping fixes so checkpoint levels reflect reality.",
        "Review completed sprints once a week and archive or drop sites that stay permanently low-priority.",
      ],
      nextTools: [
        {
          id: "domains",
          reason: "Update raw domain statuses, expiry dates, and GSC imports.",
        },
        {
          id: "brief",
          reason: "Execute today's content creation task with a structured brief.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Eksekusi Berprioritas & Disiplin Harian",
      foundation:
        "Pada pengelolaan banyak situs, konsistensi langkah kecil mengalahkan kerja maraton sesekali. Mengurutkan tugas berdasar kedekatan monetisasi, hambatan teknis, tanggal kedaluwarsa, dan lama tidak diperbarui menerapkan prinsip Pareto (80/20) agar energi tercurah ke aset paling dekat menghasilkan uang.",
      misconceptionMyth:
        "\"Mengelola banyak domain dengan baik artinya menyentuh semua situs sedikit-sedikit setiap hari.\"",
      misconceptionReality:
        "Berpindah konteks di 10 domain membuat semuanya macet setengah jadi. Memusatkan sprint harian pada 1–2 hambatan paling mendesak jauh lebih cepat menembus target.",
      whatItDoes:
        "Menyusun antrean tugas domain harian berdasarkan urgensi kedaluwarsa, level kesiapan, dan status stale dalam blok waktu yang realistis.",
      goal:
        "Menghapus kebingungan \"hari ini kerjakan apa?\" agar setiap sesi 30–60 menit langsung mendorong aset terpenting.",
      limitations: [
        "Urutan prioritas bergantung pada akurasi data status, masa aktif, dan SERP yang Anda simpan.",
        "Skor urgensi tidak mengetahui faktor eksternal seperti jadwal musiman tertentu atau dampak mendadak Core Update Google.",
      ],
      homework: [
        "Selesaikan 1–3 tugas teratas per sesi kerja daripada hanya membaca seluruh daftar.",
        "Jalankan ulang audit footprint atau impor GSC setelah perbaikan agar level kesiapan terbarui.",
        "Evaluasi kemajuan mingguan dan pertimbangkan melepas domain yang terus berada di prioritas terbawah.",
      ],
      nextTools: [
        {
          id: "domains",
          reason: "Perbarui status domain, masa aktif, dan metrik GSC terbaru.",
        },
        {
          id: "brief",
          reason: "Eksekusi tugas penulisan artikel hari ini memakai content brief terstruktur.",
        },
      ],
    },
  },

  vault: {
    id: "vault",
    lenses: ["Strategy", "Technical", "Writing"],
    en: {
      headline: "Theory & Misconceptions: Multi-Model Synthesis & Decision Logging",
      foundation:
        "Every large language model carries distinct training biases, recency limits, and blind spots. Cross-checking an important domain strategy across multiple independent AI models surfaces genuine consensus (high-confidence fundamentals) while exposing sharp contradictions and overlooked risks—similar to seeking a second opinion before investing money or months of effort.",
      misconceptionMyth:
        "\"If one AI model writes a confident, polished domain strategy report, it must be accurate and complete.\"",
      misconceptionReality:
        "LLMs optimize for plausible fluency, not ground-truth business certainty. Unverified single-model answers routinely miss regulatory hurdles, trademark traps, or brutal local SERP competition.",
      whatItDoes:
        "Archives responses from multiple AI tools per domain, synthesizes agreements, contradictions, and overlooked blind spots, and preserves follow-up consultation threads inside a searchable cloud vault.",
      goal:
        "Turn scattered chat logs into a single durable decision record so you execute from verified consensus instead of repeating prompts.",
      limitations: [
        "Three models agreeing still does not replace real market evidence—models often share similar public web training assumptions.",
        "Vault storage requires authenticated sign-in and proper workspace permissions; verify sensitive private data before archiving.",
      ],
      homework: [
        "Save responses from at least 2–3 distinct models for any major domain purchase, pivot, or monetization decision.",
        "Challenge the synthesis with real-world constraints (budget, target country, AdSense policy, trademark status).",
        "Distill each thread into 3 concrete execution steps and move them into your Daily Instructions or Blueprint.",
      ],
      nextTools: [
        {
          id: "blueprint",
          reason: "Turn synthesized vault insights into a structured 6-part domain plan.",
        },
        {
          id: "daily",
          reason: "Schedule the winning decisions into your daily action queue.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Sintesis Multi-AI & Arsip Keputusan",
      foundation:
        "Setiap model AI memiliki bias pelatihan, batas kebaruan data, dan blind spot berbeda. Membandingkan strategi domain dari beberapa model membantu memisahkan konsensus yang kuat dari kontradiksi dan risiko yang terlewat—layaknya meminta opini kedua sebelum menanam waktu dan biaya.",
      misconceptionMyth:
        "\"Kalau satu AI sudah menjawab dengan yakin dan rapi, berarti strateginya pasti benar dan lengkap.\"",
      misconceptionReality:
        "Model bahasa dirancang agar terdengar meyakinkan, bukan menjamin kepastian bisnis. Jawaban tunggal sering melewatkan hambatan regulasi, merek dagang, atau kompetisi SERP lokal yang berat.",
      whatItDoes:
        "Mengarsipkan jawaban berbagai AI per domain, merangkum kesepakatan, kontradiksi, serta blind spot, dan menyimpan percakapan lanjutan di brankas cloud terstruktur.",
      goal:
        "Mengubah potongan chat yang tersebar menjadi satu catatan keputusan rapi agar Anda tidak mengulang riset dari nol.",
      limitations: [
        "Kesepakatan 3 model sekalipun belum menggantikan bukti pasar nyata karena sumber data latihnya bisa serupa.",
        "Penyimpanan cloud memerlukan login dan akses yang sah; hindari mengarsipkan data rahasia yang tidak perlu.",
      ],
      homework: [
        "Simpan jawaban minimal 2–3 model berbeda sebelum membeli, mem-pivot, atau merombak domain besar.",
        "Uji ulang sintesis dengan batasan nyata (anggaran, negara target, kebijakan AdSense, hak merek).",
        "Rangkum hasil akhir menjadi 3 langkah nyata lalu masukkan ke Instruksi Harian atau Cetak Biru.",
      ],
      nextTools: [
        {
          id: "blueprint",
          reason: "Tuangkan sintesis terbaik menjadi cetak biru strategi 6 bagian.",
        },
        {
          id: "daily",
          reason: "Jadwalkan keputusan yang sudah matang ke antrean kerja harian.",
        },
      ],
    },
  },

  glossary: {
    id: "glossary",
    lenses: ["AdSense", "SEO", "Affiliate"],
    en: {
      headline: "Theory & Misconceptions: Metric Literacy (CPM, RPM, CPC & E-E-A-T)",
      foundation:
        "Bad publishing decisions almost always start with misread metrics—confusing Page RPM with ad-impression CPM, mistaking high CTR for high revenue, or treating E-E-A-T as a numeric score. Clear shared definitions allow you to diagnose whether a revenue drop came from fewer clicks, lower advertiser bids, ad viewability, or search-visibility loss.",
      misconceptionMyth:
        "\"CPM, RPM, and CPC all mean roughly the same thing—and E-E-A-T is a secret numerical score you can check in a tool.\"",
      misconceptionReality:
        "CPM measures what advertisers pay per 1,000 ad impressions; Page RPM measures your estimated total earnings per 1,000 pageviews; CPC measures value per click. E-E-A-T is a qualitative evaluator framework, not a direct numeric ranking factor.",
      whatItDoes:
        "Provides searchable plain-English definitions of core SEO, AdSense, Core Web Vitals, and AI-search concepts alongside an interactive CPM/RPM/CPC simulator.",
      goal:
        "Build sharp metric literacy so you interpret AdSense reports, SEO audits, and affiliate numbers accurately without chasing vanity KPIs.",
      limitations: [
        "Definitions simplify industry standards for fast day-to-day application; ad networks may name similar metrics slightly differently (e.g., eCPM vs Session RPM).",
        "The simulator illustrates algebraic relationships between traffic, CTR, and bids—not guaranteed advertiser auction outcomes.",
      ],
      homework: [
        "Re-read your latest AdSense report separating Page RPM, Impression RPM, Active View Viewability, and CTR.",
        "Adjust one variable at a time in the simulator to see whether session depth, viewability, or geography moves your revenue fastest.",
        "Bookmark unfamiliar terms encountered in Search Console or Core Web Vitals diagnostics.",
      ],
      nextTools: [
        {
          id: "dashboard",
          reason: "Apply real RPM and pageview targets inside the Content Advisors calculator.",
        },
        {
          id: "adsense",
          reason: "Run a layered monetization audit using these exact metrics.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Literasi Metrik (CPM, RPM, CPC & E-E-A-T)",
      foundation:
        "Keputusan blog yang keliru sering dimulai dari salah membaca metrik—mencampuradukkan Page RPM dengan CPM, atau mengira E-E-A-T adalah skor angka tunggal. Pemahaman definisi yang tepat membantu Anda mendiagnosis apakah pendapatan turun karena trafik, harga lelang iklan, viewability, atau CTR.",
      misconceptionMyth:
        "\"CPM, RPM, dan CPC hampir sama saja—dan E-E-A-T adalah angka rahasia yang bisa dicek langsung lewat alat SEO.\"",
      misconceptionReality:
        "CPM adalah biaya per 1.000 tayangan iklan; Page RPM adalah estimasi pendapatan per 1.000 kunjungan halaman; CPC adalah nilai per klik. E-E-A-T adalah kerangka evaluasi kualitas, bukan skor angka tunggal di algoritma.",
      whatItDoes:
        "Menyediakan definisi praktis istilah SEO, AdSense, Core Web Vitals, dan AI Search lengkap dengan simulator interaktif CPM/RPM/CPC.",
      goal:
        "Membangun literasi metrik agar Anda membaca laporan AdSense, audit SEO, dan afiliasi dengan tepat tanpa tertipu KPI semu.",
      limitations: [
        "Definisi diringkas agar mudah dipakai sehari-hari; jaringan iklan berbeda bisa memakai istilah sedikit berbeda (mis. eCPM vs Session RPM).",
        "Simulator menunjukkan hubungan matematis antar variabel, bukan jaminan harga lelang iklan di pasar nyata.",
      ],
      homework: [
        "Baca ulang laporan AdSense terakhir sambil memisahkan Page RPM, Impression RPM, Viewability, dan CTR.",
        "Ubah satu variabel per percobaan di simulator untuk melihat faktor pengungkit pendapatan terbesar.",
        "Catat istilah teknis yang masih asing saat memeriksa Search Console atau Core Web Vitals.",
      ],
      nextTools: [
        {
          id: "dashboard",
          reason: "Terapkan target RPM dan pageviews asli di kalkulator Content Advisors.",
        },
        {
          id: "adsense",
          reason: "Lakukan audit monetisasi berlapis berbekal metrik tersebut.",
        },
      ],
    },
  },

  docs: {
    id: "docs",
    lenses: ["Technical", "Strategy"],
    en: {
      headline: "Theory & Misconceptions: Operating Limits, Privacy & Architecture",
      foundation:
        "Reliable software workflows require transparency about how data flows, where state is stored, and what fails under real network or API constraints. Keeping API secrets on the server, isolating client-side portfolio data safely, and failing softly on third-party timeouts prevent silent data corruption and misleading synthetic metrics.",
      misconceptionMyth:
        "\"Automated SEO dashboards always return exact real-time truth—even when APIs hit rate limits or sites block bots.\"",
      misconceptionReality:
        "Every external check faces real-world boundaries: CORS restrictions, WAF blocks, API quotas, and sampling windows. Honest tooling surfaces explicit error states and manual overrides rather than guessing fake numbers.",
      whatItDoes:
        "Documents every module's scope, browser storage vs server proxy boundaries, tiered SERP verification rules, and full-stack deployment trade-offs.",
      goal:
        "Give publishers and developers clear visibility into how to trust, back up, extend, and safely deploy the workbench.",
      limitations: [
        "Cloud deployment specs and third-party API quotas evolve over time—always verify current platform limits before scaling.",
        "Browser localStorage is device-specific and cleared if users reset browser data; export backups regularly.",
      ],
      homework: [
        "Verify your environment keys remain strictly server-side if you deploy your own instance.",
        "Export CSV/JSON backups of your domain inventory and article portfolio on a regular schedule.",
        "Keep manual override verification handy whenever a target host returns strict firewall/WAF blocks.",
      ],
      nextTools: [
        {
          id: "quiz",
          reason: "Pick the exact module for your current publishing bottleneck.",
        },
        {
          id: "dashboard",
          reason: "Return to Content Advisors and track your active portfolio.",
        },
      ],
    },
    idLang: {
      headline: "Landasan Teori & Miskonsepsi: Batas Operasional, Privasi & Arsitektur",
      foundation:
        "Alur kerja perangkat lunak yang andal menuntut transparansi tentang aliran data, tempat penyimpanan, serta kondisi gagal di dunia nyata. Menyimpan kunci API di server, memisahkan data lokal pengguna, dan menangani error secara fail-soft mencegah angka palsu maupun kehilangan data diam-diam.",
      misconceptionMyth:
        "\"Dashboard SEO otomatis selalu menampilkan kebenaran mutlak meski kuota API habis atau situs memblokir bot.\"",
      misconceptionReality:
        "Setiap pengecekan eksternal memiliki batas teknis: kebijakan CORS, firewall WAF, kuota API, dan batas sampling. Alat yang jujur akan menampilkan error eksplisit dan opsi manual, bukan mengarang angka.",
      whatItDoes:
        "Mendokumentasikan cakupan tiap modul, batas localStorage vs proxy server, mekanisme SERP bertingkat, serta perbandingan platform deploy.",
      goal:
        "Memberi kejelasan bagi publisher maupun developer mengenai cara memakai, mencadangkan, dan men-deploy workbench secara aman.",
      limitations: [
        "Batasan kuota API dan ketentuan platform cloud dapat berubah sewaktu-waktu; periksa dokumentasi terbaru sebelum skala besar.",
        "Data di localStorage bersifat lokal per perangkat dan akan terhapus bila cache browser dibersihkan tanpa cadangan.",
      ],
      homework: [
        "Pastikan seluruh kunci API selalu disimpan di sisi server bila Anda men-deploy instance sendiri.",
        "Lakukan ekspor cadangan CSV/JSON secara rutin untuk daftar domain dan portofolio artikel.",
        "Gunakan verifikasi manual bila server domain tujuan memblokir audit otomatis dengan WAF.",
      ],
      nextTools: [
        {
          id: "quiz",
          reason: "Pilih modul paling pas untuk hambatan blog Anda saat ini.",
        },
        {
          id: "dashboard",
          reason: "Kembali ke Content Advisors untuk memantau portofolio aktif Anda.",
        },
      ],
    },
  },
  howto: {
    id: "howto",
    lenses: ["Workflow", "Governance", "SEO"],
    en: {
      headline: "How To Use FIGXO Safely & Set Realistic Expectations",
      foundation:
        "Every tool in FIGXO has a deliberate boundary: local calculators run instantaneously in your browser, live probes query RDAP/DNS-over-HTTPS/RSS endpoints, and strategic labs call Gemini with web search grounding. Knowing which tool answers what—and where external limits begin—keeps your workflow fast and prevents blind reliance on estimates.",
      misconceptionMyth:
        "\"One AI audit or SEO tool can replace Search Console, live revenue dashboards, and first-hand editorial judgment.\"",
      misconceptionReality:
        "FIGXO accelerates diagnosis, structuring, and prioritization, while real business truth still comes from verified GSC/GA4/AdSense numbers, domain registrars, and your original field proof.",
      whatItDoes:
        "Compiles step-by-step usage guides, real case examples, transparent can-do vs cannot-do checklists, and direct deep-links to all 16 pages and their sub-tabs.",
      goal:
        "Help publishers pick the right feature in seconds, run it properly the first time, and understand exact runtime limitations before acting.",
      limitations: [
        "All guides reflect the current FIGXO feature set; external services (Google Trends, RDAP, WAF-protected sites) may throttle or block requests independently.",
        "Only Domain AI Vault syncs across devices via Google login + Firestore; the other 15 modules store user state in browser localStorage.",
      ],
      homework: [
        "Bookmark one of the 3 quick workflows above that matches your weekly publishing routine.",
        "Export CSV backups from Content Advisors and Domain Stock before clearing browser data.",
      ],
      nextTools: [
        {
          id: "quiz",
          reason: "Still unsure where to start? Take the 3-question Tool Picker Quiz.",
        },
        {
          id: "docs",
          reason: "Review architecture details, storage boundaries, and deployment steps.",
        },
      ],
    },
    idLang: {
      headline: "Cara Pakai FIGXO Secara Aman & Ekspektasi yang Realistis",
      foundation:
        "Setiap modul di FIGXO memiliki batas peran yang jelas: kalkulator lokal berjalan instan di browser, audit teknis menarik data live RDAP/Cloudflare DoH/RSS, dan lab strategis memakai Gemini dengan riset web grounding. Memahami apa yang bisa dan tidak bisa dilakukan tiap fitur membuat alur kerja cepat dan akurat.",
      misconceptionMyth:
        "\"Satu audit AI atau tool SEO bisa menggantikan Google Search Console, dashboard AdSense asli, dan riset lapangan manusia.\"",
      misconceptionReality:
        "FIGXO mempercepat diagnosis, penstrukturan, dan penentuan prioritas, tetapi kebenaran bisnis tetap berasal dari data asli GSC/GA4/AdSense, registrar domain, serta bukti lapangan orisinal Anda.",
      whatItDoes:
        "Merangkum panduan langkah demi langkah, contoh kasus nyata, daftar transparan bisa vs tidak bisa, serta link langsung ke semua 16 halaman beserta sub-tab-nya.",
      goal:
        "Membantu Anda memilih fitur yang tepat dalam hitungan detik, menggunakannya dengan benar, dan memahami batas teknisnya sebelum mengambil keputusan.",
      limitations: [
        "Panduan mencerminkan fitur FIGXO saat ini; layanan eksternal (Google Trends, RDAP, atau server ber-WAF) dapat membatasi akses sewaktu-waktu.",
        "Hanya Domain AI Vault yang tersinkron lintas perangkat lewat login Google + Firestore; 15 halaman lain menyimpan data di localStorage browser.",
      ],
      homework: [
        "Ikuti salah satu dari 3 alur kerja cepat di atas sesuai rutinitas mingguan blog/domain Anda.",
        "Ekspor cadangan CSV dari Content Advisors dan Stok Domain secara rutin sebelum membersihkan data browser.",
      ],
      nextTools: [
        {
          id: "quiz",
          reason: "Masih ragu mulai dari mana? Coba Quiz Pilih Tool 3 pertanyaan.",
        },
        {
          id: "docs",
          reason: "Tinjau detail arsitektur, batas penyimpanan, dan panduan deploy.",
        },
      ],
    },
  },
  about: {
    id: "about",
    lenses: ["E-E-A-T", "Trust"],
    en: {
      headline: "About FIGXO & Founder Credentials",
      foundation: "Transparent authorship and real-world engineering credentials establish E-E-A-T trust for readers, partners, and ad networks.",
      misconceptionMyth: "\"Anonymous tool websites perform just as well as transparent publisher brands.\"",
      misconceptionReality: "Clear operator identity, real experience, and verifiable contact details materially strengthen editorial credibility.",
      whatItDoes: "Introduces FIGXO's mission and founder Andreas Roy Wikan.",
      goal: "Provide clear transparency into who builds and maintains FIGXO.",
      limitations: ["Personal contact channels are intentionally kept private; use figxo.com@gmail.com for inquiries."],
      homework: ["Reach out via the Contact page for editorial feedback or collaboration."],
      nextTools: [{ id: "contact", reason: "Send product feedback or collaboration requests." }],
    },
    idLang: {
      headline: "Tentang FIGXO & Profil Pendiri",
      foundation: "Identitas pengelola yang transparan dan rekam jejak nyata memperkuat kepercayaan E-E-A-T bagi pembaca maupun jaringan iklan.",
      misconceptionMyth: "\"Situs alat anonim sama dipercayanya dengan situs yang mencantumkan profil pengelola nyata.\"",
      misconceptionReality: "Identitas operator yang jelas, pengalaman asli, dan email kontak aktif meningkatkan kredibilitas editorial.",
      whatItDoes: "Memperkenalkan misi FIGXO serta profil pendirinya, Andreas Roy Wikan.",
      goal: "Memberikan transparansi penuh tentang siapa yang membangun dan merawat FIGXO.",
      limitations: ["Kontak pribadi tidak dipublikasikan; gunakan figxo.com@gmail.com untuk komunikasi resmi."],
      homework: ["Hubungi halaman Kontak bila memiliki masukan fitur atau tawaran kerjasama."],
      nextTools: [{ id: "contact", reason: "Kirim masukan fitur atau tawaran kolaborasi." }],
    },
  },
  contact: {
    id: "contact",
    lenses: ["Trust", "Support"],
    en: {
      headline: "Direct Contact Channels",
      foundation: "Accessible contact information helps users resolve issues quickly and fulfills essential publisher transparency standards.",
      misconceptionMyth: "\"A hidden contact email reduces spam without hurting trust.\"",
      misconceptionReality: "Advertisers and readers expect a clear, working public email address on every legitimate publication.",
      whatItDoes: "Displays FIGXO's public email and a mailto message composer.",
      goal: "Make reaching the FIGXO maintainer effortless.",
      limitations: ["Form opens your local email client instead of storing messages on a server database."],
      homework: ["Include the relevant URL or screenshot when reporting a bug."],
      nextTools: [{ id: "howto", reason: "Browse usage steps and known limitations first." }],
    },
    idLang: {
      headline: "Saluran Kontak Resmi",
      foundation: "Informasi kontak yang mudah diakses membantu menyelesaikan kendala lebih cepat sekaligus memenuhi standar transparansi publisher.",
      misconceptionMyth: "\"Menyembunyikan alamat email kontak aman tanpa mengurangi kepercayaan.\"",
      misconceptionReality: "Pembaca dan jaringan iklan mengharapkan alamat email publik aktif pada setiap situs profesional.",
      whatItDoes: "Menampilkan email publik FIGXO dan penyusun pesan cepat via aplikasi email.",
      goal: "Memudahkan komunikasi langsung dengan pengelola FIGXO.",
      limitations: ["Formulir membuka aplikasi email perangkat Anda (tidak menyimpan pesan di server)."],
      homework: ["Sertakan URL atau deskripsi halaman bila melaporkan kendala."],
      nextTools: [{ id: "howto", reason: "Cek panduan langkah pakai dan batasan fitur terlebih dahulu." }],
    },
  },
  privacy: {
    id: "privacy",
    lenses: ["Privacy", "Compliance"],
    en: {
      headline: "Privacy & Cookie Disclosures",
      foundation: "Publishing accurate disclosures covering cookies, analytics, ad networks, and cloud auth builds user trust and supports AdSense compliance.",
      misconceptionMyth: "\"Generic template privacy policies cover every modern tool site.\"",
      misconceptionReality: "Policies must accurately name the real services in use—here: localStorage, optional Firebase Auth/Firestore, GA4, and AdSense.",
      whatItDoes: "Explains data collection, cookies, opt-out options, and contact rights.",
      goal: "Ensure transparent data handling for every visitor.",
      limitations: ["Third-party ad and analytics platforms govern their own privacy terms."],
      homework: ["Review your Google Ad Settings anytime to customize personalized advertising."],
      nextTools: [{ id: "disclaimer", reason: "Review liability limits and governing law." }],
    },
    idLang: {
      headline: "Transparansi Privasi & Cookie",
      foundation: "Pengungkapan yang akurat mengenai cookie, analitik, jaringan iklan, dan login cloud menjaga kepercayaan pengguna serta kepatuhan AdSense.",
      misconceptionMyth: "\"Template kebijakan privasi umum sudah cukup untuk semua jenis situs.\"",
      misconceptionReality: "Kebijakan privasi harus menyebut layanan nyata yang dipakai: localStorage, Firebase Auth/Firestore opsional, GA4, dan AdSense.",
      whatItDoes: "Menjelaskan pengumpulan data, penggunaan cookie, opsi opt-out, dan hak pengguna.",
      goal: "Menjamin transparansi pengelolaan data bagi setiap pengunjung.",
      limitations: ["Layanan pihak ketiga memiliki kebijakan privasi masing-masing."],
      homework: ["Atur preferensi iklan pribadi kapan saja melalui Google Ad Settings."],
      nextTools: [{ id: "disclaimer", reason: "Tinjau batasan tanggung jawab dan hukum yang berlaku." }],
    },
  },
  terms: {
    id: "terms",
    lenses: ["Compliance", "Governance"],
    en: {
      headline: "Terms of Service",
      foundation: "Clear Terms of Service define acceptable use, fair API usage, intellectual property boundaries, and liability limits for everyone using the platform.",
      misconceptionMyth: "\"Free web tools don't need dedicated Terms of Service.\"",
      misconceptionReality: "Advertisers, API providers, and users expect separate, easy-to-find Terms governing fair usage and service availability.",
      whatItDoes: "Outlines rules for using FIGXO's calculators, AI endpoints, and optional cloud vault features.",
      goal: "Maintain fair, lawful, and transparent access for all visitors.",
      limitations: ["FIGXO reserves the right to rate-limit abusive traffic and update these terms as the platform evolves."],
      homework: ["Pair these Terms with the Privacy Policy and Disclaimer for full legal context."],
      nextTools: [
        { id: "privacy", reason: "Review cookie and data handling disclosures." },
        { id: "disclaimer", reason: "Check estimate limitations and third-party trademark notices." },
      ],
    },
    idLang: {
      headline: "Ketentuan Layanan (Terms of Service)",
      foundation: "Ketentuan Layanan yang jelas menetapkan aturan penggunaan wajar, batas kuota API, hak kekayaan intelektual, dan batasan tanggung jawab bagi seluruh pengguna.",
      misconceptionMyth: "\"Situs alat gratis tidak memerlukan halaman Terms of Service terpisah.\"",
      misconceptionReality: "Mitra iklan, penyedia API, dan pengguna mengharapkan halaman Ketentuan Layanan yang terpisah dan mudah ditemukan.",
      whatItDoes: "Merinci aturan penggunaan kalkulator, endpoint AI, dan fitur cloud opsional di FIGXO.",
      goal: "Menjaga akses layanan tetap adil, aman, dan transparan bagi semua pengunjung.",
      limitations: ["FIGXO berhak membatasi trafik tidak wajar dan memperbarui ketentuan seiring perkembangan layanan."],
      homework: ["Baca bersama Kebijakan Privasi dan Disclaimer untuk konteks hukum lengkap."],
      nextTools: [
        { id: "privacy", reason: "Tinjau pengelolaan cookie dan data Anda." },
        { id: "disclaimer", reason: "Cek batasan estimasi dan pemberitahuan merek dagang." },
      ],
    },
  },
  disclaimer: {
    id: "disclaimer",
    lenses: ["Compliance", "Governance"],
    en: {
      headline: "Service Boundaries & Legal Disclaimer",
      foundation: "Clear disclaimers clarify that SEO simulations, AI analyses, and third-party probes are decision aids—not professional guarantees.",
      misconceptionMyth: "\"Automated RPM projections guarantee actual ad payouts.\"",
      misconceptionReality: "Ad earnings depend on live market auctions, audience geography, seasonality, and publisher policy compliance.",
      whatItDoes: "States estimate boundaries, trademark ownership, and Indonesian governing law.",
      goal: "Align user expectations honestly across every tool in FIGXO.",
      limitations: ["FIGXO is independent and not endorsed by Google LLC."],
      homework: ["Cross-check major business or renewal decisions against official GSC/AdSense/registrar records."],
      nextTools: [
        { id: "terms", reason: "Read the standalone Terms of Service." },
        { id: "privacy", reason: "Inspect how cookies and data are handled." },
      ],
    },
    idLang: {
      headline: "Batas Layanan & Penafian Hukum",
      foundation: "Penafian yang jelas menegaskan bahwa simulasi SEO, analisis AI, dan pengecekan eksternal merupakan alat bantu keputusan, bukan jaminan hasil.",
      misconceptionMyth: "\"Proyeksi RPM otomatis menjamin nominal pencairan iklan.\"",
      misconceptionReality: "Pendapatan iklan bergantung pada lelang pasar live, geografi audiens, musim, dan kepatuhan kebijakan publisher.",
      whatItDoes: "Menetapkan batasan estimasi, kepemilikan merek dagang, dan yurisdiksi hukum Indonesia.",
      goal: "Menyelaraskan ekspektasi pengguna secara jujur di seluruh alat FIGXO.",
      limitations: ["FIGXO bersifat independen dan tidak berafiliasi langsung dengan Google LLC."],
      homework: ["Verifikasi keputusan bisnis atau perpanjangan domain dengan data resmi GSC/AdSense/registrar."],
      nextTools: [
        { id: "terms", reason: "Baca halaman Ketentuan Layanan terpisah." },
        { id: "privacy", reason: "Lihat bagaimana cookie dan data Anda dikelola." },
      ],
    },
  },
  methodology: {
    id: "methodology",
    lenses: ["E-E-A-T", "Transparency"],
    en: {
      headline: "Methodology, Editorial Policy & Changelog",
      foundation: "Publishing exact formulas, risk heuristics, and release history lets users verify how every figure in FIGXO is computed rather than trusting black-box numbers.",
      misconceptionMyth: "\"SEO calculators have to hide their scoring logic.\"",
      misconceptionReality: "Transparent formulas and honest limits build stronger trust with both readers and ad partners.",
      whatItDoes: "Documents RPM/revenue math, zero-click risk rules, editorial standards, and chronological tool updates.",
      goal: "Give publishers clear accountability behind every calculator and AI workflow.",
      limitations: ["Heuristic checks are preliminary screens and do not replace live Google Search Console or AdSense data."],
      homework: ["Re-check updated changelog notes after major tool or compliance releases."],
      nextTools: [
        { id: "about", reason: "Review the founder profile and editorial principles." },
        { id: "howto", reason: "See step-by-step usage examples for every tool." },
      ],
    },
    idLang: {
      headline: "Metodologi, Kebijakan Editorial & Changelog",
      foundation: "Mempublikasikan rumus pasti, heuristik risiko, dan riwayat pembaruan memungkinkan pengguna memverifikasi cara kerja setiap angka di FIGXO secara terbuka.",
      misconceptionMyth: "\"Kalkulator SEO harus menyembunyikan cara perhitungannya.\"",
      misconceptionReality: "Rumus yang transparan dan batasan yang jujur membangun kepercayaan lebih kuat bagi pembaca maupun mitra iklan.",
      whatItDoes: "Mendokumentasikan rumus RPM/pendapatan, aturan deteksi risiko zero-click, standar editorial, dan catatan pembaruan tool.",
      goal: "Menjaga akuntabilitas yang jelas di balik setiap kalkulator dan alur kerja AI.",
      limitations: ["Skor heuristik adalah saringan awal dan tidak menggantikan data resmi Google Search Console atau AdSense."],
      homework: ["Tinjau catatan changelog setiap kali ada pembaruan fitur atau kepatuhan baru."],
      nextTools: [
        { id: "about", reason: "Lihat profil pendiri dan prinsip editorial." },
        { id: "howto", reason: "Pelajari panduan penggunaan langkah demi langkah." },
      ],
    },
  },
};
