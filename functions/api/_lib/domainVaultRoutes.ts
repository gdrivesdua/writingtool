import {
  Env,
  GroundedSource,
  MODEL_ID,
  SIX_PILLAR_GUIDANCE_EN,
  SIX_PILLAR_GUIDANCE_ID,
  executeGeminiWithFallback,
  getAiClient,
  handleGeminiError,
  jsonResponse,
  outputLangDirective,
  readJsonBody,
  runGroundedResearch,
} from "./gemini.ts";
import {
  DOMAIN_HOSTNAME_REGEX,
  extractRegistrarFromRdap,
  fetchWithTimeout,
  normalizeDomainInput,
  resolveDnsJson,
  resolveValidatedPublicIps,
  safeExternalHttpGet,
  toIsoDateOnly,
} from "./trendsAndWeb.ts";

// Live Domain Age & WHOIS/RDAP Checker
export async function handleDomainCheckAge(
  request: Request
): Promise<Response> {
  const url = new URL(request.url);
  const rawDomain = (url.searchParams.get("domain") || "").slice(0, 253);
  const domain = normalizeDomainInput(rawDomain);
  const dnsrobotUrl = `https://dnsrobot.net/domain-age-checker?domain=${encodeURIComponent(
    domain || rawDomain.trim() || "test.com"
  )}`;

  if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
    return jsonResponse(
      {
        error:
          "Format nama domain tidak valid. Gunakan format seperti test.com atau calculator.my.id.",
        dnsrobotUrl,
      },
      400
    );
  }

  const rdapTargets: Array<{ label: string; url: string }> = domain.endsWith(
    ".id"
  )
    ? [
        {
          label: "RDAP PANDI (rdap.pandi.id)",
          url: `https://rdap.pandi.id/rdap/domain/${encodeURIComponent(domain)}`,
        },
        {
          label: "RDAP Registry (rdap.org)",
          url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
        },
      ]
    : domain.endsWith(".com")
    ? [
        {
          label: "RDAP Verisign (.com)",
          url: `https://rdap.verisign.com/com/v1/domain/${encodeURIComponent(domain)}`,
        },
        {
          label: "RDAP Registry (rdap.org)",
          url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
        },
      ]
    : domain.endsWith(".net")
    ? [
        {
          label: "RDAP Verisign (.net)",
          url: `https://rdap.verisign.com/net/v1/domain/${encodeURIComponent(domain)}`,
        },
        {
          label: "RDAP Registry (rdap.org)",
          url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
        },
      ]
    : [
        {
          label: "RDAP Registry (rdap.org)",
          url: `https://rdap.org/domain/${encodeURIComponent(domain)}`,
        },
      ];

  let rdapData: Record<string, unknown> | null = null;
  let rdapSource = "";
  let lastStatus = 0;

  for (const target of rdapTargets) {
    try {
      const resp = await fetchWithTimeout(target.url, 8000);
      lastStatus = resp.status;
      if (resp.ok) {
        const json = (await resp.json()) as Record<string, unknown>;
        if (json && typeof json === "object") {
          rdapData = json;
          rdapSource = target.label;
          break;
        }
      }
    } catch {
      // try next allowlisted RDAP target
    }
  }

  if (!rdapData) {
    return jsonResponse(
      {
        error:
          lastStatus === 404
            ? `Data RDAP untuk ${domain} tidak ditemukan (domain mungkin belum terdaftar atau registry menutup lookup publik).`
            : `Server RDAP sedang sibuk/timeout saat memeriksa ${domain}. Silakan cek langsung melalui DNSRobot.`,
        domain,
        dnsrobotUrl,
      },
      lastStatus === 404 ? 404 : 502
    );
  }

  const events = Array.isArray(rdapData.events) ? rdapData.events : [];
  let registered = "";
  let expires = "";
  let lastChanged = "";

  for (const ev of events) {
    if (!ev || typeof ev !== "object") continue;
    const action =
      "eventAction" in ev && typeof ev.eventAction === "string"
        ? ev.eventAction.toLowerCase()
        : "";
    const dateStr = "eventDate" in ev ? toIsoDateOnly(ev.eventDate) : "";
    if (!dateStr) continue;
    if (action === "registration" && !registered) registered = dateStr;
    if (action === "expiration" && !expires) expires = dateStr;
    if (action === "last changed" && !lastChanged) lastChanged = dateStr;
  }

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  let ageDays = 0;
  let ageYears = 0;
  if (registered) {
    const regMs = Date.parse(`${registered}T00:00:00Z`);
    if (!Number.isNaN(regMs)) {
      ageDays = Math.max(0, Math.floor((todayUtc - regMs) / 86400000));
      ageYears = Math.floor(ageDays / 365);
    }
  }

  let daysToExpiry = 365;
  if (expires) {
    const expMs = Date.parse(`${expires}T00:00:00Z`);
    if (!Number.isNaN(expMs)) {
      daysToExpiry = Math.ceil((expMs - todayUtc) / 86400000);
    }
  }

  const { registrar, ianaId } = extractRegistrarFromRdap(rdapData.entities);
  const statusList = Array.isArray(rdapData.status)
    ? rdapData.status.filter((s): s is string => typeof s === "string")
    : [];
  const domainStatus = statusList.includes("active")
    ? "ok"
    : statusList[0] || "ok";

  // Optional fast Wayback CDX lookup for first archive timestamp (3.5s max)
  let firstArchived = "";
  let archivedBeforeRegistration: "yes" | "no" | "" = "";
  try {
    const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(
      domain
    )}&output=json&limit=1&fl=timestamp&filter=statuscode:200`;
    const cdxResp = await fetchWithTimeout(cdxUrl, 3500);
    if (cdxResp.ok) {
      const cdxRows = (await cdxResp.json()) as unknown;
      if (
        Array.isArray(cdxRows) &&
        cdxRows.length >= 2 &&
        Array.isArray(cdxRows[1]) &&
        typeof cdxRows[1][0] === "string" &&
        cdxRows[1][0].length >= 8
      ) {
        const ts = cdxRows[1][0];
        firstArchived = `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
        if (registered) {
          archivedBeforeRegistration =
            firstArchived < registered ? "yes" : "no";
        }
      }
    }
  } catch {
    // Wayback lookup is optional; ignore timeouts/errors
  }

  return jsonResponse({
    domain,
    registered,
    expires,
    lastChanged,
    ageDays,
    ageYears,
    daysToExpiry,
    registrar,
    ianaId,
    domainStatus,
    firstArchived,
    archivedBeforeRegistration,
    source: rdapSource,
    dnsrobotUrl,
    checkedAt: new Date().toISOString(),
  });
}

// Live Domain Footprint Audit (Cloudflare DNS-over-HTTPS + Web Fetch API)
// Note: Cloudflare Pages Functions do not expose raw TLS sockets, so SSL validity
// is checked via verified HTTPS fetch handshake; sslExpiresAt and sslIssuer are left blank honestly.
export async function handleDomainFootprintAudit(
  request: Request
): Promise<Response> {
  const url = new URL(request.url);
  const rawDomain = url.searchParams.get("domain") || "";
  const domain = normalizeDomainInput(rawDomain);

  if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
    return jsonResponse(
      {
        error:
          "Format nama domain tidak valid untuk audit footprint (contoh: calculator.my.id).",
      },
      400
    );
  }

  const auditedAt = new Date().toISOString();
  const errors: string[] = [];

  const [dnsCheck, nsRecords] = await Promise.all([
    resolveValidatedPublicIps(domain),
    resolveDnsJson(domain, "NS"),
  ]);

  const nameservers = nsRecords.map((n) => n.toLowerCase());

  if (!dnsCheck.ok) {
    if (dnsCheck.error) errors.push(dnsCheck.error);
    return jsonResponse({
      domain,
      auditedAt,
      dnsResolved: false,
      ips: [],
      nameservers,
      httpStatus: null,
      finalUrl: "",
      responseTimeMs: null,
      sslValid: false,
      sslExpiresAt: "",
      sslIssuer: "",
      isParked: true,
      parkedReason:
        "DNS A/AAAA belum terhubung ke server hosting atau domain belum dipointing.",
      robotsTxt: { found: false, blocksAll: false, sitemaps: [] },
      sitemapXml: {
        found: false,
        url: "",
        estimatedUrls: 0,
        isIndex: false,
      },
      requiredPages: {
        about: false,
        contact: false,
        privacyPolicy: false,
        disclaimer: false,
      },
      adsTxt: { found: false, hasGoogleLine: false },
      scripts: { adsbygoogle: false, gtag: false, publisherId: "" },
      pageTitle: "",
      errors,
    });
  }

  // Probe homepage via HTTPS first (also serves as strict TLS handshake verification)
  const httpsHome = await safeExternalHttpGet(`https://${domain}/`, 5500, "GET");
  const sslValid = Boolean(
    httpsHome.status !== null && httpsHome.finalUrl.startsWith("https://")
  );
  if (!sslValid && httpsHome.error) {
    errors.push(`SSL/HTTPS: ${httpsHome.error}`);
  }

  let homeRes = httpsHome;
  if (homeRes.status === null) {
    const httpFallback = await safeExternalHttpGet(
      `http://${domain}/`,
      4500,
      "GET"
    );
    if (httpFallback.status !== null) {
      homeRes = httpFallback;
    } else if (httpFallback.error) {
      errors.push(`HTTP: ${httpFallback.error}`);
    }
  }

  const baseOrigin =
    homeRes.finalUrl && homeRes.finalUrl.startsWith("http")
      ? new URL(homeRes.finalUrl).origin
      : `https://${domain}`;

  const html = homeRes.body || "";
  const htmlLower = html.toLowerCase();
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch
    ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 140)
    : "";

  const parkedNsKeywords = [
    "sedoparking",
    "bodis",
    "afternic",
    "dan.com",
    "parkingcrew",
    "hugedomains",
    "above.com",
    "undeveloped",
    "cashparking",
  ];
  const parkedBodyKeywords = [
    "domain is for sale",
    "buy this domain",
    "this domain may be for sale",
    "domain ini dijual",
    "sedo domain parking",
    "parked free",
    "coming soon!",
    "website is under construction",
    "default web site page",
    "welcome to nginx!",
    "apache2 debian default page",
    "apache2 ubuntu default page",
  ];
  const matchedNsPark = nameservers.find((ns) =>
    parkedNsKeywords.some((kw) => ns.includes(kw))
  );
  const matchedUrlPark = parkedNsKeywords.some((kw) =>
    (homeRes.finalUrl || "").toLowerCase().includes(kw)
  );
  const matchedBodyPark = parkedBodyKeywords.find((kw) =>
    htmlLower.includes(kw)
  );

  let isParked = false;
  let parkedReason = "";
  if (homeRes.status === null) {
    isParked = true;
    parkedReason =
      "Server web tidak merespons HTTP/HTTPS (hosting belum aktif atau terblokir firewall).";
  } else if (matchedNsPark) {
    isParked = true;
    parkedReason = `Nameserver mengarah ke layanan parkir (${matchedNsPark}).`;
  } else if (matchedUrlPark) {
    isParked = true;
    parkedReason = `Dialihkan ke marketplace/halaman parkir (${homeRes.finalUrl}).`;
  } else if (matchedBodyPark) {
    isParked = true;
    parkedReason = `Konten terdeteksi sebagai halaman parkir/default ("${matchedBodyPark}").`;
  } else if (html.trim().length > 0 && html.trim().length < 250) {
    isParked = true;
    parkedReason =
      "Respon HTML sangat tipis (< 250 karakter), indikasi halaman kosong/placeholder.";
  }

  const adsbygoogle =
    htmlLower.includes("adsbygoogle.js") ||
    htmlLower.includes("pagead2.googlesyndication.com");
  const gtag =
    htmlLower.includes("googletagmanager.com/gtag/js") ||
    /\bg-[a-z0-9]{8,12}\b/i.test(html);
  const pubMatch = html.match(/ca-pub-\d{10,20}/i);
  const publisherId = pubMatch ? pubMatch[0].toLowerCase() : "";

  const linkMatches = Array.from(
    htmlLower.matchAll(/href\s*=\s*["']([^"']+)["']/gi)
  ).map((m) => m[1]);

  const hasLinkMatching = (patterns: string[]) =>
    linkMatches.some((href) => patterns.some((p) => href.includes(p)));

  let hasAbout = hasLinkMatching(["/about", "tentang", "profil"]);
  let hasContact = hasLinkMatching(["/contact", "kontak", "hubungi"]);
  let hasPrivacy = hasLinkMatching(["privacy", "privasi"]);
  let hasDisclaimer = hasLinkMatching(["disclaimer", "penafian", "sangkal"]);

  const probePathStatus = async (urlPath: string): Promise<boolean> => {
    const resProbe = await safeExternalHttpGet(
      `${baseOrigin}${urlPath}`,
      3200,
      "HEAD"
    );
    if (resProbe.status && resProbe.status >= 200 && resProbe.status < 400) {
      return true;
    }
    if (resProbe.status === 405) {
      const getProbe = await safeExternalHttpGet(
        `${baseOrigin}${urlPath}`,
        3200,
        "GET"
      );
      return Boolean(
        getProbe.status && getProbe.status >= 200 && getProbe.status < 400
      );
    }
    return false;
  };

  const [
    robotsRes,
    adsRes,
    sitemapInitRes,
    aboutProbe,
    contactProbe,
    privacyProbe,
    disclaimerProbe,
  ] = await Promise.all([
    safeExternalHttpGet(`${baseOrigin}/robots.txt`, 3500, "GET"),
    safeExternalHttpGet(`${baseOrigin}/ads.txt`, 3500, "GET"),
    safeExternalHttpGet(`${baseOrigin}/sitemap.xml`, 4000, "GET"),
    hasAbout ? Promise.resolve(true) : probePathStatus("/about"),
    hasContact ? Promise.resolve(true) : probePathStatus("/contact"),
    hasPrivacy ? Promise.resolve(true) : probePathStatus("/privacy-policy"),
    hasDisclaimer ? Promise.resolve(true) : probePathStatus("/disclaimer"),
  ]);

  hasAbout = hasAbout || aboutProbe;
  hasContact = hasContact || contactProbe;
  hasPrivacy = hasPrivacy || privacyProbe;
  hasDisclaimer = hasDisclaimer || disclaimerProbe;

  const robotsFound = Boolean(
    robotsRes.status === 200 &&
      !robotsRes.body.trim().toLowerCase().startsWith("<!doctype") &&
      !robotsRes.body.trim().toLowerCase().startsWith("<html")
  );
  const robotsSitemaps: string[] = [];
  let robotsBlocksAll = false;
  if (robotsFound) {
    for (const line of robotsRes.body.split(/\r?\n/)) {
      const trimmed = line.trim();
      const lower = trimmed.toLowerCase();
      if (lower.startsWith("sitemap:")) {
        const smUrl = trimmed.slice(8).trim();
        if (smUrl.startsWith("http")) robotsSitemaps.push(smUrl);
      }
      if (lower === "disallow: /") {
        robotsBlocksAll = true;
      }
    }
  }

  let sitemapRes = sitemapInitRes;
  let sitemapUrl = `${baseOrigin}/sitemap.xml`;
  const isValidXmlSitemap = (resObj: typeof sitemapRes) =>
    Boolean(
      resObj.status === 200 &&
        (resObj.body.toLowerCase().includes("<urlset") ||
          resObj.body.toLowerCase().includes("<sitemapindex"))
    );

  if (!isValidXmlSitemap(sitemapRes) && robotsSitemaps.length > 0) {
    const candidate = robotsSitemaps[0];
    try {
      const candUrl = new URL(candidate);
      if (
        candUrl.hostname === domain ||
        candUrl.hostname === `www.${domain}`
      ) {
        const altRes = await safeExternalHttpGet(candidate, 4000, "GET");
        if (isValidXmlSitemap(altRes)) {
          sitemapRes = altRes;
          sitemapUrl = candidate;
        }
      }
    } catch {
      // ignore malformed sitemap URL in robots.txt
    }
  }

  const sitemapFound = isValidXmlSitemap(sitemapRes);
  const isSitemapIndex =
    sitemapFound && sitemapRes.body.toLowerCase().includes("<sitemapindex");
  const locCount = sitemapFound
    ? (sitemapRes.body.match(/<loc>/gi) || []).length
    : 0;

  const adsFound = Boolean(
    adsRes.status === 200 &&
      !adsRes.body.trim().toLowerCase().startsWith("<!doctype") &&
      !adsRes.body.trim().toLowerCase().startsWith("<html") &&
      adsRes.body.trim().length > 5
  );
  const adsHasGoogleLine =
    adsFound && /google\.com\s*,\s*pub-\d+/i.test(adsRes.body);

  if (homeRes.status && homeRes.status >= 400) {
    errors.push(`Status HTTP beranda mengembalikan ${homeRes.status}`);
  }

  return jsonResponse({
    domain,
    auditedAt,
    dnsResolved: true,
    ips: dnsCheck.ips,
    nameservers,
    httpStatus: homeRes.status,
    finalUrl: homeRes.finalUrl,
    responseTimeMs: homeRes.elapsedMs,
    sslValid,
    sslExpiresAt: "",
    sslIssuer: "",
    isParked,
    parkedReason,
    robotsTxt: {
      found: robotsFound,
      blocksAll: robotsBlocksAll,
      sitemaps: robotsSitemaps,
    },
    sitemapXml: {
      found: sitemapFound,
      url: sitemapFound ? sitemapUrl : "",
      estimatedUrls: locCount,
      isIndex: isSitemapIndex,
    },
    requiredPages: {
      about: hasAbout,
      contact: hasContact,
      privacyPolicy: hasPrivacy,
      disclaimer: hasDisclaimer,
    },
    adsTxt: {
      found: adsFound,
      hasGoogleLine: adsHasGoogleLine,
    },
    scripts: {
      adsbygoogle,
      gtag,
      publisherId,
    },
    pageTitle,
    errors,
  });
}

// Cache 6 jam per isolate untuk Gemini Search Grounding SERP per domain + keyword
const SERP_GROUNDING_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const serpGroundingCache = new Map<
  string,
  {
    expiresAt: number;
    data: {
      domain: string;
      checkedAt: string;
      mainKeywordUsed: string;
      domainPresenceIndication:
        | "terindikasi"
        | "minim-atau-belum"
        | "tidak-pasti";
      aiOverviewRisk: "yes" | "no" | "unknown";
      mainQueryNotes: string;
      summary: string;
      estimatedIndexedHint: string;
      sources: GroundedSource[];
      isEstimate: true;
    };
  }
>();

export async function handleDomainSerpGrounding(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await readJsonBody<{
      domain?: string;
      mainKeyword?: string;
      niche?: string;
      concept?: string;
      forceRefresh?: boolean;
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = body.uiLanguage === "en";

    const domain = normalizeDomainInput(body.domain || "");
    if (!domain || !DOMAIN_HOSTNAME_REGEX.test(domain)) {
      return jsonResponse(
        {
          error: isEn
            ? "Invalid domain name for quick SERP Grounding check (e.g., calculator.com)."
            : "Nama domain tidak valid untuk Cek Cepat SERP Grounding (contoh: calculator.my.id).",
        },
        400
      );
    }

    const defaultKw = domain.split(".")[0]?.replace(/-/g, " ") || domain;
    const mainKeywordUsed = (body.mainKeyword || defaultKw)
      .trim()
      .slice(0, 120);
    const cacheKey = `${domain}::${mainKeywordUsed.toLowerCase()}::${isEn ? "en" : "id"}`;

    if (!body.forceRefresh) {
      const cached = serpGroundingCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return jsonResponse({
          ...cached.data,
          fromCache: true,
        });
      }
    }

    const ai = getAiClient(env);
    const researchPrompt = `Lakukan penelusuran web Google Search untuk memeriksa indikasi konteks SERP (bukan angka GSC eksak) bagi domain "${domain}" dan kueri utama "${mainKeywordUsed}" (Niche: ${
      body.niche || "Umum"
    }, Konsep: ${body.concept || "-"}).

Tolong periksa secara faktual dari hasil penelusuran:
1. Apakah domain "${domain}" atau halaman dari "site:${domain}" muncul / terindeks / disebut di hasil pencarian web Google?
2. Untuk kata kunci "${mainKeywordUsed}", apakah tipe kuerinya sangat rentan dijawab langsung oleh AI Overview / AI Answer di bagian atas SERP, atau lebih cocok untuk micro-tool/kalkulator/referensi interaktif?
3. Catatan singkat lanskap SERP kueri utama (jenis kompetitor yang mendominasi dan celah agar tidak tersapu AI Overview).`;

    const research = await runGroundedResearch(ai, researchPrompt, false);

    const { result: structured } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
          system_instruction:
            "Kamu adalah Analis SERP & Kebijakan Indeks Webmaster. Susun ringkasan ESTIMASI hasil pencarian web secara jujur. Jika hasil penelusuran tidak menemukan halaman dari domain tersebut, nyatakan 'minim-atau-belum' atau 'tidak-pasti' dan JANGAN mengarang jumlah indeks eksak." +
            outputLangDirective(isEn),
          input: `Domain: ${domain}
Kueri Utama: ${mainKeywordUsed}

Hasil penelusuran Google Search Grounding:
${research.text}

Sumber kutipan URL yang ditemukan (${research.sources.length}):
${research.sources.map((s) => `- ${s.title || s.url}: ${s.url}`).join("\n") || "(tidak ada URL kutipan langsung)"}`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                domainPresenceIndication: {
                  type: "string",
                  enum: ["terindikasi", "minim-atau-belum", "tidak-pasti"],
                },
                aiOverviewRisk: {
                  type: "string",
                  enum: ["yes", "no", "unknown"],
                },
                estimatedIndexedHint: { type: "string" },
                mainQueryNotes: { type: "string" },
                summary: { type: "string" },
              },
              required: [
                "domainPresenceIndication",
                "aiOverviewRisk",
                "estimatedIndexedHint",
                "mainQueryNotes",
                "summary",
              ],
            },
          },
        });
      },
      MODEL_ID
    );

    const parsed = JSON.parse(structured.output_text || "{}") as {
      domainPresenceIndication?:
        | "terindikasi"
        | "minim-atau-belum"
        | "tidak-pasti";
      aiOverviewRisk?: "yes" | "no" | "unknown";
      estimatedIndexedHint?: string;
      mainQueryNotes?: string;
      summary?: string;
    };

    const payload = {
      domain,
      checkedAt: new Date().toISOString(),
      mainKeywordUsed,
      domainPresenceIndication:
        parsed.domainPresenceIndication ?? "tidak-pasti",
      aiOverviewRisk: parsed.aiOverviewRisk ?? "unknown",
      estimatedIndexedHint:
        parsed.estimatedIndexedHint ||
        "Estimasi sinyal web (perlu cek site:domain atau GSC untuk angka eksak).",
      mainQueryNotes:
        parsed.mainQueryNotes ||
        "Belum ada catatan kueri khusus dari penelusuran.",
      summary:
        parsed.summary ||
        "Pemeriksaan grounding selesai sebagai estimasi kualitatif SERP.",
      sources: research.sources.slice(0, 8),
      isEstimate: true as const,
    };

    serpGroundingCache.set(cacheKey, {
      expiresAt: Date.now() + SERP_GROUNDING_CACHE_TTL_MS,
      data: payload,
    });

    return jsonResponse({
      ...payload,
      fromCache: false,
    });
  } catch (err) {
    return handleGeminiError(err);
  }
}

export async function handleVaultSynthesize(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await readJsonBody<{
      domain?: string;
      title?: string;
      promptText?: string;
      answers?: Record<string, string>;
      personalNotes?: string;
      language?: "id" | "en";
      preferredModel?: string;
    }>(request, 512 * 1024);

    const { domain, title, promptText, answers, personalNotes, language } = body;

    const safeDomain = (domain || "").trim().slice(0, 253);
    const safeTitle = (title || "").trim().slice(0, 220);
    const safeAnswers = answers && typeof answers === "object" ? answers : {};
    const filledEntries = Object.entries(safeAnswers).filter(
      ([, val]) => typeof val === "string" && val.trim().length > 0
    );

    if (filledEntries.length === 0) {
      return jsonResponse(
        {
          error:
            language === "en"
              ? "Paste at least one AI response before running synthesis."
              : "Tempel minimal 1 jawaban AI terlebih dahulu sebelum melakukan sintesis.",
        },
        400
      );
    }

    const ai = getAiClient(env);
    const isEnglish = language === "en";
    const answersBlock = filledEntries
      .map(
        ([provider, text]) =>
          `=== JAWABAN / RESPONSE: ${provider.toUpperCase()} ===\n${text.slice(0, 12000)}`
      )
      .join("\n\n");

    const prompt = isEnglish
      ? `You are a senior digital publishing, AdSense monetization, and SEO strategist.
A webmaster researched the domain "${safeDomain || "(unspecified)"}" on the topic "${safeTitle || "Domain Strategy"}" using multiple AI assistants.

Original Prompt Asked:
${(promptText || "(Not recorded)").slice(0, 3000)}

Collected AI Responses (${filledEntries.length} sources):
${answersBlock}

User's Existing Notes:
${(personalNotes || "(None yet)").slice(0, 2000)}

Task: Synthesize and compare all responses above cleanly in plain structured text (no JSON, easy to read for reflection) using this lens:
${SIX_PILLAR_GUIDANCE_EN}

Use these exact 4 sections:
1. CONSENSUS (Points Agreed Across AIs)
2. KEY DIFFERENCES & CONTRADICTIONS (Where AIs disagree and which argument is stronger)
3. BLIND SPOTS & RISKS MISSED (Check all 6 pillars: AI Overview/zero-click risk, hyper-local E-E-A-T/original photos, non-Google traffic like Pinterest/Reddit/Shorts, layered affiliate/digital product monetization, email list, SG CDN speed/Author Bio, AdSense policy, deindex, legal risks)
4. PRACTICAL DECISION & NEXT ACTIONS (Concrete next steps tailored to ${safeDomain || "this domain"})`
      : `Anda adalah konsultan senior penerbit web, monetisasi berlapis, dan strategi SEO di era AI Search.
Seorang webmaster sedang meriset domain "${safeDomain || "(belum diisi)"}" dengan topik "${safeTitle || "Strategi Domain"}" dan sudah mengumpulkan jawaban dari beberapa AI.

Prompt/Pertanyaan Asli yang Dikirim:
${(promptText || "(Belum dicatat)").slice(0, 3000)}

Kumpulan Jawaban AI (${filledEntries.length} sumber):
${answersBlock}

Catatan Awal Pemilik Domain:
${(personalNotes || "(Belum ada)").slice(0, 2000)}

Acuan Penilaian Wajib:
${SIX_PILLAR_GUIDANCE_ID}

Tugas Anda: Bandingkan dan rangkum seluruh jawaban AI di atas dalam bahasa Indonesia yang jernih, objektif, dan terstruktur dengan 4 bagian berikut:
1. PERSAMAAN / KONSENSUS UTAMA (Poin yang disepakati sebagian besar AI)
2. PERBEDAAN TAJAM & KONTRADIKSI (Di mana para AI berbeda pendapat, dan argumen mana yang lebih masuk akal untuk webmaster)
3. BLIND SPOT & RISIKO TERLEWAT (Evaluasi ketat terhadap 6 pilar: risiko AI Overview/zero-click, bukti hiper-lokal & foto asli, diversifikasi Pinterest/Reddit/Shorts, monetisasi berlapis di luar AdSense, email list, kecepatan SG CDN & Author Bio, serta risiko legal/deindex)
4. REKOMENDASI KEPUTUSAN & LANGKAH PRAKTIS (Langkah paling realistis dan hemat waktu untuk domain ${safeDomain || "ini"})`;

    const { result, modelUsed } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
          input: prompt,
          store: false,
        });
      },
      body.preferredModel || MODEL_ID
    );

    const synthesisText = (result.output_text || "").trim();
    if (!synthesisText) {
      return jsonResponse(
        {
          error: isEnglish
            ? "Gemini returned an empty synthesis."
            : "Gemini tidak mengembalikan teks sintesis.",
        },
        502
      );
    }

    return jsonResponse({ synthesisText, modelUsed });
  } catch (err) {
    return handleGeminiError(err);
  }
}

export async function handleVaultConsult(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const {
      domain,
      title,
      promptText,
      answers,
      geminiSynthesis,
      personalNotes,
      history,
      question,
      language,
      preferredModel,
    } = await readJsonBody<{
      domain?: string;
      title?: string;
      promptText?: string;
      answers?: Record<string, string>;
      geminiSynthesis?: string;
      personalNotes?: string;
      history?: Array<{ role: "user" | "gemini"; content: string }>;
      question?: string;
      language?: "id" | "en";
      preferredModel?: string;
    }>(request, 512 * 1024);

    const safeQuestion = (question || "").trim().slice(0, 4000);
    if (!safeQuestion) {
      return jsonResponse(
        {
          error:
            language === "en"
              ? "Consultation question cannot be empty."
              : "Pertanyaan konsultasi tidak boleh kosong.",
        },
        400
      );
    }

    const safeDomain = (domain || "").trim().slice(0, 253);
    const safeTitle = (title || "").trim().slice(0, 220);
    const safeAnswers = answers && typeof answers === "object" ? answers : {};
    const filledEntries = Object.entries(safeAnswers).filter(
      ([, val]) => typeof val === "string" && val.trim().length > 0
    );

    const answersSummary = filledEntries
      .map(
        ([provider, text]) =>
          `[${provider.toUpperCase()}]: ${text.slice(0, 4500)}`
      )
      .join("\n\n");

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .map(
            (m) =>
              `${m.role === "user" ? "User" : "Gemini"}: ${(m.content || "").slice(0, 2000)}`
          )
          .join("\n")
      : "";

    const isEnglish = language === "en";
    const prompt = isEnglish
      ? `You are a senior digital publishing & AdSense advisor continuing a saved research discussion for domain "${safeDomain || "(unspecified)"}" (Topic: "${safeTitle || "Domain Discussion"}").

Context Archive:
- Original Prompt: ${(promptText || "(none)").slice(0, 2000)}
- Saved AI Answers (${filledEntries.length}):
${answersSummary || "(None pasted yet)"}
- Existing Synthesis:
${(geminiSynthesis || "(None yet)").slice(0, 4000)}
- User's Reflection Notes:
${(personalNotes || "(None yet)").slice(0, 2500)}

Recent Follow-up Conversation:
${recentHistory || "(First follow-up question)"}

User's Follow-up Question:
${safeQuestion.slice(0, 4000)}

${SIX_PILLAR_GUIDANCE_EN}

Answer directly, concisely, and practically using the archived context and 6-pillar survival lens above without repeating generic disclaimers.`
      : `Anda adalah konsultan senior penerbit web, monetisasi berlapis, dan strategi micro-tool yang sedang melanjutkan diskusi arsip untuk domain "${safeDomain || "(belum diisi)"}" (Topik: "${safeTitle || "Diskusi Domain"}").

Konteks Arsip Domain Ini:
- Pertanyaan Asli: ${(promptText || "(belum diisi)").slice(0, 2000)}
- Ringkasan Jawaban AI yang Tersimpan (${filledEntries.length} sumber):
${answersSummary || "(Belum ada jawaban AI yang ditempel)"}
- Hasil Sintesis Sebelumnya:
${(geminiSynthesis || "(Belum ada)").slice(0, 4000)}
- Catatan Perenungan Pemilik Domain:
${(personalNotes || "(Belum ada)").slice(0, 2500)}

Riwayat Tanya-Jawab Lanjutan Sebelumnya:
${recentHistory || "(Pertanyaan lanjutan pertama)"}

Pertanyaan Lanjutan Pemilik Domain Saat Ini:
${safeQuestion.slice(0, 4000)}

${SIX_PILLAR_GUIDANCE_ID}

Jawab dengan fokus, padat, praktis, dan merujuk langsung pada konteks arsip domain dan 6 pilar survival di atas dalam bahasa Indonesia.`;

    const ai = getAiClient(env);
    const { result, modelUsed } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
          input: prompt,
          store: false,
        });
      },
      preferredModel || MODEL_ID
    );

    const reply = (result.output_text || "").trim();
    if (!reply) {
      return jsonResponse(
        {
          error: isEnglish
            ? "Gemini returned an empty response."
            : "Gemini tidak memberikan jawaban.",
        },
        502
      );
    }

    return jsonResponse({ reply, modelUsed });
  } catch (err) {
    return handleGeminiError(err);
  }
}

// 10. Cetak Biru Masa Depan Domain & Strategi Anti-AI Overview (6 Bagian)
export async function handleDomainFutureBlueprint(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await readJsonBody<{
      domain?: string;
      marketOverride?: "auto" | "id" | "en";
      nicheHint?: string;
      extraContext?: string;
      uiLanguage?: "id" | "en";
    }>(request);
    const isEn = body.uiLanguage === "en";

    const rawDomain = (body.domain || "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split("?")[0]
      .split("#")[0]
      .trim();

    if (
      !rawDomain ||
      rawDomain.length < 4 ||
      rawDomain.length > 253 ||
      !rawDomain.includes(".") ||
      !/^[a-z0-9.-]+$/.test(rawDomain)
    ) {
      return jsonResponse(
        {
          error: isEn
            ? "Enter a valid domain name (e.g., yoursite.com or example.org)."
            : "Masukkan nama domain yang valid (contoh: islands.web.id atau example.com).",
        },
        400
      );
    }

    const marketOverride =
      body.marketOverride === "id" || body.marketOverride === "en"
        ? body.marketOverride
        : "auto";
    const nicheHint = (body.nicheHint || "").trim().slice(0, 220);
    const extraContext = (body.extraContext || "").trim().slice(0, 600);

    const isIdCcTld =
      rawDomain.endsWith(".web.id") ||
      rawDomain.endsWith(".my.id") ||
      rawDomain.endsWith(".biz.id") ||
      rawDomain.endsWith(".co.id") ||
      rawDomain.endsWith(".or.id") ||
      rawDomain.endsWith(".ac.id") ||
      rawDomain.endsWith(".sch.id") ||
      rawDomain.endsWith(".id");

    const marketInstruction =
      marketOverride === "id"
        ? "Pengguna memaksa target: Pasar Lokal Indonesia (Bahasa Indonesia)."
        : marketOverride === "en"
        ? "Pengguna memaksa target: Pasar Global / Internasional (Bahasa Inggris Tier-1)."
        : `Tentukan target pasar paling realistis berdasarkan ekstensi (${
            isIdCcTld ? "ccTLD Indonesia" : "gTLD / Netral Geografis"
          }) dan relevansi geografis kata kunci pada nama domain "${rawDomain}".`;

    const ai = getAiClient(env);

    const researchPrompt = `Lakukan riset web terkini (2026-2027) untuk analisis potensi masa depan domain "${rawDomain}".
- Ekstensi: ${isIdCcTld ? "ccTLD Indonesia" : "gTLD / Global"}
- Arahan target pasar: ${marketInstruction}
${nicheHint ? `- Niche/Konsep awal: ${nicheHint}` : ""}
${extraContext ? `- Catatan tambahan: ${extraContext}` : ""}

Cari tahu:
1. Kondisi SERP & tekanan Google AI Overview (zero-click) di niche kata kunci domain tersebut saat ini.
2. Topik/kueri apa yang masih menghasilkan klik nyata, niat transaksi/booking, pengalaman lapangan, dan kalkulasi lokal dinamis.
3. Program afiliasi nyata (lokal maupun global) yang relevan, aktif, dan realistis disetujui untuk situs baru di niche ini beserta kisaran komisi umumnya.
4. Ide produk digital kecil ($5-$19 / Rp 25.000-Rp 99.000) yang laris dibeli audiens niche ini.`;

    const research = await runGroundedResearch(ai, researchPrompt, false);

    const { result, modelUsed } = await executeGeminiWithFallback(
      async (model) => {
        return await ai.interactions.create({
          model,
          system_instruction:
            (isEn
              ? "You are a Senior SEO Strategist, Niche Site Architect, and Digital Media Monetization Specialist (Google AdSense & Affiliate Marketing) in the Google AI Overview era (2026-2027). Your answer MUST be sharp, concrete, no fluff, and 100% specific to the given domain (avoid cliché advice). Write ALL strategic explanations, article titles, target keywords, category/pillar names, checklists, and insiderOpeningExample in natural English.\n\n" +
                SIX_PILLAR_GUIDANCE_EN
              : "Anda adalah Senior SEO Strategist, Niche Site Architect, dan Spesialis Monetisasi Media Digital (Google AdSense & Affiliate Marketing) di era Google AI Overview (2026-2027). Jawaban Anda WAJIB tajam, konkret, no fluff, 100% spesifik pada nama domain yang diberikan (hindari saran klise). Penjelasan strategis ditulis dalam Bahasa Indonesia yang profesional. PENTING: Jika recommendedLanguage adalah 'en' (pasar global/internasional), tuliskan seluruh ide judul artikel, contoh target keyword, rekomendasi nama kategori/pilar, dan insiderOpeningExample dalam Bahasa Inggris yang natural, sementara penjelasan strategi tetap Bahasa Indonesia.\n\n" +
                SIX_PILLAR_GUIDANCE_ID) + outputLangDirective(isEn),
          input: `Susun cetak biru (blueprint) 6 bagian yang lengkap untuk masa depan domain "${rawDomain}".

Parameter Input:
- Nama Domain: ${rawDomain}
- Jenis TLD: ${isIdCcTld ? "ccTLD Indonesia" : "gTLD / Global"}
- Target Pasar: ${marketInstruction}
${nicheHint ? `- Petunjuk Niche: ${nicheHint}` : ""}
${extraContext ? `- Konteks Tambahan: ${extraContext}` : ""}

Data Riset Web Terkini (Google Search Grounding):
${research.text}

Ketentuan jumlah item wajib:
- section1Geotargeting.topicalPillars: tepat 3 sampai 4 pilar utama.
- section2EatenByAi: 5 sampai 7 contoh topik/keyword zero-click yang sudah dimakan AI Overview di niche ${rawDomain}.
- section3SafeOpportunities: TOTAL 12 sampai 15 ide judul artikel High Intent (clusterATransactional: 4-5, clusterBFieldExperience: 4-5, clusterCCostAndModular: 4-5). Setiap judul wajib menyertakan whyAiFails yang spesifik.
- section4AntiAiWriting2026: 4-5 detail bukti lokal konkret, 3-4 widget/konversi above the fold, dan 1 insiderOpeningExample nyata.
- section5DualMonetization.affiliates: 3 sampai 5 program afiliasi relevan lengkap dengan scope, commissionNote, whyRelevant, dan articlePlacement.
- section5DualMonetization.digitalProducts: 1 sampai 2 ide produk digital murah ($5–$19 atau Rp 25.000–Rp 99.000).
- section6AdSenseReadiness: 3 kelompok checklist (Standar Bahasa & Format Visual, Halaman Wajib AdSense, Target Tayang Awal 20–25 artikel 1.000–1.500 kata + internal linking).`,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                recommendedMarket: {
                  type: "string",
                  enum: ["Indonesia (Lokal)", "Global (Bahasa Inggris)"],
                },
                recommendedLanguage: {
                  type: "string",
                  enum: ["id", "en"],
                },
                tldType: {
                  type: "string",
                  enum: ["ccTLD", "gTLD", "Lainnya"],
                },
                nicheDetected: { type: "string" },
                futureOutlookVerdict: {
                  type: "string",
                  enum: [
                    "Sangat Potensial",
                    "Potensial dengan Pivot",
                    "Berisiko Tinggi",
                  ],
                },
                futureOutlookSummary: { type: "string" },
                section1Geotargeting: {
                  type: "object",
                  properties: {
                    nameAndExtensionEvaluation: { type: "string" },
                    targetAudienceAndLanguage: { type: "string" },
                    topicalPillars: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          focus: { type: "string" },
                          exampleAngles: {
                            type: "array",
                            items: { type: "string" },
                          },
                        },
                        required: ["name", "focus", "exampleAngles"],
                      },
                    },
                  },
                  required: [
                    "nameAndExtensionEvaluation",
                    "targetAudienceAndLanguage",
                    "topicalPillars",
                  ],
                },
                section2EatenByAi: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      topicOrKeyword: { type: "string" },
                      category: { type: "string" },
                      whyZeroClick: { type: "string" },
                    },
                    required: ["topicOrKeyword", "category", "whyZeroClick"],
                  },
                },
                section3SafeOpportunities: {
                  type: "object",
                  properties: {
                    clusterATransactional: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          targetKeyword: { type: "string" },
                          intentType: { type: "string" },
                          whyAiFails: { type: "string" },
                        },
                        required: [
                          "title",
                          "targetKeyword",
                          "intentType",
                          "whyAiFails",
                        ],
                      },
                    },
                    clusterBFieldExperience: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          targetKeyword: { type: "string" },
                          intentType: { type: "string" },
                          whyAiFails: { type: "string" },
                        },
                        required: [
                          "title",
                          "targetKeyword",
                          "intentType",
                          "whyAiFails",
                        ],
                      },
                    },
                    clusterCCostAndModular: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          targetKeyword: { type: "string" },
                          intentType: { type: "string" },
                          whyAiFails: { type: "string" },
                        },
                        required: [
                          "title",
                          "targetKeyword",
                          "intentType",
                          "whyAiFails",
                        ],
                      },
                    },
                  },
                  required: [
                    "clusterATransactional",
                    "clusterBFieldExperience",
                    "clusterCCostAndModular",
                  ],
                },
                section4AntiAiWriting2026: {
                  type: "object",
                  properties: {
                    localProofDetails: {
                      type: "array",
                      items: { type: "string" },
                    },
                    aboveTheFoldWidgets: {
                      type: "array",
                      items: { type: "string" },
                    },
                    insiderOpeningExample: { type: "string" },
                    insiderStyleNotes: { type: "string" },
                  },
                  required: [
                    "localProofDetails",
                    "aboveTheFoldWidgets",
                    "insiderOpeningExample",
                    "insiderStyleNotes",
                  ],
                },
                section5DualMonetization: {
                  type: "object",
                  properties: {
                    affiliates: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          platform: { type: "string" },
                          scope: {
                            type: "string",
                            enum: ["Lokal", "Global", "Lokal & Global"],
                          },
                          commissionNote: { type: "string" },
                          whyRelevant: { type: "string" },
                          articlePlacement: { type: "string" },
                        },
                        required: [
                          "platform",
                          "scope",
                          "commissionNote",
                          "whyRelevant",
                          "articlePlacement",
                        ],
                      },
                    },
                    digitalProducts: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          priceRange: { type: "string" },
                          format: { type: "string" },
                          buyerTrigger: { type: "string" },
                        },
                        required: [
                          "name",
                          "priceRange",
                          "format",
                          "buyerTrigger",
                        ],
                      },
                    },
                  },
                  required: ["affiliates", "digitalProducts"],
                },
                section6AdSenseReadiness: {
                  type: "object",
                  properties: {
                    languageAndVisualStandards: {
                      type: "array",
                      items: { type: "string" },
                    },
                    mandatoryPagesNote: { type: "string" },
                    initialArticleTargetNote: { type: "string" },
                    checklistGroups: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          groupTitle: { type: "string" },
                          items: {
                            type: "array",
                            items: { type: "string" },
                          },
                        },
                        required: ["groupTitle", "items"],
                      },
                    },
                  },
                  required: [
                    "languageAndVisualStandards",
                    "mandatoryPagesNote",
                    "initialArticleTargetNote",
                    "checklistGroups",
                  ],
                },
              },
              required: [
                "recommendedMarket",
                "recommendedLanguage",
                "tldType",
                "nicheDetected",
                "futureOutlookVerdict",
                "futureOutlookSummary",
                "section1Geotargeting",
                "section2EatenByAi",
                "section3SafeOpportunities",
                "section4AntiAiWriting2026",
                "section5DualMonetization",
                "section6AdSenseReadiness",
              ],
            },
          },
        });
      },
      MODEL_ID
    );

    const parsed = JSON.parse(result.output_text || "{}");
    return jsonResponse({
      domain: rawDomain,
      marketOverride,
      ...parsed,
      sources: research.sources,
      generatedAt: new Date().toISOString(),
      modelUsed,
    });
  } catch (err) {
    return handleGeminiError(err);
  }
}
