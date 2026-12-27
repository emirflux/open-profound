#!/usr/bin/env node
import http from "node:http";
import { checkSiteReadiness } from "../src/checker.mjs";
import { appendRun, readRuns, runCitationTrack } from "../src/tracker.mjs";
import { renderDashboardHtml } from "../src/ui.mjs";

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

function printHelp() {
  console.log(`open-profound — MIT self-hosted AI citation & agent-readiness tracker

Usage:
  open-profound serve [--port 4173]
  open-profound check <url>
  open-profound track --brand <name> --prompt <query> [--competitors "A,B"] [--provider demo|openai|openrouter|perplexity|ollama] [--model <id>]
  open-profound runs [--limit 20]
`);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 64_000) {
        req.destroy();
        reject(new Error("Payload too large."));
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw || "{}"));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

async function startServer(port) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderDashboardHtml());
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/runs") {
      sendJson(res, 200, readRuns());
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/check") {
      try {
        const body = await readJsonBody(req);
        const result = await checkSiteReadiness(body.url);
        appendRun(result);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { error: err instanceof Error ? err.message : "Check failed" });
      }
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/track") {
      try {
        const body = await readJsonBody(req);
        const result = await runCitationTrack({
          brand: String(body.brand || "").trim(),
          prompt: String(body.prompt || "").trim(),
          competitors: Array.isArray(body.competitors) ? body.competitors : [],
          provider: String(body.provider || "demo").trim(),
          model: body.model ? String(body.model) : undefined,
        });
        appendRun(result);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { error: err instanceof Error ? err.message : "Track failed" });
      }
      return;
    }
    sendJson(res, 404, { error: "Not found" });
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`open-profound dashboard listening on http://localhost:${port}`);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (!cmd || cmd === "help" || args.help) {
    printHelp();
    return;
  }

  if (cmd === "serve") {
    const port = Number(args.port || process.env.PORT || 4173);
    await startServer(port);
    return;
  }

  if (cmd === "check") {
    const target = args._[1];
    if (!target) {
      console.error("Usage: open-profound check <url>");
      process.exit(1);
    }
    const result = await checkSiteReadiness(target);
    appendRun(result);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (cmd === "track") {
    const brand = String(args.brand || "").trim();
    const prompt = String(args.prompt || "").trim();
    if (!brand || !prompt) {
      console.error('Usage: open-profound track --brand "<name>" --prompt "<query>" [--provider demo|openai|openrouter|perplexity|ollama]');
      process.exit(1);
    }
    const competitors = args.competitors
      ? String(args.competitors).split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    const result = await runCitationTrack({
      brand,
      prompt,
      competitors,
      provider: String(args.provider || "demo"),
      model: args.model ? String(args.model) : undefined,
    });
    appendRun(result);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (cmd === "runs") {
    console.log(JSON.stringify(readRuns(undefined, Number(args.limit || 20)), null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
