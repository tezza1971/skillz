#!/usr/bin/env python3
"""Offline checks for download_song.py.

The helper process gets a PATH that contains only stub `curl` and
`suno-downloader` binaries. Neither stub opens a socket. Passing
`--skip-rollback-assertion` still runs the other cases, then exits non-zero
because the rollback assertion did not run.
"""

import json
import os
import stat
import subprocess
import sys
import tempfile
from pathlib import Path


SCRIPT = Path(__file__).with_name("download_song.py").resolve()
CLIP_ID = "12345678-1234-5678-1234-567812345678"
SONG_URL = f"https://suno.com/song/{CLIP_ID}"
REQUIRED = (
    "host_rejection",
    "lyric_headings",
    "frontmatter_quoting",
    "filename_collision",
    "rollback",
    "success_paths",
)

CURL_STUB = r"""
import os, sys
from pathlib import Path
log = Path(os.environ["CURL_LOG"])
with log.open("a", encoding="utf-8") as handle:
    handle.write("\t".join(sys.argv[1:]) + "\n")
urls = [arg for arg in sys.argv[1:] if arg.startswith(("http://", "https://"))]
if len(urls) != 1:
    sys.stderr.write(f"curl stub expected one URL in {sys.argv[1:]}\n")
    raise SystemExit(97)
url = urls[0]
prefix = "https://studio-api.prod.suno.com/api/clip/"
if not url.startswith(prefix):
    sys.stderr.write(f"curl stub refused {url}\n")
    raise SystemExit(97)
sys.stdout.write(Path(os.environ["CLIP_JSON"]).read_text(encoding="utf-8"))
"""

DOWNLOADER_STUB = r"""
import os, sys
from pathlib import Path
if "-o" not in sys.argv:
    sys.stderr.write("suno-downloader stub missing -o\n")
    raise SystemExit(96)
out = Path(sys.argv[sys.argv.index("-o") + 1])
out.write_bytes(b"partial-mp3")
raise SystemExit(int(os.environ.get("STUB_DOWNLOADER_STATUS", "0")))
"""


def write_executable(path, body):
    path.write_text(f"#!{sys.executable}\n{body}", encoding="utf-8")
    path.chmod(path.stat().st_mode | stat.S_IEXEC)


def clip_payload(title, prompt="line", style="pop"):
    return {
        "id": CLIP_ID,
        "title": title,
        "display_name": "Artist",
        "handle": "artist",
        "created_at": "2026-01-01T00:00:00Z",
        "model_name": "chirp",
        "major_model_version": "v4",
        "metadata": {
            "tags": style,
            "duration": 12.5,
            "make_instrumental": False,
            "prompt": prompt,
        },
    }


def run_helper(directory, source, clip, downloader_status="0"):
    root = Path(tempfile.mkdtemp(prefix="suno-offline-"))
    bindir = root / "bin"
    bindir.mkdir()
    write_executable(bindir / "curl", CURL_STUB)
    write_executable(bindir / "suno-downloader", DOWNLOADER_STUB)
    clip_path = root / "clip.json"
    clip_path.write_text(json.dumps(clip), encoding="utf-8")
    curl_log = root / "curl.log"
    env = os.environ.copy()
    # The real suno-downloader, if installed, is not on this PATH.
    env["PATH"] = str(bindir)
    env["CLIP_JSON"] = str(clip_path)
    env["CURL_LOG"] = str(curl_log)
    env["STUB_DOWNLOADER_STATUS"] = str(downloader_status)
    proc = subprocess.run(
        [sys.executable, str(SCRIPT), source, "-o", str(directory)],
        env=env,
        text=True,
        capture_output=True,
        timeout=15,
        check=False,
    )
    proc.curl_log = curl_log.read_text(encoding="utf-8") if curl_log.exists() else ""
    return proc


def mark(completed, name):
    completed.add(name)
    print(f"passed {name}")


def test_host_rejection(completed):
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        proc = run_helper(
            directory,
            f"https://evil.example/song/{CLIP_ID}",
            clip_payload("Ignored"),
        )
        if proc.returncode == 0:
            raise AssertionError("bad host was accepted")
        if "Expected a Suno share URL" not in proc.stderr:
            raise AssertionError(proc.stderr or proc.stdout or "missing host rejection")
        if proc.curl_log.strip():
            raise AssertionError(f"bad host fetched a clip:\n{proc.curl_log}")
        if any(directory.iterdir()):
            raise AssertionError(f"bad host left files: {list(directory.iterdir())}")
    mark(completed, "host_rejection")


def test_lyric_headings(completed):
    prompt = "first line\n[Chorus]\nsecond line"
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        proc = run_helper(directory, SONG_URL, clip_payload("Section Song", prompt=prompt))
        if proc.returncode != 0:
            raise AssertionError(proc.stderr or proc.stdout)
        sidecar = directory / "Section Song.md"
        text = sidecar.read_text(encoding="utf-8")
    if "### Chorus" not in text:
        raise AssertionError(text)
    if "[Chorus]" in text:
        raise AssertionError("section marker was not rewritten")
    if "\nChorus\n" in f"\n{text}\n" and "### Chorus" not in text:
        raise AssertionError("source label was dropped")
    mark(completed, "lyric_headings")


def test_frontmatter_quoting(completed):
    title = 'Say "hi":\nthere'
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        proc = run_helper(directory, SONG_URL, clip_payload(title, style='room: "live"'))
        if proc.returncode != 0:
            raise AssertionError(proc.stderr or proc.stdout)
        sidecars = list(directory.glob("*.md"))
        if len(sidecars) != 1:
            raise AssertionError(f"expected one sidecar, found {sidecars}")
        text = sidecars[0].read_text(encoding="utf-8")
    quoted_title = f"title: {json.dumps(title, ensure_ascii=False)}"
    quoted_style = f"style: {json.dumps('room: \"live\"', ensure_ascii=False)}"
    if quoted_title not in text or quoted_style not in text:
        raise AssertionError(text)
    mark(completed, "frontmatter_quoting")


def test_filename_collision(completed):
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        (directory / "Taken Name.mp3").write_bytes(b"already")
        proc = run_helper(directory, SONG_URL, clip_payload("Taken Name"))
        if proc.returncode != 0:
            raise AssertionError(proc.stderr or proc.stdout)
        mp3 = (directory / "Taken Name (2).mp3").resolve()
        sidecar = (directory / "Taken Name (2).md").resolve()
        if not mp3.is_file() or not sidecar.is_file():
            raise AssertionError(f"missing collision pair: {list(directory.iterdir())}")
        if (directory / "Taken Name.md").exists():
            raise AssertionError("bare stem was reused while the MP3 existed")
        if str(mp3) not in proc.stdout or str(sidecar) not in proc.stdout:
            raise AssertionError(proc.stdout)

    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        (directory / "Taken Name.md").write_text("already\n", encoding="utf-8")
        proc = run_helper(directory, SONG_URL, clip_payload("Taken Name"))
        if proc.returncode != 0:
            raise AssertionError(proc.stderr or proc.stdout)
        if not (directory / "Taken Name (2).mp3").is_file():
            raise AssertionError("existing sidecar did not advance the stem")
        if not (directory / "Taken Name (2).md").is_file():
            raise AssertionError("existing sidecar did not advance the Markdown stem")
        if (directory / "Taken Name.mp3").exists():
            raise AssertionError("bare MP3 was written while the sidecar existed")
    mark(completed, "filename_collision")


def test_success_paths(completed):
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        proc = run_helper(directory, SONG_URL, clip_payload("Both Paths"))
        mp3 = (directory / "Both Paths.mp3").resolve()
        sidecar = (directory / "Both Paths.md").resolve()
        if proc.returncode != 0:
            raise AssertionError(proc.stderr or proc.stdout)
        if not mp3.is_file() or mp3.stat().st_size == 0:
            raise AssertionError("success did not leave an MP3")
        if not sidecar.is_file():
            raise AssertionError("success did not leave a sidecar")
        if str(mp3) not in proc.stdout or str(sidecar) not in proc.stdout:
            raise AssertionError(proc.stdout)
        if "studio-api.prod.suno.com" not in proc.curl_log:
            raise AssertionError("metadata was not read through the curl stub")
    mark(completed, "success_paths")


def test_rollback(completed, assert_result=True):
    with tempfile.TemporaryDirectory() as raw:
        directory = Path(raw)
        proc = run_helper(
            directory,
            SONG_URL,
            clip_payload("Rollback Song"),
            downloader_status="1",
        )
        if not assert_result:
            return
        mp3 = directory / "Rollback Song.mp3"
        sidecar = directory / "Rollback Song.md"
        if proc.returncode == 0:
            raise AssertionError("failing downloader was treated as success")
        if mp3.exists() or sidecar.exists() or any(directory.iterdir()):
            raise AssertionError(
                f"rollback left files: {[path.name for path in directory.iterdir()]}"
            )
    mark(completed, "rollback")


def main():
    args = sys.argv[1:]
    if args == ["--skip-rollback-assertion"]:
        skip_rollback = True
    elif args:
        print(
            "usage: test_download_song.py [--skip-rollback-assertion]",
            file=sys.stderr,
        )
        return 2
    else:
        skip_rollback = False

    completed = set()
    test_host_rejection(completed)
    test_lyric_headings(completed)
    test_frontmatter_quoting(completed)
    test_filename_collision(completed)
    test_success_paths(completed)
    test_rollback(completed, assert_result=not skip_rollback)

    missing = [name for name in REQUIRED if name not in completed]
    if missing:
        print("required assertions did not run: " + ", ".join(missing), file=sys.stderr)
        if "rollback" in missing:
            print("rollback assertion did not run", file=sys.stderr)
        return 1
    print("offline tests passed")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (AssertionError, OSError, subprocess.TimeoutExpired) as error:
        print(f"offline tests failed: {error}", file=sys.stderr)
        sys.exit(1)
