import React, { useCallback, useMemo, useState } from "react";
import { diffChars, diffLines, diffWords, type Change } from "diff";
import {
  ArrowLeftRight,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

type DiffMode = "word" | "line" | "char";
type ViewStyle = "inline" | "split";

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

const SAMPLE_ORIGINAL = `Cara Meningkatkan Trafik Blog di Tahun 2026

Banyak blogger masih fokus mengejar jumlah artikel sebanyak mungkin tanpa memperhatikan kualitas.
Padahal, mesin pencari modern lebih menyukai artikel mendalam yang menjawab pertanyaan pengguna secara jelas.
Pastikan setiap tulisan memiliki judul menarik, paragraf pendek, dan gambar pendukung.`;

const SAMPLE_MODIFIED = `Cara Meningkatkan Trafik Blog & Bertahan dari AI Overview

Banyak blogger masih fokus mengejar kuantitas artikel tanpa memperkuat bukti nyata dan data asli.
Padahal, mesin pencari modern dan AI lebih menyukai konten orisinal yang menawarkan studi kasus atau tool interaktif.
Pastikan setiap tulisan memiliki judul akurat, paragraf singkat, tabel perbandingan, dan gambar asli berkecepatan tinggi.`;

export const DiffCheckerLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [originalText, setOriginalText] = useState("");
  const [modifiedText, setModifiedText] = useState("");
  const [mode, setMode] = useState<DiffMode>("word");
  const [viewStyle, setViewStyle] = useState<ViewStyle>("inline");

  const diffResult = useMemo(() => {
    const changes: Change[] =
      mode === "word"
        ? diffWords(originalText, modifiedText)
        : mode === "line"
        ? diffLines(originalText, modifiedText)
        : diffChars(originalText, modifiedText);

    // Compute word-level delta metrics consistently regardless of display granularity
    const wordDiff = mode === "word" ? changes : diffWords(originalText, modifiedText);
    let wordsAdded = 0;
    let wordsRemoved = 0;
    let wordsUnchanged = 0;

    for (const part of wordDiff) {
      const wc = countWords(part.value);
      if (part.added) wordsAdded += wc;
      else if (part.removed) wordsRemoved += wc;
      else wordsUnchanged += wc;
    }

    const totalBase = wordsUnchanged + wordsAdded + wordsRemoved;
    const similarity =
      !originalText && !modifiedText
        ? 100
        : totalBase === 0
        ? originalText === modifiedText
          ? 100
          : 0
        : Math.round(((wordsUnchanged * 2) / (wordsUnchanged * 2 + wordsAdded + wordsRemoved)) * 100);

    return { changes, wordsAdded, wordsRemoved, wordsUnchanged, similarity };
  }, [originalText, modifiedText, mode]);

  const hasContent = Boolean(originalText || modifiedText);

  const buildAiPrompt = useCallback(() => {
    const summary = `Mode: ${mode} | Added: +${diffResult.wordsAdded} words | Removed: -${diffResult.wordsRemoved} words | Similarity: ${diffResult.similarity}%`;
    if (isEn) {
      return `Act as a senior SEO editor. Compare the two article versions below and review whether the revision strengthens Information Gain, clarity, and search intent alignment.

Diff summary: ${summary}

[ORIGINAL]
${originalText.slice(0, 1200) || "(empty)"}

[MODIFIED]
${modifiedText.slice(0, 1200) || "(empty)"}

Please provide:
1. Assessment of whether the revision improved originality & E-E-A-T over the original.
2. Any valuable keyword or nuance accidentally lost during editing.
3. Three concrete final edits to maximize reader retention.`;
    }
    return `Bertindaklah sebagai editor SEO senior. Bandingkan dua versi artikel berikut dan tinjau apakah revisi ini memperkuat Information Gain, kejelasan, serta kecocokan search intent.

Ringkasan diff: ${summary}

[TEKS ASLI]
${originalText.slice(0, 1200) || "(kosong)"}

[TEKS REVISI]
${modifiedText.slice(0, 1200) || "(kosong)"}

Mohon berikan:
1. Penilaian apakah revisi lebih kuat secara orisinalitas & E-E-A-T dibanding versi asli.
2. Kata kunci penting atau konteks berharga yang tidak sengaja terhapus saat revisi.
3. Tiga saran penyempurnaan akhir agar pembaca bertahan lebih lama.`;
  }, [mode, diffResult, originalText, modifiedText, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("SEO Content Diff Checker", "SEO Content Diff Checker")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Bandingkan dua versi artikel per kata, per baris, atau per karakter lengkap dengan sorotan perubahan dan skor kemiripan.",
              "Compare two article versions by word, line, or character with color-coded highlights and similarity scoring."
            )}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          {tr("100% Privat – Diproses lokal di browser", "100% Private – Runs locally in browser")}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: "word", label: tr("Per Kata", "Word") },
                { id: "line", label: tr("Per Baris", "Line") },
                { id: "char", label: tr("Per Karakter", "Char") },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  mode === opt.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewStyle("inline")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                viewStyle === "inline"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tr("Gabungan", "Unified")}
            </button>
            <button
              type="button"
              onClick={() => setViewStyle("split")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                viewStyle === "split"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tr("Berdampingan", "Side-by-Side")}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const prevOrig = originalText;
              setOriginalText(modifiedText);
              setModifiedText(prevOrig);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{tr("Tukar", "Swap")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOriginalText(SAMPLE_ORIGINAL);
              setModifiedText(SAMPLE_MODIFIED);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr("Contoh", "Sample")}</span>
          </button>
        </div>
      </div>

      {/* Input textareas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              {tr("Teks Asli (Original)", "Original Text")}
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-500">
                {countWords(originalText)} {tr("kata", "words")}
              </span>
              <button
                type="button"
                onClick={() => setOriginalText("")}
                disabled={!originalText}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 text-[11px] font-medium text-slate-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          </div>
          <textarea
            rows={8}
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            placeholder={tr("Tempel artikel versi asli di sini...", "Paste the original text here...")}
            className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
          />
        </section>

        <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              {tr("Teks Revisi (Modified)", "Modified Text")}
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-500">
                {countWords(modifiedText)} {tr("kata", "words")}
              </span>
              <button
                type="button"
                onClick={() => setModifiedText("")}
                disabled={!modifiedText}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 text-[11px] font-medium text-slate-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          </div>
          <textarea
            rows={8}
            value={modifiedText}
            onChange={(e) => setModifiedText(e.target.value)}
            placeholder={tr("Tempel artikel versi revisi di sini...", "Paste the modified text here...")}
            className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
          />
        </section>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {tr("Kata Ditambahkan", "Words Added")}
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-0.5">
            +{diffResult.wordsAdded}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {tr("Kata Dihapus", "Words Removed")}
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-0.5">
            -{diffResult.wordsRemoved}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {tr("Kata Tetap", "Unchanged Words")}
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-0.5">
            {diffResult.wordsUnchanged}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {tr("Skor Kemiripan", "Similarity Score")}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-0.5">
            {diffResult.similarity}%
          </div>
        </div>
      </div>

      {/* Output panel */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <GitCompareArrows className="w-3.5 h-3.5 text-emerald-700" />
            {tr("Hasil Perbandingan", "Comparison Output")}
          </span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" />
              {tr("Ditambahkan", "Added")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300" />
              {tr("Dihapus", "Removed")}
            </span>
          </div>
        </div>

        {!hasContent ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-xs text-slate-500">
            {tr(
              "Tempel teks asli dan revisi di atas (atau klik Contoh) untuk melihat perbedaan secara real-time.",
              "Paste original and modified text above (or click Sample) to compare changes in real time."
            )}
          </div>
        ) : viewStyle === "inline" ? (
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words font-sans">
            {diffResult.changes.map((part, idx) => {
              if (part.added) {
                return (
                  <mark
                    key={idx}
                    className="bg-emerald-100 text-emerald-950 rounded px-0.5 no-underline"
                  >
                    {part.value}
                  </mark>
                );
              }
              if (part.removed) {
                return (
                  <del
                    key={idx}
                    className="bg-rose-100 text-rose-900 rounded px-0.5 line-through"
                  >
                    {part.value}
                  </del>
                );
              }
              return <span key={idx} className="text-slate-700">{part.value}</span>;
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                {tr("Original (Penghapusan disorot)", "Original (Removals highlighted)")}
              </div>
              {diffResult.changes
                .filter((p) => !p.added)
                .map((part, idx) =>
                  part.removed ? (
                    <del
                      key={idx}
                      className="bg-rose-100 text-rose-900 rounded px-0.5 line-through"
                    >
                      {part.value}
                    </del>
                  ) : (
                    <span key={idx} className="text-slate-700">{part.value}</span>
                  )
                )}
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                {tr("Modified (Penambahan disorot)", "Modified (Additions highlighted)")}
              </div>
              {diffResult.changes
                .filter((p) => !p.removed)
                .map((part, idx) =>
                  part.added ? (
                    <mark
                      key={idx}
                      className="bg-emerald-100 text-emerald-950 rounded px-0.5"
                    >
                      {part.value}
                    </mark>
                  ) : (
                    <span key={idx} className="text-slate-700">{part.value}</span>
                  )
                )}
            </div>
          </div>
        )}
      </section>

      <AiPromptBridgeBox
        toolLabel={tr("SEO Content Diff Checker", "SEO Content Diff Checker")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
