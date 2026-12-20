import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  FileText,
  Wrench,
} from "lucide-react";
import type { AiReplacementWarningResult } from "../types/blogger";
import { detectAiSummaryRiskHeuristic } from "../utils/aiRiskHeuristic";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface AiReplacementGuardLabProps {
  initialTitle?: string;
  initialNiche?: string;
  initialLanguage?: "id" | "en";
  onGoToBrief: (topic: string, niche: string) => void;
  onGoToWidget: (idea: string, niche: string) => void;
}

export const AiReplacementGuardLab: React.FC<AiReplacementGuardLabProps> = ({
  initialTitle,
  initialNiche,
  initialLanguage,
  onGoToBrief,
  onGoToWidget,
}) => {
  const { isEn, tr } = useUiLanguage();

  const uniqueAssetOptions = useMemo(
    () => [
      {
        value: "Data uji coba / eksperimen pribadi",
        label: tr(
          "Data uji coba / eksperimen pribadi",
          "Original test data / hands-on experiment"
        ),
      },
      {
        value: "Studi kasus nyata (biaya, angka, atau screenshot asli)",
        label: tr(
          "Studi kasus nyata (biaya, angka, atau screenshot asli)",
          "Real case study (actual costs, numbers, or screenshots)"
        ),
      },
      {
        value: "Kalkulator / micro-tool interaktif",
        label: tr(
          "Kalkulator / micro-tool interaktif",
          "Interactive calculator / micro-tool"
        ),
      },
      {
        value: "Perbandingan harga & skenario lokal terbaru",
        label: tr(
          "Perbandingan harga & skenario lokal terbaru",
          "Updated pricing & local scenario breakdown"
        ),
      },
      {
        value: "Wawancara / pengalaman lapangan langsung",
        label: tr(
          "Wawancara / pengalaman lapangan langsung",
          "First-hand interviews / field experience"
        ),
      },
    ],
    [tr]
  );

  const [title, setTitle] = useState(
    initialTitle ||
      tr(
        "Pengertian Cloud Computing dan Manfaatnya untuk Bisnis Kecil",
        "What Is Cloud Computing and Its Benefits for Small Businesses"
      )
  );
  const [targetKeyword, setTargetKeyword] = useState("");
  const [niche, setNiche] = useState(
    initialNiche || tr("Teknologi & AI", "Tech & AI")
  );
  const [language, setLanguage] = useState<"id" | "en">(
    initialLanguage ?? (isEn ? "en" : "id")
  );
  const [draftContent, setDraftContent] = useState("");
  const [uniqueAssets, setUniqueAssets] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiReplacementWarningResult | null>(null);

  useEffect(() => {
    if (initialTitle) setTitle(initialTitle);
    if (initialNiche) setNiche(initialNiche);
    if (initialLanguage) setLanguage(initialLanguage);
  }, [initialTitle, initialNiche, initialLanguage]);

  const instantPrecheck = useMemo(
    () => detectAiSummaryRiskHeuristic(title, isEn),
    [title, isEn]
  );

  const fmtAlertLevel = (val: string) => {
    if (!isEn) return val;
    if (val === "BAHAYA TINGGI") return "HIGH DANGER";
    if (val === "PERINGATAN SEDANG") return "MEDIUM WARNING";
    if (val === "AMAN") return "SAFE";
    return val;
  };

  const fmtDecision = (val: string) => {
    if (!isEn) return val;
    if (val === "HENTIKAN / ROMBAK TOTAL") return "STOP / FULL PIVOT";
    if (val === "LANJUT DENGAN SYARAT KETAT") return "PROCEED WITH STRICT CHANGES";
    if (val === "LAYAK DILANJUTKAN") return "SAFE TO PROCEED";
    return val;
  };

  const fmtStance = (val: string) => {
    if (!isEn) return val;
    if (val === "Mendukung Lanjut") return "Supports Proceeding";
    if (val === "Alasan Hentikan") return "Reason to Stop";
    return val;
  };

  const handleToggleAsset = (assetValue: string) => {
    setUniqueAssets((prev) =>
      prev.includes(assetValue)
        ? prev.filter((a) => a !== assetValue)
        : [...prev, assetValue]
    );
  };

  const handleCheckWarning = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim() && !targetKeyword.trim()) {
      setError(
        tr(
          "Masukkan judul rencana artikel atau kata kunci target.",
          "Enter a planned article title or target keyword."
        )
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resp = await apiFetch("/api/ai-replacement-warning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          targetKeyword: targetKeyword.trim(),
          niche: niche.trim(),
          language,
          uiLanguage: isEn ? "en" : "id",
          draftContent: draftContent.trim(),
          uniqueAssets,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal mengecek risiko AI Search.",
              "Failed to evaluate AI Search replacement risk."
            )
        );
      }
      const typed = data as AiReplacementWarningResult;
      setResult(typed);
      addAiHistoryEntry({
        moduleId: "aiguard",
        toolLabelId: "Detektor Risiko AI",
        toolLabelEn: "AI Risk Guard",
        title: title.trim() || targetKeyword.trim(),
        inputSummary: `Keyword: ${targetKeyword.trim()} · Niche: ${niche.trim()}`,
        resultSummary: typed.decision || typed.adsenseSurvivalNote || "",
        metrics: [
          {
            label: tr("Peluang Terganti AI", "AI Replace Prob"),
            value: `${typed.replacementProbabilityPercent}%`,
          },
          {
            label: tr("Level", "Alert Level"),
            value: typed.alertLevel,
          },
        ],
        rawData: typed,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal menjalankan detektor risiko AI Search.",
              "Failed to run AI Search risk detector."
            )
      );
    } finally {
      setLoading(false);
    }
  };

  const renderAlertHeader = (res: AiReplacementWarningResult) => {
    if (res.alertLevel === "BAHAYA TINGGI") {
      return (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-semibold text-red-800">
                {tr("PERINGATAN OTOMATIS:", "AUTO ALERT:")} {fmtAlertLevel(res.alertLevel)}
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {tr("Keputusan:", "Verdict:")} {fmtDecision(res.decision)}
              </h3>
            </div>
          </div>
          <div className="text-right">
            <span className="block text-xs text-red-700">
              {tr("Risiko Tergantikan AI Resume", "AI Summary Replacement Risk")}
            </span>
            <span className="text-2xl font-mono font-semibold tabular-nums text-red-700">
              {res.replacementProbabilityPercent}%
            </span>
          </div>
        </div>
      );
    }

    if (res.alertLevel === "PERINGATAN SEDANG") {
      return (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-semibold text-amber-800">
                {tr("PERINGATAN OTOMATIS:", "AUTO ALERT:")} {fmtAlertLevel(res.alertLevel)}
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {tr("Keputusan:", "Verdict:")} {fmtDecision(res.decision)}
              </h3>
            </div>
          </div>
          <div className="text-right">
            <span className="block text-xs text-amber-700">
              {tr("Risiko Tergantikan AI Resume", "AI Summary Replacement Risk")}
            </span>
            <span className="text-2xl font-mono font-semibold tabular-nums text-amber-700">
              {res.replacementProbabilityPercent}%
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <span className="text-xs font-semibold text-emerald-800">
              {tr("STATUS OTOMATIS:", "AUTO STATUS:")} {fmtAlertLevel(res.alertLevel)}
            </span>
            <h3 className="text-base font-semibold text-slate-900 mt-0.5">
              {tr("Keputusan:", "Verdict:")} {fmtDecision(res.decision)}
            </h3>
          </div>
        </div>
        <div className="text-right">
          <span className="block text-xs text-emerald-700">
            {tr("Risiko Tergantikan AI Resume", "AI Summary Replacement Risk")}
          </span>
          <span className="text-2xl font-mono font-semibold tabular-nums text-emerald-700">
            {res.replacementProbabilityPercent}%
          </span>
        </div>
      </div>
    );
  };

  const buildAiPrompt = useCallback(() => {
    const assetsText =
      uniqueAssets.length > 0
        ? uniqueAssets.join(", ")
        : tr(
            "Belum ada aset unik / data lapangan yang dicentang",
            "No unique assets / field data checked yet"
          );
    const statusText = result
      ? tr(
          `\nHASIL PENGECEKAN AWAL TOOL:\n- Level Peringatan: ${result.alertLevel} (Risiko tergantikan AI: ${result.replacementProbabilityPercent}%)\n- Keputusan Awal: ${result.decision}\n- Simulasi Ringkasan AI: ${result.simulatedAiResume}`,
          `\nPRELIMINARY TOOL CHECK:\n- Alert Level: ${result.alertLevel} (AI replacement risk: ${result.replacementProbabilityPercent}%)\n- Initial Verdict: ${result.decision}\n- Simulated AI Summary: ${result.simulatedAiResume}`
        )
      : tr(
          `\nDETEKSI POLA JUDUL SEMENTARA: Risiko ${instantPrecheck.level} (${instantPrecheck.reason})`,
          `\nQUICK TITLE PATTERN CHECK: ${instantPrecheck.label} Risk (${instantPrecheck.reason})`
        );

    return isEn
      ? `Act as an AI Search Simulator (Google AI Overview / Perplexity) and Anti-Zero-Click SEO Editor.

PLANNED ARTICLE:
- Planned Title: "${title || "(not entered)"}"
- Target Keyword: "${targetKeyword || "(same as title)"}"
- Blog Niche: ${niche}
- Target Language: ${language === "en" ? "English (Global)" : "Indonesian"}
- Unique Author Assets: ${assetsText}
- Outline / Draft Snippet: ${draftContent.trim() || "(no draft yet)"}
${statusText}

YOUR TASK:
1. Answer this query concisely exactly like a Google AI Overview (3–5 direct bullets).
2. Give an honest estimate: after reading that summary, what % of searchers no longer need to click my article? Issue a KILL, FULL PIVOT, or PROCEED verdict.
3. If zero-click risk is high, create 3 replacement angles/titles that FORCE users to click through (using Information Gain, calculators/micro-tools, real cost breakdowns, or hands-on tests AI cannot fake).`
      : `Bertindaklah sebagai Simulator AI Search (Google AI Overview / Perplexity) sekaligus Editor SEO Anti-Zero-Click.

RENCANA ARTIKEL YANG AKAN SAYA TULIS:
- Judul Rencana: "${title || "(belum diisi)"}"
- Kata Kunci Target: "${targetKeyword || "(sesuai judul)"}"
- Niche Blog: ${niche}
- Bahasa Target: ${language === "en" ? "Inggris (Global)" : "Indonesia"}
- Aset Unik Penulis: ${assetsText}
- Outline / Cuplikan Draft: ${draftContent.trim() || "(belum ada draft)"}
${statusText}

TUGAS ANDA:
1. Jawab pertanyaan/topik judul di atas secara ringkas persis seperti Google AI Overview (3-5 poin jawaban langsung).
2. Nilai secara jujur: setelah membaca ringkasan tersebut, berapa % pembaca yang TIDAK PERLU klik blog saya lagi? Berikan vonis STOP, PIVOT TOTAL, atau LANJUTKAN dengan alasan objektif.
3. Jika topiknya terancam zero-click, buatkan 3 judul & sudut pandang pengganti yang MEMAKSA pembaca tetap klik (mengandalkan Information Gain, kalkulator/tool, studi kasus biaya nyata, atau pengalaman uji coba yang tidak bisa dipalsukan AI).`;
  }, [
    draftContent,
    instantPrecheck,
    isEn,
    language,
    niche,
    result,
    targetKeyword,
    title,
    tr,
    uniqueAssets,
  ]);

  const localizedLevel =
    instantPrecheck.level === "Tinggi"
      ? tr("Tinggi", "High")
      : instantPrecheck.level === "Sedang"
      ? tr("Sedang", "Medium")
      : tr("Rendah", "Low");

  return (
    <div className="space-y-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Gatekeeper Input Form */}
        <form
          onSubmit={handleCheckWarning}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              {tr(
                "Uji Kelayakan Sebelum Menulis (Anti-AI Resume)",
                "Pre-Write Viability Check (Anti-AI Summary)"
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                "Cegah pembuatan artikel yang langsung digantikan ringkasan AI Search dan berakhir dengan 10 pembaca/bulan",
                "Stop drafting articles before AI Search summarizes them and leaves your page at 10 views/month"
              )}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Judul Rencana Artikel / Topik", "Planned Article Title / Topic")}
            </label>
            <input
              type="text"
              maxLength={220}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tr(
                "Misal: Cara Membuat Website HTML Sederhana...",
                "E.g.: How to Build a Simple HTML Website..."
              )}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
            {title.trim() && (
              <p className="mt-1.5 text-xs text-slate-600">
                {tr("Deteksi Pola Judul:", "Pattern Pre-Check:")}{" "}
                <span
                  className={
                    instantPrecheck.level === "Tinggi"
                      ? "font-semibold text-red-700"
                      : instantPrecheck.level === "Sedang"
                      ? "font-semibold text-amber-700"
                      : "font-semibold text-emerald-700"
                  }
                >
                  {tr(`Risiko ${localizedLevel}`, `${localizedLevel} Risk`)}
                </span>{" "}
                <span aria-hidden="true">·</span> {instantPrecheck.reason}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "Kata Kunci Target Google Search (Opsional)",
                "Target Google Search Keyword (Optional)"
              )}
            </label>
            <input
              type="text"
              maxLength={160}
              value={targetKeyword}
              onChange={(e) => setTargetKeyword(e.target.value)}
              placeholder={tr(
                "Misal: manfaat cloud computing untuk umkm",
                "E.g.: cloud computing benefits for small business"
              )}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Niche Blog", "Blog Niche")}
              </label>
              <input
                type="text"
                maxLength={120}
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Bahasa Target", "Target Language")}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "id" | "en")}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              >
                <option value="id">Indonesia</option>
                <option value="en">
                  {tr("Inggris (Global)", "English (Global)")}
                </option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              {tr(
                "Aset Unik yang Anda Miliki untuk Artikel Ini (Centang jika ada)",
                "Unique Assets You Have for This Piece (Check all that apply)"
              )}
            </span>
            <div className="space-y-1.5">
              {uniqueAssetOptions.map((asset) => (
                <label
                  key={asset.value}
                  className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={uniqueAssets.includes(asset.value)}
                    onChange={() => handleToggleAsset(asset.value)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <span>{asset.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "Outline / Draft Konten yang Direncanakan (Opsional)",
                "Planned Outline / Draft Snippet (Optional)"
              )}
            </label>
            <textarea
              rows={4}
              maxLength={4000}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder={tr(
                "Tempel kerangka poin atau paragraf pembuka draft Anda agar sistem menilai apakah AI bisa merangkum seluruh isinya...",
                "Paste your key points or intro paragraph so we can check if AI summarizes the entire piece..."
              )}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          {error && (
            <AiErrorNotice
              message={error}
              onRetry={() => handleCheckWarning()}
              isRetrying={loading}
              onDismiss={() => setError(null)}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-md transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            {loading
              ? tr(
                  "Mensimulasikan AI Search Resume...",
                  "Simulating AI Search Summary..."
                )
              : tr(
                  "Uji Risiko & Keputusan Lanjut/Henti",
                  "Run Risk Check & Proceed/Kill Verdict"
                )}
          </button>
        </form>

        {/* Right: Early Warning Output */}
        <div className="lg:col-span-7 space-y-5">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-16 bg-slate-200 rounded" />
              <div className="h-28 bg-slate-100 rounded" />
              <div className="h-40 bg-slate-100 rounded" />
            </div>
          ) : !result ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Peringatan Dini Kanibalisasi AI Search Siap Dijalankan",
                  "AI Search Cannibalization Early Warning Ready"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                {tr(
                  "Sistem akan mensimulasikan ringkasan jawaban AI Search untuk topik Anda dan memberikan alasan objektif apakah artikel tersebut layak dilanjutkan, perlu diubah total, atau dihentikan.",
                  "Simulates the AI Search summary for your topic and issues an objective verdict on whether to proceed, pivot completely, or stop before writing."
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                {renderAlertHeader(result)}

                {/* Simulated AI Resume */}
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-800">
                    {tr(
                      "Simulasi Ringkasan AI Search (Yang Dibaca Pengunjung Tanpa Klik Blog Anda)",
                      "Simulated AI Search Summary (What Searchers Read Without Clicking)"
                    )}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {result.simulatedAiResume}
                  </p>
                </div>

                {/* Stop or Go Reasons */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Alasan Pembenaran: Lanjut atau Hentikan?",
                      "Reasoning Breakdown: Proceed or Stop?"
                    )}
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {result.stopOrGoReasons.map((reason, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">
                            {reason.factor}
                          </span>
                          <span
                            className={
                              reason.stance === "Mendukung Lanjut"
                                ? "text-emerald-700 font-medium"
                                : "text-red-700 font-medium"
                            }
                          >
                            {fmtStance(reason.stance)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {reason.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mandatory Conditions */}
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-sm font-semibold text-slate-900 mb-2">
                    {tr(
                      "Syarat Mutlak Jika Tetap Ingin Melanjutkan Artikel Ini",
                      "Mandatory Requirements If You Still Proceed"
                    )}
                  </h4>
                  <ul className="space-y-1.5">
                    {result.mandatoryConditionsToProceed.map((cond, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-700 flex items-start gap-2"
                      >
                        <span className="font-mono text-slate-400">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span>{cond}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-slate-500">
                    {tr("Dampak ke AdSense:", "AdSense Impact:")}{" "}
                    {result.adsenseSurvivalNote}
                  </p>
                </div>
              </div>

              {/* Pivot Alternatives */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <h4 className="text-base font-semibold text-slate-900">
                    {tr(
                      "3 Alternatif Konsep Tahan Ringkasan AI",
                      "3 AI-Summary-Proof Pivot Angles"
                    )}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr(
                      "Ubah sudut pandang artikel agar pembaca wajib membuka blog Anda",
                      "Reframe the topic so readers genuinely need to click onto your site"
                    )}
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {result.antiAiPivotAngles.map((pivot, idx) => (
                    <div
                      key={idx}
                      className="py-4 first:pt-0 last:pb-0 space-y-2"
                    >
                      <h5 className="text-sm font-semibold text-slate-900">
                        {pivot.newTitle}
                      </h5>
                      <p className="text-xs text-slate-600">
                        {pivot.whyAiCannotReplace}
                      </p>
                      <p className="text-xs text-emerald-700 font-medium">
                        {tr("Aset Pendukung:", "Supporting Asset:")}{" "}
                        {pivot.suggestedAsset}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onGoToBrief(pivot.newTitle, niche)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {tr("Susun Brief Artikel Ini", "Build Brief")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onGoToWidget(pivot.suggestedAsset, niche)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          {tr("Buat Micro-Tool Asetnya", "Build Micro-Tool")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {result.sources && result.sources.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h4 className="text-xs font-medium text-slate-500 mb-2">
                    {tr("Referensi SERP Terkait", "Related SERP References")}
                  </h4>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {result.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline max-w-xs truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{src.title || src.url}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("Detektor Risiko AI", "AI Risk Detector")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
