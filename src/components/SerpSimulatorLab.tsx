import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Monitor,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

// Approximate Google SERP desktop limits (Arial 20px title, Arial 14px description)
const TITLE_PX_LIMIT = 580;
const DESC_PX_LIMIT_DESKTOP = 920;
const DESC_PX_LIMIT_MOBILE = 680;
const TITLE_CHAR_HINT = 60;
const DESC_CHAR_HINT = 160;

function truncateToPixelWidth(
  text: string,
  maxPx: number,
  measure: (s: string) => number
): { text: string; truncated: boolean } {
  if (!text) return { text: "", truncated: false };
  if (measure(text) <= maxPx) return { text, truncated: false };
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${text.slice(0, mid)}...`) <= maxPx) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return {
    text: `${text.slice(0, Math.max(0, lo)).trimEnd()}...`,
    truncated: true,
  };
}

function formatBreadcrumbUrl(rawUrl: string): { host: string; trail: string } {
  const clean = rawUrl.trim();
  if (!clean) return { host: "figxo.com", trail: "blog › seo-guide" };
  try {
    const parsed = new URL(/^https?:\/\//i.test(clean) ? clean : `https://${clean}`);
    const segments = parsed.pathname.split("/").filter(Boolean);
    return {
      host: parsed.hostname,
      trail: segments.length > 0 ? segments.join(" › ") : "",
    };
  } catch {
    return { host: clean.slice(0, 40), trail: "" };
  }
}

export const SerpSimulatorLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [siteName, setSiteName] = useState("FIGXO");
  const [url, setUrl] = useState("https://figxo.com/word-counter");
  const [title, setTitle] = useState(
    isEn
      ? "SEO Word & Keyword Density Counter – Free & Fast | FIGXO"
      : "Penghitung Kata & Kepadatan Keyword SEO – Gratis | FIGXO"
  );
  const [description, setDescription] = useState(
    isEn
      ? "Measure words, characters, reading time, and Top 10 bigram/trigram keyword density locally in your browser with built-in English & Indonesian stop-word filtering."
      : "Hitung kata, karakter, waktu baca, dan Top 10 kepadatan frasa 1–3 kata secara instan di browser dengan filter stop words Indonesia dan Inggris."
  );
  const [showDate, setShowDate] = useState(false);
  const [dateLabel, setDateLabel] = useState("Dec 20, 2026");
  const [keyword, setKeyword] = useState("");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [copiedHtml, setCopiedHtml] = useState(false);

  const measurePx = useCallback((text: string, font: string): number => {
    const canvas = canvasRef.current;
    if (!canvas) return text.length * 7;
    const ctx = canvas.getContext("2d");
    if (!ctx) return text.length * 7;
    ctx.font = font;
    return Math.round(ctx.measureText(text).width);
  }, []);

  const [metrics, setMetrics] = useState({
    titlePx: 0,
    descPx: 0,
    renderedTitle: "",
    titleTruncated: false,
    renderedDesc: "",
    descTruncated: false,
  });

  useEffect(() => {
    const titleFont = "400 20px Arial, sans-serif";
    const descFont = "400 14px Arial, sans-serif";
    const fullDesc = showDate && dateLabel.trim() ? `${dateLabel.trim()} — ${description}` : description;
    const activeDescLimit =
      device === "desktop" ? DESC_PX_LIMIT_DESKTOP : DESC_PX_LIMIT_MOBILE;

    const titlePx = measurePx(title, titleFont);
    const descPx = measurePx(fullDesc, descFont);
    const tTrunc = truncateToPixelWidth(title, TITLE_PX_LIMIT, (s) =>
      measurePx(s, titleFont)
    );
    const dTrunc = truncateToPixelWidth(fullDesc, activeDescLimit, (s) =>
      measurePx(s, descFont)
    );

    setMetrics({
      titlePx,
      descPx,
      renderedTitle: tTrunc.text,
      titleTruncated: tTrunc.truncated,
      renderedDesc: dTrunc.text,
      descTruncated: dTrunc.truncated,
    });
  }, [title, description, showDate, dateLabel, device, measurePx]);

  const urlDisplay = useMemo(() => formatBreadcrumbUrl(url), [url]);

  const activeDescLimit =
    device === "desktop" ? DESC_PX_LIMIT_DESKTOP : DESC_PX_LIMIT_MOBILE;

  const titlePct = Math.min(100, Math.round((metrics.titlePx / TITLE_PX_LIMIT) * 100));
  const descPct = Math.min(100, Math.round((metrics.descPx / activeDescLimit) * 100));

  const titleStatus =
    metrics.titlePx === 0
      ? "empty"
      : metrics.titlePx <= TITLE_PX_LIMIT
      ? "ok"
      : "over";
  const descStatus =
    metrics.descPx === 0
      ? "empty"
      : metrics.descPx <= activeDescLimit
      ? "ok"
      : "over";

  const renderHighlighted = (text: string) => {
    const kw = keyword.trim();
    if (!kw) return text;
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escaped})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, idx) =>
      part.toLowerCase() === kw.toLowerCase() ? (
        <strong key={idx} className="font-semibold text-slate-900">
          {part}
        </strong>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const metaTagsSnippet = useMemo(
    () =>
      `<title>${escapeHtml(title.trim())}</title>\n<meta name="description" content="${escapeHtml(
        description.trim()
      )}" />`,
    [title, description]
  );

  const handleCopyMeta = async () => {
    try {
      await navigator.clipboard.writeText(metaTagsSnippet);
      setCopiedHtml(true);
      window.setTimeout(() => setCopiedHtml(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as an SEO CTR copywriter. Review my Google SERP snippet below and suggest 3 stronger title + meta description pairs that stay within pixel limits (${TITLE_PX_LIMIT}px title / ${DESC_PX_LIMIT_DESKTOP}px description) and resist zero-click AI Overviews.

Current URL: ${url || "https://example.com/"}
Target Keyword: ${keyword || "(not set)"}
Current Title (${title.length} chars / ${metrics.titlePx}px): ${title}
Current Meta Description (${description.length} chars / ${metrics.descPx}px): ${description}

Return 3 concise variations with a clear curiosity or utility hook and explain why each earns more clicks.`;
    }

    return `Bertindaklah sebagai copywriter SEO spesialis CTR. Evaluasi cuplikan Google SERP saya di bawah dan berikan 3 variasi pasangan Title + Meta Description yang lebih menarik klik, aman dari pemotongan piksel (${TITLE_PX_LIMIT}px judul / ${DESC_PX_LIMIT_DESKTOP}px deskripsi), serta tahan AI Overview.

URL Saat Ini: ${url || "https://example.com/"}
Kata Kunci Target: ${keyword || "(belum diisi)"}
Title Saat Ini (${title.length} karakter / ${metrics.titlePx}px): ${title}
Meta Description Saat Ini (${description.length} karakter / ${metrics.descPx}px): ${description}

Sertakan alasan singkat mengapa masing-masing variasi berpotensi menaikkan rasio klik (CTR).`;
  }, [url, keyword, title, description, metrics.titlePx, metrics.descPx, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("SERP Snippet Simulator", "SERP Snippet Simulator")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Ukur lebar piksel asli judul & meta description memakai HTML5 Canvas dan lihat pratinjau hasil pencarian Google versi Desktop maupun Mobile.",
              "Measure exact pixel widths of your SEO title and meta description using HTML5 Canvas with live Desktop and Mobile Google previews."
            )}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                device === "desktop"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                device === "mobile"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setSiteName("FIGXO");
              setUrl("https://figxo.com/word-counter");
              setTitle(
                isEn
                  ? "SEO Word & Keyword Density Counter – Free & Fast | FIGXO"
                  : "Penghitung Kata & Kepadatan Keyword SEO – Gratis | FIGXO"
              );
              setDescription(
                isEn
                  ? "Measure words, characters, reading time, and Top 10 bigram/trigram keyword density locally in your browser with built-in English & Indonesian stop-word filtering."
                  : "Hitung kata, karakter, waktu baca, dan Top 10 kepadatan frasa 1–3 kata secara instan di browser dengan filter stop words Indonesia dan Inggris."
              );
              setKeyword(isEn ? "keyword density" : "kepadatan");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr("Reset Contoh", "Sample")}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Form Inputs */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {tr("Input Metadata", "Metadata Inputs")}
            </h2>
            <button
              type="button"
              onClick={() => {
                setTitle("");
                setDescription("");
                setUrl("");
                setKeyword("");
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>{tr("Kosongkan", "Clear")}</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {tr("Nama Situs", "Site Name")}
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {tr("Sorot Kata Kunci (opsional)", "Highlight Keyword (optional)")}
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={tr("contoh: keyword density", "e.g. keyword density")}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              URL
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://figxo.com/artikel-anda"
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          {/* Title with pixel meter */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="font-semibold text-slate-700">
                SEO Title
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  titleStatus === "over"
                    ? "text-rose-700 font-semibold"
                    : titleStatus === "ok"
                    ? "text-emerald-700"
                    : "text-slate-400"
                }`}
              >
                {title.length}/{TITLE_CHAR_HINT} {tr("kar", "ch")} ·{" "}
                {metrics.titlePx}/{TITLE_PX_LIMIT}px
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  titleStatus === "over" ? "bg-rose-500" : "bg-emerald-600"
                }`}
                style={{ width: `${titlePct}%` }}
              />
            </div>
          </div>

          {/* Description with pixel meter */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="font-semibold text-slate-700">
                Meta Description
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  descStatus === "over"
                    ? "text-rose-700 font-semibold"
                    : descStatus === "ok"
                    ? "text-emerald-700"
                    : "text-slate-400"
                }`}
              >
                {description.length}/{DESC_CHAR_HINT} {tr("kar", "ch")} ·{" "}
                {metrics.descPx}/{activeDescLimit}px
              </span>
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white resize-y"
            />
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  descStatus === "over" ? "bg-rose-500" : "bg-emerald-600"
                }`}
                style={{ width: `${descPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showDate}
                onChange={(e) => setShowDate(e.target.checked)}
                className="rounded accent-emerald-700"
              />
              <span>{tr("Tampilkan tanggal terbit", "Show publish date")}</span>
            </label>
            {showDate && (
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md w-36"
              />
            )}
          </div>
        </section>

        {/* Live Google Preview + HTML snippet */}
        <section className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {device === "desktop"
                  ? tr("Pratinjau Google (Desktop)", "Google Preview (Desktop)")
                  : tr("Pratinjau Google (Mobile)", "Google Preview (Mobile)")}
              </h2>
              {(metrics.titleTruncated || metrics.descTruncated) && (
                <span className="text-[11px] font-medium text-amber-700">
                  {tr(
                    "Terpotong otomatis (...)",
                    "Truncated (...)"
                  )}
                </span>
              )}
            </div>

            <div
              className={`rounded-lg border border-slate-200 bg-white p-4 ${
                device === "mobile" ? "max-w-[380px]" : "w-full"
              }`}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] font-bold text-slate-700 shrink-0">
                  {(siteName.trim()[0] || "F").toUpperCase()}
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-sm text-slate-800 truncate">
                    {siteName.trim() || urlDisplay.host}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {urlDisplay.host}
                    {urlDisplay.trail ? ` › ${urlDisplay.trail}` : ""}
                  </div>
                </div>
              </div>

              <div className="text-[20px] leading-[1.3] text-[#1a0dab] hover:underline font-normal break-words">
                {metrics.renderedTitle ||
                  tr("Judul halaman Anda akan tampil di sini", "Your page title will appear here")}
              </div>

              <p className="mt-1 text-[14px] leading-[1.58] text-[#4d5156] break-words">
                {showDate && dateLabel.trim() && (
                  <span className="text-slate-500">{dateLabel.trim()} — </span>
                )}
                {renderHighlighted(
                  metrics.renderedDesc ||
                    tr(
                      "Meta description halaman Anda akan tampil di sini.",
                      "Your meta description will appear here."
                    )
                )}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
              <span className="text-xs font-semibold text-slate-700">
                {tr("Salin Tag HTML", "Copy HTML Meta Tags")}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMeta()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {copiedHtml ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{tr("Tersalin", "Copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr("Salin HTML", "Copy HTML")}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[11px] sm:text-xs font-mono text-slate-800 bg-slate-50/40 overflow-x-auto leading-relaxed">
              {metaTagsSnippet}
            </pre>
          </div>
        </section>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("SERP Snippet Simulator", "SERP Snippet Simulator")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
