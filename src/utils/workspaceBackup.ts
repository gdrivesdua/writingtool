import { AI_HISTORY_EVENT, AI_HISTORY_STORAGE_KEY } from "./aiHistory";

export const WORKSPACE_BACKUP_FORMAT = "figxo-workspace-backup" as const;
export const WORKSPACE_BACKUP_VERSION = 1 as const;
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export type BackupGroup = "core" | "research" | "prefs";

export const BACKUP_KEY_DEFINITIONS = [
  // Core workspace data
  { key: "penarevenue_articles_v1", group: "core", kind: "objectArray" },
  { key: "penarevenue_config_v1", group: "core", kind: "plainObject" },
  { key: "penarevenue_checklist_v1", group: "core", kind: "stringArray" },
  { key: "writing_tool_blogkit_v1", group: "core", kind: "stringArray" },
  { key: "writing_tool_domain_stock_v2", group: "core", kind: "objectArray" },
  { key: "writing_tool_webmaster_tracker_v1", group: "core", kind: "plainObject" },
  // Research & module history
  { key: "writing_tool_domain_blueprints_v1", group: "research", kind: "objectArray" },
  { key: "writing_tool_blueprint_checks_v1", group: "research", kind: "stringArrayMap" },
  { key: "writing_tool_microtool_ideas_v1", group: "research", kind: "objectArray" },
  { key: AI_HISTORY_STORAGE_KEY, group: "research", kind: "objectArray" },
  // UI preferences (excluding device-specific cookie consent)
  { key: "writing_tool_ui_prefs_v1", group: "prefs", kind: "plainObject" },
  { key: "writing_tool_sidebar_expanded_v1", group: "prefs", kind: "plainObject" },
  { key: "writing_tool_wp_boxes_v1", group: "prefs", kind: "plainObject" },
  { key: "writing_tool_vault_collapsed_v1", group: "prefs", kind: "plainObject" },
  { key: "writing_tool_include_6pillars_v1", group: "prefs", kind: "booleanString" },
] as const;

export type AllowedBackupKey = (typeof BACKUP_KEY_DEFINITIONS)[number]["key"];
type BackupValueKind = (typeof BACKUP_KEY_DEFINITIONS)[number]["kind"];

const KEY_DEF_MAP = new Map<string, (typeof BACKUP_KEY_DEFINITIONS)[number]>(
  BACKUP_KEY_DEFINITIONS.map((def) => [def.key, def])
);

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export interface WorkspaceSummary {
  articlesCount: number;
  domainsCount: number;
  trackerDomainsCount: number;
  checklistCount: number;
  blogKitCount: number;
  blueprintsCount: number;
  microtoolIdeasCount: number;
  historyCount: number;
  hasConfig: boolean;
  prefsKeysCount: number;
  totalKeysPresent: number;
  estimatedBytes: number;
}

export interface WorkspaceBackupPayload {
  format: typeof WORKSPACE_BACKUP_FORMAT;
  version: typeof WORKSPACE_BACKUP_VERSION;
  app: "FIGXO";
  exportedAt: string;
  summary: WorkspaceSummary;
  data: Partial<Record<AllowedBackupKey, unknown>>;
}

export type BackupParseErrorCode =
  | "EMPTY_FILE"
  | "FILE_TOO_LARGE"
  | "INVALID_JSON"
  | "INVALID_FORMAT"
  | "UNSUPPORTED_VERSION"
  | "INVALID_DATA"
  | "NO_VALID_KEYS";

export interface ParsedWorkspaceBackup {
  exportedAt: string;
  version: number;
  data: Partial<Record<AllowedBackupKey, unknown>>;
  summary: WorkspaceSummary;
  presentKeys: AllowedBackupKey[];
  ignoredUnknownKeys: string[];
  invalidKnownKeys: AllowedBackupKey[];
}

export type ParseBackupResult =
  | { ok: true; backup: ParsedWorkspaceBackup }
  | { ok: false; code: BackupParseErrorCode; detail?: string };

export interface ApplyBackupOptions {
  mode: "replace" | "merge";
  includePrefs: boolean;
}

export interface ApplyBackupResult {
  appliedKeys: AllowedBackupKey[];
  removedKeys: AllowedBackupKey[];
  warnings: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function sanitizePlainObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    out[key] = obj[key];
  }
  return out;
}

function isValidValueForKind(kind: BackupValueKind, value: unknown): boolean {
  switch (kind) {
    case "objectArray":
      return (
        Array.isArray(value) && value.every((item) => isPlainObject(item))
      );
    case "stringArray":
      return (
        Array.isArray(value) && value.every((item) => typeof item === "string")
      );
    case "plainObject":
      return isPlainObject(value);
    case "stringArrayMap":
      if (!isPlainObject(value)) return false;
      return Object.keys(value).every((k) => {
        if (DANGEROUS_KEYS.has(k)) return true;
        const entry = value[k];
        return (
          Array.isArray(entry) &&
          entry.every((item) => typeof item === "string")
        );
      });
    case "booleanString":
      return (
        typeof value === "boolean" ||
        value === "true" ||
        value === "false"
      );
    default:
      return false;
  }
}

function normalizeValueForKind(kind: BackupValueKind, value: unknown): unknown {
  switch (kind) {
    case "objectArray":
      return (value as Record<string, unknown>[]).map(sanitizePlainObject);
    case "stringArray":
      return (value as string[]).slice();
    case "plainObject":
      return sanitizePlainObject(value as Record<string, unknown>);
    case "stringArrayMap": {
      const out: Record<string, string[]> = {};
      const src = value as Record<string, string[]>;
      for (const k of Object.keys(src)) {
        if (DANGEROUS_KEYS.has(k)) continue;
        out[k] = src[k].slice();
      }
      return out;
    }
    case "booleanString":
      return typeof value === "boolean" ? String(value) : value;
  }
}

function readStoredValue(def: (typeof BACKUP_KEY_DEFINITIONS)[number]): {
  exists: boolean;
  value: unknown;
  rawLength: number;
} {
  try {
    const raw = localStorage.getItem(def.key);
    if (raw === null) return { exists: false, value: undefined, rawLength: 0 };
    if (def.kind === "booleanString") {
      if (raw === "true" || raw === "false") {
        return { exists: true, value: raw, rawLength: raw.length };
      }
      return { exists: false, value: undefined, rawLength: 0 };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidValueForKind(def.kind, parsed)) {
      return { exists: false, value: undefined, rawLength: 0 };
    }
    return {
      exists: true,
      value: normalizeValueForKind(def.kind, parsed),
      rawLength: raw.length,
    };
  } catch {
    return { exists: false, value: undefined, rawLength: 0 };
  }
}

function summarizeData(
  data: Partial<Record<AllowedBackupKey, unknown>>,
  estimatedBytes = 0
): WorkspaceSummary {
  const articles = data.penarevenue_articles_v1;
  const domains = data.writing_tool_domain_stock_v2;
  const tracker = data.writing_tool_webmaster_tracker_v1;
  const checklist = data.penarevenue_checklist_v1;
  const blogkit = data.writing_tool_blogkit_v1;
  const blueprints = data.writing_tool_domain_blueprints_v1;
  const ideas = data.writing_tool_microtool_ideas_v1;
  const history = data[AI_HISTORY_STORAGE_KEY];
  const presentKeys = Object.keys(data) as AllowedBackupKey[];

  const prefsKeysCount = BACKUP_KEY_DEFINITIONS.filter(
    (d) => d.group === "prefs" && Object.prototype.hasOwnProperty.call(data, d.key)
  ).length;

  return {
    articlesCount: Array.isArray(articles) ? articles.length : 0,
    domainsCount: Array.isArray(domains) ? domains.length : 0,
    trackerDomainsCount: isPlainObject(tracker) ? Object.keys(tracker).length : 0,
    checklistCount: Array.isArray(checklist) ? checklist.length : 0,
    blogKitCount: Array.isArray(blogkit) ? blogkit.length : 0,
    blueprintsCount: Array.isArray(blueprints) ? blueprints.length : 0,
    microtoolIdeasCount: Array.isArray(ideas) ? ideas.length : 0,
    historyCount: Array.isArray(history) ? history.length : 0,
    hasConfig: isPlainObject(data.penarevenue_config_v1),
    prefsKeysCount,
    totalKeysPresent: presentKeys.length,
    estimatedBytes,
  };
}

export function getCurrentWorkspaceSummary(): WorkspaceSummary {
  const data: Partial<Record<AllowedBackupKey, unknown>> = {};
  let bytes = 0;
  for (const def of BACKUP_KEY_DEFINITIONS) {
    const res = readStoredValue(def);
    if (res.exists) {
      data[def.key] = res.value;
      bytes += res.rawLength;
    }
  }
  return summarizeData(data, bytes);
}

export function collectWorkspaceBackup(): WorkspaceBackupPayload {
  const data: Partial<Record<AllowedBackupKey, unknown>> = {};
  let bytes = 0;
  for (const def of BACKUP_KEY_DEFINITIONS) {
    const res = readStoredValue(def);
    if (res.exists) {
      data[def.key] = res.value;
      bytes += res.rawLength;
    }
  }

  return {
    format: WORKSPACE_BACKUP_FORMAT,
    version: WORKSPACE_BACKUP_VERSION,
    app: "FIGXO",
    exportedAt: new Date().toISOString(),
    summary: summarizeData(data, bytes),
    data,
  };
}

export function formatBackupFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `figxo-backup-${yyyy}-${mm}-${dd}.json`;
}

export function downloadWorkspaceBackup(): {
  filename: string;
  payload: WorkspaceBackupPayload;
} {
  const payload = collectWorkspaceBackup();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const filename = formatBackupFilename(new Date(payload.exportedAt));
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename, payload };
}

export function parseAndValidateWorkspaceBackup(
  rawText: string
): ParseBackupResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, code: "EMPTY_FILE" };
  }

  const byteSize =
    typeof TextEncoder !== "undefined"
      ? new TextEncoder().encode(rawText).byteLength
      : rawText.length * 2;
  if (byteSize > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, code: "FILE_TOO_LARGE" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, code: "INVALID_JSON" };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, code: "INVALID_FORMAT" };
  }

  if (parsed.format !== WORKSPACE_BACKUP_FORMAT) {
    return { ok: false, code: "INVALID_FORMAT" };
  }

  if (typeof parsed.version !== "number" || parsed.version !== WORKSPACE_BACKUP_VERSION) {
    return {
      ok: false,
      code: "UNSUPPORTED_VERSION",
      detail: String(parsed.version ?? ""),
    };
  }

  if (!isPlainObject(parsed.data)) {
    return { ok: false, code: "INVALID_DATA" };
  }

  const data: Partial<Record<AllowedBackupKey, unknown>> = {};
  const presentKeys: AllowedBackupKey[] = [];
  const ignoredUnknownKeys: string[] = [];
  const invalidKnownKeys: AllowedBackupKey[] = [];

  for (const key of Object.keys(parsed.data)) {
    if (DANGEROUS_KEYS.has(key)) {
      ignoredUnknownKeys.push(key);
      continue;
    }
    const def = KEY_DEF_MAP.get(key);
    if (!def) {
      ignoredUnknownKeys.push(key);
      continue;
    }
    const rawValue = parsed.data[key];
    if (!isValidValueForKind(def.kind, rawValue)) {
      invalidKnownKeys.push(def.key);
      continue;
    }
    data[def.key] = normalizeValueForKind(def.kind, rawValue);
    presentKeys.push(def.key);
  }

  if (presentKeys.length === 0) {
    return { ok: false, code: "NO_VALID_KEYS" };
  }

  const exportedAt =
    typeof parsed.exportedAt === "string" &&
    !Number.isNaN(Date.parse(parsed.exportedAt))
      ? parsed.exportedAt
      : "";

  return {
    ok: true,
    backup: {
      exportedAt,
      version: parsed.version,
      data,
      summary: summarizeData(data, byteSize),
      presentKeys,
      ignoredUnknownKeys,
      invalidKnownKeys,
    },
  };
}

function mergeObjectArrayByKey(
  existing: Record<string, unknown>[],
  incoming: Record<string, unknown>[],
  getIdentity: (item: Record<string, unknown>) => string | null
): Record<string, unknown>[] {
  const result = existing.map(sanitizePlainObject);
  const indexById = new Map<string, number>();

  result.forEach((item, idx) => {
    const id = getIdentity(item);
    if (id) indexById.set(id, idx);
  });

  for (const rawItem of incoming) {
    const item = sanitizePlainObject(rawItem);
    const id = getIdentity(item);
    if (id && indexById.has(id)) {
      const idx = indexById.get(id)!;
      result[idx] = { ...result[idx], ...item };
    } else {
      const nextIdx = result.length;
      result.push(item);
      if (id) indexById.set(id, nextIdx);
    }
  }

  return result;
}

function strField(obj: Record<string, unknown>, field: string): string {
  const val = obj[field];
  return typeof val === "string" ? val.trim().toLowerCase() : "";
}

function mergeStringArrayUnique(existing: string[], incoming: string[]): string[] {
  const seen = new Set<string>(existing);
  const merged = existing.slice();
  for (const item of incoming) {
    if (!seen.has(item)) {
      seen.add(item);
      merged.push(item);
    }
  }
  return merged;
}

function mergeValueForKey(
  key: AllowedBackupKey,
  kind: BackupValueKind,
  existing: unknown,
  incoming: unknown
): unknown {
  if (existing === undefined) return incoming;

  if (kind === "booleanString") {
    return incoming;
  }

  if (kind === "stringArray") {
    return mergeStringArrayUnique(existing as string[], incoming as string[]);
  }

  if (kind === "plainObject") {
    return sanitizePlainObject({
      ...(existing as Record<string, unknown>),
      ...(incoming as Record<string, unknown>),
    });
  }

  if (kind === "stringArrayMap") {
    const base = existing as Record<string, string[]>;
    const next = incoming as Record<string, string[]>;
    const merged: Record<string, string[]> = {};
    for (const k of Object.keys(base)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      merged[k] = base[k].slice();
    }
    for (const k of Object.keys(next)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      merged[k] = merged[k]
        ? mergeStringArrayUnique(merged[k], next[k])
        : next[k].slice();
    }
    return merged;
  }

  // objectArray
  const existingArr = existing as Record<string, unknown>[];
  const incomingArr = incoming as Record<string, unknown>[];
  switch (key) {
    case "penarevenue_articles_v1":
      return mergeObjectArrayByKey(existingArr, incomingArr, (item) => {
        const id = strField(item, "id");
        if (id) return `id:${id}`;
        const url = strField(item, "url");
        if (url) return `url:${url}`;
        const title = strField(item, "title");
        return title ? `title:${title}` : null;
      });
    case "writing_tool_domain_stock_v2":
      return mergeObjectArrayByKey(existingArr, incomingArr, (item) => {
        const domain = strField(item, "domain");
        if (domain) return `domain:${domain}`;
        const id = strField(item, "id");
        return id ? `id:${id}` : null;
      });
    case "writing_tool_domain_blueprints_v1":
      return mergeObjectArrayByKey(existingArr, incomingArr, (item) => {
        const domain = strField(item, "domain");
        if (domain) return `domain:${domain}`;
        const id = strField(item, "id");
        return id ? `id:${id}` : null;
      });
    case "writing_tool_microtool_ideas_v1":
    case AI_HISTORY_STORAGE_KEY:
    default:
      return mergeObjectArrayByKey(existingArr, incomingArr, (item) => {
        const id = strField(item, "id");
        if (id) return `id:${id}`;
        try {
          return `json:${JSON.stringify(item)}`;
        } catch {
          return null;
        }
      });
  }
}

export function applyWorkspaceBackup(
  backup: ParsedWorkspaceBackup,
  options: ApplyBackupOptions
): ApplyBackupResult {
  const appliedKeys: AllowedBackupKey[] = [];
  const removedKeys: AllowedBackupKey[] = [];
  const warnings: string[] = [];

  for (const def of BACKUP_KEY_DEFINITIONS) {
    if (def.group === "prefs" && !options.includePrefs) {
      continue;
    }

    const hasIncoming = Object.prototype.hasOwnProperty.call(
      backup.data,
      def.key
    );

    if (!hasIncoming) {
      if (options.mode === "replace" && def.group !== "prefs") {
        try {
          if (localStorage.getItem(def.key) !== null) {
            localStorage.removeItem(def.key);
            removedKeys.push(def.key);
          }
        } catch {
          warnings.push(`Failed to clear key ${def.key}`);
        }
      }
      continue;
    }

    const incomingValue = backup.data[def.key];
    let nextValue: unknown = incomingValue;

    if (options.mode === "merge") {
      const current = readStoredValue(def);
      nextValue = mergeValueForKey(
        def.key,
        def.kind,
        current.exists ? current.value : undefined,
        incomingValue
      );
    }

    try {
      const serialized =
        def.kind === "booleanString"
          ? String(nextValue)
          : JSON.stringify(nextValue);
      localStorage.setItem(def.key, serialized);
      appliedKeys.push(def.key);
    } catch {
      warnings.push(`Storage quota exceeded or blocked while saving ${def.key}`);
    }
  }

  if (
    appliedKeys.includes(AI_HISTORY_STORAGE_KEY) ||
    removedKeys.includes(AI_HISTORY_STORAGE_KEY)
  ) {
    try {
      window.dispatchEvent(new CustomEvent(AI_HISTORY_EVENT));
    } catch {
      // ignore event dispatch errors
    }
  }

  return { appliedKeys, removedKeys, warnings };
}
