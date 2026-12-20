import { Env, jsonResponse } from "./gemini.ts";

const DEFAULT_FIREBASE_PROJECT_ID = "loyal-voyager-5skhn";
const GOOGLE_SECURETOKEN_JWK_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface JwkKey extends JsonWebKey {
  kid?: string;
}

let cachedJwks: {
  expiresAt: number;
  keys: Map<string, CryptoKey>;
} | null = null;

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(input.length / 4) * 4, "=");
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T = Record<string, unknown>>(part: string): T {
  const bytes = base64UrlToBytes(part);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  const secs = Number(match[1]);
  if (!Number.isFinite(secs) || secs <= 0) return 3600;
  return Math.min(Math.max(secs, 300), 86_400);
}

async function getGooglePublicKeys(
  forceRefresh = false
): Promise<Map<string, CryptoKey>> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAt > now) {
    return cachedJwks.keys;
  }

  const resp = await fetch(GOOGLE_SECURETOKEN_JWK_URL, {
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${resp.status}).`);
  }

  const data = (await resp.json()) as { keys?: JwkKey[] };
  if (!Array.isArray(data.keys) || data.keys.length === 0) {
    throw new Error("Invalid Firebase JWK response.");
  }

  const keyMap = new Map<string, CryptoKey>();
  for (const jwk of data.keys) {
    if (!jwk.kid || jwk.kty !== "RSA") continue;
    try {
      const cryptoKey = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"]
      );
      keyMap.set(jwk.kid, cryptoKey);
    } catch {
      // Skip malformed individual JWK entries
    }
  }

  if (keyMap.size === 0) {
    throw new Error("No usable RSA public keys found in Firebase JWKS.");
  }

  const ttlMs = parseMaxAgeSeconds(resp.headers.get("cache-control")) * 1000;
  cachedJwks = {
    expiresAt: now + ttlMs,
    keys: keyMap,
  };
  return keyMap;
}

export async function verifyFirebaseIdToken(
  request: Request,
  env: Env
): Promise<
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; response: Response }
> {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: jsonResponse(
        {
          error:
            "Login Google diperlukan untuk mengakses endpoint Domain AI Vault.",
          code: "AUTH_REQUIRED",
        },
        401
      ),
    };
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return {
      ok: false,
      response: jsonResponse(
        {
          error: "Format token autentikasi tidak valid. Silakan login ulang.",
          code: "AUTH_INVALID",
        },
        401
      ),
    };
  }

  try {
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
    if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: "Header token autentikasi tidak didukung.",
            code: "AUTH_INVALID",
          },
          401
        ),
      };
    }

    let keys = await getGooglePublicKeys(false);
    let cryptoKey = keys.get(header.kid);
    if (!cryptoKey) {
      keys = await getGooglePublicKeys(true);
      cryptoKey = keys.get(header.kid);
    }
    if (!cryptoKey) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: "Kunci verifikasi token tidak dikenali. Silakan login ulang.",
            code: "AUTH_INVALID",
          },
          401
        ),
      };
    }

    const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signatureBytes = base64UrlToBytes(parts[2]);
    const isSigValid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      signatureBytes,
      signedData
    );
    if (!isSigValid) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: "Tanda tangan token login tidak valid. Silakan login ulang.",
            code: "AUTH_INVALID",
          },
          401
        ),
      };
    }

    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email?: string;
      email_verified?: boolean;
    }>(parts[1]);

    const projectId =
      (env.FIREBASE_PROJECT_ID || "").trim() || DEFAULT_FIREBASE_PROJECT_ID;
    const expectedIss = `https://securetoken.google.com/${projectId}`;
    const nowSec = Math.floor(Date.now() / 1000);
    const skewSec = 30;

    if (
      payload.aud !== projectId ||
      payload.iss !== expectedIss ||
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      typeof payload.exp !== "number" ||
      payload.exp <= nowSec - skewSec ||
      typeof payload.iat !== "number" ||
      payload.iat > nowSec + skewSec ||
      (typeof payload.auth_time === "number" &&
        payload.auth_time > nowSec + skewSec)
    ) {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: "Sesi login telah kedaluwarsa atau tidak valid. Silakan login ulang.",
            code: "AUTH_EXPIRED",
          },
          401
        ),
      };
    }

    if (payload.email_verified !== true || typeof payload.email !== "string") {
      return {
        ok: false,
        response: jsonResponse(
          {
            error: "Akun Google harus memiliki email yang sudah terverifikasi.",
            code: "AUTH_FORBIDDEN",
          },
          403
        ),
      };
    }

    return {
      ok: true,
      user: {
        uid: payload.sub,
        email: payload.email.toLowerCase(),
        emailVerified: true,
      },
    };
  } catch (err) {
    console.error("[FirebaseAuth] Token verification failed:", err);
    return {
      ok: false,
      response: jsonResponse(
        {
          error:
            "Gagal memverifikasi sesi login di server. Silakan coba login ulang.",
          code: "AUTH_VERIFICATION_ERROR",
        },
        401
      ),
    };
  }
}
