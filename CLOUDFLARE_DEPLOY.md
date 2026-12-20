# Panduan Deploy GitHub Repo → Cloudflare Pages (`figxo.com`)

Repository ini sudah dikonfigurasi penuh untuk **Cloudflare Pages** **tanpa backend Node.js terpisah** dan **tanpa `API_ORIGIN`**:
- `wrangler.toml` — `name = "figxo"`, `pages_build_output_dir = "./dist"`, `compatibility_flags = ["nodejs_compat"]`
- `public/_redirects` — routing SPA (`/* /index.html 200`) untuk semua 16 route bersih
- `public/_headers` — header keamanan & cache aset statis
- `public/robots.txt` & `public/sitemap.xml` — statis mengarah ke `https://figxo.com`
- `functions/api/[[path]].ts` + `functions/api/_lib/*` — seluruh **20 endpoint `/api/*`** berjalan langsung sebagai **Cloudflare Pages Functions** (Gemini AI, Google Trends RSS & Autocomplete, RDAP/Wayback, dan audit web berbasis fetch + Cloudflare DNS-over-HTTPS)

> **Catatan Firestore:** Anda **tidak perlu** memindahkan data Firestore ke Cloudflare D1. Firebase Auth & Firestore tetap dipanggil langsung dari browser.

> **Catatan TLS/SSL Audit Footprint:** Runtime Cloudflare Pages Functions tidak menyediakan raw TLS socket, sehingga `/api/domains/footprint-audit` memvalidasi keberhasilan koneksi HTTPS (`sslValid`) secara langsung, sementara kolom `sslExpiresAt` dan `sslIssuer` dikosongkan apa adanya.

---

## 1. Pastikan Membuat Proyek **Pages** *(Bukan Workers!)*

1. Buka **Cloudflare Dashboard → Workers & Pages → Create**.
2. Pilih tab **Pages** (atau tautan **"Looking to deploy Pages? Get started"**) → **Import an existing Git repository**.
3. Pilih repository GitHub Anda.
4. Isi konfigurasi build:
   - **Production branch:** `main` *(sesuaikan branch utama repo Anda)*
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** *(kosongkan)*
5. Klik **Save and Deploy**.

---

## 2. Simpan `GEMINI_API_KEY` di Cloudflare Pages

Tidak ada `API_ORIGIN` yang perlu diisi. Anda cukup menambahkan kunci Gemini:

1. Buka proyek **Cloudflare Pages** Anda → **Settings → Variables and Secrets**.
2. Tambahkan variabel berikut (untuk **Production** dan **Preview**):
   - **`GEMINI_API_KEY`** → pilih tipe **Secret** (terenkripsi), isi dengan API key Gemini Anda.
   - **`APP_URL`** → `https://figxo.com` *(opsional, juga sudah ada di `wrangler.toml`)*.
   - **`NODE_VERSION`** → `20` *(opsional, untuk build Vite)*.
3. Hapus variabel `API_ORIGIN` jika sebelumnya pernah ditambahkan.
4. Push/sync perubahan terbaru ke GitHub, lalu buka tab **Deployments → Retry deployment** (atau tunggu auto-deploy).

---

## 3. Tambahkan `figxo.com` ke Firebase Authorized Domains

1. Buka: `https://console.firebase.google.com/project/loyal-voyager-5skhn/authentication/settings`
2. Tab **Settings → Authorized domains → Add domain**.
3. Tambahkan **`figxo.com`** (dan **`www.figxo.com`** / **`figxo.pages.dev`** bila perlu).

---

## 4. Pasang Custom Domain `figxo.com`

1. Pastikan nameserver `figxo.com` di registrar (**CV. Rumahweb Indonesia**) sudah diarahkan ke Cloudflare (status **Active**).
2. Di proyek Cloudflare Pages → tab **Custom domains → Set up a custom domain** → masukkan **`figxo.com`**.
3. *(Opsional)* Tambahkan `figxo.site` dan `figxo.space` dengan Redirect Rule 301 ke `https://figxo.com`.

---

## 5. Verifikasi

- [ ] `https://figxo.com` memuat aplikasi dengan normal
- [ ] Refresh langsung di `https://figxo.com/domain-stock` tidak 404
- [ ] `https://figxo.com/robots.txt` dan `https://figxo.com/sitemap.xml` tampil normal
- [ ] `https://figxo.com/api/health` mengembalikan `{"ok":true,"runtime":"cloudflare-pages-functions",...}`
- [ ] Fitur AI (Analisis Artikel, Trend Radar, Domain AI Vault, Future Blueprint) & cek RDAP/Footprint berjalan normal
- [ ] Login Google & simpan data Firestore berjalan normal
