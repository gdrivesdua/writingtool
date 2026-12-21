
Berikut adalah **3 templat _prompt_ siap pakai** untuk seluruh _tools_ di **Level 3**.

Berbeda dengan Level 1 dan Level 2 yang hanya mengolah logika statis, _tools_ pada Level 3 ini memanggil **Gemini API** secara langsung. _Prompt_ di bawah ini dirancang agar aplikasi tetap berjalan di satu file HTML (_client-side_) menggunakan _endpoint_ resmi Google Gemini REST API dengan fitur **Structured Outputs (JSON Schema)**, sehingga hasil yang dikembalikan oleh AI selalu konsisten, terstruktur rapi ke dalam tabel atau kartu UI, dan bebas dari teks basa-basi.

Silakan salin (_copy-paste_) setiap blok _prompt_ di bawah ini satu per satu ke [Google AI Studio](https://aistudio.google.com/app/prompts/new_chat/?hl=id):

----------

1. Semantic Keyword & Topic Cluster Generator

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "AI Semantic Keyword & Topic Cluster Generator".

Aplikasi ini terhubung langsung ke Google Gemini REST API (model gemini-2.5-flash) dengan fitur Structured Output (responseMimeType: "application/json") untuk mengelompokkan daftar kata kunci mentah.

Fitur wajib:
1. Pengaturan API Key di bagian atas (dengan penyimpanan otomatis ke localStorage browser agar pengguna tidak perlu menempel ulang, serta link panduan mendapatkan API Key gratis di Google AI Studio).
2. Panel Input:
   - Textarea besar untuk menempelkan daftar kata kunci mentah (hingga ratusan baris kata kunci).
   - Dropdown pilihan bahasa target (Bahasa Indonesia / Bahasa Inggris) dan tujuan konten (Blog/Artikel, E-commerce, atau Layanan/Jasa).
   - Tombol "Cluster Keywords dengan AI" lengkap dengan indikator loading.
3. Panel Output Terstruktur:
   - Meminta Gemini API mengembalikan JSON array berisi kelompok klaster topik. Setiap klaster wajib memiliki: Nama Klaster Topik (Pillar Topic), Search Intent utama (Informational, Commercial, Transactional, atau Navigational), Saran Judul Artikel Utama, dan daftar kata kunci anggota di dalamnya.
   - Tampilkan hasil dalam bentuk kartu-kartu klaster yang rapi dan mudah dibaca, lengkap dengan lencana warna berbeda untuk tiap Search Intent.
   - Tombol "Export ke CSV" agar hasilnya bisa langsung diunduh dan dibuka di Excel/Google Sheets, serta tombol "Copy All".

Pastikan seluruh kode digabung dalam satu file HTML siap pakai dengan desain modern dan bersih.

```

Use code with caution.

----------

2. AI Meta Title, Description & Image Alt-Text Optimizer

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "AI SEO Metadata & Alt-Text Optimizer".

Aplikasi ini menggunakan Google Gemini REST API (model gemini-2.5-flash) yang mendukung input teks maupun gambar (multimodal) dengan Structured Output JSON.

Fitur wajib dengan 2 tab navigasi utama:
0. Pengaturan Gemini API Key di header (disimpan di localStorage browser).

Tab 1: Meta Title & Description Optimizer
- Input Fokus Kata Kunci (Focus Keyword), pilihan Gaya Bahasa/Tone (Informatif, Click-worthy/Penasaran, Profesional, Santai), dan Textarea untuk menempelkan draf artikel atau ringkasan konten.
- Saat tombol "Generate Metadata" diklik, minta Gemini mengembalikan JSON berisi 5 variasi pasangan Meta Title (maksimal 60 karakter) dan Meta Description (maksimal 155 karakter) yang mengandung fokus kata kunci.
- Tampilkan setiap variasi dalam kotak pratinjau mirip hasil pencarian Google lengkap dengan penghitung jumlah karakter dan tombol "Copy Title" & "Copy Description" di masing-masing opsi.

Tab 2: AI SEO Image Alt-Text Generator (Multimodal)
- Area upload gambar (JPG/PNG/WebP) dan input opsional "Konteks Artikel/Kata Kunci".
- Ubah gambar ke format Base64 di browser dan kirim ke Gemini API untuk menganalisis isi visual gambar.
- Minta Gemini mengembalikan JSON berisi 3 opsi teks Alt-Text yang deskriptif, ramah aksesibilitas, dan natural untuk SEO (maksimal 125 karakter), serta saran nama file gambar yang SEO-friendly (contoh: kopi-susu-gula-aren.webp).

Gabungkan seluruh kode dalam satu file HTML tunggal yang responsif menggunakan Tailwind CSS via CDN.

```

Use code with caution.

----------

3. Content Outline & FAQ Generator (Search Intent Driven)

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "AI SEO Content Brief & FAQ Generator".

Aplikasi ini terhubung ke Google Gemini REST API (model gemini-2.5-flash) menggunakan Structured Output JSON untuk menyusun kerangka artikel yang komprehensif.

Fitur wajib:
1. Header dengan input Gemini API Key (tersimpan otomatis di localStorage).
2. Form Input:
   - Input Kata Kunci Utama (Main Keyword).
   - Input Kata Kunci Turunan / LSI (opsional).
   - Dropdown Target Panjang Artikel (Singkat ~800 kata, Standar ~1500 kata, Mendalam/Pillar ~2500+ kata) dan Bahasa (Indonesia / Inggris).
3. Output Terstruktur dari Gemini (wajib berformat JSON lalu dirender ke UI):
   - Analisis Target Audiens & Search Intent.
   - 3 Ide Judul H1 yang menarik.
   - Kerangka Heading Lengkap (hierarki H2 dan sub-poin H3) beserta poin-poin singkat tentang apa yang harus dibahas penulis di setiap bagian dan estimasi jumlah kata per bagian.
   - Daftar Entitas & Kata Kunci Semantik yang wajib diselipkan di dalam artikel.
   - Bagian FAQ (5 pertanyaan yang paling sering dicari pengguna terkait topik tersebut beserta jawaban ringkasnya).
4. Tombol "Copy sebagai Markdown" (untuk langsung ditempel ke Google Docs/Notion) dan tombol "Copy JSON-LD FAQ Schema" khusus untuk bagian FAQ-nya agar siap dipasang di halaman web.

Buat seluruh aplikasi dalam satu file HTML dengan antarmuka bersih menggunakan Tailwind CSS via CDN.

```

Use code with caution.

----------

Tips Penting saat Menjalankan Tools Level 3:

1.  **Keamanan API Key:** Karena aplikasi ini berjalan murni di _browser_ (_client-side_), kolom input API Key sengaja dibuat agar setiap pengguna (atau tim internal Anda) memasukkan kunci API mereka sendiri yang disimpan secara lokal di _browser_ (`localStorage`). Jangan menanamkan (_hardcode_) API Key pribadi Anda di dalam kode HTML jika situs ini nantinya dipublikasikan secara umum.
2.  **Kecepatan & Biaya:** Model `gemini-2.5-flash` dipilih pada _prompt_ di atas karena sangat cepat merespons, mendukung input gambar (_multimodal_), dan memiliki kuota gratis (_free tier_) yang sangat mencukupi di Google AI Studio untuk pemakaian harian.


Saat membuat fitur AI baru ini, wajib ikuti pola fallback prompt yang sudah ada di proyek:

1. Gunakan `AiErrorNotice` (dari `./AiErrorNotice`) untuk menampilkan pesan error saat request `/api/*` Gemini gagal (termasuk error API key 403, kuota 429, server sibuk 503, atau koneksi terputus), lengkap dengan `onRetry`, `isRetrying`, dan `onDismiss`.
2. Di bagian terbawah komponen halaman/lab ini, wajib pasang `AiPromptBridgeBox` (dari `./AiPromptBridgeBox`) dengan:
   - `toolLabel`: nama fitur yang jelas dan sesuai bahasa UI (`useUiLanguage().tr(...)`).
   - `buildPrompt`: fungsi yang otomatis merakit prompt lengkap, siap pakai, dan bilingual (mengikuti bahasa UI ID/EN) dari seluruh state input user saat itu (termasuk nilai default yang masuk akal jika form belum lengkap), ditambah instruksi format output agar user tinggal tempel ke ChatGPT/Claude/Gemini/Perplexity.
   - Jika terjadi error Gemini (`errorMsg` terisi), arahkan user secara halus ke kotak Salin Prompt di bawah (dan bila perlu buka otomatis kotak tersebut / sediakan tombol "Lihat Prompt Siap Salin").
3. Jangan membuat data mock palsu saat Gemini API gagal; biarkan user tetap produktif lewat tombol Retry dan `AiPromptBridgeBox`.
4. Pastikan semua teks UI mendukung dwibahasa (`useUiLanguage().tr(id, en)`) dan gunakan `apiFetch` dari `../utils/turnstileClient` untuk memanggil endpoint `/api/*`.