import React, { useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  Code2,
  Copy,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Scale,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import type { SeoModuleId } from "../seo/pageMeta";

const PUBLIC_EMAIL = "figxo.com@gmail.com";
const LINKEDIN_URL = "https://www.linkedin.com/in/andreas-wikan-3659a0305";
const GITHUB_URL = "https://github.com/roywikan";
const LAST_UPDATED_EN = "December 20, 2026";
const LAST_UPDATED_ID = "20 Desember 2026";

interface TrustNavProps {
  onNavigateModule: (mod: SeoModuleId) => void;
}

export const AboutPage: React.FC<TrustNavProps> = ({ onNavigateModule }) => {
  const { tr } = useUiLanguage();

  const experience = [
    {
      role: tr("Web Developer (Freelance)", "Web Developer (Freelance)"),
      org: "Njual.com",
      period: "2023 – 2024",
      location: tr("Remote", "Remote"),
      summary: tr(
        "Membangun platform e-commerce dengan pengelolaan data terstruktur untuk meningkatkan akurasi navigasi dan temu kembali dataset.",
        "Built e-commerce platforms with structured data management techniques to improve navigational accuracy and dataset retrieval."
      ),
    },
    {
      role: "Web Developer",
      org: "Our Lady of Mercy Parish, Burnaby, BC",
      period: "2014 – 2020",
      location: tr("Remote (Kanada)", "Remote (Canada)"),
      summary: tr(
        "Merancang situs dari konsep hingga rilis, memimpin inisiatif SEO berbasis segmentasi data, serta melakukan audit integritas & tata kelola data berkala.",
        "Built the website from discovery to launch, spearheaded data-segmented SEO initiatives, and conducted regular data integrity and governance audits."
      ),
    },
    {
      role: "Web Developer",
      org: "Andi Publisher",
      period: "2006 – 2008",
      location: "Yogyakarta, Indonesia",
      summary: tr(
        "Mengoptimalkan sistem backend dan klasifikasi data serta meningkatkan visibilitas konten melalui strategi berbasis analisis data.",
        "Optimized backend systems and data classification workflows while amplifying content visibility through data-driven strategies."
      ),
    },
    {
      role: "Web Developer",
      org: "Media Group Jodoh",
      period: "2001 – 2006",
      location: "Yogyakarta, Indonesia",
      summary: tr(
        "Merancang algoritma pengelolaan database serta analisis data terstruktur dengan ketelitian tinggi.",
        "Designed user-specific database algorithms and applied analytical rigor to data handling and annotation workflows."
      ),
    },
  ];

  const skillGroups = [
    {
      title: tr("Struktur Data & QA", "Data Structuring & QA"),
      items: tr(
        "Tagging, Kategorisasi, Quality Assurance, Audit Dataset",
        "Tagging, Categorization, Quality Assurance, Dataset Audits"
      ),
    },
    {
      title: tr("Analitik & Pemodelan", "Analytics & Modeling"),
      items: "SQL, Data Visualization, Data Modeling",
    },
    {
      title: tr("Web & Database", "Web & Database"),
      items: "HTML, PHP, JavaScript, TypeScript, MySQL, cPanel",
    },
    {
      title: tr("UX & Performa", "UX & Performance"),
      items: tr(
        "Optimasi Kecepatan, Desain Berpusat Pengguna, SEO Teknis",
        "Performance Tuning, User-Centric Design, Technical SEO"
      ),
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {tr("Tentang FIGXO", "About FIGXO")}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr(
            "Fight Zero-Click. Fix Your Traffic.",
            "Fight Zero-Click. Fix Your Traffic."
          )}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          {tr(
            "FIGXO (figxo.com) adalah workbench praktis bagi blogger, publisher AdSense, dan pengelola portofolio domain untuk bertahan di era ringkasan AI Overview. Platform ini membantu Anda menguji risiko zero-click sebelum menulis, membedah artikel sepi pembaca, memvalidasi tren pencarian, mengelola inventaris domain, dan membangun micro-tool HTML/JS ringan yang bernilai guna nyata.",
            "FIGXO (figxo.com) is a practical workbench for bloggers, AdSense publishers, and domain portfolio owners competing in the AI Overview era. It helps you test zero-click risk before drafting, rescue stalled articles, validate live search trends, audit domain inventories, and build lightweight SEO micro-tools."
          )}
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => onNavigateModule("howto")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            {tr("Lihat Panduan How To", "Browse How To Guide")}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule("contact")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            {tr("Hubungi Kami", "Contact Us")}
          </button>
        </div>
      </section>

      {/* Founder / Author Bio (E-E-A-T) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              <UserCheck className="w-3.5 h-3.5" />
              {tr("Pendiri & Pengelola", "Founder & Publisher")}
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Andreas Roy Wikan
            </h2>
            <p className="text-sm text-slate-600">
              {tr(
                "Senior Web Developer • 15+ Tahun Pengalaman Web, Struktur Data & SEO",
                "Senior Web Developer • 15+ Years in Web Development, Data Structuring & SEO"
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                Sleman, Yogyakarta, Indonesia
              </span>
              <a
                href={`mailto:${PUBLIC_EMAIL}`}
                className="inline-flex items-center gap-1 text-slate-700 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                {PUBLIC_EMAIL}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-800 hover:bg-slate-100"
            >
              LinkedIn
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-800 hover:bg-slate-100"
            >
              GitHub
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">
          {tr(
            "Dengan lebih dari 15 tahun memimpin proyek pengembangan website, optimasi sistem backend, dan pengelolaan data terstruktur — baik untuk penerbit, organisasi komunitas internasional, maupun proyek e-commerce — Andreas merancang FIGXO agar publisher independen memiliki perangkat kerja analitis yang jujur, cepat, dan mudah dieksekusi tanpa klaim berlebihan.",
            "With over 15 years leading website development, backend optimization, and structured data management across publishers, international community organizations, and e-commerce builds, Andreas created FIGXO to give independent publishers an honest, fast, and practical analytical workbench."
          )}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <GraduationCap className="w-4 h-4 text-slate-500" />
              {tr("Pendidikan", "Education")}
            </h3>
            <div>
              <div className="text-sm font-semibold text-slate-900">
                STIE Nusa Megarkencana Yogyakarta
              </div>
              <div className="text-xs text-slate-600">
                {tr(
                  "Sarjana Akuntansi (Jan 2000 – Agu 2004)",
                  "Bachelor's Degree in Accounting (Jan 2000 – Aug 2004)"
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {tr(
                  "Fokus pada manajemen proyek, klasifikasi & ketelitian data, serta analisis strategis.",
                  "Focused on project management, data classification precision, and strategic analytical thinking."
                )}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Code2 className="w-4 h-4 text-slate-500" />
              {tr("Keahlian Inti", "Core Expertise")}
            </h3>
            <div className="space-y-1.5">
              {skillGroups.map((sg) => (
                <div key={sg.title} className="text-xs">
                  <span className="font-semibold text-slate-800">{sg.title}:</span>{" "}
                  <span className="text-slate-600">{sg.items}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Briefcase className="w-4 h-4 text-slate-500" />
            {tr("Rekam Jejak Profesional", "Selected Experience")}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {experience.map((item) => (
              <div
                key={`${item.org}-${item.period}`}
                className="p-3.5 rounded-md border border-slate-200 bg-white space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {item.org}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">
                    {item.period}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {item.role} • {item.location}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          {tr("Prinsip Editorial & Transparansi", "Editorial & Transparency Principles")}
        </h2>
        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-5">
          <li>
            {tr(
              "Setiap fitur menyatakan batas kemampuannya secara jujur — estimasi AI dan proyeksi RPM bukan jaminan penghasilan.",
              "Every tool discloses honest boundaries—AI outputs and RPM models are planning aids, not income guarantees."
            )}
          </li>
          <li>
            {tr(
              "Data portofolio lokal disimpan di browser pengguna sendiri (localStorage), bukan dijual atau dibagikan ke pihak ketiga.",
              "Local portfolio data stays in your browser (localStorage) and is never sold to third parties."
            )}
          </li>
          <li>
            {tr(
              "Koreksi, saran fitur, atau laporan bug dapat dikirim langsung ke figxo.com@gmail.com.",
              "Corrections, feature suggestions, or bug reports can be sent directly to figxo.com@gmail.com."
            )}
          </li>
        </ul>
      </section>
    </div>
  );
};

export const ContactPage: React.FC<TrustNavProps> = ({ onNavigateModule }) => {
  const { tr } = useUiLanguage();
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [topic, setTopic] = useState(
    tr("Masukan Fitur / Pertanyaan Umum", "Feature Feedback / General Inquiry")
  );
  const [message, setMessage] = useState("");

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PUBLIC_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleSendMailto = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[FIGXO] ${topic}`);
    const body = encodeURIComponent(
      `${name ? `Nama: ${name}\n\n` : ""}${message || ""}`
    );
    window.location.href = `mailto:${PUBLIC_EMAIL}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {tr("Hubungi FIGXO", "Contact FIGXO")}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr("Kontak & Dukungan", "Contact & Support")}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {tr(
            "Silakan hubungi kami untuk pertanyaan umum, laporan bug, koreksi konten, tawaran kolaborasi, atau permintaan terkait privasi data.",
            "Reach out for general questions, bug reports, content corrections, collaboration inquiries, or privacy/data requests."
          )}
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <section className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900">
              {tr("Email Resmi", "Official Email")}
            </h2>
            <p className="text-xs text-slate-500">
              {tr(
                "Estimasi balasan 1–2 hari kerja.",
                "Typical response within 1–2 business days."
              )}
            </p>
          </div>

          <div className="p-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <a
              href={`mailto:${PUBLIC_EMAIL}`}
              className="text-sm font-semibold text-slate-900 hover:underline truncate"
            >
              {PUBLIC_EMAIL}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  {tr("Disalin", "Copied")}
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  {tr("Salin", "Copy")}
                </>
              )}
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Sleman, Yogyakarta, Indonesia</span>
            </div>
            <div className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-800 hover:underline"
              >
                LinkedIn — Andreas Roy Wikan
              </a>
            </div>
            <div className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-800 hover:underline"
              >
                GitHub — @roywikan
              </a>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
            {tr("Butuh bantuan cepat cara pakai fitur? ", "Need quick usage help? ")}
            <button
              type="button"
              onClick={() => onNavigateModule("howto")}
              className="text-slate-900 font-semibold hover:underline cursor-pointer"
            >
              {tr("Buka Panduan How To", "Open How To Guide")}
            </button>
          </div>
        </section>

        <section className="md:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">
            {tr("Kirim Pesan Cepat", "Compose Quick Message")}
          </h2>
          <form onSubmit={handleSendMailto} className="space-y-3">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {tr("Nama Anda", "Your Name")}
              </label>
              <input
                id="contact-name"
                type="text"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr("Contoh: Budi Santoso", "e.g., Alex Morgan")}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="contact-topic"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {tr("Topik", "Topic")}
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              >
                <option>{tr("Masukan Fitur / Pertanyaan Umum", "Feature Feedback / General Inquiry")}</option>
                <option>{tr("Laporan Bug / Error Teknis", "Bug Report / Technical Issue")}</option>
                <option>{tr("Kolaborasi / Partnership", "Collaboration / Partnership")}</option>
                <option>{tr("Privasi Data & Penghapusan Akun", "Data Privacy & Account Inquiry")}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-msg"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {tr("Pesan", "Message")}
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                maxLength={2000}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={tr(
                  "Tuliskan pertanyaan, URL halaman terkait, atau detail masukan Anda...",
                  "Share your question, relevant page URL, or feedback details..."
                )}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-500">
                {tr(
                  "Membuka aplikasi email Anda ke figxo.com@gmail.com.",
                  "Opens your email client addressed to figxo.com@gmail.com."
                )}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {tr("Buka Aplikasi Email", "Open Email App")}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC<TrustNavProps> = ({
  onNavigateModule,
}) => {
  const { isEn, tr } = useUiLanguage();

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5" />
          {tr("Dokumen Legal & Privasi", "Legal & Privacy")}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr("Kebijakan Privasi (Privacy Policy)", "Privacy Policy")}
        </h1>
        <p className="text-xs text-slate-500">
          {tr(
            `Terakhir diperbarui: ${LAST_UPDATED_ID} • Berlaku untuk https://figxo.com`,
            `Last updated: ${LAST_UPDATED_EN} • Applies to https://figxo.com`
          )}
        </p>
      </section>

      <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("1. Ringkasan Umum", "1. Overview")}
          </h2>
          <p>
            {tr(
              "FIGXO (figxo.com), dikelola oleh Andreas Roy Wikan di Yogyakarta, Indonesia, menghormati privasi setiap pengunjung. Dokumen ini menjelaskan informasi apa yang disimpan atau diproses saat Anda menggunakan alat SEO, analitik portofolio, dan layanan AI di situs ini.",
              "FIGXO (figxo.com), operated by Andreas Roy Wikan in Yogyakarta, Indonesia, respects your privacy. This policy explains what data is processed or stored when you use our SEO workbench, portfolio calculators, and AI-assisted tools."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("2. Penyimpanan Lokal Browser (localStorage)", "2. Browser Local Storage (localStorage)")}
          </h2>
          <p>
            {tr(
              "Sebagian besar modul FIGXO (Content Advisors, Stok Domain, Instruksi Harian, checklist, preferensi tampilan, dan bahasa) menyimpan data langsung di browser Anda menggunakan localStorage. Data tersebut tidak otomatis dikirim ke server kami dan dapat Anda hapus kapan saja melalui pengaturan browser.",
              "Most FIGXO modules (Content Advisors, Domain Stock, Daily Instructions, checklists, theme, and language preferences) store state directly inside your browser using localStorage. This data is not automatically synced to our servers and can be cleared anytime in your browser settings."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("3. Login Google & Firebase Firestore (Opsional)", "3. Optional Google Sign-In & Firebase Firestore")}
          </h2>
          <p>
            {tr(
              "Hanya fitur Domain AI Vault yang mewajibkan login Google (Firebase Authentication). Jika Anda memilih masuk, kami menyimpan alamat email, UID akun Google, dan arsip riset domain yang Anda simpan secara privat di Google Cloud Firestore sesuai UID Anda. Anda dapat meminta penghapusan data arsip tersebut melalui email figxo.com@gmail.com.",
              "Only the Domain AI Vault feature requires Google Sign-In (Firebase Authentication). If you sign in, we store your email, Google UID, and the domain research notes you choose to save privately in Google Cloud Firestore scoped to your UID. You may request deletion anytime via figxo.com@gmail.com."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("4. Pemrosesan API Server-Side & Audit Web", "4. Server-Side AI Processing & Web Audits")}
          </h2>
          <p>
            {tr(
              "Saat Anda menekan tombol analisis AI (misalnya Bedah Traffic, Detektor Risiko AI, Cetak Biru Domain, atau Sintesis AI Vault), input teks/URL yang Anda masukkan dikirim melalui endpoint server (/api/*) ke Google Gemini API untuk diproses. Fitur cek domain memanggil endpoint publik RDAP, Wayback CDX, Google Trends RSS/Autocomplete, dan Cloudflare DNS-over-HTTPS (DoH) sesuai permintaan Anda. Jangan memasukkan kata sandi, kunci API pribadi, atau data sensitif rahasia ke dalam kolom input.",
              "When you run AI analyses (such as Traffic Rescue, AI Risk Guard, Domain Blueprint, or Vault Synthesis), the text or URL you submit is sent through server endpoints (/api/*) to the Google Gemini API. Domain checks query public RDAP, Wayback CDX, Google Trends RSS/Autocomplete, and Cloudflare DNS-over-HTTPS (DoH) on demand. Please never submit passwords, private API keys, or confidential personal secrets."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("5. Google Analytics 4", "5. Google Analytics 4")}
          </h2>
          <p>
            {tr(
              "Situs ini menggunakan Google Analytics 4 (Measurement ID: G-FNVWHWTMN5) untuk memahami statistik kunjungan agregat, halaman yang populer, dan kinerja situs. Google Analytics dapat menggunakan cookie atau pengenal anonim untuk mengukur interaksi halaman.",
              "This website uses Google Analytics 4 (Measurement ID: G-FNVWHWTMN5) to understand aggregate traffic trends, popular tools, and site performance. Google Analytics may set cookies or anonymous identifiers to measure page interactions."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("6. Google AdSense & Cookie Iklan Pihak Ketiga", "6. Google AdSense & Third-Party Advertising Cookies")}
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {tr(
                "Vendor pihak ketiga, termasuk Google (AdSense Publisher ID: pub-2447926075248129), menggunakan cookie untuk menayangkan iklan berdasarkan kunjungan pengguna sebelumnya ke situs ini atau situs lain di internet.",
                "Third-party vendors, including Google (AdSense Publisher ID: pub-2447926075248129), use cookies to serve ads based on a user's prior visits to this website or other websites."
              )}
            </li>
            <li>
              {tr(
                "Penggunaan cookie periklanan memungkinkan Google dan mitranya menayangkan iklan kepada pengguna berdasarkan kunjungan ke figxo.com dan/atau situs lain.",
                "Google's use of advertising cookies enables it and its partners to serve ads based on visits to figxo.com and/or other sites on the internet."
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  Users may opt out of personalized advertising by visiting{" "}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-700 hover:underline font-medium"
                  >
                    Google Ads Settings
                  </a>{" "}
                  and learn more in{" "}
                  <a
                    href="https://policies.google.com/technologies/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-700 hover:underline font-medium"
                  >
                    Google Advertising Technologies Policy
                  </a>
                  .
                </>
              ) : (
                <>
                  Anda dapat menonaktifkan iklan yang dipersonalisasi kapan saja melalui{" "}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-700 hover:underline font-medium"
                  >
                    Pengaturan Iklan Google
                  </a>{" "}
                  dan membaca informasi lebih lanjut pada{" "}
                  <a
                    href="https://policies.google.com/technologies/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-700 hover:underline font-medium"
                  >
                    Kebijakan Teknologi Iklan Google
                  </a>
                  .
                </>
              )}
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr(
              "7. Proteksi Bot Cloudflare Turnstile (Mode Invisible)",
              "7. Cloudflare Turnstile Bot Protection (Invisible Mode)"
            )}
          </h2>
          <p>
            {isEn ? (
              <>
                To protect our public AI endpoints from automated abuse without
                intrusive visual puzzles, FIGXO uses{" "}
                <strong>Cloudflare Turnstile in Invisible mode</strong>. When
                you submit a request to an AI lab, Turnstile silently processes
                minimal technical signals (such as IP address, TLS fingerprint,
                and browser characteristics) strictly to verify that traffic is
                legitimate and not automated—not for advertising or tracking.
                Details on how Cloudflare processes these signals are governed
                by the{" "}
                <a
                  href="https://www.cloudflare.com/turnstile-privacy-policy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-700 hover:underline font-medium"
                >
                  Cloudflare Turnstile Privacy Addendum
                </a>{" "}
                and the{" "}
                <a
                  href="https://www.cloudflare.com/privacypolicy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-700 hover:underline font-medium"
                >
                  Cloudflare Privacy Policy
                </a>
                .
              </>
            ) : (
              <>
                Untuk melindungi endpoint AI publik dari penyalahgunaan bot
                tanpa menampilkan puzzle CAPTCHA yang mengganggu, FIGXO
                menggunakan{" "}
                <strong>Cloudflare Turnstile dalam mode Invisible</strong>. Saat
                Anda mengirim permintaan di salah satu lab AI, Turnstile
                memproses sinyal teknis minimal di latar belakang (seperti alamat
                IP, TLS fingerprint, dan karakteristik browser) semata-mata
                untuk membedakan trafik manusia dari bot—bukan untuk iklan atau
                pelacakan lintas situs. Ketentuan pemrosesan data tersebut
                diatur dalam{" "}
                <a
                  href="https://www.cloudflare.com/turnstile-privacy-policy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-700 hover:underline font-medium"
                >
                  Cloudflare Turnstile Privacy Addendum
                </a>{" "}
                serta{" "}
                <a
                  href="https://www.cloudflare.com/privacypolicy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-700 hover:underline font-medium"
                >
                  Kebijakan Privasi Cloudflare
                </a>
                .
              </>
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("8. Hak Pengguna & Perlindungan Data", "8. Your Privacy Rights")}
          </h2>
          <p>
            {tr(
              "Pengunjung berhak mengakses, memperbaiki, atau meminta penghapusan data pribadi yang tersimpan di akun opsional Domain AI Vault (selaras dengan prinsip UU Pelindungan Data Pribadi Indonesia serta standar privasi internasional yang berlaku). Anda juga dapat menonaktifkan cookie melalui pengaturan browser.",
              "You have the right to access, correct, or request deletion of personal data stored in your optional Domain AI Vault account (in line with Indonesia's Personal Data Protection principles and applicable international standards). You can also disable cookies through your browser settings."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("9. Perubahan Kebijakan & Kontak", "9. Policy Updates & Contact")}
          </h2>
          <p>
            {isEn ? (
              <>
                We may update this Privacy Policy as features evolve. Questions
                about privacy can be sent to{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>{" "}
                or via our{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("contact")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Contact page
                </button>
                .
              </>
            ) : (
              <>
                Kebijakan Privasi ini dapat diperbarui seiring perkembangan
                fitur. Pertanyaan terkait privasi dapat dikirim ke{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>{" "}
                atau melalui{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("contact")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  halaman Kontak
                </button>
                .
              </>
            )}
          </p>
        </section>
      </article>
    </div>
  );
};

export const TermsPage: React.FC<TrustNavProps> = ({ onNavigateModule }) => {
  const { isEn, tr } = useUiLanguage();

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <Scale className="w-3.5 h-3.5" />
          {tr("Syarat & Ketentuan", "Legal Terms")}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr("Ketentuan Layanan (Terms of Service)", "Terms of Service")}
        </h1>
        <p className="text-xs text-slate-500">
          {tr(
            `Terakhir diperbarui: ${LAST_UPDATED_ID} • Yurisdiksi: Republik Indonesia`,
            `Last updated: ${LAST_UPDATED_EN} • Jurisdiction: Republic of Indonesia`
          )}
        </p>
      </section>

      <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("1. Penerimaan Ketentuan", "1. Acceptance of Terms")}
          </h2>
          <p>
            {tr(
              "Dengan mengakses atau menggunakan FIGXO (figxo.com), termasuk seluruh kalkulator, alat riset berbasis AI, audit domain, dan dokumentasi, Anda menyetujui untuk terikat oleh Ketentuan Layanan ini serta Kebijakan Privasi dan Disclaimer kami. Jika Anda tidak menyetujui sebagian atau seluruh ketentuan, mohon hentikan penggunaan situs.",
              "By accessing or using FIGXO (figxo.com), including all calculators, AI-assisted research tools, domain audits, and documentation, you agree to be bound by these Terms of Service alongside our Privacy Policy and Disclaimer. If you do not agree, please discontinue use of the site."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("2. Penggunaan yang Wajar & Larangan", "2. Acceptable Use & Restrictions")}
          </h2>
          <p>
            {tr(
              "Anda diperbolehkan menggunakan FIGXO untuk riset SEO, perencanaan konten, evaluasi portofolio domain, dan kebutuhan edukasi atau bisnis yang sah. Anda setuju untuk TIDAK:",
              "You may use FIGXO for legitimate SEO research, content planning, domain portfolio evaluation, and educational or business workflows. You agree NOT to:"
            )}
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              {tr(
                "Menjalankan permintaan otomatis berlebihan (bot, scraping massal, flood, atau DDoS) terhadap endpoint /api/*.",
                "Execute excessive automated requests (bots, bulk scraping, flooding, or DDoS) against any /api/* endpoint."
              )}
            </li>
            <li>
              {tr(
                "Mengirim kredensial rahasia, kata sandi, API key pribadi, atau data pribadi sensitif milik orang lain ke dalam formulir input AI.",
                "Submit confidential credentials, passwords, private API keys, or sensitive third-party personal data into AI input forms."
              )}
            </li>
            <li>
              {tr(
                "Menggunakan layanan untuk aktivitas melanggar hukum, spam, penipuan, atau melanggar hak kekayaan intelektual pihak ketiga.",
                "Use the service for unlawful activity, spam, fraud, or infringing third-party intellectual property rights."
              )}
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("3. Kuota AI, API & Ketersediaan Layanan", "3. AI Quotas, APIs & Availability")}
          </h2>
          <p>
            {tr(
              "Fitur analisis AI dan pengecekan pihak ketiga (seperti Google Trends, RDAP, Wayback CDX, dan DNS-over-HTTPS) bergantung pada batas kuota serta waktu aktif penyedia eksternal. Kami dapat membatasi sementara permintaan (misalnya kode 429/503), mengubah fitur, atau melakukan pemeliharaan sewaktu-waktu tanpa pemberitahuan sebelumnya untuk menjaga keadilan akses.",
              "AI analysis features and external lookups (such as Google Trends, RDAP, Wayback CDX, and DNS-over-HTTPS) depend on upstream quotas and availability. We may temporarily throttle requests (e.g., HTTP 429/503), modify features, or perform maintenance at any time to preserve fair access."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("4. Data Pengguna, LocalStorage & Akun Opsional", "4. User Data, LocalStorage & Optional Accounts")}
          </h2>
          <p>
            {tr(
              "Sebagian besar alat FIGXO bekerja langsung di browser Anda menggunakan localStorage tanpa login. Anda bertanggung jawab menyimpan cadangan data lokal Anda sendiri. Untuk fitur opsional Domain AI Vault yang memakai Google Sign-In/Firebase, Anda bertanggung jawab menjaga keamanan akun Google Anda serta memastikan konten yang disimpan legal dan pantas.",
              "Most FIGXO tools run directly in your browser using localStorage without sign-in. You are responsible for backing up your local browser data. For the optional Domain AI Vault powered by Google Sign-In/Firebase, you are responsible for safeguarding your Google account and ensuring archived content complies with applicable laws."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("5. Hak Kekayaan Intelektual", "5. Intellectual Property")}
          </h2>
          <p>
            {tr(
              "Antarmuka, merek FIGXO, desain, teks panduan, dan struktur kode situs dimiliki oleh pengelola FIGXO kecuali dinyatakan lain. Anda tetap memegang hak atas data asli yang Anda masukkan serta bebas menggunakan hasil ringkasan, brief, atau kode widget yang dihasilkan untuk situs Anda sendiri.",
              "The FIGXO interface, brand, design, documentation copy, and site code are owned by FIGXO unless stated otherwise. You retain ownership of your original inputs and are free to use generated briefs, analyses, or widget code on your own websites."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("6. Batasan Jaminan & Tanggung Jawab", "6. Warranties & Limitation of Liability")}
          </h2>
          <p>
            {tr(
              "FIGXO disediakan sebagaimana adanya (\"as is\") dan sebagaimana tersedia (\"as available\") tanpa jaminan tersurat maupun tersirat atas akurasi mutlak, hasil peringkat SEO, persetujuan AdSense, atau besaran pendapatan. Sejauh diizinkan hukum, pengelola FIGXO tidak bertanggung jawab atas kerugian langsung maupun tidak langsung yang timbul dari penggunaan atau ketidakmampuan menggunakan situs ini.",
              "FIGXO is provided \"as is\" and \"as available\" without warranties of any kind regarding absolute accuracy, search rankings, AdSense approval, or revenue outcomes. To the fullest extent permitted by law, FIGXO shall not be liable for direct or indirect damages arising from your use of or inability to use this site."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("7. Perubahan Ketentuan", "7. Changes to Terms")}
          </h2>
          <p>
            {tr(
              "Kami dapat memperbarui Ketentuan Layanan ini sewaktu-waktu seiring berkembangnya fitur. Tanggal pembaruan terakhir akan selalu dicantumkan di bagian atas halaman ini.",
              "We may update these Terms of Service from time to time as features evolve. The latest revision date will always appear at the top of this page."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("8. Hukum yang Berlaku & Kontak", "8. Governing Law & Contact")}
          </h2>
          <p>
            {isEn ? (
              <>
                These Terms are governed by the laws of the{" "}
                <strong>Republic of Indonesia</strong>. Please also review our{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("privacy")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Privacy Policy
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("disclaimer")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Disclaimer
                </button>
                . Questions may be sent to{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>
                .
              </>
            ) : (
              <>
                Ketentuan ini tunduk pada hukum yang berlaku di{" "}
                <strong>Republik Indonesia</strong>. Silakan baca juga{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("privacy")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Kebijakan Privasi
                </button>{" "}
                dan{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("disclaimer")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Disclaimer
                </button>{" "}
                kami. Pertanyaan dapat dikirim ke{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>
                .
              </>
            )}
          </p>
        </section>
      </article>
    </div>
  );
};

export const DisclaimerPage: React.FC<TrustNavProps> = ({
  onNavigateModule,
}) => {
  const { isEn, tr } = useUiLanguage();

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <Scale className="w-3.5 h-3.5" />
          {tr("Penafian Layanan", "Service Disclaimer")}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr("Disclaimer", "Disclaimer")}
        </h1>
        <p className="text-xs text-slate-500">
          {tr(
            `Terakhir diperbarui: ${LAST_UPDATED_ID} • Yurisdiksi: Republik Indonesia`,
            `Last updated: ${LAST_UPDATED_EN} • Jurisdiction: Republic of Indonesia`
          )}
        </p>
      </section>

      <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("1. Tujuan Informasi & Alat Bantu", "1. Informational & Planning Purpose")}
          </h2>
          <p>
            {tr(
              "Seluruh kalkulator, skor heuristik risiko AI, audit artikel, proyeksi RPM/pendapatan AdSense, strategi domain, dan panduan di FIGXO (figxo.com) disediakan semata-mata untuk tujuan informasi, edukasi, dan perencanaan. Hasil tidak merupakan nasihat keuangan, hukum, pajak, atau jaminan peringkat mesin pencari maupun persetujuan/penghasilan Google AdSense.",
              "All calculators, AI-risk heuristics, article audits, RPM/AdSense revenue models, domain strategies, and guides on FIGXO (figxo.com) are provided solely for informational, educational, and planning purposes. Outputs do not constitute financial, legal, or tax advice, nor do they guarantee search rankings, AdSense approval, or revenue."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("2. Keterbatasan Analisis AI & Data Pihak Ketiga", "2. AI & Third-Party Data Limitations")}
          </h2>
          <p>
            {tr(
              "Hasil dari model AI generatif dapat mengandung ketidakakuratan atau informasi yang sudah berubah. Pengecekan eksternal (RDAP, Wayback CDX, Google Trends RSS, Autocomplete, dan Cloudflare DNS-over-HTTPS) bergantung pada ketersediaan server pihak ketiga serta pengaturan firewall/WAF domain target. Selalu verifikasi keputusan penting — termasuk perpanjangan domain atau kebijakan iklan — langsung melalui registrar, Google Search Console, dan akun AdSense resmi Anda.",
              "Generative AI outputs can contain inaccuracies or outdated details. External lookups (RDAP, Wayback CDX, Google Trends RSS, Autocomplete, and Cloudflare DNS-over-HTTPS) depend on third-party uptime and target firewall/WAF configurations. Always confirm critical decisions—such as domain renewals or policy compliance—against your registrar, Google Search Console, and official AdSense account."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("3. Tautan Eksternal & Afiliasi Merek", "3. External Links & Trademarks")}
          </h2>
          <p>
            {tr(
              "Situs ini dapat mencantumkan tautan ke layanan eksternal untuk kemudahan riset; kami tidak mengontrol isi atau kebijakan situs pihak ketiga tersebut. Google, Google AdSense, Google Analytics, Google Search Console, Google Trends, dan Gemini adalah merek dagang milik Google LLC. FIGXO adalah platform independen dan tidak berafiliasi dengan atau disponsori oleh Google LLC.",
              "This site may link to external resources for convenience; we do not control the content or policies of third-party websites. Google, Google AdSense, Google Analytics, Google Search Console, Google Trends, and Gemini are trademarks of Google LLC. FIGXO is an independent platform not affiliated with or endorsed by Google LLC."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("4. Dokumen Hukum Terkait & Kontak", "4. Related Legal Pages & Contact")}
          </h2>
          <p>
            {isEn ? (
              <>
                For rules governing use of FIGXO, please read our dedicated{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("terms")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Terms of Service
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("privacy")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Privacy Policy
                </button>
                . For inquiries, contact{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>{" "}
                or visit the{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("contact")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Contact page
                </button>
                .
              </>
            ) : (
              <>
                Untuk aturan penggunaan layanan FIGXO, silakan baca halaman{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("terms")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Ketentuan Layanan (Terms of Service)
                </button>{" "}
                dan{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("privacy")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  Kebijakan Privasi
                </button>
                . Untuk pertanyaan, hubungi{" "}
                <a
                  href={`mailto:${PUBLIC_EMAIL}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {PUBLIC_EMAIL}
                </a>{" "}
                atau kunjungi{" "}
                <button
                  type="button"
                  onClick={() => onNavigateModule("contact")}
                  className="font-semibold text-slate-900 hover:underline cursor-pointer"
                >
                  halaman Kontak
                </button>
                .
              </>
            )}
          </p>
        </section>
      </article>
    </div>
  );
};

export const MethodologyPage: React.FC<TrustNavProps> = ({
  onNavigateModule,
}) => {
  const { isEn, tr } = useUiLanguage();

  const changelog = [
    {
      date: "2026-12-20",
      version: "v2.4",
      titleId: "Riwayat Hasil AI, Quick Jump (Ctrl+K) & Halaman Metodologi",
      titleEn: "AI History Log, Quick Jump (Ctrl+K) & Methodology Page",
      itemsId: [
        "Menambahkan panel Riwayat Hasil AI lokal (maks 40 entri di localStorage) lengkap dengan filter lab, pencarian, JSON viewer, dan mode bandingkan 2 hasil berdampingan.",
        "Menambahkan pencarian global Quick Jump (Ctrl+K / Cmd+K) untuk berpindah ke semua halaman, sub-tab, aksi cepat, dan riwayat AI terbaru tanpa mencari manual di sidebar.",
        "Merilis halaman Metodologi, Kebijakan Editorial, dan Changelog ini agar seluruh rumus kalkulator, aturan deteksi risiko AI, serta pembaruan tool transparan.",
      ],
      itemsEn: [
        "Added a local AI Result History drawer (max 40 entries in localStorage) with lab filter, search, raw JSON viewer, and side-by-side 2-entry comparison.",
        "Added global Quick Jump (Ctrl+K / Cmd+K) across all pages, sub-tabs, quick actions, and recent AI history items.",
        "Published this transparent Methodology, Editorial Policy & Changelog page documenting exact formulas, risk heuristics, and platform updates.",
      ],
    },
    {
      date: "2026-12-20",
      version: "v2.3",
      titleId: "Keamanan Kuota, Cloudflare Turnstile & Verifikasi Token Vault",
      titleEn: "Quota Protection, Cloudflare Turnstile & Vault Token Verification",
      itemsId: [
        "Menambahkan pembatasan laju (rate limiting) bertingkat dan batas payload/maxLength di semua endpoint serta formulir utama.",
        "Menghubungkan Cloudflare Turnstile mode Invisible (siteverify ketat dengan validasi hostname, action, idempotency_key, dan timeout 8 detik) serta tautan Turnstile Privacy Addendum di Kebijakan Privasi.",
        "Mengaktifkan verifikasi Firebase ID Token di sisi server untuk endpoint Domain AI Vault.",
      ],
      itemsEn: [
        "Added tiered rate limiting and payload/maxLength caps across backend routes and primary client forms.",
        "Wired Cloudflare Turnstile Invisible mode (strict server-side siteverify with hostname, action, idempotency_key, and 8s timeout) and referenced the Turnstile Privacy Addendum in the Privacy Policy.",
        "Enforced server-side Firebase ID Token verification on Domain AI Vault endpoints.",
      ],
    },
    {
      date: "2026-12-20",
      version: "v2.2",
      titleId: "Kepatuhan Legal, Banner Consent Mode v2 & Penanganan Error 429",
      titleEn: "Legal Compliance, Consent Mode v2 Banner & Friendly 429 Retry",
      itemsId: [
        "Memisahkan halaman Ketentuan Layanan (/terms) dari Disclaimer (/disclaimer) agar struktur legal lebih jelas.",
        "Menambahkan banner izin cookie (Google Consent Mode v2) beserta tombol Pengaturan Cookie di footer global.",
        "Menambahkan pesan error ramah untuk kuota penuh (429), server padat (503), dan koneksi putus lengkap dengan tombol Retry dan cek kesehatan server di seluruh lab AI.",
      ],
      itemsEn: [
        "Separated Terms of Service (/terms) from Disclaimer (/disclaimer) for clearer legal structure.",
        "Added a GDPR-ready cookie consent banner (Google Consent Mode v2) with a persistent Cookie Settings control in the global footer.",
        "Added friendly error recovery notices for 429/503/network issues with countdown Retry and connection checks across all AI labs.",
      ],
    },
    {
      date: "2026-12-20",
      version: "v2.1",
      titleId: "Halaman Trust E-E-A-T, Panduan How To & Kesiapan AdSense",
      titleEn: "E-E-A-T Trust Pages, How To Guide & AdSense Readiness",
      itemsId: [
        "Merilis halaman Tentang Kami (/about), Kontak (/contact), Kebijakan Privasi (/privacy-policy), dan Panduan How To (/how-to) untuk seluruh fitur.",
        "Melengkapi sitemap.xml, ads.txt, serta footer navigasi global di semua halaman.",
      ],
      itemsEn: [
        "Launched About (/about), Contact (/contact), Privacy Policy (/privacy-policy), and the full How To Guide (/how-to).",
        "Added sitemap.xml, ads.txt, and a persistent global footer across all routes.",
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
          <Scale className="w-3.5 h-3.5" />
          {tr("Transparansi & Standar E-E-A-T", "Transparency & E-E-A-T Standards")}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {tr(
            "Metodologi, Kebijakan Editorial & Changelog",
            "Methodology, Editorial Policy & Changelog"
          )}
        </h1>
        <p className="text-xs text-slate-500">
          {tr(
            `Terakhir diperbarui: ${LAST_UPDATED_ID} • Berlaku untuk seluruh kalkulator & lab AI di https://figxo.com`,
            `Last updated: ${LAST_UPDATED_EN} • Applies to all calculators & AI labs on https://figxo.com`
          )}
        </p>
      </section>

      <article className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
        {/* 1. Editorial Policy */}
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr("1. Kebijakan Editorial & Prinsip Kepercayaan", "1. Editorial Policy & Trust Principles")}
          </h2>
          <p>
            {tr(
              "FIGXO dirancang oleh Andreas Roy Wikan sebagai workbench keputusan bagi publisher independen. Setiap alat, artikel panduan, dan simulasi mengikuti empat aturan editorial inti:",
              "FIGXO is built by Andreas Roy Wikan as a decision workbench for independent publishers. Every calculator, guide, and simulation follows four core editorial rules:"
            )}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
            <li>
              {tr(
                "Tanpa janji penghasilan: seluruh proyeksi RPM, CPC, dan estimasi AI adalah alat bantu perencanaan, bukan garansi pembayaran dari Google AdSense atau jaringan iklan lain.",
                "No income guarantees: all RPM, CPC, and AI projections are planning aids, never payout guarantees from Google AdSense or any ad network."
              )}
            </li>
            <li>
              {tr(
                "Batas kemampuan terbuka: setiap halaman mencantumkan apa yang bisa dan tidak bisa dilakukan alat tersebut, termasuk ketergantungan pada API pihak ketiga.",
                "Honest boundaries: every tool clearly notes what it can and cannot verify, including third-party API dependencies."
              )}
            </li>
            <li>
              {tr(
                "Privasi lokal terlebih dahulu: portofolio artikel, stok domain, preferensi tampilan, dan riwayat hasil AI disimpan di browser pengguna sendiri (localStorage), kecuali Domain AI Vault yang membutuhkan login Google opsional.",
                "Local-first privacy: article portfolios, domain stocks, preferences, and AI result history stay inside your browser (localStorage), except the optional signed-in Domain AI Vault."
              )}
            </li>
            <li>
              {tr(
                "Koreksi terbuka: apabila ditemukan ketidaksesuaian rumus, bug, atau informasi usang, laporan dapat dikirim ke figxo.com@gmail.com dan dicatat dalam changelog di bawah.",
                "Open corrections: report formula errors, bugs, or outdated guidance to figxo.com@gmail.com; verified updates are logged in the changelog below."
              )}
            </li>
          </ul>
        </section>

        {/* 2. RPM & Revenue Formulas */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            {tr("2. Rumus Kalkulator RPM, Pageviews & Pendapatan", "2. RPM, Pageviews & Revenue Formulas")}
          </h2>
          <p>
            {tr(
              "Kalkulator di halaman Content Advisors dan Simulator Glosarium menggunakan perhitungan matematis deterministik berikut (tanpa angka acak tersembunyi):",
              "Calculators inside Content Advisors and the Glossary Simulator use the following deterministic formulas (with no hidden randomization):"
            )}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-1">
              <div className="font-bold text-slate-900">
                {tr("Estimasi Pendapatan per Artikel", "Estimated Revenue per Article")}
              </div>
              <code className="block font-mono text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-800">
                (monthlyViews / 1000) × currentRpmIdr
              </code>
              <p className="text-slate-600">
                {tr(
                  "Artikel dengan monthlyViews < 50 ditandai sebagai kandidat Zombie Content untuk diaudit.",
                  "Articles with monthlyViews < 50 are flagged as Zombie Content candidates for review."
                )}
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-1">
              <div className="font-bold text-slate-900">
                {tr("RPM Portofolio Tertimbang", "Weighted Portfolio RPM")}
              </div>
              <code className="block font-mono text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-800">
                (totalEstRevenueIdr / totalViews) × 1000
              </code>
              <p className="text-slate-600">
                {tr(
                  "Memberi bobot sesuai volume trafik nyata tiap artikel, bukan rata-rata aritmatika polos.",
                  "Weights RPM by each article's actual traffic share rather than a flat unweighted average."
                )}
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-1">
              <div className="font-bold text-slate-900">
                {tr("Target Pageviews Bulanan", "Required Monthly Pageviews")}
              </div>
              <code className="block font-mono text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-800">
                (targetMonthlyIncomeIdr / max(avgRpmIdr, 1000)) × 1000
              </code>
              <p className="text-slate-600">
                {tr(
                  "Kurs konversi default tampilan USD ↔ IDR menggunakan Rp 16.000/USD dan dapat diubah oleh pengguna.",
                  "Default display conversion uses IDR 16,000 per USD and can be customized by the user."
                )}
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-1">
              <div className="font-bold text-slate-900">
                {tr("Simulator CPM, Page RPM & Impression RPM", "CPM, Page RPM & Impression RPM Simulator")}
              </div>
              <code className="block font-mono text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-800">
                Page RPM = (totalEarnings / pageviews) × 1000
              </code>
              <p className="text-slate-600">
                {tr(
                  "Impressions = pageviews × adsPerPage; Impression RPM = (totalEarnings / impressions) × 1000.",
                  "Impressions = pageviews × adsPerPage; Impression RPM = (totalEarnings / impressions) × 1000."
                )}
              </p>
            </div>
          </div>
        </section>

        {/* 3. AI Overview Risk Heuristic */}
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">
            {tr(
              "3. Metodologi Deteksi Awal Risiko AI Overview (Zero-Click)",
              "3. AI Overview (Zero-Click) Risk Heuristic Methodology"
            )}
          </h2>
          <p>
            {tr(
              "Sebelum memanggil analisis AI server, FIGXO menjalankan saringan heuristik instan di browser (src/utils/aiRiskHeuristic.ts) untuk memberi sinyal awal tingkat risiko ringkasan AI:",
              "Before invoking server-side AI analysis, FIGXO runs an instant browser-side heuristic screen (src/utils/aiRiskHeuristic.ts) to flag early zero-click risk:"
            )}
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 font-semibold">{tr("Level Risiko", "Risk Level")}</th>
                  <th className="px-3 py-2 font-semibold">{tr("Aturan Pemicu", "Trigger Rule")}</th>
                  <th className="px-3 py-2 font-semibold">{tr("Contoh Pola", "Example Patterns")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-3 py-2 font-semibold text-rose-700">
                    {tr("Tinggi", "High")}
                  </td>
                  <td className="px-3 py-2">
                    {tr(
                      "Cocok pola umum/teoritis tanpa sinyal nilai tambah praktis.",
                      "Matches generic/theoretical pattern without practical value signals."
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {tr(
                      "\"apa itu\", \"pengertian\", \"manfaat\", \"pros and cons\", \"untuk pemula\", listicle angka generik.",
                      "\"what is\", \"definition of\", \"benefits of\", \"pros and cons\", \"for beginners\", generic numbered listicles."
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold text-amber-700">
                    {tr("Sedang", "Medium")}
                  </td>
                  <td className="px-3 py-2">
                    {tr(
                      "Pola umum yang sudah diberi elemen teknis/alat, atau judul netral yang belum memiliki bukti unik.",
                      "Generic framing paired with practical signals, or neutral titles lacking specific proof assets."
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {tr(
                      "Perlu validasi SERP live dan tambahan data lokal/studi kasus.",
                      "Requires live SERP validation plus original data or case-study proof."
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold text-emerald-700">
                    {tr("Rendah", "Low")}
                  </td>
                  <td className="px-3 py-2">
                    {tr(
                      "Mengandung sinyal interaktif, data dinamis lokal, atau pengalaman tangan pertama.",
                      "Contains interactive utility, dynamic local logistics, or first-hand proof signals."
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {tr(
                      "\"kalkulator\", \"simulasi\", \"studi kasus\", \"benchmark\", \"perbandingan biaya\", \"jadwal terbaru\", \"checklist\", \"peta interaktif\".",
                      "\"calculator\", \"case study\", \"benchmark\", \"cost comparison\", \"timetable\", \"checklist\", \"interactive map\"."
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            {tr(
              "Catatan: Skor heuristik ini bukan pengukuran resmi Google Search Console dan dapat diperdalam lewat tombol analisis AI pada Detektor Risiko AI atau Bedah Traffic.",
              "Note: This heuristic score is not an official Google Search Console metric; run the AI analysis inside AI Risk Guard or Traffic Rescue for deeper SERP-aware evaluation."
            )}
          </p>
        </section>

        {/* 4. Changelog */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            {tr("4. Changelog & Riwayat Pembaruan", "4. Changelog & Release Notes")}
          </h2>
          <div className="space-y-3">
            {changelog.map((rel) => (
              <div
                key={`${rel.version}-${rel.date}`}
                className="p-4 rounded-md border border-slate-200 bg-slate-50 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-slate-900 text-white">
                      {rel.version}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">
                      {isEn ? rel.titleEn : rel.titleId}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {rel.date}
                  </span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                  {(isEn ? rel.itemsEn : rel.itemsId).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>{tr("Dokumen terkait:", "Related docs:")}</span>
          <button
            type="button"
            onClick={() => onNavigateModule("about")}
            className="font-semibold text-slate-900 hover:underline cursor-pointer"
          >
            {tr("Tentang Kami", "About Us")}
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule("privacy")}
            className="font-semibold text-slate-900 hover:underline cursor-pointer"
          >
            {tr("Kebijakan Privasi", "Privacy Policy")}
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule("terms")}
            className="font-semibold text-slate-900 hover:underline cursor-pointer"
          >
            {tr("Ketentuan Layanan", "Terms of Service")}
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule("disclaimer")}
            className="font-semibold text-slate-900 hover:underline cursor-pointer"
          >
            Disclaimer
          </button>
        </section>
      </article>
    </div>
  );
};

