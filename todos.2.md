Berikut adalah 6 templat prompt siap pakai untuk seluruh tools di Level 2.
Berbeda dengan Level 1 yang murni memakai JavaScript standar, prompt di Level 2 ini secara spesifik menginstruksikan Google AI Studio untuk memuat library pihak ketiga tepercaya (via CDNJS/jsDelivr) serta memanfaatkan HTML5 <canvas> dan FileReader API agar pemrosesan file tetap berjalan 100% di browser pengguna (tanpa biaya server dan sangat aman untuk privasi data).
Silakan salin (copy-paste) setiap blok prompt di bawah ini satu per satu ke Google AI Studio:

1. Diff Checker (Text & Article Compare)

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "SEO Content Diff Checker".

Gunakan library "diff-match-patch" atau "jsdiff" (load via CDNJS/jsDelivr) untuk membandingkan dua versi artikel secara akurat.

Fitur wajib:
1. Dua kolom textarea berdampingan di bagian atas: "Teks Asli (Original)" di kiri dan "Teks Revisi (Modified)" di kanan, lengkap dengan tombol "Clear" di masing-masing kolom.
2. Pilihan mode perbandingan: Per Kata (Word-level), Per Baris (Line-level), atau Per Karakter (Character-level).
3. Panel hasil perbandingan di bagian bawah:
   - Menampilkan teks gabungan atau berdampingan dengan sorotan warna yang jelas (latar hijau muda untuk penambahan teks, latar merah muda dengan coretan/strikethrough untuk teks yang dihapus).
   - Menampilkan ringkasan statistik perubahan: Jumlah kata ditambahkan, jumlah kata dihapus, dan persentase kemiripan (similarity score).
4. Desain modern, bersih, mode terang, dan responsif. Pastikan seluruh kode digabung dalam satu file HTML siap jalan.
Use code with caution.

2. HTML to Markdown & Clean Text Converter

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Docs to Clean HTML & Markdown Converter".

Gunakan library "Turndown" (load via CDN) dan DOMParser bawaan browser untuk membersihkan format berantakan dari Google Docs atau Microsoft Word.

Fitur wajib:
1. Area input "Paste Rich Text / HTML" yang mendukung penempelan langsung dari Google Docs/MS Word (mempertahankan struktur bold, italic, heading H1-H6, list ul/ol, link, dan tabel, namun membuang semua inline CSS, tag <span style="...">, class, dan atribut sampah).
2. Tiga tab output real-time di panel sebelah kanan:
   - Tab 1: Clean Semantic HTML (kode HTML bersih siap tempel ke editor WordPress/CMS).
   - Tab 2: Clean Markdown (format .md rapi menggunakan Turndown.js).
   - Tab 3: Plain Text (teks polos tanpa tag HTML sama sekali).
3. Opsi pembersihan tambahan (checkbox): "Hapus semua link (<a>)", "Hapus tag gambar (<img>)", dan "Konversi <b> menjadi <strong>".
4. Tombol "Copy Output" dengan notifikasi berhasil di setiap tab. Gabungkan semua kode dalam satu file HTML.
Use code with caution.

3. Robots.txt & Sitemap XML Tester

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Robots.txt & Sitemap XML Validator".

Fitur wajib dengan 2 tab utama:
Tab 1: Robots.txt Rule Tester
- Textarea untuk menempelkan isi file robots.txt.
- Input teks untuk memasukkan URL target yang ingin diuji (misal: https://domain.com/wp-admin/ atau /kategori/artikel-baru) dan dropdown pemilih User-Agent (Googlebot, Googlebot-Image, Bingbot, *).
- Mesin evaluasi logika Disallow dan Allow (termasuk dukungan wildcard "*" dan tanda akhir string "$") yang menunjukkan status besar: "ALLOWED (Diizinkan)" berwarna hijau atau "BLOCKED (Diblokir)" berwarna merah, lengkap dengan informasi baris aturan spesifik mana yang memicu status tersebut.

Tab 2: Sitemap XML Validator
- Textarea untuk menempelkan kode mentah sitemap.xml (atau tombol upload file .xml lokal).
- Validasi sintaks XML menggunakan DOMParser bawaan browser.
- Menampilkan ringkasan: Status validitas XML, total URL ditemukan, deteksi URL duplikat, deteksi format tanggal <lastmod> yang salah, serta tabel daftar seluruh URL yang ada di dalam sitemap beserta kolom search/filter.

Gunakan Tailwind CSS via CDN dan pastikan seluruh kode berada dalam satu file HTML tunggal.
Use code with caution.

4. Bulk Image Compressor & Resizer

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Bulk SEO Image Compressor & Resizer".

Gunakan HTML5 <canvas>, FileReader API, dan library "JSZip" (load via CDN) agar pengguna bisa mengompresi banyak gambar sekaligus di browser dan mengunduhnya dalam satu file ZIP.

Fitur wajib:
1. Area Drag & Drop atau pilih banyak file gambar sekaligus (mendukung JPG, PNG, WebP).
2. Panel pengaturan kompresi:
   - Slider Kualitas Kompresi (10% hingga 100%, default 80%).
   - Input Maksimal Lebar / Max-Width dalam piksel (misal: 1200px, otomatis mempertahankan rasio aspek/aspect ratio jika gambar lebih lebar dari batas, dan tidak memperbesar gambar yang sudah kecil).
   - Pilihan format output: Pertahankan format asli, JPEG, atau WebP.
3. Daftar antrean gambar yang menampilkan: Thumbnail pratinjau, Nama file, Ukuran asli (KB/MB), Ukuran setelah kompresi (KB/MB), Persentase penghematan (misal: "-68%"), serta tombol "Download" per file.
4. Tombol utama "Download All as ZIP" menggunakan JSZip. Pastikan pemrosesan dilakukan secara asinkron agar browser tidak hang.
Use code with caution.

5. Next-Gen Format Converter (JPG/PNG ke WebP Massal)

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Bulk WebP Image Converter for Core Web Vitals".

Gunakan HTML5 <canvas> (metode canvas.toBlob('image/webp', quality)) dan library "JSZip" (via CDN) untuk mengonversi gambar JPG/PNG ke format WebP secara massal di sisi klien.

Fitur wajib:
1. Zona upload Drag & Drop yang menerima banyak file gambar (JPG, JPEG, PNG, GIF statis).
2. Pengaturan konversi:
   - Slider Kualitas WebP (0.1 sampai 1.0, default 0.82).
   - Checkbox opsional: "Ganti spasi pada nama file menjadi tanda hubung (-) dan huruf kecil semua (SEO-friendly filename)".
3. Tabel hasil konversi secara real-time yang memperlihatkan perbandingan ukuran sebelum (JPG/PNG) dan sesudah (WebP), total kilobyte yang berhasil dihemat secara keseluruhan, dan tombol unduh satuan.
4. Tombol "Download All (.ZIP)" untuk mengunduh semua hasil konversi WebP sekaligus. Desain UI bersih dan modern menggunakan Tailwind CSS.
Use code with caution.

6. EXIF Metadata Viewer & Remover

text
Buatkan aplikasi web single-file (HTML, Tailwind CSS via CDN, dan Vanilla JavaScript) bernama "Photo EXIF Metadata Viewer & Privacy Cleaner".

Gunakan library "exifr" atau "exif-js" (load via CDN) untuk membaca metadata foto, dan HTML5 <canvas> untuk menghapus seluruh metadata EXIF/GPS secara permanen.

Fitur wajib:
1. Zona upload gambar (mendukung Drag & Drop untuk JPG/JPEG/WebP).
2. Panel Inspeksi Metadata:
   - Menampilkan informasi tersembunyi yang ditemukan di dalam foto: Merek & Tipe Kamera, Tanggal Pengambilan, Pengaturan Lensa (ISO, Aperture, Shutter Speed), Software editor, dan Koordinat Lokasi GPS (jika ada, berikan peringatan privasi berwarna kuning/merah).
   - Jika tidak ada metadata ditemukan, tampilkan pesan bahwa foto sudah bersih.
3. Fitur Pembersih (EXIF Remover):
   - Tombol "Hapus Semua Metadata & Download Foto Bersih" yang merender ulang piksel gambar ke dalam elemen <canvas> lalu mengekspornya sebagai file gambar baru tanpa metadata apa pun.
   - Tampilkan perbandingan ukuran file sebelum dan sesudah pembersihan metadata.

Gabungkan semua kode dalam satu file HTML tunggal yang responsif menggunakan Tailwind CSS via CDN.
Use code with caution.

Catatan Teknis Khusus untuk Level 2 di Google AI Studio:

• Keamanan & Kecepatan: Karena seluruh file gambar dan dokumen diproses langsung di memori browser pengguna menggunakan <canvas> dan DOMParser, tidak ada file yang dikirim ke server mana pun. Anda bisa menambahkan label "100% Private – Diproses lokal di browser Anda" pada halaman web sebagai nilai jual tambahan bagi pengguna.
• Pengujian: Setelah AI Studio selesai men-generate kode, pastikan Anda langsung menguji tombol Upload / Drag & Drop dengan file sungguhan di panel pratinjau sebelah kanan untuk memastikan URL library CDN yang dipilih AI Studio aktif dan berjalan lancar.
Apakah Anda ingin melanjutkan ke templat prompt Level 3 (yang mengintegrasikan Gemini API untuk fitur AI seperti Semantic Keyword Cluster dan AI Meta Tag Optimizer), atau ingin membuat halaman beranda (portal navigasi) untuk menggabungkan semua tools Level 1 dan Level 2 ini menjadi satu website utuh?

Saat membuat fitur AI baru ini, wajib ikuti pola fallback prompt yang sudah ada di proyek:

1. Gunakan `AiErrorNotice` (dari `./AiErrorNotice`) untuk menampilkan pesan error saat request `/api/*` Gemini gagal (termasuk error API key 403, kuota 429, server sibuk 503, atau koneksi terputus), lengkap dengan `onRetry`, `isRetrying`, dan `onDismiss`.
2. Di bagian terbawah komponen halaman/lab ini, wajib pasang `AiPromptBridgeBox` (dari `./AiPromptBridgeBox`) dengan:
   - `toolLabel`: nama fitur yang jelas dan sesuai bahasa UI (`useUiLanguage().tr(...)`).
   - `buildPrompt`: fungsi yang otomatis merakit prompt lengkap, siap pakai, dan bilingual (mengikuti bahasa UI ID/EN) dari seluruh state input user saat itu (termasuk nilai default yang masuk akal jika form belum lengkap), ditambah instruksi format output agar user tinggal tempel ke ChatGPT/Claude/Gemini/Perplexity.
   - Jika terjadi error Gemini (`errorMsg` terisi), arahkan user secara halus ke kotak Salin Prompt di bawah (dan bila perlu buka otomatis kotak tersebut / sediakan tombol "Lihat Prompt Siap Salin").
3. Jangan membuat data mock palsu saat Gemini API gagal; biarkan user tetap produktif lewat tombol Retry dan `AiPromptBridgeBox`.
4. Pastikan semua teks UI mendukung dwibahasa (`useUiLanguage().tr(id, en)`) dan gunakan `apiFetch` dari `../utils/turnstileClient` untuk memanggil endpoint `/api/*`.