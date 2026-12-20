export interface ParsedTrendItem {
  title: string;
  approxTraffic: string;
  pubDate: string;
  newsTitle?: string;
  newsSource?: string;
  newsUrl?: string;
  exploreUrl: string;
}

export const ALLOWED_GEOS = new Set(["ID", "US", "GB", "SG", "MY", "AU"]);

export const DOMAIN_HOSTNAME_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

export function extractTag(xml: string, tagName: string): string {
  const escaped = tagName.replace(":", "\\:");
  const match = xml.match(
    new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i")
  );
  if (!match) return "";
  return decodeXmlEntities(
    match[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, "$1").trim()
  );
}

export async function fetchGoogleTrendsRss(
  rawGeo: string
): Promise<ParsedTrendItem[]> {
  const geo = ALLOWED_GEOS.has(rawGeo.toUpperCase())
    ? rawGeo.toUpperCase()
    : "ID";
  const rssUrl = `https://trends.google.com/trending/rss?geo=${geo}`;
  const response = await fetch(rssUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; FIGXO/1.0)" },
  });
  if (!response.ok) {
    throw new Error(`Gagal mengambil feed Google Trends (${response.status}).`);
  }
  const xml = await response.text();
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

  return itemMatches.slice(0, 20).map((itemXml) => {
    const title = extractTag(itemXml, "title");
    const approxTraffic = extractTag(itemXml, "ht:approx_traffic") || "100+";
    const pubDate = extractTag(itemXml, "pubDate");
    const firstNewsMatch = itemXml.match(/<ht:news_item>[\s\S]*?<\/ht:news_item>/i);
    const firstNewsXml = firstNewsMatch ? firstNewsMatch[0] : "";

    return {
      title,
      approxTraffic,
      pubDate,
      newsTitle: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_title") || undefined
        : undefined,
      newsSource: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_source") || undefined
        : undefined,
      newsUrl: firstNewsXml
        ? extractTag(firstNewsXml, "ht:news_item_url") || undefined
        : undefined,
      exploreUrl: `https://trends.google.com/trends/explore?q=${encodeURIComponent(title)}&geo=${geo}`,
    };
  });
}

export async function fetchGoogleAutocomplete(
  query: string,
  geo: string
): Promise<string[]> {
  const hl = geo === "ID" ? "id" : "en";
  const gl = ALLOWED_GEOS.has(geo.toUpperCase()) ? geo.toLowerCase() : "id";
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${hl}&gl=${gl}&q=${encodeURIComponent(query)}`;
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return data[1]
        .filter((item): item is string => typeof item === "string")
        .slice(0, 8);
    }
    return [];
  } catch {
    return [];
  }
}

export function normalizeDomainInput(raw: string): string {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^https?:\/\//, "");
  cleaned = cleaned.split("/")[0] || "";
  cleaned = cleaned.split("?")[0] || "";
  cleaned = cleaned.split("#")[0] || "";
  cleaned = cleaned.split(":")[0] || "";
  cleaned = cleaned.replace(/\.+$/, "");
  if (cleaned.startsWith("www.")) {
    cleaned = cleaned.slice(4);
  }
  return cleaned;
}

export function toIsoDateOnly(rawDate: unknown): string {
  if (typeof rawDate !== "string" || !rawDate.trim()) return "";
  const parsedMs = Date.parse(rawDate);
  if (Number.isNaN(parsedMs)) return "";
  return new Date(parsedMs).toISOString().slice(0, 10);
}

export function extractRegistrarFromRdap(
  entities: unknown
): { registrar: string; ianaId: string } {
  if (!Array.isArray(entities)) return { registrar: "", ianaId: "" };
  for (const entity of entities) {
    if (!entity || typeof entity !== "object") continue;
    const roles =
      "roles" in entity && Array.isArray(entity.roles) ? entity.roles : [];
    if (!roles.includes("registrar")) continue;

    let registrar = "";
    let ianaId = "";

    if (
      "vcardArray" in entity &&
      Array.isArray(entity.vcardArray) &&
      Array.isArray(entity.vcardArray[1])
    ) {
      for (const prop of entity.vcardArray[1]) {
        if (
          Array.isArray(prop) &&
          prop[0] === "fn" &&
          typeof prop[3] === "string"
        ) {
          registrar = prop[3].trim();
          break;
        }
      }
    }

    if ("publicIds" in entity && Array.isArray(entity.publicIds)) {
      for (const pid of entity.publicIds) {
        if (
          pid &&
          typeof pid === "object" &&
          "identifier" in pid &&
          typeof pid.identifier === "string"
        ) {
          ianaId = pid.identifier.trim();
          break;
        }
      }
    }

    if (!registrar && "handle" in entity && typeof entity.handle === "string") {
      registrar = entity.handle.trim();
    }

    return { registrar, ianaId };
  }
  return { registrar: "", ianaId: "" };
}

export async function fetchWithTimeout(
  url: string,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/rdap+json, application/json",
        "User-Agent": "FIGXO-RDAP-Checker/1.0",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

// Pure-TypeScript IPv4/IPv6 SSRF guard (no node:net dependency)
const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isValidIpv4(ip: string): boolean {
  const match = ip.match(IPV4_PATTERN);
  if (!match) return false;
  for (let i = 1; i <= 4; i += 1) {
    const part = Number(match[i]);
    if (Number.isNaN(part) || part < 0 || part > 255) return false;
  }
  return true;
}

export function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
  ) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isValidIpv6(ip: string): boolean {
  if (!ip.includes(":")) return false;
  // Basic structural validation for standard and IPv4-mapped IPv6 literals
  const unbracketed = ip.replace(/^\[|\]$/g, "");
  if (!/^[0-9a-f:.]+$/i.test(unbracketed)) return false;
  const doubleColonCount = (unbracketed.match(/::/g) || []).length;
  if (doubleColonCount > 1) return false;
  if (unbracketed.includes(".")) {
    const lastColon = unbracketed.lastIndexOf(":");
    const tail = unbracketed.slice(lastColon + 1);
    if (!isValidIpv4(tail)) return false;
  }
  return true;
}

export function isPublicIpAddress(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!ip) return false;
  if (isValidIpv4(ip)) {
    return !isPrivateOrReservedIpv4(ip);
  }
  if (isValidIpv6(ip)) {
    if (ip === "::1" || ip === "::") return false;
    if (ip.startsWith("::ffff:")) {
      const mapped = ip.slice(7);
      if (isValidIpv4(mapped)) return !isPrivateOrReservedIpv4(mapped);
      return false;
    }
    if (ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) {
      return false;
    }
    if (ip.startsWith("ff")) return false; // multicast
    if (ip.startsWith("2001:db8:")) return false; // documentation
    return true;
  }
  return false;
}

interface DohAnswer {
  name?: string;
  type?: number;
  data?: string;
}

interface DohResponse {
  Status?: number;
  Answer?: DohAnswer[];
}

export async function resolveDnsJson(
  hostname: string,
  type: "A" | "AAAA" | "NS",
  timeoutMs = 4000
): Promise<string[]> {
  const typeCode = type === "A" ? 1 : type === "AAAA" ? 28 : 2;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/dns-json",
        "User-Agent": "FIGXO-WebmasterAudit/1.0",
      },
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as DohResponse;
    if (data.Status !== 0 || !Array.isArray(data.Answer)) return [];
    return data.Answer.filter(
      (a) => a && a.type === typeCode && typeof a.data === "string"
    )
      .map((a) => String(a.data).trim().replace(/\.+$/, ""))
      .filter(Boolean);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveValidatedPublicIps(
  hostname: string
): Promise<{ ok: boolean; ips: string[]; error?: string }> {
  const normalizedHost = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalizedHost) {
    return { ok: false, ips: [], error: "Hostname kosong" };
  }

  // Block raw IP literal targets if they are private/reserved, allow only valid public IPs
  if (isValidIpv4(normalizedHost) || isValidIpv6(normalizedHost)) {
    if (!isPublicIpAddress(normalizedHost)) {
      return {
        ok: false,
        ips: [],
        error: "IP tujuan berada pada jaringan internal yang dibatasi",
      };
    }
    return { ok: true, ips: [normalizedHost] };
  }

  if (
    normalizedHost === "localhost" ||
    normalizedHost.endsWith(".localhost") ||
    normalizedHost.endsWith(".local") ||
    normalizedHost.endsWith(".internal")
  ) {
    return {
      ok: false,
      ips: [],
      error: "Hostname lokal/internal tidak diizinkan",
    };
  }

  try {
    const [ipv4s, ipv6s] = await Promise.all([
      resolveDnsJson(normalizedHost, "A"),
      resolveDnsJson(normalizedHost, "AAAA"),
    ]);
    const ips = Array.from(new Set([...ipv4s, ...ipv6s])).filter(Boolean);
    if (ips.length === 0) {
      return { ok: false, ips: [], error: "DNS record tidak ditemukan" };
    }
    if (ips.some((ip) => !isPublicIpAddress(ip))) {
      return {
        ok: false,
        ips: [],
        error: "IP tujuan berada pada jaringan internal yang dibatasi",
      };
    }
    return { ok: true, ips };
  } catch (err) {
    return {
      ok: false,
      ips: [],
      error:
        err instanceof Error
          ? `DNS lookup gagal (${err.message})`
          : "DNS lookup gagal",
    };
  }
}

export async function safeExternalHttpGet(
  initialUrl: string,
  timeoutMs = 5000,
  method: "GET" | "HEAD" = "GET"
): Promise<{
  ok: boolean;
  status: number | null;
  finalUrl: string;
  body: string;
  elapsedMs: number;
  error?: string;
}> {
  const start = Date.now();
  let currentUrl = initialUrl;

  for (let hop = 0; hop < 3; hop += 1) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      return {
        ok: false,
        status: null,
        finalUrl: currentUrl,
        body: "",
        elapsedMs: Date.now() - start,
        error: "URL tidak valid",
      };
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        ok: false,
        status: null,
        finalUrl: currentUrl,
        body: "",
        elapsedMs: Date.now() - start,
        error: "Skema URL dibatasi hanya HTTP/HTTPS",
      };
    }

    const dnsCheck = await resolveValidatedPublicIps(parsed.hostname);
    if (!dnsCheck.ok) {
      return {
        ok: false,
        status: null,
        finalUrl: currentUrl,
        body: "",
        elapsedMs: Date.now() - start,
        error: dnsCheck.error || "DNS gagal",
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(currentUrl, {
        method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; FIGXO-WebmasterAudit/1.0)",
          Accept: "text/html,application/xml,text/plain,*/*;q=0.8",
        },
      });

      if (resp.status >= 300 && resp.status < 400) {
        const location = resp.headers.get("location");
        if (location) {
          resp.body?.cancel().catch(() => {});
          currentUrl = new URL(location, currentUrl).toString();
          continue;
        }
      }

      const rawText = method === "HEAD" ? "" : await resp.text();
      const body = rawText.slice(0, 350_000);
      return {
        ok: resp.ok,
        status: resp.status,
        finalUrl: currentUrl,
        body,
        elapsedMs: Date.now() - start,
      };
    } catch (err) {
      const message =
        err instanceof Error && err.name === "AbortError"
          ? "Timeout permintaan HTTP"
          : err instanceof Error
          ? err.message
          : "Permintaan HTTP gagal";
      return {
        ok: false,
        status: null,
        finalUrl: currentUrl,
        body: "",
        elapsedMs: Date.now() - start,
        error: message,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    status: null,
    finalUrl: currentUrl,
    body: "",
    elapsedMs: Date.now() - start,
    error: "Terlalu banyak pengalihan (redirect)",
  };
}
