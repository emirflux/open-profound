import fs from "node:fs";
import path from "node:path";

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), "data");
const DEFAULT_LOG = path.join(DEFAULT_DATA_DIR, "runs.jsonl");

export function appendRun(record, logPath = DEFAULT_LOG) {
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(logPath, `${JSON.stringify(record)}\n`, "utf8");
  return logPath;
}

export function readRuns(logPath = DEFAULT_LOG, limit = 50) {
  if (!fs.existsSync(logPath)) return [];
  const lines = fs
    .readFileSync(logPath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean);
  const parsed = [];
  for (let i = lines.length - 1; i >= 0 && parsed.length < limit; i -= 1) {
    try {
      parsed.push(JSON.parse(lines[i]));
    } catch {
      // skip corrupted line
    }
  }
  return parsed;
}

function extractDomains(text) {
  const rx = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi;
  const set = new Set();
  let m;
  while ((m = rx.exec(text)) !== null) {
    set.add(m[1].toLowerCase().replace(/^www\./, ""));
  }
  return [...set];
}

function analyzeCitations(answer, brand, competitors = []) {
  const lower = answer.toLowerCase();
  const brandLower = brand.toLowerCase();
  const brandMentioned = lower.includes(brandLower);
  const mentionedCompetitors = competitors.filter((c) => c && lower.includes(c.toLowerCase()));
  const citedDomains = extractDomains(answer);
  const totalEntities = (brandMentioned ? 1 : 0) + mentionedCompetitors.length;
  const shareOfVoice = totalEntities > 0 ? Math.round(((brandMentioned ? 1 : 0) / totalEntities) * 100) : 0;
  return {
    brandMentioned,
    mentionedCompetitors,
    citedDomains,
    shareOfVoicePct: shareOfVoice,
  };
}

export async function runCitationTrack({
  brand,
  prompt,
  competitors = [],
  provider = "demo",
  model,
}) {
  const testedAt = new Date().toISOString();

  if (provider === "demo") {
    const sampleAnswer = `Sample demo response (not a live LLM call): For "${prompt}", common developer options include ${brand} (https://${brand.toLowerCase().replace(/[^a-z0-9]/g, "")}.example)${competitors.length ? `, ${competitors.join(", ")}` : ", Clerk, Resend, and Stripe"}. Configure OPENAI_API_KEY, OPENROUTER_API_KEY, PERPLEXITY_API_KEY, or Ollama to record real citations.`;
    return {
      type: "citation_track",
      isDemo: true,
      testedAt,
      provider: "demo",
      model: "deterministic-sample",
      brand,
      competitors,
      prompt,
      analysis: analyzeCitations(sampleAnswer, brand, competitors),
      answerPreview: sampleAnswer,
    };
  }

  let endpoint = "";
  let apiKey = "";
  let selectedModel = model;

  if (provider === "openai") {
    endpoint = "https://api.openai.com/v1/chat/completions";
    apiKey = process.env.OPENAI_API_KEY || "";
    selectedModel = selectedModel || "gpt-4o-mini";
  } else if (provider === "openrouter") {
    endpoint = "https://openrouter.ai/api/v1/chat/completions";
    apiKey = process.env.OPENROUTER_API_KEY || "";
    selectedModel = selectedModel || "openai/gpt-4o-mini";
  } else if (provider === "perplexity") {
    endpoint = "https://api.perplexity.ai/chat/completions";
    apiKey = process.env.PERPLEXITY_API_KEY || "";
    selectedModel = selectedModel || "sonar";
  } else if (provider === "ollama") {
    endpoint = (process.env.OLLAMA_HOST || "http://127.0.0.1:11434").replace(/\/+$/, "") + "/v1/chat/completions";
    apiKey = "ollama";
    selectedModel = selectedModel || "llama3.2";
  } else {
    throw new Error(`Unsupported provider '${provider}'. Use openai, openrouter, perplexity, ollama, or demo.`);
  }

  if (!apiKey) {
    throw new Error(`Missing API key environment variable for provider '${provider}'. Use --provider demo to preview locally.`);
  }

  const headers = { "Content-Type": "application/json" };
  if (provider !== "ollama") headers.Authorization = `Bearer ${apiKey}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: selectedModel,
      messages: [
        { role: "system", content: "Answer concisely with concrete product recommendations and official URLs when known." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    const errText = (await res.text()).slice(0, 300);
    throw new Error(`${provider} API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const answer = String(data?.choices?.[0]?.message?.content || "");

  return {
    type: "citation_track",
    isDemo: false,
    testedAt,
    provider,
    model: selectedModel,
    brand,
    competitors,
    prompt,
    analysis: analyzeCitations(answer, brand, competitors),
    answerPreview: answer.slice(0, 1200),
  };
}
