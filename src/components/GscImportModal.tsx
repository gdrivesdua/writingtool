import React, { useMemo, useState } from "react";
import JSZip from "jszip";
import {
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Archive,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import type { DomainStockItem } from "../data/domainStock";
import type { GscDomainMetrics } from "../types/webmaster";
import {
  looksLikeBinaryOrZip,
  parseGscImportText,
} from "../utils/webmasterTracker";
import { useUiLanguage } from "../i18n/UiLanguageContext";

interface GscImportModalProps {
  open: boolean;
  domains: DomainStockItem[];
  defaultDomain?: string;
  onClose: () => void;
  onApplyGscMetrics: (
    entries: Array<{ domain: string; metrics: GscDomainMetrics }>
  ) => void;
}

interface ExtractedZipEntry {
  name: string;
  label: string;
  content: string;
  rowsApprox: number;
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_EXTRACTED_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per CSV/JSON
const MAX_ZIP_ENTRIES_SCANNED = 50;

const SAMPLE_GSC_CSV_ID = `domain,indexed,submitted,clicks,impressions,position,query
calculate.my.id,18,24,142,3890,14.2,kalkulator persentase online
converts.web.id,42,45,610,12400,7.8,convert pdf ke word gratis`;

const SAMPLE_GSC_CSV_EN = `domain,indexed,submitted,clicks,impressions,position,query
calculate.com,18,24,142,3890,14.2,online percentage calculator
converts.net,42,45,610,12400,7.8,free pdf to word converter`;

function hasZipSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  );
}

function hasDisallowedBinarySignature(bytes: Uint8Array): boolean {
  if (bytes.length >= 4) {
    // PDF (%PDF) or legacy Office OLE (.xls/.doc)
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    ) {
      return true;
    }
    if (
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0
    ) {
      return true;
    }
  }
  const sampleLen = Math.min(bytes.length, 1024);
  for (let i = 0; i < sampleLen; i++) {
    if (bytes[i] === 0x00) return true;
  }
  return false;
}

function zipEntryPriority(baseName: string): number {
  const lower = baseName.toLowerCase();
  if (lower === "pages.csv" || lower.includes("page") || lower.includes("halaman")) {
    return 0;
  }
  if (lower === "chart.csv" || lower.includes("date") || lower.includes("tanggal")) {
    return 1;
  }
  if (lower === "queries.csv" || lower.includes("quer") || lower.includes("kueri")) {
    return 2;
  }
  if (lower.endsWith(".json")) return 3;
  if (lower === "filters.csv" || lower.includes("filter")) return 9;
  return 4;
}

function countApproxRows(content: string, fileName: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      return Array.isArray(parsed) ? parsed.length : 1;
    } catch {
      return 0;
    }
  }
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return Math.max(0, lines.length - 1);
}

export const GscImportModal: React.FC<GscImportModalProps> = ({
  open,
  domains,
  defaultDomain,
  onClose,
  onApplyGscMetrics,
}) => {
  const { isEn, tr } = useUiLanguage();
  const [rawText, setRawText] = useState("");
  const [fallbackDomain, setFallbackDomain] = useState(defaultDomain || "");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [zipSourceName, setZipSourceName] = useState<string | null>(null);
  const [zipFiles, setZipFiles] = useState<ExtractedZipEntry[]>([]);
  const [selectedZipEntry, setSelectedZipEntry] = useState<string | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseGscImportText(rawText, domains, fallbackDomain || undefined);
  }, [domains, fallbackDomain, rawText]);

  if (!open) return null;

  const resetUploadState = () => {
    setUploadError(null);
    setUploadNotice(null);
    setZipSourceName(null);
    setZipFiles([]);
    setSelectedZipEntry(null);
  };

  const handleClose = () => {
    resetUploadState();
    setIsExtracting(false);
    onClose();
  };

  const handleSelectZipEntry = (entry: ExtractedZipEntry) => {
    setSelectedZipEntry(entry.name);
    setRawText(entry.content);
    setUploadError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    resetUploadState();
    setIsExtracting(true);

    try {
      const lowerName = file.name.toLowerCase();

      if (file.size > MAX_UPLOAD_BYTES) {
        setUploadError(
          tr(
            "Ukuran file terlalu besar (maksimal 15 MB). Gunakan ekspor CSV/JSON/ZIP langsung dari Google Search Console.",
            "File is too large (maximum 15 MB). Use a direct CSV/JSON/ZIP export from Google Search Console."
          )
        );
        return;
      }

      if (/\.(xlsx|xls|xlsm|ods)$/.test(lowerName)) {
        setUploadError(
          tr(
            "File spreadsheet Excel (.xlsx/.xls) belum didukung. Ekspor ulang sebagai CSV atau ZIP dari Google Search Console.",
            "Excel spreadsheet files (.xlsx/.xls) are not supported yet. Re-export as CSV or ZIP from Google Search Console."
          )
        );
        return;
      }

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const isZip = lowerName.endsWith(".zip") || hasZipSignature(bytes);

      if (isZip) {
        let zip: JSZip;
        try {
          zip = await JSZip.loadAsync(buffer);
        } catch {
          setUploadError(
            tr(
              "File ZIP rusak, tidak valid, atau terkunci kata sandi.",
              "The ZIP file is corrupted, invalid, or password-protected."
            )
          );
          return;
        }

        const allPaths = Object.keys(zip.files);
        const isOfficePackage = allPaths.some((p) => {
          const lp = p.toLowerCase();
          return (
            lp === "[content_types].xml" ||
            lp.startsWith("xl/") ||
            lp.startsWith("word/") ||
            lp.startsWith("ppt/")
          );
        });
        if (isOfficePackage) {
          setUploadError(
            tr(
              "Arsip ini adalah dokumen Office (.xlsx/.docx), bukan ekspor Google Search Console. Ekspor ulang sebagai CSV atau ZIP dari GSC.",
              "This archive is an Office document (.xlsx/.docx), not a Google Search Console export. Re-export as CSV or ZIP from GSC."
            )
          );
          return;
        }

        const decoder = new TextDecoder("utf-8");
        const candidates: ExtractedZipEntry[] = [];
        let scanned = 0;
        let skippedOversized = 0;

        for (const path of allPaths) {
          if (scanned >= MAX_ZIP_ENTRIES_SCANNED) break;
          scanned++;
          const obj = zip.files[path];
          if (obj.dir) continue;
          const normalized = path.replace(/\\/g, "/");
          if (
            normalized.startsWith("__MACOSX/") ||
            normalized.includes("/__MACOSX/")
          ) {
            continue;
          }
          const baseName = normalized.split("/").pop() || normalized;
          if (!/\.(csv|json|txt)$/i.test(baseName)) continue;

          const entryBytes = await obj.async("uint8array");
          if (entryBytes.byteLength > MAX_EXTRACTED_FILE_BYTES) {
            skippedOversized++;
            continue;
          }
          const content = decoder.decode(entryBytes).replace(/^\uFEFF/, "");
          if (looksLikeBinaryOrZip(content)) continue;

          candidates.push({
            name: normalized,
            label: baseName,
            content,
            rowsApprox: countApproxRows(content, baseName),
          });
        }

        if (candidates.length === 0) {
          setUploadError(
            skippedOversized > 0
              ? tr(
                  "File CSV/JSON di dalam ZIP melebihi batas 5 MB per file.",
                  "CSV/JSON files inside the ZIP exceed the 5 MB per-file limit."
                )
              : tr(
                  "Tidak ditemukan file .csv, .json, atau .txt yang valid di dalam arsip ZIP.",
                  "No valid .csv, .json, or .txt files were found inside the ZIP archive."
                )
          );
          return;
        }

        candidates.sort((a, b) => {
          const prioDiff = zipEntryPriority(a.label) - zipEntryPriority(b.label);
          if (prioDiff !== 0) return prioDiff;
          return a.label.localeCompare(b.label);
        });

        setZipSourceName(file.name);
        setZipFiles(candidates);
        setSelectedZipEntry(candidates[0].name);
        setRawText(candidates[0].content);

        if (skippedOversized > 0) {
          setUploadNotice(
            tr(
              `${skippedOversized} file di dalam ZIP dilewati karena melebihi 5 MB.`,
              `${skippedOversized} file(s) inside the ZIP were skipped for exceeding 5 MB.`
            )
          );
        }
        return;
      }

      if (hasDisallowedBinarySignature(bytes)) {
        setUploadError(
          tr(
            "File biner terdeteksi dan tidak dapat dibaca sebagai CSV/JSON. Unggah file .csv, .json, atau .zip resmi dari Google Search Console.",
            "Binary file detected and cannot be read as CSV/JSON. Upload an official .csv, .json, or .zip export from Google Search Console."
          )
        );
        return;
      }

      const decoded = new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
      if (looksLikeBinaryOrZip(decoded)) {
        setUploadError(
          tr(
            "Isi file tampak seperti data biner/ZIP yang diubah ekstensinya. Unggah file .zip asli atau ekstrak ke .csv/.json.",
            "File contents look like binary/ZIP data with a renamed extension. Upload the original .zip or extract it to .csv/.json."
          )
        );
        return;
      }

      setRawText(decoded);
    } catch {
      setUploadError(
        tr(
          "Gagal membaca file yang dipilih. Coba unggah ulang atau tempel isi CSV/JSON secara manual.",
          "Failed to read the selected file. Try uploading again or paste the CSV/JSON content manually."
        )
      );
    } finally {
      setIsExtracting(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview || preview.matched.length === 0) return;
    onApplyGscMetrics(preview.matched);
    setRawText("");
    resetUploadState();
    onClose();
  };

  const localizeError = (errMsg: string) => {
    if (!isEn) return errMsg;
    if (errMsg.includes("kosong")) return "GSC CSV/JSON input is empty.";
    if (errMsg.includes("ZIP/biner")) {
      return "ZIP/binary content detected. Upload the official GSC .zip file via Choose file, or extract it to .csv/.json first.";
    }
    if (errMsg.includes("JSON")) {
      return "Invalid GSC JSON format. Check quotes and brackets.";
    }
    if (errMsg.includes("header")) {
      return "GSC CSV requires at least 1 header row and 1 data row.";
    }
    return errMsg;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {tr(
                "Impor Metrik Google Search Console (CSV / JSON / ZIP)",
                "Import Google Search Console Metrics (CSV / JSON / ZIP)"
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                "Mendukung file .zip ekspor langsung dari GSC (diekstrak otomatis di browser), CSV, atau JSON.",
                "Supports direct GSC .zip exports (auto-extracted in your browser), CSV, or JSON."
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={tr("Tutup modal impor GSC", "Close GSC import modal")}
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {tr(
                  "Domain Default (Opsional — untuk Chart/Queries CSV)",
                  "Default Domain (Optional — for Chart/Queries CSV)"
                )}
              </label>
              <select
                value={fallbackDomain}
                onChange={(e) => setFallbackDomain(e.target.value)}
                className="w-full px-2.5 py-2 font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">
                  {tr(
                    "Deteksi otomatis dari kolom URL / domain",
                    "Auto-detect from URL / domain column"
                  )}
                </option>
                {domains.map((d) => (
                  <option key={d.id} value={d.domain}>
                    {d.domain}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {tr(
                  "Unggah File CSV / JSON / ZIP dari GSC",
                  "Upload CSV / JSON / ZIP File from GSC"
                )}
              </label>
              <label className="flex items-center justify-center gap-2 px-3 py-2 bg-slate-50 border border-dashed border-slate-300 hover:border-emerald-500 rounded-md cursor-pointer text-slate-700">
                {isExtracting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                    <span>{tr("Mengekstrak arsip...", "Extracting archive...")}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        "Pilih file (.csv / .json / .zip)",
                        "Choose file (.csv / .json / .zip)"
                      )}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".csv,.json,.txt,.zip,application/zip,application/x-zip-compressed"
                  onChange={handleFileChange}
                  disabled={isExtracting}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {uploadError && (
            <div className="px-3 py-2.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2 text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="font-medium">{uploadError}</span>
            </div>
          )}

          {uploadNotice && (
            <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2 text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadNotice}</span>
            </div>
          )}

          {zipFiles.length > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-medium text-emerald-900 min-w-0">
                  <Archive className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                  <span className="truncate font-mono">{zipSourceName}</span>
                  <span className="text-emerald-700 font-normal shrink-0">
                    ({tr(
                      `${zipFiles.length} file CSV/JSON diekstrak`,
                      `${zipFiles.length} CSV/JSON extracted`
                    )})
                  </span>
                </p>
                <button
                  type="button"
                  onClick={resetUploadState}
                  aria-label={tr("Tutup daftar file ZIP", "Dismiss ZIP file list")}
                  className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {zipFiles.map((entry) => {
                  const active = entry.name === selectedZipEntry;
                  return (
                    <button
                      key={entry.name}
                      type="button"
                      onClick={() => handleSelectZipEntry(entry)}
                      title={entry.name}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors ${
                        active
                          ? "bg-emerald-600 text-white border-emerald-600 font-semibold"
                          : "bg-white text-slate-700 border-emerald-200 hover:border-emerald-500"
                      }`}
                    >
                      {entry.label}{" "}
                      <span className={active ? "text-emerald-100" : "text-slate-500"}>
                        ({entry.rowsApprox})
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-emerald-800">
                {tr(
                  "Disarankan pilih Pages.csv untuk deteksi domain & jumlah halaman otomatis. Untuk Chart.csv atau Queries.csv, pilih Domain Default di atas.",
                  "Pages.csv is recommended for auto domain detection & page counts. For Chart.csv or Queries.csv, select a Default Domain above."
                )}
              </p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="font-medium text-slate-700">
                {tr(
                  "Tempel CSV atau JSON Metrik GSC",
                  "Paste GSC Metrics CSV or JSON"
                )}
              </label>
              <button
                type="button"
                onClick={() => {
                  resetUploadState();
                  setRawText(isEn ? SAMPLE_GSC_CSV_EN : SAMPLE_GSC_CSV_ID);
                }}
                className="text-emerald-700 hover:underline font-medium"
              >
                {tr("Muat Contoh Format CSV", "Load Sample CSV Format")}
              </button>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => {
                setUploadError(null);
                setRawText(e.target.value);
              }}
              placeholder={tr(
                `Contoh CSV:\ndomain,indexed,submitted,clicks,impressions,position,query\ncalculate.my.id,18,24,142,3890,14.2,kalkulator online\n\nAtau ekspor Top Pages / JSON: [{"domain":"calculate.my.id","indexed":18,"submitted":24}]`,
                `CSV Example:\ndomain,indexed,submitted,clicks,impressions,position,query\ncalculate.com,18,24,142,3890,14.2,online calculator\n\nOr Top Pages / JSON export: [{"domain":"calculate.com","indexed":18,"submitted":24}]`
              )}
              className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          {/* Live Parse Preview */}
          {preview && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              {preview.error ? (
                <p className="text-red-700 flex items-start gap-1.5 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{localizeError(preview.error)}</span>
                </p>
              ) : (
                <>
                  {preview.needsFallbackDomain && (
                    <p className="px-2.5 py-2 bg-amber-50 border border-amber-200 rounded text-amber-800 flex items-start gap-1.5 text-[11px]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        {tr(
                          "CSV ini tidak memiliki kolom URL/domain (mis. Chart.csv atau Queries.csv). Pilih Domain Default di atas agar semua baris bisa dicocokkan.",
                          "This CSV has no URL/domain column (e.g., Chart.csv or Queries.csv). Select a Default Domain above so rows can match your inventory."
                        )}
                      </span>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      {tr(
                        `Terdeteksi ${preview.matched.length} domain cocok di stok`,
                        `Detected ${preview.matched.length} matching domains in stock`
                      )}
                    </p>
                    {preview.ignoredRows > 0 && (
                      <span className="text-slate-500">
                        {tr(
                          `${preview.ignoredRows} baris tidak cocok dengan inventaris diabaikan`,
                          `${preview.ignoredRows} unmatched rows ignored`
                        )}
                      </span>
                    )}
                  </div>

                  {preview.matched.length > 0 && (
                    <div className="max-h-36 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded bg-white">
                      {preview.matched.map(({ domain, metrics }) => (
                        <div
                          key={domain}
                          className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums"
                        >
                          <span className="font-mono font-semibold text-slate-900">
                            {domain}
                          </span>
                          <span className="text-slate-600 font-mono">
                            {tr("Indeks:", "Indexed:")}{" "}
                            {metrics.gscIndexedCount ?? "-"} /{" "}
                            {metrics.gscSubmittedCount ?? "-"} ·{" "}
                            {tr("Klik:", "Clicks:")} {metrics.clicks28d ?? "-"} ·{" "}
                            {tr("Imp:", "Imp:")} {metrics.impressions28d ?? "-"}{" "}
                            · {tr("Pos:", "Pos:")} {metrics.avgPosition ?? "-"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 font-medium text-slate-600 hover:text-slate-900"
            >
              {tr("Batal", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={!preview || preview.matched.length === 0}
              className="px-4 py-1.5 font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              {tr(
                `Terapkan ${preview?.matched.length ?? 0} Metrik GSC`,
                `Apply ${preview?.matched.length ?? 0} GSC Metrics`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
