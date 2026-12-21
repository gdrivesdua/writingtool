import React, { useCallback, useMemo, useState } from "react";
import {
  AlignLeft,
  Check,
  ClipboardPaste,
  Clock,
  Copy,
  FileText,
  Hash,
  Mic,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import {
  computeKeywordDensity,
  computeTextStats,
  formatDurationCompact,
} from "../utils/textSeoTools";

const SAMPLE_ID = `Cara Menulis Artikel SEO Tahan AI Overview di Tahun 2026

Banyak blogger masih fokus mengejar artikel definisi umum yang mudah dirangkum langsung oleh AI Overview di hasil pencarian Google. Akibatnya, klik organik turun drastis meski artikel tetap berada di halaman satu.

Untuk bertahan, setiap artikel SEO sebaiknya menyertakan bukti pengalaman langsung, tabel perbandingan data nyata, foto orisinal, dan kalkulator interaktif sederhana. Dengan kombinasi tersebut, pembaca punya alasan kuat untuk mengklik dan kembali ke situs Anda.

Ukur panjang artikel, waktu baca, dan kepadatan kata kunci agar alur tulisan tetap natural bagi pembaca manusia sekaligus mudah dipahami mesin pencari.`;

const SAMPLE_EN = `How to Write SEO Articles That Survive AI Overviews in 2026

Many publishers still target generic definition queries that Google AI Overviews answer instantly right on the search results page. Even when a page stays ranked on page one, organic click-through rate drops steeply.

To protect organic traffic, every SEO article should include first-hand proof, structured comparison tables, original screenshots, and lightweight interactive tools. Those assets give human readers a real reason to click, stay longer, and bookmark your website.

Check your word count, reading time, and keyword density below to keep your copy natural for readers without over-optimizing for search engines.`;

export const WordCounterLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [text, setText] = useState("");
  const [ngramTab, setNgramTab] = useState<1 | 2 | 3>(1);
  const [filterStopWords, setFilterStopWords] = useState(true);
  const [copied, setCopied] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const stats = useMemo(() => computeTextStats(text), [text]);
  const density = useMemo(
    () => computeKeywordDensity(text, ngramTab, filterStopWords, 10),
    [text, ngramTab, filterStopWords]
  );

  const maxPct = useMemo(
    () => density.items.reduce((acc, item) => Math.max(acc, item.percentage), 0),
    [density.items]
  );

  const handlePaste = async () => {
    setPasteNotice(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setText(clip);
      } else {
        setPasteNotice(
          tr("Clipboard Anda kosong.", "Your clipboard is empty.")
        );
      }
    } catch {
      setPasteNotice(
        tr(
          "Akses clipboard diblokir browser. Tekan Ctrl+V / ⌘V langsung di area teks.",
          "Clipboard access was blocked. Press Ctrl+V / ⌘V directly inside the editor."
        )
      );
    }
  };

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setPasteNotice(
        tr(
          "Gagal menyalin otomatis. Silakan blok teks lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the text and press Ctrl+C."
        )
      );
    }
  };

  const buildAiPrompt = useCallback(() => {
    const snippet = text.trim()
      ? text.trim().slice(0, 1800)
      : isEn
      ? "(No article pasted yet — review general best practices for a 1,200-word SEO article)"
      : "(Belum ada artikel ditempel — berikan checklist umum untuk artikel SEO 1.200 kata)";
    const topTerms =
      density.items.length > 0
        ? density.items
            .map(
              (item) =>
                `- ${item.phrase} (${item.count}x, ${item.percentage.toFixed(2)}%)`
            )
            .join("\n")
        : isEn
        ? "- (None detected yet)"
        : "- (Belum terdeteksi)";

    if (isEn) {
      return `Act as a senior SEO editor. Review the article draft metrics and keyword density below to spot keyword stuffing, readability issues, and zero-click AI Overview risks.

Current Metrics:
- Words: ${stats.words}
- Characters (with spaces): ${stats.charsWithSpaces}
- Characters (no spaces): ${stats.charsWithoutSpaces}
- Sentences: ${stats.sentences}
- Paragraphs: ${stats.paragraphs}
- Reading Time (200 WPM): ${formatDurationCompact(stats.readingTimeSeconds, true)}
- Speaking Time (130 WPM): ${formatDurationCompact(stats.speakingTimeSeconds, true)}

Top ${density.items.length} ${ngramTab}-word phrases (stop-word filter: ${filterStopWords ? "ON" : "OFF"}):
${topTerms}

Article Excerpt:
"""
${snippet}
"""

Please provide:
1. Naturalness & keyword-stuffing verdict (keep or trim which phrases).
2. Readability & paragraph pacing improvements.
3. Missing Information Gain / anti-AI-Overview elements to add.
4. 3 stronger semantic subtopics (LSI) to cover naturally.`;
    }

    return `Bertindaklah sebagai editor SEO senior. Evaluasi statistik draf artikel dan kepadatan kata kunci di bawah untuk mendeteksi keyword stuffing, masalah keterbacaan, serta risiko terkanibal AI Overview.

Statistik Saat Ini:
- Total Kata: ${stats.words}
- Karakter (dengan spasi): ${stats.charsWithSpaces}
- Karakter (tanpa spasi): ${stats.charsWithoutSpaces}
- Kalimat: ${stats.sentences}
- Paragraf: ${stats.paragraphs}
- Estimasi Waktu Baca (200 kpm): ${formatDurationCompact(stats.readingTimeSeconds, false)}
- Estimasi Waktu Bicara (130 kpm): ${formatDurationCompact(stats.speakingTimeSeconds, false)}

Top ${density.items.length} frasa ${ngramTab}-kata (filter stop words ID/EN: ${filterStopWords ? "AKTIF" : "NONAKTIF"}):
${topTerms}

Cuplikan Artikel:
"""
${snippet}
"""

Mohon berikan:
1. Penilaian apakah penggunaan kata kunci sudah natural atau berisiko keyword stuffing.
2. Saran perbaikan keterbacaan dan ritme paragraf.
3. Elemen Information Gain / bukti nyata agar artikel tahan ringkasan AI Overview.
4. 3 subtopik semantik tambahan yang relevan untuk memperkaya artikel.`;
  }, [text, stats, density.items, ngramTab, filterStopWords, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr(
              "Penghitung Kata & Kepadatan Kata Kunci SEO",
              "SEO Word & Keyword Density Counter"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Hitung kata, karakter, kalimat, paragraf, estimasi waktu baca/bicara, serta Top 10 frasa 1–3 kata secara instan di browser tanpa kuota API.",
              "Measure words, characters, sentences, paragraphs, reading/speaking time, and Top 10 1–3 word keyword density instantly in your browser."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPasteNotice(null);
            setText(isEn ? SAMPLE_EN : SAMPLE_ID);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
          <span>{tr("Muat Contoh Teks", "Load Sample Text")}</span>
        </button>
      </div>

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Textarea */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              {tr("Editor Artikel", "Article Editor")}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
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
                onClick={() => void handleCopy()}
                disabled={!text}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-700 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{tr("Tersalin", "Copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr("Salin Teks", "Copy Text")}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setText("");
                  setPasteNotice(null);
                }}
                disabled={!text}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr("Bersihkan", "Clear")}</span>
              </button>
            </div>
          </div>

          {pasteNotice && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
              {pasteNotice}
            </div>
          )}

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={tr(
              "Ketik atau tempel draf artikel Anda di sini untuk melihat jumlah kata, waktu baca, dan analisis kepadatan kata kunci secara langsung...",
              "Type or paste your article draft here to analyze word count, reading time, and keyword density in real time..."
            )}
            aria-label={tr("Area teks artikel", "Article text area")}
            rows={14}
            className="w-full p-4 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none resize-y leading-relaxed"
          />

          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              {tr(
                "Diproses 100% lokal di browser Anda.",
                "Processed 100% locally in your browser."
              )}
            </span>
            <span className="font-mono tabular-nums">
              {stats.words.toLocaleString()} {tr("kata", "words")} ·{" "}
              {stats.charsWithSpaces.toLocaleString()} {tr("karakter", "chars")}
            </span>
          </div>
        </section>

        {/* Right: Real-time Stats Panel */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {tr("Statistik Real-Time", "Real-Time Statistics")}
            </h2>

            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-800">
                  {tr("Total Kata", "Total Words")}
                </div>
                <div className="text-3xl font-bold text-emerald-950 tabular-nums mt-0.5">
                  {stats.words.toLocaleString()}
                </div>
              </div>
              <AlignLeft className="w-7 h-7 text-emerald-600/70" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">
                  {tr("Karakter (+ spasi)", "Chars (with spaces)")}
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {stats.charsWithSpaces.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">
                  {tr("Karakter (- spasi)", "Chars (no spaces)")}
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {stats.charsWithoutSpaces.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">
                  {tr("Jumlah Kalimat", "Sentences")}
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {stats.sentences.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">
                  {tr("Jumlah Paragraf", "Paragraphs")}
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {stats.paragraphs.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {tr("Waktu Baca (200 kpm)", "Reading Time (200 wpm)")}
                  </span>
                </span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {formatDurationCompact(stats.readingTimeSeconds, isEn)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Mic className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {tr("Waktu Bicara (130 kpm)", "Speaking Time (130 wpm)")}
                  </span>
                </span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {formatDurationCompact(stats.speakingTimeSeconds, isEn)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Keyword Density Analyzer */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              {tr(
                "Analisis Kepadatan Kata Kunci (Top 10)",
                "Keyword Density Analysis (Top 10)"
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label={tr("Pilih panjang frasa", "Select n-gram size")}
              className="inline-flex p-0.5 bg-slate-200/70 rounded-md"
            >
              {([1, 2, 3] as const).map((n) => {
                const active = ngramTab === n;
                const label =
                  n === 1
                    ? tr("1-Kata", "1-Word")
                    : n === 2
                    ? tr("2-Kata (Bigram)", "2-Word (Bigram)")
                    : tr("3-Kata (Trigram)", "3-Word (Trigram)");
                return (
                  <button
                    key={n}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setNgramTab(n)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filterStopWords}
                onChange={(e) => setFilterStopWords(e.target.checked)}
                className="rounded accent-emerald-700"
              />
              <span>
                {tr(
                  "Abaikan stop words (ID & EN)",
                  "Filter stop words (ID & EN)"
                )}
              </span>
            </label>
          </div>
        </div>

        {density.items.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-500">
            {tr(
              "Tempel atau ketik artikel minimal beberapa kata untuk melihat Top 10 kepadatan kata kunci.",
              "Paste or type a few words above to view your Top 10 keyword density breakdown."
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/40">
                  <th className="py-2.5 px-4 w-10">#</th>
                  <th className="py-2.5 px-4">
                    {tr("Kata Kunci / Frasa", "Keyword / Phrase")}
                  </th>
                  <th className="py-2.5 px-4 text-right w-24">
                    {tr("Jumlah", "Count")}
                  </th>
                  <th className="py-2.5 px-4 text-right w-28">
                    {tr("Kepadatan", "Density")}
                  </th>
                  <th className="py-2.5 px-4 hidden sm:table-cell w-44">
                    {tr("Distribusi", "Share")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {density.items.map((item, idx) => {
                  const widthPct =
                    maxPct > 0 ? Math.max(4, (item.percentage / maxPct) * 100) : 0;
                  return (
                    <tr
                      key={item.phrase}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {item.phrase}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {item.count}×
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {item.percentage.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-4 hidden sm:table-cell">
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Auto-Generate AI Prompt Bridge */}
      <AiPromptBridgeBox
        toolLabel={tr(
          "Penghitung Kata & Kepadatan Keyword SEO",
          "SEO Word & Keyword Density Counter"
        )}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
