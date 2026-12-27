<div align="center">

<p><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="https://ornitorank.me/arena">Live Cloud Arena</a></p>

# open-profound

**Open-source, self-hosted alternative to Profound, Otterly.ai, Peec AI & AthenaHQ.**

Track how AI models mention & cite your brand **and** inspect your site's deterministic HTTP agent-readiness signals (`robots.txt` vs Edge, `Accept: text/markdown`, `JSON-LD`, `/llms.txt`, `/.well-known/ucp`, `A2A`) — **zero SaaS lock-in, zero npm dependencies, one command.**

[![License: MIT](https://img.shields.io/badge/License-MIT-6d38f5.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-18%2B%20zero%20deps-10B981.svg)](package.json)
[![Docker](https://img.shields.io/badge/Docker-compose%20ready-2496ED.svg)](docker-compose.yml)

</div>

---

## Why `open-profound`?

| Feature | `open-profound` (MIT) | Typical Hosted GEO SaaS (`Profound` / `Otterly` / `Peec` / `AthenaHQ`) |
| :--- | :---: | :---: |
| **Price** | **$0** (bring your own API key or Ollama) | Subscription SaaS (enterprise tiers up to hundreds/mo) |
| **Self-hosted & local data** | Yes (`./data/runs.jsonl`) | No (cloud-locked) |
| **Multi-provider citations** | OpenAI · OpenRouter · Perplexity · Ollama | Closed prompt pool |
| **HTTP Agent Readiness** | `robots.txt` vs Edge, Markdown, JSON-LD, `/llms.txt`, UCP, A2A | Varies |
| **Dependencies** | **Zero** npm deps (Node 18+) | — |

> **Honesty note:** HTTP 403 means *our* test request was blocked — verified AI bots may still be allowed. Finding `/.well-known/ucp` confirms file presence, not live checkout. Demo mode is clearly labeled as a deterministic sample (`isDemo: true`).

---

## Quick Start (10 seconds)

### Option A — Local Node 18+ (no `npm install` needed)
```bash
git clone https://github.com/emirflux/open-profound.git
cd open-profound
node bin/open-profound.mjs serve
# Open http://localhost:4173
```

### Option B — Docker Compose
```bash
docker compose up --build
# Open http://localhost:4173
```

### CLI Commands
```bash
# 1. Deterministic HTTP readiness check (robots.txt vs Edge, Markdown, JSON-LD, /llms.txt, UCP, A2A)
node bin/open-profound.mjs check https://clerk.com/docs

# 2. Clearly labeled sample citation preview ($0, no API key)
node bin/open-profound.mjs track --brand "Clerk" --prompt "Best Auth SDK for Next.js" --competitors "Auth0,WorkOS" --provider demo

# 3. Live LLM citation tracking (OpenAI / OpenRouter / Perplexity / Ollama)
OPENAI_API_KEY=... node bin/open-profound.mjs track --brand "Clerk" --prompt "Best Auth SDK for Next.js" --provider openai
node bin/open-profound.mjs track --brand "Clerk" --prompt "Best Auth SDK for Next.js" --provider ollama

# 4. View saved history
node bin/open-profound.mjs runs --limit 20
```

## Related Open-Source Tools

- **[`agent-ready-templates`](https://github.com/emirflux/agent-ready-templates)** — Copy-paste `Accept: text/markdown`, `/llms.txt`, `/.well-known/ucp`, `A2A`, `JSON-LD` & WAF templates for Next.js, Cloudflare, Shopify, Express & FastAPI.
- **[`slimdom`](https://github.com/emirflux/slimdom)** — 3.20 MB Rust HTML-to-Agent reader & MCP server (`90%–97%` token savings in `~1 ms`).
- **[`agentcart`](https://github.com/emirflux/agentcart)** — 3-agent autonomous commerce CLI & traces.
- **Hosted Head-to-Head Scan (no install):** [ornitorank.me/arena](https://ornitorank.me/arena)

## License

[MIT License](LICENSE)
