# skillz

A collection of agent skills for those with nothing better to do with their time.

Each skill is a directory with a `SKILL.md`. Install one by symlinking that directory into `~/.cursor/skills/<name>`.

## dirty-englishman

Linguistic de-slop. Strips corporate sludge, algospeak, and bleached vocabulary; optional Germanic compound-noun mode. Source: [`dirty-englishman/`](dirty-englishman/).

```bash
ln -sfn "$(pwd)/dirty-englishman" ~/.cursor/skills/dirty-englishman
```

Invoke by name. It does not auto-apply to ordinary chat.

## suno-audio

Download a finished Suno song as an MP3 with a Markdown sidecar of Suno metadata and lyrics. Source: [`suno-audio/`](suno-audio/).

```bash
ln -sfn "$(pwd)/suno-audio" ~/.cursor/skills/suno-audio
```

Needs `python3`, `curl`, `ffmpeg`, and [`suno-downloader`](https://github.com/qxb3/suno-downloader) on `PATH`.

## Workflow

[AGENTS.md](AGENTS.md) is the delivery process. [ROADMAP.md](ROADMAP.md) is the shelf plan (M0 track and test, M1 scanner mentions, M2 Suno wrapper). Session history follows [dotProgress](.progress/README.md).

## Attribution

The bundled dotProgress specification and optional agent integration come from upstream revision `64c6d08`. Its MIT notice covers those materials. [Progress specification](.progress/README.md) · [Upstream](https://github.com/ndx-au/dotProgress) · [License](.progress/LICENSE)
