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
      size?: "invisible" | "compact" | "normal" | "flexible";
      execution?: "render" | "execute";
      callback?: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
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
      return {
        turnstileRequired: false,
        turnstileSiteKey: envSiteKey,
        turnstileAction: DEFAULT_TURNSTILE_ACTION,
      };
    }
  })();

  return configPromise;
}

function loadTurnstileScript(): Promise<void> {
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
        () => reject(new Error("Turnstile script failed to load.")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Turnstile script failed to load."));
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

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Verifikasi anti-bot (Turnstile) timeout."));
    }, 20_000);

    try {
      widgetId = turnstile.render(host, {
        sitekey: siteKey,
        action,
        size: "invisible",
        callback: (token) => {
          window.clearTimeout(timeout);
          cleanup();
          resolve(token);
        },
        "error-callback": () => {
          window.clearTimeout(timeout);
          cleanup();
          reject(new Error("Verifikasi anti-bot (Turnstile) gagal."));
        },
        "expired-callback": () => {
          window.clearTimeout(timeout);
          cleanup();
          reject(new Error("Token anti-bot (Turnstile) kedaluwarsa."));
        },
      });
      turnstile.execute(widgetId);
    } catch (err) {
      window.clearTimeout(timeout);
      cleanup();
      reject(err);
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
