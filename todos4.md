
Berbeda dengan Level 1–3 yang berjalan murni di _browser_, kelima _tools_ di **Level 4** terhalang aturan keamanan _browser_ (**CORS** dan _X-Frame-Options_) atau pembatasan _scraping_ mesin pencari. Oleh karena itu, setiap _prompt_ di bawah ini dirancang dengan arsitektur **Full-Stack Ringan (Frontend HTML + Backend Serverless Proxy/API)**.

Anda dapat menempelkan _prompt_ ini ke [Google AI Studio](https://aistudio.google.com/app/prompts/new_chat/?hl=id) untuk mendapatkan dua bagian kode sekaligus: **kode Frontend** (HTML/Tailwind/JS) dan **kode Backend** (Node.js / Cloudflare Workers) yang bisa Anda _deploy_ gratis ke **Cloudflare Workers** atau **Vercel**.

Silakan salin (_copy-paste_) setiap blok _prompt_ di bawah ini satu per satu:

----------

1. Heading Structure (H1–H6) & On-Page Extractor

text

```
Buatkan kode lengkap aplikasi web "Competitor Heading Structure (H1–H6) Extractor" yang terdiri dari 2 bagian terpisah:
1. Kode Backend (Cloudflare Worker / Node.js Serverless Function) untuk melewati blokir CORS.
2. Kode Frontend single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript).

Spesifikasi Backend:
- Menerima parameter query "?url=https://..." dengan header CORS terbuka (Access-Control-Allow-Origin: *).
- Melakukan fetch ke URL target dengan User-Agent browser modern dan mengembalikan teks mentah HTML halaman tersebut (tangani error timeout atau status 403/404 dengan rapi).

Spesifikasi Frontend:
- Input URL halaman kompetitor dan input konfigurasi URL Backend Proxy (disimpan di localStorage, serta sediakan mode fallback "Paste Source HTML Manual" jika backend belum dipasang).
- Menggunakan DOMParser untuk membedah HTML yang diambil dan mengekstrak seluruh tag <h1> sampai <h6> secara berurutan.
- Menampilkan kerangka heading dalam bentuk pohon hierarki berjenjang (indented tree view) lengkap dengan lencana H1, H2, H3, dll.
- Menampilkan peringatan audit cepat: jika tidak ada H1, jika H1 lebih dari satu, atau jika ada urutan heading yang melompat (misal H2 langsung ke H4).
- Tombol "Copy Outline as Markdown" dan "Export CSV".

```

Use code with caution.

----------

2. Open Graph (OG) & Social Media Card Previewer

text

```
Buatkan kode lengkap aplikasi web "Open Graph & Social Card Live Previewer" yang terdiri dari:
1. Kode Backend (Cloudflare Worker / Vercel Serverless) untuk mengambil metadata URL tanpa terkena blokir CORS.
2. Kode Frontend single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript).

Spesifikasi Backend:
- Menerima parameter "?url=..." dan melakukan fetch HTML halaman dengan User-Agent bot sosial media (seperti "Twitterbot/1.0" atau "facebookexternalhit/1.1") agar server target merender meta tag Open Graph secara penuh.
- Mengembalikan isi HTML mentah dengan header CORS terbuka.

Spesifikasi Frontend:
- Input URL target dan pengaturan endpoint Backend Proxy (simpan di localStorage).
- Mengekstrak seluruh tag <title>, <meta name="description">, <meta property="og:..."> (og:title, og:description, og:image, og:url, og:site_name), dan <meta name="twitter:..."> menggunakan DOMParser.
- Menampilkan simulasi kartu pratinjau visual secara bersamaan untuk:
  1. X / Twitter Summary Large Image Card
  2. Facebook / LinkedIn Link Share Preview
  3. WhatsApp Link Preview
- Menampilkan tabel inspeksi seluruh meta tag yang ditemukan beserta peringatan merah jika gambar og:image kosong atau ukurannya berpotensi gagal dimuat.

```

Use code with caution.

----------

3. HTTP Status & Redirect Chain Checker

text

```
Buatkan kode lengkap aplikasi web "Bulk HTTP Status & Redirect Chain Checker" yang terdiri dari:
1. Kode Backend (Cloudflare Worker atau Node.js) untuk melacak setiap lompatan redirect.
2. Kode Frontend single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript).

Spesifikasi Backend:
- Menerima request POST berisi daftar URL (maksimal 20 URL per batch).
- Untuk setiap URL, lakukan loop fetch menggunakan opsi { redirect: 'manual' } (maksimal 10 lompatan/hops) untuk mencatat setiap langkah pengalihan secara detail: URL tiap tahap, HTTP Status Code (200, 301, 302, 307, 308, 404, 500), header "Location" tujuan berikutnya, dan waktu respons (ms).
- Mengembalikan hasil dalam format JSON terstruktur dengan header CORS terbuka.

Spesifikasi Frontend:
- Textarea input untuk menempelkan banyak URL sekaligus (satu URL per baris) dan pengaturan URL endpoint Backend API (simpan di localStorage).
- Menampilkan hasil dalam tabel interaktif yang menampilkan: URL Awal, Status Akhir (dengan lencana warna Hijau untuk 200, Kuning/Biru untuk 301/302, Merah untuk 404/500), Total Lompatan (Hops), dan URL Tujuan Akhir.
- Fitur klik/expand pada setiap baris untuk melihat alur visual rantai pengalihan lengkap (misal: http:// -> [301] -> https:// -> [302] -> https://www. -> [200]), lengkap dengan peringatan jika terjadi Redirect Loop atau rantai redirect lebih dari 2 kali.
- Tombol "Export Hasil ke CSV".

```

Use code with caution.

----------

4. Google Autocomplete & People Also Ask (PAA) Keyword Scraper

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Google Autocomplete & PAA Keyword Miner" yang terintegrasi dengan API SERP pihak ketiga (seperti SerpApi atau Serper.dev) atau endpoint proxy kustom.

Fitur wajib:
1. Panel Konfigurasi API di bagian atas (tersimpan otomatis di localStorage):
   - Pilihan penyedia sumber data: "Serper.dev API (Recommended/Murah)", "SerpApi", atau "Custom JSON Proxy Endpoint".
   - Input API Key yang sesuai.
2. Form Pencarian Riset Kata Kunci:
   - Input Kata Kunci Utama (Seed Keyword).
   - Dropdown Negara/Lokasi (Indonesia - id, United States - us, dll.) dan Bahasa (id / en).
   - Checkbox opsi ekspansi otomatis: "Tambahkan awalan kata tanya (apa, bagaimana, kenapa, cara, kapan, harga, terbaik)" untuk menggali lebih banyak ide kata kunci.
3. Panel Hasil Terstruktur (dalam 3 kolom atau tab):
   - Kolom 1: Google Autocomplete Suggestions (daftar saran pencarian otomatis).
   - Kolom 2: People Also Ask / PAA (daftar pertanyaan yang sering diajukan pengguna di hasil pencarian).
   - Kolom 3: Related Searches (pencarian terkait di bagian bawah halaman Google).
4. Fitur seleksi kata kunci (checkbox pada tiap kata kunci) dengan tombol "Copy Selected Keywords" dan "Download All as CSV".

Gunakan Tailwind CSS via CDN dan pastikan seluruh kode frontend berada dalam satu file HTML yang responsif.

```

Use code with caution.

----------

5. Mobile-Friendly & Googlebot User-Agent Previewer

text

```
Buatkan kode lengkap aplikasi web "Googlebot User-Agent & Mobile Rendering Previewer" yang terdiri dari:
1. Kode Backend (Cloudflare Worker / Node.js Proxy) yang menyamar sebagai Googlebot.
2. Kode Frontend single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript).

Spesifikasi Backend:
- Menerima parameter "?url=..." dan "?ua=mobile|desktop".
- Mengirim permintaan HTTP dengan header User-Agent resmi Google:
  * Mobile: "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
  * Desktop: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
- Menyuntikkan tag <base href="[URL_TARGET]"> ke dalam tag <head> HTML hasil fetch (agar seluruh file CSS, gambar, dan font eksternal tetap termuat dengan benar), serta menghapus meta tag atau script frame-buster yang memblokir tampilan.

Spesifikasi Frontend:
- Input URL target, tombol toggle "Googlebot Smartphone (375x812)" vs "Googlebot Desktop (1280x800)", dan pengaturan endpoint Backend Proxy.
- Menampilkan hasil render HTML yang diterima backend di dalam elemen <iframe srcdoc="..."> berbingkai perangkat (device mockup) agar bebas dari pemblokiran X-Frame-Options situs target.
- Tab kedua bernama "Raw HTML & Header" untuk memeriksa apakah server target melakukan Dynamic Rendering atau memblokir Googlebot.

```

Use code with caution.

----------

Panduan Singkat Deployment Backend Level 4 (Gratis):

Agar kode _backend_ yang dihasilkan oleh AI Studio untuk _tools_ nomor 1, 2, 3, dan 5 dapat langsung digunakan tanpa biaya sewa _server_ bulanan:

1.  Buat akun gratis di [Cloudflare](https://www.cloudflare.com/) dan buka menu **Workers & Pages** -> **Create Worker**.
2.  Hapus kode bawaan, lalu tempelkan bagian **Kode Backend** yang dihasilkan oleh Google AI Studio, lalu klik **Deploy**.
3.  Anda akan mendapatkan URL publik (contoh: `https://workers.dev`).
4.  Tempelkan URL Worker tersebut ke kolom pengaturan endpoint di aplikasi _Frontend_ HTML Anda, dan _tool_ pun siap digunakan secara penuh.


Saat membuat fitur AI baru ini, wajib ikuti pola fallback prompt yang sudah ada di proyek:

1. Gunakan `AiErrorNotice` (dari `./AiErrorNotice`) untuk menampilkan pesan error saat request `/api/*` Gemini gagal (termasuk error API key 403, kuota 429, server sibuk 503, atau koneksi terputus), lengkap dengan `onRetry`, `isRetrying`, dan `onDismiss`.
2. Di bagian terbawah komponen halaman/lab ini, wajib pasang `AiPromptBridgeBox` (dari `./AiPromptBridgeBox`) dengan:
   - `toolLabel`: nama fitur yang jelas dan sesuai bahasa UI (`useUiLanguage().tr(...)`).
   - `buildPrompt`: fungsi yang otomatis merakit prompt lengkap, siap pakai, dan bilingual (mengikuti bahasa UI ID/EN) dari seluruh state input user saat itu (termasuk nilai default yang masuk akal jika form belum lengkap), ditambah instruksi format output agar user tinggal tempel ke ChatGPT/Claude/Gemini/Perplexity.
   - Jika terjadi error Gemini (`errorMsg` terisi), arahkan user secara halus ke kotak Salin Prompt di bawah (dan bila perlu buka otomatis kotak tersebut / sediakan tombol "Lihat Prompt Siap Salin").
3. Jangan membuat data mock palsu saat Gemini API gagal; biarkan user tetap produktif lewat tombol Retry dan `AiPromptBridgeBox`.
4. Pastikan semua teks UI mendukung dwibahasa (`useUiLanguage().tr(id, en)`) dan gunakan `apiFetch` dari `../utils/turnstileClient` untuk memanggil endpoint `/api/*`.