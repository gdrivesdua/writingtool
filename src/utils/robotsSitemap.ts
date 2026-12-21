export interface RobotsRule {
  lineNumber: number;
  directive: "allow" | "disallow";
  pattern: string;
  rawLine: string;
}

export interface RobotsGroup {
  userAgents: string[];
  rules: RobotsRule[];
}

export interface RobotsEvalResult {
  allowed: boolean;
  targetPath: string;
  matchedUserAgentGroup: string | null;
  matchedRule: RobotsRule | null;
  reason: "allowed_by_rule" | "blocked_by_rule" | "default_allow" | "empty_disallow";
  evaluatedRules: Array<RobotsRule & { matched: boolean; matchLength: number }>;
}

/**
 * Parse robots.txt according to RFC 9309 grouping rules.
 */
export function parseRobotsTxt(content: string): {
  groups: RobotsGroup[];
  sitemaps: string[];
} {
  const lines = content.split(/\r?\n/);
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];

  let currentGroup: RobotsGroup | null = null;
  let lastLineWasUserAgent = false;

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const withoutComment = rawLine.split("#")[0].trim();
    if (!withoutComment) return;

    const colonIdx = withoutComment.indexOf(":");
    if (colonIdx === -1) return;

    const key = withoutComment.slice(0, colonIdx).trim().toLowerCase();
    const value = withoutComment.slice(colonIdx + 1).trim();

    if (key === "sitemap") {
      if (value) sitemaps.push(value);
      return;
    }

    if (key === "user-agent") {
      if (!currentGroup || !lastLineWasUserAgent) {
        currentGroup = { userAgents: [], rules: [] };
        groups.push(currentGroup);
      }
      if (value) currentGroup.userAgents.push(value.toLowerCase());
      lastLineWasUserAgent = true;
      return;
    }

    if (key === "allow" || key === "disallow") {
      lastLineWasUserAgent = false;
      if (!currentGroup) {
        // Ignore orphan directives before any User-agent declaration
        return;
      }
      currentGroup.rules.push({
        lineNumber,
        directive: key,
        pattern: value,
        rawLine: rawLine.trim(),
      });
      return;
    }

    lastLineWasUserAgent = false;
  });

  return { groups, sitemaps };
}

/**
 * Convert a robots.txt path pattern (supporting `*` wildcard and `$` end anchor)
 * into a RegExp safely without allowing arbitrary regex injection.
 */
function patternToRegex(pattern: string): RegExp {
  let regexStr = "^";
  const hasEndAnchor = pattern.endsWith("$");
  const core = hasEndAnchor ? pattern.slice(0, -1) : pattern;

  for (let i = 0; i < core.length; i += 1) {
    const ch = core[i];
    if (ch === "*") {
      regexStr += ".*";
    } else {
      regexStr += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }

  if (hasEndAnchor) {
    regexStr += "$";
  }
  return new RegExp(regexStr);
}

/**
 * Normalize a user-supplied URL or path to its path + search string (e.g. "/blog?p=1").
 */
export function normalizeRobotsTargetPath(rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (!trimmed) return "/";
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const u = new URL(trimmed);
      return `${u.pathname || "/"}${u.search}`;
    }
    if (trimmed.startsWith("/")) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) {
      const u = new URL(`https://${trimmed}`);
      return `${u.pathname || "/"}${u.search}`;
    }
    return `/${trimmed}`;
  } catch {
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }
}

/**
 * Evaluate whether a target URL/path is allowed for a given user-agent.
 * Uses RFC 9309 most-specific user-agent matching & longest-path-match precedence
 * (Allow wins ties on identical pattern lengths).
 */
export function evaluateRobotsTxt(
  robotsTxt: string,
  rawTarget: string,
  userAgent: string
): RobotsEvalResult {
  const targetPath = normalizeRobotsTargetPath(rawTarget);
  const { groups } = parseRobotsTxt(robotsTxt);
  const uaLower = userAgent.trim().toLowerCase() || "*";

  // Select best matching group: exact/substring UA match beats wildcard '*'
  let bestGroup: RobotsGroup | null = null;
  let bestUaLen = -1;
  let matchedUaLabel: string | null = null;

  for (const group of groups) {
    for (const ua of group.userAgents) {
      if (ua === "*") {
        if (bestUaLen < 0) {
          bestGroup = group;
          bestUaLen = 0;
          matchedUaLabel = "*";
        }
      } else if (uaLower === ua || uaLower.startsWith(ua)) {
        if (ua.length > bestUaLen) {
          bestGroup = group;
          bestUaLen = ua.length;
          matchedUaLabel = ua;
        }
      }
    }
  }

  if (!bestGroup || bestGroup.rules.length === 0) {
    return {
      allowed: true,
      targetPath,
      matchedUserAgentGroup: matchedUaLabel,
      matchedRule: null,
      reason: "default_allow",
      evaluatedRules: [],
    };
  }

  let winningRule: RobotsRule | null = null;
  let winningLen = -1;

  const evaluatedRules = bestGroup.rules.map((rule) => {
    // Empty Disallow means allow everything (no match against block)
    if (rule.directive === "disallow" && !rule.pattern) {
      return { ...rule, matched: false, matchLength: 0 };
    }
    if (!rule.pattern) {
      return { ...rule, matched: false, matchLength: 0 };
    }
    const regex = patternToRegex(rule.pattern);
    const matched = regex.test(targetPath);
    const matchLength = matched ? rule.pattern.length : 0;

    if (matched) {
      if (
        matchLength > winningLen ||
        (matchLength === winningLen &&
          rule.directive === "allow" &&
          winningRule?.directive === "disallow")
      ) {
        winningLen = matchLength;
        winningRule = rule;
      }
    }

    return { ...rule, matched, matchLength };
  });

  if (!winningRule) {
    const hasEmptyDisallow = bestGroup.rules.some(
      (r) => r.directive === "disallow" && !r.pattern
    );
    return {
      allowed: true,
      targetPath,
      matchedUserAgentGroup: matchedUaLabel,
      matchedRule: null,
      reason: hasEmptyDisallow ? "empty_disallow" : "default_allow",
      evaluatedRules,
    };
  }

  const chosen: RobotsRule = winningRule;
  return {
    allowed: chosen.directive === "allow",
    targetPath,
    matchedUserAgentGroup: matchedUaLabel,
    matchedRule: chosen,
    reason: chosen.directive === "allow" ? "allowed_by_rule" : "blocked_by_rule",
    evaluatedRules,
  };
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
  isDuplicate: boolean;
  hasInvalidLastmod: boolean;
  hasInvalidUrl: boolean;
}

export interface SitemapValidationResult {
  isValidXml: boolean;
  parseError: string;
  kind: "urlset" | "sitemapindex" | "unknown";
  totalCount: number;
  duplicateCount: number;
  invalidLastmodCount: number;
  invalidUrlCount: number;
  entries: SitemapUrlEntry[];
}

const VALID_LASTMOD_REGEX =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!VALID_LASTMOD_REGEX.test(dateStr)) return false;
  const parsed = Date.parse(dateStr);
  return !Number.isNaN(parsed);
}

export function validateSitemapXml(xmlString: string): SitemapValidationResult {
  const trimmed = xmlString.trim();
  if (!trimmed) {
    return {
      isValidXml: false,
      parseError: "",
      kind: "unknown",
      totalCount: 0,
      duplicateCount: 0,
      invalidLastmodCount: 0,
      invalidUrlCount: 0,
      entries: [],
    };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, "application/xml");
  const parserErrorEl = doc.getElementsByTagName("parsererror")[0];

  if (parserErrorEl) {
    return {
      isValidXml: false,
      parseError: (parserErrorEl.textContent || "Invalid XML syntax").trim().slice(0, 300),
      kind: "unknown",
      totalCount: 0,
      duplicateCount: 0,
      invalidLastmodCount: 0,
      invalidUrlCount: 0,
      entries: [],
    };
  }

  const rootName = doc.documentElement?.localName?.toLowerCase() || "";
  const kind: SitemapValidationResult["kind"] =
    rootName === "urlset"
      ? "urlset"
      : rootName === "sitemapindex"
      ? "sitemapindex"
      : "unknown";

  const nodeTag = kind === "sitemapindex" ? "sitemap" : "url";
  const nodes = Array.from(doc.getElementsByTagNameNS("*", nodeTag));
  const fallbackNodes =
    nodes.length > 0 ? nodes : Array.from(doc.getElementsByTagName(nodeTag));

  const seenLoc = new Set<string>();
  let duplicateCount = 0;
  let invalidLastmodCount = 0;
  let invalidUrlCount = 0;

  const entries: SitemapUrlEntry[] = fallbackNodes.map((node) => {
    const getText = (tag: string) => {
      const el =
        node.getElementsByTagNameNS("*", tag)[0] ||
        node.getElementsByTagName(tag)[0];
      return (el?.textContent || "").trim();
    };

    const loc = getText("loc");
    const lastmod = getText("lastmod");
    const changefreq = getText("changefreq");
    const priority = getText("priority");

    let hasInvalidUrl = false;
    try {
      const u = new URL(loc);
      if (u.protocol !== "http:" && u.protocol !== "https:") hasInvalidUrl = true;
    } catch {
      hasInvalidUrl = true;
    }
    if (hasInvalidUrl) invalidUrlCount += 1;

    const isDuplicate = loc !== "" && seenLoc.has(loc);
    if (isDuplicate) duplicateCount += 1;
    else if (loc) seenLoc.add(loc);

    const hasInvalidLastmod = Boolean(lastmod) && !isValidCalendarDate(lastmod);
    if (hasInvalidLastmod) invalidLastmodCount += 1;

    return {
      loc,
      lastmod,
      changefreq,
      priority,
      isDuplicate,
      hasInvalidLastmod,
      hasInvalidUrl,
    };
  });

  return {
    isValidXml: true,
    parseError: "",
    kind,
    totalCount: entries.length,
    duplicateCount,
    invalidLastmodCount,
    invalidUrlCount,
    entries,
  };
}
