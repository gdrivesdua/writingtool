const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const DEFAULT_TURNSTILE_SITE_KEY = "0x4AAAAAAG5mCdkCuEpuH60a";
const DEFAULT_TURNSTILE_ACTION = "figxo_public_ai";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      appearance?: "always" | "execute" | "interaction-only";
      size?: "compact" | "normal" | "flexible";
      execution?: "render" | "execute";
      callback?: (token: string) => void;
      "error-callback"?: (errorCode?: string) => boolean | void;
      "expired-callback"?: () => void;
      "timeout-callback"?: () => void;
      "unsupported-callback"?: () => void;
    }
  ) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface SecurityConfig {
  turnstileRequired: boolean;
  turnstileSiteKey: string;
  turnstileAction: string;
}

let configPromise: Promise<SecurityConfig> | null = null;
let scriptPromise: Promise<void> | null = null;

function formatTurnstileError(errorCode?: string): string {
  const code = (errorCode || "").trim();
  const suffix = code ? ` (kode: ${code})` : "";
  if (code === "110200") {
    return `Domain saat ini belum diizinkan pada widget Turnstile${suffix}. Pastikan Anda mengakses dari figxo.com atau tambahkan hostname ini di Cloudflare Turnstile.`;
  }
  if (code === "110100" || code === "110110" || code === "400020" || code === "400021") {
    return `Site key atau konfigurasi Turnstile tidak cocok${suffix}.`;
  }
  if (code === "200500") {
    return `Widget verifikasi Turnstile terblokir oleh jaringan atau ad-blocker${suffix}. Nonaktifkan pemblokir untuk situs ini lalu coba lagi.`;
  }
  if (code === "110600" || code === "110620") {
    return `Verifikasi anti-bot (Turnstile) timeout${suffix}. Silakan klik Retry.`;
  }
  return `Verifikasi anti-bot (Turnstile) gagal${suffix}.`;
}

async function fetchSecurityConfig(): Promise<SecurityConfig> {
  if (configPromise) return configPromise;
  const envSiteKey = (
    import.meta.env.VITE_TURNSTILE_SITE_KEY || DEFAULT_TURNSTILE_SITE_KEY
  ).trim();

  configPromise = (async () => {
    try {
      const resp = await fetch("/api/security-config", {
        method: "GET",
        cache: "no-store",
      });
      if (!resp.ok) {
        configPromise = null;
        return {
          turnstileRequired: false,
          turnstileSiteKey: envSiteKey,
          turnstileAction: DEFAULT_TURNSTILE_ACTION,
        };
      }
      const data = (await resp.json()) as Partial<SecurityConfig>;
      return {
        turnstileRequired: Boolean(data.turnstileRequired),
        turnstileSiteKey: (data.turnstileSiteKey || envSiteKey).trim(),
        turnstileAction: (
          data.turnstileAction || DEFAULT_TURNSTILE_ACTION
        ).trim(),
      };
    } catch {
      configPromise = null;
      return {
        turnstileRequired: false,
        turnstileSiteKey: envSiteKey,
        turnstileAction: DEFAULT_TURNSTILE_ACTION,
      };
    }
  })();

  return configPromise;
}

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          scriptPromise = null;
          reject(new Error("Turnstile script failed to load."));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile script failed to load."));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export async function getTurnstileToken(
  siteKey: string,
  action = DEFAULT_TURNSTILE_ACTION
): Promise<string> {
  await loadTurnstileScript();
  const turnstile = window.turnstile;
  if (!turnstile) {
    throw new Error("Turnstile widget unavailable.");
  }

  return new Promise<string>((resolve, reject) => {
    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.bottom = "12px";
    host.style.right = "12px";
    host.style.zIndex = "9999";
    document.body.appendChild(host);

    let widgetId = "";
    let settled = false;
    const cleanup = () => {
      if (widgetId) {
        try {
          turnstile.remove(widgetId);
        } catch {
          // ignore cleanup failure
        }
      }
      host.remove();
    };

    const settleResolve = (token: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      cleanup();
      resolve(token);
    };

    const settleReject = (err: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      cleanup();
      reject(err);
    };

    const timeout = window.setTimeout(() => {
      settleReject(new Error("Verifikasi anti-bot (Turnstile) timeout."));
    }, 20_000);

    try {
      // Omit invalid `size: "invisible"` and use `execution: "render"` alone
      // so Cloudflare's Invisible widget runs cleanly without duplicate execute calls.
      widgetId = turnstile.render(host, {
        sitekey: siteKey,
        action,
        appearance: "interaction-only",
        execution: "render",
        callback: (token) => settleResolve(token),
        "error-callback": (errorCode) => {
          settleReject(new Error(formatTurnstileError(errorCode)));
          return true;
        },
        "expired-callback": () => {
          settleReject(
            new Error("Token anti-bot (Turnstile) kedaluwarsa. Silakan coba lagi.")
          );
        },
        "timeout-callback": () => {
          settleReject(
            new Error("Verifikasi anti-bot (Turnstile) timeout. Silakan coba lagi.")
          );
        },
        "unsupported-callback": () => {
          settleReject(
            new Error(
              "Browser ini tidak mendukung verifikasi anti-bot (Turnstile)."
            )
          );
        },
      });
    } catch (err) {
      settleReject(
        err instanceof Error ? err : new Error(formatTurnstileError())
      );
    }
  });
}

function isPublicAiPost(input: RequestInfo | URL, init?: RequestInit): boolean {
  const method = (
    init?.method ||
    (input instanceof Request ? input.method : "GET")
  ).toUpperCase();
  if (method !== "POST") return false;

  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
      ? input.toString()
      : input.url;

  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin !== window.location.origin) return false;
    if (!parsed.pathname.startsWith("/api/")) return false;
    // Vault endpoints are already authenticated by verified Firebase ID tokens
    if (parsed.pathname.startsWith("/api/vault/")) return false;
    return true;
  } catch {
    return false;
  }
}

export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  if (!isPublicAiPost(input, init)) {
    return fetch(input, init);
  }

  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (headers.has("x-turnstile-token")) {
    return fetch(input, init);
  }

  const cfg = await fetchSecurityConfig();
  if (!cfg.turnstileRequired || !cfg.turnstileSiteKey) {
    return fetch(input, init);
  }

  const token = await getTurnstileToken(
    cfg.turnstileSiteKey,
    cfg.turnstileAction
  );
  headers.set("X-Turnstile-Token", token);

  return fetch(input, {
    ...init,
    headers,
  });
}
