import dns from "node:dns/promises";
import net from "node:net";

const UA = "OpenProfound/0.1 (+https://github.com/emirflux/open-profound)";

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map((x) => Number.parseInt(x, 10));
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === "::1" ||
      lower === "::" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80")
    );
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl) {
  const s = String(rawUrl || "").trim();
  if (!s) throw new Error("URL cannot be empty.");
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  const u = new URL(withProto);
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http/https URLs are allowed.");
  }
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    net.isIP(host) !== 0
  ) {
    throw new Error("Private or IP-literal hosts are not allowed.");
  }
  const addrs = await dns.lookup(host, { all: true });
  if (!addrs.length || addrs.some((r) => isPrivateIp(r.address))) {
    throw new Error("Hostname resolves to a non-public IP address.");
  }
  return u;
}

async function fetchBounded(rawUrl, accept, timeoutMs = 7000, maxBytes = 260000) {
  let current = rawUrl;
  const start = Date.now();
  for (let hop = 0; hop <= 4; hop += 1) {
    const u = await assertSafePublicUrl(current);
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(u.toString(), {
        headers: { "User-Agent": UA, Accept: accept },
        redirect: "manual",
        signal: ac.signal,
      });
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const loc = res.headers.get("location");
        if (!loc) return { ok: false, status: res.status, contentType: "", text: "", bytes: 0, ms: Date.now() - start };
        current = new URL(loc, u).toString();
        continue;
      }
      const raw = await res.text();
      const text = raw.slice(0, maxBytes);
      return {
        ok: res.ok,
        status: res.status,
        contentType: res.headers.get("content-type") || "",
        text,
        bytes: Buffer.byteLength(text, "utf8"),
        ms: Date.now() - start,
      };
    } catch (err) {
      return {
        ok: false,
        status: null,
        contentType: "",
        text: "",
        bytes: 0,
        ms: Date.now() - start,
        error: err instanceof Error ? err.message : "FETCH_ERROR",
      };
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, status: null, contentType: "", text: "", bytes: 0, ms: Date.now() - start, error: "TOO_MANY_REDIRECTS" };
}

function stripWords(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;
}

function parseJsonLdCount(html) {
  const rx = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let count = 0;
  let m;
  const types = new Set();
  while ((m = rx.exec(html)) !== null) {
    count += 1;
    try {
      const parsed = JSON.parse(m[1].trim());
      const nodes = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [parsed];
      for (const n of nodes) {
        if (n && typeof n === "object" && n["@type"]) {
          for (const t of Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]) {
            if (typeof t === "string") types.add(t);
          }
        }
      }
    } catch {
      // ignore malformed json-ld
    }
  }
  return { count, types: [...types].slice(0, 6) };
}

function parseRobotsAllowsAll(text, status) {
  if (status === 404) return true;
  if (!status || status >= 400) return null;
  let inStar = false;
  let disallowRoot = false;
  let allowRoot = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#")[0].trim();
    if (!line) continue;
    const ua = line.match(/^user-agent\s*:\s*(.+)$/i);
    if (ua) {
      inStar = ua[1].trim() === "*";
      continue;
    }
    if (!inStar) continue;
    const dis = line.match(/^disallow\s*:\s*(.*)$/i);
    if (dis && dis[1].trim() === "/") disallowRoot = true;
    const alw = line.match(/^allow\s*:\s*(.*)$/i);
    if (alw && alw[1].trim() === "/") allowRoot = true;
  }
  if (allowRoot) return true;
  return !disallowRoot;
}

export async function checkSiteReadiness(rawUrl) {
  const u = await assertSafePublicUrl(rawUrl);
  const origin = u.origin;
  const host = u.hostname.replace(/^www\./, "");

  const [robots, html, md, llms, ucp, a2a] = await Promise.all([
    fetchBounded(`${origin}/robots.txt`, "text/plain,*/*", 4500, 32000),
    fetchBounded(u.toString(), "text/html,application/xhtml+xml,*/*", 7000, 260000),
    fetchBounded(u.toString(), "text/markdown,text/plain;q=0.8,text/html;q=0.5", 6000, 140000),
    fetchBounded(`${origin}/llms.txt`, "text/plain,text/markdown,*/*", 4500, 24000),
    fetchBounded(`${origin}/.well-known/ucp`, "application/json,*/*", 4500, 24000),
    fetchBounded(`${origin}/.well-known/agent-card.json`, "application/json,*/*", 4500, 24000),
  ]);

  const robotsAllowsAll = parseRobotsAllowsAll(robots.text, robots.status);
  const blocked = !html.ok || html.status === 403 || html.status === 429 || html.status === 503;
  const robotsContradiction = Boolean(robotsAllowsAll === true && (html.status === 403 || html.status === 429 || html.status === 503));

  const noJsWords = blocked ? null : stripWords(html.text);
  const markdownSupported =
    !blocked &&
    md.ok &&
    (/text\/markdown/i.test(md.contentType) ||
      (/text\/plain/i.test(md.contentType) && !/^<!doctype html|^<html/i.test(md.text.trim())));
  const jsonLd = blocked ? { count: null, types: [] } : parseJsonLdCount(html.text);
  const llmsFound = Boolean(llms.ok && llms.status === 200 && llms.bytes > 20 && !/text\/html/i.test(llms.contentType));
  const ucpFound = Boolean(ucp.ok && ucp.status === 200 && /json/i.test(ucp.contentType));
  const a2aFound = Boolean(a2a.ok && a2a.status === 200 && /json/i.test(a2a.contentType));

  const signalScore = blocked
    ? null
    : Math.min(
        100,
        25 +
          (noJsWords >= 100 ? 15 : noJsWords >= 25 ? 8 : 0) +
          (markdownSupported ? 20 : 0) +
          (jsonLd.count > 0 ? 15 : 0) +
          (llmsFound ? 10 : 0) +
          (ucpFound ? 10 : 0) +
          (a2aFound ? 5 : 0)
      );

  return {
    type: "readiness_check",
    testedAt: new Date().toISOString(),
    url: u.toString(),
    host,
    userAgent: UA,
    access: {
      status: html.status,
      elapsedMs: html.ms,
      blocked,
      robotsStatus: robots.status,
      robotsAllowsAll,
      robotsContradiction,
      note: blocked
        ? `Our test request was blocked (HTTP ${html.status ?? "ERR"}). Verified agent bots may still be allowed.`
        : `HTTP ${html.status} in ${html.ms}ms`,
    },
    readability: {
      noJsWords,
      markdownSupported,
    },
    structuredData: {
      jsonLdCount: jsonLd.count,
      jsonLdTypes: jsonLd.types,
    },
    protocols: {
      llmsTxt: llmsFound,
      ucpManifest: ucpFound,
      a2aCard: a2aFound,
    },
    signalScore,
  };
}
