import type { SeoModuleId } from "../seo/pageMeta";

export interface AiHistoryEntry {
  id: string;
  createdAt: string;
  moduleId: SeoModuleId;
  subTab?: string;
  toolLabelId: string;
  toolLabelEn: string;
  title: string;
  inputSummary: string;
  resultSummary: string;
  metrics?: Array<{ label: string; value: string }>;
  rawData?: unknown;
}

export const AI_HISTORY_STORAGE_KEY = "figxo_ai_history_v1";
export const AI_HISTORY_EVENT = "figxo:ai-history-updated";
const MAX_ENTRIES = 40;
const MAX_RAW_CHARS = 18_000;

function safeStringifyLimited(data: unknown): unknown {
  if (data === undefined || data === null) return undefined;
  try {
    const str = JSON.stringify(data);
    if (str.length <= MAX_RAW_CHARS) return data;
    return {
      _truncated: true,
      preview: str.slice(0, MAX_RAW_CHARS),
    };
  } catch {
    return undefined;
  }
}

export function getAiHistoryEntries(): AiHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(AI_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AiHistoryEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.createdAt === "string"
    );
  } catch {
    return [];
  }
}

function saveEntries(entries: AiHistoryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      AI_HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_ENTRIES))
    );
  } catch {
    // If storage quota is tight, drop rawData from older entries and retry once
    try {
      const compact = entries.slice(0, Math.min(entries.length, 20)).map((e, i) =>
        i < 5 ? e : { ...e, rawData: undefined }
      );
      localStorage.setItem(AI_HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage failure gracefully
    }
  }
  window.dispatchEvent(new CustomEvent(AI_HISTORY_EVENT));
}

export function addAiHistoryEntry(
  entry: Omit<AiHistoryEntry, "id" | "createdAt">
): AiHistoryEntry | null {
  if (typeof window === "undefined") return null;
  const created: AiHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    title: entry.title.trim().slice(0, 180) || entry.toolLabelEn,
    inputSummary: entry.inputSummary.trim().slice(0, 400),
    resultSummary: entry.resultSummary.trim().slice(0, 800),
    metrics: entry.metrics?.slice(0, 6),
    rawData: safeStringifyLimited(entry.rawData),
  };

  const current = getAiHistoryEntries();
  saveEntries([created, ...current]);
  return created;
}

export function deleteAiHistoryEntry(id: string): void {
  const next = getAiHistoryEntries().filter((e) => e.id !== id);
  saveEntries(next);
}

export function clearAiHistoryEntries(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AI_HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(AI_HISTORY_EVENT));
}
