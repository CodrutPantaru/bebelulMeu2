# -*- coding: utf-8 -*-
from __future__ import annotations

import json
import sys
from pathlib import Path
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "marketing" / "tiktok" / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"


def download(url: str, output: Path) -> None:
    request = Request(url, headers={"User-Agent": "bebelulmeu-marketing-audio/1.0"})
    with urlopen(request, timeout=60) as response:
        data = response.read()
    if len(data) < 25_000:
        raise RuntimeError(f"Downloaded file looks too small: {url}")
    output.write_bytes(data)


def main() -> None:
    if not MANIFEST_PATH.exists():
        raise FileNotFoundError(f"Audio manifest not found: {MANIFEST_PATH}")

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    downloaded = 0
    skipped = 0
    for track in manifest.get("tracks", []):
        output = AUDIO_DIR / track["file"]
        if output.exists() and output.stat().st_size > 25_000:
            skipped += 1
            continue
        print(f"Downloading {track['title']} -> {output.name}", flush=True)
        download(track["url"], output)
        downloaded += 1

    print(f"TikTok audio ready: {downloaded} downloaded, {skipped} already present.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Audio download failed: {exc}", file=sys.stderr)
        raise
