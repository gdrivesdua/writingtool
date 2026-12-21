import React, { useCallback, useMemo, useState } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  AlertTriangle,
  ArrowRightLeft,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

interface UtmFields {
  baseUrl: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  id: string;
}

const DEFAULT_FIELDS: UtmFields = {
  baseUrl: "",
  source: "",
  medium: "",
  campaign: "",
  term: "",
  content: "",
  id: "",
};

const QUICK_PRESETS: Array<{ label: string; source: string; medium: string }> = [
  { label: "Pinterest Pin", source: "pinterest", medium: "social" },
  { label: "Reddit Comment", source: "reddit", medium: "community" },
  { label: "Newsletter", source: "newsletter", medium: "email" },
  { label: "YouTube Shorts", source: "youtube", medium: "video" },
  { label: "X / Twitter", source: "twitter", medium: "social" },
  { label: "WhatsApp", source: "whatsapp", medium: "referral" },
];

function normalizeUtmValue(raw: string, lowercase: boolean): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const formatted = lowercase ? trimmed.toLowerCase() : trimmed;
  return formatted.replace(/\s+/g, "_");
}

function tryParseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
}

export const UtmBuilderLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [mode, setMode] = useState<"builder" | "parser">("builder");
  const [fields, setFields] = useState<UtmFields>(DEFAULT_FIELDS);
  const [forceLowercase, setForceLowercase] = useState(true);
  const [rawParseInput, setRawParseInput] = useState("");
  const [customParams, setCustomParams] = useState<
    Array<{ key: string; value: string }>
  >([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const builtResult = useMemo(() => {
    const parsed = tryParseUrl(fields.baseUrl);
    if (!fields.baseUrl.trim()) return { url: "", error: "" };
    if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
      return {
        url: "",
        error: tr(
          "URL dasar tidak valid. Contoh: https://figxo.com/artikel",
          "Invalid base URL. Example: https://figxo.com/article"
        ),
      };
    }

    const utmEntries: Array<[string, string]> = [
      ["utm_source", normalizeUtmValue(fields.source, forceLowercase)],
      ["utm_medium", normalizeUtmValue(fields.medium, forceLowercase)],
      ["utm_campaign", normalizeUtmValue(fields.campaign, forceLowercase)],
      ["utm_term", normalizeUtmValue(fields.term, forceLowercase)],
      ["utm_content", normalizeUtmValue(fields.content, forceLowercase)],
      ["utm_id", normalizeUtmValue(fields.id, forceLowercase)],
    ];

    for (const [k, v] of utmEntries) {
      if (v) parsed.searchParams.set(k, v);
      else parsed.searchParams.delete(k);
    }

    for (const cp of customParams) {
      const k = cp.key.trim();
      const v = cp.value.trim();
      if (k && v) parsed.searchParams.set(k, v);
    }

    return { url: parsed.toString(), error: "" };
  }, [fields, forceLowercase, customParams, tr]);

  const parsedResult = useMemo(() => {
    const trimmed = rawParseInput.trim();
    if (!trimmed) return null;
    const urlObj = tryParseUrl(trimmed);
    if (!urlObj || (urlObj.protocol !== "http:" && urlObj.protocol !== "https:")) {
      return {
        origin: "",
        pathname: "",
        hash: "",
        cleanUrl: "",
        params: [] as Array<{ key: string; value: string; isUtm: boolean }>,
        error: tr("URL tidak valid untuk diurai.", "Invalid URL to parse."),
      };
    }
    const params = Array.from(urlObj.searchParams.entries()).map(([key, value]) => ({
      key,
      value,
      isUtm: key.toLowerCase().startsWith("utm_"),
    }));
    const cleanUrl = `${urlObj.origin}${urlObj.pathname}${urlObj.hash}`;
    return {
      origin: urlObj.origin,
      pathname: urlObj.pathname,
      hash: urlObj.hash,
      cleanUrl,
      params,
      error: "",
    };
  }, [rawParseInput, tr]);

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
          "Gagal menyalin otomatis. Blok teks lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the text and press Ctrl+C."
        )
      );
    }
  };

  const handleLoadIntoBuilder = () => {
    if (!parsedResult || parsedResult.error) return;
    const map = new Map(
      parsedResult.params.map((p) => [p.key.toLowerCase(), p.value])
    );
    const extras = parsedResult.params
      .filter((p) => !p.isUtm)
      .map((p) => ({ key: p.key, value: p.value }));
    setFields({
      baseUrl: `${parsedResult.origin}${parsedResult.pathname}${parsedResult.hash}`,
      source: map.get("utm_source") || "",
      medium: map.get("utm_medium") || "",
      campaign: map.get("utm_campaign") || "",
      term: map.get("utm_term") || "",
      content: map.get("utm_content") || "",
      id: map.get("utm_id") || "",
    });
    setCustomParams(extras);
    setMode("builder");
  };

  const handlePasteParser = async () => {
    setNotice(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setRawParseInput(clip);
    } catch {
      setNotice(
        tr(
          "Akses clipboard diblokir. Tempel langsung dengan Ctrl+V.",
          "Clipboard access blocked. Paste directly using Ctrl+V."
        )
      );
    }
  };

  const buildAiPrompt = useCallback(() => {
    const activeUrl =
      mode === "builder"
        ? builtResult.url || fields.baseUrl || "https://figxo.com/"
        : rawParseInput || "https://figxo.com/?utm_source=pinterest&utm_medium=social&utm_campaign=launch";

    if (isEn) {
      return `Act as a web analytics & GA4 attribution specialist. Review my campaign UTM tagging below and suggest a clean, consistent naming convention.

Mode: ${mode === "builder" ? "UTM Campaign Builder" : "URL Parameter Parser"}
URL: ${activeUrl}

Please provide:
1. Consistency & GA4 Default Channel Grouping check (will GA4 classify this source/medium correctly?).
2. Improved lowercase naming convention for source, medium, campaign, and content across Pinterest, Reddit, YouTube Shorts, and email newsletters.
3. Canonical URL & tracking hygiene tips so UTM parameters do not cause SEO duplicate indexing.`;
    }

    return `Bertindaklah sebagai spesialis web analytics & atribusi GA4. Tinjau penandaan URL UTM kampanye saya di bawah dan rekomendasikan standar penamaan yang rapi.

Mode: ${mode === "builder" ? "Pembuat URL UTM" : "Parser Parameter URL"}
URL: ${activeUrl}

Mohon berikan:
1. Cek kesesuaian dengan GA4 Default Channel Grouping (apakah source/medium ini terbaca di channel yang benar?).
2. Rekomendasi konvensi penamaan huruf kecil yang konsisten untuk Pinterest, Reddit, YouTube Shorts, dan newsletter email.
3. Tips tag canonical & kebersihan URL agar parameter UTM tidak memicu duplikasi indeks di Google Search.`;
  }, [mode, builtResult.url, fields.baseUrl, rawParseInput, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("UTM Builder & URL Parser", "UTM Builder & URL Parser")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Rakit URL kampanye dengan parameter UTM standar GA4 atau urai parameter dari tautan yang sudah ada memakai URLSearchParams langsung di browser.",
              "Build GA4-ready UTM campaign links or dissect query parameters from any existing URL locally using URLSearchParams."
            )}
          </p>
        </div>

        <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode("builder")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === "builder"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("UTM Builder", "UTM Builder")}
          </button>
          <button
            type="button"
            onClick={() => setMode("parser")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === "parser"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("URL Parser", "URL Parser")}
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {mode === "builder" ? (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
                  {tr("Preset Cepat:", "Quick Presets:")}
                </span>
                {QUICK_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setFields((prev) => ({
                        ...prev,
                        source: p.source,
                        medium: p.medium,
                      }))
                    }
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFields({
                      baseUrl: "https://figxo.com/word-counter",
                      source: "pinterest",
                      medium: "social",
                      campaign: "seo_toolkit_2026",
                      term: "word counter",
                      content: "infographic_pin_a",
                      id: "",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{tr("Contoh", "Sample")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFields(DEFAULT_FIELDS);
                    setCustomParams([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr("Reset", "Reset")}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL Halaman Tujuan *", "Destination Website URL *")}
                </label>
                <input
                  type="url"
                  value={fields.baseUrl}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, baseUrl: e.target.value }))
                  }
                  placeholder="https://figxo.com/word-counter"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_source <span className="font-normal text-slate-400">({tr("sumber", "source")})</span>
                </label>
                <input
                  type="text"
                  value={fields.source}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, source: e.target.value }))
                  }
                  placeholder="pinterest, newsletter, reddit"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_medium <span className="font-normal text-slate-400">({tr("saluran", "medium")})</span>
                </label>
                <input
                  type="text"
                  value={fields.medium}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, medium: e.target.value }))
                  }
                  placeholder="social, email, referral, cpc"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_campaign <span className="font-normal text-slate-400">({tr("nama kampanye", "campaign name")})</span>
                </label>
                <input
                  type="text"
                  value={fields.campaign}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, campaign: e.target.value }))
                  }
                  placeholder="promo_ramadan, launch_q4"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_content <span className="font-normal text-slate-400">({tr("opsional, varian", "optional, variant")})</span>
                </label>
                <input
                  type="text"
                  value={fields.content}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, content: e.target.value }))
                  }
                  placeholder="banner_atas, cta_link_a"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_term <span className="font-normal text-slate-400">({tr("opsional, keyword", "optional, keyword")})</span>
                </label>
                <input
                  type="text"
                  value={fields.term}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, term: e.target.value }))
                  }
                  placeholder="adsense_rpm_calculator"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  utm_id <span className="font-normal text-slate-400">({tr("opsional, ID kampanye", "optional, campaign ID")})</span>
                </label>
                <input
                  type="text"
                  value={fields.id}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, id: e.target.value }))
                  }
                  placeholder="cmp-2026-01"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            {/* Custom parameters */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceLowercase}
                    onChange={(e) => setForceLowercase(e.target.checked)}
                    className="rounded accent-emerald-700"
                  />
                  <span>
                    {tr(
                      "Otomatis huruf kecil & ganti spasi dengan underscore (_)",
                      "Auto lowercase & replace spaces with underscore (_)"
                    )}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setCustomParams((prev) => [...prev, { key: "", value: "" }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr("Tambah Parameter Kustom", "Add Custom Param")}</span>
                </button>
              </div>
              {customParams.map((cp, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cp.key}
                    onChange={(e) =>
                      setCustomParams((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, key: e.target.value } : item
                        )
                      )
                    }
                    placeholder="ref"
                    className="w-1/3 px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                  />
                  <input
                    type="text"
                    value={cp.value}
                    onChange={(e) =>
                      setCustomParams((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item
                        )
                      )
                    }
                    placeholder="bio_link"
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCustomParams((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label={tr("Hapus parameter", "Remove parameter")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Output URL */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Link2 className="w-3.5 h-3.5 text-emerald-700" />
                {tr("Hasil URL Kampanye", "Generated Campaign URL")}
              </span>
              <div className="flex items-center gap-2">
                {builtResult.url && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawParseInput(builtResult.url);
                      setMode("parser");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{tr("Urai di Parser", "Inspect in Parser")}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!builtResult.url}
                  onClick={() => void copyText(builtResult.url, "built-url")}
                  className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {copiedKey === "built-url" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{tr("Tersalin!", "Copied!")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{tr("Salin URL", "Copy URL")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {builtResult.error ? (
              <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{builtResult.error}</span>
              </div>
            ) : builtResult.url ? (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 font-mono text-xs sm:text-sm text-emerald-900 break-all">
                {builtResult.url}
              </div>
            ) : (
              <div className="rounded-lg bg-slate-50 border border-dashed border-slate-300 p-4 text-xs text-slate-500 text-center">
                {tr(
                  "Isi URL halaman tujuan di atas untuk melihat tautan UTM siap pakai.",
                  "Enter a destination URL above to generate your tracking link."
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              {tr("Tempel URL Lengkap untuk Diurai", "Paste Full URL to Parse")}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handlePasteParser()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{tr("Tempel", "Paste")}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setRawParseInput(
                    "https://figxo.com/adsense-lab?utm_source=pinterest&utm_medium=social&utm_campaign=rpm_guide_2026&utm_content=pin_v2&ref=sidebar#calculator"
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>{tr("Contoh", "Sample")}</span>
              </button>
              <button
                type="button"
                onClick={() => setRawParseInput("")}
                disabled={!rawParseInput}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr("Bersihkan", "Clear")}</span>
              </button>
            </div>
          </div>

          <textarea
            rows={3}
            value={rawParseInput}
            onChange={(e) => setRawParseInput(e.target.value)}
            placeholder="https://example.com/artikel?utm_source=google&utm_medium=cpc&utm_campaign=test"
            className="w-full p-3 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
          />

          {parsedResult?.error && (
            <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{parsedResult.error}</span>
            </div>
          )}

          {parsedResult && !parsedResult.error && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Origin</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 break-all">
                    {parsedResult.origin}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Path</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 break-all">
                    {parsedResult.pathname}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Hash / Anchor</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 break-all">
                    {parsedResult.hash || "—"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    {tr("URL Bersih (tanpa query string)", "Clean URL (without query params)")}
                  </div>
                  <code className="text-xs font-mono text-emerald-800 break-all">
                    {parsedResult.cleanUrl}
                  </code>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void copyText(parsedResult.cleanUrl || "", "clean-url")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    {copiedKey === "clean-url" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{tr("Salin URL Bersih", "Copy Clean")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadIntoBuilder}
                    className="btn-cta-accent inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{tr("Edit di Builder", "Edit in Builder")}</span>
                  </button>
                </div>
              </div>

              {parsedResult.params.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                  {tr(
                    "URL ini tidak memiliki query parameter.",
                    "This URL has no query parameters."
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2 px-3">{tr("Parameter", "Key")}</th>
                        <th className="py-2 px-3">{tr("Nilai", "Value")}</th>
                        <th className="py-2 px-3 w-28">{tr("Kategori", "Type")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedResult.params.map((p, idx) => (
                        <tr key={`${p.key}-${idx}`}>
                          <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                            {p.key}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-700 break-all">
                            {p.value}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                p.isUtm
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {p.isUtm ? "UTM" : "Custom"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("UTM Builder & URL Parser", "UTM Builder & URL Parser")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
