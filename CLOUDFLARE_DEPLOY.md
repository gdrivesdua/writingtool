# Panduan Deploy GitHub Repo → Cloudflare Pages (`figxo.com`)

Repository ini sudah dikonfigurasi penuh untuk **Cloudflare Pages**:
- `wrangler.toml` — `name = "figxo"`, `pages_build_output_dir = "./dist"`
- `public/_redirects` — routing SPA (`/* /index.html 200`) untuk semua 16 route bersih
- `public/_headers` — header keamanan & cache aset statis
- `public/robots.txt` & `public/sitemap.xml` — statis mengarah ke `https://figxo.com`
- `functions/api/[[path]].ts` — Cloudflare Pages Function untuk proxy aman `/api/*` ke backend Node.js (`server.ts`) melalui variabel **`API_ORIGIN`**

> **Catatan Firestore:** Anda **tidak perlu** memindahkan data Firestore ke Cloudflare D1. Firebase Auth & Firestore tetap dipanggil langsung dari browser.

---

## 1. Pastikan Membuat Proyek **Pages** *(Bukan Workers!)*

Di Cloudflare Dashboard terbaru, tombol utama sering mengarah ke **Workers**. Agar tidak salah lagi:

1. Buka **Cloudflare Dashboard → Workers & Pages → Create**.
2. Di bagian bawah halaman (atau tab **Pages**), klik **"Looking to deploy Pages? Get started"** (atau **Pages → Import an existing Git repository**).
3. Pilih repository GitHub Anda.
4. Isi konfigurasi build:
   - **Production branch:** `main` *(sesuaikan branch utama repo Anda)*
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** *(kosongkan)*
   - *(Jika ada kolom Deploy command di project lama, gunakan **`npx wrangler pages deploy dist`**, bukan `npx wrangler deploy`.)*
5. Di bagian **Environment variables**, tambahkan:
   - `NODE_VERSION` = `20`
   - `APP_URL` = `https://figxo.com`
   - `API_ORIGIN` = URL `https://...` backend Node.js Anda (`server.ts`) tanpa garis miring di akhir
6. Klik **Save and Deploy**.

*(Jangan lupa push/sync perubahan terbaru dari AI Studio ke GitHub sebelum deploy.)*

---

## 2. Tambahkan `figxo.com` ke Firebase Authorized Domains

1. Buka: `https://console.firebase.google.com/project/loyal-voyager-5skhn/authentication/settings`
2. Tab **Settings → Authorized domains → Add domain**.
3. Tambahkan **`figxo.com`** (dan **`www.figxo.com`** / **`figxo.pages.dev`** bila perlu).

---

## 3. Pasang Custom Domain `figxo.com`

1. Pastikan nameserver `figxo.com` di registrar (**CV. Rumahweb Indonesia**) sudah diarahkan ke Cloudflare (status **Active**).
2. Di proyek Cloudflare Pages → tab **Custom domains → Set up a custom domain** → masukkan **`figxo.com`**.
3. *(Opsional)* Tambahkan `figxo.site` dan `figxo.space` dengan Redirect Rule 301 ke `https://figxo.com`.

---

## 4. Aktifkan Endpoint `/api/*` (`API_ORIGIN`)

Jalankan `server.ts` di host Node.js (Cloud Run, Railway, Fly.io, atau VPS Singapura) dengan `npm run build && npm start` dan env vars `NODE_ENV=production`, `GEMINI_API_KEY`, `APP_URL=https://figxo.com`. Lalu isi URL HTTPS-nya ke variabel **`API_ORIGIN`** di **Cloudflare Pages → Settings → Environment variables**, kemudian **Retry deployment**.

---

## 5. Verifikasi

- [ ] `https://figxo.com` memuat aplikasi dengan normal
- [ ] Refresh langsung di `https://figxo.com/domain-stock` tidak 404
- [ ] `https://figxo.com/robots.txt` dan `https://figxo.com/sitemap.xml` tampil normal
- [ ] `https://figxo.com/api/health` mengembalikan `{"ok":true,...}`
- [ ] Login Google & **Domain AI Vault** berjalan normal
