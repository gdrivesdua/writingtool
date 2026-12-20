import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ExternalLink,
  FileText,
  Check,
  Copy,
  AlertTriangle,
} from "lucide-react";
import type { ArticleAuditResult, BlogArticle } from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";
import {
  displayInputToIdr,
  formatRpm,
  idrToDisplayInput,
} from "../utils/currency";

interface TrafficRescueLabProps {
  articles: BlogArticle[];
  selectedArticle: BlogArticle | null;
  onSelectArticle: (article: BlogArticle | null) => void;
  onSaveAudit: (
    articleId: string,
    audit: ArticleAuditResult,
    newTitle?: string
  ) => void;
  onGoToBrief: (topic: string, niche: string) => void;
}

export const TrafficRescueLab: React.FC<TrafficRescueLabProps> = ({
  articles,
  selectedArticle,
  onSelectArticle,
  onSaveAudit,
  onGoToBrief,
}) => {
  const { isEn, tr } = useUiLanguage();

  const fmtLevel = (val: string) => {
    if (!isEn) return val;
    if (val === "Kritis") return "Critical";
    if (val === "Tinggi") return "High";
    if (val === "Sedang") return "Medium";
    if (val === "Rendah") return "Low";
    return val;
  };

  const [title, setTitle] = useState(selectedArticle?.title ?? "");
  const [url, setUrl] = useState(selectedArticle?.url ?? "");
  const [niche, setNiche] = useState(
    selectedArticle?.niche ?? tr("Teknologi & AI", "Tech & AI")
  );
  const [monthlyViews, setMonthlyViews] = useState(
    String(selectedArticle?.monthlyViews ?? 10)
  );
  const [currentRpmIdr, setCurrentRpmIdr] = useState(
    String(selectedArticle?.currentRpmIdr ?? 15000)
  );
  const [language, setLanguage] = useState<"id" | "en">(
    selectedArticle?.language ?? (isEn ? "en" : "id")
  );
  const [contentSnippet, setContentSnippet] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ArticleAuditResult | null>(
    selectedArticle?.savedAudit ?? null
  );
  const [copiedTitleIdx, setCopiedTitleIdx] = useState<number | null>(null);

  useEffect(() => {
    if (selectedArticle) {
      setTitle(selectedArticle.title);
      setUrl(selectedArticle.url);
      setNiche(selectedArticle.niche);
      setMonthlyViews(String(selectedArticle.monthlyViews));
      setCurrentRpmIdr(String(selectedArticle.currentRpmIdr));
      setLanguage(selectedArticle.language);
      setResult(selectedArticle.savedAudit ?? null);
      setError(null);
    }
  }, [selectedArticle]);

  const handleArticlePick = (id: string) => {
    if (!id) {
      onSelectArticle(null);
      setTitle("");
      setUrl("");
      setMonthlyViews("10");
      setResult(null);
      return;
    }
    const found = articles.find((a) => a.id === id) ?? null;
    onSelectArticle(found);
  };

  const handleRunAudit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim() && !url.trim()) {
      setError(
        tr(
          "Masukkan judul artikel atau URL blog yang ingin dibedah.",
          "Enter an article title or published URL to diagnose."
        )
      );
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch("/api/analyze-article", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          url: url.trim(),
          niche: niche.trim(),
          monthlyViews: Number(monthlyViews) || 10,
          currentRpmIdr: Number(currentRpmIdr) || 12000,
          language,
          uiLanguage: isEn ? "en" : "id",
          contentSnippet: contentSnippet.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr(
              "Gagal menjalankan audit traffic artikel.",
              "Failed to run article traffic diagnosis."
            )
        );
      }
      const typed = data as ArticleAuditResult;
      setResult(typed);
      if (selectedArticle) {
        onSaveAudit(selectedArticle.id, typed);
      }
      addAiHistoryEntry({
        moduleId: "rescue",
        toolLabelId: "Bedah Traffic",
        toolLabelEn: "Traffic Rescue",
        title: title.trim() || url.trim() || tr("Audit Artikel", "Article Audit"),
        inputSummary: `Niche: ${niche.trim()} · Views: ${monthlyViews} · URL: ${url.trim() || "-"}`,
        resultSummary: typed.diagnosisSummary || typed.zeroClickReason || "",
        metrics: [
          {
            label: tr("Risiko Zero-Click", "Zero-Click Risk"),
            value: typed.zeroClickRisk,
          },
          {
            label: tr("Proyeksi Boost RPM", "RPM Boost"),
            value: `+${typed.projectedRpmBoostPercent ?? 0}%`,
          },
        ],
        rawData: typed,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(
              "Gagal menghubungi server analisis.",
              "Failed to contact diagnosis server."
            )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyTitle = async (text: string, idx: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedTitleIdx(idx);
    setTimeout(() => setCopiedTitleIdx(null), 1800);
  };

  const buildAiPrompt = useCallback(() => {
    const auditNotes = result
      ? tr(
          `\nRINGKASAN DIAGNOSA SAAT INI:\n- Risiko Zero-Click: ${result.zeroClickRisk} (${result.zeroClickReason})\n- Diagnosa: ${result.diagnosisSummary}\n- Proyeksi 90 Hari: ${result.projectedViews90Days} PV/bln (+${result.projectedRpmBoostPercent}% RPM)`,
          `\nCURRENT DIAGNOSIS:\n- Zero-Click Risk: ${result.zeroClickRisk} (${result.zeroClickReason})\n- Summary: ${result.diagnosisSummary}\n- 90-Day Projection: ${result.projectedViews90Days} PV/mo (+${result.projectedRpmBoostPercent}% RPM)`
        )
      : "";

    return isEn
      ? `Act as a Web Traffic Analyst, SEO Recovery Specialist, and AdSense RPM Optimizer.

STAGNANT ARTICLE DATA:
- Title: "${title || "(not set)"}"
- URL: ${url || "(not published / empty)"}
- Niche: ${niche}
- Target Language: ${language === "en" ? "English (Global)" : "Indonesian"}
- Current Monthly Views: ${monthlyViews} views/month
- Estimated RPM: ${formatRpm(Number(currentRpmIdr || 0), true)} / 1k PV
- Snippet / Subheadings: ${contentSnippet.trim() || "(none provided)"}
${auditNotes}

YOUR TASK:
1. Diagnose why this article is stuck at ~${monthlyViews} views/month (search intent mismatch, AI Overview cannibalization, lack of originality).
2. Create an upgraded H2/H3 revision outline with Information Gain (comparison tables, real cost benchmarks, empirical test notes) to win clicks back.
3. Provide 3 anti-zero-click replacement titles plus high-CPC commercial keyword insertions and non-intrusive AdSense placement spots.`
      : `Bertindaklah sebagai Analis Web Traffic, Pakar SEO Pemulihan Konten, dan Spesialis Optimasi AdSense RPM.

DATA ARTIKEL YANG SEDANG STAGNAN / SEPI PEMBACA:
- Judul Artikel: "${title || "(belum diisi)"}"
- URL Artikel: ${url || "(belum dipublikasikan / tidak diisi)"}
- Niche: ${niche}
- Bahasa Target: ${language === "en" ? "Inggris (Global)" : "Indonesia"}
- Pembaca Saat Ini: ${monthlyViews} pembaca/bulan
- Estimasi RPM Saat Ini: Rp ${Number(currentRpmIdr || 0).toLocaleString("id-ID")} / 1.000 PV
- Cuplikan Konten / Subheading: ${contentSnippet.trim() || "(tidak ada cuplikan)"}
${auditNotes}

TUGAS ANDA:
1. Bedah mengapa artikel ini terjebak di kisaran ${monthlyViews} pembaca/bulan (evaluasi search intent, kanibalisasi AI Overview, dan kekuatan informasi).
2. Buatkan kerangka revisi (H2/H3) lengkap dengan elemen Information Gain (tabel perbandingan, studi kasus angka, atau data empiris) agar layak masuk halaman 1 dan mendapat klik manusia.
3. Berikan 3 opsi judul baru anti-zero-click dan rekomendasi penyisipan kata kunci ber-intent komersial/CPC tinggi + posisi unit iklan AdSense terbaik tanpa mengganggu kenyamanan pembaca.`;
  }, [
    contentSnippet,
    currentRpmIdr,
    isEn,
    language,
    monthlyViews,
    niche,
    result,
    title,
    tr,
    url,
  ]);

  return (
    <div className="space-y-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={handleRunAudit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              {tr("Audit Artikel Sepi Pembaca", "Audit Low-Traffic Article")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                "Diagnosa penyebab traffic stagnan (mis. 10 PV/bln) menggunakan riset SERP langsung",
                "Diagnose stagnant traffic (e.g., 10 PV/month) with live SERP inspection"
              )}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "Pilih dari Portofolio (Opsional)",
                "Pick from Portfolio (Optional)"
              )}
            </label>
            <select
              value={selectedArticle?.id ?? ""}
              onChange={(e) => handleArticlePick(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            >
              <option value="">
                {tr("-- Input Artikel Manual Baru --", "-- Enter Article Manually --")}
              </option>
              {articles.map((art) => (
                <option key={art.id} value={art.id}>
                  [{art.monthlyViews} PV] {art.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Judul Artikel Saat Ini", "Current Article Title")}
            </label>
            <input
              type="text"
              maxLength={220}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tr(
                "Misal: Pengertian Cloud Computing dan Manfaatnya",
                "E.g.: Cloud Computing Definition and Benefits"
              )}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "URL Publikasi (Opsional — untuk pembacaan halaman langsung)",
                "Published URL (Optional — for live page scanning)"
              )}
            </label>
            <input
              type="url"
              maxLength={500}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://yoursite.com/article-slug"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Niche / Topik", "Niche / Topic")}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Pembaca / Bulan Saat Ini", "Current Views / Month")}
              </label>
              <input
                type="number"
                min={0}
                value={monthlyViews}
                onChange={(e) => setMonthlyViews(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {tr("Estimasi RPM (Rp)", "Estimated RPM ($)")}
              </label>
              <input
                type="number"
                min={isEn ? 0.1 : 1000}
                step={isEn ? 0.1 : 1000}
                value={idrToDisplayInput(Number(currentRpmIdr) || 0, isEn, undefined, 2)}
                onChange={(e) =>
                  setCurrentRpmIdr(
                    String(
                      displayInputToIdr(
                        Math.max(0, Number(e.target.value) || 0),
                        isEn
                      )
                    )
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "Cuplikan Isi / Subheading H2-H3 (Opsional)",
                "Content Excerpt / H2–H3 Outline (Optional)"
              )}
            </label>
            <textarea
              rows={4}
              maxLength={4000}
              value={contentSnippet}
              onChange={(e) => setContentSnippet(e.target.value)}
              placeholder={tr(
                "Tempel 1–2 paragraf awal atau daftar subjudul artikel Anda agar diagnosa jauh lebih akurat...",
                "Paste 1–2 opening paragraphs or subheadings for a sharper diagnosis..."
              )}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          {error && (
            <AiErrorNotice
              message={error}
              onRetry={() => handleRunAudit()}
              isRetrying={loading}
              onDismiss={() => setError(null)}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors flex items-center justify-center gap-2"
          >
            <Activity className="w-4 h-4" />
            {loading
              ? tr("Menganalisis SERP & Konten...", "Analyzing SERP & Content...")
              : tr("Jalankan Bedah Traffic", "Run Traffic Diagnosis")}
          </button>
        </form>

        {/* Right: Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-5 bg-slate-200 rounded w-1/2" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-4 bg-slate-100 rounded w-5/6" />
              <div className="grid grid-cols-3 gap-4 pt-4">
                <div className="h-20 bg-slate-100 rounded" />
                <div className="h-20 bg-slate-100 rounded" />
                <div className="h-20 bg-slate-100 rounded" />
              </div>
              <div className="h-32 bg-slate-100 rounded" />
            </div>
          ) : !result ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Belum Ada Hasil Bedah Artikel",
                  "No Article Diagnosis Yet"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                {tr(
                  "Pilih artikel kritis (seperti yang hanya mendapat 10 pembaca/bulan) di panel kiri, lalu jalankan analisis untuk mendapatkan diagnosa Zero-Click, judul baru, dan strategi peningkatan RPM.",
                  "Pick a critical post (such as one stuck at 10 views/month) on the left and run the diagnosis for Zero-Click insights, fresh titles, and RPM upgrades."
                )}
              </p>
            </div>
          ) : (
            <>
              {/* Diagnosis Header Card */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">
                      {tr(
                        "Risiko Terkanibal AI Overview (Zero-Click):",
                        "AI Overview Cannibalization Risk (Zero-Click):"
                      )}{" "}
                      <span
                        className={`font-semibold ${
                          result.zeroClickRisk === "Tinggi"
                            ? "text-red-700"
                            : result.zeroClickRisk === "Sedang"
                            ? "text-amber-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {fmtLevel(result.zeroClickRisk)}
                      </span>
                    </p>
                    <h3 className="text-lg font-semibold text-slate-900 mt-1">
                      {tr(
                        "Diagnosa Utama & Potensi Pemulihan",
                        "Root Diagnosis & Recovery Potential"
                      )}
                    </h3>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <span className="block text-xs text-slate-500">
                        {tr("Proyeksi 90 Hari", "90-Day Projection")}
                      </span>
                      <span className="text-lg font-mono font-semibold tabular-nums text-emerald-700">
                        {result.projectedViews90Days.toLocaleString(
                          isEn ? "en-US" : "id-ID"
                        )}{" "}
                        PV/{tr("bln", "mo")}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">
                        {tr("Potensi Kenaikan RPM", "Est. RPM Uplift")}
                      </span>
                      <span className="text-lg font-mono font-semibold tabular-nums text-slate-900">
                        +{result.projectedRpmBoostPercent}%
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed mt-4">
                  {result.diagnosisSummary}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  {tr("Alasan Zero-Click:", "Zero-Click Factor:")}{" "}
                  {result.zeroClickReason}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {tr("Akar Masalah Traffic Sepi", "Low-Traffic Root Causes")}
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {result.rootCauses.map((cause, idx) => (
                      <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-900">
                            {cause.category}
                          </span>
                          <span
                            className={
                              cause.severity === "Kritis"
                                ? "text-red-700 font-medium"
                                : cause.severity === "Tinggi"
                                ? "text-amber-700 font-medium"
                                : "text-slate-600"
                            }
                          >
                            {tr("Tingkat:", "Severity:")} {fmtLevel(cause.severity)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {cause.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Anti-AI Click-Worthy Titles */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-base font-semibold text-slate-900">
                  {tr(
                    "3 Judul Pengganti Anti-AI-Summary",
                    "3 Anti-AI-Summary Replacement Titles"
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">
                  {tr(
                    "Dirancang memicu klik manusia di Google Search & Discover karena menjanjikan data/pengalaman nyata",
                    "Built to earn human clicks in Search & Discover by promising real field data or tools"
                  )}
                </p>

                <div className="divide-y divide-slate-100">
                  {result.antiAiTitles.map((item, idx) => (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-slate-500">
                            {tr("Pola Hook:", "Hook Style:")} {item.hookType}
                          </div>
                          <p className="text-sm font-semibold text-slate-900 mt-0.5">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            {item.whyItClicks}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyTitle(item.title, idx)}
                            className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded hover:bg-slate-50"
                            title={tr("Salin judul", "Copy title")}
                          >
                            {copiedTitleIdx === idx ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onGoToBrief(item.title, niche)}
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {tr("Buat Brief", "Create Brief")}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Information Gain & AdSense Upgrades */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Suntikan Information Gain (Wajib Tambah)",
                      "Information Gain Upgrades (Must Add)"
                    )}
                  </h3>
                  <div className="space-y-3">
                    {result.informationGainUpgrades.map((up, idx) => (
                      <div
                        key={idx}
                        className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {up.actionTitle}
                          </span>
                          <span className="text-xs text-emerald-700 font-medium shrink-0">
                            {tr("Dampak", "Impact")} {fmtLevel(up.impactLevel)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {up.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Optimasi Penempatan & CPC AdSense",
                      "AdSense Slot & CPC Optimization"
                    )}
                  </h3>
                  <div className="space-y-3">
                    {result.adsenseMonetizationTips.map((tip, idx) => (
                      <div
                        key={idx}
                        className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {tip.placement}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {tip.rationale}
                        </p>
                        <div className="mt-1.5 text-xs text-slate-500">
                          {tr("Sisipan kata kunci CPC:", "High-CPC keywords:")}{" "}
                          <span className="text-slate-800 font-medium">
                            {tip.highCpcKeywords.join(" · ")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Checklist + Grounded Sources */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                    {tr(
                      "Checklist Eksekusi Penyelamatan Artikel",
                      "Article Recovery Action Checklist"
                    )}
                  </h3>
                  <ul className="space-y-1.5">
                    {result.actionChecklist.map((step, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-700 flex items-start gap-2"
                      >
                        <span className="font-mono text-slate-400">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {result.sources && result.sources.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-medium text-slate-500 mb-2">
                      {tr(
                        "Referensi SERP & Riset Web Langsung",
                        "Live SERP & Web Research Sources"
                      )}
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
                          <span className="truncate">
                            {src.title || src.url}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("Bedah Traffic", "Traffic Rescue")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
