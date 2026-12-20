import React, { useEffect, useMemo, useState } from "react";
import {
  FolderSearch,
  Plus,
  Search,
  Save,
  Trash2,
  Download,
  RefreshCw,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Send,
  ClipboardPaste,
  Cloud,
  MessageSquare,
  AlertCircle,
  Loader2,
  Zap,
  BookOpen,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Printer,
  Type,
} from "lucide-react";
import {
  auth,
  onAuthStateChanged,
  signInWithGooglePopup,
  signOutFirebase,
  type User,
} from "../firebase";
import {
  addConsultationMessage,
  createDomainThread,
  deleteDomainThread,
  isCoreAdminEmail,
  loadThreadConsultations,
  loadUserThreads,
  updateDomainThread,
  type ThreadInputPayload,
} from "../utils/aiVaultFirestore";
import { AllowedEmailsModal } from "./AllowedEmailsModal";
import { ToolTheorySection } from "./ToolTheorySection";
import { AiErrorNotice } from "./AiErrorNotice";
import type { DomainStockItem } from "../data/domainStock";
import type {
  AiProviderKey,
  AiThreadCategory,
  AiThreadReviewState,
  ConsultationMessage,
  DomainAiThread,
} from "../types/aiVault";
import { useUiLanguage } from "../i18n/UiLanguageContext";

interface DomainAiVaultPageProps {
  domains: DomainStockItem[];
  focusedDomain?: string | null;
  onClearFocusedDomain?: () => void;
  activeSubNav?: { id: string; nonce: number } | null;
  onSubNavChange?: (subId: string) => void;
}

const AI_PROVIDER_TABS: Array<{
  key: AiProviderKey;
  field: keyof Pick<
    ThreadInputPayload,
    | "answerGemini"
    | "answerChatgpt"
    | "answerClaude"
    | "answerGrok"
    | "answerQwen"
    | "answerPerplexity"
    | "answerOther"
  >;
  label: string;
  hrefBuilder?: (prompt: string) => string;
}> = [
  {
    key: "gemini",
    field: "answerGemini",
    label: "Gemini",
    hrefBuilder: () => "https://gemini.google.com/app",
  },
  {
    key: "chatgpt",
    field: "answerChatgpt",
    label: "ChatGPT",
    hrefBuilder: (p) => `https://chatgpt.com/?q=${encodeURIComponent(p.slice(0, 1400))}`,
  },
  {
    key: "claude",
    field: "answerClaude",
    label: "Claude",
    hrefBuilder: (p) => `https://claude.ai/new?q=${encodeURIComponent(p.slice(0, 1400))}`,
  },
  {
    key: "grok",
    field: "answerGrok",
    label: "Grok",
    hrefBuilder: (p) => `https://grok.com/?q=${encodeURIComponent(p.slice(0, 1400))}`,
  },
  {
    key: "qwen",
    field: "answerQwen",
    label: "Qwen",
    hrefBuilder: () => "https://chat.qwen.ai/",
  },
  {
    key: "perplexity",
    field: "answerPerplexity",
    label: "Perplexity",
    hrefBuilder: (p) =>
      `https://www.perplexity.ai/search?q=${encodeURIComponent(p.slice(0, 1400))}`,
  },
  {
    key: "other",
    field: "answerOther",
    label: "Lainnya / Other",
  },
];

const CATEGORY_OPTIONS: Array<{
  value: AiThreadCategory;
  labelId: string;
  labelEn: string;
}> = [
  { value: "niche-validation", labelId: "Validasi Niche & Domain", labelEn: "Niche & Domain Validation" },
  { value: "micro-tool", labelId: "Ide Kalkulator / Micro-Tool", labelEn: "Micro-Tool / Calculator Ideas" },
  { value: "adsense-legal", labelId: "AdSense, Demonetisasi & Legal", labelEn: "AdSense, Policy & Legal" },
  { value: "content-silo", labelId: "Arsitektur Konten & Silo", labelEn: "Content & Silo Architecture" },
  { value: "serp-ai-risk", labelId: "SERP & Risiko AI Overview", labelEn: "SERP & AI Overview Risk" },
  { value: "general", labelId: "Diskusi Umum", labelEn: "General Discussion" },
];

const REVIEW_STATE_OPTIONS: Array<{
  value: AiThreadReviewState;
  labelId: string;
  labelEn: string;
}> = [
  { value: "pending", labelId: "Menunggu Direnungkan", labelEn: "Needs Reflection" },
  { value: "synthesized", labelId: "Sudah Disintesis", labelEn: "Synthesized" },
  { value: "decided", labelId: "Final / Siap Eksekusi", labelEn: "Final / Ready" },
];

function createBlankDraft(defaultDomain = ""): ThreadInputPayload {
  return {
    domain: defaultDomain,
    title: "",
    promptText: "",
    category: "niche-validation",
    reviewState: "pending",
    tags: [],
    answerGemini: "",
    answerChatgpt: "",
    answerClaude: "",
    answerGrok: "",
    answerQwen: "",
    answerPerplexity: "",
    answerOther: "",
    geminiSynthesis: "",
    personalNotes: "",
  };
}

function threadToDraft(t: DomainAiThread): ThreadInputPayload {
  return {
    domain: t.domain,
    title: t.title,
    promptText: t.promptText,
    category: t.category,
    reviewState: t.reviewState,
    tags: t.tags,
    answerGemini: t.answerGemini,
    answerChatgpt: t.answerChatgpt,
    answerClaude: t.answerClaude,
    answerGrok: t.answerGrok,
    answerQwen: t.answerQwen,
    answerPerplexity: t.answerPerplexity,
    answerOther: t.answerOther,
    geminiSynthesis: t.geminiSynthesis,
    personalNotes: t.personalNotes,
  };
}

function countFilledAnswers(item: Pick<
  ThreadInputPayload,
  | "answerGemini"
  | "answerChatgpt"
  | "answerClaude"
  | "answerGrok"
  | "answerQwen"
  | "answerPerplexity"
  | "answerOther"
>): number {
  return AI_PROVIDER_TABS.filter((tab) => item[tab.field].trim().length > 0).length;
}

function findMatchSnippet(thread: DomainAiThread, qLower: string): string | null {
  if (!qLower) return null;
  const sources: Array<{ label: string; text: string }> = [
    { label: "Prompt", text: thread.promptText },
    { label: "Gemini", text: thread.answerGemini },
    { label: "ChatGPT", text: thread.answerChatgpt },
    { label: "Claude", text: thread.answerClaude },
    { label: "Grok", text: thread.answerGrok },
    { label: "Qwen", text: thread.answerQwen },
    { label: "Perplexity", text: thread.answerPerplexity },
    { label: "Other", text: thread.answerOther },
    { label: "Sintesis", text: thread.geminiSynthesis },
    { label: "Catatan", text: thread.personalNotes },
  ];
  for (const src of sources) {
    const idx = src.text.toLowerCase().indexOf(qLower);
    if (idx !== -1) {
      const start = Math.max(0, idx - 28);
      const end = Math.min(src.text.length, idx + qLower.length + 52);
      const raw = src.text.slice(start, end).replace(/\s+/g, " ").trim();
      return `${src.label}: "...${raw}..."`;
    }
  }
  return null;
}

function buildComparativePrompt(
  draft: ThreadInputPayload,
  lang: "id" | "en"
): string {
  const isEnglish = lang === "en";
  const filled = AI_PROVIDER_TABS.filter(
    (t) => draft[t.field].trim().length > 0
  );
  const answersBlock = filled
    .map(
      (t) =>
        `=== JAWABAN DARI ${t.label.toUpperCase()} ===\n${draft[t.field].trim()}`
    )
    .join("\n\n");

  if (isEnglish) {
    return `You are an expert digital publisher, AdSense monetization, and SEO strategist.
I am researching the domain "${draft.domain || "(unspecified)"}" on the topic "${draft.title || "Domain Strategy"}".

Original Prompt Sent to AIs:
${draft.promptText || "(None recorded)"}

Collected AI Answers (${filled.length} sources):
${answersBlock}

My Personal Notes / Hypothesis:
${draft.personalNotes || "(None yet)"}

Task: Compare and synthesize the answers above into a concise, objective report with 4 clear sections:
1. CONSENSUS (Core points all/most AIs agree on)
2. KEY DIFFERENCES & CONTRADICTIONS (Where they disagree and which recommendation is sounder)
3. BLIND SPOTS & OVERLOOKED RISKS (AdSense approval traps, zero-click / AI Overviews risk, deindex, and legal/trademark cautions)
4. PRACTICAL ACTION STEPS (Actionable priorities for this specific domain)`;
  }

  return `Anda adalah konsultan ahli penerbit web, monetisasi AdSense, dan strategi SEO di era AI Search.
Saya sedang meriset domain "${draft.domain || "(belum diisi)"}" untuk topik "${draft.title || "Strategi Domain"}".

Prompt/Pertanyaan Asli yang Dikirim ke AI:
${draft.promptText || "(Belum dicatat)"}

Kumpulan Jawaban AI yang Sudah Saya Kumpulkan (${filled.length} model):
${answersBlock}

Catatan & Dugaan Pribadi Saya:
${draft.personalNotes || "(Belum ada)"}

Tugas Anda: Bandingkan dan rangkum seluruh jawaban AI di atas dalam format terstruktur dan mudah dipahami:
1. PERSAMAAN / KONSENSUS UTAMA (Poin yang disepakati bersama oleh para AI)
2. PERBEDAAN TAJAM & KONTRADIKSI (Di mana para AI berbeda pendapat, dan mana yang paling realistis dieksekusi)
3. BLIND SPOT & RISIKO TERLEWAT (Syarat approval AdSense, risiko AI Overview Google/zero-click, risiko deindex, dan aspek legal/hak cipta yang belum disinggung)
4. REKOMENDASI KEPUTUSAN & LANGKAH PRAKTIS (Prioritas langkah kerja untuk domain ${draft.domain || "ini"})`;
}

function buildLocalHeuristicSynthesis(
  draft: ThreadInputPayload,
  lang: "id" | "en"
): string {
  const isEn = lang === "en";
  const filled = AI_PROVIDER_TABS.filter(
    (t) => draft[t.field].trim().length > 0
  );
  if (filled.length === 0) {
    return isEn
      ? "No AI responses have been pasted yet."
      : "Belum ada jawaban AI yang ditempel di tab manapun.";
  }

  const lines: string[] = [];
  lines.push(
    isEn
      ? `### LOCAL COMPARATIVE SYNTHESIS (Offline Mode — 0 API Quota Used)`
      : `### SINTESIS PERBANDINGAN LOKAL (Mode Cepat — 0 Kuota API Digunakan)`
  );
  lines.push(
    isEn
      ? `Evaluated ${filled.length} AI model response(s) for domain "${draft.domain}":`
      : `Mengekstrak ${filled.length} jawaban model AI untuk domain "${draft.domain}":`
  );
  lines.push("");

  lines.push(
    isEn
      ? "1. RESPONSE STATS & VOLUME BREAKDOWN"
      : "1. STATISTIK VOLUME & SUMBER JAWABAN"
  );
  for (const t of filled) {
    const text = draft[t.field].trim();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const bullets = text.split("\n").filter((l) => /^[•\-*]|\d+\./.test(l.trim())).length;
    lines.push(
      `- ${t.label}: ~${wordCount} ${isEn ? "words" : "kata"} (${bullets} ${isEn ? "bullet/numbered items" : "poin terstruktur"})`
    );
  }
  lines.push("");

  lines.push(
    isEn
      ? "2. SHARED HIGH-FREQUENCY THEMES DETECTED"
      : "2. TEMA-TEMA KUNCI YANG BANYAK DIBAHAS BERSAMA"
  );
  const commonThemes = [
    {
      key: "adsense",
      name: isEn ? "AdSense Approval / Monetization" : "AdSense Approval / Monetisasi",
    },
    {
      key: "kalkulator",
      alt: "calculator",
      name: isEn ? "Calculator / Micro-Tool / Utility" : "Kalkulator / Micro-Tool / Utility",
    },
    {
      key: "konten",
      alt: "content",
      name: isEn ? "Content Quality & Silos" : "Kualitas Konten & Silo",
    },
    {
      key: "traffic",
      alt: "serp",
      name: isEn ? "SERP Traffic & Organic Search" : "Trafik SERP & Pencarian Organik",
    },
    {
      key: "legal",
      alt: "disclaimer",
      name: isEn ? "Legal, Disclaimer & Policy" : "Aspek Legal, Disclaimer & Kebijakan",
    },
    {
      key: "eeat",
      alt: "experience",
      name: isEn ? "E-E-A-T & Author Credibility" : "E-E-A-T & Kredibilitas Penulis",
    },
  ];
  const combinedText = filled.map((t) => draft[t.field].toLowerCase()).join(" ");
  for (const th of commonThemes) {
    const matched =
      combinedText.includes(th.key) ||
      (th.alt && combinedText.includes(th.alt));
    if (matched) {
      lines.push(
        isEn
          ? `- Detected focus on: **${th.name}**`
          : `- Terindikasi fokus pada: **${th.name}**`
      );
    }
  }
  lines.push("");

  lines.push(
    isEn
      ? "3. BLIND SPOT & RISK REMINDERS"
      : "3. PENGINGAT RISIKO & BLIND SPOT WAJIB DIWASPADAI"
  );
  lines.push(
    isEn
      ? "- Mandatory AdSense Pages: Ensure About, Contact, Privacy Policy, and Disclaimer are live."
      : "- Kebijakan Halaman Wajib AdSense: Pastikan About, Contact, Privacy Policy, dan Disclaimer terpasang."
  );
  lines.push(
    isEn
      ? "- AI Overview Resilience: Pair articles with interactive calculators so readers engage directly (reducing zero-click risk)."
      : "- Ketahanan AI Overview: Kombinasikan artikel teks dengan kalkulator interaktif agar pengunjung berinteraksi langsung (mengurangi risiko zero-click)."
  );
  lines.push(
    isEn
      ? "- Domain Expiry: Check remaining registration days in Domain Stock before prioritizing builds."
      : "- Kedaluwarsa Domain: Periksa sisa masa aktif di Stok Domain agar garapan diprioritaskan sebelum masa sewa mepet."
  );
  lines.push("");

  lines.push(
    isEn
      ? "4. RECOMMENDED NEXT ACTION"
      : "4. SARAN TINDAK LANJUT"
  );
  lines.push(
    isEn
      ? "- Record your final decision and preferences in 'Personal Notes & Final Decision' below."
      : "- Tuliskan keputusan dan preferensi Anda pada kotak 'Catatan Pribadi & Keputusan Final' di bawah."
  );
  lines.push(
    isEn
      ? "- For a deeper comparative summary without using API quota, click 'Copy Comparison Prompt' and paste it into ChatGPT/Claude."
      : "- Bila ingin rangkuman komparatif dari model AI lain tanpa hambatan kuota, gunakan tombol 'Salin Prompt Pembanding' dan tempelkan ke ChatGPT/Claude."
  );

  return lines.join("\n");
}

type SectionKind = "consensus" | "difference" | "risk" | "recommendation" | "general";

interface WebpageTableData {
  headers: string[];
  alignments: Array<"left" | "center" | "right">;
  rows: string[][];
}

interface WebpageBlock {
  type:
    | "h1"
    | "h2"
    | "h3"
    | "paragraph"
    | "bullet-list"
    | "numbered-list"
    | "blockquote"
    | "divider"
    | "table";
  text?: string;
  items?: string[];
  sectionKind?: SectionKind;
  table?: WebpageTableData;
}

function classifySectionKind(title: string): SectionKind {
  const upper = title.toUpperCase();
  if (
    upper.includes("PERSAMAAN") ||
    upper.includes("KONSENSUS") ||
    upper.includes("CONSENSUS") ||
    upper.includes("AGREEMENT") ||
    upper.includes("SHARED")
  ) {
    return "consensus";
  }
  if (
    upper.includes("PERBEDAAN") ||
    upper.includes("KONTRADIKSI") ||
    upper.includes("DIFFERENCE") ||
    upper.includes("DISAGREE") ||
    upper.includes("DEBAT")
  ) {
    return "difference";
  }
  if (
    upper.includes("BLIND SPOT") ||
    upper.includes("RISIKO") ||
    upper.includes("RISK") ||
    upper.includes("PERINGATAN") ||
    upper.includes("BAHAYA") ||
    upper.includes("WARNING") ||
    upper.includes("OVERLOOKED") ||
    upper.includes("TRAP") ||
    upper.includes("JEBAKAN")
  ) {
    return "risk";
  }
  if (
    upper.includes("REKOMENDASI") ||
    upper.includes("LANGKAH") ||
    upper.includes("ACTION") ||
    upper.includes("KEPUTUSAN") ||
    upper.includes("PRIORITAS") ||
    upper.includes("NEXT STEP") ||
    upper.includes("STRATEGI")
  ) {
    return "recommendation";
  }
  return "general";
}

function renderInlineFormatting(text: string): React.ReactNode {
  if (!text) return null;

  // Tokenize markdown inline elements:
  // 1. Links: [label](url)
  // 2. Bold italic: ***text***
  // 3. Bold: **text** or __text__
  // 4. Code: `text`
  // 5. Italic: *text* or _text_
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    if (!part) return null;

    // Link: [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, url] = linkMatch;
      const safeUrl =
        url.startsWith("http://") || url.startsWith("https://") ? url : "#";
      return (
        <a
          key={index}
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
        >
          {label}
        </a>
      );
    }

    // Bold italic: ***...***
    if (part.startsWith("***") && part.endsWith("***") && part.length >= 6) {
      return (
        <strong key={index} className="font-bold italic text-slate-900">
          {part.slice(3, -3)}
        </strong>
      );
    }

    // Bold: **...** or __...__
    if (
      (part.startsWith("**") && part.endsWith("**") && part.length >= 4) ||
      (part.startsWith("__") && part.endsWith("__") && part.length >= 4)
    ) {
      return (
        <strong key={index} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Inline code: `...`
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 mx-0.5 text-xs font-mono font-medium rounded bg-slate-100 text-emerald-800 border border-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic: *...* or _..._
    if (
      (part.startsWith("*") && part.endsWith("*") && part.length >= 2) ||
      (part.startsWith("_") && part.endsWith("_") && part.length >= 2)
    ) {
      return (
        <em key={index} className="italic text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

function isLikelyTableRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  if (trimmed.startsWith("|")) return true;
  return trimmed.split("|").length >= 2;
}

function parseTableRowCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((c) => c.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const cells = parseTableRowCells(line);
  if (cells.length === 0) return false;
  return cells.every((cell) => /^:?-+:?$/.test(cell.trim()));
}

function parseTableAlignments(line: string): Array<"left" | "center" | "right"> {
  const cells = parseTableRowCells(line);
  return cells.map((cell) => {
    const c = cell.trim();
    if (c.startsWith(":") && c.endsWith(":")) return "center";
    if (c.endsWith(":")) return "right";
    return "left";
  });
}

function parseMarkdownToBlocks(markdown: string): WebpageBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: WebpageBlock[] = [];
  let currentList: { type: "bullet-list" | "numbered-list"; items: string[] } | null = null;

  const flushList = () => {
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Table detection: standard markdown table (with separator) or multi-row pipe table
    if (isLikelyTableRow(trimmed)) {
      if (i + 1 < lines.length && isTableSeparatorRow(lines[i + 1])) {
        flushList();
        const headers = parseTableRowCells(trimmed);
        const alignments = parseTableAlignments(lines[i + 1]);
        i++; // skip separator row

        const rows: string[][] = [];
        while (
          i + 1 < lines.length &&
          isLikelyTableRow(lines[i + 1]) &&
          !isTableSeparatorRow(lines[i + 1])
        ) {
          i++;
          rows.push(parseTableRowCells(lines[i]));
        }

        blocks.push({
          type: "table",
          table: {
            headers,
            alignments,
            rows,
          },
        });
        continue;
      }

      // Multi-row table without explicit separator row
      if (i + 1 < lines.length && isLikelyTableRow(lines[i + 1])) {
        flushList();
        const headers = parseTableRowCells(trimmed);
        const alignments = headers.map(() => "left" as const);
        const rows: string[][] = [];
        while (i + 1 < lines.length && isLikelyTableRow(lines[i + 1])) {
          i++;
          if (!isTableSeparatorRow(lines[i])) {
            rows.push(parseTableRowCells(lines[i]));
          }
        }
        blocks.push({
          type: "table",
          table: {
            headers,
            alignments,
            rows,
          },
        });
        continue;
      }
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      flushList();
      blocks.push({ type: "divider" });
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      flushList();
      blocks.push({
        type: "h1",
        text: trimmed.replace(/^#\s+/, ""),
      });
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      flushList();
      const content = trimmed.replace(/^##\s+/, "");
      blocks.push({
        type: "h2",
        text: content,
        sectionKind: classifySectionKind(content),
      });
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      flushList();
      const content = trimmed.replace(/^###\s+/, "");
      const kind = classifySectionKind(content);
      if (kind !== "general" || content === content.toUpperCase()) {
        blocks.push({
          type: "h2",
          text: content,
          sectionKind: kind,
        });
      } else {
        blocks.push({
          type: "h3",
          text: content,
        });
      }
      continue;
    }

    // Numbered major section headers without hashes: e.g. "1. PERSAMAAN / KONSENSUS UTAMA"
    const majorNumberedMatch = trimmed.match(/^(\d+)\.\s+([A-Z0-9\s/&—\-_:,()]{4,})$/);
    if (majorNumberedMatch) {
      flushList();
      blocks.push({
        type: "h2",
        text: trimmed,
        sectionKind: classifySectionKind(trimmed),
      });
      continue;
    }

    // Bullet items
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (currentList && currentList.type === "bullet-list") {
        currentList.items.push(bulletMatch[1]);
      } else {
        flushList();
        currentList = {
          type: "bullet-list",
          items: [bulletMatch[1]],
        };
      }
      continue;
    }

    // Numbered items
    const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      if (currentList && currentList.type === "numbered-list") {
        currentList.items.push(numberedMatch[2]);
      } else {
        flushList();
        currentList = {
          type: "numbered-list",
          items: [numberedMatch[2]],
        };
      }
      continue;
    }

    // Blockquote
    if (/^>\s+/.test(trimmed)) {
      flushList();
      blocks.push({
        type: "blockquote",
        text: trimmed.replace(/^>\s+/, ""),
      });
      continue;
    }

    // Paragraph
    flushList();
    blocks.push({
      type: "paragraph",
      text: trimmed,
    });
  }

  flushList();
  return blocks;
}

const STORAGE_VAULT_COLLAPSED_KEY = "writing_tool_vault_collapsed_v1";

type VaultBoxKey =
  | "header"
  | "archive"
  | "meta"
  | "prompt"
  | "answers"
  | "synthesis"
  | "synthesisReport"
  | "consult";

interface WpBoxToggleButtonProps {
  collapsed: boolean;
  onToggle: () => void;
  isEn: boolean;
  labelId?: string;
  labelEn?: string;
  className?: string;
}

const WpBoxToggleButton: React.FC<WpBoxToggleButtonProps> = ({
  collapsed,
  onToggle,
  isEn,
  labelId,
  labelEn,
  className = "",
}) => {
  const tooltip = collapsed
    ? isEn
      ? labelEn
        ? `Expand ${labelEn}`
        : "Expand box"
      : labelId
      ? `Buka kotak ${labelId}`
      : "Buka isi kotak"
    : isEn
    ? labelEn
      ? `Collapse ${labelEn}`
      : "Collapse box"
    : labelId
    ? `Lipat kotak ${labelId}`
    : "Lipat isi kotak";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-expanded={!collapsed}
      aria-label={tooltip}
      title={tooltip}
      className={`w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 12 12"
        className={`w-3 h-3 transition-transform duration-200 ${
          collapsed ? "rotate-180" : "rotate-0"
        }`}
        aria-hidden="true"
      >
        <path d="M2 8.25L6 3.5L10 8.25H2Z" fill="currentColor" />
      </svg>
    </button>
  );
};

interface WebpageSynthesisViewerProps {
  content: string;
  domain: string;
  title?: string;
  modelUsed?: string | null;
  readerFontSize: "normal" | "large";
  onSwitchToEdit: () => void;
  onRunGeminiSynthesis?: () => void;
  onRunLocalSynthesis?: () => void;
  hasPastedAnswers: boolean;
  isSynthesizing: boolean;
  tr: (id: string, en: string) => string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isEn?: boolean;
}

const WebpageSynthesisViewer: React.FC<WebpageSynthesisViewerProps> = ({
  content,
  domain,
  title,
  modelUsed,
  readerFontSize,
  onSwitchToEdit,
  onRunGeminiSynthesis,
  onRunLocalSynthesis,
  hasPastedAnswers,
  isSynthesizing,
  tr,
  collapsed = false,
  onToggleCollapse,
  isEn = false,
}) => {
  const isLarge = readerFontSize === "large";
  const trimmed = content.trim();

  if (!trimmed) {
    return (
      <div className="p-8 bg-gradient-to-b from-slate-50 to-white border border-dashed border-slate-300 rounded-xl text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
          <BookOpen className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-1.5">
          <h4 className="text-sm font-semibold text-slate-800">
            {tr(
              "Belum Ada Laporan Sintesis untuk Dibaca",
              "No Synthesis Report to Read Yet"
            )}
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            {tr(
              "Tempelkan minimal 1 jawaban AI pada tab di atas, lalu klik 'Bandingkan & Sintesis' untuk menghasilkan artikel laporan otomatis, atau klik 'Mode Edit' untuk mengetik langsung.",
              "Paste at least 1 AI response into the tabs above, then click 'Compare & Synthesize' to auto-generate a report article, or switch to 'Edit Mode' to type manually."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {hasPastedAnswers && onRunGeminiSynthesis && (
            <button
              type="button"
              onClick={onRunGeminiSynthesis}
              disabled={isSynthesizing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md shadow-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tr("Bandingkan & Sintesis (Gemini)", "Compare & Synthesize (Gemini)")}</span>
            </button>
          )}
          {hasPastedAnswers && onRunLocalSynthesis && (
            <button
              type="button"
              onClick={onRunLocalSynthesis}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-700" />
              <span>{tr("Rangkum Cepat Lokal (0 API)", "Instant Local Summary (0 API)")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchToEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-600" />
            <span>{tr("Tulis Sendiri (Buka Mode Edit)", "Write Manually (Open Edit Mode)")}</span>
          </button>
        </div>
      </div>
    );
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const blocks = parseMarkdownToBlocks(trimmed);

  return (
    <article className="border border-slate-200 bg-white rounded-xl shadow-xs overflow-hidden">
      {/* Editorial Webpage Hero Header */}
      <div
        onClick={onToggleCollapse}
        className={`px-5 ${collapsed ? "py-3" : "py-4 border-b border-slate-200"} bg-gradient-to-r from-slate-50 via-emerald-50/30 to-slate-50 ${
          onToggleCollapse ? "cursor-pointer select-none" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            {!collapsed && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-200">
                  🌐 {domain || "Domain"}
                </span>
                {title && (
                  <span className="text-slate-600 font-medium truncate max-w-xs sm:max-w-md">
                    📌 {title}
                  </span>
                )}
              </div>
            )}
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
              {tr(
                "Laporan Sintesis & Komparasi Multi-AI",
                "Multi-AI Strategic Synthesis & Comparison Report"
              )}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!collapsed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSwitchToEdit();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-md transition-colors"
                title={tr("Beralih ke mode edit teks", "Switch to text edit mode")}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{tr("Edit Teks Ini", "Edit This Text")}</span>
              </button>
            )}
            {onToggleCollapse && (
              <WpBoxToggleButton
                collapsed={collapsed}
                onToggle={onToggleCollapse}
                isEn={isEn}
                labelId="Laporan Sintesis"
                labelEn="Synthesis Report"
              />
            )}
          </div>
        </div>

        {/* Metadata Badges Bar */}
        {!collapsed && (
          <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200">
              ⏱️ {readTimeMinutes} {tr("menit baca", "min read")}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200">
              📝 {wordCount} {tr("kata", "words")}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200">
              🤖 {modelUsed ? `Model: ${modelUsed}` : tr("Mesin: Gemini Multi-Model", "Engine: Gemini Multi-Model")}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium ml-auto">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{tr("Siap Direnungkan", "Ready for Reflection")}</span>
            </span>
          </div>
        )}
      </div>

      {!collapsed && (
        <>
          {/* Formatted Article Body */}
          <div
            className={`px-5 sm:px-7 py-6 text-slate-800 ${
              isLarge
                ? "text-base sm:text-lg leading-loose"
                : "text-sm sm:text-base leading-relaxed"
            }`}
          >
        {blocks.map((block, index) => {
          if (block.type === "h1") {
            return (
              <h1
                key={index}
                className="text-xl sm:text-2xl font-extrabold text-slate-900 border-b border-slate-200 pb-2.5 my-4 tracking-tight"
              >
                {renderInlineFormatting(block.text || "")}
              </h1>
            );
          }

          if (block.type === "h2") {
            const kind = block.sectionKind || "general";
            if (kind === "consensus") {
              return (
                <div
                  key={index}
                  className="synthesis-callout-consensus mt-6 mb-3 p-3.5 rounded-lg bg-emerald-50/90 border border-emerald-300 flex items-start gap-3 shadow-2xs"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-emerald-800 block">
                      {tr("KONSENSUS & KESEPAKATAN UTAMA", "CONSENSUS & CORE AGREEMENT")}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-emerald-950 mt-0.5">
                      {renderInlineFormatting(block.text || "")}
                    </h2>
                  </div>
                </div>
              );
            }

            if (kind === "difference") {
              return (
                <div
                  key={index}
                  className="synthesis-callout-difference mt-6 mb-3 p-3.5 rounded-lg bg-amber-50/90 border border-amber-300 flex items-start gap-3 shadow-2xs"
                >
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-amber-800 block">
                      {tr("PERBEDAAN TAJAM & KONTRADIKSI", "KEY DIFFERENCES & CONTRADICTIONS")}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-amber-950 mt-0.5">
                      {renderInlineFormatting(block.text || "")}
                    </h2>
                  </div>
                </div>
              );
            }

            if (kind === "risk") {
              return (
                <div
                  key={index}
                  className="synthesis-callout-risk mt-6 mb-3 p-3.5 rounded-lg bg-red-50/90 border border-red-300 flex items-start gap-3 shadow-2xs"
                >
                  <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-red-800 block">
                      {tr("BLIND SPOT & RISIKO TERLEWAT", "BLIND SPOTS & OVERLOOKED RISKS")}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-red-950 mt-0.5">
                      {renderInlineFormatting(block.text || "")}
                    </h2>
                  </div>
                </div>
              );
            }

            if (kind === "recommendation") {
              return (
                <div
                  key={index}
                  className="synthesis-callout-recommendation mt-6 mb-3 p-3.5 rounded-lg bg-sky-50/90 border border-sky-300 flex items-start gap-3 shadow-2xs"
                >
                  <ArrowRight className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-sky-800 block">
                      {tr("REKOMENDASI & TINDAK LANJUT", "RECOMMENDATIONS & ACTION PLAN")}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-sky-950 mt-0.5">
                      {renderInlineFormatting(block.text || "")}
                    </h2>
                  </div>
                </div>
              );
            }

            return (
              <div key={index} className="mt-6 mb-3 pb-1.5 border-b border-slate-200">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-wide">
                  {renderInlineFormatting(block.text || "")}
                </h2>
              </div>
            );
          }

          if (block.type === "h3") {
            return (
              <h3
                key={index}
                className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider mt-4 mb-2"
              >
                {renderInlineFormatting(block.text || "")}
              </h3>
            );
          }

          if (block.type === "bullet-list") {
            return (
              <ul key={index} className="space-y-2.5 my-3 pl-1">
                {block.items?.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-slate-800 leading-relaxed"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-600 mt-2 shrink-0 shadow-2xs" />
                    <div className="flex-1">{renderInlineFormatting(item)}</div>
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === "numbered-list") {
            return (
              <ol key={index} className="space-y-2.5 my-3 pl-1">
                {block.items?.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-slate-800 leading-relaxed"
                  >
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 text-slate-800 text-xs font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="flex-1">{renderInlineFormatting(item)}</div>
                  </li>
                ))}
              </ol>
            );
          }

          if (block.type === "blockquote") {
            return (
              <blockquote
                key={index}
                className="my-3 pl-4 py-2 border-l-4 border-emerald-500 bg-slate-50 text-slate-700 italic rounded-r-md leading-relaxed"
              >
                {renderInlineFormatting(block.text || "")}
              </blockquote>
            );
          }

          if (block.type === "table" && block.table) {
            const tbl = block.table;
            return (
              <div key={index} className="my-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    {tr(
                      `Tabel Perbandingan & Analisis (${tbl.rows.length} Baris Data)`,
                      `Comparison & Analysis Table (${tbl.rows.length} Rows)`
                    )}
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    {tr("↔️ Geser horizontal bila layar sempit", "↔️ Scroll horizontally if narrow")}
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-2xs">
                  <table className="w-full text-left border-collapse min-w-[620px]">
                    {tbl.headers.length > 0 && (
                      <thead className="bg-slate-100/90 border-b-2 border-slate-300 text-slate-900">
                        <tr>
                          {tbl.headers.map((h, hIdx) => {
                            const align = tbl.alignments[hIdx] || "left";
                            const alignClass =
                              align === "center"
                                ? "text-center"
                                : align === "right"
                                ? "text-right"
                                : "text-left";
                            return (
                              <th
                                key={hIdx}
                                className={`py-3 px-4 font-bold text-xs uppercase tracking-wider text-slate-800 ${alignClass}`}
                              >
                                {renderInlineFormatting(h)}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                    )}
                    <tbody className="divide-y divide-slate-200">
                      {tbl.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={`transition-colors hover:bg-emerald-50/40 ${
                            rIdx % 2 === 1 ? "bg-slate-50/60" : "bg-white"
                          }`}
                        >
                          {row.map((cell, cIdx) => {
                            const align = tbl.alignments[cIdx] || "left";
                            const alignClass =
                              align === "center"
                                ? "text-center"
                                : align === "right"
                                ? "text-right"
                                : "text-left";
                            return (
                              <td
                                key={cIdx}
                                className={`py-3.5 px-4 text-slate-800 leading-relaxed align-top ${
                                  isLarge
                                    ? "text-base leading-relaxed"
                                    : "text-xs sm:text-sm leading-relaxed"
                                } ${alignClass}`}
                              >
                                {renderInlineFormatting(cell)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          }

          if (block.type === "divider") {
            return <hr key={index} className="my-5 border-slate-200" />;
          }

          return (
            <p key={index} className="text-slate-800 leading-relaxed my-2.5">
              {renderInlineFormatting(block.text || "")}
            </p>
          );
        })}
      </div>

      {/* Bottom Editorial Footer / Quick Revision Prompt */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          {tr(
            "Perlu menyesuaikan kalimat atau menambahkan poin riset Anda sendiri?",
            "Need to refine sentences or add your own research insights?"
          )}
        </span>
        <button
          type="button"
          onClick={onSwitchToEdit}
          className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{tr("Buka Mode Edit Teks", "Open Text Edit Mode")}</span>
        </button>
      </div>
        </>
      )}
    </article>
  );
};

export const DomainAiVaultPage: React.FC<DomainAiVaultPageProps> = ({
  domains,
  focusedDomain,
  onClearFocusedDomain,
  activeSubNav,
  onSubNavChange,
}) => {
  const { lang, isEn, tr } = useUiLanguage();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [threads, setThreads] = useState<DomainAiThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accessModalOpen, setAccessModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterState, setFilterState] = useState<string>("all");

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ThreadInputPayload>(() =>
    createBlankDraft(domains[0]?.domain ?? "")
  );
  const [tagsInput, setTagsInput] = useState("");
  const [activeAiTab, setActiveAiTab] = useState<AiProviderKey>("gemini");
  const [isCustomDomainMode, setIsCustomDomainMode] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [launchedAiLabel, setLaunchedAiLabel] = useState<string | null>(null);

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [synthesisModel, setSynthesisModel] = useState<
    "auto" | "gemini-helium" | "gemini-3.5-flash-lite" | "gemini-4-hydrogen"
  >("auto");
  const [synthesisModelUsed, setSynthesisModelUsed] = useState<string | null>(null);
  const [copiedSynthesisPrompt, setCopiedSynthesisPrompt] = useState(false);
  const [launchedSynthesisAi, setLaunchedSynthesisAi] = useState<string | null>(null);
  const [synthesisViewMode, setSynthesisViewMode] = useState<"webpage" | "edit">("webpage");
  const [readerFontSize, setReaderFontSize] = useState<"normal" | "large">("normal");
  const [copiedCleanSynthesis, setCopiedCleanSynthesis] = useState(false);

  const [consultations, setConsultations] = useState<ConsultationMessage[]>([]);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [consultInput, setConsultInput] = useState("");
  const [isConsulting, setIsConsulting] = useState(false);
  const [consultError, setConsultError] = useState<string | null>(null);

  const [collapsedBoxes, setCollapsedBoxes] = useState<Partial<Record<VaultBoxKey, boolean>>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VAULT_COLLAPSED_KEY);
      if (raw) return JSON.parse(raw) as Partial<Record<VaultBoxKey, boolean>>;
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [isScrolledDown, setIsScrolledDown] = useState(false);
  const [archivePinnedOpenOnScroll, setArchivePinnedOpenOnScroll] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VAULT_COLLAPSED_KEY, JSON.stringify(collapsedBoxes));
    } catch {
      // ignore storage errors
    }
  }, [collapsedBoxes]);

  useEffect(() => {
    if (!activeSubNav) return;
    const id = activeSubNav.id;
    onSubNavChange?.(id);
    if (
      id === "prompt" ||
      id === "answers" ||
      id === "synthesis" ||
      id === "consult"
    ) {
      setCollapsedBoxes((prev) => ({ ...prev, [id]: false }));
      requestAnimationFrame(() => {
        document
          .getElementById(`vault-section-${id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [activeSubNav, onSubNavChange]);

  useEffect(() => {
    const handleScrollOrResize = () => {
      const isDesktop = window.innerWidth >= 1024;
      if (!isDesktop) {
        setIsScrolledDown(false);
        return;
      }
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolledDown((prev) => {
        if (!prev && y > 160) return true;
        if (prev && y < 80) {
          setArchivePinnedOpenOnScroll(false);
          return false;
        }
        return prev;
      });
    };
    handleScrollOrResize();
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, []);

  const toggleBox = (key: VaultBoxKey) => {
    setCollapsedBoxes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const manualArchiveCollapsed = Boolean(collapsedBoxes.archive);
  const isArchiveFloatingCollapsed =
    !manualArchiveCollapsed && isScrolledDown && !archivePinnedOpenOnScroll;
  const isArchiveBodyVisible =
    !manualArchiveCollapsed && (!isScrolledDown || archivePinnedOpenOnScroll);

  const handleToggleArchiveBox = () => {
    if (manualArchiveCollapsed) {
      setCollapsedBoxes((prev) => ({ ...prev, archive: false }));
      if (isScrolledDown) setArchivePinnedOpenOnScroll(true);
      return;
    }
    if (isScrolledDown) {
      setArchivePinnedOpenOnScroll((prev) => !prev);
      return;
    }
    setCollapsedBoxes((prev) => ({ ...prev, archive: true }));
  };

  const sortedStockDomains = useMemo(
    () => [...domains].sort((a, b) => a.domain.localeCompare(b.domain)),
    [domains]
  );

  const domainCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of threads) {
      map.set(t.domain, (map.get(t.domain) ?? 0) + 1);
    }
    return map;
  }, [threads]);

  const allKnownDomains = useMemo(() => {
    const set = new Set<string>(sortedStockDomains.map((d) => d.domain));
    for (const t of threads) {
      if (t.domain) set.add(t.domain);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [sortedStockDomains, threads]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshThreadsFromCloud = async () => {
    if (!auth.currentUser) return;
    setLoadingThreads(true);
    setLoadError(null);
    try {
      const loaded = await loadUserThreads();
      setThreads(loaded);
      if (loaded.length > 0 && !selectedThreadId) {
        setSelectedThreadId(loaded[0].id);
        setDraft(threadToDraft(loaded[0]));
        setTagsInput(loaded[0].tags.join(", "));
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err ?? "");
      const isDenied =
        rawMsg.toLowerCase().includes("permission-denied") ||
        rawMsg.toLowerCase().includes("missing or insufficient permissions");
      setLoadError(
        isDenied
          ? tr(
              "Akun Google ini belum terdaftar dalam daftar akses Firestore Brankas Riset AI. Hubungi admin untuk menambahkan email Anda.",
              "This Google account is not yet on the AI Research Vault Firestore allowlist. Contact an admin to add your email."
            )
          : err instanceof Error
          ? err.message
          : tr(
              "Gagal memuat arsip dari Firebase Firestore.",
              "Failed to load archive from Firebase Firestore."
            )
      );
    } finally {
      setLoadingThreads(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void refreshThreadsFromCloud();
    } else if (authReady && !user) {
      setThreads([]);
      setSelectedThreadId(null);
      setConsultations([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (focusedDomain) {
      setFilterDomain(focusedDomain);
      const matching = threads.find((t) => t.domain === focusedDomain);
      if (matching) {
        setSelectedThreadId(matching.id);
        setDraft(threadToDraft(matching));
        setTagsInput(matching.tags.join(", "));
      } else {
        setSelectedThreadId(null);
        setDraft(createBlankDraft(focusedDomain));
        setTagsInput("");
      }
      onClearFocusedDomain?.();
    }
  }, [focusedDomain, threads, onClearFocusedDomain]);

  useEffect(() => {
    if (!user || !selectedThreadId) {
      setConsultations([]);
      return;
    }
    let cancelled = false;
    setLoadingConsultations(true);
    setConsultError(null);
    loadThreadConsultations(selectedThreadId)
      .then((msgs) => {
        if (!cancelled) setConsultations(msgs);
      })
      .catch((err) => {
        if (!cancelled) {
          setConsultError(
            err instanceof Error
              ? err.message
              : tr("Gagal memuat riwayat konsultasi.", "Failed to load consultation log.")
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingConsultations(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, selectedThreadId, tr]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (filterDomain !== "all" && t.domain !== filterDomain) return false;
      if (filterCategory !== "all" && t.category !== filterCategory) return false;
      if (filterState !== "all" && t.reviewState !== filterState) return false;
      if (!q) return true;
      return (
        t.domain.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.promptText.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        t.answerGemini.toLowerCase().includes(q) ||
        t.answerChatgpt.toLowerCase().includes(q) ||
        t.answerClaude.toLowerCase().includes(q) ||
        t.answerGrok.toLowerCase().includes(q) ||
        t.answerQwen.toLowerCase().includes(q) ||
        t.answerPerplexity.toLowerCase().includes(q) ||
        t.answerOther.toLowerCase().includes(q) ||
        t.geminiSynthesis.toLowerCase().includes(q) ||
        t.personalNotes.toLowerCase().includes(q)
      );
    });
  }, [threads, searchQuery, filterDomain, filterCategory, filterState]);

  const activeThreadSummary = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  const handleLogin = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : tr(
              "Login Google dibatalkan atau pop-up diblokir browser.",
              "Google Sign-In was cancelled or pop-up blocked."
            )
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutFirebase();
    setThreads([]);
    setSelectedThreadId(null);
    setConsultations([]);
  };

  const handleSelectThread = (item: DomainAiThread) => {
    setSelectedThreadId(item.id);
    setDraft(threadToDraft(item));
    setTagsInput(item.tags.join(", "));
    setSaveMessage(null);
    setSaveError(null);
    setSynthesisError(null);
    setConsultError(null);
    setConfirmDeleteId(null);
    const known = sortedStockDomains.some((d) => d.domain === item.domain);
    setIsCustomDomainMode(!known && item.domain.length > 0);
    if (item.geminiSynthesis && item.geminiSynthesis.trim().length > 0) {
      setSynthesisViewMode("webpage");
    } else {
      setSynthesisViewMode("edit");
    }
  };

  const handleStartNewThread = (prefillDomain?: string) => {
    const targetDomain =
      prefillDomain ||
      (filterDomain !== "all" ? filterDomain : sortedStockDomains[0]?.domain ?? "");
    setSelectedThreadId(null);
    setDraft(createBlankDraft(targetDomain));
    setTagsInput("");
    setConsultations([]);
    setSaveMessage(null);
    setSaveError(null);
    setSynthesisError(null);
    setConsultError(null);
    setConfirmDeleteId(null);
    setSynthesisViewMode("edit");
    const known = sortedStockDomains.some((d) => d.domain === targetDomain);
    setIsCustomDomainMode(!known && targetDomain.length > 0);
  };

  const parseTags = (raw: string): string[] =>
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

  const persistCurrentDraft = async (
    overridePayload?: Partial<ThreadInputPayload>
  ): Promise<string | null> => {
    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    const payload: ThreadInputPayload = {
      ...draft,
      ...overridePayload,
      tags: overridePayload?.tags ?? parseTags(tagsInput),
    };

    try {
      if (selectedThreadId) {
        await updateDomainThread(selectedThreadId, payload);
        const nowIso = new Date().toISOString();
        setThreads((prev) =>
          prev
            .map((t) =>
              t.id === selectedThreadId
                ? { ...t, ...payload, updatedAtIso: nowIso }
                : t
            )
            .sort(
              (a, b) =>
                new Date(b.updatedAtIso).getTime() -
                new Date(a.updatedAtIso).getTime()
            )
        );
        setDraft(payload);
        setSaveMessage(tr("Tersimpan ke Firebase Cloud.", "Saved to Firebase Cloud."));
        return selectedThreadId;
      } else {
        const created = await createDomainThread(payload);
        setThreads((prev) => [created, ...prev]);
        setSelectedThreadId(created.id);
        setDraft(threadToDraft(created));
        setSaveMessage(
          tr("Arsip baru tersimpan ke Firebase Cloud.", "New archive saved to Firebase Cloud.")
        );
        return created.id;
      }
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : tr("Gagal menyimpan ke Firebase Cloud.", "Failed to save to Firebase Cloud.")
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!selectedThreadId) return;
    setIsDeleting(true);
    setSaveError(null);
    try {
      const deletedId = selectedThreadId;
      await deleteDomainThread(deletedId);
      const remaining = threads.filter((t) => t.id !== deletedId);
      setThreads(remaining);
      setConfirmDeleteId(null);
      if (remaining.length > 0) {
        handleSelectThread(remaining[0]);
      } else {
        handleStartNewThread();
      }
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : tr("Gagal menghapus thread.", "Failed to delete thread.")
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    const activeTabMeta = AI_PROVIDER_TABS.find((t) => t.key === activeAiTab);
    if (!activeTabMeta) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setDraft((prev) => ({
          ...prev,
          [activeTabMeta.field]: text,
        }));
      }
    } catch {
      setSaveError(
        tr(
          "Browser membatasi akses clipboard otomatis. Silakan tempel manual dengan Ctrl+V.",
          "Browser blocked clipboard read. Please paste manually with Ctrl+V."
        )
      );
    }
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(draft.promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleSynthesizeWithGemini = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setSynthesisError(
        tr(
          "Silakan login dengan akun Google Anda terlebih dahulu untuk menjalankan sintesis AI.",
          "Please sign in with your Google account first to run AI synthesis."
        )
      );
      return;
    }

    setIsSynthesizing(true);
    setSynthesisError(null);
    try {
      const idToken = await currentUser.getIdToken();
      const response = await fetch("/api/vault/synthesize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          domain: draft.domain,
          title: draft.title || tr(`Riset ${draft.domain}`, `Research: ${draft.domain}`),
          promptText: draft.promptText,
          answers: {
            gemini: draft.answerGemini,
            chatgpt: draft.answerChatgpt,
            claude: draft.answerClaude,
            grok: draft.answerGrok,
            qwen: draft.answerQwen,
            perplexity: draft.answerPerplexity,
            other: draft.answerOther,
          },
          personalNotes: draft.personalNotes,
          language: lang,
          preferredModel:
            synthesisModel === "auto" ? undefined : synthesisModel,
        }),
      });
      const data = (await response.json()) as {
        synthesisText?: string;
        modelUsed?: string;
        error?: string;
      };
      if (!response.ok || !data.synthesisText) {
        throw new Error(
          data.error ||
            tr("Gagal melakukan sintesis dengan Gemini.", "Failed to synthesize with Gemini.")
        );
      }
      const nextState: AiThreadReviewState =
        draft.reviewState === "pending" ? "synthesized" : draft.reviewState;
      const nextTitle =
        draft.title.trim() || `${tr("Riset AI", "AI Research")}: ${draft.domain}`;

      setSynthesisModelUsed(data.modelUsed || null);
      setDraft((prev) => ({
        ...prev,
        title: nextTitle,
        geminiSynthesis: data.synthesisText!,
        reviewState: nextState,
      }));
      setSynthesisViewMode("webpage");
      await persistCurrentDraft({
        title: nextTitle,
        geminiSynthesis: data.synthesisText,
        reviewState: nextState,
      });
    } catch (err) {
      setSynthesisError(
        err instanceof Error
          ? err.message
          : tr("Gagal memproses sintesis Gemini.", "Failed to process Gemini synthesis.")
      );
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCopyCleanSynthesis = async () => {
    if (!draft.geminiSynthesis) return;
    try {
      await navigator.clipboard.writeText(draft.geminiSynthesis);
      setCopiedCleanSynthesis(true);
      setTimeout(() => setCopiedCleanSynthesis(false), 2000);
    } catch {
      // Fallback ignore
    }
  };

  const handleCopySynthesisPrompt = async () => {
    const prompt = buildComparativePrompt(draft, lang);
    await navigator.clipboard.writeText(prompt);
    setCopiedSynthesisPrompt(true);
    setTimeout(() => setCopiedSynthesisPrompt(false), 2000);
  };

  const handleRunLocalSynthesis = async () => {
    setSynthesisError(null);
    const localResult = buildLocalHeuristicSynthesis(draft, lang);
    const nextState: AiThreadReviewState =
      draft.reviewState === "pending" ? "synthesized" : draft.reviewState;
    const nextTitle =
      draft.title.trim() || `${tr("Riset AI", "AI Research")}: ${draft.domain}`;

    setDraft((prev) => ({
      ...prev,
      title: nextTitle,
      geminiSynthesis: localResult,
      reviewState: nextState,
    }));
    setSynthesisViewMode("webpage");
    await persistCurrentDraft({
      title: nextTitle,
      geminiSynthesis: localResult,
      reviewState: nextState,
    });
  };

  const handleSendConsultation = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const question = consultInput.trim();
    if (!question || isConsulting) return;

    setConsultError(null);
    setIsConsulting(true);

    try {
      let threadId = selectedThreadId;
      if (!threadId) {
        const autoTitle =
          draft.title.trim() || `${tr("Riset AI", "AI Research")}: ${draft.domain}`;
        threadId = await persistCurrentDraft({ title: autoTitle });
        if (!threadId) {
          setIsConsulting(false);
          return;
        }
      }

      const currentUser = auth.currentUser;
      if (!currentUser) {
        setConsultError(
          tr(
            "Silakan login dengan akun Google Anda terlebih dahulu untuk mengirim pertanyaan konsultasi.",
            "Please sign in with your Google account first to send a consultation question."
          )
        );
        setIsConsulting(false);
        return;
      }
      const idToken = await currentUser.getIdToken();

      const response = await fetch("/api/vault/consult", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          domain: draft.domain,
          title: draft.title,
          promptText: draft.promptText,
          answers: {
            gemini: draft.answerGemini,
            chatgpt: draft.answerChatgpt,
            claude: draft.answerClaude,
            grok: draft.answerGrok,
            qwen: draft.answerQwen,
            perplexity: draft.answerPerplexity,
            other: draft.answerOther,
          },
          geminiSynthesis: draft.geminiSynthesis,
          personalNotes: draft.personalNotes,
          history: consultations.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          question,
          language: lang,
          preferredModel:
            synthesisModel === "auto" ? undefined : synthesisModel,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            tr("Gemini tidak dapat menjawab saat ini.", "Gemini could not answer right now.")
        );
      }

      const savedUserMsg = await addConsultationMessage(threadId, "user", question);
      const savedGeminiMsg = await addConsultationMessage(
        threadId,
        "gemini",
        data.reply
      );
      setConsultations((prev) => [...prev, savedUserMsg, savedGeminiMsg]);
      setConsultInput("");
    } catch (err) {
      setConsultError(
        err instanceof Error
          ? err.message
          : tr("Gagal mengirim konsultasi lanjutan.", "Failed to send follow-up consultation.")
      );
    } finally {
      setIsConsulting(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(threads, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `domain-ai-vault-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyThreadMarkdown = async () => {
    const lines: string[] = [
      `# ${draft.domain} — ${draft.title || "(Tanpa Judul)"}`,
      `- Kategori: ${draft.category}`,
      `- Status: ${draft.reviewState}`,
      `- Tags: ${parseTags(tagsInput).join(", ") || "-"}`,
      "",
      `## Pertanyaan / Prompt`,
      draft.promptText || "-",
      "",
    ];
    for (const tab of AI_PROVIDER_TABS) {
      const ans = draft[tab.field].trim();
      if (ans) {
        lines.push(`## Jawaban ${tab.label}`, ans, "");
      }
    }
    if (draft.geminiSynthesis.trim()) {
      lines.push("## Sintesis Multi-AI (Gemini)", draft.geminiSynthesis, "");
    }
    if (draft.personalNotes.trim()) {
      lines.push("## Catatan Pribadi & Keputusan", draft.personalNotes, "");
    }
    if (consultations.length > 0) {
      lines.push("## Konsultasi Lanjutan Gemini");
      for (const msg of consultations) {
        lines.push(
          `**${msg.role === "user" ? "Anda" : "Gemini"}**: ${msg.content}`,
          ""
        );
      }
    }
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 1800);
  };

  if (!authReady) {
    return (
      <div className="w-full bg-white border border-slate-200 rounded-lg p-8 flex items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        <span>
          {tr(
            "Memeriksa sesi Firebase Cloud Anda...",
            "Checking your Firebase Cloud session..."
          )}
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full space-y-6">
        <div className="w-full bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg shrink-0">
            <Cloud className="w-6 h-6 text-emerald-700" />
          </div>
          <div className="space-y-2 max-w-3xl">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {tr(
                "Brankas Riset & Diskusi Multi-AI per Domain (Firebase Cloud)",
                "Per-Domain Multi-AI Research Vault (Firebase Cloud)"
              )}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {tr(
                "Simpan seluruh prompt, tempel jawaban berbeda-beda dari Gemini, ChatGPT, Claude, Grok, Qwen, dan Perplexity berdasarkan nama domain Anda (217+ stok domain). Semua catatan tersinkron aman di cloud pribadi Anda agar tidak perlu bertanya ulang dua kali—cukup cari kata kunci, bandingkan otomatis dengan Gemini, dan lanjutkan konsultasi kapan saja.",
                "Store prompts and paste answers from Gemini, ChatGPT, Claude, Grok, Qwen, and Perplexity organized by your domain name (217+ stock domains). Synced privately to your cloud vault so you never ask the same question twice—search across all archives, synthesize differences with Gemini, and continue follow-up consultations anytime."
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              {tr("1. Terikat Nama Domain", "1. Tied to Each Domain")}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                "Setiap domain punya banyak topik riset berisi 7 slot jawaban AI dan catatan perenungan Anda sendiri.",
                "Each domain holds unlimited topic threads with 7 AI answer slots and your own reflection notes."
              )}
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              {tr("2. Pencarian Lintas Arsip", "2. Cross-Archive Instant Search")}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                "Cari kata kunci di seluruh domain, pertanyaan, maupun isi jawaban AI lama dalam hitungan detik.",
                "Search keywords across all domains, prompts, and pasted AI replies in seconds."
              )}
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              {tr("3. Sintesis & Konsultasi Gemini", "3. Gemini Synthesis & Follow-Up")}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                "Bandingkan persamaan, kontradiksi, dan blind spot antar-AI dalam 1 klik lalu diskusi lanjut.",
                "Compare consensus, contradictions, and blind spots across AI replies in 1 click, then ask follow-ups."
              )}
            </p>
          </div>
        </div>

        {authNotice && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authNotice}</span>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleLogin}
            disabled={isSigningIn}
            className="inline-flex items-center gap-3 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md shadow-xs transition-colors disabled:opacity-60"
          >
            <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>
              {isSigningIn
                ? tr("Menghubungkan ke Google...", "Connecting to Google...")
                : tr("Masuk dengan Google (Sign in with Google)", "Sign in with Google")}
            </span>
          </button>
          <span className="text-xs text-slate-500">
            {tr(
              "Data disimpan privat di Firebase Firestore sesuai UID akun Google Anda.",
              "Data is stored privately in Firebase Firestore scoped to your Google UID."
            )}
          </span>
        </div>
        </div>
        <ToolTheorySection moduleId="vault" />
      </div>
    );
  }

  const activeTabMeta =
    AI_PROVIDER_TABS.find((t) => t.key === activeAiTab) ?? AI_PROVIDER_TABS[0];
  const filledCountCurrent = countFilledAnswers(draft);
  const queryLower = searchQuery.trim().toLowerCase();

  return (
    <div className="w-full space-y-5">
      {/* Header & Global Search Bar */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div
          onClick={() => toggleBox("header")}
          className={`px-5 ${
            collapsedBoxes.header ? "py-3.5" : "pt-5 pb-4 border-b border-slate-100"
          } flex flex-wrap items-start justify-between gap-3 cursor-pointer select-none`}
        >
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <FolderSearch className="w-5 h-5 text-emerald-700 shrink-0" />
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
                {tr("Brankas Riset & Diskusi Multi-AI", "Domain AI Research Vault")}
              </h1>
            </div>
            {!collapsedBoxes.header && (
              <p className="text-xs text-slate-500">
                {tr("Akun Cloud:", "Cloud Account:")}{" "}
                <span className="font-medium text-slate-700">{user.email}</span>
                {" · "}
                <span className="tabular-nums">
                  {threads.length} {tr("thread tersimpan", "saved threads")}
                </span>
                {" · "}
                <span className="tabular-nums">
                  {domainCounts.size} {tr("domain memiliki catatan", "domains documented")}
                </span>
              </p>
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {!collapsedBoxes.header && (
              <>
                <button
                  type="button"
                  onClick={() => handleStartNewThread()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr("Catatan Riset Baru", "New Research Thread")}</span>
                </button>
                <button
                  type="button"
                  onClick={refreshThreadsFromCloud}
                  disabled={loadingThreads}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingThreads ? "animate-spin" : ""}`} />
                  <span>{tr("Muat Ulang", "Refresh")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  disabled={threads.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr("Backup JSON", "Backup JSON")}</span>
                </button>
                {isCoreAdminEmail(user.email) && (
                  <button
                    type="button"
                    onClick={() => setAccessModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{tr("Kelola Akses", "Manage Access")}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 bg-slate-100 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tr("Keluar", "Sign Out")}</span>
                </button>
              </>
            )}
            <WpBoxToggleButton
              collapsed={Boolean(collapsedBoxes.header)}
              onToggle={() => toggleBox("header")}
              isEn={isEn}
              labelId="Header & Filter"
              labelEn="Header & Filters"
            />
          </div>
        </div>

        {/* Search + Filter Strip */}
        {!collapsedBoxes.header && (
          <div className="p-5 pt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr(
                    "Cari lintas semua domain, prompt, jawaban AI, atau catatan...",
                    "Search across all domains, prompts, AI answers, or notes..."
                  )}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={filterDomain}
                  onChange={(e) => setFilterDomain(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="all">
                    {tr(
                      `Semua Domain (${allKnownDomains.length})`,
                      `All Domains (${allKnownDomains.length})`
                    )}
                  </option>
                  {allKnownDomains.map((dom) => {
                    const cnt = domainCounts.get(dom) ?? 0;
                    return (
                      <option key={dom} value={dom}>
                        {cnt > 0 ? `${dom} (${cnt})` : dom}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="all">{tr("Semua Topik", "All Topics")}</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {isEn ? c.labelEn : c.labelId}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  <option value="all">{tr("Semua Status", "All Stages")}</option>
                  {REVIEW_STATE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {isEn ? s.labelEn : s.labelId}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loadError}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List Panel (Auto-folds & floats sticky on scroll down, or full-width collapsed bar when manually folded) */}
        <aside
          className={`bg-white border border-slate-200 rounded-lg overflow-hidden transition-all duration-200 lg:sticky lg:top-[4.75rem] lg:z-20 ${
            manualArchiveCollapsed
              ? "lg:col-span-12"
              : "lg:col-span-4"
          } ${
            isArchiveFloatingCollapsed
              ? "shadow-lg border-slate-300"
              : isScrolledDown && isArchiveBodyVisible
              ? "shadow-xl border-slate-300"
              : ""
          }`}
        >
          <div
            onClick={handleToggleArchiveBox}
            className={`px-4 py-2.5 flex items-center justify-between gap-2 bg-slate-50 cursor-pointer select-none ${
              isArchiveBodyVisible ? "border-b border-slate-200" : ""
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-800 tabular-nums shrink-0">
                {tr("Daftar Arsip", "Archive List")} ({filteredThreads.length})
              </span>
              {!isArchiveBodyVisible && (activeThreadSummary || draft.domain) && (
                <span className="text-[11px] text-emerald-700 font-medium truncate">
                  · {activeThreadSummary?.domain || draft.domain}
                </span>
              )}
              {isArchiveFloatingCollapsed && (
                <span className="hidden sm:inline text-[11px] text-slate-400 shrink-0">
                  {tr("(melayang)", "(floating)")}
                </span>
              )}
            </div>

            <div
              className="flex items-center gap-1 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {filterDomain !== "all" && isArchiveBodyVisible && (
                <button
                  type="button"
                  onClick={() => handleStartNewThread(filterDomain)}
                  className="text-xs font-medium text-emerald-700 hover:underline whitespace-nowrap mr-1"
                >
                  + {filterDomain}
                </button>
              )}
              <WpBoxToggleButton
                collapsed={!isArchiveBodyVisible}
                onToggle={handleToggleArchiveBox}
                isEn={isEn}
                labelId="Daftar Arsip"
                labelEn="Archive List"
              />
            </div>
          </div>

          {isArchiveBodyVisible && (
            <>
              {loadingThreads ? (
                <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>{tr("Memuat dari Firestore...", "Loading from Firestore...")}</span>
                </div>
              ) : filteredThreads.length === 0 ? (
                <div className="p-6 space-y-3 text-center">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {threads.length === 0
                      ? tr(
                          "Belum ada diskusi AI yang diarsipkan. Pilih domain di panel kanan, tempel prompt & jawaban AI lalu simpan ke cloud.",
                          "No archived AI discussions yet. Pick a domain on the right, paste your prompt & AI replies, and save to cloud."
                        )
                      : tr(
                          "Tidak ada arsip yang cocok dengan filter atau kata kunci pencarian.",
                          "No archived threads match your current filter or search query."
                        )}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleStartNewThread(filterDomain !== "all" ? filterDomain : undefined)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {filterDomain !== "all"
                        ? tr(`Mulai Arsip ${filterDomain}`, `Start ${filterDomain} Archive`)
                        : tr("Buat Arsip Pertama", "Create First Archive")}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 max-h-[68vh] overflow-y-auto">
                  {filteredThreads.map((item) => {
                    const isSelected = selectedThreadId === item.id;
                    const filledCount = countFilledAnswers(item);
                    const stateLabel =
                      REVIEW_STATE_OPTIONS.find((s) => s.value === item.reviewState);
                    const snippet = queryLower ? findMatchSnippet(item, queryLower) : null;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectThread(item)}
                        className={`w-full text-left px-4 py-3.5 transition-colors block ${
                          isSelected
                            ? "bg-emerald-50/70"
                            : "bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-emerald-700 truncate">
                            {item.domain}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums shrink-0">
                            {filledCount}/7 AI
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 line-clamp-2 mb-1">
                          {item.title}
                        </p>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                          <span>
                            {stateLabel
                              ? isEn
                                ? stateLabel.labelEn
                                : stateLabel.labelId
                              : item.reviewState}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(item.updatedAtIso).toLocaleDateString(
                              isEn ? "en-US" : "id-ID",
                              { day: "2-digit", month: "short", year: "2-digit" }
                            )}
                          </span>
                        </div>
                        {snippet && (
                          <p className="mt-1.5 text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded truncate">
                            {snippet}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </aside>

        {/* Right Detail Workspace */}
        <div
          className={`space-y-5 min-w-0 transition-all duration-200 ${
            manualArchiveCollapsed ? "lg:col-span-12" : "lg:col-span-8"
          }`}
        >
          {/* Metadata & Actions Card */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div
              onClick={() => toggleBox("meta")}
              className={`px-5 ${
                collapsedBoxes.meta ? "py-3.5" : "py-4 border-b border-slate-200"
              } flex flex-wrap items-center justify-between gap-3 cursor-pointer select-none`}
            >
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-slate-900 truncate">
                  {selectedThreadId
                    ? tr("Detail Arsip Diskusi Domain", "Domain Discussion Archive Detail")
                    : tr("Draft Arsip Diskusi Baru", "New Discussion Archive Draft")}
                  {collapsedBoxes.meta && draft.domain && (
                    <span className="ml-2 text-xs font-normal text-emerald-700">
                      · {draft.domain}
                    </span>
                  )}
                </h2>
                {!collapsedBoxes.meta && (
                  <p className="text-xs text-slate-500">
                    {tr(
                      "Simpan dulu semua jawaban AI di sini, lalu renungkan atau sintesis kapan sempat.",
                      "Save all AI answers here first, then reflect or synthesize whenever ready."
                    )}
                  </p>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-2 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleCopyThreadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                >
                  {copiedMarkdown ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{tr("Markdown Tersalin", "Copied Markdown")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{tr("Salin Markdown", "Copy Markdown")}</span>
                    </>
                  )}
                </button>

                {selectedThreadId && confirmDeleteId !== selectedThreadId && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedThreadId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{tr("Hapus", "Delete")}</span>
                  </button>
                )}

                {selectedThreadId && confirmDeleteId === selectedThreadId && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDeleteCurrent}
                      disabled={isDeleting}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap disabled:opacity-60"
                    >
                      {isDeleting
                        ? tr("Menghapus...", "Deleting...")
                        : tr("Konfirmasi Hapus", "Confirm Delete")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                    >
                      {tr("Batal", "Cancel")}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void persistCurrentDraft()}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSaving
                      ? tr("Menyimpan...", "Saving...")
                      : tr("Simpan ke Cloud", "Save to Cloud")}
                  </span>
                </button>
                <WpBoxToggleButton
                  collapsed={Boolean(collapsedBoxes.meta)}
                  onToggle={() => toggleBox("meta")}
                  isEn={isEn}
                  labelId="Detail Arsip"
                  labelEn="Archive Detail"
                />
              </div>
            </div>

            {!collapsedBoxes.meta && (
              <div className="p-5 pt-4 space-y-4">

            {saveError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}
            {saveMessage && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    {tr("Domain Terkait", "Target Domain")}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomDomainMode((prev) => !prev)}
                    className="text-xs font-medium text-emerald-700 hover:underline"
                  >
                    {isCustomDomainMode
                      ? tr("Pilih dari 217+ Stok", "Pick from 217+ Stock")
                      : tr("Ketik Domain Manual", "Type Custom Domain")}
                  </button>
                </div>
                {isCustomDomainMode ? (
                  <input
                    type="text"
                    value={draft.domain}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, domain: e.target.value }))
                    }
                    placeholder={tr("contoh: calculator.my.id", "e.g., calculator.com")}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                ) : (
                  <select
                    value={draft.domain}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, domain: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  >
                    {!sortedStockDomains.some((d) => d.domain === draft.domain) &&
                      draft.domain && (
                        <option value={draft.domain}>{draft.domain}</option>
                      )}
                    {sortedStockDomains.map((d) => (
                      <option key={d.domain} value={d.domain}>
                        {d.domain} ({d.niche})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Judul Topik / Pertanyaan Singkat", "Topic / Short Title")}
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder={tr(
                    "Contoh: Validasi Konsep Micro-Tool & Risiko AdSense",
                    "Example: Micro-Tool Concept & AdSense Risk Check"
                  )}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Kategori Riset", "Research Category")}
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      category: e.target.value as AiThreadCategory,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {isEn ? c.labelEn : c.labelId}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Status Perenungan", "Reflection Stage")}
                </label>
                <select
                  value={draft.reviewState}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      reviewState: e.target.value as AiThreadReviewState,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                >
                  {REVIEW_STATE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {isEn ? s.labelEn : s.labelId}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr("Tag Pencarian (pisah koma)", "Search Tags (comma separated)")}
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="adsense, kalkulator, ymyl"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
              </div>
            </div>
              </div>
            )}
          </section>

          {/* Prompt & Quick AI Launcher */}
          <section
            id="vault-section-prompt"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <div
              onClick={() => toggleBox("prompt")}
              className={`px-5 ${
                collapsedBoxes.prompt ? "py-3.5" : "py-4 border-b border-slate-100"
              } flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none`}
            >
              <label className="text-xs font-semibold text-slate-800 cursor-pointer truncate">
                {tr("1. Prompt / Pertanyaan yang Anda Kirim ke AI", "1. Prompt / Question Sent to AIs")}
              </label>
              <div
                className="flex items-center gap-1.5 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{tr("Prompt Tersalin", "Copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{tr("Salin Prompt", "Copy Prompt")}</span>
                    </>
                  )}
                </button>
                <WpBoxToggleButton
                  collapsed={Boolean(collapsedBoxes.prompt)}
                  onToggle={() => toggleBox("prompt")}
                  isEn={isEn}
                  labelId="Prompt"
                  labelEn="Prompt"
                />
              </div>
            </div>

            {!collapsedBoxes.prompt && (
              <div className="p-5 pt-4 space-y-3">

            <textarea
              rows={4}
              value={draft.promptText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, promptText: e.target.value }))
              }
              placeholder={tr(
                "Tempel prompt dari modul Analisis Domain / Instruksi Harian di sini agar Anda selalu ingat pertanyaan aslinya...",
                "Paste the prompt you asked from Domain Analyzer / Daily Instructions here so you never forget the exact question..."
              )}
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
            />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500">
                {tr("Buka AI (otomatis salin prompt):", "Open AI (auto-copies prompt):")}
              </span>
              {AI_PROVIDER_TABS.filter((t) => t.hrefBuilder).map((ai) => (
                <a
                  key={ai.key}
                  href={ai.hrefBuilder!(draft.promptText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(draft.promptText);
                      setLaunchedAiLabel(ai.label);
                      setTimeout(() => setLaunchedAiLabel(null), 2500);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{ai.label}</span>
                </a>
              ))}
              {launchedAiLabel && (
                <span className="text-xs font-medium text-emerald-700">
                  {tr(
                    `Prompt disalin untuk ${launchedAiLabel}`,
                    `Prompt copied for ${launchedAiLabel}`
                  )}
                </span>
              )}
            </div>
              </div>
            )}
          </section>

          {/* Multi-AI Response Slots */}
          <section
            id="vault-section-answers"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <div
              onClick={() => toggleBox("answers")}
              className={`px-5 ${
                collapsedBoxes.answers ? "py-3.5" : "py-4 border-b border-slate-100"
              } flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none`}
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-xs font-semibold text-slate-800 truncate">
                  {tr(
                    `2. Kumpulan Jawaban AI (${filledCountCurrent}/7 terisi)`,
                    `2. Collected AI Responses (${filledCountCurrent}/7 filled)`
                  )}
                </h3>
                {!collapsedBoxes.answers && (
                  <p className="text-xs text-slate-500">
                    {tr(
                      "Pilih tab AI lalu tempel seluruh jawabannya. Jawaban tidak langsung hilang meski belum Anda proses.",
                      "Pick an AI tab and paste its full answer. Stored safely until you are ready to synthesize."
                    )}
                  </p>
                )}
              </div>
              <div
                className="flex items-center gap-1.5 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {!collapsedBoxes.answers && (
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>{tr("Tempel dari Clipboard", "Paste from Clipboard")}</span>
                  </button>
                )}
                <WpBoxToggleButton
                  collapsed={Boolean(collapsedBoxes.answers)}
                  onToggle={() => toggleBox("answers")}
                  isEn={isEn}
                  labelId="Kumpulan Jawaban AI"
                  labelEn="Collected AI Responses"
                />
              </div>
            </div>

            {!collapsedBoxes.answers && (
              <div className="p-5 pt-4 space-y-4">

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
              {AI_PROVIDER_TABS.map((tab) => {
                const hasContent = draft[tab.field].trim().length > 0;
                const isActive = activeAiTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveAiTab(tab.key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                      isActive
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {hasContent && (
                      <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {tr("Slot Jawaban:", "Response Slot:")}{" "}
                  <strong className="text-slate-800">{activeTabMeta.label}</strong>
                </span>
                <span className="tabular-nums">
                  {draft[activeTabMeta.field].length.toLocaleString()} / 50,000{" "}
                  {tr("karakter", "chars")}
                </span>
              </div>
              <textarea
                rows={9}
                value={draft[activeTabMeta.field]}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    [activeTabMeta.field]: e.target.value,
                  }))
                }
                placeholder={tr(
                  `Tempel jawaban lengkap dari ${activeTabMeta.label} untuk domain ${draft.domain || "ini"} di sini...`,
                  `Paste the full response from ${activeTabMeta.label} for ${draft.domain || "this domain"} here...`
                )}
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
              />
            </div>
              </div>
            )}
          </section>

          {/* Gemini Synthesis & Personal Reflection */}
          <section
            id="vault-section-synthesis"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <div
              onClick={() => toggleBox("synthesis")}
              className={`px-5 ${
                collapsedBoxes.synthesis ? "py-3.5" : "py-4 border-b border-slate-100"
              } flex items-start justify-between gap-3 cursor-pointer select-none`}
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-xs font-semibold text-slate-800 flex flex-wrap items-center gap-2">
                  <span>
                    {tr(
                      "3. Sintesis Perbandingan Multi-AI & Catatan Perenungan",
                      "3. Multi-AI Synthesis & Reflection Notes"
                    )}
                  </span>
                  {synthesisModelUsed && (
                    <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      {synthesisModelUsed}
                    </span>
                  )}
                </h3>
                {!collapsedBoxes.synthesis && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr(
                      "Bandingkan persamaan, kontradiksi, dan blind spot dari semua jawaban AI yang sudah Anda tempel.",
                      "Compare consensus, sharp contradictions, and blind spots across all pasted AI replies."
                    )}
                  </p>
                )}
              </div>

              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <WpBoxToggleButton
                  collapsed={Boolean(collapsedBoxes.synthesis)}
                  onToggle={() => toggleBox("synthesis")}
                  isEn={isEn}
                  labelId="Sintesis Multi-AI"
                  labelEn="Multi-AI Synthesis"
                />
              </div>
            </div>

            {!collapsedBoxes.synthesis && (
              <div className="p-5 pt-4 space-y-4">
              {/* Action Toolbar with Fallbacks */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Model Selector */}
                <select
                  value={synthesisModel}
                  onChange={(e) =>
                    setSynthesisModel(
                      e.target.value as
                        | "auto"
                        | "gemini-helium"
                        | "gemini-3.5-flash-lite"
                        | "gemini-4-hydrogen"
                    )
                  }
                  className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  title={tr(
                    "Pilih model Gemini atau gunakan Auto-Failover untuk melewati 503 lonjakan antrean",
                    "Choose Gemini model or use Auto-Failover to bypass 503 high-demand spikes"
                  )}
                >
                  <option value="auto">
                    {tr(
                      "Auto-Failover (Helium + Lite + Hydrogen)",
                      "Auto-Failover (Helium + Lite + Hydrogen)"
                    )}
                  </option>
                  <option value="gemini-helium">
                    {tr(
                      "Gemini 4 Flash / Helium (Ultra Cepat & Stabil)",
                      "Gemini 4 Flash / Helium (Ultra Fast & Stable)"
                    )}
                  </option>
                  <option value="gemini-3.5-flash-lite">
                    {tr(
                      "Gemini Flash Lite (Paling Ringan)",
                      "Gemini Flash Lite (Lightweight)"
                    )}
                  </option>
                  <option value="gemini-4-hydrogen">
                    {tr(
                      "Gemini 4 Hydrogen (Deep Reasoning)",
                      "Gemini 4 Hydrogen (Deep Reasoning)"
                    )}
                  </option>
                </select>

                {/* Primary Action: Gemini Synthesis */}
                <button
                  type="button"
                  onClick={handleSynthesizeWithGemini}
                  disabled={isSynthesizing || filledCountCurrent === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {isSynthesizing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSynthesizing
                      ? tr("Menyintesis...", "Synthesizing...")
                      : tr(
                          "Bandingkan & Sintesis (Gemini)",
                          "Compare & Synthesize (Gemini)"
                        )}
                  </span>
                </button>

                {/* Alternative 1: Copy Comparative Prompt to External AI */}
                <button
                  type="button"
                  onClick={handleCopySynthesisPrompt}
                  disabled={filledCountCurrent === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  title={tr(
                    "Salin prompt komparatif lengkap berisi semua jawaban AI untuk dikirim ke ChatGPT, Claude, atau Perplexity",
                    "Copy complete comparative prompt containing all AI answers to paste into ChatGPT, Claude, or Perplexity"
                  )}
                >
                  {copiedSynthesisPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{tr("Prompt Tersalin!", "Prompt Copied!")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          "Salin Prompt Pembanding",
                          "Copy Comparative Prompt"
                        )}
                      </span>
                    </>
                  )}
                </button>

                {/* Alternative 2: Local Zero-API Instant Heuristic Synthesis */}
                <button
                  type="button"
                  onClick={handleRunLocalSynthesis}
                  disabled={filledCountCurrent === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  title={tr(
                    "Ekstrak perbandingan dan statistik langsung di browser tanpa API — 100% bebas dari error 503 atau antrean",
                    "Extract comparison and stats right in the browser without any API — 100% immune to 503 errors or queues"
                  )}
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {tr(
                      "Rangkum Cepat Lokal (0 API)",
                      "Local Summary (0 API)"
                    )}
                  </span>
                </button>
              </div>

            {/* Quick External AI Shortcut Strip for Comparative Synthesis */}
            {filledCountCurrent > 0 && (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 font-medium">
                  {tr(
                    "Buka AI luar untuk sintesis alternatif (otomatis menyalin prompt pembanding saat diklik):",
                    "Open external AI for alternative synthesis (auto-copies comparative prompt on click):"
                  )}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      name: "ChatGPT",
                      buildHref: (p: string) =>
                        `https://chatgpt.com/?q=${encodeURIComponent(p.slice(0, 1400))}`,
                    },
                    {
                      name: "Claude",
                      buildHref: (p: string) =>
                        `https://claude.ai/new?q=${encodeURIComponent(p.slice(0, 1400))}`,
                    },
                    {
                      name: "Perplexity",
                      buildHref: (p: string) =>
                        `https://www.perplexity.ai/search?q=${encodeURIComponent(p.slice(0, 1400))}`,
                    },
                    {
                      name: "Grok",
                      buildHref: (p: string) =>
                        `https://grok.com/?q=${encodeURIComponent(p.slice(0, 1400))}`,
                    },
                    {
                      name: "Gemini Web",
                      buildHref: () => "https://gemini.google.com/app",
                    },
                  ].map((ext) => (
                    <a
                      key={ext.name}
                      href={ext.buildHref(buildComparativePrompt(draft, lang))}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={async () => {
                        const prompt = buildComparativePrompt(draft, lang);
                        await navigator.clipboard.writeText(prompt);
                        setLaunchedSynthesisAi(ext.name);
                        setTimeout(() => setLaunchedSynthesisAi(null), 2500);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 font-medium text-slate-700 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{ext.name}</span>
                    </a>
                  ))}
                </div>
                {launchedSynthesisAi && (
                  <span className="w-full text-right text-emerald-700 font-medium">
                    {tr(
                      `Prompt pembanding telah disalin untuk ${launchedSynthesisAi} — tinggal tekan Ctrl+V di chatbox`,
                      `Comparative prompt copied for ${launchedSynthesisAi} — simply press Ctrl+V in the chatbox`
                    )}
                  </span>
                )}
              </div>
            )}

            {synthesisError && (
              <div className="space-y-2">
                <AiErrorNotice
                  message={synthesisError}
                  onRetry={() => void handleSynthesizeWithGemini()}
                  isRetrying={isSynthesizing}
                  onDismiss={() => setSynthesisError(null)}
                />
                <div className="flex flex-wrap items-center gap-2 pl-1">
                  <button
                    type="button"
                    onClick={handleCopySynthesisPrompt}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded shadow-xs cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>
                      {tr(
                        "Salin Prompt & Buka ChatGPT / Claude",
                        "Copy Prompt & Open ChatGPT / Claude"
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunLocalSynthesis}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-emerald-700" />
                    <span>
                      {tr(
                        "Gunakan Rangkuman Cepat Lokal (0 API)",
                        "Use Instant Local Summary (0 API)"
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSynthesisModel("gemini-helium");
                      setTimeout(() => void handleSynthesizeWithGemini(), 50);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>
                      {tr(
                        "Coba Lagi dengan Gemini Helium (Flash)",
                        "Retry with Gemini Helium (Flash)"
                      )}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {/* Header Bar: View Mode Switcher & Reading Controls */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {tr("Tampilan Hasil Sintesis:", "Synthesis Display Mode:")}
                  </span>
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setSynthesisViewMode("webpage")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                        synthesisViewMode === "webpage"
                          ? "bg-emerald-700 text-white font-semibold shadow-xs"
                          : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{tr("Mode Webpage (Mudah Dibaca)", "Webpage Mode (Easy Read)")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSynthesisViewMode("edit")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                        synthesisViewMode === "edit"
                          ? "bg-emerald-700 text-white font-semibold shadow-xs"
                          : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{tr("Mode Edit Teks (Bebas Ubah)", "Text Edit Mode (Editable)")}</span>
                    </button>
                  </div>
                </div>

                {/* Right utility toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {synthesisViewMode === "webpage" && draft.geminiSynthesis.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setReaderFontSize((prev) =>
                          prev === "normal" ? "large" : "normal"
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded shadow-2xs"
                      title={tr("Ganti ukuran huruf baca (Normal vs Besar 52+)", "Toggle font scale")}
                    >
                      <Type className="w-3.5 h-3.5 text-emerald-700" />
                      <span>
                        {readerFontSize === "large"
                          ? tr("Huruf: Besar (52+)", "Font: Large (52+)")
                          : tr("Huruf: Standar", "Font: Normal")}
                      </span>
                    </button>
                  )}
                  {draft.geminiSynthesis.trim().length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyCleanSynthesis}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded shadow-2xs"
                        title={tr("Salin teks sintesis ke clipboard", "Copy text to clipboard")}
                      >
                        {copiedCleanSynthesis ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700 font-semibold">
                              {tr("Tersalin!", "Copied!")}
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{tr("Salin Teks", "Copy Text")}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded shadow-2xs"
                        title={tr("Cetak Laporan / Simpan sebagai PDF", "Print Report / Save as PDF")}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{tr("Cetak / PDF", "Print / PDF")}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Dual View Content Area */}
              {synthesisViewMode === "webpage" ? (
                <WebpageSynthesisViewer
                  content={draft.geminiSynthesis}
                  domain={draft.domain}
                  title={draft.title}
                  modelUsed={synthesisModelUsed}
                  readerFontSize={readerFontSize}
                  onSwitchToEdit={() => setSynthesisViewMode("edit")}
                  onRunGeminiSynthesis={handleSynthesizeWithGemini}
                  onRunLocalSynthesis={handleRunLocalSynthesis}
                  hasPastedAnswers={filledCountCurrent > 0}
                  isSynthesizing={isSynthesizing}
                  tr={tr}
                  collapsed={Boolean(collapsedBoxes.synthesisReport)}
                  onToggleCollapse={() => toggleBox("synthesisReport")}
                  isEn={isEn}
                />
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-900 font-medium">
                      <Edit3 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        {tr(
                          "Mode Edit Teks aktif: Anda dapat bebas mengubah, menambah, atau memformat poin sintesis. Perubahan langsung tersinkron ke tampilan Webpage.",
                          "Text Edit Mode active: You can edit or refine any synthesis points directly. Changes immediately sync to Webpage view."
                        )}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSynthesisViewMode("webpage")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded shadow-2xs transition-colors shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{tr("Lihat Tampilan Webpage", "View Webpage Report")}</span>
                    </button>
                  </div>

                  <textarea
                    rows={10}
                    value={draft.geminiSynthesis}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        geminiSynthesis: e.target.value,
                      }))
                    }
                    placeholder={tr(
                      "Klik 'Bandingkan & Sintesis (Gemini)' di atas setelah menempel minimal 1 jawaban AI, atau tulis rangkuman manual Anda di sini...",
                      "Click 'Compare & Synthesize (Gemini)' above after pasting at least 1 AI answer, or write your summary here..."
                    )}
                    className="w-full p-3.5 text-sm sm:text-base bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 leading-relaxed font-sans shadow-inner"
                  />

                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 px-1">
                    <span>
                      {draft.geminiSynthesis.length} {tr("karakter", "characters")} •{" "}
                      {draft.geminiSynthesis.trim()
                        ? draft.geminiSynthesis.trim().split(/\s+/).filter(Boolean).length
                        : 0}{" "}
                      {tr("kata", "words")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSynthesisViewMode("webpage")}
                      className="text-emerald-700 hover:text-emerald-900 font-medium underline underline-offset-2"
                    >
                      {tr("Selesai Mengedit? Buka Mode Webpage", "Done Editing? Open Webpage Mode")}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr(
                    "Catatan Pribadi & Keputusan Final Anda (Setelah Direnungkan)",
                    "Your Personal Reflection & Final Decision"
                  )}
                </label>
                <textarea
                  rows={4}
                  value={draft.personalNotes}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      personalNotes: e.target.value,
                    }))
                  }
                  placeholder={tr(
                    "Tulis kesimpulan pribadi Anda, sudut pandang yang paling masuk akal, dan rencana eksekusi domain ini...",
                    "Write your personal takeaway, which angle makes the most sense, and next execution steps..."
                  )}
                  className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white leading-relaxed"
                />
              </div>
            </div>
              </div>
            )}
          </section>

          {/* Follow-up Consultation Thread with Gemini */}
          <section
            id="vault-section-consult"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-20"
          >
            <div
              onClick={() => toggleBox("consult")}
              className={`px-5 ${
                collapsedBoxes.consult ? "py-3.5" : "py-4 border-b border-slate-100"
              } flex items-start justify-between gap-2 cursor-pointer select-none`}
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <MessageSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold text-slate-800 truncate">
                    {tr(
                      "4. Konsultasi Lanjutan dengan Gemini (Konteks Arsip Domain Ini)",
                      "4. Follow-Up Consultation with Gemini (Full Thread Context)"
                    )}
                    {consultations.length > 0 && collapsedBoxes.consult && (
                      <span className="ml-2 text-emerald-700 tabular-nums">
                        ({consultations.length})
                      </span>
                    )}
                  </h3>
                  {!collapsedBoxes.consult && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tr(
                        "Tanyakan hal lanjutan tanpa menjelaskan ulang konteks—Gemini otomatis membaca prompt, semua jawaban AI, sintesis, dan catatan Anda di atas.",
                        "Ask follow-ups without repeating context—Gemini reads your prompt, pasted AI answers, synthesis, and notes above."
                      )}
                    </p>
                  )}
                </div>
              </div>
              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <WpBoxToggleButton
                  collapsed={Boolean(collapsedBoxes.consult)}
                  onToggle={() => toggleBox("consult")}
                  isEn={isEn}
                  labelId="Konsultasi Lanjutan"
                  labelEn="Follow-Up Consultation"
                />
              </div>
            </div>

            {!collapsedBoxes.consult && (
              <div className="p-5 pt-4 space-y-4">
            {loadingConsultations ? (
              <div className="py-4 text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                <span>{tr("Memuat diskusi lanjutan...", "Loading consultation history...")}</span>
              </div>
            ) : consultations.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {consultations.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-md border text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-slate-50 border-slate-200 text-slate-900"
                        : "bg-emerald-50/50 border-emerald-200 text-slate-900"
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-600 mb-1 flex items-center justify-between">
                      <span>
                        {msg.role === "user"
                          ? tr("Pertanyaan Anda", "Your Question")
                          : tr("Jawaban Konsultan Gemini", "Gemini Advisor Reply")}
                      </span>
                      <span className="font-normal text-slate-400 tabular-nums">
                        {new Date(msg.createdAtIso).toLocaleTimeString(
                          isEn ? "en-US" : "id-ID",
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </span>
                    </div>
                    {msg.content}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                {tr(
                  "Belum ada pertanyaan lanjutan tersimpan di thread ini.",
                  "No follow-up consultation messages saved in this thread yet."
                )}
              </p>
            )}

            {consultError && (
              <AiErrorNotice
                message={consultError}
                onRetry={() => void handleSendConsultation()}
                isRetrying={isConsulting}
                onDismiss={() => setConsultError(null)}
                compact
              />
            )}

            <form onSubmit={handleSendConsultation} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={consultInput}
                onChange={(e) => setConsultInput(e.target.value)}
                placeholder={tr(
                  "Contoh: Dari perbedaan ChatGPT & Claude di atas, struktur mana yang paling aman untuk AdSense?",
                  "Example: Comparing ChatGPT & Claude above, which structure is safest for AdSense approval?"
                )}
                className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              <button
                type="submit"
                disabled={isConsulting || !consultInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {isConsulting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {isConsulting
                    ? tr("Menjawab...", "Consulting...")
                    : tr("Konsultasi Gemini", "Consult Gemini")}
                </span>
              </button>
            </form>
              </div>
            )}
          </section>
        </div>
      </div>

      <ToolTheorySection moduleId="vault" />

      {isCoreAdminEmail(user.email) && (
        <AllowedEmailsModal
          open={accessModalOpen}
          onClose={() => setAccessModalOpen(false)}
          currentEmail={user.email ?? ""}
          isEn={isEn}
        />
      )}
    </div>
  );
};
