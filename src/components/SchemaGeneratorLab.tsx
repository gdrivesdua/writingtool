import React, { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  Info,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

type SchemaKind = "article" | "faq" | "breadcrumb";
type ArticleType = "Article" | "BlogPosting" | "NewsArticle";

interface ArticleFields {
  type: ArticleType;
  headline: string;
  description: string;
  url: string;
  imageUrl: string;
  authorName: string;
  authorUrl: string;
  publisherName: string;
  publisherLogoUrl: string;
  datePublished: string;
  dateModified: string;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface BreadcrumbItem {
  id: string;
  name: string;
  url: string;
}

const EMPTY_ARTICLE: ArticleFields = {
  type: "Article",
  headline: "",
  description: "",
  url: "",
  imageUrl: "",
  authorName: "",
  authorUrl: "",
  publisherName: "",
  publisherLogoUrl: "",
  datePublished: "",
  dateModified: "",
};

const EMPTY_FAQ: FaqItem[] = [
  { id: "faq-1", question: "", answer: "" },
  { id: "faq-2", question: "", answer: "" },
];

const EMPTY_BREADCRUMB: BreadcrumbItem[] = [
  { id: "bc-1", name: "", url: "" },
  { id: "bc-2", name: "", url: "" },
];

function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const SchemaGeneratorLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [schemaKind, setSchemaKind] = useState<SchemaKind>("article");
  const [article, setArticle] = useState<ArticleFields>(EMPTY_ARTICLE);
  const [faqs, setFaqs] = useState<FaqItem[]>(EMPTY_FAQ);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>(EMPTY_BREADCRUMB);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const generated = useMemo(() => {
    const warnings: string[] = [];
    let schemaObject: Record<string, unknown> | null = null;

    if (schemaKind === "article") {
      if (!article.headline.trim()) {
        warnings.push(
          tr("Headline artikel belum diisi.", "Article headline is empty.")
        );
      }
      if (article.url.trim() && !isValidHttpUrl(article.url)) {
        warnings.push(
          tr(
            "URL halaman harus diawali https:// atau http://.",
            "Page URL must start with https:// or http://."
          )
        );
      }
      if (article.imageUrl.trim() && !isValidHttpUrl(article.imageUrl)) {
        warnings.push(
          tr(
            "URL gambar utama harus valid (https://...).",
            "Featured image URL must be valid (https://...)."
          )
        );
      }
      if (article.authorUrl.trim() && !isValidHttpUrl(article.authorUrl)) {
        warnings.push(
          tr(
            "URL penulis harus valid (https://...).",
            "Author URL must be valid (https://...)."
          )
        );
      }
      if (
        article.publisherLogoUrl.trim() &&
        !isValidHttpUrl(article.publisherLogoUrl)
      ) {
        warnings.push(
          tr(
            "URL logo penerbit harus valid (https://...).",
            "Publisher logo URL must be valid (https://...)."
          )
        );
      }
      if (!article.authorName.trim()) {
        warnings.push(
          tr(
            "Disarankan mengisi nama penulis untuk memperkuat sinyal E-E-A-T.",
            "Adding an author name is recommended to strengthen E-E-A-T signals."
          )
        );
      }
      if (!article.publisherName.trim()) {
        warnings.push(
          tr(
            "Disarankan mengisi nama penerbit / situs.",
            "Adding a publisher/site name is recommended."
          )
        );
      }
      if (
        article.datePublished &&
        article.dateModified &&
        article.dateModified < article.datePublished
      ) {
        warnings.push(
          tr(
            "Tanggal modifikasi lebih awal dari tanggal terbit.",
            "Modified date is earlier than published date."
          )
        );
      }

      const obj: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": article.type,
      };
      if (article.headline.trim()) obj.headline = article.headline.trim();
      if (article.description.trim()) obj.description = article.description.trim();
      if (article.imageUrl.trim()) obj.image = [article.imageUrl.trim()];
      if (article.datePublished) obj.datePublished = article.datePublished;
      if (article.dateModified) obj.dateModified = article.dateModified;
      if (article.authorName.trim()) {
        const authorObj: Record<string, unknown> = {
          "@type": "Person",
          name: article.authorName.trim(),
        };
        if (article.authorUrl.trim()) authorObj.url = article.authorUrl.trim();
        obj.author = authorObj;
      }
      if (article.publisherName.trim()) {
        const pubObj: Record<string, unknown> = {
          "@type": "Organization",
          name: article.publisherName.trim(),
        };
        if (article.publisherLogoUrl.trim()) {
          pubObj.logo = {
            "@type": "ImageObject",
            url: article.publisherLogoUrl.trim(),
          };
        }
        obj.publisher = pubObj;
      }
      if (article.url.trim()) {
        obj.mainEntityOfPage = {
          "@type": "WebPage",
          "@id": article.url.trim(),
        };
      }
      schemaObject = obj;
    } else if (schemaKind === "faq") {
      const validPairs = faqs.filter(
        (item) => item.question.trim() && item.answer.trim()
      );
      const incompleteCount = faqs.filter(
        (item) =>
          (item.question.trim() && !item.answer.trim()) ||
          (!item.question.trim() && item.answer.trim())
      ).length;

      if (validPairs.length === 0) {
        warnings.push(
          tr(
            "Isi minimal 1 pasangan pertanyaan & jawaban lengkap.",
            "Add at least 1 complete question & answer pair."
          )
        );
      }
      if (incompleteCount > 0) {
        warnings.push(
          tr(
            `${incompleteCount} baris Q&A belum lengkap dan dilewati dari JSON-LD.`,
            `${incompleteCount} incomplete Q&A row(s) were skipped from JSON-LD.`
          )
        );
      }

      schemaObject = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: validPairs.map((pair) => ({
          "@type": "Question",
          name: pair.question.trim(),
          acceptedAnswer: {
            "@type": "Answer",
            text: pair.answer.trim(),
          },
        })),
      };
    } else {
      const validItems = breadcrumbs.filter(
        (item) => item.name.trim() && item.url.trim()
      );
      const badUrls = validItems.filter((item) => !isValidHttpUrl(item.url));
      if (validItems.length === 0) {
        warnings.push(
          tr(
            "Isi minimal 1 item breadcrumb (nama & URL).",
            "Add at least 1 breadcrumb item (name & URL)."
          )
        );
      }
      if (badUrls.length > 0) {
        warnings.push(
          tr(
            `${badUrls.length} URL breadcrumb tidak diawali https:// atau http://.`,
            `${badUrls.length} breadcrumb URL(s) do not start with https:// or http://.`
          )
        );
      }

      schemaObject = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: validItems.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name.trim(),
          item: item.url.trim(),
        })),
      };
    }

    const rawJson = schemaObject ? JSON.stringify(schemaObject, null, 2) : "";
    // Escape closing script sequence safely so pasted markup cannot break HTML parsing
    const safeJsonForScript = rawJson.replace(/<\/script/gi, "<\\/script");
    const scriptTag = rawJson
      ? `<script type="application/ld+json">\n${safeJsonForScript}\n</script>`
      : "";

    return { warnings, rawJson, scriptTag };
  }, [schemaKind, article, faqs, breadcrumbs, tr]);

  const handleLoadSample = () => {
    setNotice(null);
    if (schemaKind === "article") {
      setArticle({
        type: "BlogPosting",
        headline: tr(
          "Cara Menghitung RPM AdSense & Mengurangi Risiko AI Overview",
          "How to Calculate AdSense RPM & Reduce AI Overview Risk"
        ),
        description: tr(
          "Panduan praktis publisher untuk menghitung RPM bersih, memilih keyword tahan zero-click, dan menyiapkan micro-tool interaktif.",
          "A practical publisher guide to net RPM math, zero-click resilient keywords, and interactive micro-tools."
        ),
        url: "https://figxo.com/adsense-lab",
        imageUrl: "https://figxo.com/og-cover.png",
        authorName: "Raka Pratama",
        authorUrl: "https://figxo.com/about",
        publisherName: "FIGXO",
        publisherLogoUrl: "https://figxo.com/logo.png",
        datePublished: "2026-12-01",
        dateModified: "2026-12-20",
      });
    } else if (schemaKind === "faq") {
      setFaqs([
        {
          id: "sample-faq-1",
          question: tr(
            "Apakah Schema JSON-LD langsung menaikkan peringkat Google?",
            "Does JSON-LD Schema directly boost Google rankings?"
          ),
          answer: tr(
            "Tidak secara langsung, tetapi membantu mesin pencari memahami entitas, penulis, dan struktur halaman sehingga lebih akurat untuk rich result maupun kutipan AI.",
            "Not directly, but it helps search engines understand entities, authorship, and page structure for rich results and AI citations."
          ),
        },
        {
          id: "sample-faq-2",
          question: tr(
            "Di mana kode JSON-LD sebaiknya ditempatkan?",
            "Where should the JSON-LD script be placed?"
          ),
          answer: tr(
            "Anda dapat meletakkan tag <script type=\"application/ld+json\"> di dalam <head> atau tepat sebelum penutup </body>.",
            "You can place the <script type=\"application/ld+json\"> tag inside <head> or just before the closing </body> tag."
          ),
        },
      ]);
    } else {
      setBreadcrumbs([
        { id: "sample-bc-1", name: tr("Beranda", "Home"), url: "https://figxo.com/" },
        { id: "sample-bc-2", name: tr("Alat SEO", "SEO Tools"), url: "https://figxo.com/word-counter" },
        { id: "sample-bc-3", name: "Schema Generator", url: "https://figxo.com/schema-generator" },
      ]);
    }
  };

  const handleReset = () => {
    setNotice(null);
    if (schemaKind === "article") setArticle(EMPTY_ARTICLE);
    else if (schemaKind === "faq") setFaqs(EMPTY_FAQ);
    else setBreadcrumbs(EMPTY_BREADCRUMB);
  };

  const copyText = async (value: string, key: string) => {
    if (!value) return;
    setNotice(null);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(
        () => setCopiedKey((c) => (c === key ? null : c)),
        1800
      );
    } catch {
      setNotice(
        tr(
          "Gagal menyalin otomatis. Blok kode lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the code and press Ctrl+C."
        )
      );
    }
  };

  const handleDownload = () => {
    if (!generated.rawJson) return;
    const blob = new Blob([generated.rawJson], { type: "application/ld+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schema-${schemaKind}.jsonld`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const moveBreadcrumb = (index: number, direction: -1 | 1) => {
    setBreadcrumbs((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a technical SEO & structured data specialist. Review my generated ${schemaKind.toUpperCase()} JSON-LD markup below and check if it follows Google Search Central guidelines and E-E-A-T best practices.

JSON-LD:
${generated.rawJson || "(empty)"}

Please provide:
1. Missing recommended properties for richer entity understanding (e.g., sameAs, about, mentions, author credentials).
2. Consistency checks between this JSON-LD and visible on-page HTML content.
3. Suggestions for connecting this node with Organization/WebSite @id graph references.`;
    }
    return `Bertindaklah sebagai spesialis SEO teknis & structured data. Tinjau kode JSON-LD ${schemaKind.toUpperCase()} di bawah ini dan periksa kesesuaiannya dengan panduan Google Search Central serta sinyal E-E-A-T.

JSON-LD:
${generated.rawJson || "(kosong)"}

Mohon berikan:
1. Properti tambahan yang direkomendasikan agar pemahaman entitas lebih kuat (mis. sameAs, about, mentions, kredensial penulis).
2. Daftar cek konsistensi antara JSON-LD ini dengan teks yang tampil di halaman.
3. Saran menghubungkan node ini ke graf @id Organization/WebSite situs.`;
  }, [schemaKind, generated.rawJson, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("Generator Schema Markup (JSON-LD)", "Schema Markup (JSON-LD) Generator")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Buat kode JSON-LD valid untuk Article, FAQPage, dan BreadcrumbList secara aman dengan serialisasi otomatis di browser.",
              "Generate valid JSON-LD structured data for Article, FAQPage, and BreadcrumbList safely inside your browser."
            )}
          </p>
        </div>

        <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0">
          {(
            [
              { id: "article", label: "Article" },
              { id: "faq", label: "FAQPage" },
              { id: "breadcrumb", label: "Breadcrumb" },
            ] as Array<{ id: SchemaKind; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSchemaKind(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                schemaKind === tab.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {schemaKind === "faq" && (
        <div className="flex items-start gap-2.5 rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-xs text-sky-900">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-700" />
          <p>
            {tr(
              "Catatan jujur: sejak akhir 2023 Google membatasi tampilan FAQ rich result terutama untuk situs pemerintah & kesehatan tepercaya. Meski begitu, FAQPage JSON-LD tetap bermanfaat untuk memperjelas struktur tanya-jawab bagi crawler dan mesin AI.",
              "Honest note: since late 2023 Google limits FAQ rich results primarily to authoritative government and health websites. FAQPage JSON-LD still helps clarify Q&A structure for crawlers and AI answer engines."
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Form Column */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {schemaKind === "article"
                ? tr("Detail Artikel", "Article Details")
                : schemaKind === "faq"
                ? tr("Daftar Pertanyaan & Jawaban", "Questions & Answers")
                : tr("Hirarki Navigasi Breadcrumb", "Breadcrumb Trail")}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>{tr("Contoh", "Sample")}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr("Reset", "Reset")}</span>
              </button>
            </div>
          </div>

          {schemaKind === "article" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Tipe Schema", "Schema Type")}
                </label>
                <select
                  value={article.type}
                  onChange={(e) =>
                    setArticle((p) => ({
                      ...p,
                      type: e.target.value as ArticleType,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="Article">Article</option>
                  <option value="BlogPosting">BlogPosting</option>
                  <option value="NewsArticle">NewsArticle</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL Halaman", "Page URL")}
                </label>
                <input
                  type="url"
                  value={article.url}
                  onChange={(e) => setArticle((p) => ({ ...p, url: e.target.value }))}
                  placeholder="https://example.com/artikel"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Headline / Judul *", "Headline / Title *")}
                </label>
                <input
                  type="text"
                  value={article.headline}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, headline: e.target.value }))
                  }
                  placeholder={tr(
                    "Judul lengkap artikel (idealnya <= 110 karakter)",
                    "Full article headline (ideally <= 110 chars)"
                  )}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Deskripsi Singkat", "Short Description")}
                </label>
                <textarea
                  rows={2}
                  value={article.description}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder={tr(
                    "Ringkasan isi artikel 1–2 kalimat...",
                    "1–2 sentence summary of the article..."
                  )}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL Gambar Utama", "Featured Image URL")}
                </label>
                <input
                  type="url"
                  value={article.imageUrl}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, imageUrl: e.target.value }))
                  }
                  placeholder="https://example.com/images/cover.jpg"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Nama Penulis", "Author Name")}
                </label>
                <input
                  type="text"
                  value={article.authorName}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, authorName: e.target.value }))
                  }
                  placeholder="Raka Pratama"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL Profil Penulis (opsional)", "Author Profile URL (optional)")}
                </label>
                <input
                  type="url"
                  value={article.authorUrl}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, authorUrl: e.target.value }))
                  }
                  placeholder="https://example.com/about"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Nama Penerbit / Situs", "Publisher / Site Name")}
                </label>
                <input
                  type="text"
                  value={article.publisherName}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, publisherName: e.target.value }))
                  }
                  placeholder="FIGXO"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL Logo Penerbit (opsional)", "Publisher Logo URL (optional)")}
                </label>
                <input
                  type="url"
                  value={article.publisherLogoUrl}
                  onChange={(e) =>
                    setArticle((p) => ({
                      ...p,
                      publisherLogoUrl: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/logo.png"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Tanggal Terbit", "Date Published")}
                </label>
                <input
                  type="date"
                  value={article.datePublished}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, datePublished: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("Tanggal Modifikasi", "Date Modified")}
                </label>
                <input
                  type="date"
                  value={article.dateModified}
                  onChange={(e) =>
                    setArticle((p) => ({ ...p, dateModified: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
            </div>
          )}

          {schemaKind === "faq" && (
            <div className="space-y-3">
              {faqs.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Q&amp;A #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFaqs((prev) =>
                          prev.length > 1
                            ? prev.filter((x) => x.id !== item.id)
                            : [{ id: `faq-${Date.now()}`, question: "", answer: "" }]
                        )
                      }
                      className="text-slate-400 hover:text-rose-600 cursor-pointer p-1"
                      aria-label={tr("Hapus pertanyaan", "Remove question")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.question}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, question: e.target.value } : x
                        )
                      )
                    }
                    placeholder={tr("Pertanyaan...", "Question...")}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <textarea
                    rows={2}
                    value={item.answer}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, answer: e.target.value } : x
                        )
                      )
                    }
                    placeholder={tr("Jawaban ringkas & jelas...", "Clear, concise answer...")}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setFaqs((prev) => [
                    ...prev,
                    { id: `faq-${Date.now()}`, question: "", answer: "" },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-dashed border-slate-300 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 w-full justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr("Tambah Pertanyaan Baru", "Add Another Q&A")}</span>
              </button>
            </div>
          )}

          {schemaKind === "breadcrumb" && (
            <div className="space-y-2.5">
              {breadcrumbs.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-200 text-slate-700 text-[11px] font-bold shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      setBreadcrumbs((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, name: e.target.value } : x
                        )
                      )
                    }
                    placeholder={tr("Label (mis. Beranda)", "Label (e.g. Home)")}
                    className="sm:w-1/3 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) =>
                      setBreadcrumbs((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, url: e.target.value } : x
                        )
                      )
                    }
                    placeholder="https://example.com/kategori"
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <div className="flex items-center gap-1 self-end sm:self-auto shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBreadcrumb(idx, -1)}
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      aria-label={tr("Pindah ke atas", "Move up")}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === breadcrumbs.length - 1}
                      onClick={() => moveBreadcrumb(idx, 1)}
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      aria-label={tr("Pindah ke bawah", "Move down")}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBreadcrumbs((prev) =>
                          prev.length > 1
                            ? prev.filter((x) => x.id !== item.id)
                            : [{ id: `bc-${Date.now()}`, name: "", url: "" }]
                        )
                      }
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label={tr("Hapus item", "Remove item")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setBreadcrumbs((prev) => [
                    ...prev,
                    { id: `bc-${Date.now()}`, name: "", url: "" },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-dashed border-slate-300 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 w-full justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr("Tambah Level Breadcrumb", "Add Breadcrumb Level")}</span>
              </button>
            </div>
          )}
        </section>

        {/* Output Column */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3 lg:sticky lg:top-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <Code2 className="w-3.5 h-3.5 text-emerald-700" />
              JSON-LD Output
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void copyText(generated.rawJson, "raw-json")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {copiedKey === "raw-json" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                title={tr("Unduh .jsonld", "Download .jsonld")}
              >
                <Download className="w-3.5 h-3.5" />
                <span>.jsonld</span>
              </button>
            </div>
          </div>

          {generated.warnings.length > 0 && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-1">
              {generated.warnings.map((w, i) => (
                <div
                  key={i}
                  className="flex items-start gap-1.5 text-[11px] text-amber-900"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <pre className="rounded-lg bg-slate-900 text-emerald-300 p-3.5 text-[11px] font-mono overflow-x-auto max-h-[420px] overflow-y-auto leading-relaxed">
            {generated.scriptTag}
          </pre>

          <button
            type="button"
            onClick={() => void copyText(generated.scriptTag, "script-tag")}
            className="btn-cta-accent w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer"
          >
            {copiedKey === "script-tag" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{tr("Tag <script> Tersalin!", "<script> Tag Copied!")}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{tr("Salin Tag <script> JSON-LD", "Copy JSON-LD <script> Tag")}</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-500">
            {tr(
              "Tempel di dalam <head> atau sebelum </body>, lalu uji dengan Google Rich Results Test.",
              "Paste inside <head> or before </body>, then verify with Google Rich Results Test."
            )}
          </p>
        </section>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("Schema Markup Generator", "Schema Markup Generator")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
