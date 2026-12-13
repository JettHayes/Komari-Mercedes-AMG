import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    out[key] = val;
  }
  return out;
}

const fileEnv = loadEnvLocal();
const upstreamRaw =
  process.env.KOMARI_UPSTREAM_TARGET ||
  fileEnv.KOMARI_UPSTREAM_TARGET ||
  "http://127.0.0.1:25775";
const upstreamUrl = new URL(upstreamRaw);
const upstreamOrigin = upstreamUrl.origin;
const port = Number(process.env.DEV_PROXY_PORT || fileEnv.DEV_PROXY_PORT || 25774);

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  "accept-encoding",
]);

const server = http.createServer(async (req, res) => {
  try {
    const target = new URL(req.url || "/", upstreamOrigin);
    const headers = new Headers();

    for (const [k, v] of Object.entries(req.headers)) {
      if (!v || HOP_BY_HOP.has(k.toLowerCase())) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }

    // Rewrite Origin & Referer to upstream so Komari's cors_origin_check_enabled accepts dev requests
    headers.set("origin", upstreamOrigin);
    headers.set("referer", `${upstreamOrigin}/`);

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body =
      req.method && !["GET", "HEAD"].includes(req.method.toUpperCase())
        ? Buffer.concat(chunks)
        : undefined;

    const upstreamRes = await fetch(target, {
      method: req.method,
      headers,
      body,
      redirect: "manual",
    });

    const resHeaders = {};
    upstreamRes.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (HOP_BY_HOP.has(lower) || lower === "content-encoding") return;
      resHeaders[key] = value;
    });

    const setCookies = upstreamRes.headers.getSetCookie?.() ?? [];
    if (setCookies.length > 0) {
      resHeaders["set-cookie"] = setCookies.map((c) =>
        c.replace(/;\s*Domain=[^;]+/gi, "").replace(/;\s*Secure/gi, "")
      );
    }

    res.writeHead(upstreamRes.status, resHeaders);
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "Dev proxy error", detail: String(err) }));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[dev-proxy] http://127.0.0.1:${port} -> ${upstreamOrigin}`);
});
