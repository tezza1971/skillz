# Roadmap

Authoritative brief: [docs/overhaul-audit.md](docs/overhaul-audit.md) (2026-12-01, revision `80d1064` plus the uncommitted shelf). There is no separate `PRD.md`. This plan replaces the empty `ndx-dev` scaffold. It does not import Vale, rewrite Suno decryption, or turn the shelf into an application.

Destination repository: `https://github.com/tezza1971/skillz`.

## Exclusions

- A shared skill runtime, marketplace, or install manager.
- Replacing `dirty-englishman` with Vale, write-good, or alex. Those tools lint; this skill rewrites.
- A Suno decryptor, a switch to tas33n/suno-dl, or a live Suno download inside CI.
- Application servers, deploy pipelines, or a package manifest for the shelf itself.
- Scanner fence handling, pair-needle boundaries, and Suno offline tests. Those are P01 and P02, not P00.

## Milestones

### M0 — The shelf is real

Someone cloning `main` gets both skills and the workflow docs, and GitHub runs the checks that already exist.

- **Phases:** P00
- **Depends on:** nothing
- **Release criteria:** P00 exit gates pass on a commit that contains the skill trees.
- **External qualification:** none

### M1 — The scanner tells the truth about mentions

A fenced example is not a rewrite candidate. Fixture needles do not punish innocent substrings. Metrics separate code mentions from prose hits.

- **Phases:** P01
- **Depends on:** M0
- **Release criteria:** P01 exit gates pass in CI on `ubuntu-latest`.
- **External qualification:** none

### M2 — The Suno wrapper is pinned and offline-tested

`suno-audio` records the qxb3 `suno-downloader` 1.0.0 digest, proves the helper without network, and reports both output paths. A live download is a manual qualification, not a CI job.

- **Phases:** P02
- **Depends on:** M0. Independent of M1.
- **Release criteria:** P02 offline gates pass in CI, and the manual download evidence is linked from the owning slice.
- **External qualification:** one completed Suno song saved with the pinned 1.0.0 binary (MP3 path, sidecar path, `ffprobe` duration and size). Recorded on P02-S03. A song that is still generating is out of CI; the offline stand-in is a failing stub of `suno-downloader` that must leave no sidecar behind.

## Phases

### P00 — Track the shelf and run its checks

- **Milestone and entry conditions** — M0. No predecessor phase. The working tree already holds `dirty-englishman/`, `suno-audio/`, and the ndx-dev files. GitHub Issues are enabled and `ndx-agent` has write access. Node 22 and Python 3 are enough; `suno-downloader` is not required for this phase.
- **Outcome and scope** — A clone of `main` contains both skills and the workflow documents. Push and pull_request runs on `ubuntu-latest` execute the checks named in [AGENTS.md](AGENTS.md). Covers audit findings "the product is not in git" and "CI does not run the checks that exist". Excludes every item in the exclusions list above.
- **Exit gates**
  1. **Tracked shelf.** On the published revision, `git ls-tree -r HEAD --name-only` includes `dirty-englishman/SKILL.md`, `dirty-englishman/scripts/scan.mjs`, `dirty-englishman/scripts/check-pairs.mjs`, `dirty-englishman/lexicons/terms.json`, `dirty-englishman/fixtures/pairs.json`, `dirty-englishman/fixtures/pair-canaries.json`, `dirty-englishman/fixtures/scan-sample.md`, `suno-audio/SKILL.md`, `suno-audio/scripts/download_song.py`, `AGENTS.md`, `ROADMAP.md`, `README.md`, `.progress/README.md`, and `.github/workflows/ci.yml`. `git check-ignore -v .progress/README.md` prints nothing.
  2. **CI checks.** A GitHub Actions run on `ubuntu-latest` with `contents: read` exits 0 for `node dirty-englishman/scripts/scan.mjs --self-test`, `node dirty-englishman/scripts/check-pairs.mjs --self-test`, and `python3 -m py_compile suno-audio/scripts/download_song.py`.
  3. **Known-bad controls.** The same CI job must fail a deliberately broken pair canary (copy `fixtures/pair-canaries.json` to a temp directory, change one pass output so a `mustContain` needle is absent, run `check-pairs.mjs --self-test` against that copy or an equivalent injected failure) and record a non-zero exit. The job then runs the real self-tests and those exit 0. If the broken canary exits 0, the job fails. Separately, `git ls-tree` plus an exact path check must exit non-zero when `dirty-englishman/SKILL.md` is absent from a temp index. Record expected failure, observed failure, and the green run URL on the owning slices.
- **Workslice mappings** — composed 2026-12-01. P00-S02 depends on P00-S01. No cycles.

| ID | Outcome | Depends on | Issue |
| --- | --- | --- | --- |
| P00-S01 | Default branch lists both skill trees and the workflow docs | — | [#1](https://github.com/tezza1971/skillz/issues/1) |
| P00-S02 | GitHub Actions runs the three existing checks and a failing canary control | P00-S01 | [#2](https://github.com/tezza1971/skillz/issues/2) |

### P01 — Scanner respects mentions

- **Milestone and entry conditions** — M1. P00 complete (the new self-test has a CI job to land in).
- **Outcome and scope** — `scan.mjs` does not report fenced code as a prose hit; inline code stays marked `code`. `--metrics` reports prose hits and in-code hits separately. `check-pairs.mjs` does not treat the needle `use` as a substring of `used` or `house`, and still rejects a rewrite that swaps financial `leverage` for the word `use`. The `low-hanging-fruit` lexicon row (`dirty-englishman/lexicons/terms.json`) gets an explicit gate or moves to `strict`, and the choice is written next to the row. Covers audit findings on fences, substring needles, metrics, and that lexicon row. Excludes Suno work and any Vale port.
- **Exit gates**
  1. `node dirty-englishman/scripts/scan.mjs --self-test` passes and requires a fenced `unalive` line in `fixtures/scan-sample.md` to be absent from prose hits (no hit, or a hit flagged as code and excluded from the prose count).
  2. **Known-bad:** deleting the fence skip and rerunning the self-test exits non-zero. Restoring it exits 0. Record both.
  3. A canary whose output is `The fund's leverage is four to one, as used in the note.` passes `finance-leverage`. A canary whose output replaces `leverage` with `use` fails. **Known-bad:** widening the needle back to a raw substring makes the `used` canary fail; that failure is the control.
  4. `--metrics` output contains separate prose and in-code counts. A directory argument exits non-zero.
- **Workslice mappings** — composed 2026-12-01. P01-S02 depends on P01-S01. P01-S03 and P01-S04 have no slice dependencies. No cycles. P02 mappings are in the P02 section.

| ID | Outcome | Depends on | Issue |
| --- | --- | --- | --- |
| P01-S01 | Fenced code is not a prose hit; inline code stays marked code | — | [#3](https://github.com/tezza1971/skillz/issues/3) |
| P01-S02 | `--metrics` splits prose and in-code hits; a directory argument exits non-zero | P01-S01 | [#6](https://github.com/tezza1971/skillz/issues/6) |
| P01-S03 | Needle `use` is not a substring of `used` or `house`; swapping `leverage` for `use` still fails | — | [#4](https://github.com/tezza1971/skillz/issues/4) |
| P01-S04 | `low-hanging-fruit` has an explicit gate or moves to `strict`, written on the row | — | [#5](https://github.com/tezza1971/skillz/issues/5) |

Gate ownership: P01-S01 owns exit gates 1 and 2. P01-S03 owns exit gate 3. P01-S02 owns exit gate 4. P01-S04 owns the lexicon-row deliverable.

### P02 — Pin and test the Suno wrapper

- **Milestone and entry conditions** — M2. P00 complete. P01 is not a prerequisite. `suno-downloader` 1.0.0 is the engine. The live download needs a finished Suno song URL supplied at qualification time, plus `ffmpeg`/`ffprobe` on the machine that runs it.
- **Outcome and scope** — `suno-audio/SKILL.md` records the 1.0.0 release URL and the expected `.sha256`. Offline tests cover share-URL host rejection, lyric section headings, frontmatter quoting, filename collision, and sidecar removal when the downloader exits non-zero. Success output names the MP3 path and the sidecar path. Covers the audit's unpinned binary, missing tests, and one-path stdout. Excludes a decryptor and a CI download.
- **Exit gates**
  1. Offline tests pass with `suno-downloader` not required (stub or absent). CI runs them on `ubuntu-latest`.
  2. **Known-bad:** a stub `suno-downloader` that exits 1 leaves no sidecar and no partial MP3 for that attempt. A test that skips the rollback assertion must fail. Record expected and observed failure.
  3. **External qualification (manual):** one completed song downloaded with the pinned binary. Evidence is both paths, byte size, and `ffprobe` `codec_name=mp3` plus duration. This gate stays open until that run is linked. It is not a GitHub Actions step.
- **Workslice mappings** — composed 2026-12-01. P02-S01 and P02-S02 have no slice dependencies. P02-S03 depends on P02-S01 and P02-S02. No cycles. No finished song URL is documented in this repository; the qualification input is supplied when P02-S03 is run.

| ID | Outcome | Depends on | Issue |
| --- | --- | --- | --- |
| P02-S01 | `SKILL.md` records the qxb3 `suno-downloader` 1.0.0 release URL and the expected `.sha256` | — | [#7](https://github.com/tezza1971/skillz/issues/7) |
| P02-S02 | Offline tests, both output paths, the rollback known-bad, and Shelf checks on `ubuntu-latest` | — | [#8](https://github.com/tezza1971/skillz/issues/8) |
| P02-S03 | Manual download of one completed song with the pinned binary | P02-S01, P02-S02 | [#9](https://github.com/tezza1971/skillz/issues/9) |

Gate ownership: P02-S01 owns the pin deliverable. P02-S02 owns exit gates 1 and 2. P02-S03 owns exit gate 3 and stays open until the live run is linked.
