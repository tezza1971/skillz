---
name: suno-audio
description: >-
  Download a finished Suno song as an MP3 with a Markdown sidecar containing
  Suno metadata and lyrics. Use when the user asks to save, download, or fetch
  audio from Suno, a suno.com/s/ share URL, a suno.com/song/ link, or a Suno clip UUID.
---

# Suno audio

Set `skill_dir` to the absolute path of the directory containing this `SKILL.md`.

## Tool

The helper requires `python3`, `curl`, `suno-downloader` (tested with 1.0.0), and `ffmpeg` on `PATH`. Use `ffprobe` to verify the output. Share links and unlisted song links both work without a Suno account.

Source and upgrades: [qxb3/suno-downloader 1.0.0](https://github.com/qxb3/suno-downloader/releases/tag/v1.0.0). This shelf pins the x86_64 linux musl archive used on `ubuntu-latest`:

- Archive: `https://github.com/qxb3/suno-downloader/releases/download/v1.0.0/suno-downloader-1.0.0-x86_64-unknown-linux-musl.tar.gz`
- Expected `.sha256`: `881080b9ac37a36b1cb4d46d6d74a156d45175363e6205b97fbf9db8e4ec7ca7`
- Published checksum file: `https://github.com/qxb3/suno-downloader/releases/download/v1.0.0/suno-downloader-1.0.0-x86_64-unknown-linux-musl.tar.gz.sha256`

Verify that digest against the archive before installing the binary on `PATH`. Do not substitute the `.deb`, `.rpm`, or aarch64 archive.

Do not fetch `https://cdn1.suno.ai/<id>.mp3`. That URL returns 403. Do not write a replacement decryptor; use this binary.

## Download

```bash
python3 "$skill_dir/scripts/download_song.py" \
  'https://suno.com/s/<share-code>' -o /path/to/dir
```

Accepted input:

- `https://suno.com/s/<share-code>`
- `https://suno.com/song/<uuid>` (query string optional)
- bare clip UUID

`-o` selects an existing output directory and defaults to the current
directory. The helper calls `suno-downloader` with an explicit path and saves
`<title>.mp3` and `<title>.md`. When either name is taken, it tries
`<title> (2)`, then `<title> (3)`, and so on for both files.

Only completed songs download. A song that is still generating returns an error.

## Markdown sidecar

```bash
python3 "$skill_dir/scripts/download_song.py" \
  'https://suno.com/s/<share-code>' --existing-mp3 '/path/to/Title.mp3'
```

Use `--existing-mp3` to add a sidecar to an already saved track. Choose the
MP3 that corresponds to the supplied Suno link or clip UUID. The sidecar
uses the MP3's stem and preserves any existing Markdown file.

The helper uses `curl` to fetch the clip metadata and supplied lyrics.
After the YAML frontmatter, it writes the song title as an H1, followed by
`## Lyrics` and `## Style`. It converts standalone section markers such as
`[Chorus]` to `### Chorus`, preserving the source labels, lyric lines, and
stanza order. The style block contains the style text supplied by Suno.
Sections stay empty when Suno supplies no text for them.

## Check the file

Run `ffprobe` on the saved path. Expect `codec_name=mp3`, a duration that matches the song, and a non-trivial file size. An embedded JPEG cover is normal.

Report both saved paths and the MP3's duration and size. If a command fails,
report its error and indicate which files were saved. Suno changes to the rights
endpoint or audio wrapping scheme show up as downloader errors.
