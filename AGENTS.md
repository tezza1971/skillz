# Agent workflow

Read the [workspace AGENTS.md](../AGENTS.md) first if it exists.

## Project: skillz

This repository is a shelf of Cursor agent skills, not an application. Each skill is a directory containing `SKILL.md`, plus any `scripts/`, `references/`, `fixtures/`, or `lexicons/` that skill needs.

Current skills:

- `dirty-englishman/` — rewrite prose to strip corporate sludge, algospeak, and bleached vocabulary. Optional Germanic compound-noun mode. Invoke by name; `disable-model-invocation` is set, so it does not apply to ordinary chat or to code.
- `suno-audio/` — save a finished Suno song as an MP3 plus a Markdown sidecar. The helper shells out to `suno-downloader`. Do not reimplement Suno audio decryption.

There is no package manifest and no repo-wide build. Checks that exist today:

```bash
node dirty-englishman/scripts/scan.mjs --self-test
node dirty-englishman/scripts/check-pairs.mjs --self-test
python3 -m py_compile suno-audio/scripts/download_song.py
```

Install a skill by symlinking its directory into `~/.cursor/skills/<name>`.

Workflow files from this template (roadmap, workslice issues, dotProgress, the runner-check workflow) belong in the repo. Do not add application servers or deploy pipelines for the shelf itself. The destination remote is `https://github.com/tezza1971/skillz.git`.

See the [project guide](AGENT-REFERENCE.md) for task-specific procedures and constraints.
