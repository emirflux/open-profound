export function renderDashboardHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>open-profound — Self-Hosted AI Citation & Agent Readiness Tracker</title>
  <style>
    :root { --bg:#faf9f7; --card:#fff; --ink:#13111c; --muted:#5f5a6e; --line:#e6e2da; --accent:#6d38f5; --ok:#059669; --warn:#d97706; --bad:#dc2626; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background:var(--bg); color:var(--ink); }
    header { background:#fff; border-bottom:1px solid var(--line); padding:16px 24px; display:flex; align-items:center; justify-content:space-between; }
    .brand { font-weight:800; letter-spacing:-0.02em; font-size:18px; }
    .brand span { color:var(--accent); }
    main { max-width:1080px; margin:28px auto; padding:0 20px; display:grid; gap:20px; }
    .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
    @media (max-width:780px) { .grid2 { grid-template-columns:1fr; } }
    .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:20px; }
    h2 { margin:0 0 8px; font-size:15px; }
    p.sub { margin:0 0 14px; color:var(--muted); font-size:13px; }
    input, select, button { font:inherit; font-size:13px; }
    input, select { width:100%; padding:9px 11px; border:1px solid var(--line); border-radius:8px; background:#faf9f7; margin-bottom:10px; }
    button { cursor:pointer; background:var(--ink); color:#fff; border:0; border-radius:999px; padding:9px 18px; font-weight:600; }
    button:hover { background:var(--accent); }
    .kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
    .kpi { background:#fff; border:1px solid var(--line); border-radius:12px; padding:14px; }
    .kpi .label { font-size:11px; text-transform:uppercase; letter-spacing:.05em; color:var(--muted); }
    .kpi .val { font-size:24px; font-weight:800; margin-top:4px; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th, td { text-align:left; padding:9px 10px; border-bottom:1px solid var(--line); }
    th { font-size:11px; text-transform:uppercase; color:var(--muted); background:#faf9f7; }
    .pill { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; background:#efeefa; color:var(--accent); }
    .ok { background:#ecfdf5; color:var(--ok); }
    .bad { background:#fef2f2; color:var(--bad); }
    pre { background:#111022; color:#ebe8ff; padding:12px; border-radius:10px; overflow:auto; font-size:12px; max-height:180px; }
    footer { max-width:1080px; margin:20px auto 40px; padding:0 20px; font-size:12px; color:var(--muted); }
    a { color:var(--accent); }
  </style>
</head>
<body>
  <header>
    <div class="brand">open-<span>profound</span> <span style="font-size:12px;font-weight:500;color:#5f5a6e;margin-left:8px;">MIT Self-Hosted</span></div>
    <div style="font-size:12px;"><a href="https://github.com/emirflux/open-profound" target="_blank">GitHub</a> · <a href="https://ornitorank.me/arena" target="_blank">Live Cloud Arena</a></div>
  </header>
  <main>
    <div class="kpis" id="kpis">
      <div class="kpi"><div class="label">Total Runs</div><div class="val" id="k-total">0</div></div>
      <div class="kpi"><div class="label">Brand Mention Rate</div><div class="val" id="k-mention">—</div></div>
      <div class="kpi"><div class="label">Avg Readiness Signal</div><div class="val" id="k-signal">—</div></div>
    </div>

    <div class="grid2">
      <section class="card">
        <h2>1. Check Site Agent Readiness (HTTP)</h2>
        <p class="sub">Checks robots.txt vs Edge, Accept: text/markdown, JSON-LD, /llms.txt, UCP &amp; A2A.</p>
        <form id="check-form">
          <input id="check-url" placeholder="https://clerk.com/docs" required />
          <button type="submit">Run HTTP Check</button>
        </form>
        <pre id="check-out" style="display:none;margin-top:12px;"></pre>
      </section>

      <section class="card">
        <h2>2. Track AI Citation (LLM)</h2>
        <p class="sub">Uses your local OpenAI, OpenRouter, Perplexity, or Ollama key — or <code>demo</code> mode.</p>
        <form id="track-form">
          <input id="t-brand" placeholder="Brand (e.g. Clerk)" required />
          <input id="t-prompt" placeholder="Prompt (e.g. Best Auth SDK for Next.js)" required />
          <input id="t-comp" placeholder="Competitors comma-separated (optional)" />
          <select id="t-provider">
            <option value="demo">demo (clearly labeled sample)</option>
            <option value="openai">openai (OPENAI_API_KEY)</option>
            <option value="openrouter">openrouter (OPENROUTER_API_KEY)</option>
            <option value="perplexity">perplexity (PERPLEXITY_API_KEY)</option>
            <option value="ollama">ollama (local)</option>
          </select>
          <button type="submit">Run Citation Track</button>
        </form>
        <pre id="track-out" style="display:none;margin-top:12px;"></pre>
      </section>
    </div>

    <section class="card" style="padding:0;overflow:hidden;">
      <div style="padding:16px 20px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;">Historical Runs (data/runs.jsonl)</h2>
        <button type="button" onclick="loadRuns()" style="padding:5px 12px;font-size:12px;">Refresh</button>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Time (UTC)</th><th>Type</th><th>Target</th><th>Result</th><th>Note</th></tr></thead>
          <tbody id="runs-body"><tr><td colspan="5" style="color:#5f5a6e;">No runs yet.</td></tr></tbody>
        </table>
      </div>
    </section>
  </main>
  <footer>All data stays in <code>./data/runs.jsonl</code> on your own machine. Open-source alternative to Profound, Otterly.ai, Peec AI &amp; AthenaHQ.</footer>
  <script>
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    async function loadRuns() {
      const res = await fetch("/api/runs");
      const runs = await res.json();
      document.getElementById("k-total").textContent = runs.length;
      const tracks = runs.filter(r => r.type === "citation_track");
      if (tracks.length) {
        const pct = Math.round((tracks.filter(r => r.analysis?.brandMentioned).length / tracks.length) * 100);
        document.getElementById("k-mention").textContent = pct + "%";
      }
      const checks = runs.filter(r => r.type === "readiness_check" && typeof r.signalScore === "number");
      if (checks.length) {
        const avg = Math.round(checks.reduce((a,b) => a + b.signalScore, 0) / checks.length);
        document.getElementById("k-signal").textContent = avg + "/100";
      }
      const tbody = document.getElementById("runs-body");
      if (!runs.length) { tbody.innerHTML = '<tr><td colspan="5" style="color:#5f5a6e;">No runs yet.</td></tr>'; return; }
      tbody.innerHTML = runs.map(r => {
        const ts = esc((r.testedAt || "").replace("T"," ").slice(0,19));
        if (r.type === "readiness_check") {
          const pill = r.access?.blocked ? '<span class="pill bad">Blocked (' + esc(r.access.status) + ')</span>' : '<span class="pill ok">' + esc(r.signalScore) + '/100</span>';
          return '<tr><td>'+ts+'</td><td>HTTP Check</td><td>'+esc(r.host)+'</td><td>'+pill+'</td><td>'+esc(r.access?.note)+'</td></tr>';
        }
        const pill = r.analysis?.brandMentioned ? '<span class="pill ok">Mentioned ('+esc(r.analysis.shareOfVoicePct)+'% SoV)</span>' : '<span class="pill bad">Not mentioned</span>';
        return '<tr><td>'+ts+'</td><td>'+esc(r.provider)+(r.isDemo ? ' (demo)' : '')+'</td><td>'+esc(r.brand)+'</td><td>'+pill+'</td><td>'+esc(r.prompt)+'</td></tr>';
      }).join("");
    }
    document.getElementById("check-form").onsubmit = async (e) => {
      e.preventDefault();
      const out = document.getElementById("check-out");
      out.style.display = "block"; out.textContent = "Checking...";
      const res = await fetch("/api/check", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ url: document.getElementById("check-url").value }) });
      out.textContent = JSON.stringify(await res.json(), null, 2);
      loadRuns();
    };
    document.getElementById("track-form").onsubmit = async (e) => {
      e.preventDefault();
      const out = document.getElementById("track-out");
      out.style.display = "block"; out.textContent = "Running...";
      const comps = document.getElementById("t-comp").value.split(",").map(s => s.trim()).filter(Boolean);
      const res = await fetch("/api/track", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ brand: document.getElementById("t-brand").value, prompt: document.getElementById("t-prompt").value, competitors: comps, provider: document.getElementById("t-provider").value }) });
      out.textContent = JSON.stringify(await res.json(), null, 2);
      loadRuns();
    };
    loadRuns();
  </script>
</body>
</html>`;
}
