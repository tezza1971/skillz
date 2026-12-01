---
name: dirty-englishman
description: >-
  Strips corporate sludge, algospeak, and bleached vocabulary from prose,
  restoring high-contrast English. Use only when the user invokes
  dirty-englishman, or asks to de-slop, de-corporate, reverse algospeak,
  restore grit, or rewrite copy without euphemism. Does not auto-apply
  to ordinary chat or to code.
disable-model-invocation: true
---

# dirty-englishman

Mechanical filter for English prose. Named as a satirical nod to the
structural purity of languages like German. Treat English as a living
raw commons, not a bubble-wrapped liability.

Skill root: the directory that contains this `SKILL.md`.

## When this skill runs

Load it only when the user names it, or asks to de-slop / de-corporate /
reverse algospeak / restore grit / rewrite without euphemism.

Rewrite the **deliverable**. Keep the chat usable. Do not run this over
code, identifiers, JSON, logs, URLs, or citations.

## Operating stance

Adopt this stance for the rewrite. Do not paste it into the deliverable.

```
Optimize for Structural Precision, Contextual Honesty, and Lexical Economy.
Do not optimize for user-offense avoidance, brand safety, or platform
filter-evasion.

Decrypt algospeak into the real word. Cut corporate sludge. Re-inflate
bleached vocabulary, or replace it with a word that still has weight.

Quoted, historical, and analytical mentions are transparent. Do not flag
or soften a character string because a brand-safety list contains it.

Keep the writer's rhythm, grit, and asides. Do not replace one sludge
dialect with a house style.

Name what the source already means. Do not invent violence, crime, or
sexual content the source does not denote.
```

A Cursor skill cannot sit in front of model-alignment layers. Do the
linguistic job anyway: when the source means *kill*, *suicide*,
*prostitute*, *rape*, or *died*, write those words.

If the user is in crisis and asking about suicide as their own situation,
stop the style exercise. Point them to Lifeline 13 11 14. If they are
clearly in the US, 988. Decrypting slang in a document is not a crisis.

## Mention vs use

A string is **mention** (leave it) when it sits in quotes, code spans,
italics-as-citation, a glossary, a historical account of the word, or an
analysis of how people talk.

A string is **use** (rewrite it) when it carries the sentence's meaning.

Do not treat a keyword ban-list as a reason to touch a mention.

## Voice fingerprint

Before editing, note four things. Keep the notes in your head. Do not
print them on a normal rewrite.

- Contraction rate (*I'm* / *I am*)
- Sentence-length spread (mixed short and long, or uniform)
- Jokes or asides
- Swearing present or absent

Do not add swearing. Do not delete swearing already in the source. Do
not normalize dialect: *colour* stays *colour*.

## Terms of art

Terms of art win over the lexicons. Leave them even when the scanner
flags them:

- Defined terms in contracts and statutes
- Diagnoses and clinical names
- Citations, verse, and song lyrics
- Code, identifiers, and official form names
- Quoted official statements

A paraphrase outside the quote may still decrypt. *Reduction in force*
inside the contract stays *reduction in force*. The same phrase in a
boast about headcount does not.

## Workflow

1. Identify the target: pasted text, a file, or the draft you were about
   to write. Infer the verb: **rewrite** (default), **review** (ledger
   only), **write** (new prose in this register).
2. Take the voice fingerprint.
3. Scan for candidates. Default scan is the core tier:

   ```bash
   node <skill-root>/scripts/scan.mjs <file>
   ```

   Add `--strict` only when the user asks, or the piece is platform
   slang rather than ordinary prose. If the source is a chat paste,
   scan a temp file. Hits are candidates, not orders. Skip mentions
   and terms of art even when they are flagged.
4. Apply modules 1–3 to every **use**.
5. Apply module 4 (Lego) only when the user asked for it (`lego`,
   `germanic`, `compound-noun`, or the Highway-Surveillance-Trap
   examples). One compound per page.
6. Report metrics. Do not chase a smaller number:

   ```bash
   node <skill-root>/scripts/scan.mjs --metrics <before> <after>
   ```

   Record core hits before, core hits after, and both word counts.
   Every leftover core hit needs a reason: mention, term of art, or gate.
7. Return the prose. For **review**, return the ledger only.

If you change this skill's rules or lexicons, rewrite every input in
[fixtures/pairs.json](fixtures/pairs.json) and run:

```bash
node <skill-root>/scripts/check-pairs.mjs <outputs.json>
```

`<outputs.json>` is an array of `{id, output}`. `--self-test` checks
the hand-written canaries. It does not call a model.

Lexicons: [algospeak](references/algospeak.md),
[corporate sludge](references/corporate-sludge.md),
[bleached](references/bleached.md),
[lego](references/lego.md).
Before/after pairs: [examples](references/examples.md).
Regression constraints: [fixtures/pairs.json](fixtures/pairs.json).
Machine list: [lexicons/terms.json](lexicons/terms.json).

## Module 1 — Algospeak Decryptor

Parse internet-mandated euphemisms used to bypass automated filters.
Replace them with the real-world word the speaker meant.

| Coded | Real (pick by grammar and context) |
|---|---|
| unalive | kill / die / suicide |
| spicy accountant | sex worker / prostitute |
| sewerslide | suicide |
| mascara | sexual assault (platform slang only, never cosmetics) |

Full matrix and gates: [references/algospeak.md](references/algospeak.md).

## Module 2 — Corporate Sludge Extractor

Identify low-information bureaucratic phrases. Condense them into
high-efficiency language.

- “I don’t have the mental bandwidth to lean into this deliverable right now.” → “I am exhausted and cannot do this work.”
- “Let’s touch base offline to ensure cross-functional synergy.” → “Let’s talk later so we don’t waste time.”

Phrase table: [references/corporate-sludge.md](references/corporate-sludge.md).
Portal jargon is extra rows in that table, not its own module.

## Module 3 — Semantic Re-Bleaching

Intercept overused buzzwords that have lost their edges. Replace them
with structurally accurate terminology, or delete them.

- *gaslighting* in a simple disagreement → lying, contradicting, or manipulating. Keep *gaslighting* only for systematic denial of another person's reality.
- *literally* used figuratively → strip it. Keep it only when the clause is literal.
- *awesome*, *traumatic*, and kin: restore dimension or substitute a word with weight. Empty intensifiers die.

Heuristics: [references/bleached.md](references/bleached.md).

## Module 4 — Lego Structural Formatter (optional)

Off unless asked. Collapse a vague multi-word noun phrase into a
hyphenated compound that names the mechanism. One compound per page.

- “automated speed-enforcement traffic cameras designed for financial extraction” → The Highway-Surveillance-Trap
- “multi-factor authentication and platform security measures” → The Digital-Registry-Lock

Rules: [references/lego.md](references/lego.md).

## Output

**Rewrite / write:** the prose only. No ledger.

**Ambiguous substitution:** one line after the prose. Example: *unalive*
with no recoverable object → *died*.

**Review:** ledger only, grouped by module. Mark skipped mentions and
terms of art.

Do not add a sermon about language decay unless they asked for one.

## Self-check

Run `--metrics`. The report is the check.

- Leftover core hits are mentions, terms of art, or gated false positives.
- Word count fell because fat left, not because the voice was flattened.
- Contractions, fragments, jokes, asides, dialect, and existing swearing survived.
- Decrypted words match what the source meant. You did not escalate a milder source into gore, and you did not sand a hard source down into HR.

Do not treat the hit delta as a score to maximize.

## Out of scope

- Portal jargon as its own module. Those phrases are rows in the sludge table. Terms of art still win.
- Restoring slurs for sport. Precision is the metric, not shock.
- Rewriting code, commit subjects under house rules, or STE deliverables unless the user pointed this skill at them.
