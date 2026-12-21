
Berikut adalah **7 templat _prompt_ siap pakai** untuk seluruh _tools_ di **Level 1**. Semua _prompt_ dirancang khusus untuk fitur **Build** (atau _code generation_) di [Google AI Studio](https://aistudio.google.com/welcome) agar menghasilkan aplikasi web _single-file_ (HTML, CSS/Tailwind, dan JavaScript murni) yang bersih, responsif, dan langsung berjalan di _browser_ tanpa _server_.

Anda tinggal menyalin (_copy-paste_) setiap blok _prompt_ di bawah ini satu per satu ke [Google AI Studio](https://aistudio.google.com/app/prompts/new_chat/?hl=id):

----------

1. Word, Character & Reading Time Counter (+ Keyword Density)

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "SEO Word & Keyword Density Counter". 

Fitur wajib:
1. Area teks besar (textarea) di sisi kiri untuk menempelkan artikel, lengkap dengan tombol "Paste", "Clear", dan "Copy Text".
2. Panel statistik real-time di sisi kanan yang menampilkan:
   - Total Kata (Words)
   - Total Karakter (dengan spasi & tanpa spasi)
   - Jumlah Kalimat & Paragraf
   - Estimasi Waktu Baca (asumsi 200 kata/menit) & Waktu Bicara (130 kata/menit).
3. Fitur Analisis Kepadatan Kata Kunci (Keyword Density):
   - Tab untuk melihat Top 10 kata kunci 1-kata, 2-kata (bigram), dan 3-kata (trigram) beserta jumlah kemunculan dan persentasenya.
   - Sediakan filter bawaan untuk mengabaikan kata sambung umum (stop words) bahasa Indonesia dan bahasa Inggris.
4. Desain modern, minimalis, mode terang (clean UI), dan responsif untuk mobile maupun desktop. Pastikan seluruh kode berada dalam satu file HTML yang siap dijalankan.

```

Use code with caution.

----------

2. Text Case & SEO Slug Converter

text

```
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "SEO Slug & Text Case Converter".

Fitur wajib:
1. Input teks utama di bagian atas untuk mengetik atau menempelkan judul artikel/teks massal (mendukung multi-baris).
2. Bagian SEO Slug Generator:
   - Secara otomatis mengubah teks input menjadi URL slug yang bersih (huruf kecil semua, spasi dan tanda baca diubah menjadi tanda hubung "-", menghapus karakter khusus/simbol, dan mencegah tanda hubung ganda "--").
   - Opsi checkbox: "Hapus kata sambung umum (stop words Indonesia & Inggris)" dan "Hapus angka".
   - Tombol "Copy Slug" dengan notifikasi visual saat berhasil disalin.
3. Bagian Text Case Converter (tombol cepat untuk mengubah teks input menjadi):
   - Title Case (Huruf Besar di Awal Setiap Kata Utama)
   - Sentence case
   - UPPERCASE
   - lowercase
   - snake_case & camelCase
4. Desain antarmuka bersih, cepat, dan seluruh kode digabung dalam satu file HTML siap pakai.

```

Use code with caution.


Saat membuat fitur AI baru ini, wajib ikuti pola fallback prompt yang sudah ada di proyek:

1. Gunakan `AiErrorNotice` (dari `./AiErrorNotice`) untuk menampilkan pesan error saat request `/api/*` Gemini gagal (termasuk error API key 403, kuota 429, server sibuk 503, atau koneksi terputus), lengkap dengan `onRetry`, `isRetrying`, dan `onDismiss`.
2. Di bagian terbawah komponen halaman/lab ini, wajib pasang `AiPromptBridgeBox` (dari `./AiPromptBridgeBox`) dengan:
   - `toolLabel`: nama fitur yang jelas dan sesuai bahasa UI (`useUiLanguage().tr(...)`).
   - `buildPrompt`: fungsi yang otomatis merakit prompt lengkap, siap pakai, dan bilingual (mengikuti bahasa UI ID/EN) dari seluruh state input user saat itu (termasuk nilai default yang masuk akal jika form belum lengkap), ditambah instruksi format output agar user tinggal tempel ke ChatGPT/Claude/Gemini/Perplexity.
   - Jika terjadi error Gemini (`errorMsg` terisi), arahkan user secara halus ke kotak Salin Prompt di bawah (dan bila perlu buka otomatis kotak tersebut / sediakan tombol "Lihat Prompt Siap Salin").
3. Jangan membuat data mock palsu saat Gemini API gagal; biarkan user tetap produktif lewat tombol Retry dan `AiPromptBridgeBox`.
4. Pastikan semua teks UI mendukung dwibahasa (`useUiLanguage().tr(id, en)`) dan gunakan `apiFetch` dari `../utils/turnstileClient` untuk memanggil endpoint `/api/*`.