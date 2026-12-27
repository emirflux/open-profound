<div align="center">

<p><a href="README.md">English</a> · <strong>简体中文</strong> · <a href="https://ornitorank.me/arena">在线对比工作台</a></p>

# open-profound

**Profound、Otterly.ai、Peec AI 与 AthenaHQ 的开源自托管替代方案（MIT，零 npm 依赖）。**

一条命令即可在本地追踪 AI 引用的品牌提及率（Share of Voice），并检测网站对 AI 读者的确定性 HTTP 就绪信号（`robots.txt` 与 Edge 冲突、`Accept: text/markdown`、`JSON-LD`、`/llms.txt`、`/.well-known/ucp`、`A2A`）。

</div>

---

## 快速开始（10 秒）

```bash
git clone https://github.com/emirflux/open-profound.git
cd open-profound
node bin/open-profound.mjs serve
# 打开 http://localhost:4173
```

或使用 Docker Compose：

```bash
docker compose up --build
```

## 常用 CLI 命令

```bash
# HTTP 信号检测
node bin/open-profound.mjs check https://clerk.com/docs

# 演示模式（无需 API Key，明确标记 isDemo: true）
node bin/open-profound.mjs track --brand "Clerk" --prompt "Best Auth SDK for Next.js" --provider demo

# 接入真实 LLM（OpenAI / OpenRouter / Perplexity / Ollama）
OPENAI_API_KEY=... node bin/open-profound.mjs track --brand "Clerk" --prompt "Best Auth SDK for Next.js" --provider openai
```

## 相关开源项目

- **[`agent-ready-templates`](https://github.com/emirflux/agent-ready-templates)** — Next.js / Cloudflare / Shopify / Express / FastAPI 即拷即用 AI 就绪模板库
- **[`slimdom`](https://github.com/emirflux/slimdom)** — 3.20 MB Rust HTML 压缩 CLI & MCP 服务器
- **免安装在线对比：** [ornitorank.me/arena](https://ornitorank.me/arena)

## 许可证

[MIT License](LICENSE)
