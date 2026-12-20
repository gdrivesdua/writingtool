import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Columns2,
  Copy,
  History,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import type { SeoModuleId } from "../seo/pageMeta";
import {
  AI_HISTORY_EVENT,
  clearAiHistoryEntries,
  deleteAiHistoryEntry,
  getAiHistoryEntries,
  type AiHistoryEntry,
} from "../utils/aiHistory";

interface AiHistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenLab: (moduleId: SeoModuleId, subTab?: string) => void;
  initialSelectedId?: string | null;
}

function formatTimestamp(iso: string, isEn: boolean): string {
  try {
    return new Intl.DateTimeFormat(isEn ? "en-US" : "id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const AiHistoryDrawer: React.FC<AiHistoryDrawerProps> = ({
  open,
  onClose,
  onOpenLab,
  initialSelectedId,
}) => {
  const { isEn, tr } = useUiLanguage();
  const [entries, setEntries] = useState<AiHistoryEntry[]>(() =>
    getAiHistoryEntries()
  );
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setEntries(getAiHistoryEntries());
    sync();
    window.addEventListener(AI_HISTORY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AI_HISTORY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setCompareMode(false);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, initialSelectedId, onClose]);

  const moduleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const e of entries) {
      if (!seen.has(e.moduleId)) {
        seen.set(e.moduleId, isEn ? e.toolLabelEn : e.toolLabelId);
      }
    }
    return Array.from(seen.entries());
  }, [entries, isEn]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (moduleFilter !== "all" && item.moduleId !== moduleFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.inputSummary.toLowerCase().includes(q) ||
        item.resultSummary.toLowerCase().includes(q) ||
        item.toolLabelEn.toLowerCase().includes(q) ||
        item.toolLabelId.toLowerCase().includes(q)
      );
    });
  }, [entries, query, moduleFilter]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? filtered[0] ?? null,
    [entries, selectedId, filtered]
  );

  const comparedEntries = useMemo(
    () =>
      compareIds
        .map((id) => entries.find((e) => e.id === id))
        .filter((x): x is AiHistoryEntry => Boolean(x)),
    [compareIds, entries]
  );

  if (!open) return null;

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCopy = async (entry: AiHistoryEntry) => {
    const payload = [
      `[${isEn ? entry.toolLabelEn : entry.toolLabelId}] ${entry.title}`,
      `${tr("Waktu", "Timestamp")}: ${formatTimestamp(entry.createdAt, isEn)}`,
      entry.inputSummary ? `Input: ${entry.inputSummary}` : "",
      entry.resultSummary ? `${tr("Ringkasan", "Summary")}: ${entry.resultSummary}` : "",
      entry.rawData ? `\nJSON:\n${JSON.stringify(entry.rawData, null, 2)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDelete = (id: string) => {
    deleteAiHistoryEntry(id);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleClearAll = () => {
    clearAiHistoryEntries();
    setSelectedId(null);
    setCompareIds([]);
    setCompareMode(false);
    setConfirmClear(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={tr("Riwayat Hasil AI", "AI Result History")}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {tr("Riwayat Hasil AI (Lokal)", "AI Result History (Local)")}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {tr(
                  `${entries.length} tersimpan di browser ini (maks 40) · Tidak dikirim ke server`,
                  `${entries.length} saved in this browser (max 40) · Never uploaded`
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareMode((v) => !v)}
              disabled={entries.length < 2}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                compareMode
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {tr("Bandingkan", "Compare")}
                {compareIds.length > 0 ? ` (${compareIds.length}/2)` : ""}
              </span>
            </button>

            {entries.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                title={tr("Hapus Semua Riwayat", "Clear All History")}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr("Kosongkan", "Clear")}</span>
              </button>
            )}
            {confirmClear && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-rose-600 text-white rounded-md hover:bg-rose-700 cursor-pointer"
                >
                  {tr("Ya, Hapus", "Confirm")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  {tr("Batal", "Cancel")}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label={tr("Tutup riwayat", "Close history")}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search + Filter */}
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row gap-2 shrink-0">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(
                "Cari judul, input, atau ringkasan hasil AI...",
                "Search title, input, or AI result summary..."
              )}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-400 sm:max-w-[220px]"
          >
            <option value="all">{tr("Semua Lab", "All Labs")}</option>
            {moduleOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Body */}
        {entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <History className="w-8 h-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">
              {tr("Belum ada riwayat hasil AI", "No AI history saved yet")}
            </p>
            <p className="text-xs text-slate-500 max-w-sm">
              {tr(
                "Setiap kali Anda menjalankan analisis di lab AI (Detektor Risiko AI, Bedah Traffic, Cetak Biru Domain, Micro-Tool, dll.), hasilnya otomatis tersimpan di sini agar bisa dibuka ulang atau dibandingkan.",
                "Whenever you run an analysis in any AI lab (AI Risk Guard, Traffic Rescue, Domain Blueprint, Micro-Tools, etc.), the result is saved here automatically so you can revisit or compare runs."
              )}
            </p>
          </div>
        ) : compareMode ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <p className="text-xs text-slate-600">
              {tr(
                "Pilih 2 entri di bawah untuk membandingkan input, metrik, dan ringkasan hasilnya secara berdampingan.",
                "Pick 2 entries below to compare inputs, metrics, and result summaries side by side."
              )}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {filtered.map((item) => {
                const picked = compareIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCompareId(item.id)}
                    className={`px-2.5 py-1.5 text-[11px] rounded-md border text-left transition-colors cursor-pointer ${
                      picked
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="font-semibold">
                      {isEn ? item.toolLabelEn : item.toolLabelId}
                    </span>
                    {" · "}
                    <span className="opacity-85">
                      {item.title.length > 36
                        ? `${item.title.slice(0, 36)}…`
                        : item.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {comparedEntries.length === 2 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {comparedEntries.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                        {isEn ? item.toolLabelEn : item.toolLabelId}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {formatTimestamp(item.createdAt, isEn)}
                      </p>
                    </div>
                    {item.metrics && item.metrics.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {item.metrics.map((m) => (
                          <div
                            key={`${item.id}-${m.label}`}
                            className="bg-white border border-slate-200 rounded p-2"
                          >
                            <div className="text-[10px] text-slate-500">
                              {m.label}
                            </div>
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {m.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-slate-600">
                        {tr("Input", "Input")}
                      </div>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap break-words bg-white border border-slate-200 rounded p-2">
                        {item.inputSummary || "—"}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-slate-600">
                        {tr("Ringkasan Hasil", "Result Summary")}
                      </div>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap break-words bg-white border border-slate-200 rounded p-2">
                        {item.resultSummary || "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center text-xs text-slate-500">
                {tr(
                  `Baru dipilih ${comparedEntries.length}/2 entri.`,
                  `Selected ${comparedEntries.length}/2 entries so far.`
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
            {/* List */}
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 overflow-y-auto divide-y divide-slate-100 max-h-[38vh] md:max-h-none">
              {filtered.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  {tr("Tidak ada hasil yang cocok.", "No matching entries.")}
                </div>
              ) : (
                filtered.map((item) => {
                  const active = selectedEntry?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        active ? "bg-slate-100" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        <span className="truncate text-emerald-700">
                          {isEn ? item.toolLabelEn : item.toolLabelId}
                        </span>
                        <span className="shrink-0 font-normal">
                          {formatTimestamp(item.createdAt, isEn)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-0.5 line-clamp-2">
                        {item.title}
                      </div>
                      {item.resultSummary && (
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {item.resultSummary}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Detail */}
            <div className="md:col-span-7 overflow-y-auto p-5 space-y-4">
              {selectedEntry ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        {isEn
                          ? selectedEntry.toolLabelEn
                          : selectedEntry.toolLabelId}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5 break-words">
                        {selectedEntry.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatTimestamp(selectedEntry.createdAt, isEn)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedEntry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-white border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        {copiedId === selectedEntry.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            {tr("Disalin", "Copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            {tr("Salin", "Copy")}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenLab(selectedEntry.moduleId, selectedEntry.subTab);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
                      >
                        {tr("Buka Lab", "Open Lab")}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(selectedEntry.id)}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title={tr("Hapus entri ini", "Delete entry")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedEntry.metrics && selectedEntry.metrics.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {selectedEntry.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="p-2.5 rounded-md border border-slate-200 bg-slate-50"
                        >
                          <div className="text-[10px] text-slate-500">
                            {m.label}
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-0.5 break-words">
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-700">
                      {tr("Parameter / Input", "Input Summary")}
                    </h4>
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3 whitespace-pre-wrap break-words">
                      {selectedEntry.inputSummary || "—"}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-700">
                      {tr("Ringkasan Output AI", "AI Output Summary")}
                    </h4>
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3 whitespace-pre-wrap break-words">
                      {selectedEntry.resultSummary || "—"}
                    </p>
                  </div>

                  {selectedEntry.rawData !== undefined && (
                    <details className="border border-slate-200 rounded-md bg-white">
                      <summary className="px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                        {tr("Lihat JSON Lengkap", "Inspect Raw JSON")}
                      </summary>
                      <pre className="p-3 text-[11px] text-slate-700 bg-slate-50 border-t border-slate-200 overflow-x-auto max-h-72 whitespace-pre-wrap break-words">
                        {JSON.stringify(selectedEntry.rawData, null, 2)}
                      </pre>
                    </details>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-500 py-8 text-center">
                  {tr("Pilih salah satu riwayat.", "Select an entry.")}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
