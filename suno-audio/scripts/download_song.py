#!/usr/bin/env python3
"""Save a Suno song as an MP3 with a Markdown sidecar."""

import argparse
import json
import re
import subprocess
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID


SUNO_URL = "https://suno.com"
CLIP_API = "https://studio-api.prod.suno.com/api/clip"
SECTION = re.compile(r"\[([^\[\]\r\n]+)\]")


def curl(*args):
    return subprocess.check_output(["curl", "-fsSL", "--max-time", "20", *args])


def resolve_clip_id(source):
    url = urlsplit(source)
    if not url.scheme and not url.netloc:
        return str(UUID(source))
    if url.scheme != "https" or url.hostname not in {"suno.com", "www.suno.com"}:
        raise ValueError("Expected a Suno share URL, song URL, or clip UUID")
    if re.fullmatch(r"/s/[A-Za-z0-9_-]+/?", url.path):
        resolved = curl("-o", "/dev/null", "-w", "%{url_effective}", source)
        url = urlsplit(resolved.decode())
    match = re.fullmatch(r"/song/([^/]+)/?", url.path)
    if url.hostname not in {"suno.com", "www.suno.com"} or not match:
        raise ValueError("Could not resolve the Suno song URL")
    return str(UUID(match[1]))


def format_lyrics(lyrics):
    lines = []
    for line in lyrics.splitlines():
        line = line.rstrip()
        section = SECTION.fullmatch(line.lstrip())
        if section and section[1].strip():
            lines.extend(("", f"### {section[1].strip()}", ""))
        else:
            # Markdown hard breaks keep adjacent lyric lines separate.
            if line and lines and lines[-1]:
                lines[-1] += "  "
            lines.append(line)

    body = "\n".join(lines).strip("\n")
    return re.sub(r"\n{3,}", "\n\n", body)


def render_sidecar(clip, clip_id):
    metadata = clip.get("metadata") or {}
    title = clip.get("title")
    style = metadata.get("tags")
    fields = {
        "title": title,
        "artist": clip.get("display_name"),
        "artist_handle": clip.get("handle"),
        "suno_clip_id": clip_id,
        "suno_url": f"{SUNO_URL}/song/{clip_id}",
        "created_at": clip.get("created_at"),
        "model": clip.get("model_name"),
        "model_version": clip.get("major_model_version"),
        "duration_seconds": metadata.get("duration"),
        "style": style,
        "instrumental": metadata.get("make_instrumental"),
        "cover_url": clip.get("image_large_url") or clip.get("image_url"),
    }
    # JSON scalar quoting is valid YAML and handles punctuation and multiline values.
    frontmatter = [
        f"{key}: {json.dumps(value, ensure_ascii=False)}"
        for key, value in fields.items()
        if value is not None and value != ""
    ]
    lyrics = metadata.get("prompt") or ""
    header = "\n".join(["---", *frontmatter, "---"])
    sections = [header, f"# {title or 'Untitled'}", "## Lyrics"]
    if lyrics_body := format_lyrics(lyrics):
        sections.append(lyrics_body)
    sections.append("## Style")
    if style:
        sections.append(style.strip())
    return "\n\n".join(sections) + "\n"


@contextmanager
def reserve_sidecar(directory, title):
    stem = re.sub(r'[/\\\x00-\x1f\x7f]', "_", title).strip(" .")
    if not stem:
        raise ValueError("Suno did not supply a usable song title")

    number = 1
    while True:
        name = stem if number == 1 else f"{stem} ({number})"
        mp3 = directory / f"{name}.mp3"
        sidecar = directory / f"{name}.md"
        number += 1
        if mp3.exists() or mp3.is_symlink():
            continue
        try:
            output = sidecar.open("x", encoding="utf-8")
        except FileExistsError:
            continue
        try:
            with output:
                yield mp3, output
        except BaseException:
            sidecar.unlink()
            raise
        return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", help="Suno share URL, song URL, or clip UUID")
    paths = parser.add_mutually_exclusive_group()
    paths.add_argument("-o", "--output-dir", type=Path, help="Save files here (default: current directory)")
    paths.add_argument("--existing-mp3", type=Path, help="Write a sidecar beside this MP3")
    args = parser.parse_args()

    mp3 = args.existing_mp3
    if mp3 and (mp3.suffix.lower() != ".mp3" or not mp3.is_file()):
        parser.error(f"Expected an existing MP3 file: {mp3}")

    try:
        clip_id = resolve_clip_id(args.source)
        clip = json.loads(curl(f"{CLIP_API}/{clip_id}"))
        if clip.get("id") != clip_id:
            raise ValueError("Suno returned metadata for a different clip")
        content = render_sidecar(clip, clip_id)
        if mp3:
            with mp3.with_suffix(".md").open("x", encoding="utf-8") as output:
                output.write(content)
        else:
            directory = (args.output_dir or Path.cwd()).resolve(strict=True)
            with reserve_sidecar(directory, clip.get("title") or "") as (mp3, output):
                try:
                    subprocess.run(
                        ["suno-downloader", clip_id, "-o", str(mp3)],
                        check=True,
                    )
                except subprocess.CalledProcessError:
                    # The sidecar context manager removes the reserved Markdown.
                    # A non-zero downloader can still leave the partial MP3.
                    mp3.unlink(missing_ok=True)
                    raise
                output.write(content)
    except subprocess.CalledProcessError as error:
        parser.exit(1, f"{parser.prog}: {error.cmd[0]} exited with status {error.returncode}\n")
    except (OSError, ValueError) as error:
        parser.exit(1, f"{parser.prog}: {error}\n")

    print(f"MP3: {mp3}")
    print(f"Sidecar: {mp3.with_suffix('.md')}")


if __name__ == "__main__":
    main()
