import React, { useCallback, useMemo, useState } from "react";
import {
  Compass,
  ExternalLink,
  FileText,
  Wrench,
  AlertTriangle,
} from "lucide-react";
import type { TrendRadarResult } from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface TrendRadarLabProps {
  onGoToBrief: (topic: string, niche: string) => void;
  onGoToWidget: (widgetIdea: string, niche: string) => void;
}

export const TrendRadarLab: React.FC<TrendRadarLabProps> = ({
  onGoToBrief,
  onGoToWidget,
}) => {
  const { isEn, tr } = useUiLanguage();

  const quickNiches = useMemo(
    () => [
      tr("AI Workflow & Otomasi Kerja", "AI Workflows & Automation"),
      tr("Tutorial Coding & Web Dev", "Coding & Web Dev"),
      tr("Keuangan Freelancer & SaaS", "Freelancer Finance & SaaS"),
      tr("Keamanan Siber & Privasi", "Cybersecurity & Privacy"),
      tr("Gadget, Linux & Self-Hosting", "Gadgets, Linux & Self-Hosting"),
    ],
    [tr]
  );

  const [niche, setNiche] = useState(
    tr("AI Workflow & Otomasi Kerja", "AI Workflows & Automation")
  );
  const [market, setMarket] = useState<"ID" | "Global">(isEn ? "Global" : "ID");
  const [focus, setFocus] = useState<"all" | "reader" | "it">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrendRadarResult | null>(null);

  const handleScan = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/api/trend-radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche, market, focus, uiLanguage: isEn ? "en" : "id" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr("Gagal memindai tren terbaru.", "Failed to scan latest trends.")
        );
      }
      const typed = data as TrendRadarResult;
      setResult(typed);
      addAiHistoryEntry({
        moduleId: "trends",
        toolLabelId: "Radar Tren & IT",
        toolLabelEn: "Trend Radar",
        title: `${niche} (${market})`,
        inputSummary: `Niche: ${niche} · Market: ${market} · Focus: ${focus}`,
        resultSummary: typed.marketSummary || "",
        rawData: typed,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Gagal terhubung ke radar tren.", "Failed to reach trend radar.")
      );
    } finally {
      setLoading(false);
    }
  };

  const buildAiPrompt = useCallback(() => {
    const focusLabel =
      focus === "all"
        ? tr(
            "Tren Pembaca + Tren Teknologi Informasi",
            "Reader Behavior + IT Trends"
          )
        : focus === "reader"
        ? tr(
            "Perilaku Pembaca & Google Discover",
            "Reader Behavior & Google Discover"
          )
        : tr("Tren Teknologi Informasi & Tools", "IT & Tooling Trends");
    const summaryNote = result
      ? tr(
          `\nRINGKASAN HASIL RADAR:\n- Lanskap Pasar: ${result.marketSummary}\n- Topik Naik Daun Terdeteksi: ${result.risingTopics
            .map((t) => t.topic)
            .slice(0, 4)
            .join(" | ")}`,
          `\nRADAR SUMMARY:\n- Market Landscape: ${result.marketSummary}\n- Rising Topics Found: ${result.risingTopics
            .map((t) => t.topic)
            .slice(0, 4)
            .join(" | ")}`
        )
      : "";

    return isEn
      ? `Act as a Reader Behavior Analyst, IT Trend Researcher, and AdSense Publishing Consultant.

TREND RADAR CONTEXT:
- Niche / Topic: ${niche}
- Target Market: ${market === "Global" ? "Global (English / High RPM)" : "Indonesia (Local)"}
- Analysis Lens: ${focusLabel}
${summaryNote}

YOUR TASK:
1. Identify 5 rising topics in "${niche}" with real human search demand that CANNOT be fully answered by AI Overview summaries alone.
2. Explain current shifts in reader behavior (which old content formats are dying, which new formats trigger clicks).
3. Suggest 2 lightweight interactive Micro-Tools / calculators you can embed inside posts to win repeat visits and boost AdSense RPM.`
      : `Bertindaklah sebagai Analis Tren Pembaca, Analis Tren Teknologi Informasi, dan Konsultan Monetisasi Blog AdSense.

KONTEKS RADAR TREN SAYA:
- Niche / Irisan Topik: ${niche}
- Target Pasar: ${market === "Global" ? "Global (Bahasa Inggris / RPM Tinggi)" : "Indonesia (Lokal)"}
- Lensa Analisis: ${focusLabel}
${summaryNote}

TUGAS ANDA:
1. Identifikasi 5 topik terbaru di niche "${niche}" yang sedang dicari manusia tetapi TIDAK BISA dijawab tuntas hanya oleh ringkasan AI Overview.
2. Jelaskan pergeseran kebiasaan pembaca terkini di topik ini (konten lama apa yang sudah mati, dan format baru apa yang memicu klik).
3. Berikan 2 ide Micro-Tool / kalkulator web interaktif sederhana yang bisa ditempel di artikel agar pengunjung kembali berkali-kali (meningkatkan halaman per sesi & pendapatan AdSense).`;
  }, [focus, isEn, market, niche, result, tr]);

  return (
    <div className="space-y-6 w-full">
      {/* Control Bar */}
      <form
        onSubmit={handleScan}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr(
                "Niche atau Irisan Topik yang Ingin Dipindai",
                "Niche or Topic Intersection to Scan"
              )}
            </label>
            <input
              type="text"
              maxLength={160}
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder={tr(
                "Misal: AI untuk UMKM, DevOps murah, Pajak kreator...",
                "E.g.: AI for SMBs, low-cost DevOps, creator taxes..."
              )}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div className="w-full lg:w-48">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Target Pasar Pembaca", "Target Audience Market")}
            </label>
            <select
              value={market}
              onChange={(e) => setMarket(e.target.value as "ID" | "Global")}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            >
              <option value="ID">
                {tr("Indonesia (Lokal)", "Indonesia (Local)")}
              </option>
              <option value="Global">
                {tr("Global (Inggris / RPM Tinggi)", "Global (English / High RPM)")}
              </option>
            </select>
          </div>

          <div className="w-full lg:w-56">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Lensa Analisis", "Analysis Lens")}
            </label>
            <select
              value={focus}
              onChange={(e) =>
                setFocus(e.target.value as "all" | "reader" | "it")
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            >
              <option value="all">
                {tr("Tren Pembaca + Tren IT", "Reader + IT Trends")}
              </option>
              <option value="reader">
                {tr(
                  "Perilaku Pembaca & Discover",
                  "Reader Behavior & Discover"
                )}
              </option>
              <option value="it">
                {tr("Tren Teknologi Informasi & Tools", "IT & Tooling Trends")}
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4" />
            {loading
              ? tr("Memindai Web...", "Scanning Web...")
              : tr("Pindai Tren Live", "Scan Live Trends")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500">
            {tr("Pilih cepat:", "Quick pick:")}
          </span>
          {quickNiches.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setNiche(item)}
              className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                niche === item
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {error && (
          <AiErrorNotice
            message={error}
            onRetry={() => handleScan()}
            isRetrying={loading}
            onDismiss={() => setError(null)}
          />
        )}
      </form>

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-pulse">
          <div className="bg-white border border-slate-200 rounded-lg p-6 h-56" />
          <div className="bg-white border border-slate-200 rounded-lg p-6 h-56" />
          <div className="bg-white border border-slate-200 rounded-lg p-6 h-56 lg:col-span-2" />
        </div>
      )}

      {!loading && !result && (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            {tr(
              "Radar Tren Pembaca & Teknologi Informasi Siap Dipindai",
              "Reader & IT Trend Radar Ready"
            )}
          </h3>
          <p className="text-sm text-slate-500 max-w-lg mx-auto mt-2">
            {tr(
              "Alat ini mencari langsung kondisi web terkini melalui Google Search untuk menemukan topik yang masih diklik manusia—bukan topik basi yang sudah habis disedot AI Overview.",
              "Scans live Google Search shifts to surface topics humans still click through to read—avoiding topics already drained by AI Overviews."
            )}
          </p>
        </div>
      )}

      {!loading && result && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              {tr(
                "Ringkasan Lanskap Pembaca & Teknologi Saat Ini",
                "Current Reader & Technology Landscape"
              )}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed mt-2">
              {result.marketSummary}
            </p>
          </div>

          {/* Rising Anti-AI Topics */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Peluang Topik Naik Daun (Anti-Zero-Click)",
                  "Rising Topic Opportunities (Anti-Zero-Click)"
                )}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  "Topik dengan permintaan nyata yang membutuhkan sudut pandang mendalam, studi kasus, atau perangkat bantu",
                  "Topics with proven demand that require deeper breakdowns, real case studies, or utility widgets"
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.risingTopics.map((topic, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-md p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {topic.category} <span aria-hidden="true">·</span>{" "}
                        {topic.suggestedFormat}
                      </span>
                      <span
                        className={
                          topic.adsensePotential === "Sangat Tinggi"
                            ? "text-emerald-700 font-semibold"
                            : "text-slate-700 font-medium"
                        }
                      >
                        AdSense {topic.adsensePotential}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 mt-1.5">
                      {topic.topic}
                    </h4>
                    <p className="text-xs text-slate-600 mt-2">
                      <span className="font-medium text-slate-800">
                        {tr("Pergeseran pembaca:", "Reader shift:")}
                      </span>{" "}
                      {topic.readerShift}
                    </p>
                    <p className="text-xs text-slate-600 mt-1.5">
                      <span className="font-medium text-slate-800">
                        {tr("Sudut pandang anti-AI:", "Anti-AI angle:")}
                      </span>{" "}
                      {topic.antiAiAngle}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onGoToBrief(topic.topic, niche)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {tr("Ubah Jadi Brief Artikel", "Turn into Brief")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reader Behavior Shifts & Micro-Tool Ideas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">
                {tr(
                  "Pergeseran Perilaku Pembaca Blog",
                  "Reader Behavior Shifts"
                )}
              </h3>
              <div className="divide-y divide-slate-100">
                {result.readerBehaviorShifts.map((shift, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {shift.shiftTitle}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                        <span className="block font-medium text-red-700 mb-0.5">
                          {tr(
                            "Kebiasaan Lama (Mulai Mati)",
                            "Fading Habit"
                          )}
                        </span>
                        <span className="text-slate-600">{shift.oldHabit}</span>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                        <span className="block font-medium text-emerald-700 mb-0.5">
                          {tr(
                            "Kebiasaan Baru Pembaca",
                            "New Reader Behavior"
                          )}
                        </span>
                        <span className="text-slate-600">{shift.newHabit}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 mt-2">
                      <span className="font-medium">
                        {tr("Aturan adaptasi:", "Adaptation rule:")}
                      </span>{" "}
                      {shift.adaptationRule}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                {tr(
                  "Peluang Micro-Tool Penarik Traffic Berulang",
                  "Repeat-Traffic Micro-Tool Opportunities"
                )}
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                {tr(
                  "Pembaca menandai (bookmark) halaman alat bantu, bukan artikel teori biasa",
                  "Readers bookmark practical utilities instead of generic theory articles"
                )}
              </p>

              <div className="space-y-3">
                {result.microToolOpportunities.map((tool, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 border border-slate-200 rounded-md space-y-2"
                  >
                    <h4 className="text-sm font-semibold text-slate-900">
                      {tool.toolName}
                    </h4>
                    <p className="text-xs text-slate-600">
                      {tool.problemSolved}
                    </p>
                    <p className="text-xs text-slate-500">
                      {tr("Alasan kembali:", "Return driver:")}{" "}
                      {tool.stickinessReason}
                    </p>
                    <button
                      type="button"
                      onClick={() => onGoToWidget(tool.toolName, niche)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {tr(
                        "Buat Kode Widget Siap Tempel",
                        "Build Paste-Ready Widget"
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sources */}
          {result.sources && result.sources.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h4 className="text-xs font-medium text-slate-500 mb-2">
                {tr("Sumber Riset Web Langsung", "Live Web Research Sources")}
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
        </div>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("Radar Tren & IT", "IT & Trend Radar")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
