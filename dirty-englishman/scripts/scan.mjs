#!/usr/bin/env node
/**
 * Candidate finder for dirty-englishman.
 * Prints lexicon hits. Does not rewrite. Mention-vs-use is the agent's job.
 *
 *   node scripts/scan.mjs <file> [file...]
 *   node scripts/scan.mjs --strict <file>
 *   node scripts/scan.mjs --json <file>
 *   node scripts/scan.mjs --metrics <before> <after>
 *   node scripts/scan.mjs --self-test
 *
 * Default scan loads tier=core. --strict loads core and strict.
 * --metrics always counts core hits. It does not print a score.
 */

import { readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const lexiconPath = join(skillRoot, "lexicons", "terms.json");

function loadTerms({ strict = false } = {}) {
  const raw = JSON.parse(readFileSync(lexiconPath, "utf8"));
  const terms = [];
  for (const row of raw.terms) {
    if (!row || !row.id || !row.match) continue;
    const tier = row.tier ?? "core";
    if (!strict && tier === "strict") continue;
    terms.push({
      id: row.id,
      module: row.module ?? "unknown",
      tier,
      replacements: Array.isArray(row.replacements) ? row.replacements : [],
      gate: row.gate ?? "",
      re: new RegExp(row.match, "gi"),
    });
  }
  return terms;
}

function stripInlineCodeSpans(line) {
  const spans = [];
  const marked = line.replace(/`[^`]*`/g, (m, offset) => {
    spans.push({ start: offset, end: offset + m.length });
    return m;
  });
  return { line: marked, codeSpans: spans };
}

function inSpans(index, spans) {
  return spans.some((s) => index >= s.start && index < s.end);
}

function applyFenceSkip(lines) {
  let open = null;
  return lines.map((line) => {
    const fence = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      const token = fence[2];
      const rest = fence[3];
      if (!open) {
        open = { char: token[0], len: token.length };
        return { line, inFence: true };
      }
      if (token[0] === open.char && token.length >= open.len && !/\S/.test(rest)) {
        open = null;
        return { line, inFence: true };
      }
    }
    return { line, inFence: open !== null };
  });
}

function scanText(text, terms, sourceLabel) {
  const hits = [];
  const classified = applyFenceSkip(text.split(/\n/));
  for (let i = 0; i < classified.length; i++) {
    const { line, inFence } = classified[i];
    const { codeSpans } = stripInlineCodeSpans(line);
    for (const term of terms) {
      term.re.lastIndex = 0;
      let m;
      while ((m = term.re.exec(line)) !== null) {
        // Fence skip: a fenced line is code, so it is not a prose hit.
        const inCode = inFence || inSpans(m.index, codeSpans);
        hits.push({
          file: sourceLabel,
          line: i + 1,
          col: m.index + 1,
          module: term.module,
          tier: term.tier,
          id: term.id,
          match: m[0],
          replacements: term.replacements,
          gate: term.gate,
          inCode,
        });
        if (m[0].length === 0) term.re.lastIndex++;
      }
    }
  }
  return hits;
}

function scanFile(path, terms) {
  const text = readFileSync(path, "utf8");
  return scanText(text, terms, path);
}

function wordCount(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function formatText(hits) {
  if (hits.length === 0) return "no candidates";
  return hits
    .map((h) => {
      const where = `${h.file}:${h.line}:${h.col}`;
      const code = h.inCode ? " code" : "";
      const repl =
        h.replacements.length > 0 ? ` → ${h.replacements.join(" | ")}` : "";
      const gate = h.gate ? `  [${h.gate}]` : "";
      return `${where}  ${h.module}  ${h.id}  "${h.match}"${repl}${code}${gate}`;
    })
    .join("\n");
}

function formatMetrics(beforePath, afterPath, terms) {
  const beforeText = readFileSync(beforePath, "utf8");
  const afterText = readFileSync(afterPath, "utf8");
  const beforeHits = scanText(beforeText, terms, beforePath);
  const afterHits = scanText(afterText, terms, afterPath);
  const leftover = afterHits.length ? formatText(afterHits) : "  (none)";
  return [
    `${beforePath}  words=${wordCount(beforeText)}  core_hits=${beforeHits.length}`,
    `${afterPath}  words=${wordCount(afterText)}  core_hits=${afterHits.length}`,
    "leftover:",
    leftover,
  ].join("\n");
}

function fencedUnaliveLine(text) {
  const lines = text.split(/\n/);
  let open = null;
  for (let i = 0; i < lines.length; i++) {
    const fence = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(lines[i]);
    if (fence) {
      const token = fence[2];
      const rest = fence[3];
      if (!open) {
        open = { char: token[0], len: token.length };
        continue;
      }
      if (token[0] === open.char && token.length >= open.len && !/\S/.test(rest)) {
        open = null;
        continue;
      }
    }
    if (open && lines[i] === "unalive") return i + 1;
  }
  return 0;
}

function fail(message, hits) {
  console.error(message);
  if (hits) console.error(formatText(hits));
  process.exit(1);
}

function selfTest() {
  const sample = join(skillRoot, "fixtures", "scan-sample.md");
  const coreTerms = loadTerms({ strict: false });
  const allTerms = loadTerms({ strict: true });
  const hits = scanFile(sample, coreTerms);
  const ids = new Set(hits.map((h) => h.id));
  const required = [
    "unalive",
    "sewerslide",
    "spicy-accountant",
    "mental-bandwidth",
    "touch-base",
    "literally",
    "gaslighting",
  ];
  const missing = required.filter((id) => !ids.has(id));
  if (missing.length) fail(`self-test fail: missing ${missing.join(", ")}`, hits);

  const strictOnly = ["sa-abbrev", "grape-slang", "awesome", "bandwidth"];
  const leaked = strictOnly.filter((id) => ids.has(id));
  if (leaked.length) {
    fail(`self-test fail: strict ids in default scan: ${leaked.join(", ")}`, hits);
  }

  const mascaraHits = hits.filter((h) => h.id === "mascara-slang");
  if (mascaraHits.length === 0) fail("self-test fail: expected a mascara candidate");

  const sampleText = readFileSync(sample, "utf8");
  const sampleLines = sampleText.split(/\n/);
  const inlineLine = sampleLines.findIndex((line) => line.includes("`unalive`"));
  if (inlineLine < 0) fail("self-test fail: fixture missing an inline unalive span");
  const inlineUnalive = hits.find(
    (h) => h.id === "unalive" && h.line === inlineLine + 1 && h.inCode,
  );
  if (!inlineUnalive) fail("self-test fail: expected a code-span unalive hit");

  const fencedLine = fencedUnaliveLine(sampleText);
  if (!fencedLine) fail("self-test fail: fixture missing a fenced unalive line");
  const fencedProse = hits.filter(
    (h) => h.id === "unalive" && h.line === fencedLine && !h.inCode,
  );
  if (fencedProse.length) {
    fail("self-test fail: fenced unalive is a prose hit", fencedProse);
  }

  const lexicon = JSON.parse(readFileSync(lexiconPath, "utf8"));
  const fruit = lexicon.terms.find((row) => row && row.id === "low-hanging-fruit");
  if (!fruit) fail("self-test fail: low-hanging-fruit row missing");
  const fruitGate = String(fruit.gate ?? "").trim();
  const fruitTier = fruit.tier ?? "core";
  if (fruitTier === "core" && fruitGate === "") {
    fail("self-test fail: low-hanging-fruit is core with an empty gate");
  }
  if (!/[.!?]/.test(fruitGate)) {
    fail("self-test fail: low-hanging-fruit row has no choice sentence");
  }
  if (fruitTier === "core") {
    const probe = scanText("Ship the low-hanging fruit first.", coreTerms, "<probe>");
    const fruitHit = probe.find((h) => h.id === "low-hanging-fruit" && !h.inCode);
    if (!fruitHit) fail("self-test fail: low-hanging-fruit missing from the default scan");
    if (!fruitHit.gate) fail("self-test fail: low-hanging-fruit hit has no gate");
    if (!formatText([fruitHit]).includes(`[${fruitHit.gate}]`)) {
      fail("self-test fail: low-hanging-fruit gate is not shown");
    }
  } else if (fruitTier === "strict") {
    const probe = scanText("Ship the low-hanging fruit first.", coreTerms, "<probe>");
    if (probe.some((h) => h.id === "low-hanging-fruit")) {
      fail("self-test fail: strict low-hanging-fruit appeared on the default scan");
    }
  }

  const strictHits = scanFile(sample, allTerms);
  const strictIds = new Set(strictHits.map((h) => h.id));
  const strictMissing = strictOnly.filter((id) => !strictIds.has(id));
  if (strictMissing.length) {
    fail(
      `self-test fail: --strict missed ${strictMissing.join(", ")}`,
      strictHits,
    );
  }

  const metrics = formatMetrics(sample, sample, coreTerms);
  if (!metrics.includes("core_hits=") || metrics.includes("%")) {
    fail(`self-test fail: bad metrics report\n${metrics}`);
  }
  const sampleWords = wordCount(readFileSync(sample, "utf8"));
  if (!metrics.includes(`words=${sampleWords}`)) {
    fail(`self-test fail: metrics word count\n${metrics}`);
  }

  console.log(
    `self-test ok: ${hits.length} core hits, strict ids stay off the default scan`,
  );
}

function parseArgs(argv) {
  const flags = new Set();
  const positional = [];
  for (const arg of argv) {
    if (arg.startsWith("--")) flags.add(arg.slice(2));
    else positional.push(arg);
  }
  return { flags, positional };
}

function main(argv) {
  const { flags, positional } = parseArgs(argv.slice(2));
  const strict = flags.has("strict");
  const json = flags.has("json");
  const test = flags.has("self-test");
  const metrics = flags.has("metrics");

  if (test) {
    selfTest();
    return;
  }

  if (metrics) {
    if (positional.length !== 2) {
      console.error("usage: node scripts/scan.mjs --metrics <before> <after>");
      process.exit(1);
    }
    console.log(formatMetrics(positional[0], positional[1], loadTerms({ strict: false })));
    return;
  }

  const terms = loadTerms({ strict });

  if (positional.length === 0) {
    const stdin = readFileSync(0, "utf8");
    const hits = scanText(stdin, terms, "<stdin>");
    if (json) console.log(JSON.stringify(hits, null, 2));
    else console.log(formatText(hits));
    return;
  }

  const hits = [];
  for (const p of positional) {
    const st = statSync(p);
    if (st.isDirectory()) {
      console.error(`skip directory (pass files): ${p}`);
      continue;
    }
    hits.push(...scanFile(p, terms));
  }
  if (json) console.log(JSON.stringify(hits, null, 2));
  else console.log(formatText(hits));
}

main(process.argv);
