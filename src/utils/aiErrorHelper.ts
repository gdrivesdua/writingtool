export type AiErrorKind =
  | "quota"
  | "busy"
  | "auth_config"
  | "network"
  | "generic";

export interface ParsedAiError {
  kind: AiErrorKind;
  status?: number;
  message: string;
  retryAfterSeconds?: number;
}

export function classifyAiError(
  rawMessage: string,
  status?: number,
  code?: string
): AiErrorKind {
  const msg = (rawMessage || "").toLowerCase();
  if (
    status === 429 ||
    code === "QUOTA_EXCEEDED" ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("kuota") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  ) {
    return "quota";
  }
  if (
    status === 503 ||
    code === "SERVER_BUSY" ||
    msg.includes("503") ||
    msg.includes("overloaded") ||
    msg.includes("high demand") ||
    msg.includes("unavailable") ||
    msg.includes("lonjakan antrean") ||
    msg.includes("sedang padat")
  ) {
    return "busy";
  }
  if (
    status === 401 ||
    status === 403 ||
    code === "API_KEY_INVALID" ||
    code === "AUTH_REQUIRED" ||
    code === "AUTH_EXPIRED" ||
    code === "TURNSTILE_REQUIRED" ||
    code === "TURNSTILE_INVALID" ||
    msg.includes("api_key_invalid") ||
    msg.includes("gemini_api_key") ||
    msg.includes("kunci api") ||
    msg.includes("turnstile") ||
    msg.includes("login google diperlukan") ||
    msg.includes("sesi login telah kedaluwarsa")
  ) {
    return "auth_config";
  }
  if (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("abort") ||
    msg.includes("offline")
  ) {
    return "network";
  }
  return "generic";
}

export function buildParsedAiError(
  err: unknown,
  fallbackMessage?: string
): ParsedAiError {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
      ? err
      : fallbackMessage || "Terjadi kesalahan.";

  const statusMatch = raw.match(/\b(400|401|403|404|413|429|500|502|503|504)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : undefined;
  const kind = classifyAiError(raw, status);

  return {
    kind,
    status,
    message: raw,
    retryAfterSeconds: kind === "quota" ? 30 : kind === "busy" ? 10 : undefined,
  };
}

export async function readApiErrorMessage(
  response: Response,
  fallbackText: string
): Promise<string> {
  let serverError = "";
  let code = "";
  try {
    const data = (await response.json()) as {
      error?: string;
      code?: string;
    };
    serverError = typeof data?.error === "string" ? data.error : "";
    code = typeof data?.code === "string" ? data.code : "";
  } catch {
    serverError = "";
  }

  const base = serverError || fallbackText;
  if (response.status === 429 || code === "QUOTA_EXCEEDED") {
    return serverError || `Kuota AI sedang penuh (429). ${base}`;
  }
  if (response.status === 503 || code === "SERVER_BUSY") {
    return serverError || `Server AI sedang padat (503). ${base}`;
  }
  if (response.status === 403 || code === "API_KEY_INVALID") {
    return serverError || `Konfigurasi API server belum aktif (403). ${base}`;
  }
  return base;
}

export async function checkServerApiHealth(): Promise<"online" | "offline"> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "offline";
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const resp = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    return resp.ok ? "online" : "offline";
  } catch {
    return "offline";
  }
}
