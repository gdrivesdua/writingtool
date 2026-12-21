import React, { useCallback, useMemo, useState } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Link2,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import {
  convertTextCase,
  slugifyLine,
  type TextCaseMode,
} from "../utils/textSeoTools";

const SAMPLE_TITLES_ID = [
  "10 Cara Optimasi RPM AdSense untuk Blog Indonesia di Tahun 2026!",
  "Panduan Lengkap & Praktis: Membuat Micro-Tool Kalkulator SEO",
  "Review Jujur Hosting Murah — Mana yang Paling Cepat untuk Tier-1?",
].join("\n");

const SAMPLE_TITLES_EN = [
  "10 Proven Ways to Boost AdSense RPM for Niche Sites in 2026!",
  "The Complete & Practical Guide to Building SEO Micro-Tools",
  "Honest VPS Hosting Benchmarks — Which Is Fastest for Tier-1 Traffic?",
].join("\n");

const CASE_OPTIONS: Array<{
  mode: TextCaseMode;
  label: string;
  descId: string;
  descEn: string;
}> = [
  {
    mode: "title",
    label: "Title Case",
    descId: "Kapital di awal kata utama",
    descEn: "Capitalize major words",
  },
  {
    mode: "sentence",
    label: "Sentence case",
    descId: "Kapital di awal kalimat",
    descEn: "Capitalize first letter",
  },
  {
    mode: "upper",
    label: "UPPERCASE",
    descId: "Semua huruf kapital",
    descEn: "All capital letters",
  },
  {
    mode: "lower",
    label: "lowercase",
    descId: "Semua huruf kecil",
    descEn: "All lowercase letters",
  },
  {
    mode: "snake",
    label: "snake_case",
    descId: "Pemisah garis bawah",
    descEn: "Underscore separated",
  },
  {
    mode: "camel",
    label: "camelCase",
    descId: "Format variabel JS",
    descEn: "Camel identifier style",
  },
];

export const SlugCaseConverterLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [inputText, setInputText] = useState("");
  const [previousText, setPreviousText] = useState<string | null>(null);
  const [activeCaseLabel, setActiveCaseLabel] = useState<string | null>(null);
  const [removeStopWords, setRemoveStopWords] = useState(true);
  const [removeNumbers, setRemoveNumbers] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const slugLines = useMemo(() => {
    const rawLines = inputText.split(/\r?\n/);
    return rawLines
      .map((raw) => raw.trim())
      .filter(Boolean)
      .map((original) => ({
        original,
        slug: slugifyLine(original, { removeStopWords, removeNumbers }),
      }))
      .filter((entry) => entry.slug.length > 0);
  }, [inputText, removeStopWords, removeNumbers]);

  const combinedSlugs = useMemo(
    () => slugLines.map((s) => s.slug).join("\n"),
    [slugLines]
  );

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const copyValue = async (value: string, key: string) => {
    if (!value) return;
    setNotice(null);
    try {
      await navigator.clipboard.writeText(value);
      markCopied(key);
    } catch {
      setNotice(
        tr(
          "Gagal menyalin otomatis. Silakan blok teks lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the text and press Ctrl+C."
        )
      );
    }
  };

  const handlePaste = async () => {
    setNotice(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setPreviousText(inputText || null);
        setInputText(clip);
        setActiveCaseLabel(null);
      } else {
        setNotice(tr("Clipboard Anda kosong.", "Your clipboard is empty."));
      }
    } catch {
      setNotice(
        tr(
          "Akses clipboard diblokir browser. Tekan Ctrl+V / ⌘V langsung di area input.",
          "Clipboard access was blocked. Press Ctrl+V / ⌘V directly inside the input."
        )
      );
    }
  };

  const handleConvertCase = (mode: TextCaseMode, label: string) => {
    if (!inputText.trim()) return;
    setNotice(null);
    setPreviousText(inputText);
    setInputText(convertTextCase(inputText, mode));
    setActiveCaseLabel(label);
  };

  const handleUndo = () => {
    if (previousText === null) return;
    setInputText(previousText);
    setPreviousText(null);
    setActiveCaseLabel(null);
  };

  const buildAiPrompt = useCallback(() => {
    const sampleInput = inputText.trim()
      ? inputText.trim().slice(0, 1200)
      : isEn
      ? "10 Proven Ways to Boost AdSense RPM in 2026"
      : "10 Cara Optimasi RPM AdSense untuk Blog Indonesia 2026";
    const sampleSlugs =
      combinedSlugs ||
      slugifyLine(sampleInput.split(/\r?\n/)[0] || "", {
        removeStopWords,
        removeNumbers,
      });

    if (isEn) {
      return `Act as a technical SEO editor. Review the article title(s) and generated URL slug(s) below.

Input Title(s):
"""
${sampleInput}
"""

Current Generated Slug(s) (remove stop words: ${removeStopWords ? "YES" : "NO"}, remove numbers: ${removeNumbers ? "YES" : "NO"}):
"""
${sampleSlugs}
"""

Please provide:
1. Cleaner, evergreen URL slug alternatives (target 3–5 words, <= 60 chars, no fragile year unless strictly necessary).
2. 3 higher-CTR anti-AI-Overview headline variations for each title (using clear proof/utility hooks).
3. Brief check for any duplicate intent or keyword cannibalization across the titles.`;
    }

    return `Bertindaklah sebagai editor SEO teknis. Tinjau judul artikel dan URL slug hasil konversi di bawah ini.

Judul Input:
"""
${sampleInput}
"""

Hasil Slug Saat Ini (hapus stop words: ${removeStopWords ? "YA" : "TIDAK"}, hapus angka: ${removeNumbers ? "YA" : "TIDAK"}):
"""
${sampleSlugs}
"""

Mohon berikan:
1. Alternatif URL slug yang lebih singkat, bersih, dan evergreen (3–5 kata, <= 60 karakter, hindari tahun bila tidak wajib).
2. 3 variasi judul yang lebih menarik klik dan tahan ringkasan AI Overview untuk setiap baris.
3. Catatan singkat bila ada potensi tumpang tindih topik atau keyword cannibalization antar judul.`;
  }, [inputText, combinedSlugs, removeStopWords, removeNumbers, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr(
              "Konverter Slug SEO & Text Case",
              "SEO Slug & Text Case Converter"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Ubah judul artikel (satuan atau massal multi-baris) menjadi URL slug bersih bebas simbol serta konversi format huruf dalam 1 klik.",
              "Convert single or multi-line article titles into clean SEO URL slugs and transform text casing in one click."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setPreviousText(inputText || null);
            setActiveCaseLabel(null);
            setInputText(isEn ? SAMPLE_TITLES_EN : SAMPLE_TITLES_ID);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
          <span>{tr("Muat Contoh Judul", "Load Sample Titles")}</span>
        </button>
      </div>

      {/* Main Input */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Type className="w-3.5 h-3.5 text-slate-500" />
            {tr(
              "Input Teks Utama (mendukung multi-baris)",
              "Main Text Input (multi-line supported)"
            )}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {previousText !== null && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-medium text-amber-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr("Urungkan", "Undo")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handlePaste()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>{tr("Tempel", "Paste")}</span>
            </button>
            <button
              type="button"
              onClick={() => void copyValue(inputText, "input")}
              disabled={!inputText}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-700 cursor-pointer"
            >
              {copiedKey === "input" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{tr("Tersalin", "Copied")}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{tr("Salin", "Copy")}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviousText(inputText || null);
                setInputText("");
                setActiveCaseLabel(null);
                setNotice(null);
              }}
              disabled={!inputText}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Bersihkan", "Clear")}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
            {notice}
          </div>
        )}

        <textarea
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            setActiveCaseLabel(null);
          }}
          placeholder={tr(
            "Ketik atau tempel satu atau beberapa judul artikel (satu judul per baris)...",
            "Type or paste one or more article titles (one title per line)..."
          )}
          aria-label={tr("Input judul atau teks", "Title or text input")}
          rows={5}
          className="w-full p-4 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none resize-y leading-relaxed"
        />

        {/* Quick Text Case Converter bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {tr("Konverter Format Huruf (Text Case)", "Text Case Converter")}
            </span>
            {activeCaseLabel && (
              <span className="text-[11px] font-medium text-emerald-700">
                {tr(
                  `Format diterapkan: ${activeCaseLabel}`,
                  `Applied: ${activeCaseLabel}`
                )}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {CASE_OPTIONS.map((opt) => (
              <button
                key={opt.mode}
                type="button"
                disabled={!inputText.trim()}
                onClick={() => handleConvertCase(opt.mode, opt.label)}
                title={isEn ? opt.descEn : opt.descId}
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-slate-900 hover:bg-slate-900 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors text-left cursor-pointer group"
              >
                <div className="text-xs font-semibold leading-tight">
                  {opt.label}
                </div>
                <div className="text-[10px] text-slate-500 group-hover:text-slate-300 mt-0.5 truncate">
                  {isEn ? opt.descEn : opt.descId}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SEO Slug Generator */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              {tr("SEO Slug Generator", "SEO Slug Generator")}
            </h2>
          </div>

          <button
            type="button"
            disabled={!combinedSlugs}
            onClick={() => void copyValue(combinedSlugs, "all-slugs")}
            className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer self-start sm:self-auto"
          >
            {copiedKey === "all-slugs" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>
                  {slugLines.length > 1
                    ? tr("Semua Slug Tersalin!", "All Slugs Copied!")
                    : tr("Slug Tersalin!", "Slug Copied!")}
                </span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {slugLines.length > 1
                    ? tr(
                        `Salin Semua Slug (${slugLines.length})`,
                        `Copy All Slugs (${slugLines.length})`
                      )
                    : tr("Copy Slug", "Copy Slug")}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Options */}
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={removeStopWords}
              onChange={(e) => setRemoveStopWords(e.target.checked)}
              className="rounded accent-emerald-700"
            />
            <span>
              {tr(
                "Hapus kata sambung umum (stop words Indonesia & Inggris)",
                "Remove common stop words (Indonesian & English)"
              )}
            </span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={removeNumbers}
              onChange={(e) => setRemoveNumbers(e.target.checked)}
              className="rounded accent-emerald-700"
            />
            <span>{tr("Hapus angka", "Remove numbers")}</span>
          </label>
        </div>

        {/* Output list */}
        {slugLines.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-500">
            {tr(
              "Hasil URL slug bersih akan muncul otomatis di sini (tanpa simbol, huruf kecil, tanpa tanda hubung ganda).",
              "Clean SEO URL slugs appear automatically here (lowercase, punctuation stripped, no double hyphens)."
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {slugLines.map((item, idx) => {
              const copyId = `slug-${idx}`;
              const isIdealLen = item.slug.length <= 60;
              return (
                <div
                  key={`${idx}-${item.slug}`}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[11px] text-slate-500 truncate">
                      {item.original}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="text-xs sm:text-sm font-mono font-semibold text-emerald-800 break-all">
                        /{item.slug}
                      </code>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          isIdealLen
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.slug.length} {tr("kar", "ch")}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyValue(item.slug, copyId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    {copiedKey === copyId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{tr("Disalin", "Copied")}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{tr("Copy Slug", "Copy Slug")}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Auto-Generate AI Prompt Bridge */}
      <AiPromptBridgeBox
        toolLabel={tr(
          "Konverter Slug SEO & Text Case",
          "SEO Slug & Text Case Converter"
        )}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
