import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import {
  evaluateRobotsTxt,
  validateSitemapXml,
} from "../utils/robotsSitemap";

const SAMPLE_ROBOTS = `User-agent: *
Disallow: /wp-admin/
Allow: /wp-admin/admin-ajax.php
Disallow: /*?s=
Disallow: /*.pdf$

User-agent: Googlebot-Image
Allow: /wp-content/uploads/

Sitemap: https://figxo.com/sitemap.xml`;

const SAMPLE_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://figxo.com/</loc>
    <lastmod>2026-12-20</lastmod>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://figxo.com/word-counter</loc>
    <lastmod>2026-12-20</lastmod>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://figxo.com/word-counter</loc>
    <lastmod>20-12-2026</lastmod>
    <priority>0.8</priority>
  </url>
</urlset>`;

const USER_AGENT_OPTIONS = [
  "Googlebot",
  "Googlebot-Image",
  "Bingbot",
  "*",
];

export const RobotsSitemapTesterLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [tab, setTab] = useState<"robots" | "sitemap">("robots");

  // Robots state
  const [robotsTxt, setRobotsTxt] = useState("");
  const [targetUrl, setTargetUrl] = useState("/wp-admin/");
  const [userAgent, setUserAgent] = useState("Googlebot");

  // Sitemap state
  const [sitemapXml, setSitemapXml] = useState("");
  const [sitemapSearch, setSitemapSearch] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const robotsResult = useMemo(
    () => evaluateRobotsTxt(robotsTxt, targetUrl, userAgent),
    [robotsTxt, targetUrl, userAgent]
  );

  const sitemapResult = useMemo(
    () => validateSitemapXml(sitemapXml),
    [sitemapXml]
  );

  const filteredSitemapEntries = useMemo(() => {
    const q = sitemapSearch.trim().toLowerCase();
    if (!q) return sitemapResult.entries;
    return sitemapResult.entries.filter(
      (entry) =>
        entry.loc.toLowerCase().includes(q) ||
        entry.lastmod.toLowerCase().includes(q)
    );
  }, [sitemapResult.entries, sitemapSearch]);

  const handleXmlUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadError(
        tr("Ukuran file XML melebihi batas 10 MB.", "XML file exceeds 10 MB limit.")
      );
      return;
    }
    try {
      const content = await file.text();
      setSitemapXml(content);
    } catch {
      setUploadError(
        tr("Gagal membaca file XML lokal.", "Failed to read local XML file.")
      );
    }
    e.target.value = "";
  };

  const buildAiPrompt = useCallback(() => {
    if (tab === "robots") {
      const statusText = robotsResult.allowed ? "ALLOWED" : "BLOCKED";
      const ruleText = robotsResult.matchedRule
        ? `Line ${robotsResult.matchedRule.lineNumber}: ${robotsResult.matchedRule.rawLine}`
        : "No matching rule (default allow)";
      if (isEn) {
        return `Act as a technical SEO crawlability engineer. Audit my robots.txt test result below and flag accidental indexing blocks or crawl-budget waste.

User-Agent: ${userAgent}
Target URL: ${targetUrl}
Result: ${statusText} (${ruleText})

robots.txt:
${robotsTxt.slice(0, 1500) || "(empty)"}

Please provide:
1. Whether CSS/JS assets, important landing pages, or sitemaps are accidentally blocked.
2. Cleaner wildcard (*) or end-anchor ($) rules if applicable.
3. Reminders about robots.txt vs meta robots noindex.`;
      }
      return `Bertindaklah sebagai engineer SEO teknis spesialis crawlability. Audit hasil uji robots.txt saya di bawah untuk mendeteksi pemblokiran halaman penting atau pemborosan crawl budget.

User-Agent: ${userAgent}
URL Target: ${targetUrl}
Hasil: ${statusText} (${ruleText})

robots.txt:
${robotsTxt.slice(0, 1500) || "(kosong)"}

Mohon berikan:
1. Cek apakah file CSS/JS, halaman penting, atau sitemap tidak sengaja terblokir.
2. Penyederhanaan aturan wildcard (*) atau akhir string ($) bila memungkinkan.
3. Pengingat perbedaan fungsi robots.txt dibanding tag meta robots noindex.`;
    }

    if (isEn) {
      return `Act as a technical SEO specialist. Audit my sitemap.xml validation summary below.

XML Valid: ${sitemapResult.isValidXml}
Root type: ${sitemapResult.kind}
Total URLs: ${sitemapResult.totalCount}
Duplicates: ${sitemapResult.duplicateCount}
Invalid lastmod: ${sitemapResult.invalidLastmodCount}
Invalid URLs: ${sitemapResult.invalidUrlCount}

Please give a short action plan to fix these sitemap issues and ensure fast Google Search Console indexing.`;
    }
    return `Bertindaklah sebagai spesialis SEO teknis. Audit ringkasan validasi sitemap.xml saya di bawah ini.

XML Valid: ${sitemapResult.isValidXml}
Tipe root: ${sitemapResult.kind}
Total URL: ${sitemapResult.totalCount}
Duplikat: ${sitemapResult.duplicateCount}
Format lastmod salah: ${sitemapResult.invalidLastmodCount}
URL tidak valid: ${sitemapResult.invalidUrlCount}

Mohon berikan langkah perbaikan singkat agar sitemap bersih dan cepat diindeks Google Search Console.`;
  }, [tab, robotsResult, userAgent, targetUrl, robotsTxt, sitemapResult, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("Robots.txt & Sitemap XML Validator", "Robots.txt & Sitemap XML Validator")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Uji aturan Allow/Disallow (termasuk * dan $) sesuai standar RFC 9309 serta validasi sintaks, duplikat, dan tanggal <lastmod> sitemap.xml.",
              "Test Allow/Disallow rules (with * and $) per RFC 9309 and validate sitemap.xml syntax, duplicates, and <lastmod> dates locally."
            )}
          </p>
        </div>

        <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setTab("robots")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              tab === "robots"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Robots.txt Tester
          </button>
          <button
            type="button"
            onClick={() => setTab("sitemap")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              tab === "sitemap"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sitemap XML
          </button>
        </div>
      </div>

      {tab === "robots" ? (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                <ShieldCheck className="w-3.5 h-3.5" />
                {tr("100% Privat – Diproses lokal di browser", "100% Private – Runs locally")}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRobotsTxt(SAMPLE_ROBOTS)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{tr("Contoh", "Sample")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRobotsTxt("")}
                  disabled={!robotsTxt}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr("Bersihkan", "Clear")}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr("URL atau Path Target yang Diuji", "Target URL or Path to Test")}
                </label>
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://domain.com/wp-admin/ atau /kategori/artikel"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  User-Agent
                </label>
                <select
                  value={userAgent}
                  onChange={(e) => setUserAgent(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  {USER_AGENT_OPTIONS.map((ua) => (
                    <option key={ua} value={ua}>
                      {ua}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {tr("Isi File robots.txt", "robots.txt Content")}
              </label>
              <textarea
                rows={8}
                value={robotsTxt}
                onChange={(e) => setRobotsTxt(e.target.value)}
                placeholder={"User-agent: *\nDisallow: /admin/"}
                className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
              />
            </div>
          </section>

          {/* Big status card */}
          <section
            className={`rounded-xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              robotsResult.allowed
                ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                : "bg-rose-50 border-rose-400 text-rose-950"
            }`}
          >
            <div className="flex items-start gap-3">
              {robotsResult.allowed ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-8 h-8 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-xl font-extrabold tracking-tight">
                  {robotsResult.allowed
                    ? tr("ALLOWED (Diizinkan)", "ALLOWED")
                    : tr("BLOCKED (Diblokir)", "BLOCKED")}
                </div>
                <div className="text-xs mt-1 font-mono opacity-90">
                  {userAgent} → {robotsResult.targetPath}
                </div>
              </div>
            </div>

            <div className="text-xs bg-white/80 rounded-lg border border-black/10 px-3.5 py-2.5 max-w-md">
              {robotsResult.matchedRule ? (
                <div>
                  <span className="font-semibold">
                    {tr(
                      `Dipicu baris ${robotsResult.matchedRule.lineNumber}`,
                      `Triggered by line ${robotsResult.matchedRule.lineNumber}`
                    )}
                  </span>{" "}
                  (User-agent: <code>{robotsResult.matchedUserAgentGroup}</code>):
                  <div className="font-mono font-semibold mt-0.5">
                    {robotsResult.matchedRule.rawLine}
                  </div>
                </div>
              ) : (
                <div>
                  {tr(
                    "Tidak ada aturan pemblokiran yang cocok — secara default crawler diizinkan.",
                    "No blocking rule matched — crawling is allowed by default."
                  )}
                </div>
              )}
            </div>
          </section>

          {robotsResult.evaluatedRules.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr(
                  `Aturan Dievaluasi (Grup: ${robotsResult.matchedUserAgentGroup})`,
                  `Evaluated Rules (Group: ${robotsResult.matchedUserAgentGroup})`
                )}
              </h2>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-2 px-3 w-16">#</th>
                      <th className="py-2 px-3">{tr("Aturan", "Rule")}</th>
                      <th className="py-2 px-3 w-28">{tr("Cocok?", "Matched?")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {robotsResult.evaluatedRules.map((rule) => {
                      const isWinner =
                        robotsResult.matchedRule?.lineNumber === rule.lineNumber;
                      return (
                        <tr
                          key={rule.lineNumber}
                          className={
                            isWinner
                              ? rule.directive === "allow"
                                ? "bg-emerald-50/70"
                                : "bg-rose-50/70"
                              : ""
                          }
                        >
                          <td className="py-2 px-3 font-mono text-slate-500">
                            {rule.lineNumber}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-900">
                            {rule.rawLine}
                          </td>
                          <td className="py-2 px-3">
                            {isWinner ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                                {tr("PEMENANG", "WINNER")}
                              </span>
                            ) : rule.matched ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                                {tr("Cocok (kalah)", "Matched")}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xml,application/xml,text/xml"
                  onChange={(e) => void handleXmlUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-cta-accent inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{tr("Upload File .xml", "Upload .xml File")}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUploadError(null);
                    setSitemapXml(SAMPLE_SITEMAP);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{tr("Contoh", "Sample")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSitemapXml("");
                    setSitemapSearch("");
                    setUploadError(null);
                  }}
                  disabled={!sitemapXml}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr("Bersihkan", "Clear")}</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {uploadError}
              </div>
            )}

            <textarea
              rows={8}
              value={sitemapXml}
              onChange={(e) => setSitemapXml(e.target.value)}
              placeholder='<?xml version="1.0" encoding="UTF-8"?>...'
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
            />
          </section>

          {sitemapXml.trim() && (
            <>
              {!sitemapResult.isValidXml ? (
                <div className="rounded-xl bg-rose-50 border border-rose-300 p-4 flex items-start gap-3 text-xs text-rose-900">
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-sm">
                      {tr("Sintaks XML Tidak Valid", "Invalid XML Syntax")}
                    </div>
                    <p className="mt-1 font-mono break-all">
                      {sitemapResult.parseError}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        {tr("Status XML", "XML Status")}
                      </div>
                      <div className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Valid ({sitemapResult.kind})</span>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        {tr("Total URL", "Total URLs")}
                      </div>
                      <div className="text-2xl font-bold text-slate-900 mt-0.5">
                        {sitemapResult.totalCount}
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        {tr("Duplikat", "Duplicates")}
                      </div>
                      <div
                        className={`text-2xl font-bold mt-0.5 ${
                          sitemapResult.duplicateCount > 0
                            ? "text-amber-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {sitemapResult.duplicateCount}
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        {tr("lastmod Salah", "Bad lastmod")}
                      </div>
                      <div
                        className={`text-2xl font-bold mt-0.5 ${
                          sitemapResult.invalidLastmodCount > 0
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {sitemapResult.invalidLastmodCount}
                      </div>
                    </div>
                  </div>

                  <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <FileSearch className="w-3.5 h-3.5 text-emerald-700" />
                        {tr("Daftar URL Sitemap", "Sitemap URLs")} ({filteredSitemapEntries.length})
                      </span>
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={sitemapSearch}
                          onChange={(e) => setSitemapSearch(e.target.value)}
                          placeholder={tr("Cari URL atau tanggal...", "Search URL or date...")}
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 sticky top-0">
                          <tr>
                            <th className="py-2 px-3">URL (&lt;loc&gt;)</th>
                            <th className="py-2 px-3 w-36">lastmod</th>
                            <th className="py-2 px-3 w-20">priority</th>
                            <th className="py-2 px-3 w-28">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredSitemapEntries.map((entry, idx) => (
                            <tr key={`${entry.loc}-${idx}`}>
                              <td className="py-2 px-3 font-mono text-[11px] text-slate-800 break-all">
                                {entry.loc || "—"}
                              </td>
                              <td
                                className={`py-2 px-3 font-mono text-[11px] ${
                                  entry.hasInvalidLastmod
                                    ? "text-rose-700 font-semibold"
                                    : "text-slate-600"
                                }`}
                              >
                                {entry.lastmod || "—"}
                              </td>
                              <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                                {entry.priority || "—"}
                              </td>
                              <td className="py-2 px-3">
                                {entry.hasInvalidUrl || entry.hasInvalidLastmod ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-semibold">
                                    <AlertTriangle className="w-3 h-3" />
                                    {entry.hasInvalidUrl ? "Bad URL" : "Bad date"}
                                  </span>
                                ) : entry.isDuplicate ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold">
                                    {tr("Duplikat", "Duplicate")}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                                    OK
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
            </>
          )}
        </div>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("Robots.txt & Sitemap XML", "Robots.txt & Sitemap XML")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
