# -*- coding: utf-8 -*-
from __future__ import annotations

import argparse
import copy
import json
import math
import os
import random
import shutil
import subprocess
import time
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.request import Request, urlopen

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_WIDTH = 1080
DEFAULT_HEIGHT = 1920
DEFAULT_FPS = 24
DEFAULT_TRANSITION = 0.32
AUDIO_MANIFEST = ROOT / "marketing-assets" / "audio" / "manifest.json"
AUDIO_DOWNLOAD_MIN_BYTES = 25_000
FRESH_SCREENSHOT_TARGETS = {
    "overview": "01-overview",
    "feeding": "07-hranire",
    "formula": "08-formula",
    "sleep": "02-somn",
    "medicine": "03-medicamente",
    "treatments": "18-tratamente",
    "diapers": "04-stocuri",
    "temperature": "05-temperatura",
    "growth": "06-crestere",
    "feeding-quick": "09-hranire-rapida",
    "feeding-add": "10-hranire-adauga",
    "sleep-add": "11-somn-adauga",
    "diapers-quick": "12-scutece-rapid",
    "diapers-add": "13-scutece-adauga",
    "temperature-add": "14-temperatura-adauga",
    "medicine-add": "15-medicament-adauga",
    "formula-add": "16-lapte-praf-adauga",
    "growth-add": "17-crestere-adauga",
    "treatments-add": "19-tratamente-adauga",
    "dose-quick": "20-doza-rapida",
}

FONT_CANDIDATES = {
    "regular": [Path("C:/Windows/Fonts/segoeui.ttf"), Path("C:/Windows/Fonts/arial.ttf")],
    "semibold": [Path("C:/Windows/Fonts/seguisb.ttf"), Path("C:/Windows/Fonts/arialbd.ttf")],
    "bold": [Path("C:/Windows/Fonts/segoeuib.ttf"), Path("C:/Windows/Fonts/arialbd.ttf")],
}


def first_font(kind: str) -> Path:
    for path in FONT_CANDIDATES[kind]:
        if path.exists():
            return path
    return FONT_CANDIDATES["regular"][0]


def load_font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(first_font(kind)), size=size)


def hex_color(value: str, alpha: int = 255) -> tuple[int, int, int, int]:
    value = value.strip().lstrip("#")
    if len(value) == 3:
        value = "".join(ch * 2 for ch in value)
    if len(value) != 6:
        raise ValueError(f"Invalid color: {value}")
    return (int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), alpha)


def resolve_path(value: str | Path) -> Path:
    path = Path(value)
    return path if path.is_absolute() else ROOT / path


def config_lang(config: dict[str, Any]) -> str:
    if config.get("lang"):
        return str(config["lang"])
    settings = config.get("freshScreenshots")
    if isinstance(settings, dict) and settings.get("lang"):
        return str(settings["lang"])
    return "ro"


def config_output_root(config: dict[str, Any]) -> Path:
    return resolve_path(config.get("outputRoot", "marketing/tiktok"))


def load_audio_manifest_tracks(moods: list[str] | None = None) -> list[dict[str, Any]]:
    if not AUDIO_MANIFEST.exists():
        return []
    manifest = json.loads(AUDIO_MANIFEST.read_text(encoding="utf-8"))
    wanted = {mood.lower() for mood in moods or []}
    tracks: list[dict[str, Any]] = []
    for track in manifest.get("tracks", []):
        track_moods = {str(mood).lower() for mood in track.get("moods", [])}
        if wanted and not wanted.intersection(track_moods):
            continue
        item = copy.deepcopy(track)
        item["path"] = str(AUDIO_MANIFEST.parent / track["file"])
        item["source"] = manifest.get("source")
        item["license"] = manifest.get("license")
        item["licenseUrl"] = manifest.get("licenseUrl")
        tracks.append(item)
    return tracks


def audio_track_exists(track: dict[str, Any]) -> bool:
    if not track.get("path"):
        return False
    path = Path(str(track["path"]))
    return path.exists() and path.stat().st_size > AUDIO_DOWNLOAD_MIN_BYTES


def download_audio_track(track: dict[str, Any]) -> bool:
    if audio_track_exists(track) or not track.get("url") or not track.get("path"):
        return audio_track_exists(track)

    output = Path(str(track["path"]))
    output.parent.mkdir(parents=True, exist_ok=True)
    title = track.get("title") or output.name
    print(f"Downloading real background music: {title} -> {output.name}", flush=True)
    request = Request(str(track["url"]), headers={"User-Agent": "bebelulmeu-marketing-audio/1.0"})
    with urlopen(request, timeout=60) as response:
        data = response.read()
    if len(data) < AUDIO_DOWNLOAD_MIN_BYTES:
        raise RuntimeError(f"Downloaded audio looks too small: {track['url']}")
    output.write_bytes(data)
    return True


def ensure_audio_tracks(tracks: list[dict[str, Any]]) -> None:
    for track in tracks:
        download_audio_track(track)


def best_audio_tracks(tracks: list[dict[str, Any]], moods: list[str]) -> list[dict[str, Any]]:
    available = [track for track in tracks if audio_track_exists(track)]
    wanted = {mood.lower() for mood in moods}
    if not wanted:
        return available

    scored: list[tuple[int, dict[str, Any]]] = []
    for track in available:
        track_moods = {str(mood).lower() for mood in track.get("moods", [])}
        scored.append((len(wanted.intersection(track_moods)), track))
    best = max((score for score, _ in scored), default=0)
    return [track for score, track in scored if score == best]


def select_audio(config: dict[str, Any], rng: random.Random) -> None:
    audio = config.get("audio")
    if not isinstance(audio, dict) or not audio.get("enabled", False):
        return

    tracks: list[dict[str, Any]] = []
    moods = [str(mood) for mood in audio.get("moods", [])]
    if audio.get("tracksFromManifest", False):
        tracks.extend(load_audio_manifest_tracks(moods))
    for track in audio.get("tracks", []):
        item = copy.deepcopy(track)
        if item.get("path"):
            item["path"] = str(resolve_path(item["path"]))
        tracks.append(item)

    if audio.get("path"):
        selected = copy.deepcopy(audio)
        selected["path"] = str(resolve_path(audio["path"]))
    else:
        if audio.get("downloadMissing", True):
            ensure_audio_tracks(tracks)
        available = best_audio_tracks(tracks, moods)
        if not available:
            print("No marketing audio tracks found; exporting video without audio.", flush=True)
            audio["enabled"] = False
            return
        else:
            selected = copy.deepcopy(rng.choice(available))

    audio_path = Path(str(selected["path"]))
    if not audio_path.exists():
        print(f"Audio track missing: {audio_path}; exporting video without audio.", flush=True)
        audio["enabled"] = False
        return

    video_duration = sum(float(scene.get("duration", 2.5)) for scene in config.get("scenes", []))
    track_duration = float(selected.get("durationSeconds") or audio.get("durationSeconds") or 0)
    max_start = max(0.0, track_duration - video_duration - 1.0)
    start = 0.0
    if selected.get("randomStart", audio.get("randomStart", True)) and max_start > 0.5:
        start = round(rng.uniform(0.0, min(max_start, 45.0)), 2)

    selected_audio = {
        "id": selected.get("id"),
        "title": selected.get("title") or audio_path.stem,
        "artist": selected.get("artist"),
        "path": str(audio_path),
        "source": selected.get("source"),
        "license": selected.get("license"),
        "licenseUrl": selected.get("licenseUrl"),
        "volume": float(selected.get("volume", audio.get("volume", 0.16))),
        "start": start,
        "durationSeconds": track_duration or None,
    }
    config["_selectedAudio"] = selected_audio
    config["audio"] = {
        "enabled": True,
        "path": str(audio_path),
        "volume": selected_audio["volume"],
        "start": start,
    }


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def load_rgba(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def cover(img: Image.Image, size: tuple[int, int], y_bias: float = 0.5, zoom: float = 1.0) -> Image.Image:
    tw, th = size
    iw, ih = img.size
    scale = max(tw / iw, th / ih) * zoom
    nw = int(iw * scale)
    nh = int(ih * scale)
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    x = (nw - tw) // 2
    y = int((nh - th) * y_bias)
    return resized.crop((x, y, x + tw, y + th))


def contain(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    tw, th = size
    iw, ih = img.size
    scale = min(tw / iw, th / ih)
    nw = int(iw * scale)
    nh = int(ih * scale)
    return img.resize((nw, nh), Image.Resampling.LANCZOS)


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def rounded(img: Image.Image, radius: int) -> Image.Image:
    out = img.copy().convert("RGBA")
    out.putalpha(rounded_mask(out.size, radius))
    return out


def paste(base: Image.Image, img: Image.Image, xy: tuple[int, int]) -> None:
    base.alpha_composite(img, xy)


def add_shadow(
    base: Image.Image,
    box: tuple[int, int, int, int],
    radius: int,
    blur: int = 18,
    alpha: int = 55,
) -> None:
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.rounded_rectangle(box, radius=radius, fill=(0, 0, 0, alpha))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


@dataclass
class RenderContext:
    width: int
    height: int
    fps: int
    transition: float
    brand: dict[str, Any]
    colors: dict[str, tuple[int, int, int, int]]
    rng: random.Random
    seed: int

    def font(self, kind: str, size: int) -> ImageFont.FreeTypeFont:
        return load_font(kind, size)

    @property
    def ink(self) -> tuple[int, int, int, int]:
        return self.colors["ink"]

    @property
    def muted(self) -> tuple[int, int, int, int]:
        return self.colors["muted"]

    @property
    def accent(self) -> tuple[int, int, int, int]:
        return self.colors["accent"]


def default_colors(config: dict[str, Any]) -> dict[str, tuple[int, int, int, int]]:
    colors = config.get("colors", {})
    return {
        "ink": hex_color(colors.get("ink", "#142036")),
        "muted": hex_color(colors.get("muted", "#586882")),
        "accent": hex_color(colors.get("accent", "#0cadad")),
        "accent2": hex_color(colors.get("accent2", "#ee178b")),
        "blue": hex_color(colors.get("blue", "#2563eb")),
        "amber": hex_color(colors.get("amber", "#f59e0b")),
        "green": hex_color(colors.get("green", "#10b981")),
        "red": hex_color(colors.get("red", "#ef4444")),
    }


def fit_font(ctx: RenderContext, text: str, kind: str, max_width: int, start: int, minimum: int = 30) -> ImageFont.FreeTypeFont:
    canvas = Image.new("RGBA", (10, 10))
    draw = ImageDraw.Draw(canvas)
    for size in range(start, minimum - 1, -3):
        fnt = ctx.font(kind, size)
        box = draw.textbbox((0, 0), text, font=fnt)
        if box[2] - box[0] <= max_width:
            return fnt
    return ctx.font(kind, minimum)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        test = f"{current} {word}"
        if draw.textbbox((0, 0), test, font=fnt)[2] <= max_width:
            current = test
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def draw_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    anchor: str = "mm",
    stroke: int = 0,
) -> None:
    draw.text(
        xy,
        text,
        font=fnt,
        fill=fill,
        anchor=anchor,
        stroke_width=stroke,
        stroke_fill=(255, 255, 255, 220),
    )


def draw_multiline(
    draw: ImageDraw.ImageDraw,
    center: tuple[int, int],
    lines: list[str],
    fnt: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    gap: int = 12,
) -> None:
    metrics = [draw.textbbox((0, 0), line, font=fnt) for line in lines]
    heights = [box[3] - box[1] for box in metrics]
    total = sum(heights) + gap * (len(lines) - 1)
    y = center[1] - total // 2
    for line, height in zip(lines, heights):
        draw_text(draw, (center[0], y), line, fnt, fill, anchor="mt")
        y += height + gap


def soft_background(ctx: RenderContext, accent: tuple[int, int, int, int] | None = None, warm: bool = False) -> Image.Image:
    accent = accent or ctx.accent
    top = np.array([255, 255, 255, 255], dtype=np.float32)
    bottom_rgb = [255, 248, 251, 255] if warm else [241, 255, 252, 255]
    bottom = np.array(bottom_rgb, dtype=np.float32)
    y = np.linspace(0.0, 1.0, ctx.height, dtype=np.float32)[:, None]
    arr = (top * (1 - y) + bottom * y).astype(np.uint8)
    arr = np.repeat(arr[:, None, :], ctx.width, axis=1)
    bg = Image.fromarray(arr, "RGBA")

    layer = Image.new("RGBA", (ctx.width, ctx.height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    drift_x = ctx.rng.randint(-90, 90)
    drift_y = ctx.rng.randint(-70, 70)
    draw.ellipse((-220 + drift_x, 210 + drift_y, 520 + drift_x, 980 + drift_y), fill=accent[:3] + (34,))
    draw.ellipse((ctx.width - 420 - drift_y, 80 + drift_x, ctx.width + 240 - drift_y, 680 + drift_x), fill=ctx.colors["blue"][:3] + (24,))
    draw.ellipse((580 + drift_y, 1040 - drift_x, 1300 + drift_y, 1770 - drift_x), fill=ctx.colors["green"][:3] + (28,))
    for _ in range(ctx.rng.randint(5, 10)):
        x = ctx.rng.randint(40, ctx.width - 40)
        y = ctx.rng.randint(260, ctx.height - 220)
        r = ctx.rng.randint(9, 22)
        color = ctx.rng.choice([ctx.colors["accent"], ctx.colors["accent2"], ctx.colors["blue"], ctx.colors["green"], ctx.colors["amber"]])
        draw.ellipse((x - r, y - r, x + r, y + r), fill=color[:3] + (ctx.rng.randint(18, 48),))
    bg.alpha_composite(layer.filter(ImageFilter.GaussianBlur(36)))
    return bg


def brand_logo(ctx: RenderContext, size: int) -> Image.Image | None:
    path = ctx.brand.get("logo")
    if not path:
        return None
    resolved = resolve_path(path)
    if not resolved.exists():
        return None
    return contain(load_rgba(resolved), (size, size))


def draw_pill(
    base: Image.Image,
    center: tuple[int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int],
    text_fill: tuple[int, int, int, int],
    pad_x: int = 28,
    pad_y: int = 14,
) -> None:
    draw = ImageDraw.Draw(base)
    box = draw.textbbox((0, 0), text, font=fnt)
    w = box[2] - box[0] + pad_x * 2
    h = box[3] - box[1] + pad_y * 2
    x = center[0] - w // 2
    y = center[1] - h // 2
    add_shadow(base, (x, y, x + w, y + h), h // 2, 12, 35)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=fill, outline=outline, width=3)
    draw_text(draw, center, text, fnt, text_fill)


def draw_icon(draw: ImageDraw.ImageDraw, center: tuple[int, int], kind: str, color: tuple[int, int, int, int], scale: float = 1.0) -> None:
    x, y = center
    s = int(58 * scale)
    if kind == "bottle":
        draw.rounded_rectangle((x - s // 4, y - s // 2, x + s // 4, y + s // 2), radius=12, outline=color, width=8)
        draw.rectangle((x - s // 5, y - s // 2 - 16, x + s // 5, y - s // 2 + 5), fill=color)
        draw.line((x - 12, y - 8, x + 12, y - 8), fill=color, width=5)
        draw.line((x - 12, y + 10, x + 12, y + 10), fill=color, width=5)
    elif kind == "moon":
        draw.ellipse((x - s // 2, y - s // 2, x + s // 2, y + s // 2), fill=color)
        draw.ellipse((x - s // 8, y - s // 2 - 5, x + s // 2 + 18, y + s // 2 - 5), fill=(255, 255, 255, 255))
    elif kind == "diaper":
        draw.rounded_rectangle((x - s // 2, y - s // 3, x + s // 2, y + s // 3), radius=20, outline=color, width=8)
        draw.arc((x - s // 3, y - s // 3, x + s // 3, y + s // 2), 0, 180, fill=color, width=7)
    elif kind == "thermometer":
        draw.rounded_rectangle((x - 12, y - s // 2, x + 12, y + s // 4), radius=12, outline=color, width=8)
        draw.ellipse((x - 28, y + s // 8, x + 28, y + s // 2 + 24), fill=color)
    elif kind == "pills":
        draw.rounded_rectangle((x - s // 2, y - 16, x + 8, y + 16), radius=16, outline=color, width=8)
        draw.rounded_rectangle((x - 8, y + 8, x + s // 2, y + 40), radius=16, fill=color)
        draw.line((x, y + 10, x + 22, y + 32), fill=(255, 255, 255, 255), width=6)
    elif kind == "chart":
        draw.line((x - s // 2, y + s // 3, x + s // 2, y + s // 3), fill=color, width=7)
        draw.line((x - s // 2, y + s // 3, x - s // 2, y - s // 2), fill=color, width=7)
        pts = [(x - 32, y + 18), (x - 12, y - 8), (x + 10, y + 2), (x + 36, y - 38)]
        draw.line(pts, fill=color, width=8, joint="curve")
        for px, py in pts:
            draw.ellipse((px - 8, py - 8, px + 8, py + 8), fill=color)
    elif kind == "shield":
        pts = [(x, y - s // 2), (x + s // 2, y - s // 4), (x + s // 3, y + s // 2), (x, y + s // 2 + 20), (x - s // 3, y + s // 2), (x - s // 2, y - s // 4)]
        draw.polygon(pts, outline=color, fill=None)
        draw.line((x - 18, y, x - 2, y + 16, x + 28, y - 22), fill=color, width=9, joint="curve")
    else:
        draw.ellipse((x - s // 2, y - s // 2, x + s // 2, y + s // 2), fill=color)


def draw_generated_phone(ctx: RenderContext, base: Image.Image, box: tuple[int, int, int, int], variant: str = "routine") -> None:
    x1, y1, x2, y2 = box
    w, h = x2 - x1, y2 - y1
    add_shadow(base, (x1 - 4, y1 - 4, x2 + 4, y2 + 4), 58, 22, 70)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((x1, y1, x2, y2), radius=58, fill=(12, 22, 41, 255))
    screen = Image.new("RGBA", (w - 36, h - 36), (255, 250, 253, 255))
    sd = ImageDraw.Draw(screen)
    sd.rounded_rectangle((0, 0, screen.width, screen.height), radius=42, fill=(255, 250, 253, 255))
    logo = brand_logo(ctx, 92)
    if logo:
        paste(screen, logo, (34, 32))
    sd.text((150, 62), ctx.brand.get("name", "Promo"), font=ctx.font("bold", 28), fill=ctx.ink, anchor="lm")
    sd.rounded_rectangle((34, 165, screen.width - 34, 360), radius=28, fill=(255, 232, 244, 255), outline=(255, 190, 224, 255), width=3)
    child_name = ctx.rng.choice(["Maria", "Matei", "Sofia", "Luca", "Ana"])
    age = ctx.rng.choice(["6 luni", "8 luni", "10 luni", "1 an"])
    sd.text((64, 206), child_name, font=ctx.font("bold", 36), fill=ctx.ink)
    sd.text((64, 264), age, font=ctx.font("semibold", 28), fill=ctx.colors["accent2"])
    if variant == "growth":
        draw_chart(ctx, screen, (60, 465, screen.width - 60, screen.height - 180), title="Grafic creștere")
    else:
        cards = [
            ("bottle", "Hrană", ctx.rng.choice(["chiar acum", "acum 20 min", "la 08:30"]), ctx.colors["blue"]),
            ("diaper", "Scutec", ctx.rng.choice(["chiar acum", "acum 1h", "următorul"]), ctx.colors["green"]),
            ("moon", "Somn", ctx.rng.choice(["01:57:28", "12h 10m", "somn bun"]), ctx.colors["amber"]),
            ("pills", "Doză nouă", ctx.rng.choice(["7h 27m", "la 18:00", "mâine"]), ctx.colors["accent2"]),
        ]
        ctx.rng.shuffle(cards)
        y = 430
        for i, (icon, title, body, color) in enumerate(cards):
            cx = 64 + (i % 2) * ((screen.width - 128) // 2 + 24)
            cy = y + (i // 2) * 160
            cw = (screen.width - 152) // 2
            sd.rounded_rectangle((cx, cy, cx + cw, cy + 130), radius=24, fill=color[:3] + (22,), outline=color[:3] + (90,), width=3)
            draw_icon(sd, (cx + 52, cy + 48), icon, color, scale=0.55)
            sd.text((cx + cw // 2 + 15, cy + 46), title, font=ctx.font("bold", 26), fill=color, anchor="mm")
            sd.text((cx + cw // 2 + 15, cy + 88), body, font=ctx.font("semibold", 24), fill=ctx.ink, anchor="mm")
        y2 = screen.height - 355
        sd.rounded_rectangle((42, y2, screen.width - 42, y2 + 95), radius=24, fill=(238, 242, 255, 255), outline=(199, 210, 254, 255), width=3)
        sd.text((86, y2 + 47), "Articole și resurse", font=ctx.font("bold", 28), fill=ctx.colors["blue"], anchor="lm")
        sd.rounded_rectangle((42, y2 + 130, screen.width - 42, y2 + 225), radius=24, fill=(240, 253, 250, 255), outline=(167, 243, 208, 255), width=3)
        sd.text((86, y2 + 177), "Instrumente rapide", font=ctx.font("bold", 28), fill=ctx.colors["green"], anchor="lm")
    paste(base, rounded(screen, 42), (x1 + 18, y1 + 18))


def draw_chart(ctx: RenderContext, base: Image.Image, box: tuple[int, int, int, int], title: str) -> None:
    draw = ImageDraw.Draw(base)
    x1, y1, x2, y2 = box
    draw.rounded_rectangle((x1, y1, x2, y2), radius=30, fill=(255, 255, 255, 245), outline=(224, 231, 244, 255), width=3)
    draw.text((x1 + 35, y1 + 45), title, font=ctx.font("bold", 38), fill=ctx.ink, anchor="lm")
    gx1, gy1, gx2, gy2 = x1 + 70, y1 + 140, x2 - 60, y2 - 100
    for i in range(6):
        y = gy1 + i * (gy2 - gy1) // 5
        draw.line((gx1, y, gx2, y), fill=(226, 232, 240, 255), width=2)
    for i in range(6):
        x = gx1 + i * (gx2 - gx1) // 5
        draw.line((x, gy1, x, gy2), fill=(235, 240, 247, 255), width=2)
    p50 = [(gx1, gy2 - 12), (gx1 + 120, gy2 - 95), (gx1 + 245, gy2 - 145), (gx1 + 380, gy2 - 195), (gx2, gy1 + 58)]
    p97 = [(px, py - 52) for px, py in p50]
    p3 = [(px, py + 44) for px, py in p50]
    draw.line(p97, fill=(248, 113, 113, 255), width=5)
    draw.line(p50, fill=(148, 163, 184, 255), width=5)
    draw.line(p3, fill=(96, 165, 250, 255), width=5)
    measured = [(px, py + ctx.rng.randint(-12, 12)) for px, py in p50[:4]]
    draw.line(measured, fill=ctx.colors["blue"], width=10, joint="curve")
    for px, py in measured:
        draw.ellipse((px - 16, py - 16, px + 16, py + 16), fill=ctx.colors["blue"])
        draw.ellipse((px - 7, py - 7, px + 7, py + 7), fill=(255, 255, 255, 255))
    draw.text((gx1, y2 - 48), "P97", font=ctx.font("semibold", 24), fill=(248, 113, 113, 255), anchor="lm")
    draw.text((gx1 + 100, y2 - 48), "P50", font=ctx.font("semibold", 24), fill=(100, 116, 139, 255), anchor="lm")
    draw.text((gx1 + 200, y2 - 48), "P3", font=ctx.font("semibold", 24), fill=(96, 165, 250, 255), anchor="lm")
    draw.text((gx1 + 300, y2 - 48), "date copil", font=ctx.font("semibold", 24), fill=ctx.colors["blue"], anchor="lm")


def render_phone_image(
    ctx: RenderContext,
    base: Image.Image,
    source: Image.Image,
    box: tuple[int, int, int, int],
    crop_y: float,
    radius: int = 52,
    rotation: float = 0.0,
    fit_mode: str = "cover",
) -> None:
    if abs(rotation) > 0.01:
        layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
        render_phone_image(ctx, layer, source, box, crop_y, radius, 0.0, fit_mode)
        cx = (box[0] + box[2]) // 2
        cy = (box[1] + box[3]) // 2
        rotated = layer.rotate(
            rotation,
            resample=Image.Resampling.BICUBIC,
            center=(cx, cy),
            fillcolor=(0, 0, 0, 0),
        )
        base.alpha_composite(rotated)
        return

    x1, y1, x2, y2 = box
    w, h = x2 - x1, y2 - y1
    add_shadow(base, (x1 - 4, y1 - 4, x2 + 4, y2 + 4), radius, 22, 75)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((x1, y1, x2, y2), radius=radius, fill=(12, 22, 41, 255))
    draw.rounded_rectangle((x1 + 12, y1 + 12, x2 - 12, y2 - 12), radius=radius - 15, fill=(255, 255, 255, 255))
    content_size = (w - 34, h - 34)
    if fit_mode == "contain":
        shot = Image.new("RGBA", content_size, (255, 255, 255, 255))
        contained = contain(source, content_size)
        paste(shot, contained, ((content_size[0] - contained.width) // 2, (content_size[1] - contained.height) // 2))
    else:
        shot = cover(source, content_size, y_bias=crop_y, zoom=1.0)
    paste(base, rounded(shot, radius - 18), (x1 + 17, y1 + 17))


def render_phone_frame(
    ctx: RenderContext,
    base: Image.Image,
    image_path: Path,
    box: tuple[int, int, int, int],
    crop_y: float,
    radius: int = 52,
    rotation: float = 0.0,
) -> None:
    render_phone_image(ctx, base, load_rgba(image_path), box, crop_y, radius, rotation)


def scene_title(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    bg = soft_background(ctx, ctx.colors.get(scene.get("accent", "accent"), ctx.accent), warm=True)
    draw = ImageDraw.Draw(bg)
    layout = scene.get("layout", "center")
    logo = brand_logo(ctx, int(scene.get("logoSize", 250)))

    if layout == "question":
        if logo:
            paste(bg, logo, (70, int(scene.get("logoY", 92))))
        url = scene.get("url") or ctx.brand.get("url")
        if url:
            draw_pill(bg, (ctx.width - 230, 155), url, ctx.font("bold", 34), ctx.ink, ctx.ink, (255, 255, 255, 255), pad_x=28, pad_y=12)
        accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
        draw.text((ctx.width - 170, 385), "?", font=ctx.font("bold", 320), fill=accent[:3] + (42,), anchor="mm")
        add_shadow(bg, (72, 345, ctx.width - 72, 850), 42, 18, 46)
        draw.rounded_rectangle((72, 345, ctx.width - 72, 850), radius=42, fill=(255, 255, 255, 246), outline=accent[:3] + (130,), width=4)
        headline = scene.get("headline", [])
        if isinstance(headline, str):
            headline = wrap_text(draw, headline, ctx.font("bold", int(scene.get("headlineSize", 70))), ctx.width - 220)
        draw_multiline(draw, (ctx.width // 2, 575), headline, ctx.font("bold", int(scene.get("headlineSize", 70))), ctx.ink, gap=14)
        sub = scene.get("subheadline")
        if sub:
            sub_lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("semibold", int(scene.get("subheadlineSize", 42))), ctx.width - 180)
            draw_multiline(draw, (ctx.width // 2, 1005), sub_lines, ctx.font("semibold", int(scene.get("subheadlineSize", 42))), ctx.muted, gap=8)
        for i, badge in enumerate(scene.get("badges", [])[:3]):
            y = 1245 + i * 125
            color = [ctx.colors["accent2"], ctx.colors["accent"], ctx.colors["blue"]][i % 3]
            draw_pill(bg, (ctx.width // 2, y), badge, ctx.font("semibold", 42), (255, 255, 255, 245), color[:3] + (120,), color, pad_x=32, pad_y=15)
        return bg

    if layout == "app-preview":
        if logo:
            paste(bg, logo, (74, 92))
        draw_text(draw, (210, 154), ctx.brand.get("name", "Promo"), ctx.font("bold", 38), ctx.ink, anchor="lm")
        headline = scene.get("headline", [])
        if isinstance(headline, str):
            headline = wrap_text(draw, headline, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.width - 150)
        draw_multiline(draw, (ctx.width // 2, 335), headline, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.ink, gap=12)
        shots = scene.get("screenshots", [])
        if shots:
            shot = shots[0]
            render_phone_frame(
                ctx,
                bg,
                resolve_path(shot["path"]),
                tuple(shot.get("box", [265, 545, 815, 1385])),
                float(shot.get("cropY", 0.25)),
                int(shot.get("radius", 52)),
                float(shot.get("rotation", -2.4)),
            )
        else:
            draw_generated_phone(ctx, bg, tuple(scene.get("phoneBox", [245, 525, 835, 1395])), scene.get("variant", "routine"))
        sub = scene.get("subheadline")
        if sub:
            sub_lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("semibold", int(scene.get("subheadlineSize", 40))), ctx.width - 170)
            draw_multiline(draw, (ctx.width // 2, 1510), sub_lines, ctx.font("semibold", int(scene.get("subheadlineSize", 40))), ctx.muted, gap=8)
        for i, badge in enumerate(scene.get("badges", [])[:3]):
            x = 190 + i * 350
            color = [ctx.colors["accent2"], ctx.colors["blue"], ctx.colors["green"]][i % 3]
            draw_pill(bg, (x, 1690), badge, ctx.font("semibold", 32), (255, 255, 255, 245), color[:3] + (120,), color, pad_x=22, pad_y=12)
        return bg

    if layout == "checklist":
        if logo:
            paste(bg, logo, ((ctx.width - logo.width) // 2, 92))
        headline = scene.get("headline", [])
        if isinstance(headline, str):
            headline = wrap_text(draw, headline, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.width - 150)
        draw_multiline(draw, (ctx.width // 2, 390), headline, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.ink, gap=12)
        sub = scene.get("subheadline")
        if sub:
            sub_lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("semibold", int(scene.get("subheadlineSize", 38))), ctx.width - 170)
            draw_multiline(draw, (ctx.width // 2, 575), sub_lines, ctx.font("semibold", int(scene.get("subheadlineSize", 38))), ctx.muted, gap=8)
        cards = [{"title": badge, "body": scene.get("checkBody", "ramane notat"), "icon": "shield", "color": color} for badge, color in zip(scene.get("badges", [])[:4], ["accent2", "blue", "green", "amber"])]
        for i, item in enumerate(cards):
            color = ctx.colors.get(item["color"], ctx.accent)
            feature_card(ctx, bg, 115, 770 + i * 205, item["title"], item["body"], item["icon"], color)
        url = scene.get("url") or ctx.brand.get("url")
        if url:
            draw_pill(bg, (ctx.width // 2, 1695), url, ctx.font("bold", 44), ctx.ink, ctx.ink, (255, 255, 255, 255), pad_x=36, pad_y=16)
        return bg

    if layout == "diary":
        if logo:
            paste(bg, logo, (80, 95))
        accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
        draw_pill(bg, (ctx.width - 210, 150), "azi", ctx.font("bold", 42), accent, accent, (255, 255, 255, 255), pad_x=34, pad_y=14)
        headline = scene.get("headline", [])
        if isinstance(headline, str):
            headline = wrap_text(draw, headline, ctx.font("bold", int(scene.get("headlineSize", 74))), ctx.width - 150)
        draw_multiline(draw, (ctx.width // 2, 395), headline, ctx.font("bold", int(scene.get("headlineSize", 74))), ctx.ink, gap=12)
        entries = scene.get("badges", [])[:3] or ["dimineata", "dupa-amiaza", "seara"]
        x = 160
        y0 = 740
        for i, entry in enumerate(entries):
            y = y0 + i * 220
            color = [ctx.colors["blue"], ctx.colors["green"], ctx.colors["accent2"]][i % 3]
            if i < len(entries) - 1:
                draw.line((x, y + 64, x, y + 205), fill=color[:3] + (90,), width=7)
            draw.ellipse((x - 36, y - 36, x + 36, y + 36), fill=color[:3] + (38,), outline=color, width=5)
            draw_text(draw, (x + 105, y - 3), entry, ctx.font("bold", 44), ctx.ink, anchor="lm")
        sub = scene.get("subheadline")
        if sub:
            sub_lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("semibold", int(scene.get("subheadlineSize", 40))), ctx.width - 170)
            draw_multiline(draw, (ctx.width // 2, 1495), sub_lines, ctx.font("semibold", int(scene.get("subheadlineSize", 40))), ctx.muted, gap=8)
        url = scene.get("url") or ctx.brand.get("url")
        if url:
            draw_pill(bg, (ctx.width // 2, 1695), url, ctx.font("bold", 44), ctx.ink, ctx.ink, (255, 255, 255, 255), pad_x=36, pad_y=16)
        return bg

    if logo:
        paste(bg, logo, ((ctx.width - logo.width) // 2, int(scene.get("logoY", 160))))
    headline = scene.get("headline", [])
    if isinstance(headline, str):
        headline = wrap_text(draw, headline, ctx.font("bold", 78), ctx.width - 150)
    draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 600))), headline, ctx.font("bold", int(scene.get("headlineSize", 78))), ctx.ink, gap=16)
    sub = scene.get("subheadline")
    if sub:
        sub_lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("semibold", 48), ctx.width - 170)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 850))), sub_lines, ctx.font("semibold", int(scene.get("subheadlineSize", 48))), ctx.muted, gap=10)
    badges = scene.get("badges", [])
    for i, badge in enumerate(badges):
        x = ctx.width // 2 + int(math.sin(i * 2.1) * 260)
        y = int(scene.get("badgesY", 1120)) + i * 105
        color = [ctx.colors["accent2"], ctx.colors["accent"], ctx.colors["blue"], ctx.colors["green"]][i % 4]
        draw_pill(bg, (x, y), badge, ctx.font("semibold", 42), (255, 255, 255, 245), color[:3] + (120,), color)
    url = scene.get("url") or ctx.brand.get("url")
    if url:
        draw_pill(bg, (ctx.width // 2, int(scene.get("urlY", 1625))), url, ctx.font("bold", 46), ctx.ink, ctx.ink, (255, 255, 255, 255), pad_x=38, pad_y=16)
    return bg


def scene_screenshot(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
    bg = soft_background(ctx, accent, warm=scene.get("warm", False))
    draw = ImageDraw.Draw(bg)
    headline = scene.get("headline", "")
    if headline:
        lines = headline if isinstance(headline, list) else wrap_text(draw, headline, ctx.font("bold", 70), ctx.width - 130)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 170))), lines, ctx.font("bold", int(scene.get("headlineSize", 70))), ctx.ink, gap=10)
    sub = scene.get("subheadline")
    if sub:
        lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("regular", 40), ctx.width - 160)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 285))), lines, ctx.font("regular", int(scene.get("subheadlineSize", 40))), ctx.muted, gap=8)

    shots = scene.get("screenshots", [])
    if not shots:
        draw_generated_phone(ctx, bg, tuple(scene.get("box", [170, 380, 910, 1660])), scene.get("variant", "routine"))
    elif len(shots) == 1:
        shot = shots[0]
        render_phone_frame(
            ctx,
            bg,
            resolve_path(shot["path"]),
            tuple(shot.get("box", scene.get("box", [160, 360, 920, 1680]))),
            float(shot.get("cropY", 0.28)),
            int(shot.get("radius", 56)),
            float(shot.get("rotation", scene.get("rotation", 0.0))),
        )
    else:
        default_boxes = [[70, 430, 520, 1490], [560, 430, 1010, 1490]]
        for i, shot in enumerate(shots[:2]):
            render_phone_frame(
                ctx,
                bg,
                resolve_path(shot["path"]),
                tuple(shot.get("box", default_boxes[i])),
                float(shot.get("cropY", 0.3)),
                int(shot.get("radius", 44)),
                float(shot.get("rotation", 0.0)),
            )

    footer = scene.get("footer")
    if footer:
        draw_pill(bg, (ctx.width // 2, int(scene.get("footerY", 1710))), footer, ctx.font("semibold", 40), (255, 255, 255, 245), accent[:3] + (110,), accent)
    return bg


def is_dynamic_scene(scene: dict[str, Any]) -> bool:
    return scene.get("type") in {"live-demo", "playwright-demo"}


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def clamp(value: float, lower: float = 0.0, upper: float = 1.0) -> float:
    return max(lower, min(upper, value))


def interval_progress(value: float, start: float, end: float) -> float:
    if end <= start:
        return 1.0 if value >= end else 0.0
    return clamp((value - start) / (end - start))


def fade_window(value: float, start: float, end: float, fade: float = 0.08) -> float:
    if value < start or value > end:
        return 0.0
    return min(interval_progress(value, start, start + fade), 1.0 - interval_progress(value, end - fade, end))


def resolve_demo_point(box: tuple[int, int, int, int], point: list[float] | tuple[float, float] | None) -> tuple[int, int]:
    x1, y1, x2, y2 = box
    if not point:
        return ((x1 + x2) // 2, (y1 + y2) // 2)
    px, py = float(point[0]), float(point[1])
    if 0.0 <= px <= 1.0 and 0.0 <= py <= 1.0:
        return (int(lerp(x1, x2, px)), int(lerp(y1, y2, py)))
    return (int(px), int(py))


def demo_action_weight(action: dict[str, Any]) -> float:
    if action.get("weight") is not None:
        return max(0.1, float(action["weight"]))
    kind = action.get("kind", "tap")
    return {
        "tap": 0.95,
        "form": 1.25,
        "scroll": 1.1,
        "wait": 0.85,
        "pause": 0.85,
    }.get(kind, 1.0)


def demo_action_spans(actions: list[dict[str, Any]]) -> list[tuple[float, float]]:
    if not actions:
        return [(0.0, 1.0)]
    weights = [demo_action_weight(action) for action in actions]
    total = max(0.1, sum(weights))
    spans: list[tuple[float, float]] = []
    cursor = 0.0
    for weight in weights:
        next_cursor = cursor + weight / total
        spans.append((cursor, min(1.0, next_cursor)))
        cursor = next_cursor
    if spans:
        spans[-1] = (spans[-1][0], 1.0)
    return spans


def render_live_demo_base(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
    bg = soft_background(ctx, accent, warm=scene.get("warm", False))
    draw = ImageDraw.Draw(bg)

    logo = brand_logo(ctx, int(scene.get("logoSize", 84)))
    if logo:
        paste(bg, logo, (72, int(scene.get("logoY", 78))))
    brand = scene.get("brandLabel", ctx.brand.get("name"))
    if brand:
        draw_text(draw, (180, int(scene.get("brandY", 132))), brand, ctx.font("bold", int(scene.get("brandSize", 34))), ctx.ink, anchor="lm")

    headline = scene.get("headline", "")
    if headline:
        lines = headline if isinstance(headline, list) else wrap_text(draw, headline, ctx.font("bold", int(scene.get("headlineSize", 62))), ctx.width - 150)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 205))), lines, ctx.font("bold", int(scene.get("headlineSize", 62))), ctx.ink, gap=10)
    sub = scene.get("subheadline")
    if sub:
        lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("regular", int(scene.get("subheadlineSize", 36))), ctx.width - 170)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 310))), lines, ctx.font("regular", int(scene.get("subheadlineSize", 36))), ctx.muted, gap=8)
    return bg


def prepare_live_demo_cache(ctx: RenderContext, scene: dict[str, Any]) -> dict[str, Any]:
    shots = []
    for shot in scene.get("screenshots", []):
        shots.append(load_rgba(resolve_path(shot["path"])))
    return {
        "base": render_live_demo_base(ctx, scene),
        "shots": shots,
        "actionSpans": demo_action_spans(scene.get("actions", [])),
    }


def load_video_frames(path: Path, target_frames: int | None = None) -> list[Image.Image]:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError(f"Could not open video recording: {path}")

    frames: list[Image.Image] = []
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    if target_frames and total_frames > target_frames:
        positions = np.linspace(0, max(0, total_frames - 1), target_frames)
        for position in positions:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(position))
            ok, frame = cap.read()
            if not ok:
                continue
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            frames.append(Image.fromarray(rgb).convert("RGBA"))
    else:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            frames.append(Image.fromarray(rgb).convert("RGBA"))
    cap.release()
    if not frames:
        raise RuntimeError(f"Video recording has no readable frames: {path}")
    return frames


def video_duration_seconds(path: Path) -> float:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError(f"Could not open video recording: {path}")
    fps = float(cap.get(cv2.CAP_PROP_FPS) or DEFAULT_FPS)
    frame_count = float(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    cap.release()
    if fps <= 0 or frame_count <= 0:
        raise RuntimeError(f"Could not read video duration: {path}")
    return frame_count / fps


def prepare_playwright_demo_cache(ctx: RenderContext, scene: dict[str, Any]) -> dict[str, Any]:
    duration = max(0.1, float(scene.get("duration", 4.5)))
    target_frames = max(1, int(duration * ctx.fps) + 1)
    return {
        "base": render_live_demo_base(ctx, scene),
        "frames": load_video_frames(resolve_path(scene["path"]), target_frames=target_frames),
    }


def prepare_scene_cache(ctx: RenderContext, scene: dict[str, Any]) -> dict[str, Any] | None:
    if scene.get("type") == "live-demo":
        return prepare_live_demo_cache(ctx, scene)
    if scene.get("type") == "playwright-demo":
        return prepare_playwright_demo_cache(ctx, scene)
    return None


def draw_touch_indicator(
    base: Image.Image,
    center: tuple[int, int],
    accent: tuple[int, int, int, int],
    progress: float,
    active: bool,
    opacity: float = 1.0,
    pressed: bool = False,
) -> None:
    opacity = clamp(opacity)
    if opacity <= 0.0:
        return
    x, y = center
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    if active:
        pulse = ease(progress)
        radius = int(36 + 54 * pulse)
        alpha = int(120 * (1.0 - pulse) * opacity)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=accent[:3] + (alpha,), width=8)

    outer = 28 if pressed else 32
    inner = 11 if pressed else 12
    draw.ellipse(
        (x - outer, y - outer, x + outer, y + outer),
        fill=(255, 255, 255, int(235 * opacity)),
        outline=accent[:3] + (int(205 * opacity),),
        width=5,
    )
    draw.ellipse((x - inner, y - inner, x + inner, y + inner), fill=accent[:3] + (int(215 * opacity),))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.2)))


def draw_action_bar(
    ctx: RenderContext,
    base: Image.Image,
    scene: dict[str, Any],
    action: dict[str, Any],
    action_index: int,
    action_count: int,
    local_t: float,
) -> None:
    accent = ctx.colors.get(action.get("color", scene.get("accent", "accent")), ctx.accent)
    draw = ImageDraw.Draw(base)
    style = str(scene.get("actionBarStyle", "subtitle"))
    if style == "hidden":
        return
    box = tuple(scene.get("actionBox", [102, 1642, 978, 1808]))
    x1, y1, x2, y2 = box

    if style == "subtitle":
        sx1 = int(scene.get("subtitleBoxX1", x1 + 20))
        sy1 = int(scene.get("subtitleBoxY1", y1 + 24))
        sx2 = int(scene.get("subtitleBoxX2", x2 - 20))
        sy2 = int(scene.get("subtitleBoxY2", min(y2, y1 + 130)))
        add_shadow(base, (sx1, sy1, sx2, sy2), 22, 11, 26)
        draw.rounded_rectangle((sx1, sy1, sx2, sy2), radius=28, fill=(255, 255, 255, 240), outline=accent[:3] + (72,), width=3)

        label = str(action.get("label", "Actiune in aplicatie"))
        step_label = str(action.get("stepLabel") or f"{action_index + 1}/{action_count}")
        tag_w = 88
        draw.rounded_rectangle((sx1 + 26, sy1 + 26, sx1 + 26 + tag_w, sy1 + 74), radius=18, fill=accent[:3] + (32,), outline=accent[:3] + (110,), width=2)
        tag_font = fit_font(ctx, step_label, "bold", tag_w - 16, 24, 18)
        draw_text(draw, (sx1 + 26 + tag_w // 2, sy1 + 50), step_label, tag_font, accent)

        label_font = fit_font(ctx, label, "semibold", sx2 - sx1 - tag_w - 92, int(scene.get("actionLabelSize", 34)), 24)
        draw_text(draw, (sx1 + tag_w + 48, sy1 + 52), label, label_font, ctx.ink, anchor="lm")
        return

    add_shadow(base, (x1, y1, x2, y2), 34, 18, 42)
    draw.rounded_rectangle((x1, y1, x2, y2), radius=34, fill=(255, 255, 255, 248), outline=accent[:3] + (100,), width=4)

    label = str(action.get("label", "Actiune in aplicatie"))
    label_font = fit_font(ctx, label, "bold", x2 - x1 - 170, int(scene.get("actionLabelSize", 39)), 26)
    draw_text(draw, (x1 + 42, y1 + 56), label, label_font, ctx.ink, anchor="lm")

    step_label = str(action.get("stepLabel") or f"Pas {action_index + 1}/{action_count}")
    tag_font = fit_font(ctx, step_label, "bold", 118, 24, 18)
    draw.rounded_rectangle((x2 - 140, y1 + 28, x2 - 38, y1 + 76), radius=18, fill=accent[:3] + (32,), outline=accent[:3] + (120,), width=2)
    draw_text(draw, (x2 - 89, y1 + 52), step_label, tag_font, accent)

    bar_x1, bar_y1, bar_x2, bar_y2 = x1 + 42, y2 - 47, x2 - 42, y2 - 29
    draw.rounded_rectangle((bar_x1, bar_y1, bar_x2, bar_y2), radius=9, fill=(226, 232, 240, 255))
    fill_w = int((bar_x2 - bar_x1) * max(0.0, min(1.0, local_t)))
    draw.rounded_rectangle((bar_x1, bar_y1, bar_x1 + fill_w, bar_y2), radius=9, fill=accent)

    dot_y = y2 - 76
    for index in range(action_count):
        cx = x1 + 44 + index * 34
        fill = accent if index <= action_index else (203, 213, 225, 255)
        draw.ellipse((cx - 7, dot_y - 7, cx + 7, dot_y + 7), fill=fill)


def scene_live_demo_frame(
    ctx: RenderContext,
    scene: dict[str, Any],
    local_t: float,
    cache: dict[str, Any] | None = None,
) -> Image.Image:
    local_t = max(0.0, min(1.0, local_t))
    cache = cache or prepare_live_demo_cache(ctx, scene)
    bg = cache["base"].copy()
    draw = ImageDraw.Draw(bg)
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)

    phone_box = tuple(scene.get("box", [140, 365, 940, 1612]))
    content_box = (phone_box[0] + 17, phone_box[1] + 17, phone_box[2] - 17, phone_box[3] - 17)
    shots = cache.get("shots", [])
    shot_specs = scene.get("screenshots", [])
    actions = scene.get("actions", []) or [{"label": scene.get("footer", "Demo in aplicatie"), "kind": "tap", "point": [0.72, 0.58]}]
    action_count = max(1, len(actions))
    action_spans = cache.get("actionSpans")
    if not action_spans or len(action_spans) != action_count:
        action_spans = demo_action_spans(actions)
    action_index = action_count - 1
    for index, (start, end) in enumerate(action_spans):
        if start <= local_t < end or index == action_count - 1:
            action_index = index
            break
    action = actions[action_index]
    action_start, action_end = action_spans[action_index]
    action_progress = interval_progress(local_t, action_start, action_end)
    kind = action.get("kind", "tap")

    screen_index = int(action.get("screen", min(action_index, max(0, len(shots) - 1))))
    default_switch = 0.72 if kind == "tap" else 1.0
    switch_at = float(action.get("switchAt", default_switch))
    if action_progress >= switch_at:
        screen_index = int(action.get("resultScreen", min(screen_index + 1, max(0, len(shots) - 1))))
    screen_index = max(0, min(screen_index, max(0, len(shots) - 1)))

    if shots:
        shot = shot_specs[screen_index] if screen_index < len(shot_specs) else {}
        crop_y = float(shot.get("cropY", 0.26))
        if kind == "scroll":
            scroll_start = float(action.get("pressStart", 0.18))
            scroll_end = float(action.get("pressEnd", 0.78))
            scroll_t = ease(interval_progress(action_progress, scroll_start, scroll_end))
            crop_y += float(action.get("scroll", 0.08)) * scroll_t
            crop_y = clamp(crop_y, 0.05, 0.92)
        render_phone_image(
            ctx,
            bg,
            shots[screen_index],
            phone_box,
            crop_y,
            int(scene.get("radius", shot.get("radius", 58))),
            float(scene.get("rotation", 0.0)),
        )
    else:
        draw_generated_phone(ctx, bg, phone_box, scene.get("variant", "routine"))

    target = resolve_demo_point(content_box, action.get("point"))
    pos = target
    if kind == "scroll":
        press_start = float(action.get("pressStart", 0.18))
        press_end = float(action.get("pressEnd", 0.78))
        scroll_amount = float(action.get("scroll", 0.08))
        if scroll_amount >= 0:
            start = (target[0], target[1] + 92)
            end = (target[0], target[1] - 92)
        else:
            start = (target[0], target[1] - 92)
            end = (target[0], target[1] + 92)
        drag_t = ease(interval_progress(action_progress, press_start, press_end))
        pos = (int(lerp(start[0], end[0], drag_t)), int(lerp(start[1], end[1], drag_t)))
        opacity = fade_window(action_progress, press_start, press_end, 0.1)
        if opacity > 0:
            draw.line((start[0], start[1], end[0], end[1]), fill=accent[:3] + (int(125 * opacity),), width=8)
            draw_touch_indicator(bg, pos, accent, drag_t, False, opacity=opacity, pressed=True)
    elif action.get("showMovePointer", False):
        previous_point = actions[action_index - 1].get("point") if action_index > 0 else scene.get("startPoint", [0.86, 0.86])
        start = resolve_demo_point(content_box, action.get("from") or previous_point)
        move_progress = ease(interval_progress(action_progress, 0.08, 0.48))
        pos = (int(lerp(start[0], target[0], move_progress)), int(lerp(start[1], target[1], move_progress)))

    show_pointer = bool(action.get("showPointer", kind not in {"wait", "pause", "form"}))
    if show_pointer and kind != "scroll":
        press_start = float(action.get("pressStart", 0.46))
        press_end = float(action.get("pressEnd", 0.78))
        opacity = fade_window(action_progress, press_start, press_end, 0.08)
        pulse_progress = interval_progress(action_progress, press_start, press_end)
        pressed = press_start + 0.06 <= action_progress <= min(press_end, press_start + 0.2)
        draw_touch_indicator(bg, pos, accent, pulse_progress, opacity > 0, opacity=opacity, pressed=pressed)
    draw_action_bar(ctx, bg, scene, action, action_index, action_count, local_t)

    footer = scene.get("footer")
    if footer:
        draw_pill(bg, (ctx.width // 2, int(scene.get("footerY", 1848))), footer, ctx.font("semibold", int(scene.get("footerSize", 34))), (255, 255, 255, 245), accent[:3] + (110,), accent, pad_x=28, pad_y=12)
    return bg


def scene_playwright_demo_frame(
    ctx: RenderContext,
    scene: dict[str, Any],
    local_t: float,
    cache: dict[str, Any] | None = None,
) -> Image.Image:
    local_t = clamp(local_t)
    cache = cache or prepare_playwright_demo_cache(ctx, scene)
    bg = cache["base"].copy()
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)

    frames = cache.get("frames", [])
    if frames:
        frame_index = min(len(frames) - 1, int(local_t * len(frames)))
        frame = frames[frame_index]
        render_phone_image(
            ctx,
            bg,
            frame,
            tuple(scene.get("box", [244, 365, 836, 1612])),
            float(scene.get("cropY", 0.5)),
            int(scene.get("radius", 58)),
            float(scene.get("rotation", 0.0)),
            str(scene.get("fitMode", "contain")),
        )
    else:
        draw_generated_phone(ctx, bg, tuple(scene.get("box", [244, 365, 836, 1612])), scene.get("variant", "routine"))

    footer = scene.get("footer")
    if footer:
        draw_pill(bg, (ctx.width // 2, int(scene.get("footerY", 1848))), footer, ctx.font("semibold", int(scene.get("footerSize", 34))), (255, 255, 255, 245), accent[:3] + (110,), accent, pad_x=28, pad_y=12)
    return bg


def scene_live_demo(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    return scene_live_demo_frame(ctx, scene, float(scene.get("previewAt", 0.56)))


def scene_playwright_demo(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    return scene_playwright_demo_frame(ctx, scene, float(scene.get("previewAt", 0.56)))


def render_scene_preview(ctx: RenderContext, scene: dict[str, Any], cache: dict[str, Any] | None = None) -> Image.Image:
    if scene.get("type") == "live-demo":
        return scene_live_demo_frame(ctx, scene, float(scene.get("previewAt", 0.56)), cache)
    if scene.get("type") == "playwright-demo":
        return scene_playwright_demo_frame(ctx, scene, float(scene.get("previewAt", 0.56)), cache)
    return render_scene(ctx, scene)


def render_scene_frame(
    ctx: RenderContext,
    scene: dict[str, Any],
    preview: Image.Image,
    local_t: float,
    cache: dict[str, Any] | None = None,
) -> Image.Image:
    local_t = max(0.0, min(1.0, local_t))
    if scene.get("type") == "live-demo":
        return scene_live_demo_frame(ctx, scene, local_t, cache)
    if scene.get("type") == "playwright-demo":
        return scene_playwright_demo_frame(ctx, scene, local_t, cache)
    return zoomed(ctx, preview, local_t, float(scene.get("motion", 0.018)))


def feature_card(ctx: RenderContext, base: Image.Image, x: int, y: int, title: str, body: str, icon: str, color: tuple[int, int, int, int]) -> None:
    draw = ImageDraw.Draw(base)
    w, h = 850, 178
    add_shadow(base, (x, y, x + w, y + h), 34, 18, 42)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=34, fill=(255, 255, 255, 246), outline=(226, 232, 244, 255), width=3)
    draw.ellipse((x + 32, y + 44, x + 110, y + 122), fill=color[:3] + (40,), outline=color, width=4)
    draw_icon(draw, (x + 71, y + 83), icon, color, scale=0.58)
    title_font = fit_font(ctx, title, "bold", 650, 48)
    body_font = fit_font(ctx, body, "regular", 650, 36)
    draw_text(draw, (x + 142, y + 64), title, title_font, ctx.ink, anchor="lm")
    draw_text(draw, (x + 142, y + 122), body, body_font, ctx.muted, anchor="lm")


def scene_cards(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
    bg = soft_background(ctx, accent, warm=scene.get("warm", False))
    draw = ImageDraw.Draw(bg)
    headline = scene.get("headline", "")
    if headline:
        lines = headline if isinstance(headline, list) else wrap_text(draw, headline, ctx.font("bold", 72), ctx.width - 130)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 170))), lines, ctx.font("bold", int(scene.get("headlineSize", 72))), ctx.ink, gap=10)
    sub = scene.get("subheadline")
    if sub:
        lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("regular", 40), ctx.width - 160)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 300))), lines, ctx.font("regular", int(scene.get("subheadlineSize", 40))), ctx.muted, gap=8)

    visual = scene.get("visual", "phone")
    if visual == "phone":
        draw_generated_phone(ctx, bg, tuple(scene.get("phoneBox", [250, 430, 830, 1120])), scene.get("variant", "routine"))
        first_y = int(scene.get("cardsY", 1210))
    elif visual == "chart":
        draw_chart(ctx, bg, tuple(scene.get("chartBox", [110, 410, 970, 1035])), scene.get("chartTitle", "Grafic"))
        first_y = int(scene.get("cardsY", 1135))
    else:
        first_y = int(scene.get("cardsY", 500))

    color_keys = ["accent2", "blue", "green", "amber", "accent", "red"]
    for i, item in enumerate(scene.get("cards", [])):
        color = ctx.colors.get(item.get("color", color_keys[i % len(color_keys)]), ctx.colors[color_keys[i % len(color_keys)]])
        feature_card(ctx, bg, 115, first_y + i * 215, item["title"], item.get("body", ""), item.get("icon", "shield"), color)
    return bg


def scene_timeline(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
    bg = soft_background(ctx, accent, warm=scene.get("warm", False))
    draw = ImageDraw.Draw(bg)
    headline = scene.get("headline", "")
    if headline:
        lines = headline if isinstance(headline, list) else wrap_text(draw, headline, ctx.font("bold", 68), ctx.width - 130)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 160))), lines, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.ink, gap=10)
    sub = scene.get("subheadline")
    if sub:
        lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("regular", 38), ctx.width - 160)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 300))), lines, ctx.font("regular", int(scene.get("subheadlineSize", 38))), ctx.muted, gap=8)

    shots = scene.get("screenshots", [])
    layout = scene.get("layout", "phone-right")
    if shots and layout == "phone-right":
        shot = shots[0]
        render_phone_frame(
            ctx,
            bg,
            resolve_path(shot["path"]),
            tuple(shot.get("box", scene.get("phoneBox", [585, 430, 1010, 1305]))),
            float(shot.get("cropY", 0.28)),
            int(shot.get("radius", 44)),
            float(shot.get("rotation", -2.0)),
        )
        x, w = 82, 455
        y0 = int(scene.get("itemsY", 475))
        step_gap = int(scene.get("stepGap", 245))
    else:
        x, w = 115, 850
        y0 = int(scene.get("itemsY", 450))
        step_gap = int(scene.get("stepGap", 235))

    items = scene.get("steps") or scene.get("cards", [])
    for i, item in enumerate(items[:5]):
        y = y0 + i * step_gap
        color = ctx.colors.get(item.get("color", "accent"), accent)
        if i < min(len(items), 5) - 1:
            draw.line((x + 42, y + 78, x + 42, y + step_gap - 22), fill=color[:3] + (90,), width=6)
        draw.ellipse((x + 4, y + 4, x + 80, y + 80), fill=color[:3] + (34,), outline=color, width=5)
        marker = item.get("marker", str(i + 1))
        marker_font = fit_font(ctx, marker, "bold", 54, 36, 22)
        draw_text(draw, (x + 42, y + 42), marker, marker_font, color)

        panel_x = x + 100
        panel_w = w - 100
        panel_h = int(scene.get("panelHeight", 162))
        add_shadow(bg, (panel_x, y - 18, panel_x + panel_w, y - 18 + panel_h), 28, 14, 34)
        draw.rounded_rectangle(
            (panel_x, y - 18, panel_x + panel_w, y - 18 + panel_h),
            radius=28,
            fill=(255, 255, 255, 246),
            outline=color[:3] + (85,),
            width=3,
        )
        title = item.get("title") or item.get("label", "")
        body = item.get("body", "")
        title_font = fit_font(ctx, title, "bold", panel_w - 56, int(scene.get("itemTitleSize", 38)), 26)
        draw_text(draw, (panel_x + 28, y + 20), title, title_font, ctx.ink, anchor="lm")
        if body:
            body_font = ctx.font("regular", int(scene.get("itemBodySize", 29)))
            body_lines = wrap_text(draw, body, body_font, panel_w - 56)[:2]
            for line_no, line in enumerate(body_lines):
                draw_text(draw, (panel_x + 28, y + 70 + line_no * 36), line, body_font, ctx.muted, anchor="lm")

    footer = scene.get("footer")
    if footer:
        draw_pill(bg, (ctx.width // 2, int(scene.get("footerY", 1700))), footer, ctx.font("semibold", 40), (255, 255, 255, 245), accent[:3] + (110,), accent)
    return bg


def scene_compare(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    accent = ctx.colors.get(scene.get("accent", "accent"), ctx.accent)
    bg = soft_background(ctx, accent, warm=scene.get("warm", False))
    draw = ImageDraw.Draw(bg)
    headline = scene.get("headline", "")
    if headline:
        lines = headline if isinstance(headline, list) else wrap_text(draw, headline, ctx.font("bold", 68), ctx.width - 130)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 165))), lines, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.ink, gap=10)
    sub = scene.get("subheadline")
    if sub:
        lines = sub if isinstance(sub, list) else wrap_text(draw, sub, ctx.font("regular", 38), ctx.width - 160)
        draw_multiline(draw, (ctx.width // 2, int(scene.get("subheadlineY", 310))), lines, ctx.font("regular", int(scene.get("subheadlineSize", 38))), ctx.muted, gap=8)

    panels = [
        (
            tuple(scene.get("leftBox", [72, 435, 512, 1175])),
            scene.get("leftTitle", "Inainte"),
            scene.get("leftItems", []),
            ctx.colors.get(scene.get("leftColor", "red"), ctx.colors["red"]),
        ),
        (
            tuple(scene.get("rightBox", [568, 435, 1008, 1175])),
            scene.get("rightTitle", "Dupa"),
            scene.get("rightItems", []),
            ctx.colors.get(scene.get("rightColor", "green"), ctx.colors["green"]),
        ),
    ]
    for box, title, items, color in panels:
        x1, y1, x2, y2 = box
        add_shadow(bg, (x1, y1, x2, y2), 34, 16, 42)
        draw.rounded_rectangle((x1, y1, x2, y2), radius=34, fill=(255, 255, 255, 246), outline=color[:3] + (95,), width=4)
        draw_pill(bg, ((x1 + x2) // 2, y1 + 74), title, ctx.font("bold", 34), color[:3] + (26,), color[:3] + (120,), color, pad_x=24, pad_y=12)
        item_y = y1 + 165
        for index, item in enumerate(items[:5]):
            label = item if isinstance(item, str) else item.get("label", "")
            icon = item.get("icon", "shield") if isinstance(item, dict) else "shield"
            draw_icon(draw, (x1 + 58, item_y + index * 104), icon, color, scale=0.38)
            item_font = fit_font(ctx, label, "semibold", x2 - x1 - 128, 30, 22)
            body_lines = wrap_text(draw, label, item_font, x2 - x1 - 128)[:2]
            for line_no, line in enumerate(body_lines):
                draw_text(draw, (x1 + 104, item_y + index * 104 + line_no * 30 - 10), line, item_font, ctx.ink, anchor="lm")

    shots = scene.get("screenshots", [])
    if shots:
        shot = shots[0]
        render_phone_frame(
            ctx,
            bg,
            resolve_path(shot["path"]),
            tuple(shot.get("box", scene.get("phoneBox", [260, 1220, 820, 1745]))),
            float(shot.get("cropY", 0.28)),
            int(shot.get("radius", 44)),
            float(shot.get("rotation", scene.get("rotation", 0.0))),
        )

    footer = scene.get("footer")
    if footer:
        draw_pill(bg, (ctx.width // 2, int(scene.get("footerY", 1725))), footer, ctx.font("semibold", 40), (255, 255, 255, 245), accent[:3] + (110,), accent)
    return bg


def scene_cta(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    bg = soft_background(ctx, ctx.accent)
    draw = ImageDraw.Draw(bg)
    logo = brand_logo(ctx, int(scene.get("logoSize", 330)))
    if logo:
        paste(bg, logo, ((ctx.width - logo.width) // 2, int(scene.get("logoY", 165))))
    draw_text(draw, (ctx.width // 2, int(scene.get("brandY", 610))), ctx.brand.get("name", "Promo"), ctx.font("bold", int(scene.get("brandSize", 90))), ctx.ink)
    headline = scene.get("headline", [])
    if isinstance(headline, str):
        headline = wrap_text(draw, headline, ctx.font("bold", 68), ctx.width - 160)
    draw_multiline(draw, (ctx.width // 2, int(scene.get("headlineY", 815))), headline, ctx.font("bold", int(scene.get("headlineSize", 68))), ctx.accent, gap=12)

    cards = scene.get("cards", [])
    for i, item in enumerate(cards):
        color = ctx.colors.get(item.get("color", "accent"), ctx.accent)
        feature_card(ctx, bg, 115, int(scene.get("cardsY", 1030)) + i * 220, item["title"], item.get("body", ""), item.get("icon", "shield"), color)

    cta = scene.get("cta", f"Deschide {ctx.brand.get('url', '')}".strip())
    draw_pill(bg, (ctx.width // 2, int(scene.get("ctaY", 1645))), cta, ctx.font("bold", 52), ctx.ink, ctx.ink, (255, 255, 255, 255), pad_x=42, pad_y=18)
    return bg


SCENE_RENDERERS = {
    "title": scene_title,
    "screenshot": scene_screenshot,
    "live-demo": scene_live_demo,
    "playwright-demo": scene_playwright_demo,
    "cards": scene_cards,
    "timeline": scene_timeline,
    "compare": scene_compare,
    "cta": scene_cta,
}


def render_scene(ctx: RenderContext, scene: dict[str, Any]) -> Image.Image:
    scene_type = scene.get("type", "cards")
    if scene_type not in SCENE_RENDERERS:
        raise ValueError(f"Unknown scene type: {scene_type}")
    return SCENE_RENDERERS[scene_type](ctx, scene)


def merge_dict(base: dict[str, Any], override: dict[str, Any]) -> dict[str, Any]:
    merged = copy.deepcopy(base)
    for key, value in override.items():
        if key in {"variants", "randomize"}:
            continue
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = merge_dict(merged[key], value)
        else:
            merged[key] = copy.deepcopy(value)
    return merged


def choose_variants(config: dict[str, Any], rng: random.Random) -> dict[str, Any]:
    materialized = copy.deepcopy(config)
    creative_variants = materialized.get("creativeVariants", [])
    if creative_variants:
        requested_creative = materialized.get("forceCreativeVariant")
        matches = [
            item
            for item in creative_variants
            if requested_creative and requested_creative in {item.get("name"), item.get("format")}
        ]
        chosen_creative = copy.deepcopy(matches[0] if matches else rng.choice(creative_variants))
        creative_meta = {
            "name": chosen_creative.get("name", "random"),
            "format": chosen_creative.get("format", ""),
        }
        materialized = merge_dict(materialized, chosen_creative)
        materialized["_creativeVariant"] = creative_meta
        materialized.pop("creativeVariants", None)
        materialized.pop("forceCreativeVariant", None)

    if "captionVariants" in materialized:
        materialized["caption"] = rng.choice(materialized["captionVariants"])
    if "scriptVariants" in materialized:
        materialized["script"] = rng.choice(materialized["scriptVariants"])
    if "hashtagVariants" in materialized:
        materialized["hashtags"] = rng.choice(materialized["hashtagVariants"])

    output_scenes: list[dict[str, Any]] = []
    for scene in materialized["scenes"]:
        chosen = copy.deepcopy(scene)
        variants = chosen.get("variants", [])
        if variants:
            chosen = merge_dict(chosen, rng.choice(variants))

        randomize = chosen.get("randomize", {})
        if randomize.get("shuffleCards", True) and isinstance(chosen.get("cards"), list):
            rng.shuffle(chosen["cards"])
        if randomize.get("shuffleBadges", True) and isinstance(chosen.get("badges"), list):
            rng.shuffle(chosen["badges"])
        if randomize.get("accent", True):
            accents = randomize.get("accentChoices", ["accent", "accent2", "blue", "green", "amber"])
            if accents and chosen.get("type") != "cta":
                chosen["accent"] = rng.choice(accents)
        if randomize.get("motion", True):
            chosen["motion"] = round(rng.uniform(0.012, 0.032), 4)
        if randomize.get("duration", False):
            base_duration = float(chosen.get("duration", 2.5))
            chosen["duration"] = round(max(1.8, base_duration + rng.uniform(-0.18, 0.18)), 2)
        if randomize.get("screenshotCrop", True) and isinstance(chosen.get("screenshots"), list):
            for shot in chosen["screenshots"]:
                if "cropY" in shot:
                    shot["cropY"] = round(min(0.9, max(0.05, float(shot["cropY"]) + rng.uniform(-0.025, 0.025))), 3)

        output_scenes.append(chosen)

    if materialized.get("shuffleScenes", False):
        fixed_first = output_scenes[:1]
        fixed_last = output_scenes[-1:]
        middle = output_scenes[1:-1]
        rng.shuffle(middle)
        output_scenes = fixed_first + middle + fixed_last

    materialized["scenes"] = output_scenes
    return materialized


def make_run_id(seed: int) -> str:
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    return f"{timestamp}-{seed:x}"[-28:]


def zoomed(ctx: RenderContext, scene: Image.Image, local_t: float, strength: float = 0.018) -> Image.Image:
    z = 1.0 + strength * ease(local_t)
    nw = int(ctx.width * z)
    nh = int(ctx.height * z)
    resized = scene.resize((nw, nh), Image.Resampling.BICUBIC)
    x = (nw - ctx.width) // 2
    y = (nh - ctx.height) // 2
    return resized.crop((x, y, x + ctx.width, y + ctx.height))


def frame_at(
    ctx: RenderContext,
    t: float,
    specs: list[dict[str, Any]],
    images: list[Image.Image],
    starts: list[float],
    ends: list[float],
    caches: list[dict[str, Any] | None],
) -> Image.Image:
    index = 0
    for i, (start, end) in enumerate(zip(starts, ends)):
        if start <= t < end or i == len(images) - 1:
            index = i
            break
    local_t = (t - starts[index]) / max(0.001, ends[index] - starts[index])
    current = render_scene_frame(ctx, specs[index], images[index], local_t, caches[index])
    if index < len(images) - 1 and ends[index] - t < ctx.transition:
        amount = ease((ctx.transition - (ends[index] - t)) / ctx.transition)
        incoming_t = (t - starts[index + 1]) / max(0.001, ends[index + 1] - starts[index + 1])
        incoming = render_scene_frame(ctx, specs[index + 1], images[index + 1], incoming_t, caches[index + 1])
        current = Image.blend(current, incoming, amount)
    return current.convert("RGB")


def write_text_assets(config: dict[str, Any], out_dir: Path) -> None:
    lang = config_lang(config)
    text_files = {
        f"caption.{lang}.txt": config.get("caption"),
        f"hashtags.{lang}.txt": config.get("hashtags"),
        f"script.{lang}.txt": config.get("script"),
        f"shot-list.{lang}.txt": config.get("shotList"),
    }
    for name, value in text_files.items():
        if value:
            (out_dir / name).write_text(str(value).strip() + "\n", encoding="utf-8")
    metadata = {
        "slug": config["slug"],
        "language": lang,
        "outputRoot": relative_to_root(config_output_root(config)),
        "seed": config.get("_seed"),
        "runId": config.get("_runId"),
        "createdAt": datetime.now().isoformat(timespec="seconds"),
    }
    if config.get("_creativeVariant"):
        metadata["creativeVariant"] = config["_creativeVariant"]
    if config.get("_selectedAudio"):
        metadata["audio"] = config["_selectedAudio"]
    if config.get("_freshScreenshots"):
        metadata["freshScreenshots"] = config["_freshScreenshots"]
    if config.get("_freshRecordings"):
        metadata["freshRecordings"] = config["_freshRecordings"]
    (out_dir / "run-metadata.json").write_text(json.dumps(metadata, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def encode_video(ctx: RenderContext, config: dict[str, Any], out_dir: Path, keep_temp: bool) -> Path:
    lang = config_lang(config)
    scenes = config["scenes"]
    rendered_dir = out_dir / "generated-scenes"
    rendered_dir.mkdir(parents=True, exist_ok=True)
    scene_caches = [prepare_scene_cache(ctx, scene) for scene in scenes]
    rendered = [render_scene_preview(ctx, scene, cache) for scene, cache in zip(scenes, scene_caches)]
    for i, (scene, image) in enumerate(zip(scenes, rendered), start=1):
        name = scene.get("name") or scene.get("type", "scene")
        image.convert("RGB").save(rendered_dir / f"{i:02d}-{name}.jpg", quality=94)

    cover_path = out_dir / f"cover.{lang}.jpg"
    rendered[0].convert("RGB").save(cover_path, quality=94)

    starts: list[float] = []
    ends: list[float] = []
    cursor = 0.0
    for scene in scenes:
        starts.append(cursor)
        cursor += float(scene.get("duration", 2.5))
        ends.append(cursor)

    tmp_video = out_dir / f"{config['slug']}_tmp.mp4"
    output = out_dir / f"{config['slug']}.mp4"
    writer = cv2.VideoWriter(str(tmp_video), cv2.VideoWriter_fourcc(*"mp4v"), ctx.fps, (ctx.width, ctx.height))
    if not writer.isOpened():
        raise RuntimeError("Could not open OpenCV video writer.")
    for frame_no in range(int(cursor * ctx.fps)):
        frame = frame_at(ctx, frame_no / ctx.fps, scenes, rendered, starts, ends, scene_caches)
        writer.write(cv2.cvtColor(np.array(frame), cv2.COLOR_RGB2BGR))
    writer.release()

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        audio = config.get("audio", {})
        audio_enabled = isinstance(audio, dict) and audio.get("enabled") and audio.get("path")
        command = [ffmpeg, "-y", "-i", str(tmp_video)]
        if audio_enabled:
            start = float(audio.get("start", 0.0))
            if start > 0:
                command.extend(["-ss", f"{start:.2f}"])
            command.extend(["-stream_loop", "-1", "-i", str(resolve_path(audio["path"]))])

        command.extend(
            [
                "-map",
                "0:v:0",
                "-c:v",
                "libx264",
                "-profile:v",
                "high",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                str(config.get("crf", 18)),
                "-preset",
                str(config.get("preset", "medium")),
                "-r",
                str(ctx.fps),
            ]
        )

        if audio_enabled:
            fade_duration = min(1.0, max(0.2, cursor / 5.0))
            fade_start = max(0.0, cursor - fade_duration)
            volume = max(0.0, min(1.0, float(audio.get("volume", 0.16))))
            command.extend(
                [
                    "-map",
                    "1:a:0",
                    "-af",
                    f"volume={volume:.3f},afade=t=out:st={fade_start:.3f}:d={fade_duration:.3f}",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "128k",
                    "-shortest",
                    "-t",
                    f"{cursor:.3f}",
                ]
            )
        else:
            command.append("-an")

        command.append(str(output))
        subprocess.run(command, check=True)
    else:
        shutil.copyfile(tmp_video, output)

    if not keep_temp and tmp_video.exists():
        tmp_video.unlink()
    return output


def make_contact_sheet(ctx: RenderContext, video: Path, out_dir: Path, lang: str) -> Path:
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or ctx.fps
    duration = cap.get(cv2.CAP_PROP_FRAME_COUNT) / fps
    sample_times = np.linspace(0.5, max(0.5, duration - 1.0), 6)
    thumbs: list[tuple[float, Image.Image]] = []
    for t in sample_times:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(t * fps))
        ok, frame = cap.read()
        if not ok:
            continue
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        thumbs.append((float(t), Image.fromarray(rgb).resize((270, 480), Image.Resampling.LANCZOS)))
    cap.release()
    sheet = Image.new("RGB", (810, 1012), "white")
    draw = ImageDraw.Draw(sheet)
    for i, (t, thumb) in enumerate(thumbs):
        x = (i % 3) * 270
        y = (i // 3) * 506 + 26
        sheet.paste(thumb, (x, y))
        draw.text((x + 10, y - 21), f"{t:.1f}s", fill=(20, 31, 54))
    output = out_dir / f"contact-sheet.{lang}.jpg"
    sheet.save(output, quality=92)
    return output


def load_config(path: Path) -> dict[str, Any]:
    config = json.loads(path.read_text(encoding="utf-8"))
    if "slug" not in config:
        raise ValueError("Config must include a slug.")
    if "scenes" not in config or not config["scenes"]:
        raise ValueError("Config must include at least one scene.")
    return config


def relative_to_root(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT.resolve())).replace("\\", "/")
    except ValueError:
        return str(path.resolve())


def fresh_keys_for_config(config: dict[str, Any]) -> list[str]:
    keys: set[str] = set()
    settings = config.get("freshScreenshots")
    if isinstance(settings, dict):
        configured = settings.get("keys") or settings.get("targetKeys")
        if isinstance(configured, str):
            keys.update(key.strip() for key in configured.split(",") if key.strip())
        elif isinstance(configured, list):
            keys.update(str(key).strip() for key in configured if str(key).strip())
    for scene in config.get("scenes", []):
        for shot in scene.get("screenshots", []):
            key = shot.get("freshKey")
            if key:
                keys.add(str(key))
    return sorted(keys)


def fresh_recording_keys_for_config(config: dict[str, Any]) -> list[str]:
    keys: set[str] = set()
    settings = config.get("freshRecordings")
    if isinstance(settings, dict):
        configured = settings.get("keys") or settings.get("targetKeys")
        if isinstance(configured, str):
            keys.update(key.strip() for key in configured.split(",") if key.strip())
        elif isinstance(configured, list):
            keys.update(str(key).strip() for key in configured if str(key).strip())
    for scene in config.get("scenes", []):
        key = scene.get("freshRecordingKey")
        if key:
            keys.add(str(key))
    return sorted(keys)


def capture_fresh_screenshots(config: dict[str, Any], out_dir: Path, seed: int) -> tuple[dict[str, Path], dict[str, Any]]:
    settings = config.get("freshScreenshots")
    if settings is True:
        settings = {}
    if not isinstance(settings, dict) or not settings.get("enabled", False):
        return {}, {}

    script = ROOT / "scripts" / "generate-social-screenshots.js"
    if not script.exists():
        raise FileNotFoundError(f"Fresh screenshot script not found: {script}")

    lang = str(settings.get("lang", "ro"))
    fresh_root = out_dir / str(settings.get("dir", "fresh-screenshots"))
    fresh_root.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["MARKETING_SCREENSHOT_OUTPUT_ROOT"] = str(fresh_root)
    env["MARKETING_SCREENSHOT_LANGS"] = lang
    env["MARKETING_SCREENSHOT_SEED"] = str(seed)
    env["MARKETING_SCREENSHOT_CHILD_PROFILE"] = str(settings.get("childProfile", "auto"))
    target_keys = fresh_keys_for_config(config)
    if target_keys:
        env["MARKETING_SCREENSHOT_TARGET_KEYS"] = ",".join(target_keys)
    if settings.get("baseUrl"):
        env["MARKETING_BASE_URL"] = str(settings["baseUrl"])

    print(f"Capturing fresh screenshots in {relative_to_root(fresh_root)}", flush=True)
    subprocess.run(["node", str(script)], cwd=ROOT, env=env, check=True)

    mapping: dict[str, Path] = {}
    capture_info: dict[str, Any] = {
        "targetKeys": target_keys,
        "childProfile": str(settings.get("childProfile", "auto")),
    }
    manifest_path = fresh_root / "manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        capture_info["manifest"] = relative_to_root(manifest_path)
        if manifest.get("childProfile"):
            capture_info["childProfile"] = manifest["childProfile"]
        for key, item in manifest.get("targets", {}).items():
            if isinstance(item, dict) and item.get(lang):
                mapping[key] = resolve_path(item[lang])

    for key, folder in FRESH_SCREENSHOT_TARGETS.items():
        mapping.setdefault(key, fresh_root / folder / f"screenshot.{lang}.png")

    return {key: path for key, path in mapping.items() if path.exists()}, capture_info


def capture_fresh_recordings(config: dict[str, Any], out_dir: Path, seed: int) -> tuple[dict[str, Path], dict[str, Any]]:
    settings = config.get("freshRecordings")
    if settings is True:
        settings = {}
    if not isinstance(settings, dict) or not settings.get("enabled", False):
        return {}, {}

    target_keys = fresh_recording_keys_for_config(config)
    if not target_keys:
        return {}, {"targetKeys": []}

    script = ROOT / "scripts" / "generate-social-screenshots.js"
    if not script.exists():
        raise FileNotFoundError(f"Recording script not found: {script}")

    lang = str(settings.get("lang", config_lang(config)))
    recording_root = out_dir / str(settings.get("dir", "fresh-recordings"))
    recording_root.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["MARKETING_RECORDING_OUTPUT_ROOT"] = str(recording_root)
    env["MARKETING_RECORDING_KEYS"] = ",".join(target_keys)
    env["MARKETING_SCREENSHOT_LANGS"] = lang
    env["MARKETING_SCREENSHOT_SEED"] = str(seed)
    env["MARKETING_SCREENSHOT_CHILD_PROFILE"] = str(settings.get("childProfile", "auto"))
    if settings.get("baseUrl"):
        env["MARKETING_BASE_URL"] = str(settings["baseUrl"])

    print(f"Recording Playwright demos in {relative_to_root(recording_root)}", flush=True)
    subprocess.run(["node", str(script)], cwd=ROOT, env=env, check=True)

    mapping: dict[str, Path] = {}
    capture_info: dict[str, Any] = {
        "targetKeys": target_keys,
        "childProfile": str(settings.get("childProfile", "auto")),
    }
    manifest_path = recording_root / "manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        capture_info["manifest"] = relative_to_root(manifest_path)
        if manifest.get("childProfile"):
            capture_info["childProfile"] = manifest["childProfile"]
        for key, item in manifest.get("recordings", {}).items():
            if isinstance(item, dict) and item.get(lang):
                mapping[key] = resolve_path(item[lang])

    return {key: path for key, path in mapping.items() if path.exists()}, capture_info


def apply_fresh_screenshots(config: dict[str, Any], fresh_paths: dict[str, Path]) -> list[dict[str, str]]:
    replacements: list[dict[str, str]] = []
    for scene in config.get("scenes", []):
        for shot in scene.get("screenshots", []):
            key = shot.get("freshKey")
            if not key:
                continue
            if key not in fresh_paths:
                available = ", ".join(sorted(fresh_paths)) or "none"
                raise ValueError(f"Fresh screenshot key {key!r} was not captured. Available keys: {available}")
            shot["path"] = str(fresh_paths[key])
            replacements.append(
                {
                    "scene": str(scene.get("name", "")),
                    "key": str(key),
                    "path": relative_to_root(fresh_paths[key]),
                }
            )
    return replacements


def apply_fresh_recordings(config: dict[str, Any], recording_paths: dict[str, Path]) -> list[dict[str, str]]:
    replacements: list[dict[str, str]] = []
    for scene in config.get("scenes", []):
        key = scene.get("freshRecordingKey")
        if not key:
            continue
        if key not in recording_paths:
            available = ", ".join(sorted(recording_paths)) or "none"
            raise ValueError(f"Fresh recording key {key!r} was not captured. Available keys: {available}")
        scene["path"] = str(recording_paths[key])
        replacements.append(
            {
                "scene": str(scene.get("name", "")),
                "key": str(key),
                "path": relative_to_root(recording_paths[key]),
            }
        )
    return replacements


def sync_playwright_demo_durations(config: dict[str, Any]) -> list[dict[str, str | float]]:
    synced: list[dict[str, str | float]] = []
    for scene in config.get("scenes", []):
        if scene.get("type") != "playwright-demo" or not scene.get("syncDurationToRecording"):
            continue
        path = scene.get("path")
        if not path:
            continue
        duration = video_duration_seconds(resolve_path(str(path)))
        playback_rate = max(0.1, float(scene.get("playbackRate", 1.0)))
        padding = max(0.0, float(scene.get("recordingDurationPadding", 0.35)))
        scene_duration = (duration / playback_rate) + padding
        min_duration = float(scene.get("minDuration", 0.0) or 0.0)
        max_duration = float(scene.get("maxDuration", 0.0) or 0.0)
        if min_duration > 0:
            scene_duration = max(scene_duration, min_duration)
        if max_duration > 0:
            scene_duration = min(scene_duration, max_duration)
        scene["duration"] = round(scene_duration, 2)
        synced.append(
            {
                "scene": str(scene.get("name", "")),
                "path": relative_to_root(resolve_path(str(path))),
                "recordingSeconds": round(duration, 2),
                "sceneSeconds": scene["duration"],
                "playbackRate": playback_rate,
            }
        )
    return synced


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate vertical promo videos from a JSON scene config.")
    parser.add_argument("--config", required=True, help="Path to promo JSON config.")
    parser.add_argument("--output-dir", help="Override output directory.")
    parser.add_argument("--keep-temp", action="store_true", help="Keep intermediate mp4v file.")
    parser.add_argument("--scenes-only", action="store_true", help="Render scene images and text assets, skip MP4.")
    parser.add_argument("--seed", type=int, help="Use a fixed seed to reproduce the same generated clip.")
    parser.add_argument("--overwrite", action="store_true", help="Write directly to the config slug folder instead of a unique run folder.")
    parser.add_argument("--child-profile", help="Override fresh screenshot child profile: auto, boy, girl, baiat or fata.")
    args = parser.parse_args()

    config_path = resolve_path(args.config)
    raw_config = load_config(config_path)
    if args.child_profile:
        raw_config = copy.deepcopy(raw_config)
        settings = raw_config.get("freshScreenshots", {})
        if settings is True:
            settings = {}
        if not isinstance(settings, dict):
            settings = {}
        settings["enabled"] = True
        settings["childProfile"] = args.child_profile
        raw_config["freshScreenshots"] = settings
    seed = args.seed if args.seed is not None else time.time_ns() & 0xFFFFFFFF
    rng = random.Random(seed)
    config = choose_variants(raw_config, rng)
    run_id = make_run_id(seed)
    config["_seed"] = seed
    config["_runId"] = run_id
    lang = config_lang(config)
    output_root = config_output_root(config)

    if args.output_dir:
        out_dir = resolve_path(args.output_dir)
    elif args.overwrite or raw_config.get("uniqueOutput") is False:
        out_dir = output_root / config["slug"]
    else:
        out_dir = output_root / config["slug"] / run_id
    out_dir.mkdir(parents=True, exist_ok=True)

    fresh_paths, fresh_info = capture_fresh_screenshots(config, out_dir, seed)
    if fresh_paths:
        replacements = apply_fresh_screenshots(config, fresh_paths)
        config["_freshScreenshots"] = {
            "capture": fresh_info,
            "captured": {key: relative_to_root(path) for key, path in sorted(fresh_paths.items())},
            "used": replacements,
        }

    recording_paths, recording_info = capture_fresh_recordings(config, out_dir, seed)
    if recording_paths:
        replacements = apply_fresh_recordings(config, recording_paths)
        synced_durations = sync_playwright_demo_durations(config)
        config["_freshRecordings"] = {
            "capture": recording_info,
            "captured": {key: relative_to_root(path) for key, path in sorted(recording_paths.items())},
            "used": replacements,
            "syncedDurations": synced_durations,
        }
    else:
        synced_durations = sync_playwright_demo_durations(config)
        if synced_durations:
            config["_syncedRecordingDurations"] = synced_durations

    select_audio(config, rng)

    ctx = RenderContext(
        width=int(config.get("width", DEFAULT_WIDTH)),
        height=int(config.get("height", DEFAULT_HEIGHT)),
        fps=int(config.get("fps", DEFAULT_FPS)),
        transition=float(config.get("transition", DEFAULT_TRANSITION)),
        brand=config.get("brand", {}),
        colors=default_colors(config),
        rng=rng,
        seed=seed,
    )

    write_text_assets(config, out_dir)

    if args.scenes_only:
        rendered_dir = out_dir / "generated-scenes"
        rendered_dir.mkdir(parents=True, exist_ok=True)
        scene_caches = [prepare_scene_cache(ctx, scene) for scene in config["scenes"]]
        for i, (scene, cache) in enumerate(zip(config["scenes"], scene_caches), start=1):
            image = render_scene_preview(ctx, scene, cache)
            name = scene.get("name") or scene.get("type", "scene")
            image.convert("RGB").save(rendered_dir / f"{i:02d}-{name}.jpg", quality=94)
        print(rendered_dir)
        return

    video = encode_video(ctx, config, out_dir, args.keep_temp)
    contact = make_contact_sheet(ctx, video, out_dir, lang)
    print(video)
    print(out_dir / f"cover.{lang}.jpg")
    print(contact)


if __name__ == "__main__":
    main()
