import type { SeoModuleId } from "../seo/pageMeta";

export type HowToCategory =
  | "content"
  | "trends"
  | "domain"
  | "reference";

export type HowToAccessMode = "no-login" | "google-login";

export type HowToEngineType =
  | "local"
  | "gemini"
  | "live-data"
  | "hybrid";

export interface LocalizedText {
  id: string;
  en: string;
}

export interface HowToFeatureLink {
  label: LocalizedText;
  description: LocalizedText;
  moduleId: SeoModuleId;
  subId?: string;
}

export interface HowToPageGuide {
  id: string;
  step: string;
  moduleId: SeoModuleId;
  path: string;
  category: HowToCategory;
  access: HowToAccessMode;
  engine: HowToEngineType;
  name: LocalizedText;
  summary: LocalizedText;
  whenToUse: LocalizedText;
  howToSteps: {
    id: string[];
    en: string[];
  };
  exampleCase: {
    scenario: LocalizedText;
    input: LocalizedText;
    result: LocalizedText;
  };
  canDo: {
    id: string[];
    en: string[];
  };
  cannotDo: {
    id: string[];
    en: string[];
  };
  features: HowToFeatureLink[];
}

export const HOW_TO_GUIDES: HowToPageGuide[] = [
  {
    id: "dashboard",
    step: "01",
    moduleId: "dashboard",
    path: "/",
    category: "content",
    access: "no-login",
    engine: "local",
    name: {
      id: "Content Advisors (Kalkulator & Portofolio)",
      en: "Content Advisors (Calculator & Portfolio)",
    },
    summary: {
      id: "Menghitung kebutuhan pageviews & jumlah artikel untuk target pendapatan AdSense, sekaligus mencatat portofolio artikel blog Anda.",
      en: "Models required pageviews and article count for your AdSense income target while tracking your blog article portfolio.",
    },
    whenToUse: {
      id: "Saat merencanakan target penghasilan bulanan atau ingin melihat artikel mana yang trafiknya paling sepi dan berisiko tergeser AI Overview.",
      en: "When setting monthly revenue targets or spotting underperforming articles vulnerable to AI Overviews.",
    },
    howToSteps: {
      id: [
        "Masukkan target penghasilan bulanan (Rp atau USD) dan asumsi rata-rata Page RPM niche Anda.",
        "Baca proyeksi kebutuhan total tayangan bulanan, tayangan harian, dan jumlah artikel yang dibutuhkan.",
        "Tambahkan artikel Anda ke tabel Portofolio Artikel (judul, URL, niche, trafik/bulan, RPM).",
        "Gunakan tombol aksi di setiap baris untuk langsung melompat ke Bedah Traffic, Detektor Risiko AI, atau Studio Brief.",
        "Ekspor portofolio ke CSV secara berkala sebagai cadangan.",
      ],
      en: [
        "Enter your monthly income target (USD or IDR) and assumed niche Page RPM.",
        "Review projected monthly/daily pageviews and required article volume.",
        "Add your articles to the Portfolio table (title, URL, niche, monthly views, RPM).",
        "Use row action buttons to jump straight to Traffic Rescue, AI Risk Guard, or Content Brief Studio.",
        "Export your portfolio to CSV regularly as a backup.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Blogger keuangan ingin penghasilan Rp 5.000.000/bulan dari AdSense dengan RPM rata-rata Rp 25.000.",
        en: "A finance blogger targets $300/month in AdSense with an average $3.00 Page RPM.",
      },
      input: {
        id: "Target: Rp 5.000.000/bln, RPM: Rp 25.000, lalu memasukkan 10 artikel lama yang rata-rata hanya mendapat 15–40 pembaca/bulan.",
        en: "Target: $300/mo, RPM: $3.00, plus 10 older articles averaging 15–40 monthly views.",
      },
      result: {
        id: "Mengetahui butuh 200.000 pageviews/bulan dan melihat daftar prioritas artikel yang paling mendesak untuk diperbaiki lewat Bedah Traffic.",
        en: "Shows 100,000 monthly pageviews are required and highlights which articles should go into Traffic Rescue first.",
      },
    },
    canDo: {
      id: [
        "Menghitung simulasi kebutuhan trafik, artikel, dan target harian berdasarkan asumsi RPM Anda.",
        "Menyimpan daftar artikel secara lokal di browser dan mengekspornya ke file CSV.",
        "Memberi penanda peringatan heuristik lokal untuk artikel bertrafik rendah atau rawan diringkas AI.",
        "Meneruskan artikel langsung ke Bedah Traffic, Detektor Risiko AI, atau Studio Brief.",
      ],
      en: [
        "Simulates required traffic, articles, and daily pacing from your RPM assumptions.",
        "Stores your article portfolio locally in the browser and exports CSV backups.",
        "Flags low-view and potentially AI-vulnerable articles with local heuristic badges.",
        "Passes any article directly into Traffic Rescue, AI Risk Guard, or Brief Studio.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menarik angka penghasilan, tayangan, atau klik secara otomatis dari akun Google AdSense/GA4/GSC Anda.",
        "Tidak menyinkronkan data antar perangkat (tersimpan di localStorage browser perangkat itu saja).",
        "Tidak memprediksi fluktuasi RPM musiman (seperti lonjakan Q4 atau penurunan Q1) secara pasti.",
        "Badge risiko AI di tabel adalah heuristik lokal, bukan pengecekan langsung AI Overview di Google.",
      ],
      en: [
        "Does not pull live revenue, views, or clicks from your Google AdSense, GA4, or GSC accounts.",
        "Does not sync across devices (stored in browser localStorage only).",
        "Cannot guarantee seasonal RPM shifts (such as Q4 spikes or Q1 dips).",
        "Risk badges are local heuristics, not live Google AI Overview inspections.",
      ],
    },
    features: [
      {
        label: { id: "Kalkulator Target & Portofolio", en: "Target Calculator & Portfolio" },
        description: {
          id: "Simulasi pendapatan bulanan dan tabel inventaris artikel dengan tombol ekspor CSV.",
          en: "Monthly income modeling and article inventory table with CSV export.",
        },
        moduleId: "dashboard",
      },
    ],
  },
  {
    id: "quiz",
    step: "02",
    moduleId: "quiz",
    path: "/tool-picker-quiz",
    category: "reference",
    access: "no-login",
    engine: "local",
    name: {
      id: "Quiz Pilih Tool",
      en: "Tool Picker Quiz",
    },
    summary: {
      id: "Panduan interaktif 3 pertanyaan untuk langsung menemukan halaman FIGXO paling tepat sesuai masalah hari ini.",
      en: "Interactive 3-question selector that routes you straight to the right FIGXO tool for today's goal.",
    },
    whenToUse: {
      id: "Saat baru pertama kali membuka FIGXO atau bingung memilih antara 16 halaman yang tersedia.",
      en: "When exploring FIGXO for the first time or unsure which of the 16 modules fits your bottleneck.",
    },
    howToSteps: {
      id: [
        "Pilih jalur utama pekerjaan Anda (Artikel, Ideator Micro-Tool, Domain, Monetisasi, atau Struktur/Kamus).",
        "Jawab 3 pertanyaan singkat sesuai kondisi blog atau domain saat ini.",
        "Klik tombol shortcut menuju tool utama yang direkomendasikan beserta urutan langkah lanjutannya.",
      ],
      en: [
        "Pick your main focus track (Articles, Micro-Tool Ideator, Domains, Monetization, or Structure/Glossary).",
        "Answer 3 brief questions describing your current situation.",
        "Click the direct shortcut to launch the recommended tool and follow-up step.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Pemilik blog bingung apakah harus memakai Detektor Risiko AI atau Bedah Traffic.",
        en: "A publisher isn't sure whether to open AI Risk Guard or Traffic Rescue.",
      },
      input: {
        id: "Jalur: Artikel → Status: Belum ditulis → Kekhawatiran: Takut dimakan AI Overview.",
        en: "Track: Articles → Status: Not written yet → Concern: Losing clicks to AI Overview.",
      },
      result: {
        id: "Diarahkan langsung ke Detektor Risiko AI sebelum membuang waktu menulis artikel tersebut.",
        en: "Routes straight to AI Risk Guard so you test viability before drafting.",
      },
    },
    canDo: {
      id: [
        "Bekerja 100% instan di browser tanpa kuota AI.",
        "Memberikan rekomendasi tool utama, alasan pemilihan, dan shortcut satu klik.",
        "Menyediakan tombol salin prompt untuk diskusi eksternal bila diperlukan.",
      ],
      en: [
        "Runs 100% instantly in the browser without consuming AI quota.",
        "Recommends the best primary tool with rationale and one-click shortcuts.",
        "Provides copyable prompts if you want external discussion.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menganalisis data blog, URL, atau domain Anda secara otomatis di belakang layar.",
        "Tidak menggantikan pengecekan metrik nyata di GSC/GA4/AdSense.",
      ],
      en: [
        "Does not inspect your live blog URLs, traffic, or domains automatically.",
        "Does not replace checking real GSC, GA4, or AdSense metrics.",
      ],
    },
    features: [
      {
        label: { id: "Buka Quiz Skenario 3 Langkah", en: "Open 3-Step Scenario Quiz" },
        description: {
          id: "Temukan modul utama dan urutan kerja paling efisien.",
          en: "Find your primary module and optimal next action.",
        },
        moduleId: "quiz",
      },
    ],
  },
  {
    id: "aiguard",
    step: "03",
    moduleId: "aiguard",
    path: "/ai-replacement-guard",
    category: "content",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Detektor Risiko AI (AI Risk Guard)",
      en: "AI Risk Guard",
    },
    summary: {
      id: "Uji judul rencana artikel dan keyword sebelum ditulis untuk mengukur risiko tergantikan ringkasan AI Search / AI Overview.",
      en: "Stress-test planned article titles and keywords before writing to gauge AI Search / AI Overview replacement risk.",
    },
    whenToUse: {
      id: "Sebelum mulai menulis artikel baru atau ketika meragukan apakah topik definisi/tutorial umum masih layak dikerjakan.",
      en: "Before drafting any new post or when questioning whether a topic is already swallowed by AI summaries.",
    },
    howToSteps: {
      id: [
        "Isi Judul Rencana dan/atau Kata Kunci Target, lalu pilih Niche dan Bahasa.",
        "Centang Aset Unik yang benar-benar Anda miliki (foto asli, tabel data lapangan, kalkulator, studi kasus).",
        "Opsional: tempel draf atau outline singkat untuk analisis lebih tajam.",
        "Jalankan analisis untuk mendapatkan level bahaya, simulasi ringkasan AI, alasan Lanjut/Hentikan, serta 3 judul pivot anti-AI.",
        "Jika layak atau perlu pivot, klik tombol lanjutkan ke Arsitek Brief atau Generator Micro-Tool.",
      ],
      en: [
        "Enter your planned title and/or target keyword, plus niche and language.",
        "Check the unique assets you genuinely own (original photos, field data, calculator, case study).",
        "Optionally paste an outline or draft snippet for sharper evaluation.",
        "Run the check to get alert level, simulated AI summary, stop/go reasons, and 3 anti-AI pivot angles.",
        "Send approved or pivoted topics straight to Content Brief Studio or Micro-Tool Generator.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Berencana menulis artikel 'Apa Itu Pengertian SEO On-Page?'.",
        en: "Planning a post titled 'What Is On-Page SEO?'.",
      },
      input: {
        id: "Keyword: 'pengertian seo on page', Aset Unik: kosong (hanya teks standar).",
        en: "Keyword: 'what is on-page seo', Unique Assets: none (text only).",
      },
      result: {
        id: "BAHAYA TINGGI — Hentikan & Ganti Konsep, lengkap dengan simulasi paragraf AI Overview serta 3 sudut pivot seperti studi kasus audit teknis nyata.",
        en: "HIGH RISK — Kill & Pivot verdict, plus a simulated AI summary and 3 pivot angles built around real audit proofs.",
      },
    },
    canDo: {
      id: [
        "Menyimulasikan bagaimana AI Search kemungkinan merangkum topik Anda di atas hasil pencarian.",
        "Memberi keputusan tegas (Hentikan, Lanjut dengan Syarat, atau Layak) beserta syarat wajib dan 3 ide pivot.",
        "Menyertakan referensi hasil penelusuran web Google Search Grounding.",
        "Menyediakan fallback salin prompt ke ChatGPT/Claude jika kuota Gemini sedang sibuk.",
      ],
      en: [
        "Simulates how AI Search would likely summarize your target query above organic results.",
        "Issues a clear verdict (Stop, Proceed with Conditions, or Go) plus 3 pivot titles.",
        "Grounds analysis with live Google Search references.",
        "Offers copy-to-ChatGPT/Claude fallback prompts when Gemini quota is busy.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak dapat mengecek tampilan live Google AI Overview per perangkat/lokasi dengan tangkapan layar asli.",
        "Skor persentase penggantian adalah estimasi kualitatif berbasis riset SERP, bukan metrik resmi Google.",
        "Tidak bisa memverifikasi apakah Anda benar-benar memiliki aset unik yang dicentang.",
      ],
      en: [
        "Cannot capture live Google AI Overview screenshots for specific devices or locations.",
        "Replacement probability is a qualitative SERP-grounded estimate, not an official Google metric.",
        "Cannot verify whether you actually possess the unique assets you check off.",
      ],
    },
    features: [
      {
        label: { id: "Uji Risiko Pra-Tulis", en: "Run Pre-Write AI Risk Check" },
        description: {
          id: "Cek simulasi AI Search Resume, keputusan Stop/Go, dan 3 judul pivot.",
          en: "Check simulated AI summary, Stop/Go verdict, and 3 pivot angles.",
        },
        moduleId: "aiguard",
      },
    ],
  },
  {
    id: "rescue",
    step: "04",
    moduleId: "rescue",
    path: "/traffic-rescue",
    category: "content",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Bedah Traffic (Traffic Rescue)",
      en: "Traffic Rescue Lab",
    },
    summary: {
      id: "Mendiagnosis artikel yang sudah terbit tetapi sepi pembaca, lalu menyusun rencana upgrade Information Gain dan monetisasi.",
      en: "Diagnoses published low-traffic posts against live SERPs and produces Information Gain and monetization upgrades.",
    },
    whenToUse: {
      id: "Saat artikel lama mentok di 10–50 views/bulan, tergeser kompetitor, atau mengalami penurunan klik setelah pembaruan AI Overview.",
      en: "When existing articles stall at 10–50 views/month or drop after AI Overview rollouts.",
    },
    howToSteps: {
      id: [
        "Pilih artikel dari daftar portofolio Anda atau ketik judul & URL artikel secara manual.",
        "Tambahkan cuplikan isi/outline artikel (opsional tetapi sangat membantu jika situs memblokir crawler).",
        "Klik jalankan audit untuk melihat risiko zero-click, akar masalah, rekomendasi judul anti-AI, dan upgrade Information Gain.",
        "Simpan hasil audit ke portofolio atau langsung kirim topik ke Arsitek Brief untuk revisi menyeluruh.",
      ],
      en: [
        "Select a saved portfolio post or enter its title and URL manually.",
        "Paste an excerpt or outline (optional, helpful if your host blocks automated fetching).",
        "Run the audit to inspect zero-click risk, root causes, anti-AI title ideas, and Information Gain upgrades.",
        "Save the audit back to your portfolio or push the topic into Content Brief Studio.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Artikel 'Cara Daftar Rekening Online' hanya mendapat 20 pembaca/bulan.",
        en: "An article 'How to Open a Digital Bank Account' gets only 20 visits/month.",
      },
      input: {
        id: "URL artikel + traffic saat ini: 20/bln + cuplikan 3 paragraf pembuka.",
        en: "Article URL + current traffic: 20/mo + first 3 paragraphs pasted.",
      },
      result: {
        id: "Diagnosis risiko zero-click tinggi, 3 saran judul berbasis pengalaman gagal/biaya tersembunyi, saran tabel perbandingan biaya, dan checklist eksekusi.",
        en: "Flags high zero-click risk, suggests 3 experience-led titles, fee comparison tables, and an actionable revision checklist.",
      },
    },
    canDo: {
      id: [
        "Menggunakan Google Search Grounding dan pembacaan konteks URL (`url_context`) bila URL publik valid diberikan.",
        "Menghasilkan akar masalah berprioritas (Kritis/Tinggi/Sedang), judul baru anti-AI, upgrade Information Gain, dan tips penempatan iklan.",
        "Menyimpan riwayat audit langsung ke item portofolio lokal Anda.",
      ],
      en: [
        "Uses Google Search Grounding plus URL context reading when a valid public URL is provided.",
        "Generates prioritized root causes, anti-AI titles, Information Gain upgrades, and ad placement tips.",
        "Saves audit snapshots directly onto your local portfolio item.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak bisa membaca halaman di balik login, paywall, atau yang memblokir bot dengan WAF/Cloudflare ketat.",
        "Angka 'projectedViews90Days' dan 'projectedRpmBoostPercent' adalah proyeksi ilustratif, bukan jaminan trafik.",
        "Tidak otomatis mengubah atau mempublikasikan ulang artikel di WordPress/Blogger Anda.",
      ],
      en: [
        "Cannot fetch pages behind logins, paywalls, or strict WAF/bot-protection walls.",
        "90-day view and RPM boost projections are illustrative estimates, not guarantees.",
        "Does not edit or republish posts directly inside WordPress or Blogger.",
      ],
    },
    features: [
      {
        label: { id: "Audit Artikel Sepi", en: "Audit Underperforming Post" },
        description: {
          id: "Diagnosis SERP live, judul baru, dan checklist upgrade Information Gain.",
          en: "Live SERP diagnosis, title rewrites, and Information Gain checklist.",
        },
        moduleId: "rescue",
      },
    ],
  },
  {
    id: "gtrends",
    step: "05",
    moduleId: "gtrends",
    path: "/google-trends-validator",
    category: "trends",
    access: "no-login",
    engine: "hybrid",
    name: {
      id: "Validator Google Trends",
      en: "Google Trends Validator",
    },
    summary: {
      id: "Menarik feed Google Trends RSS harian secara real-time, memvalidasi hingga 5 ide sekaligus dengan Google Autocomplete, serta menyeimbangkan konten lonjakan vs evergreen.",
      en: "Fetches live Google Trends RSS feeds, batch-validates up to 5 ideas with Google Autocomplete, and balances spike vs evergreen topics.",
    },
    whenToUse: {
      id: "Saat mencari ide berita yang bisa diolah menjadi artikel evergreen (newsjacking) atau ingin memvalidasi keyword sebelum dimasukkan ke kalender konten.",
      en: "When turning trending news into evergreen guides or validating keywords before adding them to your editorial calendar.",
    },
    howToSteps: {
      id: [
        "Pilih wilayah (ID, US, GB, SG, MY, AU) untuk memuat feed harian Google Trends RSS secara langsung.",
        "Di tab 01, jalankan rekomendasi otomatis sesuai niche Anda atau masukkan hingga 5 ide untuk validasi batch dengan Google Autocomplete.",
        "Di tab 02, bandingkan 1 topik lonjakan harian vs 1 topik evergreen untuk mendapatkan rasio konten ideal dan rencana Hub & Spoke.",
        "Klik tautan Explore untuk membuka grafik asli 12 bulan & 7 hari di situs Google Trends.",
      ],
      en: [
        "Pick a region (ID, US, GB, SG, MY, AU) to load live daily Google Trends RSS items.",
        "In tab 01, generate niche-filtered recommendations or batch-validate up to 5 ideas using Google Autocomplete.",
        "In tab 02, compare one daily spike topic against one evergreen pillar to get an ideal mix ratio and Hub & Spoke plan.",
        "Use the generated Explore links to inspect official 12-month vs 7-day charts on Google Trends.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Topik 'iPhone 17 rilis' sedang naik di feed ID dan blog membahas tips gadget.",
        en: "'New iPhone launch' is spiking in US trends while your site covers buying guides.",
      },
      input: {
        id: "Tab 02 — Spike: 'iPhone 17 rilis', Evergreen: 'checklist cek HP bekas sebelum beli', Geo: ID.",
        en: "Tab 02 — Spike: 'iPhone launch', Evergreen: 'used smartphone buying checklist', Geo: US.",
      },
      result: {
        id: "Rekomendasi rasio (mis. 25% spike / 75% evergreen), saran anchor internal link dari berita ke panduan evergreen, dan tautan komparasi Trends 12 bln vs 7 hr.",
        en: "Ideal mix ratio (e.g., 25% spike / 75% evergreen), internal link anchor bridge, and direct 12m vs 7d Google Trends compare links.",
      },
    },
    canDo: {
      id: [
        "Mengambil feed RSS harian Google Trends asli (maks 20 tren teratas per wilayah yang didukung).",
        "Mengambil saran nyata dari endpoint Google Autocomplete untuk setiap ide.",
        "Menyaring tren gosip/skor olahraga menjadi 5 sudut artikel relevan dan evergreen.",
        "Memvalidasi hingga 5 ide artikel per batch lengkap dengan tautan langsung ke Google Trends Explore.",
      ],
      en: [
        "Pulls real daily Google Trends RSS feeds (up to top 20 items for supported regions).",
        "Fetches real suggestions from Google Autocomplete for each idea.",
        "Filters noisy news/sports spikes into 5 relevant evergreen article angles.",
        "Batch-validates up to 5 ideas at once with direct Google Trends Explore links.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menampilkan volume pencarian bulanan eksak (seperti angka Ahrefs/Semrush/Keyword Planner).",
        "Tidak menggambar ulang grafik historis Trends di dalam aplikasi (tautan Explore dibuka di tab baru).",
        "Wilayah RSS dibatasi 6 negara (ID, US, GB, SG, MY, AU); negara lain jatuh kembali ke ID.",
        "Batas validasi batch maksimal 5 ide per permintaan.",
      ],
      en: [
        "Does not provide exact monthly search volumes (like Ahrefs, Semrush, or Keyword Planner).",
        "Does not embed official historical Google Trends charts inside the app (opens Explore links instead).",
        "RSS feed regions are limited to 6 codes (ID, US, GB, SG, MY, AU); unsupported values fall back to ID.",
        "Batch validation is capped at 5 ideas per run.",
      ],
    },
    features: [
      {
        label: { id: "01. Otomatisasi & Validator Ide", en: "01. Trend Ideas & Batch Validator" },
        description: {
          id: "RSS live, rekomendasi artikel, dan cek batch hingga 5 ide + Autocomplete.",
          en: "Live RSS, automated article ideas, and 5-idea Autocomplete batch validation.",
        },
        moduleId: "gtrends",
        subId: "validator",
      },
      {
        label: { id: "02. Spike Harian vs Evergreen", en: "02. Spike vs Evergreen Balancer" },
        description: {
          id: "Bandingkan topik viral harian dengan pilar evergreen + link 12 bln vs 7 hr.",
          en: "Compare viral daily spikes against evergreen pillars + 12m vs 7d links.",
        },
        moduleId: "gtrends",
        subId: "balance",
      },
    ],
  },
  {
    id: "trends",
    step: "06",
    moduleId: "trends",
    path: "/trend-radar",
    category: "trends",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Radar Tren & IT",
      en: "Trend & IT Radar",
    },
    summary: {
      id: "Memindai pergeseran perilaku pembaca, tren teknologi/AI, dan peluang micro-tool baru berbasis riset web terkini.",
      en: "Scans reader behavior shifts, tech/AI trends, and emerging micro-tool opportunities grounded in live web search.",
    },
    whenToUse: {
      id: "Saat kehabisan ide topik bulanan atau ingin melihat arah perubahan kebiasaan pembaca di niche Anda.",
      en: "When brainstorming monthly editorial roadmaps or spotting shifting reader habits in your niche.",
    },
    howToSteps: {
      id: [
        "Masukkan niche blog Anda (contoh: 'AI Workflow', 'Travel Bali', atau 'Keuangan Pribadi').",
        "Pilih pasar target (Indonesia atau Global Tier-1) dan fokus pemindaian (Semua / Pembaca / IT).",
        "Jalankan radar untuk melihat daftar topik naik daun, pergeseran kebiasaan lama vs baru, dan ide micro-tool.",
        "Klik tombol shortcut untuk membawa topik ke Arsitek Brief atau ide tool ke Lab Generator Micro-Tool.",
      ],
      en: [
        "Enter your blog niche (e.g., 'AI Workflow', 'Bali Travel', or 'Personal Finance').",
        "Choose target market (Indonesia or Global Tier-1) and focus lens (All / Reader / IT).",
        "Run the scan to review rising topics, old-vs-new reader shifts, and micro-tool leads.",
        "Push any topic straight into Content Brief Studio or any tool idea into the Widget Generator.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Blog tutorial software ingin tahu topik akhir 2026 yang belum jenuh.",
        en: "A software tutorial site wants fresh late-2026 angles that avoid generic explainers.",
      },
      input: {
        id: "Niche: 'DevTools & Automation', Pasar: Global, Fokus: Tren IT.",
        en: "Niche: 'DevTools & Automation', Market: Global, Focus: IT Trends.",
      },
      result: {
        id: "Ringkasan pasar, 4–6 topik naik daun dengan sudut anti-AI, pergeseran kebiasaan pembaca, dan 2–3 peluang kalkulator/utilitas.",
        en: "Market summary, rising topics with anti-AI angles, reader habit shifts, and interactive utility leads.",
      },
    },
    canDo: {
      id: [
        "Mencari konteks web terbaru lewat Google Search Grounding beserta tautan sumbernya.",
        "Memetakan pergeseran kebiasaan pembaca (lama vs baru) dan cara beradaptasi.",
        "Menyarankan ide micro-tool pendamping untuk trafik berulang.",
      ],
      en: [
        "Pulls fresh web context via Google Search Grounding with cited source URLs.",
        "Maps old-vs-new reader habits with concrete adaptation rules.",
        "Surfaces companion micro-tool ideas for repeat traffic.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menampilkan angka statistik volume pencarian atau jumlah pencarian harian pasti.",
        "Kualitas dan kebaruan temuan bergantung pada hasil penelusuran yang tersedia saat permintaan dijalankan.",
      ],
      en: [
        "Does not return exact keyword search volumes or daily impression counts.",
        "Freshness depends on live web search results available at request time.",
      ],
    },
    features: [
      {
        label: { id: "Pindai Tren Pembaca & IT", en: "Scan Reader & IT Trends" },
        description: {
          id: "Temukan topik naik daun, perubahan perilaku pembaca, dan ide widget.",
          en: "Discover rising topics, reader shifts, and widget ideas.",
        },
        moduleId: "trends",
      },
    ],
  },
  {
    id: "adsense",
    step: "07",
    moduleId: "adsense",
    path: "/adsense-lab",
    category: "trends",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Lab AdSense & Micro-Tool",
      en: "AdSense & Micro-Tool Lab",
    },
    summary: {
      id: "Tiga modul terpadu: optimasi niche/CPC AdSense, generator kode widget micro-tool HTML/CSS/JS ramah SEO, dan checklist teknis kesiapan AdSense.",
      en: "Three integrated modules: niche/CPC AdSense auditing, SEO-ready HTML/CSS/JS micro-tool generation, and AdSense readiness checklists.",
    },
    whenToUse: {
      id: "Saat ingin menaikkan RPM blog multi-niche, membuat kalkulator/widget embed siap tempel, atau memeriksa syarat teknis sebelum mendaftar AdSense.",
      en: "When boosting multi-niche RPM, building embeddable calculator widgets, or verifying technical readiness before applying to AdSense.",
    },
    howToSteps: {
      id: [
        "Tab 01 (Optimasi Niche & CPC): masukkan daftar niche blog, mode bahasa, dan target bulanan untuk mendapat jembatan niche dan keyword bernilai komersial.",
        "Tab 02 (Generator Micro-Tool): ketik ide kalkulator/utilitas untuk membuat kode HTML+CSS+Vanilla JS mandiri lengkap dengan preview langsung, external JS, dan JSON-LD.",
        "Tab 03 (Arsitektur & Teknis): centang daftar kesiapan teknis AdSense (tersimpan otomatis di browser).",
      ],
      en: [
        "Tab 01 (Niche & CPC Optimizer): enter your niches, language mode, and monthly goal to receive niche bridges and commercial keywords.",
        "Tab 02 (Micro-Tool Generator): enter a utility idea to generate self-contained HTML/CSS/Vanilla JS code with live preview, external JS, and JSON-LD.",
        "Tab 03 (Tech & Architecture): work through the persistent AdSense technical readiness checklist.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Blog membahas 'Coding' & 'Keuangan' sehingga terasa campur-aduk dan RPM rendah.",
        en: "A blog covers both 'Travel' and 'Finance', struggling with low topical focus and RPM.",
      },
      input: {
        id: "Tab 01: 'Teknologi, Tutorial Coding, Keuangan Pribadi'. Lalu Tab 02: 'Kalkulator Tarif Freelancer Developer per Jam'.",
        en: "Tab 01: 'Travel, Remote Work, Personal Finance'. Tab 02: 'Digital Nomad Budget Calculator'.",
      },
      result: {
        id: "Jembatan niche bernilai tinggi + kode kalkulator mandiri (<12KB) dengan nilai default ter-render, atribut data-config, dan JSON-LD WebApplication siap tempel.",
        en: "High-yield niche bridges plus a lightweight (<12KB) self-contained calculator with pre-rendered defaults, data-config, and WebApplication JSON-LD.",
      },
    },
    canDo: {
      id: [
        "Merancang strategi niche bridging dan monetisasi berlapis (AdSense → Mediavine/Raptive, afiliasi, produk digital).",
        "Menghasilkan widget HTML+CSS+JS mandiri tanpa library/CDN eksternal dengan pratinjau langsung.",
        "Menyediakan versi file JS eksternal, snippet JSON-LD, dan catatan canonical untuk SEO micro-tool.",
        "Menyimpan progres checklist teknis AdSense secara lokal di browser.",
      ],
      en: [
        "Designs niche bridging and layered monetization paths (AdSense → Mediavine/Raptive, affiliates, digital products).",
        "Generates standalone HTML/CSS/JS widgets with zero external CDNs and live preview.",
        "Exports external JS code, JSON-LD snippet, and canonical SEO guidance.",
        "Saves AdSense technical checklist progress locally in your browser.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menjamin pengajuan Google AdSense pasti disetujui (keputusan sepenuhnya di pihak Google).",
        "Widget yang dihasilkan adalah alat frontend ringan — tidak bisa menyimpan database atau memanggil API eksternal berbayar tanpa Anda modifikasi sendiri.",
        "Tidak menyediakan angka CPC Google Ads eksak (hanya tier: Premium / Menengah-Atas / Standar).",
      ],
      en: [
        "Cannot guarantee Google AdSense approval (review decisions belong strictly to Google).",
        "Generated widgets are lightweight frontend tools—no built-in backend database or external paid API calls.",
        "Shows CPC tiers (Premium / Upper-Mid / Standard) rather than exact live Google Ads CPC bids.",
      ],
    },
    features: [
      {
        label: { id: "01. Optimasi Niche & CPC AdSense", en: "01. Niche & AdSense CPC Optimizer" },
        description: {
          id: "Satukan multi-niche dengan bridge theme & subtopik commercial intent.",
          en: "Unify multiple niches via bridge themes and commercial-intent subtopics.",
        },
        moduleId: "adsense",
        subId: "monetization",
      },
      {
        label: { id: "02. Generator Micro-Tool Blog", en: "02. Blog Micro-Tool Generator" },
        description: {
          id: "Buat kode kalkulator/widget HTML+CSS+JS ringan + JSON-LD.",
          en: "Generate lightweight HTML/CSS/JS calculators + JSON-LD snippets.",
        },
        moduleId: "adsense",
        subId: "widget",
      },
      {
        label: { id: "03. Arsitektur & Teknis AdSense", en: "03. AdSense Tech & Architecture" },
        description: {
          id: "Checklist kesiapan teknis & kebijakan sebelum daftar AdSense.",
          en: "Technical and policy readiness checklist before AdSense submission.",
        },
        moduleId: "adsense",
        subId: "checklist",
      },
    ],
  },
  {
    id: "toolideas",
    step: "08",
    moduleId: "toolideas",
    path: "/micro-tool-ideas",
    category: "content",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Ideator Micro-Tool",
      en: "Micro-Tool Ideator",
    },
    summary: {
      id: "Mengubah nama domain/subdomain, tema, atau judul artikel menjadi 4–5 ide kalkulator/utilitas interaktif tahan AI Overview.",
      en: "Turns any domain/subdomain, theme, or article title into 4–5 AI-resilient calculator and utility ideas.",
    },
    whenToUse: {
      id: "Saat bingung harus membuat micro-tool apa untuk sebuah domain/subdomain baru atau ingin menaikkan dwell time sebuah artikel.",
      en: "When deciding what interactive tool to build for a new domain/subdomain or to boost an article's dwell time.",
    },
    howToSteps: {
      id: [
        "Isi minimal salah satu dari Nama Domain/Subdomain (bisa pilih dari Stok Domain), Topik/Tema, atau Judul Artikel.",
        "Pilih bahasa target dan fokus tujuan (mis. naikkan RPM & tahan AI Overview).",
        "Jalankan analisis untuk memperoleh 4–5 ide lengkap dengan input/output inti, kompleksitas build, dan posisi penempatan.",
        "Klik tombol untuk mengirim ide langsung ke Generator Micro-Tool (Tab 02 Lab AdSense) atau Arsitek Brief.",
      ],
      en: [
        "Fill at least one field: Domain/Subdomain (or pick from Domain Stock), Topic/Theme, or Article Title.",
        "Select target language and primary goal focus.",
        "Run the ideator to get 4–5 ideas with core inputs/outputs, build complexity, and placement guidance.",
        "Click to send any idea straight into the Micro-Tool Generator or Content Brief Studio.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Memiliki domain baru `ferrytips.com` dan ingin aset interaktif selain artikel teks.",
        en: "You own `ferrytips.com` and want an interactive utility alongside written guides.",
      },
      input: {
        id: "Domain: `ferrytips.com`, Tema: 'transportasi laut & biaya perjalanan'.",
        en: "Domain: `ferrytips.com`, Theme: 'island ferry routes & travel budgets'.",
      },
      result: {
        id: "4–5 ide spesifik seperti Kalkulator Total Biaya Feri + Bagasi + Transfer Pelabuhan lengkap dengan prompt siap pakai untuk Generator Widget.",
        en: "4–5 specific ideas such as a Ferry + Baggage + Port Transfer Budget Calculator with ready-to-generate widget prompts.",
      },
    },
    canDo: {
      id: [
        "Menganalisis kombinasi domain/subdomain, tema, dan judul artikel dengan riset web terkini.",
        "Memberi rekomendasi penempatan (halaman utama subdomain, embed artikel, atau subfolder `/tools/`).",
        "Mengirim ide satu klik langsung ke Generator Micro-Tool.",
      ],
      en: [
        "Analyzes domain/subdomain, theme, and article title combinations using live web research.",
        "Recommends placement (main tool page, in-article embed, or `/tools/` subfolder).",
        "One-click handoff directly into the Micro-Tool Generator.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak membangun kodenya langsung di halaman ini (gunakan tombol kirim ke Generator Micro-Tool).",
        "Skor peluang (opportunityScore) adalah penilaian strategis AI, bukan data volume pencarian terukur.",
      ],
      en: [
        "Does not generate the runnable HTML/JS code here (hand off to the Micro-Tool Generator).",
        "Opportunity scores are strategic AI assessments, not measured search volume data.",
      ],
    },
    features: [
      {
        label: { id: "Cari Ide Kalkulator & Tool", en: "Generate Tool Opportunities" },
        description: {
          id: "Ubah domain, tema, atau judul menjadi 4–5 ide utilitas interaktif.",
          en: "Turn a domain, theme, or title into 4–5 utility concepts.",
        },
        moduleId: "toolideas",
      },
    ],
  },
  {
    id: "brief",
    step: "09",
    moduleId: "brief",
    path: "/content-brief-studio",
    category: "content",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Arsitek Brief (Content Brief Studio)",
      en: "Content Brief Studio",
    },
    summary: {
      id: "Menyusun kerangka tulisan (Content Brief) berstandar E-E-A-T, hook anti-bounce, saran internal link, catatan iklan, dan skema JSON-LD.",
      en: "Creates E-E-A-T content briefs with anti-bounce hooks, Information Gain outlines, internal link ideas, ad slots, and JSON-LD schema.",
    },
    whenToUse: {
      id: "Saat topik sudah lolos uji AI Risk Guard / Google Trends dan siap masuk tahap penulisan terstruktur.",
      en: "Once a topic passes AI Risk Guard or Trends validation and is ready to outline for writing.",
    },
    howToSteps: {
      id: [
        "Masukkan Topik Artikel, Niche, Target Pembaca, dan Tujuan Monetisasi.",
        "Studio otomatis menyertakan hingga 12 judul artikel yang sudah ada di portofolio Anda sebagai bahan saran internal link.",
        "Jalankan generator untuk memperoleh H1, meta description, hook pembuka, outline H2/H3, saran internal link, dan JSON-LD.",
        "Salin outline dan snippet JSON-LD ke editor CMS Anda saat mulai menulis.",
      ],
      en: [
        "Enter Article Topic, Niche, Target Audience, and Monetization Goal.",
        "Up to 12 existing portfolio titles are attached automatically for internal link suggestions.",
        "Generate your H1, meta description, opening hook, H2/H3 outline, internal links, and JSON-LD.",
        "Copy the outline and JSON-LD snippet into your CMS editor while drafting.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Siap menulis panduan komparasi VPS Singapura untuk blogger Indonesia.",
        en: "Ready to write a comparison guide for Singapore VPS hosting.",
      },
      input: {
        id: "Topik: 'Benchmark Latency VPS Singapura untuk Blog WordPress', Tujuan: AdSense + afiliasi hosting.",
        en: "Topic: 'Singapore VPS Latency Benchmarks for WordPress', Goal: AdSense + hosting affiliate.",
      },
      result: {
        id: "Brief lengkap berisi H1, arahan foto screenshot ping/TTFB orisinal, penempatan tabel perbandingan, catatan slot iklan & afiliasi, plus JSON-LD.",
        en: "Structured brief with H1, original screenshot checklist, comparison table placement, ad/affiliate slots, and JSON-LD.",
      },
    },
    canDo: {
      id: [
        "Menyusun brief siap eksekusi yang menekankan Information Gain dan bukti lapangan.",
        "Merekomendasikan anchor text dan artikel tujuan berdasarkan judul eksisting di portofolio Anda.",
        "Menghasilkan kerangka JSON-LD (dengan pengingat jujur soal batas rich result FAQPage sejak akhir 2023).",
      ],
      en: [
        "Produces actionable briefs focused on Information Gain and first-hand proof.",
        "Suggests contextual anchor text linked to existing titles from your portfolio.",
        "Outputs JSON-LD markup (with honest notes on FAQPage rich result limits).",
      ],
    },
    cannotDo: {
      id: [
        "Tidak menulis artikel panjang final 1.500 kata otomatis (berfungsi sebagai arsitek kerangka agar kualitas E-E-A-T tetap milik Anda).",
        "Tidak bisa memeriksa apakah URL target internal link Anda aktif/200 OK.",
      ],
      en: [
        "Does not ghostwrite a finished 1,500-word article (it builds the strategic blueprint so E-E-A-T stays authentic).",
        "Does not crawl or verify live HTTP status of suggested internal link targets.",
      ],
    },
    features: [
      {
        label: { id: "Buat Content Brief Baru", en: "Create Content Brief" },
        description: {
          id: "Susun outline H2/H3, hook, internal link, dan JSON-LD.",
          en: "Build H2/H3 outlines, hooks, internal links, and JSON-LD.",
        },
        moduleId: "brief",
      },
    ],
  },
  {
    id: "links",
    step: "10",
    moduleId: "links",
    path: "/link-architect",
    category: "content",
    access: "no-login",
    engine: "hybrid",
    name: {
      id: "Arsitek Link & Struktur",
      en: "Link & Structure Architect",
    },
    summary: {
      id: "Merancang peta internal link Hub & Spoke, menyediakan generator kit teknis blog (`robots.txt`/`sitemap.xml`/JSON-LD), dan strategi linking multi-blog yang aman.",
      en: "Designs Hub & Spoke internal link maps, generates site technical starter kits, and plans policy-safe multi-blog linking.",
    },
    whenToUse: {
      id: "Saat memiliki minimal 2 artikel yang belum saling terhubung, menyiapkan situs baru, atau mengelola beberapa blog yang saling berdekatan niche.",
      en: "When linking 2+ standalone articles, launching a new site kit, or managing multiple niche blogs.",
    },
    howToSteps: {
      id: [
        "Tab 01 (Internal Link & Silo): pilih model arsitektur (Hub & Spoke), pakai daftar artikel portofolio Anda, lalu hasilkan matriks link + peringatan orphan/kanibalisasi.",
        "Tab 02 (Kelengkapan Blog & Kode): centang halaman wajib dan salin generator kode `robots.txt`, `sitemap.xml`, dan JSON-LD.",
        "Tab 03 (Multi-Blog & Kerjasama): deskripsikan daftar blog milik Anda atau profil calon partner untuk mendapat panduan atribut `rel=\"sponsored\"`/`nofollow` dan template outreach.",
      ],
      en: [
        "Tab 01 (Internal Links & Silos): pick an architecture model, feed your portfolio articles, and generate link matrices plus orphan/cannibalization warnings.",
        "Tab 02 (Site Readiness & Code): track mandatory trust pages and copy starter `robots.txt`, `sitemap.xml`, and JSON-LD kits.",
        "Tab 03 (Multi-Site & Outreach): describe your own sites or partner profiles to get safe `rel` attribute rules and outreach pitch templates.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Punya 8 artikel tentang VPS, SEO, dan AdSense yang berdiri sendiri tanpa internal link.",
        en: "You have 8 isolated posts covering hosting, SEO, and AdSense with zero internal linking.",
      },
      input: {
        id: "Tab 01: 8 judul artikel dari portofolio, Model: Hub & Spoke.",
        en: "Tab 01: 8 portfolio article titles, Model: Hub & Spoke.",
      },
      result: {
        id: "Kluster pilar, tabel matriks sumber → target → anchor text, peringatan kanibalisasi, dan porsi distribusi anchor yang natural.",
        en: "Pillar clusters, source-to-target anchor matrix, cannibalization alerts, and balanced anchor ratio guidelines.",
      },
    },
    canDo: {
      id: [
        "Membuat matriks internal link dari hingga 25 judul artikel sekaligus.",
        "Mendeteksi potensi orphan risk dan keyword cannibalization berdasarkan judul.",
        "Menyediakan kit kode teknis siap salin (`robots.txt`, `sitemap.xml`, JSON-LD) secara lokal.",
        "Merancang strategi multi-blog patuh Google Link Spam Policy dengan riset web terkini.",
      ],
      en: [
        "Maps internal links across up to 25 article titles per run.",
        "Flags potential orphan pages and keyword cannibalization from title similarity.",
        "Generates copy-ready `robots.txt`, `sitemap.xml`, and JSON-LD kits locally.",
        "Builds Google Link Spam Policy–compliant multi-blog and outreach plans.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak merayapi (crawl) seluruh link rusak/404 di website live Anda seperti Screaming Frog.",
        "Tidak menyisipkan link otomatis ke dalam artikel di CMS Anda.",
        "Tidak menemukan atau menghubungi kontak email partner secara otomatis.",
      ],
      en: [
        "Does not crawl your live site for broken/404 links like Screaming Frog.",
        "Does not inject internal links directly into your CMS posts.",
        "Does not scrape partner emails or send outreach messages automatically.",
      ],
    },
    features: [
      {
        label: { id: "01. Struktur Link & Silo Artikel", en: "01. Internal Links & Content Silos" },
        description: {
          id: "Matriks internal link, deteksi orphan, dan aturan distribusi anchor.",
          en: "Internal link matrix, orphan alerts, and anchor ratio guidance.",
        },
        moduleId: "links",
        subId: "internal",
      },
      {
        label: { id: "02. Kelengkapan Blog & Generator Kode", en: "02. Site Readiness & Code Generators" },
        description: {
          id: "Checklist halaman wajib + starter kit robots.txt, sitemap.xml & JSON-LD.",
          en: "Mandatory page checklist + starter robots.txt, sitemap.xml & JSON-LD.",
        },
        moduleId: "links",
        subId: "blogkit",
      },
      {
        label: { id: "03. Strategi Multi-Blog & Kerjasama", en: "03. Multi-Site & Partner Outreach" },
        description: {
          id: "Pola linking aman antar blog sendiri & template pitch kolaborasi.",
          en: "Safe cross-site linking patterns & collaboration outreach templates.",
        },
        moduleId: "links",
        subId: "network",
      },
    ],
  },
  {
    id: "domains",
    step: "11",
    moduleId: "domains",
    path: "/domain-stock",
    category: "domain",
    access: "no-login",
    engine: "live-data",
    name: {
      id: "Stok Domain & Audit Footprint",
      en: "Domain Stock & Footprint Audit",
    },
    summary: {
      id: "Inventaris domain lengkap dengan peringatan expired, cek umur RDAP/Wayback live, audit footprint DNS/HTTPS/robots/sitemap/ads.txt, cek cepat SERP Grounding, serta impor CSV & GSC.",
      en: "Domain inventory with expiry alerts, live RDAP/Wayback age checks, DNS/HTTPS/robots/sitemap/ads.txt footprint audits, SERP grounding, and CSV/GSC imports.",
    },
    whenToUse: {
      id: "Saat mengelola banyak domain, ingin mengecek apakah sebuah domain sudah online & bebas parkir, atau menentukan mana yang layak diperpanjang.",
      en: "When managing multiple domains, checking live technical readiness/parking, or deciding which renewals to keep.",
    },
    howToSteps: {
      id: [
        "Tambahkan domain satu per satu atau impor massal lewat tab 04 (Impor CSV / Domain Baru).",
        "Klik Cek Umur RDAP pada baris domain untuk menarik tanggal registrasi, expired, registrar, dan arsip Wayback pertama.",
        "Klik Audit Footprint untuk memeriksa DNS A/AAAA/NS (via Cloudflare DoH), respons HTTP/HTTPS, halaman parkir, `robots.txt`, `sitemap.xml`, `ads.txt`, dan script AdSense/gtag.",
        "Opsional: klik Cek Cepat SERP Grounding untuk indikasi kualitatif keberadaan domain di Google (cache 6 jam).",
        "Pantau domain kritis lewat tab 02 (Segera Expired ≤60 hr) & tab 03 (Alert Era AI), atau impor CSV Google Search Console di tab 05.",
      ],
      en: [
        "Add domains manually or bulk-import via tab 04 (Import CSV / New Domains).",
        "Run RDAP Age Check to pull registration date, expiry, registrar, and earliest Wayback snapshot.",
        "Run Footprint Audit to verify DNS A/AAAA/NS (via Cloudflare DoH), HTTP/HTTPS status, parking detection, `robots.txt`, `sitemap.xml`, `ads.txt`, and AdSense/gtag tags.",
        "Optionally run quick SERP Grounding for qualitative Google presence notes (cached 6 hours).",
        "Monitor urgent items via tabs 02 (Expiring ≤60d) & 03 (AI Alerts), or import GSC CSV metrics in tab 05.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Anda memiliki 15 domain `.com`/`.id` dan ingin tahu mana yang masih parkir atau akan habis masa aktif bulan depan.",
        en: "You hold 15 domains and want to see which ones are still parked or expiring within 60 days.",
      },
      input: {
        id: "Impor CSV daftar domain → jalankan Audit Footprint pada `figxo.com` dan Cek Umur RDAP.",
        en: "Import domain CSV → run Footprint Audit and RDAP Age Check on `figxo.com`.",
      },
      result: {
        id: "Status DNS terhubung, IP & nameserver aktual, `sslValid: true`, deteksi `robots.txt` & `sitemap.xml`, serta daftar peringatan expired terurut.",
        en: "Resolved DNS IPs & nameservers, `sslValid: true`, detected `robots.txt` & `sitemap.xml`, plus sorted renewal warnings.",
      },
    },
    canDo: {
      id: [
        "Cek umur domain, registrar, status, dan masa expired asli lewat RDAP (PANDI/Verisign/rdap.org) + arsip Wayback pertama.",
        "Audit DNS live via Cloudflare DNS-over-HTTPS (DoH) serta pemeriksaan HTTP/HTTPS, halaman parkir, `robots.txt`, `sitemap.xml`, `ads.txt`, halaman wajib, dan script iklan.",
        "Menyediakan Cek Cepat SERP Grounding (indikasi kualitatif, di-cache 6 jam).",
        "Mendukung impor CSV inventaris domain dan impor CSV metrik GSC, plus tombol langsung ke Cetak Biru & Brankas Riset AI.",
      ],
      en: [
        "Checks live domain age, registrar, status, and expiry via RDAP (PANDI/Verisign/rdap.org) plus earliest Wayback snapshot.",
        "Audits live DNS via Cloudflare DNS-over-HTTPS (DoH), HTTP/HTTPS status, parking signals, `robots.txt`, `sitemap.xml`, `ads.txt`, trust pages, and ad scripts.",
        "Offers quick SERP Grounding checks (qualitative presence signals, cached 6 hours).",
        "Supports bulk domain CSV import and GSC CSV import, with direct handoff to Blueprint and AI Vault.",
      ],
    },
    cannotDo: {
      id: [
        "Pada deployment Cloudflare Pages Functions, `sslExpiresAt` (tanggal kedaluwarsa sertifikat) dan `sslIssuer` tidak tersedia karena runtime edge tidak membuka raw TLS socket — hanya keberhasilan koneksi HTTPS (`sslValid`) yang diverifikasi.",
        "Beberapa TLD/registry RDAP membatasi lookup publik sehingga mungkin mengembalikan 404/timeout (gunakan tautan DNSRobot sebagai pembanding).",
        "Tidak terhubung otomatis ke Google Search Console lewat OAuth (impor GSC dilakukan manual via CSV).",
        "Server target yang memasang firewall/WAF ketat atau memblokir bot dapat gagal diaudit otomatis.",
        "Data stok & tracker disimpan di `localStorage` browser perangkat ini.",
      ],
      en: [
        "On Cloudflare Pages Functions, `sslExpiresAt` and `sslIssuer` are left blank because raw TLS sockets are unavailable—HTTPS handshake validity (`sslValid`) is verified directly instead.",
        "Some TLD RDAP servers restrict public lookups and may return 404/timeout (use the DNSRobot link as fallback).",
        "Does not connect automatically to Google Search Console via OAuth (GSC metrics are imported via CSV).",
        "Target hosts with strict WAF or bot blocking may block automated footprint fetches.",
        "Domain inventory and tracker state live in browser `localStorage`.",
      ],
    },
    features: [
      {
        label: { id: "01. Daftar & Audit Stok Domain", en: "01. Domain List & Footprint Audit" },
        description: {
          id: "Cek umur RDAP, audit footprint DoH/HTTPS/sitemap, dan SERP Grounding.",
          en: "RDAP age checks, DoH/HTTPS/sitemap footprint audits, and SERP Grounding.",
        },
        moduleId: "domains",
        subId: "inventory",
      },
      {
        label: { id: "02. Peringatan Segera Expired (≤60 hr)", en: "02. Expiring Soon Alert (≤60d)" },
        description: {
          id: "Filter otomatis domain yang segera jatuh tempo.",
          en: "Auto-filter domains nearing expiration.",
        },
        moduleId: "domains",
        subId: "expiring",
      },
      {
        label: { id: "03. Alert Daya Tahan Era AI", en: "03. AI-Era Resilience Alerts" },
        description: {
          id: "Identifikasi domain yang rawan terkanibal AI Overview.",
          en: "Spot domains vulnerable to AI Overview cannibalization.",
        },
        moduleId: "domains",
        subId: "ai-alert",
      },
      {
        label: { id: "04. Impor CSV / Domain Baru", en: "04. Import CSV / New Domains" },
        description: {
          id: "Impor massal daftar domain dari spreadsheet Anda.",
          en: "Bulk-import domain lists from your spreadsheet.",
        },
        moduleId: "domains",
        subId: "import",
      },
      {
        label: { id: "05. Impor Metrik GSC", en: "05. Import GSC Metrics" },
        description: {
          id: "Tempel atau unggah CSV klik/impresi Search Console.",
          en: "Upload Search Console clicks/impressions CSV snapshots.",
        },
        moduleId: "domains",
        subId: "gsc",
      },
    ],
  },
  {
    id: "blueprint",
    step: "12",
    moduleId: "blueprint",
    path: "/domain-blueprint",
    category: "domain",
    access: "no-login",
    engine: "gemini",
    name: {
      id: "Cetak Biru Domain (Future Blueprint)",
      en: "Domain Future Blueprint",
    },
    summary: {
      id: "Menghasilkan rencana strategis 6 bagian untuk satu domain: geotargeting, topik yang dimakan AI, 12–15 judul aman, gaya tulis 2026, monetisasi ganda, dan checklist AdSense.",
      en: "Generates a 6-part strategy blueprint for any domain: geotargeting, AI-eaten queries, 12–15 safe titles, 2026 writing style, dual monetization, and AdSense checklist.",
    },
    whenToUse: {
      id: "Sebelum membangun situs baru di sebuah domain atau saat merancang pivot total untuk domain lama yang stagnan.",
      en: "Before launching a new site on a domain or when planning a full strategic pivot for a stalled one.",
    },
    howToSteps: {
      id: [
        "Di bagian 01 (Input & Geotargeting), ketik nama domain atau pilih langsung dari Stok Domain.",
        "Pilih override pasar (Auto / Indonesia / Global Tier-1) dan tambahkan petunjuk niche bila perlu.",
        "Jalankan pembuatan Cetak Biru untuk menerima 6 bagian riset terstruktur berbasis Google Search Grounding.",
        "Telusuri pilar topikal (s1), 12–15 judul tambang klik A/B/C (s3), program afiliasi & produk digital (s5), dan checklist lolos AdSense (s6).",
        "Gunakan tombol shortcut di setiap judul untuk langsung membuka Arsitek Brief, Detektor AI, atau Generator Widget.",
      ],
      en: [
        "In section 01 (Input & Geotargeting), enter a domain name or choose one from Domain Stock.",
        "Pick market targeting (Auto / Indonesia / Global Tier-1) and optional niche hints.",
        "Generate the 6-part strategy blueprint grounded in live Google Search results.",
        "Review topical pillars (s1), 12–15 high-intent titles A/B/C (s3), affiliate & digital product ideas (s5), and AdSense checklist (s6).",
        "Use row shortcuts on any title to jump to Brief Studio, AI Risk Guard, or Widget Generator.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Baru membeli domain `islands.web.id` dan bingung menentukan fokus pasar serta monetisasi.",
        en: "You just registered a travel domain and need a clear launch plan beyond display ads.",
      },
      input: {
        id: "Domain: `islands.web.id`, Geotargeting: Auto, Petunjuk niche: 'info feri & wisata pulau'.",
        en: "Domain: `exampletravel.com`, Geotargeting: Global Tier-1, Hint: 'island ferry guides'.",
      },
      result: {
        id: "Blueprint 6 bagian lengkap: 3–4 pilar topikal, daftar keyword zero-click yang harus dihindari, 12–15 judul high-intent, contoh pembuka insider, rekomendasi afiliasi & produk digital $5–$19.",
        en: "6-part blueprint: 3–4 pillars, zero-click topics to skip, 12–15 high-intent titles, insider intro sample, affiliate & $5–$19 digital product ideas.",
      },
    },
    canDo: {
      id: [
        "Menyusun roadmap 6 bagian spesifik sesuai nama dan ekstensi domain (ccTLD vs gTLD).",
        "Mengidentifikasi 5–7 contoh topik zero-click plus 12–15 ide judul artikel klaster A/B/C.",
        "Menyarankan kombinasi monetisasi ganda (afiliasi lokal/global + produk digital murah).",
        "Terhubung langsung ke Arsitek Brief, Ideator Micro-Tool, AI Risk Guard, dan Domain AI Vault.",
      ],
      en: [
        "Builds a 6-part roadmap tailored to the exact domain name and TLD (ccTLD vs gTLD).",
        "Identifies 5–7 zero-click traps plus 12–15 high-intent article titles across clusters A/B/C.",
        "Recommends dual monetization (affiliates + low-ticket digital products).",
        "Links directly into Brief Studio, Tool Ideator, AI Risk Guard, and Domain AI Vault.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak mengecek histori backlink, DR/DA, atau penalti manual lama pada domain bekas.",
        "Kisaran komisi afiliasi bersifat umum/indikatif — selalu cek syarat resmi tiap program afiliasi.",
        "Proses menggunakan 2 tahap panggilan Gemini sehingga membutuhkan beberapa detik dan memakai kuota API.",
      ],
      en: [
        "Does not inspect historical backlink profiles, DR/DA, or legacy manual penalties.",
        "Affiliate commission ranges are indicative—always verify official program terms.",
        "Runs a two-step grounded Gemini workflow, taking several seconds and consuming API quota.",
      ],
    },
    features: [
      {
        label: { id: "01. Input & Geotargeting", en: "01. Input & Geotargeting" },
        description: {
          id: "Pilih domain, pasar target (Auto/ID/Global), dan petunjuk niche.",
          en: "Pick domain, market override (Auto/ID/Global), and niche hint.",
        },
        moduleId: "blueprint",
        subId: "form",
      },
      {
        label: { id: "02. Potensi & Pilar Topikal", en: "02. Potential & Topical Pillars" },
        description: {
          id: "Evaluasi nama/ekstensi domain dan 3–4 pilar utama.",
          en: "Domain name/TLD assessment and 3–4 core pillars.",
        },
        moduleId: "blueprint",
        subId: "s1",
      },
      {
        label: { id: "03. Judul Tambang Klik (A/B/C)", en: "03. High-Intent Titles (A/B/C)" },
        description: {
          id: "12–15 ide judul transaksional, lapangan, dan kalkulator/biaya.",
          en: "12–15 transactional, field-experience, and cost/modular titles.",
        },
        moduleId: "blueprint",
        subId: "s3",
      },
      {
        label: { id: "04. Monetisasi Ganda & Produk", en: "04. Dual Monetization & Products" },
        description: {
          id: "Program afiliasi relevan dan ide produk digital $5–$19.",
          en: "Relevant affiliate programs and $5–$19 digital product concepts.",
        },
        moduleId: "blueprint",
        subId: "s5",
      },
      {
        label: { id: "05. Checklist Lolos AdSense", en: "05. AdSense Readiness Checklist" },
        description: {
          id: "Standar visual, halaman wajib, dan target 20–25 artikel awal.",
          en: "Visual standards, trust pages, and 20–25 launch article plan.",
        },
        moduleId: "blueprint",
        subId: "s6",
      },
    ],
  },
  {
    id: "daily",
    step: "13",
    moduleId: "daily",
    path: "/daily-instructions",
    category: "domain",
    access: "no-login",
    engine: "hybrid",
    name: {
      id: "Instruksi Harian (Daily Action Queue)",
      en: "Daily Instructions",
    },
    summary: {
      id: "Mengurutkan seluruh domain dari Stok Domain menjadi antrean tugas harian berbasis urgensi (expired, hampir siap AdSense, kendala SERP, dan evaluasi berhenti perpanjang).",
      en: "Turns your Domain Stock into an urgency-ranked daily action queue (expiring soon, near AdSense, SERP issues, and do-not-renew reviews).",
    },
    whenToUse: {
      id: "Setiap pagi atau sesi kerja rutin agar Anda langsung fokus pada 1–3 domain yang paling mendesak tanpa bingung memilih prioritas.",
      en: "At the start of every work session to focus on the 1–3 highest-urgency domains.",
    },
    howToSteps: {
      id: [
        "Pilih filter antrean di sub-menu (Semua, Hampir Siap AdSense, Segera Expired ≤60 hr, Kendala SERP, atau Evaluasi Jangan Perpanjang).",
        "Buka kartu domain teratas untuk melihat instruksi konkret hari ini.",
        "Jalankan audit footprint, SERP grounding, atau perbarui status domain langsung dari kartu.",
        "Gunakan tombol shortcut ke Studio Brief atau Generator Micro-Tool bila tugasnya menambah konten/tool.",
      ],
      en: [
        "Pick a queue filter (All, Near AdSense Ready, Expiring ≤60d, SERP Issues, or Do Not Renew).",
        "Open the top-ranked domain card to view today's concrete action items.",
        "Trigger footprint audits, SERP checks, or status updates right inside the card.",
        "Jump straight into Brief Studio or Widget Generator when the task calls for content/tools.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Anda hanya punya waktu 45 menit sehari untuk merawat belasan domain.",
        en: "You only have 45 minutes a day to maintain a dozen domains.",
      },
      input: {
        id: "Buka filter `02. Hampir Siap AdSense` lalu `03. Segera Expired (≤60 hr)`.",
        en: "Open filter `02. Near AdSense Ready`, then `03. Expiring Soon (≤60d)`.",
      },
      result: {
        id: "Langsung terlihat domain mana yang kurang 1 halaman wajib (`privacy-policy`/`ads.txt`) dan mana yang perlu diputuskan perpanjang atau lepas.",
        en: "Immediately flags which domain is one trust page away from AdSense and which expiring domain needs a renew/drop decision.",
      },
    },
    canDo: {
      id: [
        "Mengelompokkan dan mengurutkan domain otomatis berdasarkan data Stok Domain + hasil audit footprint/GSC.",
        "Menjalankan ulang Audit Footprint & SERP Grounding langsung dari antrean.",
        "Mengubah status domain langsung tersinkron ke Stok Domain lokal.",
      ],
      en: [
        "Auto-sorts domains using your Domain Stock, footprint audits, and imported GSC metrics.",
        "Re-runs Footprint Audits and SERP Grounding directly from the queue.",
        "Updates domain statuses straight back to your local Domain Stock.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak mengirim notifikasi email/WhatsApp/push otomatis saat domain hampir expired.",
        "Jika Stok Domain masih kosong atau belum diaudit, prioritas yang tampil hanya berdasar data bawaan/input manual.",
      ],
      en: [
        "Does not send automated email, WhatsApp, or push reminders for renewals.",
        "If Domain Stock hasn't been audited yet, rankings rely strictly on existing manual/sample metadata.",
      ],
    },
    features: [
      {
        label: { id: "01. Semua Antrean Domain", en: "01. All Domain Queue" },
        description: { id: "Seluruh domain terurut prioritas.", en: "All domains ranked by urgency." },
        moduleId: "daily",
        subId: "all",
      },
      {
        label: { id: "02. Hampir Siap AdSense", en: "02. Near AdSense Ready" },
        description: { id: "Domain yang tinggal sedikit lagi lolos readiness.", en: "Domains close to full readiness." },
        moduleId: "daily",
        subId: "near-adsense",
      },
      {
        label: { id: "03. Segera Expired (≤60 hr)", en: "03. Expiring Soon (≤60d)" },
        description: { id: "Domain jatuh tempo dalam 60 hari.", en: "Domains expiring within 60 days." },
        moduleId: "daily",
        subId: "expiring-60",
      },
      {
        label: { id: "04. Kendala SERP & Indeks", en: "04. SERP & Index Issues" },
        description: { id: "Domain dengan sinyal masalah indeks/parkir.", en: "Domains showing indexing/parking issues." },
        moduleId: "daily",
        subId: "serp-issues",
      },
      {
        label: { id: "05. Evaluasi Jangan Perpanjang", en: "05. Do Not Renew Review" },
        description: { id: "Review domain berkinerja rendah sebelum bayar renewal.", en: "Review weak assets before paying renewal." },
        moduleId: "daily",
        subId: "do-not-renew",
      },
    ],
  },
  {
    id: "vault",
    step: "14",
    moduleId: "vault",
    path: "/domain-ai-vault",
    category: "domain",
    access: "google-login",
    engine: "gemini",
    name: {
      id: "Brankas Riset AI (Domain AI Vault)",
      en: "Domain AI Vault",
    },
    summary: {
      id: "Satu-satunya modul yang memerlukan Login Google/Gmail. Menyimpan arsip riset multi-AI (ChatGPT, Claude, Perplexity, Gemini, dll.) per domain di Firebase Firestore, lalu mensintesis konsensus & blind spot.",
      en: "The only module requiring Google/Gmail sign-in. Stores multi-AI research archives per domain in Firebase Firestore and synthesizes consensus and blind spots.",
    },
    whenToUse: {
      id: "Saat Anda meriset sebuah domain menggunakan beberapa AI berbeda dan ingin menyimpan, membandingkan, serta mendiskusikan ulang temuannya lintas perangkat.",
      en: "When researching a domain across multiple AI assistants and wanting synced cloud storage, cross-model synthesis, and follow-up consultation.",
    },
    howToSteps: {
      id: [
        "Klik Masuk dengan Google (pastikan domain situs sudah terdaftar di Firebase Authorized Domains dan email Anda termasuk Allowed Emails).",
        "Tab 01 (Arsip & Prompt): pilih domain, buat thread riset baru, dan catat prompt asli yang Anda tanyakan ke berbagai AI.",
        "Tab 02 (Tab Jawaban Multi-AI): tempel jawaban dari ChatGPT, Claude, Perplexity, atau AI lain di tab terpisah.",
        "Tab 03 (Sintesis & Perbandingan AI): klik sintesis agar Gemini merangkum Konsensus, Perbedaan Tajam, Blind Spot (cek 6 Pilar), dan Langkah Praktis.",
        "Tab 04 (Tanya-Jawab Lanjutan): ajukan pertanyaan lanjutan berdasarkan seluruh arsip jawaban + catatan pribadi Anda.",
      ],
      en: [
        "Click Sign in with Google (ensure your site domain is in Firebase Authorized Domains and your email is on the Allowed Emails list).",
        "Tab 01 (Archives & Prompt): select a domain, create a thread, and save the original research prompt.",
        "Tab 02 (Multi-AI Answer Tabs): paste responses from ChatGPT, Claude, Perplexity, or others in separate tabs.",
        "Tab 03 (AI Synthesis): run Gemini synthesis to extract Consensus, Key Differences, Blind Spots (6 Pillars), and Next Actions.",
        "Tab 04 (Follow-Up Consultation): ask follow-up questions grounded in the entire saved thread and notes.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Membandingkan rekomendasi monetisasi domain dari ChatGPT vs Claude vs Perplexity.",
        en: "Comparing monetization recommendations for one domain from ChatGPT, Claude, and Perplexity.",
      },
      input: {
        id: "Login Gmail → Buat thread di `figxo.com` → Tempel 3 jawaban AI → Klik Sintesis.",
        en: "Sign in with Google → Create thread for `figxo.com` → Paste 3 AI answers → Click Synthesize.",
      },
      result: {
        id: "Ringkasan 4 bagian tersimpan aman di cloud Firestore sehingga bisa dibuka kembali dari laptop atau HP mana pun.",
        en: "A 4-section synthesis persisted securely in Firestore so you can revisit and consult from any device.",
      },
    },
    canDo: {
      id: [
        "Menyimpan riwayat riset, catatan pribadi, sintesis, dan chat konsultasi lanjutan secara privat di Firebase Firestore per UID akun Google.",
        "Mensinkronkan data lintas perangkat (berbeda dari modul lain yang memakai localStorage).",
        "Membatasi akses lewat daftar email yang diizinkan (Allowed Emails) yang dikelola admin.",
        "Mensintesis perbandingan banyak AI menggunakan kerangka 6 Pilar Survival Era AI.",
      ],
      en: [
        "Stores research threads, notes, syntheses, and follow-up chats privately in Firebase Firestore scoped to your Google UID.",
        "Syncs across devices (unlike other modules that use browser localStorage).",
        "Supports admin-managed Allowed Emails access control.",
        "Synthesizes multi-AI answers through the 6-Pillar Anti-AI Survival Framework.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak bisa digunakan tanpa login Google/Gmail (satu-satunya halaman FIGXO yang mewajibkan login).",
        "Tidak memanggil API ChatGPT/Claude/Perplexity secara otomatis — Anda menempel jawaban AI eksternal secara manual.",
        "Tidak dapat login di custom domain baru sebelum domain tersebut ditambahkan ke Firebase Authorized Domains.",
      ],
      en: [
        "Cannot be used without signing in with Google/Gmail (the only FIGXO page requiring authentication).",
        "Does not call ChatGPT, Claude, or Perplexity APIs automatically—you paste external AI answers manually.",
        "Google sign-in fails on new custom domains until added to Firebase Authorized Domains.",
      ],
    },
    features: [
      {
        label: { id: "01. Arsip & Prompt Riset", en: "01. Archives & Research Prompt" },
        description: { id: "Kelola thread riset & simpan prompt asli per domain.", en: "Manage research threads & original prompts per domain." },
        moduleId: "vault",
        subId: "prompt",
      },
      {
        label: { id: "02. Tab Jawaban Multi-AI", en: "02. Multi-AI Answer Tabs" },
        description: { id: "Tempel jawaban dari berbagai AI di tab terpisah.", en: "Paste responses from multiple AI tools into separate tabs." },
        moduleId: "vault",
        subId: "answers",
      },
      {
        label: { id: "03. Sintesis & Perbandingan AI", en: "03. AI Synthesis & Comparison" },
        description: { id: "Rangkum konsensus, kontradiksi, dan blind spot 6 pilar.", en: "Synthesize consensus, differences, and 6-pillar blind spots." },
        moduleId: "vault",
        subId: "synthesis",
      },
      {
        label: { id: "04. Tanya-Jawab Lanjutan", en: "04. Follow-Up Consultation" },
        description: { id: "Diskusi lanjutan dengan konteks arsip lengkap.", en: "Continue consulting with full archived context." },
        moduleId: "vault",
        subId: "consult",
      },
    ],
  },
  {
    id: "glossary",
    step: "15",
    moduleId: "glossary",
    path: "/glossary",
    category: "reference",
    access: "no-login",
    engine: "local",
    name: {
      id: "Kamus & Miskonsepsi",
      en: "Glossary & Myths",
    },
    summary: {
      id: "Referensi istilah SEO, AdSense, E-E-A-T, Core Web Vitals, dan AI Overview yang bisa dicari, lengkap dengan simulator interaktif CPM/RPM/CPC.",
      en: "Searchable SEO, AdSense, E-E-A-T, Core Web Vitals, and AI Overview glossary plus an interactive CPM/RPM/CPC simulator.",
    },
    whenToUse: {
      id: "Saat menemukan istilah teknis seperti Zero-Click, RPM vs CPM, Canonical, atau Information Gain dan ingin melihat simulasi hitungannya.",
      en: "Whenever you encounter terms like Zero-Click, RPM vs CPM, Canonical, or Information Gain and want interactive math.",
    },
    howToSteps: {
      id: [
        "Gunakan kotak pencarian untuk menyaring istilah SEO, AdSense, atau AI.",
        "Buka simulator interaktif untuk menggeser angka pageviews, CPC, CTR, dan CPM lalu melihat dampaknya ke estimasi penghasilan.",
        "Klik tautan modul terkait di dalam kartu istilah untuk langsung mempraktikkannya.",
      ],
      en: [
        "Use the search box to filter SEO, AdSense, or AI terminology.",
        "Adjust sliders in the interactive simulator to see how pageviews, CPC, CTR, and CPM affect earnings.",
        "Follow related module links inside term cards to jump into practice.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Bingung perbedaan Page RPM vs Impression RPM / CPM di dashboard AdSense.",
        en: "Confused about Page RPM vs Impression RPM / CPM in your AdSense dashboard.",
      },
      input: {
        id: "Cari kata 'RPM' di kotak pencarian dan geser slider simulator.",
        en: "Search 'RPM' and tweak the simulator sliders.",
      },
      result: {
        id: "Penjelasan bahasa sederhana, miskonsepsi umum yang perlu diluruskan, dan angka simulasi langsung.",
        en: "Plain-language explanation, common misconception debunked, and live simulated calculations.",
      },
    },
    canDo: {
      id: [
        "Bekerja 100% offline/lokal di browser tanpa API key maupun login.",
        "Menyediakan simulasi interaktif CPM, RPM, dan CPC secara instan.",
      ],
      en: [
        "Works 100% locally in the browser with no API key or login required.",
        "Runs live interactive CPM, RPM, and CPC simulations.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak tersambung ke dokumentasi resmi Google secara real-time bila ada perubahan kebijakan terbaru.",
        "Angka pada simulator hanya contoh pembelajaran, bukan tarif lelang iklan live.",
      ],
      en: [
        "Does not auto-sync with breaking Google policy updates.",
        "Simulator figures are educational examples, not live auction rates.",
      ],
    },
    features: [
      {
        label: { id: "Cari Istilah & Buka Simulator", en: "Search Terms & Open Simulator" },
        description: {
          id: "Glosarium SEO/AdSense/AI dan kalkulator CPM/RPM/CPC.",
          en: "SEO/AdSense/AI glossary and CPM/RPM/CPC simulator.",
        },
        moduleId: "glossary",
      },
    ],
  },
  {
    id: "docs",
    step: "16",
    moduleId: "docs",
    path: "/documentation",
    category: "reference",
    access: "no-login",
    engine: "local",
    name: {
      id: "Dokumentasi Teknis & Deploy",
      en: "Documentation & Deployment",
    },
    summary: {
      id: "Referensi teknis arsitektur aplikasi, SOP micro-tool SEO, batas operasional/penyimpanan data, serta panduan deploy server/cloud.",
      en: "Technical reference covering app architecture, micro-tool SEO SOPs, operational/storage limits, and cloud deployment.",
    },
    whenToUse: {
      id: "Saat ingin memahami alur penyimpanan data (`localStorage` vs server/Firestore), standar pembuatan widget SEO, atau perintah deploy.",
      en: "When checking data storage boundaries (`localStorage` vs server/Firestore), SEO widget SOPs, or deployment commands.",
    },
    howToSteps: {
      id: [
        "Pilih bagian dari sub-menu: Semua Bagian, 01. Cara Pakai & Kasus, 02. Teknis & Batasan, atau 03. Panduan Deploy.",
        "Salin perintah build/deploy atau tinjau checklist operasional sebelum mempublikasikan instance Anda.",
      ],
      en: [
        "Filter sections via sub-nav: All Sections, 01. Usage & Workflows, 02. Specs & Limits, or 03. Deployment Guide.",
        "Copy build/deploy commands and review operational checklists before shipping your instance.",
      ],
    },
    exampleCase: {
      scenario: {
        id: "Developer atau pemilik situs ingin meninjau batas teknis & cara deploy FIGXO.",
        en: "A site owner wants to review technical limits and deployment steps for FIGXO.",
      },
      input: {
        id: "Buka tab `02. Teknis & Batasan` lalu `03. Panduan Deploy`.",
        en: "Open tab `02. Specs & Limits`, then `03. Deployment Guide`.",
      },
      result: {
        id: "Ringkasan jelas mengenai API server-side, keamanan secret, dan checklist deploy.",
        en: "Clear breakdown of server-side APIs, secret handling, and deployment checks.",
      },
    },
    canDo: {
      id: [
        "Menyajikan referensi arsitektur, SOP micro-tool, dan instruksi deploy dalam satu halaman statis tanpa kuota AI.",
        "Menyediakan tombol salin perintah build/run.",
      ],
      en: [
        "Provides architecture notes, micro-tool SOPs, and deploy instructions locally with zero AI quota.",
        "Includes copyable build/run commands.",
      ],
    },
    cannotDo: {
      id: [
        "Tidak mengeksekusi proses deploy otomatis atau membaca env var Cloudflare/server Anda secara live.",
        "Tidak menggantikan dokumentasi resmi penyedia cloud (Cloudflare/Google Cloud/Firebase).",
      ],
      en: [
        "Does not trigger deployments or inspect your live Cloudflare/server environment variables.",
        "Does not replace official Cloudflare, Google Cloud, or Firebase documentation.",
      ],
    },
    features: [
      {
        label: { id: "01. Cara Pakai & Kasus", en: "01. Usage & Workflows" },
        description: { id: "Ringkasan alur kerja modul FIGXO.", en: "Overview of FIGXO module workflows." },
        moduleId: "docs",
        subId: "usage",
      },
      {
        label: { id: "02. Teknis & Batasan", en: "02. Specs & Limits" },
        description: { id: "Detail penyimpanan data, proxy API & batasan.", en: "Storage boundaries, API proxy & limits." },
        moduleId: "docs",
        subId: "specs",
      },
      {
        label: { id: "03. Panduan Deploy", en: "03. Deployment Guide" },
        description: { id: "Perintah build & checklist produksi.", en: "Build commands & production checklist." },
        moduleId: "docs",
        subId: "deploy",
      },
    ],
  },
];

export interface QuickWorkflowPath {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  steps: Array<{
    label: LocalizedText;
    moduleId: SeoModuleId;
    subId?: string;
  }>;
}

export const QUICK_WORKFLOW_PATHS: QuickWorkflowPath[] = [
  {
    id: "new-article",
    title: {
      id: "Alur 1: Buat Artikel Baru yang Kebal AI Overview",
      en: "Flow 1: Ship an AI-Resistant New Article",
    },
    description: {
      id: "Validasi dulu sebelum menulis agar waktu tidak terbuang pada topik zero-click.",
      en: "Validate before drafting so you never waste time on zero-click topics.",
    },
    steps: [
      { label: { id: "Validator Google Trends", en: "Google Trends Validator" }, moduleId: "gtrends", subId: "validator" },
      { label: { id: "Detektor Risiko AI", en: "AI Risk Guard" }, moduleId: "aiguard" },
      { label: { id: "Arsitek Brief", en: "Content Brief Studio" }, moduleId: "brief" },
      { label: { id: "Struktur Internal Link", en: "Internal Link Map" }, moduleId: "links", subId: "internal" },
    ],
  },
  {
    id: "rescue-old",
    title: {
      id: "Alur 2: Selamatkan Artikel Sepi (10–50 Views/Bln)",
      en: "Flow 2: Rescue Low-Traffic Existing Posts",
    },
    description: {
      id: "Audit artikel lama, tambahkan kalkulator/widget interaktif, lalu hubungkan ke pilar.",
      en: "Audit stalled posts, inject an interactive micro-tool, and strengthen internal links.",
    },
    steps: [
      { label: { id: "Portofolio Content Advisors", en: "Content Advisors" }, moduleId: "dashboard" },
      { label: { id: "Bedah Traffic", en: "Traffic Rescue" }, moduleId: "rescue" },
      { label: { id: "Ideator Micro-Tool", en: "Micro-Tool Ideator" }, moduleId: "toolideas" },
      { label: { id: "Generator Widget", en: "Widget Generator" }, moduleId: "adsense", subId: "widget" },
    ],
  },
  {
    id: "domain-ops",
    title: {
      id: "Alur 3: Audit & Monetisasi Portofolio Domain",
      en: "Flow 3: Audit & Monetize Domain Portfolio",
    },
    description: {
      id: "Cek kesehatan teknis domain, susun cetak biru 6 bagian, dan kelola arsip riset multi-AI.",
      en: "Check live domain health, generate a 6-part blueprint, and store multi-AI research.",
    },
    steps: [
      { label: { id: "Stok Domain & Audit", en: "Domain Stock & Audit" }, moduleId: "domains", subId: "inventory" },
      { label: { id: "Instruksi Harian", en: "Daily Instructions" }, moduleId: "daily", subId: "near-adsense" },
      { label: { id: "Cetak Biru Domain", en: "Domain Blueprint" }, moduleId: "blueprint", subId: "form" },
      { label: { id: "AI Vault (Login Gmail)", en: "AI Vault (Google Login)" }, moduleId: "vault", subId: "prompt" },
    ],
  },
];
