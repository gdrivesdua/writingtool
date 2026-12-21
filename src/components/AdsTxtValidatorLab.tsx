import React, { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  FileCheck2,
  Layers,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

type LineStatus = "valid" | "warning" | "error" | "duplicate" | "comment" | "empty";

interface ParsedAdsTxtLine {
  lineNumber: number;
  sourceLabel: "primary" | "secondary";
  raw: string;
  normalized: string;
  status: LineStatus;
  messages: string[];
  domain?: string;
  accountId?: string;
  relationship?: string;
  certId?: string;
}

const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

function analyzeAdsTxt(
  inputs: Array<{ label: "primary" | "secondary"; text: string }>,
  keepComments: boolean,
  isEn: boolean
) {
  const seenExact = new Set<string>();
  const seenDomainAccount = new Map<string, { relationship: string; lineNumber: number }>();
  const rows: ParsedAdsTxtLine[] = [];
  const cleanLines: string[] = [];

  let validCount = 0;
  let warningCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let addedFromSecondary = 0;
  const adsenseTracker: { status: "missing" | "direct" | "reseller" | "invalid" } = {
    status: "missing",
  };

  for (const input of inputs) {
    if (!input.text) continue;
    const rawLines = input.text.split(/\r?\n/);
    rawLines.forEach((rawLine, idx) => {
      const lineNumber = idx + 1;
      const trimmed = rawLine.trim();

      if (!trimmed) {
        rows.push({
          lineNumber,
          sourceLabel: input.label,
          raw: rawLine,
          normalized: "",
          status: "empty",
          messages: [],
        });
        return;
      }

      if (trimmed.startsWith("#")) {
        if (keepComments) cleanLines.push(trimmed);
        rows.push({
          lineNumber,
          sourceLabel: input.label,
          raw: rawLine,
          normalized: trimmed,
          status: "comment",
          messages: [isEn ? "Comment line preserved." : "Baris komentar dipertahankan."],
        });
        return;
      }

      // Check variable declarations allowed by ads.txt spec (e.g. CONTACT=, SUBDOMAIN=, OWNERDOMAIN=)
      if (/^(CONTACT|SUBDOMAIN|OWNERDOMAIN|MANAGERDOMAIN|INVENTORYPARTNERDOMAIN)\s*=/i.test(trimmed)) {
        const normKey = `var:${trimmed.toLowerCase().replace(/\s+/g, "")}`;
        if (seenExact.has(normKey)) {
          duplicateCount += 1;
          rows.push({
            lineNumber,
            sourceLabel: input.label,
            raw: rawLine,
            normalized: trimmed,
            status: "duplicate",
            messages: [
              isEn ? "Duplicate directive line removed." : "Baris direktif duplikat dihapus.",
            ],
          });
          return;
        }
        seenExact.add(normKey);
        validCount += 1;
        cleanLines.push(trimmed);
        if (input.label === "secondary") addedFromSecondary += 1;
        rows.push({
          lineNumber,
          sourceLabel: input.label,
          raw: rawLine,
          normalized: trimmed,
          status: "valid",
          messages: [isEn ? "Valid IAB variable directive." : "Direktif variabel IAB valid."],
        });
        return;
      }

      // Strip inline comment after '#'
      const hashIdx = trimmed.indexOf("#");
      const dataPart = hashIdx >= 0 ? trimmed.slice(0, hashIdx).trim() : trimmed;
      const inlineComment = hashIdx >= 0 ? trimmed.slice(hashIdx).trim() : "";

      const parts = dataPart.split(",").map((p) => p.trim());
      const messages: string[] = [];
      let hasError = false;
      let hasWarning = false;

      if (parts.length < 3 || parts.length > 4) {
        hasError = true;
        messages.push(
          isEn
            ? `Expected 3–4 comma-separated columns, found ${parts.length}.`
            : `Harus 3–4 kolom dipisah koma, ditemukan ${parts.length}.`
        );
      }

      const [domain = "", accountId = "", relationship = "", certId = ""] = parts;
      const domainLower = domain.toLowerCase();
      const relUpper = relationship.toUpperCase();

      if (parts.length >= 3) {
        if (!domain || !DOMAIN_REGEX.test(domainLower)) {
          hasError = true;
          messages.push(
            isEn
              ? `Invalid advertising system domain: "${domain || "(empty)"}".`
              : `Domain sistem iklan tidak valid: "${domain || "(kosong)"}".`
          );
        }

        if (!accountId || /\s/.test(accountId)) {
          hasError = true;
          messages.push(
            isEn
              ? "Publisher account ID is empty or contains whitespace."
              : "ID akun publisher kosong atau mengandung spasi."
          );
        }

        if (relUpper !== "DIRECT" && relUpper !== "RESELLER") {
          hasError = true;
          messages.push(
            isEn
              ? `Relationship must be DIRECT or RESELLER (got "${relationship}").`
              : `Relasi harus DIRECT atau RESELLER (ditemukan "${relationship}").`
          );
        } else if (relationship !== relUpper) {
          hasWarning = true;
          messages.push(
            isEn
              ? "Relationship normalized to uppercase per IAB standard."
              : "Relasi dirapikan ke huruf kapital sesuai standar IAB."
          );
        }

        if (parts.length === 4) {
          if (!certId) {
            hasWarning = true;
            messages.push(
              isEn
                ? "Trailing comma with empty TAG ID."
                : "Ada koma ekstra dengan TAG ID kosong."
            );
          } else if (!/^[a-z0-9]+$/i.test(certId)) {
            hasWarning = true;
            messages.push(
              isEn
                ? "TAG certification ID usually contains only alphanumeric hex characters."
                : "TAG certification ID umumnya hanya berisi huruf/angka tanpa simbol."
            );
          }
        }
      }

      // Track Google AdSense line status
      if (domainLower === "google.com" && /^pub-\d{10,20}$/i.test(accountId)) {
        if (hasError) adsenseTracker.status = "invalid";
        else if (relUpper === "DIRECT") adsenseTracker.status = "direct";
        else if (relUpper === "RESELLER" && adsenseTracker.status === "missing") {
          adsenseTracker.status = "reseller";
        }
      }

      const normalizedCore =
        parts.length >= 3
          ? [domainLower, accountId, relUpper, certId ? certId.toLowerCase() : ""]
              .filter((_, i) => i < 3 || Boolean(certId))
              .join(", ")
          : dataPart;

      const dedupeKey = `row:${domainLower}|${accountId.toLowerCase()}|${relUpper}|${certId.toLowerCase()}`;

      if (!hasError && seenExact.has(dedupeKey)) {
        duplicateCount += 1;
        rows.push({
          lineNumber,
          sourceLabel: input.label,
          raw: rawLine,
          normalized: normalizedCore,
          status: "duplicate",
          messages: [
            isEn
              ? "Duplicate entry removed via Set()."
              : "Baris duplikat dihapus otomatis via Set().",
          ],
          domain: domainLower,
          accountId,
          relationship: relUpper,
          certId: certId || undefined,
        });
        return;
      }

      if (!hasError) {
        seenExact.add(dedupeKey);
        const daKey = `${domainLower}|${accountId.toLowerCase()}`;
        const existing = seenDomainAccount.get(daKey);
        if (existing && existing.relationship !== relUpper) {
          hasWarning = true;
          messages.push(
            isEn
              ? `Same account also declared as ${existing.relationship} (line ${existing.lineNumber}).`
              : `Akun yang sama juga tertulis sebagai ${existing.relationship} (baris ${existing.lineNumber}).`
          );
        } else if (!existing) {
          seenDomainAccount.set(daKey, { relationship: relUpper, lineNumber });
        }
      }

      let status: LineStatus = "valid";
      if (hasError) {
        status = "error";
        errorCount += 1;
      } else if (hasWarning) {
        status = "warning";
        warningCount += 1;
        cleanLines.push(
          inlineComment && keepComments
            ? `${normalizedCore} ${inlineComment}`
            : normalizedCore
        );
        if (input.label === "secondary") addedFromSecondary += 1;
      } else {
        validCount += 1;
        cleanLines.push(
          inlineComment && keepComments
            ? `${normalizedCore} ${inlineComment}`
            : normalizedCore
        );
        if (input.label === "secondary") addedFromSecondary += 1;
        messages.push(isEn ? "Valid IAB ads.txt entry." : "Entri ads.txt IAB valid.");
      }

      rows.push({
        lineNumber,
        sourceLabel: input.label,
        raw: rawLine,
        normalized: normalizedCore,
        status,
        messages,
        domain: domainLower || undefined,
        accountId: accountId || undefined,
        relationship: relUpper || undefined,
        certId: certId || undefined,
      });
    });
  }

  return {
    rows: rows.filter((r) => r.status !== "empty"),
    cleanText: cleanLines.join("\n"),
    stats: {
      totalData: validCount + warningCount + errorCount + duplicateCount,
      validCount,
      warningCount,
      errorCount,
      duplicateCount,
      addedFromSecondary,
      adsenseStatus: adsenseTracker.status,
    },
  };
}

const SAMPLE_PRIMARY = `# Example Publisher ads.txt
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
rubiconproject.com, 12345, reseller, 0bfd66d529a55807
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
invalid-line-without-commas
openx.com, 987654, PARTNER, 6a698e2ec38604c6`;

const SAMPLE_SECONDARY = `pubmatic.com, 54321, DIRECT, 5d62403b186f2ace
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0`;

export const AdsTxtValidatorLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [mode, setMode] = useState<"validate" | "merge">("validate");
  const [primaryText, setPrimaryText] = useState("");
  const [secondaryText, setSecondaryText] = useState("");
  const [keepComments, setKeepComments] = useState(true);
  const [filter, setFilter] = useState<"all" | "valid" | "warning" | "error" | "duplicate">("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const report = useMemo(() => {
    const inputs: Array<{ label: "primary" | "secondary"; text: string }> =
      mode === "merge"
        ? [
            { label: "primary", text: primaryText },
            { label: "secondary", text: secondaryText },
          ]
        : [{ label: "primary", text: primaryText }];
    return analyzeAdsTxt(inputs, keepComments, isEn);
  }, [mode, primaryText, secondaryText, keepComments, isEn]);

  const filteredRows = useMemo(() => {
    if (filter === "all") return report.rows;
    return report.rows.filter((r) => r.status === filter);
  }, [report.rows, filter]);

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

  const handlePaste = async (target: "primary" | "secondary") => {
    setNotice(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) return;
      if (target === "primary") setPrimaryText(clip);
      else setSecondaryText(clip);
    } catch {
      setNotice(
        tr(
          "Akses clipboard diblokir. Tempel langsung dengan Ctrl+V.",
          "Clipboard access blocked. Paste directly using Ctrl+V."
        )
      );
    }
  };

  const handleDownload = () => {
    if (!report.cleanText) return;
    const blob = new Blob([report.cleanText + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ads.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a programmatic advertising & AdSense compliance specialist. Audit my ads.txt summary below and advise how to keep it clean and authorized.

Stats:
- Valid entries: ${report.stats.validCount}
- Warnings: ${report.stats.warningCount}
- Errors: ${report.stats.errorCount}
- Duplicates removed: ${report.stats.duplicateCount}
- Google AdSense status: ${report.stats.adsenseStatus}

Cleaned ads.txt preview:
${report.cleanText.slice(0, 1800) || "(empty)"}

Please provide:
1. Quick compliance check for Google AdSense ("Earnings at risk" fix).
2. Advice on pruning unnecessary RESELLER lines vs keeping DIRECT SSPs.
3. Hosting checklist for /ads.txt (UTF-8, HTTP 200, root domain vs subdomain).`;
    }
    return `Bertindaklah sebagai spesialis programmatic ads & kepatuhan AdSense. Audit ringkasan file ads.txt saya di bawah dan berikan saran agar tetap bersih & aman.

Statistik:
- Baris valid: ${report.stats.validCount}
- Peringatan: ${report.stats.warningCount}
- Error: ${report.stats.errorCount}
- Duplikat dihapus: ${report.stats.duplicateCount}
- Status Google AdSense: ${report.stats.adsenseStatus}

Pratinjau ads.txt bersih:
${report.cleanText.slice(0, 1800) || "(kosong)"}

Mohon berikan:
1. Cek kepatuhan Google AdSense (cara mengatasi peringatan "Earnings at risk").
2. Saran memangkas baris RESELLER yang tidak perlu dibanding DIRECT SSP.
3. Checklist pemasangan /ads.txt (UTF-8, status HTTP 200, root domain vs subdomain).`;
  }, [report, isEn]);

  const statusBadge = (status: LineStatus) => {
    switch (status) {
      case "valid":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-semibold">
            <CheckCircle2 className="w-3 h-3" /> Valid
          </span>
        );
      case "warning":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold">
            <AlertTriangle className="w-3 h-3" /> {tr("Peringatan", "Warn")}
          </span>
        );
      case "error":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-800 text-[10px] font-semibold">
            <XCircle className="w-3 h-3" /> Error
          </span>
        );
      case "duplicate":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
            <Layers className="w-3 h-3" /> {tr("Duplikat", "Duplicate")}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
            # Comment
          </span>
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("Ads.txt Validator & Merger", "Ads.txt Validator & Merger")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Validasi format 3–4 kolom standar IAB per baris, deteksi baris AdSense, gabungkan beberapa file, dan hapus duplikat otomatis menggunakan Set().",
              "Validate 3–4 column IAB formatting line by line, verify your AdSense entry, merge lists, and deduplicate automatically via Set()."
            )}
          </p>
        </div>

        <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode("validate")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === "validate"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("Validator", "Validator")}
          </button>
          <button
            type="button"
            onClick={() => setMode("merge")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === "merge"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tr("Gabung & Deduplikasi", "Merge & Deduplicate")}
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {/* Inputs */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={keepComments}
              onChange={(e) => setKeepComments(e.target.checked)}
              className="rounded accent-emerald-700"
            />
            <span>
              {tr("Pertahankan baris komentar (#)", "Keep comment lines (#)")}
            </span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPrimaryText(SAMPLE_PRIMARY);
                if (mode === "merge") setSecondaryText(SAMPLE_SECONDARY);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>{tr("Contoh", "Sample")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPrimaryText("");
                setSecondaryText("");
                setFilter("all");
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr("Bersihkan", "Clear")}</span>
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-4 ${mode === "merge" ? "lg:grid-cols-2" : ""}`}>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                {mode === "merge"
                  ? tr("ads.txt Utama (Lama)", "Primary ads.txt (Existing)")
                  : tr("Tempel Isi File ads.txt", "Paste ads.txt Content")}
              </span>
              <button
                type="button"
                onClick={() => void handlePaste("primary")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-600 cursor-pointer"
              >
                <ClipboardPaste className="w-3 h-3" />
                <span>{tr("Tempel", "Paste")}</span>
              </button>
            </div>
            <textarea
              rows={7}
              value={primaryText}
              onChange={(e) => setPrimaryText(e.target.value)}
              placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
            />
          </div>

          {mode === "merge" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  {tr("Baris Baru untuk Digabung", "New Snippet to Merge")}
                </span>
                <button
                  type="button"
                  onClick={() => void handlePaste("secondary")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-600 cursor-pointer"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>{tr("Tempel", "Paste")}</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={secondaryText}
                onChange={(e) => setSecondaryText(e.target.value)}
                placeholder="pubmatic.com, 123456, DIRECT, 5d62403b186f2ace"
                className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
              />
            </div>
          )}
        </div>
      </section>

      {/* Summary KPIs */}
      {report.stats.totalData > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {tr("Valid", "Valid")}
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-0.5">
                {report.stats.validCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {tr("Peringatan", "Warnings")}
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-0.5">
                {report.stats.warningCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {tr("Error Format", "Errors")}
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-0.5">
                {report.stats.errorCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {tr("Duplikat Dihapus", "Duplicates")}
              </div>
              <div className="text-2xl font-bold text-slate-700 mt-0.5">
                {report.stats.duplicateCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Google AdSense
              </div>
              <div className="text-xs font-bold mt-1.5">
                {report.stats.adsenseStatus === "direct" ? (
                  <span className="text-emerald-700">
                    {tr("DIRECT Terdeteksi", "DIRECT Detected")}
                  </span>
                ) : report.stats.adsenseStatus === "reseller" ? (
                  <span className="text-amber-700">
                    {tr("Hanya RESELLER", "RESELLER Only")}
                  </span>
                ) : report.stats.adsenseStatus === "invalid" ? (
                  <span className="text-rose-700">
                    {tr("Format Salah", "Invalid Format")}
                  </span>
                ) : (
                  <span className="text-slate-500">
                    {tr("Tidak Ditemukan", "Not Found")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {mode === "merge" && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-900">
              {tr(
                `Berhasil menggabungkan ${report.stats.addedFromSecondary} baris unik baru dari input kedua (${report.stats.duplicateCount} total duplikat disingkirkan).`,
                `Merged ${report.stats.addedFromSecondary} unique new line(s) from the second snippet (${report.stats.duplicateCount} total duplicates removed).`
              )}
            </div>
          )}

          {/* Clean output */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-700" />
                {tr("Output ads.txt Bersih (Bebas Duplikat & Error)", "Cleaned ads.txt Output")}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!report.cleanText}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr("Unduh ads.txt", "Download ads.txt")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(report.cleanText, "clean-ads")}
                  disabled={!report.cleanText}
                  className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 cursor-pointer"
                >
                  {copiedKey === "clean-ads" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{tr("Tersalin!", "Copied!")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{tr("Salin Hasil", "Copy Output")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs font-mono text-slate-800 overflow-x-auto max-h-60 overflow-y-auto leading-relaxed">
              {report.cleanText || tr("(Belum ada baris valid)", "(No valid lines yet)")}
            </pre>
          </section>

          {/* Line-by-line report */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr("Audit Baris demi Baris", "Line-by-Line Audit")}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: tr("Semua", "All") },
                    { id: "valid", label: tr("Valid", "Valid") },
                    { id: "warning", label: tr("Peringatan", "Warn") },
                    { id: "error", label: "Error" },
                    { id: "duplicate", label: tr("Duplikat", "Duplicate") },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer border ${
                      filter === f.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2 px-3 w-16">#</th>
                    <th className="py-2 px-3 w-28">Status</th>
                    <th className="py-2 px-3">{tr("Baris Asli", "Raw Line")}</th>
                    <th className="py-2 px-3">{tr("Catatan", "Notes")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        {tr("Tidak ada baris pada filter ini.", "No lines match this filter.")}
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, idx) => (
                      <tr key={`${row.sourceLabel}-${row.lineNumber}-${idx}`}>
                        <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                          {mode === "merge"
                            ? `${row.sourceLabel === "primary" ? "A" : "B"}:${row.lineNumber}`
                            : row.lineNumber}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {statusBadge(row.status)}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-800 break-all">
                          {row.raw}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-slate-600">
                          {row.messages.join(" ")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("Ads.txt Validator & Merger", "Ads.txt Validator & Merger")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
