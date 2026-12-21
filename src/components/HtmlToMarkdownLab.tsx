import React, { useCallback, useMemo, useRef, useState } from "react";
import TurndownService from "turndown";
import {
  Check,
  Code2,
  Copy,
  FileCode2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

type OutputTab = "html" | "markdown" | "text";

interface CleanOptions {
  stripLinks: boolean;
  stripImages: boolean;
  boldToStrong: boolean;
}

const ALLOWED_TAGS = new Set([
  "h1", "h2", "h3", "h4", "h5", "h6",
  "p", "br", "hr",
  "ul", "ol", "li",
  "strong", "b", "em", "i", "u", "s", "del", "code", "pre", "blockquote",
  "a", "img",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td",
]);

const DROP_ENTIRELY_TAGS = new Set([
  "script", "style", "meta", "link", "noscript", "iframe", "object", "embed", "svg", "head",
]);

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:";
  } catch {
    return false;
  }
}

function isSafeSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function sanitizeDomNode(
  node: Node,
  outDoc: Document,
  options: CleanOptions
): Node[] {
  if (node.nodeType === Node.TEXT_NODE) {
    return [outDoc.createTextNode(node.textContent || "")];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }

  const el = node as Element;
  const rawTag = el.tagName.toLowerCase();

  if (DROP_ENTIRELY_TAGS.has(rawTag)) {
    return [];
  }

  const children = Array.from(el.childNodes).flatMap((child) =>
    sanitizeDomNode(child, outDoc, options)
  );

  // Detect Google Docs bold/italic inline style spans cleanly before stripping style attrs
  if (rawTag === "span") {
    const style = (el.getAttribute("style") || "").toLowerCase();
    const isBold = /font-weight\s*:\s*(700|800|900|bold)/.test(style);
    const isItalic = /font-style\s*:\s*italic/.test(style);
    let wrapped: Node[] = children;
    if (isItalic) {
      const em = outDoc.createElement("em");
      wrapped.forEach((n) => em.appendChild(n));
      wrapped = [em];
    }
    if (isBold) {
      const strong = outDoc.createElement(options.boldToStrong ? "strong" : "b");
      wrapped.forEach((n) => strong.appendChild(n));
      wrapped = [strong];
    }
    return wrapped;
  }

  if (rawTag === "img" && options.stripImages) {
    return [];
  }

  if (rawTag === "a" && options.stripLinks) {
    return children;
  }

  // Unwrap non-semantic layout wrappers like <div>, <section>, <font>, <o:p>
  if (!ALLOWED_TAGS.has(rawTag)) {
    if ((rawTag === "div" || rawTag === "section" || rawTag === "article") && children.length > 0) {
      const p = outDoc.createElement("p");
      children.forEach((n) => p.appendChild(n));
      return [p];
    }
    return children;
  }

  const targetTag =
    rawTag === "b" && options.boldToStrong
      ? "strong"
      : rawTag === "i" && options.boldToStrong
      ? "em"
      : rawTag;

  const cleanEl = outDoc.createElement(targetTag);

  if (targetTag === "a") {
    const href = el.getAttribute("href") || "";
    if (isSafeHref(href)) {
      cleanEl.setAttribute("href", href.trim());
    } else {
      return children;
    }
  } else if (targetTag === "img") {
    const src = el.getAttribute("src") || "";
    if (!isSafeSrc(src)) return [];
    cleanEl.setAttribute("src", src.trim());
    const alt = (el.getAttribute("alt") || "").trim();
    if (alt) cleanEl.setAttribute("alt", alt);
    return [cleanEl];
  } else if (targetTag === "br" || targetTag === "hr") {
    return [cleanEl];
  }

  children.forEach((n) => cleanEl.appendChild(n));

  // Skip empty formatting/paragraph tags created by Google Docs copy-paste artifacts
  const textContent = (cleanEl.textContent || "").replace(/\u00a0/g, " ").trim();
  const hasMedia = Boolean(cleanEl.querySelector("img, br, hr"));
  if (!textContent && !hasMedia && targetTag !== "td" && targetTag !== "th") {
    return [];
  }

  return [cleanEl];
}

function formatCleanHtml(rawHtml: string): string {
  return rawHtml
    .replace(/></g, ">\n<")
    .replace(/<(h[1-6]|p|ul|ol|table|thead|tbody|blockquote|pre)/g, "\n<$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildOutputs(rawInput: string, options: CleanOptions) {
  if (!rawInput.trim()) {
    return { cleanHtml: "", markdown: "", plainText: "" };
  }

  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(rawInput, "text/html");
  const outDoc = document.implementation.createHTMLDocument("clean");

  const sanitizedNodes = Array.from(parsedDoc.body.childNodes).flatMap((child) =>
    sanitizeDomNode(child, outDoc, options)
  );
  sanitizedNodes.forEach((n) => outDoc.body.appendChild(n));

  const cleanHtml = formatCleanHtml(outDoc.body.innerHTML);

  const turndown = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
    strongDelimiter: "**",
  });

  // Add clean table conversion rule for Google Docs / Word tables
  turndown.addRule("cleanTables", {
    filter: "table",
    replacement: (_content, node) => {
      const table = node as HTMLTableElement;
      const rows = Array.from(table.querySelectorAll("tr")).map((tr) =>
        Array.from(tr.querySelectorAll("th, td")).map((cell) =>
          (cell.textContent || "").replace(/\s+/g, " ").trim().replace(/\|/g, "\\|")
        )
      );
      if (rows.length === 0) return "";
      const colCount = Math.max(...rows.map((r) => r.length));
      const padRow = (r: string[]) =>
        `| ${Array.from({ length: colCount }, (_, i) => r[i] || "").join(" | ")} |`;
      const header = padRow(rows[0]);
      const sep = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`;
      const body = rows.slice(1).map(padRow);
      return `\n\n${[header, sep, ...body].join("\n")}\n\n`;
    },
  });

  const markdown = turndown.turndown(outDoc.body.innerHTML).trim();
  const plainText = (outDoc.body.textContent || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { cleanHtml, markdown, plainText };
}

const SAMPLE_MESSY_HTML = `<h1 class="c3" style="font-size:28pt;color:#111;margin:0"><span style="font-weight:700">Panduan SEO 2026</span></h1>
<p class="MsoNormal" style="font-family:Calibri,sans-serif;line-height:1.5"><span style="font-weight:400">Menyalin dari Google Docs sering meninggalkan </span><b>tag span dan style sampah</b><span style="font-weight:700"> yang memperlambat CMS</span>. Pelajari selengkapnya di <a href="https://figxo.com/word-counter" style="color:blue">Word Counter FIGXO</a>.</p>
<ul class="lst-kix">
  <li style="margin-left:36pt"><span style="font-style:italic">Struktur heading</span> tetap rapi</li>
  <li style="margin-left:36pt">Inline CSS dan class dibuang otomatis</li>
</ul>
<table border="1" style="border-collapse:collapse">
  <tr><th style="background:#eee">Metrik</th><th style="background:#eee">Target</th></tr>
  <tr><td>LCP</td><td>&lt; 2,5 detik</td></tr>
  <tr><td>CLS</td><td>&lt; 0,1</td></tr>
</table>
<p><img src="https://figxo.com/og-image.jpg" alt="Ilustrasi SEO" style="width:600px" /></p>`;

export const HtmlToMarkdownLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [rawInput, setRawInput] = useState("");
  const [activeTab, setActiveTab] = useState<OutputTab>("html");
  const [options, setOptions] = useState<CleanOptions>({
    stripLinks: false,
    stripImages: false,
    boldToStrong: true,
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const richPasteRef = useRef<HTMLDivElement | null>(null);

  const outputs = useMemo(
    () => buildOutputs(rawInput, options),
    [rawInput, options]
  );

  const activeContent =
    activeTab === "html"
      ? outputs.cleanHtml
      : activeTab === "markdown"
      ? outputs.markdown
      : outputs.plainText;

  const handleRichPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const htmlData = e.clipboardData.getData("text/html");
    const plainData = e.clipboardData.getData("text/plain");
    if (htmlData) {
      e.preventDefault();
      setRawInput(htmlData);
      if (richPasteRef.current) {
        richPasteRef.current.textContent = tr(
          "Rich HTML berhasil ditangkap dari clipboard — lihat hasil bersih di sebelah kanan.",
          "Rich HTML captured from clipboard — check the clean output on the right."
        );
      }
    } else if (plainData) {
      e.preventDefault();
      setRawInput(`<p>${plainData.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`);
    }
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    setNotice(null);
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedKey(activeTab);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setNotice(
        tr(
          "Gagal menyalin otomatis. Blok output lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the output and press Ctrl+C."
        )
      );
    }
  };

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a technical editor & WordPress formatting specialist. Review this cleaned ${activeTab.toUpperCase()} article draft and polish its readability, heading hierarchy (H2/H3), and internal-linking anchors.

Cleaned draft:
${activeContent.slice(0, 1800) || "(empty)"}

Please provide:
1. Heading hierarchy & semantic check (ensure one H1 and logical H2/H3 nesting).
2. Readability tweaks to break up dense paragraphs for mobile readers.
3. Suggested schema or callout box spots to boost time-on-page.`;
    }
    return `Bertindaklah sebagai editor teknis & spesialis formatting WordPress. Tinjau draf ${activeTab.toUpperCase()} bersih di bawah dan rapikan keterbacaan, hierarki heading (H2/H3), serta anchor internal link-nya.

Draf bersih:
${activeContent.slice(0, 1800) || "(kosong)"}

Mohon berikan:
1. Cek hierarki heading & semantik HTML (pastikan satu H1 dan urutan H2/H3 logis).
2. Saran memecah paragraf yang terlalu padat untuk pembaca ponsel.
3. Rekomendasi penempatan tabel/kotak rangkuman untuk menaikkan durasi baca.`;
  }, [activeTab, activeContent, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr(
              "Docs to Clean HTML & Markdown Converter",
              "Docs to Clean HTML & Markdown Converter"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Bersihkan HTML berantakan dari Google Docs atau MS Word menjadi HTML semantik, Markdown (.md), atau teks polos tanpa inline CSS sampah.",
              "Clean messy Google Docs or MS Word paste into semantic HTML, Markdown (.md), or plain text with all inline bloat stripped."
            )}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          {tr("100% Privat – Diproses lokal di browser", "100% Private – Runs locally in browser")}
        </span>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {/* Options Bar */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.stripLinks}
              onChange={(e) =>
                setOptions((p) => ({ ...p, stripLinks: e.target.checked }))
              }
              className="rounded accent-emerald-700"
            />
            <span>{tr("Hapus semua link (<a>)", "Strip all links (<a>)")}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.stripImages}
              onChange={(e) =>
                setOptions((p) => ({ ...p, stripImages: e.target.checked }))
              }
              className="rounded accent-emerald-700"
            />
            <span>{tr("Hapus tag gambar (<img>)", "Strip images (<img>)")}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.boldToStrong}
              onChange={(e) =>
                setOptions((p) => ({ ...p, boldToStrong: e.target.checked }))
              }
              className="rounded accent-emerald-700"
            />
            <span>{tr("Konversi <b> menjadi <strong>", "Convert <b> to <strong>")}</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRawInput(SAMPLE_MESSY_HTML)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr("Contoh HTML Kotor", "Load Messy Sample")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRawInput("");
              if (richPasteRef.current) richPasteRef.current.textContent = "";
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{tr("Bersihkan", "Clear")}</span>
          </button>
        </div>
      </section>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left input */}
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
              {tr("Paste Rich Text / HTML", "Paste Rich Text / HTML")}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {rawInput.length} chars
            </span>
          </div>

          <div
            ref={richPasteRef}
            contentEditable
            suppressContentEditableWarning
            onPaste={handleRichPaste}
            data-placeholder={tr(
              "Klik di sini lalu tekan Ctrl+V langsung dari Google Docs / Microsoft Word...",
              "Click here and press Ctrl+V directly from Google Docs / Microsoft Word..."
            )}
            className="rounded-lg border-2 border-dashed border-emerald-300 bg-emerald-50/40 px-3.5 py-2.5 text-xs text-emerald-900 min-h-[48px] focus:outline-none focus:border-emerald-600 empty:before:content-[attr(data-placeholder)] empty:before:text-emerald-700/70"
          />

          <textarea
            rows={12}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={tr(
              "Atau tempel kode HTML mentah di kotak ini...",
              "Or paste raw HTML source code directly here..."
            )}
            className="flex-1 w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
          />
        </section>

        {/* Right output */}
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
              {(
                [
                  { id: "html", label: "Clean HTML" },
                  { id: "markdown", label: "Markdown" },
                  { id: "text", label: tr("Plain Text", "Plain Text") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!activeContent}
              className="btn-cta-accent inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {copiedKey === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{tr("Tersalin!", "Copied!")}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{tr("Copy Output", "Copy Output")}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1 rounded-lg bg-slate-900 text-slate-100 p-3.5 overflow-auto max-h-[420px] min-h-[260px]">
            {activeContent ? (
              <pre className="text-xs font-mono whitespace-pre-wrap break-words leading-relaxed text-emerald-200">
                {activeContent}
              </pre>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs gap-2 py-12">
                <Code2 className="w-5 h-5" />
                <span>
                  {tr(
                    "Output bersih akan muncul otomatis di sini.",
                    "Cleaned output will appear automatically here."
                  )}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      <AiPromptBridgeBox
        toolLabel={tr("Docs to HTML & Markdown", "Docs to HTML & Markdown")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
