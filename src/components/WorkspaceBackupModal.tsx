import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import {
  applyWorkspaceBackup,
  downloadWorkspaceBackup,
  getCurrentWorkspaceSummary,
  MAX_BACKUP_FILE_BYTES,
  parseAndValidateWorkspaceBackup,
  type BackupParseErrorCode,
  type ParsedWorkspaceBackup,
  type WorkspaceSummary,
} from "../utils/workspaceBackup";

interface WorkspaceBackupModalProps {
  open: boolean;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso: string, isEn: boolean): string {
  if (!iso) return isEn ? "Unknown date" : "Tanggal tidak diketahui";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return isEn ? "Unknown date" : "Tanggal tidak diketahui";
  }
  return d.toLocaleString(isEn ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const WorkspaceBackupModal: React.FC<WorkspaceBackupModalProps> = ({
  open,
  onClose,
}) => {
  const { isEn, tr } = useUiLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reloadTimerRef = useRef<number | null>(null);

  const [currentSummary, setCurrentSummary] = useState<WorkspaceSummary>(() =>
    getCurrentWorkspaceSummary()
  );
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parsedBackup, setParsedBackup] =
    useState<ParsedWorkspaceBackup | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const [restoreMode, setRestoreMode] = useState<"merge" | "replace">("replace");
  const [includePrefs, setIncludePrefs] = useState(true);
  const [restoreSuccess, setRestoreSuccess] = useState<{
    appliedCount: number;
    removedCount: number;
    warnings: string[];
  } | null>(null);

  const resetImportState = useCallback(() => {
    setSelectedFileName(null);
    setParsedBackup(null);
    setParseError(null);
    setRestoreSuccess(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  useEffect(() => {
    if (!open) {
      if (reloadTimerRef.current !== null) {
        window.clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = null;
      }
      return;
    }
    setCurrentSummary(getCurrentWorkspaceSummary());
    setExportStatus(null);
    setRestoreMode("replace");
    setIncludePrefs(true);
    resetImportState();
  }, [open, resetImportState]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (reloadTimerRef.current !== null) {
        window.clearTimeout(reloadTimerRef.current);
      }
    };
  }, []);

  const mapParseError = useCallback(
    (code: BackupParseErrorCode, detail?: string): string => {
      switch (code) {
        case "EMPTY_FILE":
          return tr(
            "File backup kosong.",
            "The selected backup file is empty."
          );
        case "FILE_TOO_LARGE":
          return tr(
            `Ukuran file melebihi batas maksimal ${formatBytes(MAX_BACKUP_FILE_BYTES)}.`,
            `File exceeds the maximum allowed size of ${formatBytes(MAX_BACKUP_FILE_BYTES)}.`
          );
        case "INVALID_JSON":
          return tr(
            "Format file bukan JSON yang valid.",
            "The file is not valid JSON."
          );
        case "INVALID_FORMAT":
          return tr(
            "File ini bukan backup workspace FIGXO yang valid.",
            "This file is not a valid FIGXO workspace backup."
          );
        case "UNSUPPORTED_VERSION":
          return tr(
            `Versi format backup tidak didukung (${detail || "?"}).`,
            `Unsupported backup format version (${detail || "?"}).`
          );
        case "INVALID_DATA":
          return tr(
            "Struktur data di dalam file backup tidak valid.",
            "The data structure inside the backup file is invalid."
          );
        case "NO_VALID_KEYS":
          return tr(
            "Tidak ada data workspace FIGXO yang valid di dalam file ini.",
            "No valid FIGXO workspace data was found in this file."
          );
      }
    },
    [tr]
  );

  const handleFile = useCallback(
    async (file: File) => {
      setRestoreSuccess(null);
      setParsedBackup(null);
      setParseError(null);
      setSelectedFileName(file.name);

      if (file.size > MAX_BACKUP_FILE_BYTES) {
        setParseError(mapParseError("FILE_TOO_LARGE"));
        return;
      }

      try {
        const text = await file.text();
        const result = parseAndValidateWorkspaceBackup(text);
        if (!result.ok) {
          setParseError(mapParseError(result.code, result.detail));
          return;
        }
        setParsedBackup(result.backup);
      } catch {
        setParseError(
          tr(
            "Gagal membaca file yang dipilih.",
            "Failed to read the selected file."
          )
        );
      }
    },
    [mapParseError, tr]
  );

  const handleExport = () => {
    try {
      const { filename, payload } = downloadWorkspaceBackup();
      setCurrentSummary(payload.summary);
      setExportStatus(
        tr(
          `Backup berhasil diunduh: ${filename} (${payload.summary.totalKeysPresent} bagian data, ${formatBytes(payload.summary.estimatedBytes)}).`,
          `Backup downloaded: ${filename} (${payload.summary.totalKeysPresent} sections, ${formatBytes(payload.summary.estimatedBytes)}).`
        )
      );
    } catch {
      setExportStatus(
        tr(
          "Gagal membuat file backup dari browser Anda.",
          "Failed to generate the backup file in your browser."
        )
      );
    }
  };

  const handleRestore = () => {
    if (!parsedBackup) return;
    const result = applyWorkspaceBackup(parsedBackup, {
      mode: restoreMode,
      includePrefs,
    });

    if (result.appliedKeys.length === 0 && result.removedKeys.length === 0) {
      setParseError(
        tr(
          "Tidak ada data yang cocok dengan opsi restore yang dipilih.",
          "No data matched the selected restore options."
        )
      );
      return;
    }

    setRestoreSuccess({
      appliedCount: result.appliedKeys.length,
      removedCount: result.removedKeys.length,
      warnings: result.warnings,
    });

    if (result.warnings.length === 0) {
      reloadTimerRef.current = window.setTimeout(() => {
        window.location.reload();
      }, 1200);
    }
  };

  if (!open) return null;

  const summaryItems = (s: WorkspaceSummary) => [
    { label: tr("Artikel", "Articles"), value: s.articlesCount },
    { label: tr("Stok Domain", "Domains"), value: s.domainsCount },
    { label: tr("Tracker GSC", "Tracker"), value: s.trackerDomainsCount },
    { label: tr("Blueprint", "Blueprints"), value: s.blueprintsCount },
    { label: tr("Ide Micro-Tool", "Tool Ideas"), value: s.microtoolIdeasCount },
    { label: tr("Riwayat AI", "AI History"), value: s.historyCount },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-backup-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
              <DatabaseBackup className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="workspace-backup-title"
                className="text-base font-semibold text-slate-900 leading-snug"
              >
                {tr(
                  "Backup & Restore Workspace (JSON)",
                  "Workspace Backup & Restore (JSON)"
                )}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {tr(
                  "Ekspor atau pulihkan seluruh data lokal browser (artikel, konfigurasi RPM, checklist, domain, tracker, blueprint, ide tool, dan riwayat AI) dalam 1 file JSON.",
                  "Export or restore all local browser data (articles, RPM config, checklists, domains, tracker, blueprints, tool ideas, and AI history) in one JSON file."
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("Tutup modal backup", "Close backup modal")}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Current Workspace Summary */}
          <section className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr("Data Workspace Saat Ini", "Current Workspace Snapshot")}
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                {currentSummary.totalKeysPresent}{" "}
                {tr("bagian", "sections")} ·{" "}
                {formatBytes(currentSummary.estimatedBytes)}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {summaryItems(currentSummary).map((item) => (
                <div
                  key={item.label}
                  className="bg-white border border-slate-200 rounded-md px-2.5 py-2 text-center"
                >
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {item.value}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight mt-0.5 truncate">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  {tr(
                    "Proses berlangsung 100% di browser. Data tidak dikirim ke server.",
                    "Runs 100% locally in your browser. Nothing is uploaded to a server."
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="btn-cta-accent inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {tr("Export Backup (.json)", "Export Backup (.json)")}
                </span>
              </button>
            </div>
            {exportStatus && (
              <div className="flex items-start gap-2 rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{exportStatus}</span>
              </div>
            )}
          </section>

          {/* Restore / Import Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr(
                  "Import / Restore dari File JSON",
                  "Import / Restore from JSON File"
                )}
              </h3>
              {(parsedBackup || parseError || selectedFileName) &&
                !restoreSuccess && (
                  <button
                    type="button"
                    onClick={resetImportState}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{tr("Pilih file lain", "Clear file")}</span>
                  </button>
                )}
            </div>

            {restoreSuccess ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs text-emerald-900">
                    <p className="font-semibold text-sm">
                      {tr(
                        "Workspace berhasil dipulihkan!",
                        "Workspace restored successfully!"
                      )}
                    </p>
                    <p>
                      {tr(
                        `${restoreSuccess.appliedCount} bagian data diterapkan${
                          restoreSuccess.removedCount > 0
                            ? `, ${restoreSuccess.removedCount} bagian kosong dibersihkan`
                            : ""
                        }. ${
                          restoreSuccess.warnings.length === 0
                            ? "Halaman akan dimuat ulang otomatis agar semua modul memperbarui data..."
                            : "Beberapa bagian gagal disimpan karena batas penyimpanan browser."
                        }`,
                        `${restoreSuccess.appliedCount} sections applied${
                          restoreSuccess.removedCount > 0
                            ? `, ${restoreSuccess.removedCount} omitted sections cleared`
                            : ""
                        }. ${
                          restoreSuccess.warnings.length === 0
                            ? "Reloading automatically so every module refreshes..."
                            : "Some sections could not be saved due to browser storage limits."
                        }`
                      )}
                    </p>
                    {restoreSuccess.warnings.length > 0 && (
                      <ul className="list-disc pl-4 pt-1 text-amber-900 space-y-0.5">
                        {restoreSuccess.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{tr("Muat Ulang Sekarang", "Reload Now")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFile(file);
                  }}
                  className={`rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
                    dragActive
                      ? "border-emerald-500 bg-emerald-50/70"
                      : "border-slate-300 bg-white hover:border-slate-400"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFile(file);
                    }}
                  />
                  <Upload className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                  <p className="text-xs font-medium text-slate-700">
                    {tr(
                      "Seret & letakkan file figxo-backup-*.json di sini, atau",
                      "Drag & drop a figxo-backup-*.json file here, or"
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>{tr("Pilih File Backup", "Choose Backup File")}</span>
                  </button>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {tr(
                      `Format JSON · Maksimal ${formatBytes(MAX_BACKUP_FILE_BYTES)}`,
                      `JSON format · Max ${formatBytes(MAX_BACKUP_FILE_BYTES)}`
                    )}
                  </p>
                </div>

                {parseError && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        {selectedFileName ? `${selectedFileName}: ` : ""}
                      </span>
                      <span>{parseError}</span>
                    </div>
                  </div>
                )}

                {parsedBackup && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <FileJson className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{selectedFileName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {tr("Diekspor pada", "Exported on")}:{" "}
                          {formatDateTime(parsedBackup.exportedAt, isEn)} ·{" "}
                          {parsedBackup.presentKeys.length}{" "}
                          {tr("bagian valid", "valid sections")} ·{" "}
                          {formatBytes(parsedBackup.summary.estimatedBytes)}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        v{parsedBackup.version}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {summaryItems(parsedBackup.summary).map((item) => (
                        <div
                          key={item.label}
                          className="bg-white border border-slate-200 rounded-md px-2 py-1.5 text-center"
                        >
                          <div className="text-sm font-bold text-slate-900 tabular-nums">
                            {item.value}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    {(parsedBackup.ignoredUnknownKeys.length > 0 ||
                      parsedBackup.invalidKnownKeys.length > 0) && (
                      <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          {parsedBackup.ignoredUnknownKeys.length > 0 &&
                            tr(
                              `${parsedBackup.ignoredUnknownKeys.length} kunci asing diabaikan demi keamanan. `,
                              `${parsedBackup.ignoredUnknownKeys.length} unrecognized keys were ignored for safety. `
                            )}
                          {parsedBackup.invalidKnownKeys.length > 0 &&
                            tr(
                              `${parsedBackup.invalidKnownKeys.length} bagian rusak dilewati.`,
                              `${parsedBackup.invalidKnownKeys.length} malformed sections were skipped.`
                            )}
                        </span>
                      </div>
                    )}

                    {/* Restore Mode */}
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <label
                        className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                          restoreMode === "replace"
                            ? "border-slate-900 bg-white"
                            : "border-slate-200 bg-white/60 hover:bg-white"
                        }`}
                      >
                        <input
                          type="radio"
                          name="restoreMode"
                          checked={restoreMode === "replace"}
                          onChange={() => setRestoreMode("replace")}
                          className="mt-0.5 accent-slate-900"
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-slate-900">
                            {tr("Ganti Workspace", "Replace Workspace")}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {tr(
                              "Timpa data lokal saat ini dengan isi persis dari file backup.",
                              "Overwrite current local data with the exact backup snapshot."
                            )}
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                          restoreMode === "merge"
                            ? "border-slate-900 bg-white"
                            : "border-slate-200 bg-white/60 hover:bg-white"
                        }`}
                      >
                        <input
                          type="radio"
                          name="restoreMode"
                          checked={restoreMode === "merge"}
                          onChange={() => setRestoreMode("merge")}
                          className="mt-0.5 accent-slate-900"
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-slate-900">
                            {tr("Gabungkan (Merge)", "Merge Data")}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {tr(
                              "Pertahankan data saat ini dan gabungkan artikel, domain, blueprint, serta riwayat dari backup.",
                              "Keep current data and merge articles, domains, blueprints, and history from the backup."
                            )}
                          </p>
                        </div>
                      </label>
                    </div>

                    <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includePrefs}
                        onChange={(e) => setIncludePrefs(e.target.checked)}
                        className="mt-0.5 rounded accent-slate-900"
                      />
                      <span>
                        {tr(
                          "Sertakan preferensi tampilan (tema, bahasa, ukuran huruf, kontras, state sidebar & kotak).",
                          "Include UI preferences (theme, language, text size, contrast, sidebar & box states)."
                        )}
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
                      <span className="text-[11px] text-slate-500">
                        {tr(
                          "Catatan: Izin cookie (GDPR) tetap per perangkat dan tidak ikut ditimpa.",
                          "Note: Cookie consent preferences stay per-device and are never overwritten."
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={handleRestore}
                        className="btn-cta-accent inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        <DatabaseBackup className="w-3.5 h-3.5" />
                        <span>
                          {restoreMode === "replace"
                            ? tr("Pulihkan Workspace", "Restore Workspace")
                            : tr("Gabungkan & Pulihkan", "Merge & Restore")}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500">
          <span>
            {tr(
              "Disarankan backup rutin sebelum membersihkan cache browser.",
              "Back up periodically before clearing browser storage."
            )}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
          >
            {tr("Tutup", "Close")}
          </button>
        </div>
      </div>
    </div>
  );
};
