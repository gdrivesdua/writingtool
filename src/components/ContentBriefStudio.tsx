import React, { useCallback, useEffect, useState } from "react";
import { FileText, Copy, Check, AlertTriangle } from "lucide-react";
import type { BlogArticle, ContentBriefResult } from "../types/blogger";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import { AiErrorNotice } from "./AiErrorNotice";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { apiFetch } from "../utils/turnstileClient";
import { addAiHistoryEntry } from "../utils/aiHistory";

interface ContentBriefStudioProps {
  articles: BlogArticle[];
  initialTopic?: string;
  initialNiche?: string;
}

export const ContentBriefStudio: React.FC<ContentBriefStudioProps> = ({
  articles,
  initialTopic,
  initialNiche,
}) => {
  const { isEn, tr } = useUiLanguage();

  const [topic, setTopic] = useState(
    initialTopic ||
      tr(
        "Perbandingan Biaya Self-Hosted n8n vs Make.com untuk Freelancer & Agensi Kecil",
        "Self-Hosted n8n vs Make.com Real Cost Comparison for Freelancers & Small Agencies"
      )
  );
  const [niche, setNiche] = useState(
    initialNiche || tr("Teknologi & AI", "Tech & AI")
  );
  const [targetAudience, setTargetAudience] = useState(
    tr(
      "Freelancer IT, pemilik agensi kecil, dan praktisi otomasi",
      "IT freelancers, small agency owners, and automation builders"
    )
  );
  const [monetizationGoal, setMonetizationGoal] = useState(
    tr(
      "AdSense RPM tinggi (B2B/SaaS) + retensi kalkulator interaktif",
      "High AdSense RPM (B2B/SaaS) + interactive calculator retention"
    )
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brief, setBrief] = useState<ContentBriefResult | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
    if (initialNiche) setNiche(initialNiche);
  }, [initialTopic, initialNiche]);

  const handleGenerateBrief = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!topic.trim()) {
      setError(
        tr(
          "Masukkan topik atau judul rencana artikel.",
          "Enter a planned topic or article title."
        )
      );
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch("/api/generate-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          niche: niche.trim(),
          targetAudience: targetAudience.trim(),
          monetizationGoal: monetizationGoal.trim(),
          existingTitles: articles.map((a) => a.title),
          uiLanguage: isEn ? "en" : "id",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            tr("Gagal menyusun content brief.", "Failed to generate brief.")
        );
      }
      const typed = data as ContentBriefResult;
      setBrief(typed);
      addAiHistoryEntry({
        moduleId: "brief",
        toolLabelId: "Arsitek Brief",
        toolLabelEn: "Content Brief",
        title: typed.h1Title || topic.trim(),
        inputSummary: `Topic: ${topic.trim()} · Niche: ${niche.trim()}`,
        resultSummary: typed.metaDescription || typed.openingHook || "",
        rawData: typed,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Gagal menghubungi studio brief.", "Failed to reach brief studio.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopySchema = async () => {
    if (!brief?.faqSchemaJsonLd) return;
    await navigator.clipboard.writeText(brief.faqSchemaJsonLd);
    setCopiedSchema(true);
    setTimeout(() => setCopiedSchema(false), 1800);
  };

  const handleCopyMarkdownBrief = async () => {
    if (!brief) return;
    const md = [
      `# ${brief.h1Title}`,
      ``,
      `**Meta Description:** ${brief.metaDescription}`,
      `**Search Intent:** ${brief.searchIntent}`,
      ``,
      `## ${tr("Hook Pembuka Anti-Bounce", "Anti-Bounce Opening Hook")}`,
      brief.openingHook,
      ``,
      `## ${tr("Struktur Artikel & Penempatan Iklan", "Article Outline & Ad Placement")}`,
      ...brief.outline.map(
        (sec) =>
          `### [${sec.level}] ${sec.heading}\n` +
          sec.keyPoints.map((kp) => `- ${kp}`).join("\n") +
          `\n- **Information Gain:** ${sec.informationGainElement}\n- **${tr("Catatan Slot AdSense", "AdSense Slot Note")}:** ${sec.adSlotNote}\n`
      ),
      `## ${tr("Saran Internal Linking", "Internal Linking Suggestions")}`,
      ...brief.internalLinkIdeas.map(
        (link) =>
          `- Anchor: "${link.anchorText}" -> ${link.targetArticleTitle} (${link.reason})`
      ),
    ].join("\n");

    await navigator.clipboard.writeText(md);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 1800);
  };

  const buildAiPrompt = useCallback(() => {
    const existingList = articles
      .slice(0, 8)
      .map((a) => `- ${a.title} (${a.niche})`)
      .join("\n");
    const outlineText = brief
      ? tr(
          `\nKERANGKA BRIEF YANG SUDAH DISUSUN:\n- Judul H1: ${brief.h1Title}\n- Meta: ${brief.metaDescription}\n- Subheading Outline:\n${brief.outline
            .map(
              (s) =>
                `  * [${s.level}] ${s.heading} (Elemen Unik: ${s.informationGainElement})`
            )
            .join("\n")}`,
          `\nGENERATED BRIEF OUTLINE:\n- H1 Title: ${brief.h1Title}\n- Meta: ${brief.metaDescription}\n- Section Outline:\n${brief.outline
            .map(
              (s) =>
                `  * [${s.level}] ${s.heading} (Unique Angle: ${s.informationGainElement})`
            )
            .join("\n")}`
        )
      : "";

    return isEn
      ? `Act as a Senior E-E-A-T Writer, Anti-AI-Overview SEO Editor, and Publisher UX Architect.

BRIEF SPECIFICATIONS:
- Topic / Planned Title: "${topic}"
- Primary Niche: ${niche}
- Target Audience: ${targetAudience}
- AdSense Monetization Focus: ${monetizationGoal}

EXISTING PORTFOLIO FOR INTERNAL LINKS:
${existingList || "- (No existing articles listed yet)"}
${outlineText}

YOUR TASK:
1. Write a thorough draft in natural human voice focused on Information Gain (no forced filler word count—stop once formulas, assumptions, and real-world cases are complete).
2. Include Information Gain blocks (comparison tables, real cost benchmarks, or step-by-step checklists) so AI Overviews cannot replace the click.
3. Mark natural internal link anchors to my portfolio and non-intrusive AdSense slots. Include WebApplication/SoftwareApplication JSON-LD if this page embeds a tool, plus optional FAQPage JSON-LD for entity/GEO understanding (note: Google limits FAQ rich results to gov/health sites since late 2023).`
      : `Bertindaklah sebagai Penulis Senior EEAT, Editor SEO Anti-AI-Overview, dan Desainer Pengalaman Pembaca Blog.

DETAIL BRIEF ARTIKEL YANG HARUS DIKERJAKAN:
- Topik / Rencana Judul: "${topic}"
- Niche Utama: ${niche}
- Target Pembaca Spesifik: ${targetAudience}
- Fokus Monetisasi AdSense: ${monetizationGoal}

DAFTAR ARTIKEL PORTOFOLIO UNTUK INTERNAL LINKING:
${existingList || "- (Belum ada daftar artikel tambahan)"}
${outlineText}

TUGAS ANDA:
1. Tulis draft artikel lengkap dengan gaya bahasa manusia yang autentik, fokus pada Information Gain dan kelengkapan jawaban (jangan memaksakan jumlah kata bertele-tele jika topik selesai lebih ringkas).
2. Wajib sisipkan elemen Information Gain (tabel perbandingan, studi kasus angka/biaya nyata, atau checklist eksekusi) agar artikel ini mustahil digantikan ringkasan AI Search.
3. Tandai posisi penempatan natural untuk internal link ke artikel portofolio saya dan posisi slot iklan AdSense yang tidak mengganggu bacaan. Bila halaman menyertakan micro-tool, prioritaskan JSON-LD WebApplication/SoftwareApplication; FAQPage tetap boleh disertakan untuk pemahaman entitas/GEO (catatan: sejak akhir 2023 Google membatasi rich result FAQ hanya untuk situs pemerintah & kesehatan).`;
  }, [articles, brief, isEn, monetizationGoal, niche, targetAudience, topic, tr]);

  return (
    <div className="space-y-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerateBrief}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              {tr("Arsitek Brief & Outline Anti-AI", "Anti-AI Brief Architect")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                "Susun kerangka artikel ber-EEAT tinggi lengkap dengan saran internal link portofolio & Schema JSON-LD",
                "Build high-E-E-A-T outlines complete with portfolio internal links & FAQ JSON-LD"
              )}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Topik / Judul Rencana Artikel", "Planned Topic / Title")}
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Niche Utama", "Primary Niche")}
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
              {tr("Target Pembaca Spesifik", "Specific Target Audience")}
            </label>
            <input
              type="text"
              maxLength={220}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr("Fokus Monetisasi AdSense", "AdSense Monetization Focus")}
            </label>
            <input
              type="text"
              maxLength={220}
              value={monetizationGoal}
              onChange={(e) => setMonetizationGoal(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <p className="text-xs text-slate-500">
            {tr(
              `Otomatis membaca ${articles.length} judul artikel di portofolio Anda untuk rekomendasi internal linking.`,
              `Automatically scans ${articles.length} portfolio titles for contextual internal linking.`
            )}
          </p>

          {error && (
            <AiErrorNotice
              message={error}
              onRetry={() => handleGenerateBrief()}
              isRetrying={loading}
              onDismiss={() => setError(null)}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-md transition-colors"
          >
            <FileText className="w-4 h-4" />
            {loading
              ? tr("Menyusun Brief...", "Building Brief...")
              : tr("Buat Content Brief Lengkap", "Generate Complete Brief")}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-5">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-6 bg-slate-200 rounded w-2/3" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-40 bg-slate-100 rounded" />
              <div className="h-40 bg-slate-100 rounded" />
            </div>
          ) : !brief ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                {tr(
                  "Kerangka Artikel Anti-AI Siap Disusun",
                  "Anti-AI Article Outline Ready"
                )}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                {tr(
                  "Isi topik di sebelah kiri atau kirim langsung dari hasil Bedah Traffic maupun Radar Tren untuk menyusun struktur H2-H3 yang aman dari ringkasan Zero-Click.",
                  "Fill in a topic on the left or send one straight from Traffic Rescue or Trend Radar to build a Zero-Click-proof H2–H3 structure."
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="max-w-3xl">
                    <span className="text-xs text-emerald-700 font-medium">
                      Intent: {brief.searchIntent}
                    </span>
                    <h3 className="text-lg font-semibold text-slate-900 mt-1">
                      {brief.h1Title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5">
                      Meta Description: {brief.metaDescription}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyMarkdownBrief}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors shrink-0"
                  >
                    {copiedMarkdown ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        {tr("Brief Tersalin", "Copied Brief")}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {tr("Salin Markdown", "Copy Markdown")}
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <span className="block text-xs font-semibold text-slate-900 mb-1">
                    {tr(
                      "Hook Pembuka (Tahan Pembaca 15 Detik Pertama)",
                      "Opening Hook (Retain Readers First 15 Seconds)"
                    )}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {brief.openingHook}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">
                  {tr(
                    "Struktur Outline & Titik Monetisasi AdSense",
                    "Outline Structure & AdSense Placement"
                  )}
                </h3>
                <div className="divide-y divide-slate-100">
                  {brief.outline.map((sec, idx) => (
                    <div
                      key={idx}
                      className="py-4 first:pt-0 last:pb-0 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-500">
                          {sec.level}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-900">
                          {sec.heading}
                        </h4>
                      </div>
                      <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
                        {sec.keyPoints.map((pt, pIdx) => (
                          <li key={pIdx}>{pt}</li>
                        ))}
                      </ul>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="text-slate-600 bg-slate-50 px-3 py-2 rounded">
                          <span className="font-semibold text-slate-800">
                            {tr("Elemen Unik:", "Unique Element:")}
                          </span>{" "}
                          {sec.informationGainElement}
                        </div>
                        <div className="text-slate-600 bg-slate-50 px-3 py-2 rounded">
                          <span className="font-semibold text-emerald-700">
                            {tr("Slot AdSense:", "AdSense Slot:")}
                          </span>{" "}
                          {sec.adSlotNote}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    {tr(
                      "Saran Internal Linking Portofolio",
                      "Portfolio Internal Link Suggestions"
                    )}
                  </h3>
                  <div className="space-y-3">
                    {brief.internalLinkIdeas.map((link, idx) => (
                      <div
                        key={idx}
                        className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 text-xs"
                      >
                        <p className="font-medium text-slate-900">
                          Anchor: &ldquo;{link.anchorText}&rdquo;
                        </p>
                        <p className="text-emerald-700 mt-0.5">
                          Target: {link.targetArticleTitle}
                        </p>
                        <p className="text-slate-600 mt-1">{link.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Schema Markup JSON-LD (FAQPage)
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {tr(
                            "Untuk pemahaman entitas/GEO (sejak akhir 2023, dropdown rich result FAQ dibatasi untuk situs pemerintah & kesehatan; untuk halaman tool gunakan WebApplication).",
                            "For entity/GEO understanding (since late 2023, FAQ rich results are restricted to gov/health sites; use WebApplication for tool pages)."
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopySchema}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        {copiedSchema ? (
                          <>
                            <Check className="w-3.5 h-3.5" />{" "}
                            {tr("Tersalin", "Copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />{" "}
                            {tr("Salin JSON-LD", "Copy JSON-LD")}
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3 code-terminal-surface rounded text-xs font-mono overflow-x-auto max-h-52">
                      <code>{brief.faqSchemaJsonLd}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("Arsitek Brief", "Brief Architect")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
