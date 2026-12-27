import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { appendRun, readRuns, runCitationTrack } from "../src/tracker.mjs";

test("CLI prints help cleanly", () => {
  const out = execFileSync(process.execPath, ["bin/open-profound.mjs", "--help"], {
    encoding: "utf8",
  });
  assert.match(out, /open-profound serve/);
  assert.match(out, /open-profound check/);
  assert.match(out, /open-profound track/);
});

test("demo citation track labels sample clearly and computes share of voice", async () => {
  const res = await runCitationTrack({
    brand: "Clerk",
    prompt: "Best Auth SDK for Next.js",
    competitors: ["Auth0", "WorkOS"],
    provider: "demo",
  });
  assert.equal(res.isDemo, true);
  assert.equal(res.analysis.brandMentioned, true);
  assert.equal(typeof res.analysis.shareOfVoicePct, "number");
});

test("JSONL store appends and reads runs", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "open-profound-test-"));
  const file = path.join(dir, "runs.jsonl");
  appendRun({ type: "citation_track", brand: "TestBrand", testedAt: "2026-12-27T00:00:00Z" }, file);
  const runs = readRuns(file);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].brand, "TestBrand");
  fs.rmSync(dir, { recursive: true, force: true });
});
