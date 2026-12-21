// Pure client-side text analysis, keyword density, SEO slug, and case conversion helpers.

export const STOP_WORDS_ID = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "atau", "ini",
  "itu", "adalah", "sebagai", "dalam", "tidak", "akan", "juga", "oleh", "karena",
  "bisa", "dapat", "ada", "lebih", "saat", "bahwa", "agar", "jika", "bila", "sudah",
  "telah", "belum", "masih", "sangat", "hanya", "antara", "serta", "secara", "seperti",
  "tentang", "melalui", "tersebut", "nya", "kami", "kita", "saya", "anda", "mereka",
  "ia", "dia", "apa", "siapa", "mana", "kapan", "bagaimana", "mengapa", "kenapa",
  "lagi", "pula", "pun", "lah", "kah", "tah", "sebuah", "suatu", "para", "setiap",
  "semua", "banyak", "sedikit", "lain", "lainnya", "namun", "tetapi", "tapi", "melainkan",
  "sedangkan", "sementara", "hingga", "sampai", "sejak", "sebelum", "sesudah", "setelah",
  "ketika", "waktu", "kali", "harus", "wajib", "perlu", "mau", "ingin", "akan",
  "bagi", "buat", "tanpa", "oleh", "kepada", "terhadap", "atas", "bawah", "depan",
  "belakang", "dalam", "luar", "sini", "situ", "sana", "yaitu", "yakni", "ialah",
  "maka", "jadi", "sehingga", "supaya", "walau", "walaupun", "meski", "meskipun",
  "kecuali", "selain", "bahkan", "misal", "misalnya", "contoh", "contohnya",
]);

export const STOP_WORDS_EN = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by",
  "can", "could", "did", "do", "does", "doing", "done", "for", "from", "had",
  "has", "have", "having", "he", "her", "here", "hers", "herself", "him", "himself",
  "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
  "me", "more", "most", "my", "myself", "no", "nor", "not", "now", "of", "off",
  "on", "once", "only", "or", "other", "our", "ours", "ourselves", "out", "over",
  "own", "same", "she", "should", "so", "some", "such", "than", "that", "the",
  "their", "theirs", "them", "themselves", "then", "there", "these", "they", "this",
  "those", "through", "to", "too", "under", "until", "up", "very", "was", "we",
  "were", "what", "when", "where", "which", "while", "who", "whom", "why", "will",
  "with", "would", "you", "your", "yours", "yourself", "yourselves", "about", "above",
  "after", "again", "against", "all", "am", "any", "because", "before", "below",
  "between", "both", "during", "each", "few", "further", "may", "might", "must",
  "shall", "via", "also", "even", "still", "get", "got",
]);

export const COMBINED_STOP_WORDS = new Set([
  ...STOP_WORDS_ID,
  ...STOP_WORDS_EN,
]);

const MINOR_TITLE_WORDS = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "if", "in", "nor", "of",
  "on", "or", "so", "the", "to", "up", "vs", "via", "yet",
  "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "atau", "yang", "dalam",
  "sebagai", "oleh", "serta", "tanpa", "bagi",
]);

export interface TextStats {
  words: number;
  charsWithSpaces: number;
  charsWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeSeconds: number;
  speakingTimeSeconds: number;
}

export interface KeywordDensityEntry {
  phrase: string;
  count: number;
  percentage: number;
}

export interface KeywordDensityResult {
  items: KeywordDensityEntry[];
  totalWordsCounted: number;
  totalNgrams: number;
}

export function tokenizeWords(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const matches = normalized.match(/[a-z0-9]+(?:[-'][a-z0-9]+)*/g);
  if (!matches) return [];
  return matches.map((w) => w.replace(/^[-']+|[-']+$/g, "")).filter(Boolean);
}

export function computeTextStats(text: string): TextStats {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      charsWithSpaces: 0,
      charsWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeSeconds: 0,
      speakingTimeSeconds: 0,
    };
  }

  const wordTokens = trimmed.split(/\s+/).filter(Boolean);
  const words = wordTokens.length;
  const charsWithSpaces = text.length;
  const charsWithoutSpaces = text.replace(/\s+/g, "").length;

  const sentenceChunks = trimmed
    .split(/[.!?]+(?:\s|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[a-zA-Z0-9\u00C0-\u024F]/.test(s));
  const sentences = sentenceChunks.length || (words > 0 ? 1 : 0);

  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean).length || (words > 0 ? 1 : 0);

  // Reading speed: 200 wpm; Speaking speed: 130 wpm
  const readingTimeSeconds = Math.ceil((words / 200) * 60);
  const speakingTimeSeconds = Math.ceil((words / 130) * 60);

  return {
    words,
    charsWithSpaces,
    charsWithoutSpaces,
    sentences,
    paragraphs,
    readingTimeSeconds,
    speakingTimeSeconds,
  };
}

export function formatDurationCompact(
  totalSeconds: number,
  isEn: boolean
): string {
  if (totalSeconds <= 0) return isEn ? "0 sec" : "0 dtk";
  if (totalSeconds < 60) {
    return isEn ? `${totalSeconds} sec` : `${totalSeconds} dtk`;
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (secs === 0) {
    return isEn ? `${mins} min` : `${mins} mnt`;
  }
  return isEn ? `${mins}m ${secs}s` : `${mins} mnt ${secs} dtk`;
}

export function computeKeywordDensity(
  text: string,
  n: 1 | 2 | 3,
  filterStopWords: boolean,
  topK = 10
): KeywordDensityResult {
  const allTokens = tokenizeWords(text);
  if (allTokens.length === 0) {
    return { items: [], totalWordsCounted: 0, totalNgrams: 0 };
  }

  const tokens = filterStopWords
    ? allTokens.filter((w) => !COMBINED_STOP_WORDS.has(w) && w.length > 1)
    : allTokens;

  if (tokens.length < n) {
    return { items: [], totalWordsCounted: tokens.length, totalNgrams: 0 };
  }

  const counts = new Map<string, number>();
  let totalNgrams = 0;

  if (n === 1) {
    for (const token of tokens) {
      counts.set(token, (counts.get(token) || 0) + 1);
      totalNgrams++;
    }
  } else {
    for (let i = 0; i <= tokens.length - n; i++) {
      const phrase = tokens.slice(i, i + n).join(" ");
      counts.set(phrase, (counts.get(phrase) || 0) + 1);
      totalNgrams++;
    }
  }

  const denominator = n === 1 ? Math.max(1, allTokens.length) : Math.max(1, totalNgrams);

  const items = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topK)
    .map(([phrase, count]) => ({
      phrase,
      count,
      percentage: (count / denominator) * 100,
    }));

  return {
    items,
    totalWordsCounted: tokens.length,
    totalNgrams,
  };
}

export interface SlugOptions {
  removeStopWords: boolean;
  removeNumbers: boolean;
}

export function slugifyLine(input: string, options: SlugOptions): string {
  let cleaned = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`"“”]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  let tokens = cleaned.split(/[\s-]+/).filter(Boolean);

  if (options.removeNumbers) {
    tokens = tokens
      .map((t) => t.replace(/[0-9]+/g, ""))
      .filter(Boolean);
  }

  if (options.removeStopWords) {
    const filtered = tokens.filter((t) => !COMBINED_STOP_WORDS.has(t));
    if (filtered.length > 0) {
      tokens = filtered;
    }
  }

  return tokens
    .join("-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type TextCaseMode =
  | "title"
  | "sentence"
  | "upper"
  | "lower"
  | "snake"
  | "camel";

function toTitleCaseLine(line: string): string {
  const words = line.split(/(\s+)/);
  const wordIndices: number[] = [];
  words.forEach((part, idx) => {
    if (!/^\s+$/.test(part) && part.length > 0) wordIndices.push(idx);
  });
  const firstIdx = wordIndices[0];
  const lastIdx = wordIndices[wordIndices.length - 1];

  return words
    .map((part, idx) => {
      if (/^\s+$/.test(part) || part.length === 0) return part;
      const lower = part.toLowerCase();
      const bare = lower.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
      if (
        idx !== firstIdx &&
        idx !== lastIdx &&
        bare &&
        MINOR_TITLE_WORDS.has(bare)
      ) {
        return lower;
      }
      return lower.replace(/[a-z\u00C0-\u024F]/, (ch) => ch.toUpperCase());
    })
    .join("");
}

function toSentenceCaseLine(line: string): string {
  const lower = line.toLowerCase();
  return lower.replace(
    /(^\s*|[.!?]\s+)([a-z\u00C0-\u024F])/g,
    (_, prefix: string, letter: string) => prefix + letter.toUpperCase()
  );
}

function extractIdentifierWords(line: string): string[] {
  return line
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertTextCase(text: string, mode: TextCaseMode): string {
  if (!text) return "";
  return text
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return line;
      switch (mode) {
        case "title":
          return toTitleCaseLine(line);
        case "sentence":
          return toSentenceCaseLine(line);
        case "upper":
          return line.toUpperCase();
        case "lower":
          return line.toLowerCase();
        case "snake":
          return extractIdentifierWords(line).join("_");
        case "camel": {
          const words = extractIdentifierWords(line);
          return words
            .map((w, i) =>
              i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)
            )
            .join("");
        }
      }
    })
    .join("\n");
}
