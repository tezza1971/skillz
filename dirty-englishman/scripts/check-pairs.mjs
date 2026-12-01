#!/usr/bin/env node
/**
 * Check rewrite outputs against fixtures/pairs.json.
 * Does not rewrite. Does not call a model.
 *
 *   node scripts/check-pairs.mjs <outputs.json>
 *   node scripts/check-pairs.mjs --self-test
 *
 * <outputs.json> is an array of {id, output}.
 * mustContain: every string must appear (case-insensitive).
 * mustNotContain: none of these strings may appear.
 * anyOf: at least one string must appear.
 * lego: true allows a compound. Otherwise Highway-Surveillance-Trap,
 * Digital-Registry-Lock, and Synergy-Enablement-Solution are forbidden.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const pairsPath = join(skillRoot, "fixtures", "pairs.json");
const canariesPath = join(skillRoot, "fixtures", "pair-canaries.json");

const LEGO_OFF_BAN = [
  "Highway-Surveillance-Trap",
  "Digital-Registry-Lock",
  "Synergy-Enablement-Solution",
];

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function contains(hay, needle) {
  return String(hay).toLowerCase().includes(String(needle).toLowerCase());
}

function violations(pair, output) {
  const problems = [];
  const text = output ?? "";
  for (const needle of pair.mustContain ?? []) {
    if (!contains(text, needle)) problems.push(`missing ${JSON.stringify(needle)}`);
  }
  for (const needle of pair.mustNotContain ?? []) {
    if (contains(text, needle)) problems.push(`forbidden ${JSON.stringify(needle)}`);
  }
  if (Array.isArray(pair.anyOf) && pair.anyOf.length > 0) {
    const ok = pair.anyOf.some((needle) => contains(text, needle));
    if (!ok) problems.push(`none of ${pair.anyOf.map((s) => JSON.stringify(s)).join(" | ")}`);
  }
  if (!pair.lego) {
    for (const banned of LEGO_OFF_BAN) {
      if (contains(text, banned)) problems.push(`lego off, found ${banned}`);
    }
  }
  return problems;
}

function indexOutputs(outputs, label) {
  const byId = new Map();
  const problems = [];
  for (const row of outputs) {
    if (!row || !row.id) {
      problems.push(`${label}: output row missing id`);
      continue;
    }
    if (byId.has(row.id)) problems.push(`${row.id}: duplicate output in ${label}`);
    byId.set(row.id, row.output ?? "");
  }
  return { byId, problems };
}

function check(pairs, outputs, label) {
  const { byId, problems } = indexOutputs(outputs, label);
  const known = new Set(pairs.map((pair) => pair.id));
  for (const id of byId.keys()) {
    if (!known.has(id)) problems.push(`${id}: unknown pair id in ${label}`);
  }
  for (const pair of pairs) {
    if (!byId.has(pair.id)) {
      problems.push(`${pair.id}: no output`);
      continue;
    }
    for (const problem of violations(pair, byId.get(pair.id))) {
      problems.push(`${pair.id}: ${problem}`);
    }
  }
  return problems;
}

function selfTest(pairs) {
  const canaries = loadJson(canariesPath);
  const passProblems = check(pairs, canaries.pass ?? [], "pass");
  if (passProblems.length) {
    console.error(passProblems.join("\n"));
    process.exit(1);
  }
  const failCases = canaries.fail ?? [];
  if (failCases.length === 0) {
    console.error("self-test fail: no fail canaries");
    process.exit(1);
  }
  const byId = new Map(pairs.map((pair) => [pair.id, pair]));
  const unexpected = [];
  for (const row of failCases) {
    const pair = byId.get(row.id);
    if (!pair) {
      unexpected.push(`${row.id}: fail canary has unknown id`);
      continue;
    }
    const found = violations(pair, row.output ?? "");
    if (found.length === 0) {
      unexpected.push(`${row.id}: fail canary was accepted: ${JSON.stringify(row.output)}`);
    }
  }
  if (unexpected.length) {
    console.error(unexpected.join("\n"));
    process.exit(1);
  }
  console.log(
    `self-test ok: ${pairs.length} pass canaries, ${failCases.length} fail canaries rejected`,
  );
}

function main(argv) {
  const args = argv.slice(2);
  const pairs = loadJson(pairsPath);
  if (!Array.isArray(pairs) || pairs.length === 0) {
    console.error("pairs.json is empty");
    process.exit(1);
  }
  const ids = pairs.map((pair) => pair.id);
  if (new Set(ids).size !== ids.length) {
    console.error("pairs.json has duplicate ids");
    process.exit(1);
  }

  if (args.includes("--self-test")) {
    selfTest(pairs);
    return;
  }

  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("usage: node scripts/check-pairs.mjs <outputs.json>");
    process.exit(1);
  }
  const outputs = loadJson(file);
  const problems = check(pairs, outputs, file);
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(`ok: ${pairs.length} pairs`);
}

main(process.argv);
