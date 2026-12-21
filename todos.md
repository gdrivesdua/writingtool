
Berikut hasil evaluasi menyeluruh terhadap **21 rute**, **25 komponen**, serta seluruh endpoint /api/* di kode saat ini.

----------

## 1. Halaman, Bagian Halaman, atau Fitur yang Idealnya Ada (Belum Ada)

### A. Prioritas Tinggi (Keamanan, Kuota & Kepatuhan)

1.  DONE **Rate Limiting, Batas Panjang Karakter (maxLength), & Proteksi Bot (Turnstile)**
    
    -   Aktif di `functions/api/[[path]].ts` dan `server.ts` (`serverSecurity.ts`) lewat aturan terpusat di `functions/api/_lib/security.ts`: rate limit global per-IP (120/menit termasuk 404/405), health (60/menit), lookup (15/menit & 60/10menit), AI publik (8/menit & 30/10menit), dan Vault (20/menit/IP, 12/menit & 40/10menit/UID), batas ukuran payload berbasis stream UTF-8 (tahan `Transfer-Encoding: chunked`), validasi query string & seluruh field body (panjang, tipe, enum, rentang angka, `trendItems`, `articlesList`, `answers`, `history`, `preferredModel`), serta verifikasi Turnstile opsional.
        
2.  DONE **Verifikasi Token Login di Server untuk Endpoint Vault**
    
    -   Endpoint `/api/vault/synthesize` & `/api/vault/consult` kini memvalidasi token autentikasi Firebase RS256 (`Authorization: Bearer ...`) di sisi server baik pada Cloudflare Pages Functions (`functions/api/[[path]].ts`) maupun Express (`server.ts` via `serverSecurity.ts`).
        
3.  DONE **Banner Cookie Consent / CMP (untuk AdSense & GA4)**
    
    -   Penting jika ada pengunjung dari wilayah EEA/UK/Swiss agar sesuai GDPR & Google Consent Mode.
        
4.  DONE **Halaman Terms of Service (/terms) Terpisah**
    
    -   Saat ini Ketentuan Layanan digabung ke /disclaimer. Memisahkannya membuat struktur legal lebih rapi dan mudah diverifikasi mitra/pengiklan.
        
5.  **Form Kontak Berbasis Server (Backend / Formspree / Email API)**
    
    -   Form di /contact saat ini hanya membuka aplikasi email (mailto:). Guest di desktop yang tidak mengatur aplikasi email default sering gagal mengirim pesan.
        

### B. Prioritas Menengah (UX, SEO & Ketahanan Data Guest)

6.  DONE **Halaman 404 Khusus**
    
    -   public/_redirects me-rewrite semua path ke /index.html (status 200), dan getPageSeoByPath() langsung jatuh ke dashboard untuk URL acak—berpotensi memicu soft 404 di Google Search Console.
        
7.  DONE **Backup & Restore Workspace Lengkap (Export / Import JSON)**
    
    -   Tersedia modal **Backup & Restore Workspace (JSON)** di header, footer, dan Quick Jump (`Ctrl+K`) untuk ekspor 1-klik (`figxo-backup-YYYY-MM-DD.json`) dan restore tervalidasi (mode **Ganti Workspace** atau **Gabungkan/Merge**, opsi sertakan preferensi UI, validasi format/versi/ukuran/allowlist kunci, tanpa menyentuh izin cookie perangkat).
        
8.  DONE **Riwayat Hasil AI (History Log) di localStorage**
    
    -   Saat guest pindah halaman atau me-refresh browser, hasil analisis AI di berbagai Lab belum punya panel riwayat lintas sesi untuk dibuka ulang/dibandingkan.
        
9.  DONE **Pencarian Global / Quick Jump (Ctrl+K)**
    
    -   Dengan 21 halaman & banyak sub-tab, dialog lompat cepat membantu user berpindah fitur tanpa mencari manual di sidebar.
        
10.  DONE **Halaman Metodologi / Editorial Policy & Changelog**
    
    -   Menjelaskan secara transparan rumus estimasi RPM/AI Risk serta catatan pembaruan tool (menambah bobot E-E-A-T).
        

### C. Fitur Pelengkap untuk Publisher/SEO

11.  **Validator/Generator Teknis Cepat (non-AI):**  robots.txt, sitemap.xml, dan Schema JSON-LD checker.
    
12.  **SERP Snippet & Meta Title/Description Previewer** langsung (hitung panjang piksel/karakter tanpa memanggil Gemini).
    
13.  DONE **Pembersihan file CV pribadi** di public/assets/aistudio/ sebelum push/deploy publik (agar file PDF berdata pribadi tidak dapat diunduh bebas).
    
14.  DONE **Pesan error ramah khusus kuota (429) + tombol Retry / status koneksi** di tiap lab AI (serta opsi Bring Your Own Key di sisi klien jika kelak ingin opsi kuota mandiri).
    

----------

## 2. Semua Kemungkinan Input / Ketikan Variabel oleh Guest Users

Semua input di bawah diambil langsung dari komponen yang dirender di aplikasi.

### A. Kontrol Global (Muncul di Semua Halaman)

Lokasi

Jenis Input

Variabel / Keterangan

Header / Pengaturan Tampilan (App.tsx)

range (0–100)

Kontras huruf (uiPrefs.fontContrast)

AiPromptBridgeBox  (muncul di 14 halaman alat/glosarium)

checkbox

Opsi pengaturan prompt bridge

AiPromptBridgeBox

textarea

Teks prompt kustom yang dapat diedit/diketik (promptText) sebelum disalin

### B. Halaman Publik (Bisa Diakses & Diisi oleh Guest)

#### 1. / — Content Advisors (SurvivalDashboard.tsx) — 11 input

-   number: Target Penghasilan Bersih / Bulan (config.targetMonthlyIdr)
    
-   select: Preset Niche & Pasar Pembaca (config.selectedPreset)
    
-   number: Rata-rata RPM Halaman Saat Ini (config.avgRpmIdr)
    
-   number: Rata-rata PV/Artikel (config.avgViewsPerArticle)
    
-   number: Artikel Produktif (config.activeArticlesCount)
    
-   text: Pencarian artikel portofolio (searchQuery)
    
-   text: Judul Artikel baru (newTitle)
    
-   url: URL Artikel baru, opsional (newUrl)
    
-   text: Niche artikel baru (newNiche)
    
-   select: Bahasa artikel baru (newLanguage)
    
-   number: PV/Bln artikel baru (newViews)
    

#### 2. /ai-replacement-guard — AI Replacement Guard (AiReplacementGuardLab.tsx) — 6 input

-   text: Judul Rencana Artikel / Topik (title)
    
-   text: Kata Kunci Target Google Search, opsional (targetKeyword)
    
-   text: Niche Blog (niche)
    
-   select: Bahasa Target (language)
    
-   checkbox: Opsi tambahan/mode pemeriksaan
    
-   textarea: Outline / Draft Konten yang Direncanakan, opsional (draftContent)
    

#### 3. /traffic-rescue — Traffic Rescue Lab (TrafficRescueLab.tsx) — 8 input

-   select: Pilih dari Portofolio, opsional (selectedArticle)
    
-   text: Judul Artikel Saat Ini (title)
    
-   url: URL Publikasi, opsional (url)
    
-   text: Niche / Topik (niche)
    
-   select: Bahasa Target (language)
    
-   number: Pembaca / Bulan Saat Ini (monthlyViews)
    
-   number: Estimasi RPM (currentRpmIdr)
    
-   textarea: Cuplikan Isi / Subheading H2–H3, opsional (contentSnippet)
    

#### 4. /google-trends-validator — Google Trends Validator (GoogleTrendsValidatorLab.tsx) — 7 input

-   select: Wilayah Trends (bagian balance/planner) (geo)
    
-   text: Niche yang Sama (balanceNiche)
    
-   text: Topik Lonjakan Harian / Spike (spikeTopic)
    
-   text: Topik Evergreen / Pilar Hub (evergreenTopic)
    
-   select: Wilayah Data Google Trends (bagian feed/rekomendasi) (geo)
    
-   text: Niche Blog Anda (niches)
    
-   textarea: Daftar Ide / Kata Kunci Artikel, 1 ide per baris (ideasInput)
    

#### 5. /trend-radar — Trend Radar (TrendRadarLab.tsx) — 3 input

-   text: Niche atau Irisan Topik yang Ingin Dipindai (niche)
    
-   select: Target Pasar Pembaca (market)
    
-   select: Lensa Analisis (focus)
    

#### 6. /adsense-lab — AdSense & Widget Lab (AdSenseMonetizationLab.tsx) — 6 input

-   text: Daftar Niche (pisahkan koma) (niches)
    
-   select: Strategi Bahasa Blog (primaryLanguage)
    
-   textarea: Ide Kalkulator / Utilitas Interaktif (widgetIdea)
    
-   input text: Niche Artikel widget (widgetNiche)
    
-   select: Bahasa UI Widget (widgetLang)
    
-   checkbox: Item checklist kesiapan AdSense
    

#### 7. /micro-tool-ideas — Micro-Tool Opportunity Lab (MicroToolOpportunityLab.tsx) — 6 input

-   text: Nama Domain atau Subdomain, opsional (domainOrSubdomain)
    
-   select: Pilihan domain cepat dari stok
    
-   text: Topik / Tema Blog atau Niche, opsional (topicTheme)
    
-   text: Judul Artikel Tertentu, opsional (articleTitle)
    
-   select: Pasar & Bahasa (marketLanguage)
    
-   select: Fokus Prioritas Tool (goalFocus)
    

#### 8. /content-brief — Content Brief Studio (ContentBriefStudio.tsx) — 4 input

-   textarea: Topik / Judul Rencana Artikel (topic)
    
-   text: Niche Utama (niche)
    
-   text: Target Pembaca Spesifik (targetAudience)
    
-   text: Fokus Monetisasi AdSense (monetizationGoal)
    

#### 9. /link-architect — Link Architect (LinkArchitectLab.tsx) — 15 input

-   select: Model Arsitektur Silo (architectureModel)
    
-   text: Artikel Pilar / Money Page Target, opsional (targetPillar)
    
-   textarea: Tambahan Daftar Judul Artikel Lain, 1 per baris (extraArticlesText)
    
-   checkbox: Pilihan artikel/opsi internal link
    
-   text: Nama Blog (blogName)
    
-   url: Domain Utama (domainUrl)
    
-   text: Nama Penulis (writerName)
    
-   text: Kredensial / Bio Singkat Penulis (writerRole)
    
-   text: Judul Artikel Contoh (sampleTitle)
    
-   text: Slug URL contoh (sampleSlug)
    
-   text: Tags, pisahkan koma (sampleTags)
    
-   select: Fokus Strategi jaringan (networkMode)
    
-   text: Daftar Blog yang Dikelola Sendiri (ownBlogsDescription)
    
-   text: Profil Calon Partner Blog Lain (partnerProfile)
    
-   text: Tujuan Utama Jaringan (collaborationGoal)
    

#### 10. /domain-stock — Domain Stock (DomainStockPage.tsx) — 14 input utama + 2 modal

-   text: Cek umur domain live (checkDomainInput, memanggil /api/domains/check-age)
    
-   text: Pencarian tabel domain (searchQuery)
    
-   select: Filter ekstensi (extensionFilter), niche (nicheFilter), riwayat kedaluwarsa (expiryHistoryFilter), risiko (riskFilter), urutan (sortBy), status (statusFilter), ketahanan AI (aiResilienceFilter), tracker (trackerFilter)
    
-   textarea: Tempel baris CSV lengkap atau daftar nama domain (bulkInput)
    
-   checkbox: Ganti data yang ada saat impor (replaceExistingOnImport)
    
-   text: Tambah cepat satu domain (quickSingleDomain)
    
-   select: Ubah status per baris domain (item.status)
    
-   **Modal GscImportModal (3 input):**
    
    -   select: Domain Default (fallbackDomain)
        
    -   file: Unggah File CSV / JSON dari GSC
        
    -   textarea: Tempel teks CSV/JSON GSC (rawText)
        
-   **Modal SerpCheckModal (13 input):**
    
    -   number: Jumlah URL Terindeks site: (indexedStr), Posisi Branded Query 1–100 (brandedPosStr)
        
    -   text: Keyword Utama yang Diuji (mainKeyword)
        
    -   select: Muncul AI Overview? (hasAiOverview)
        
    -   textarea: Catatan Posisi Momentum (momentumNotes)
        
    -   number: Terindeks GSC (gscIndexedStr), Submitted Sitemap GSC (gscSubmittedStr), Rata-rata Posisi GSC (gscAvgPosStr), Klik 28 Hari (gscClicksStr), Tayangan 28 Hari (gscImprStr)
        
    -   text: Top Query GSC (gscTopQuery)
        
    -   date: Tanggal Cek SERP Terakhir (lastSerpCheckAt)
        
    -   select: Checkpoint Progres Level 0–5 (manualOverride)
        

#### 11. /domain-blueprint — Domain Future Blueprint (DomainFutureBlueprintLab.tsx) — 4 input

-   text: Nama Domain (domainInput)
    
-   select: Target Pasar, opsional (marketOverride)
    
-   text: Petunjuk Niche / Konsep, opsional (nicheHint)
    
-   text: Catatan / Kendala Tambahan, opsional (extraContext)
    

#### 12. /daily-instructions — Daily Instructions (DailyInstructionsPage.tsx) — 2 input

-   select: Fokus antrean (queueFocus)
    
-   select: Domain target prompt (promptTargetDomain)
    

#### 13. /glossary — Glossary (GlossaryPage.tsx) — 7 input

-   number: Jumlah Pageviews Saat Ini (simPageviews), Iklan Terlihat / Halaman 1–8 (simAdSlotsPerPage), eCPM Impresi (simImpressionCpmIdr), Jumlah Klik Iklan (simClicks), Rata-rata CPC per Klik (simCpcIdr)
    
-   text: Pencarian istilah (searchQuery)
    
-   checkbox: Filter istilah/opsi tampilan
    

#### 14. /how-to — How To Guide (HowToPage.tsx) — 2 input

-   text: Pencarian panduan (searchQuery)
    
-   select: Filter akses (accessFilter)
    

#### 15. /contact — Contact (TrustPages.tsx) — 3 input

-   text: Nama Anda (name)
    
-   select: Topik (topic)
    
-   textarea: Pesan wajib isi (message)
    

----------

### C. Halaman Tanpa Input Ketikan (Klik / Navigasi / Baca Saja)

-   /tool-picker-quiz (UseCaseQuizPage.tsx) — pilihan jawaban berbasis tombol
    
-   /docs (DocumentationPage.tsx) — navigasi & baca dokumentasi
    
-   /about, /privacy-policy, /disclaimer (TrustPages.tsx) — halaman statis informasional
    

----------

### D. Halaman / Modal Terkunci Login (Tidak Bisa Diisi Guest Biasa)

-   **/domain-ai-vault (DomainAiVaultPage.tsx — 16 input):** pencarian (searchQuery), 3 filter select (filterDomain, filterCategory, filterState), input/select draft.domain, draft.title, draft.category, draft.reviewState, tagsInput, draft.promptText, draft[activeTabMeta.field], synthesisModel, draft.geminiSynthesis, draft.personalNotes, consultInput.
    
-   **AllowedEmailsModal.tsx (2 input):**  email (newEmail) dan text catatan singkat (newNote).
    

(Catatan: Untuk guest yang iseng memanggil langsung API tanpa lewat UI, seluruh input pada endpoint /api/* di functions/api/[[path]].ts saat ini perlu diberi batas panjang & rate limiting.)

Jika Anda ingin saya langsung mengeksekusi salah satu prioritas di atas (misalnya menambah **rate limit + maxLength**, **auth server untuk Vault**, **halaman Terms terpisah**, **halaman 404**, atau **menghapus PDF CV di public/**), beri tahu mana yang ingin didahulukan.