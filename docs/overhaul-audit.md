# Project Overhaul Audit — skillz

- **Audited UTC:** 2026-12-01T06:29:26Z · **Revision:** `80d1064` (`main`)
- **Working tree:** uncommitted. `HEAD` contains only `LICENSE` and the original one-line `README.md`. This audit covers that revision plus the uncommitted skill trees (`dirty-englishman/`, `suno-audio/`) and the ndx-dev files installed in the same session from template `6038f3128e9d5ac99c7c29b219c09af071802d18`.
- **Viability verdict:** `Pivot / Narrow Scope`

## Executive critique

skillz is a personal shelf of two unrelated Cursor skills, not a product and not a platform. `git ls-tree -r HEAD` lists `LICENSE` and `README.md` only, so the skills that give the repo its purpose are not in git history yet. One initial commit (`80d1064`, message `Initial commit`) is the entire history. `gh issue list --repo tezza1971/skillz` returned no issues.

Keep the shelf. Do not invent a shared runtime, a skill marketplace, or a third skill until these two are committed, tested, and boring to operate. The differentiator is the agent contract (when to load, what not to rewrite, fixtures the model does not grade itself against), not a new prose engine or a new Suno decryptor.

`dirty-englishman` is worth continued investment. Vale, write-good, and alex already lint corporate sludge in CI, and they are the wrong tool for this job: they flag text, they do not rewrite it while keeping voice, dialect, swearing, mentions, and terms of art. The skill's own scanner is a candidate finder (`dirty-englishman/scripts/scan.mjs` lines 1–4), and the pair checker never calls a model (`dirty-englishman/scripts/check-pairs.mjs` lines 1–4). That split is the right architecture. The scanner is not yet trustworthy on fenced code.

`suno-audio` should stay a wrapper. `suno-audio/SKILL.md` line 19 already forbids a replacement decryptor, and `suno-downloader` 1.0.0 is on `PATH`, matching the version the skill says it was tested with. The Python helper's pure functions behave correctly under an offline probe. The download path itself was not executed in this audit, and the skill records no expected checksum for the binary it shells out to. That is a thin, young dependency (upstream repo created 2026-11-19, one star at audit time), which is acceptable only while the wrapper stays small and pinned.

## Required fixes (prioritized)

### Major

1. **Fenced code is scanned as prose.** `stripInlineCodeSpans` only records inline backtick spans (`dirty-englishman/scripts/scan.mjs:42-48`). The self-test asserts a code-span hit for `` `unalive` `` (`dirty-englishman/scripts/scan.mjs:152-156`) and never a fence. Observed on a temp file: a line `unalive` inside a ` ``` ` fence was reported as a normal core hit with no `code` marker, while the inline span on the next line was marked `code`. An agent following the skill will treat fenced examples as rewrite candidates.

2. **The product is not in git.** `git ls-tree -r HEAD --name-only` prints `LICENSE` and `README.md`. `dirty-englishman/` (73 lexicon rows, 19 fixture pairs, both scripts) and `suno-audio/scripts/download_song.py` are untracked. A shelf that can vanish with an uncommitted directory is not a maintained project. Commit when you want that history; this audit does not commit on its own.

3. **`suno-audio` has no automated test, and the binary is unpinned.** `python3 -m py_compile suno-audio/scripts/download_song.py` passes. An offline import probe confirmed host rejection, lyric section conversion, and JSON-quoted frontmatter. Nothing in the tree checks `resolve_clip_id`, filename collision, sidecar rollback when `suno-downloader` fails, or a real download. `suno-audio/SKILL.md:17` says to verify the release `.sha256` and names version 1.0.0, but it does not record the expected digest. `suno-downloader -V` on this machine printed `suno-downloader 1.0.0`. A live download was not run.

### Minor

4. **Pair checker matches substrings.** `finance-leverage` forbids the needle `"use"` (`dirty-englishman/fixtures/pairs.json:59`) via case-insensitive `includes` (`dirty-englishman/scripts/check-pairs.mjs:35-46`). A faithful rewrite that contains `house`, `user`, or `used` fails the fixture. The self-test still passes (`19 pass canaries, 11 fail canaries rejected`) because the hand-written canaries avoid that collision.

5. **CI does not run the checks that exist.** `.github/workflows/ci.yml` is the template runner echo (`runs-on: ubuntu-latest`, one `echo` step). It does not run the two Node self-tests or `py_compile`.

6. **Scanner metrics count code mentions as core hits, and a bad path still exits 0.** `formatMetrics` reports `core_hits=` for every hit (`dirty-englishman/scripts/scan.mjs:107-118`), including `inCode` hits. A directory argument is skipped with a stderr line and the process still exits 0 (`dirty-englishman/scripts/scan.mjs:226-233`).

7. **The downloader prints one path.** On success, `download_song.py:148` prints only the sidecar path. The skill asks the agent to report both saved paths plus MP3 duration and size (`suno-audio/SKILL.md:63-65`). The script never runs `ffprobe`.

No blocker. Both dirty-englishman self-tests passed on Node `v22.23.1`. There is no formatter, no linter, no coverage tool, and no skipped or flaky suite, because there is no repo-level suite. No secrets, no dependency manifest, and no panic-style crash showed up in the offline probe. `resolve_clip_id` rejects non-Suno hosts before any clip fetch (`suno-audio/scripts/download_song.py:27-28`, confirmed by the probe).

## Viability & external ecosystem research

Live web search on 2026-12-01. This shelf does two jobs for one person driving a coding agent: rewrite English that has been euphemised or corporatised, and save a finished Suno song with its lyrics.

| Job | Peer | What it does better | Why it does not replace this repo | Source |
| --- | --- | --- | --- | --- |
| Prose lint | [Vale](https://vale.sh/) plus styles [write-good](https://vale.sh/explorer/write-good), [alex](https://github.com/errata-ai/packages), Microsoft/Google packages | Markup-aware CI lint, vocabularies, substitution rules, single Go binary. write-good `v0.5.0` (2026-11-19) flags clichés, weasel words, and wordiness. Custom existence rules already ban `leverage`, `synergy`, `circle back`. | Flags violations. Does not rewrite, keep a voice fingerprint, decrypt algospeak, or distinguish mention from use. | [Vale guide](https://docsio.co/blog/vale-linter), [packages](https://github.com/errata-ai/packages), [vocabularies](https://docs.vale.sh/keys/vocabularies) |
| Suno download | [qxb3/suno-downloader](https://github.com/qxb3/suno-downloader) 1.0.0 | The actual decrypt-and-encode CLI. No account. Handles unlisted songs. Tested binary is already what the skill calls. | No Markdown sidecar, no agent instructions, no "do not hit the 403 CDN URL" guard rail. One star, created 2026-11-19: young, but it is the engine, not a competitor to the skill. | [README](https://github.com/qxb3/suno-downloader) |
| Suno download | [tas33n/suno-downloader](https://github.com/tas33n/suno-downloader) | Node 22 library and `npx` CLI, zero runtime npm deps, `--info` without downloading, original audio without ffmpeg. | Different CLI shape. Switching engines is a rewrite of a wrapper that already works against qxb3 1.0.0. Keep it as a fallback if qxb3 stalls, not as a project to start now. | [README](https://github.com/tas33n/suno-downloader) |
| Suno download | [obrradioend/suno-dl](https://github.com/obrradioend/suno-dl) | Shell batch downloader. | Another engine. Same recommendation: do not adopt it while qxb3 is the documented path. | repo README |

**Build vs adopt.** Do not replace the shelf with Vale, and do not rebuild Suno decryption. Continue `dirty-englishman` as an agent rewrite skill. Keep `suno-audio` as a wrapper around qxb3. Steal Vale's markup-skipping (fences, code, vocabularies) as the model for the scanner. Do not import Vale into this repo unless you later want the lexicon enforced on Markdown you author here; that is a different job from rewriting someone else's prose.

Peers worth copying, without becoming them:

- Vale ignores code and can target scopes. The scanner should do the same for fences before it grows more terms. [Vale styles](https://github.com/errata-ai/packages).
- Vale substitution rules carry a message plus a replacement. The lexicon already has `replacements` and `gate`; metrics should surface gates and `inCode` instead of one hit count. [Custom Vale rules](https://devtoolsguide.com/vale-prose-linting/).
- tas33n's `--info` is a useful shape: metadata without audio. The sidecar path already fetches `studio-api.prod.suno.com/api/clip/<id>` (`download_song.py:15`, `:131`). A `--metadata-only` flag would make the sidecar path testable without ffmpeg.

## Capability & quality gaps

- **Functionality.** Two skills, no index beyond the README, no install check, no version file per skill. `ROADMAP.md` is still the empty template scaffold (Milestones / `Pnn` prompts, no `P00`).
- **Architecture.** Correctly decoupled. The risk is the opposite of coupling: nothing ties a skill change to a check in CI, and the model-facing rewrite is only constrained when a human supplies `outputs.json` to `check-pairs.mjs`.
- **Reliability.** Scanner false positives on fenced code. Suno helper depends on an unpinned external binary and a public clip API that Suno can change; the skill already says that shows up as a downloader error (`suno-audio/SKILL.md:64-65`).
- **Security.** Host check on share URLs is in place. No secret store. The unpinned binary is the supply-chain gap.
- **Testing.** dirty-englishman self-tests are real and passed. They do not cover fences. suno-audio has no tests. No coverage numbers exist.
- **UX/DX.** README now names both skills and the symlink install. The downloader's stdout is thinner than the skill's report contract. `low-hanging fruit` is itself a core lexicon hit (`dirty-englishman/lexicons/terms.json:266-273`, empty `gate`), so this audit's own heading would be flagged. That is the lexicon working, and it is a noisy term for a skill that also has to talk about engineering.
- **Ops/CI.** Workflow is manual `workflow_dispatch` only. No pull-request checks. Remote is `https://github.com/tezza1971/skillz.git`.

## Low-hanging fruit (highest ROI first)

1. **Commit the shelf.** Effort: one commit once you ask for it. Impact: the skills stop living only in the worktree. Area: git.
2. **Skip fenced code in `scan.mjs` and add one fixture line to `fixtures/scan-sample.md`.** Effort: small. Impact: removes a class of false rewrite candidates the self-test currently cannot see. Area: `dirty-englishman`.
3. **Run the two self-tests and `py_compile` from CI on `ubuntu-latest`.** Effort: a second job beside the runner check, or a push/pull_request workflow. Impact: the only checks the repo has actually run on GitHub. Area: `.github/workflows/`.
4. **Offline tests for `download_song.py`.** Effort: one small Python test module for URL parsing, lyric formatting, frontmatter quoting, and the collision/`unlink` rollback with a fake `suno-downloader`. Impact: the wrapper can change without a network round trip. Area: `suno-audio`.
5. **Pin qxb3 `suno-downloader` 1.0.0 by recording the release URL and `.sha256` in `suno-audio/SKILL.md`.** Effort: tiny. Impact: the supply-chain instruction becomes checkable. Area: `suno-audio`.
6. **Match pair needles on word boundaries** where the needle is a short word like `use`. Effort: small change in `check-pairs.mjs` plus a canary. Impact: fewer false fixture failures. Area: `dirty-englishman`.

## Proposed upgrade themes (for roadmap planning)

- **M0 — Shelf is real.** Commit the skills and workflow files. `P00` makes CI run the existing self-tests. Exit: a clean GitHub run of both Node self-tests and `py_compile`, plus a known-bad control (a deliberately broken canary, or a one-line lexicon edit) that makes the same job fail.
- **M1 — Scanner tells the truth about mentions.** `P01` fences and block code, metrics split `inCode` from prose hits, word-boundary needles, one noisy lexicon gate (`low-hanging fruit` or similar) decided explicitly. Exit: the fence fixture is a self-test requirement, and the old fence input fails the new test.
- **M2 — Suno wrapper is pinned and offline-tested.** `P02` checksum in the skill, offline tests including sidecar rollback, stdout that names the MP3 and the sidecar. A live download stays a manual qualification, not a CI dependency. Exit: tests pass with `suno-downloader` absent from `PATH` by stubbing the binary.

No further milestones until those three are done. A Vale style export of the lexicon is optional later and is not required to keep the skill.
