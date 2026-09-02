# -*- coding: utf-8 -*-
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
WIDTH = 1080
HEIGHT = 1920
FPS = 30
VIDEO_NAME = "bebelul-meu-facebook-careflow-ad-ro.mp4"

INK = (13, 24, 43, 255)
MUTED = (80, 94, 116, 255)
WHITE = (255, 255, 255, 255)
TEAL = (0, 148, 136, 255)
TEAL_DARK = (0, 110, 102, 255)
BLUE = (37, 99, 235, 255)
ROSE = (225, 35, 118, 255)
AMBER = (232, 145, 31, 255)
GREEN = (22, 150, 88, 255)
PURPLE = (126, 58, 218, 255)

FONT_CANDIDATES = {
    "regular": [Path("C:/Windows/Fonts/segoeui.ttf"), Path("C:/Windows/Fonts/arial.ttf")],
    "semibold": [Path("C:/Windows/Fonts/seguisb.ttf"), Path("C:/Windows/Fonts/arialbd.ttf")],
    "bold": [Path("C:/Windows/Fonts/segoeuib.ttf"), Path("C:/Windows/Fonts/arialbd.ttf")],
}


@dataclass(frozen=True)
class Scene:
    slug: str
    start: float
    end: float
    image: Image.Image
    caption: str
    notes: str


def font_path(kind: str) -> Path:
    for candidate in FONT_CANDIDATES[kind]:
        if candidate.exists():
            return candidate
    return FONT_CANDIDATES["regular"][0]


def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(font_path(kind)), size=size)


F = {
    "r26": font("regular", 26),
    "r30": font("regular", 30),
    "r34": font("regular", 34),
    "r38": font("regular", 38),
    "s30": font("semibold", 30),
    "s34": font("semibold", 34),
    "s40": font("semibold", 40),
    "s48": font("semibold", 48),
    "s56": font("semibold", 56),
    "b56": font("bold", 56),
    "b68": font("bold", 68),
    "b78": font("bold", 78),
    "b92": font("bold", 92),
    "b108": font("bold", 108),
}


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def load_rgba(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def cover(img: Image.Image, size: tuple[int, int], x_bias: float = 0.5, y_bias: float = 0.5) -> Image.Image:
    tw, th = size
    iw, ih = img.size
    scale = max(tw / iw, th / ih)
    resized = img.resize((max(1, int(iw * scale)), max(1, int(ih * scale))), Image.Resampling.LANCZOS)
    x = int((resized.width - tw) * max(0.0, min(1.0, x_bias)))
    y = int((resized.height - th) * max(0.0, min(1.0, y_bias)))
    return resized.crop((x, y, x + tw, y + th))


def contain(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    tw, th = size
    iw, ih = img.size
    scale = min(tw / iw, th / ih)
    return img.resize((max(1, int(iw * scale)), max(1, int(ih * scale))), Image.Resampling.LANCZOS)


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


def paste_center(base: Image.Image, img: Image.Image, center: tuple[int, int], angle: float = 0.0) -> None:
    item = img
    if abs(angle) > 0.1:
        item = img.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
    paste(base, item, (center[0] - item.width // 2, center[1] - item.height // 2))


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), text, font=fnt)
    return box[2] - box[0], box[3] - box[1]


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines: list[str] = []
    for paragraph in text.split("\n"):
        current = ""
        for word in paragraph.split():
            candidate = word if not current else f"{current} {word}"
            if text_size(draw, candidate, fnt)[0] <= width:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
    return lines


def draw_lines(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    lines: list[str],
    fnt: ImageFont.FreeTypeFont,
    fill=INK,
    gap: int = 12,
    anchor: str = "la",
    stroke: int = 0,
) -> int:
    x, y = xy
    cursor = y
    for line in lines:
        draw.text(
            (x, cursor),
            line,
            font=fnt,
            fill=fill,
            anchor=anchor,
            stroke_width=stroke,
            stroke_fill=(255, 255, 255, 175),
        )
        cursor += text_size(draw, line, fnt)[1] + gap
    return cursor


def draw_wrapped(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, fnt: ImageFont.FreeTypeFont, width: int, fill=INK, gap: int = 10, stroke: int = 0) -> int:
    return draw_lines(draw, xy, wrap(draw, text, fnt, width), fnt, fill=fill, gap=gap, stroke=stroke)


def shadow(base: Image.Image, box: tuple[int, int, int, int], radius: int = 34, blur: int = 22, alpha: int = 36) -> None:
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    x1, y1, x2, y2 = box
    draw.rounded_rectangle((x1, y1 + 10, x2, y2 + 10), radius=radius, fill=(0, 0, 0, alpha))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def soft_background(top=(253, 254, 255), bottom=(239, 248, 248), accent=TEAL) -> Image.Image:
    y = np.linspace(0, 1, HEIGHT, dtype=np.float32)[:, None]
    top_arr = np.array([*top, 255], dtype=np.float32)
    bottom_arr = np.array([*bottom, 255], dtype=np.float32)
    arr = (top_arr * (1 - y) + bottom_arr * y).astype(np.uint8)
    img = Image.fromarray(np.repeat(arr[:, None, :], WIDTH, axis=1), "RGBA")
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    draw.polygon([(0, 1155), (WIDTH, 920), (WIDTH, HEIGHT), (0, HEIGHT)], fill=accent[:3] + (24,))
    draw.line((95, 370, 990, 135), fill=accent[:3] + (38,), width=6)
    draw.line((130, 1665, 940, 1475), fill=(255, 255, 255, 150), width=5)
    img.alpha_composite(layer)
    return img


def photo_readability(base: Image.Image, top_alpha: int = 215, bottom_alpha: int = 74) -> None:
    arr = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    for y in range(HEIGHT):
        t = y / max(1, HEIGHT - 1)
        alpha = int(top_alpha * max(0, 1 - t * 1.1) + bottom_alpha * max(0, t - 0.42))
        arr[y, :, :] = [255, 255, 255, max(0, min(255, alpha))]
    base.alpha_composite(Image.fromarray(arr, "RGBA"))


def dark_scrim(base: Image.Image, alpha: int = 74) -> None:
    arr = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    for y in range(HEIGHT):
        t = y / max(1, HEIGHT - 1)
        a = int(alpha * (0.8 - 0.42 * abs(t - 0.45)))
        arr[y, :, :] = [0, 0, 0, max(0, min(255, a))]
    base.alpha_composite(Image.fromarray(arr, "RGBA"))


def logo(size: int) -> Image.Image:
    candidates = [
        ROOT / "src" / "assets" / "icons" / "appHeader.png",
        ROOT / "src" / "assets" / "icons" / "logo.jpg",
        ROOT / "resources" / "icon.png",
    ]
    for candidate in candidates:
        if candidate.exists():
            return contain(load_rgba(candidate), (size, size))
    fallback = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    draw = ImageDraw.Draw(fallback)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=size // 4, fill=WHITE, outline=TEAL, width=4)
    draw.text((size // 2, size // 2), "BM", font=font("bold", size // 3), fill=TEAL, anchor="mm")
    return fallback


def pill(base: Image.Image, xy: tuple[int, int], text: str, color=TEAL, fnt=F["s34"], fill=(255, 255, 255, 234)) -> None:
    draw = ImageDraw.Draw(base)
    tw, th = text_size(draw, text, fnt)
    x, y = xy
    w, h = tw + 46, th + 28
    shadow(base, (x, y, x + w, y + h), radius=h // 2, blur=14, alpha=24)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=fill, outline=color, width=2)
    draw.text((x + w // 2, y + h // 2 - 1), text, font=fnt, fill=color, anchor="mm")


def panel(base: Image.Image, box: tuple[int, int, int, int], title: str, body: str, color, label: str = "") -> None:
    draw = ImageDraw.Draw(base)
    x1, y1, x2, y2 = box
    shadow(base, box, radius=28, blur=20, alpha=30)
    draw.rounded_rectangle(box, radius=28, fill=(255, 255, 255, 242), outline=(224, 232, 240, 255), width=2)
    if label:
        draw.rounded_rectangle((x1 + 26, y1 + 28, x1 + 82, y1 + 84), radius=18, fill=color)
        draw.text((x1 + 54, y1 + 56), label, font=F["s30"], fill=WHITE, anchor="mm")
        tx = x1 + 106
    else:
        tx = x1 + 30
    draw.text((tx, y1 + 28), title, font=F["s40"], fill=INK, anchor="la")
    draw_wrapped(draw, (tx, y1 + 80), body, F["r30"], x2 - tx - 30, fill=MUTED, gap=5)


def note_card(base: Image.Image, center: tuple[int, int], title: str, body: str, color, angle: float = 0.0) -> None:
    card = Image.new("RGBA", (520, 168), (0, 0, 0, 0))
    draw = ImageDraw.Draw(card)
    draw.rounded_rectangle((0, 0, 519, 167), radius=28, fill=(255, 255, 255, 236), outline=color, width=3)
    draw.text((32, 28), title, font=F["s34"], fill=color, anchor="la")
    draw.text((32, 82), body, font=F["r34"], fill=INK, anchor="la")
    paste_center(base, card, center, angle=angle)


def phone_frame(screen: Image.Image, inner=(545, 1180), y_bias: float = 0.12, x_bias: float = 0.5) -> Image.Image:
    inner_w, inner_h = inner
    pad = 30
    radius = 62
    outer = Image.new("RGBA", (inner_w + pad * 2, inner_h + pad * 2), (0, 0, 0, 0))
    draw = ImageDraw.Draw(outer)
    draw.rounded_rectangle((0, 0, outer.width - 1, outer.height - 1), radius=radius + 12, fill=(10, 15, 28, 255))
    draw.rounded_rectangle((pad - 7, pad - 7, pad + inner_w + 7, pad + inner_h + 7), radius=radius, fill=WHITE)
    crop = cover(screen, (inner_w, inner_h), y_bias=y_bias, x_bias=x_bias)
    paste(outer, rounded(crop, radius - 12), (pad, pad))
    draw.rounded_rectangle((outer.width // 2 - 72, pad + 18, outer.width // 2 + 72, pad + 34), radius=8, fill=(13, 18, 31, 120))
    return outer


def framed_screen(screen: Image.Image, size: tuple[int, int], y_bias: float = 0.12) -> Image.Image:
    crop = cover(screen, size, y_bias=y_bias)
    out = Image.new("RGBA", (size[0] + 18, size[1] + 18), (0, 0, 0, 0))
    draw = ImageDraw.Draw(out)
    draw.rounded_rectangle((0, 0, out.width - 1, out.height - 1), radius=30, fill=WHITE, outline=(222, 230, 240, 255), width=2)
    paste(out, rounded(crop, 24), (9, 9))
    return out


def load_assets(asset_dir: Path) -> dict[str, Image.Image]:
    path = asset_dir / "night-notes-hero.png"
    if not path.exists():
        raise FileNotFoundError(f"Missing imagegen asset: {path}")
    return {"night": load_rgba(path)}


def load_screens(screens_dir: Path) -> dict[str, Image.Image]:
    required = ["dashboard", "dashboard-tools", "feeding", "temperature", "treatments", "reports", "diapers", "formula"]
    screens = {}
    for name in required:
        path = screens_dir / f"{name}.png"
        if not path.exists():
            raise FileNotFoundError(f"Missing screenshot: {path}")
        screens[name] = load_rgba(path)
    return screens


def scene_hook(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = cover(assets["night"], (WIDTH, HEIGHT), y_bias=0.45)
    dark_scrim(base, 88)
    draw = ImageDraw.Draw(base)
    paste(base, logo(104), (70, 82))
    draw.text((194, 105), "Bebelul Meu", font=F["s48"], fill=WHITE, anchor="la")
    pill(base, (194, 168), "clip pentru Facebook", TEAL, F["s30"], fill=(255, 255, 255, 220))
    draw_lines(draw, (70, 335), ["Cât a mâncat?", "Când a dormit?"], F["b92"], fill=WHITE, gap=18, stroke=0)
    draw_wrapped(draw, (74, 565), "Nu mai scrola prin chat la 3 dimineața.", F["s56"], 800, fill=(255, 255, 255, 245), gap=8)
    note_card(base, (360, 860), "03:12", "formula 140 ml?", TEAL, angle=-4)
    note_card(base, (650, 1030), "azi", "vitamina D?", ROSE, angle=5)
    return base


def scene_solution(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((252, 255, 254), (239, 250, 249), TEAL)
    draw = ImageDraw.Draw(base)
    draw.text((70, 110), "Pune rutina", font=F["b92"], fill=INK, anchor="la")
    draw.text((70, 215), "într-un singur loc.", font=F["b78"], fill=TEAL_DARK, anchor="la")
    phone = phone_frame(screens["dashboard"], (560, 1215), y_bias=0.10)
    paste_center(base, phone, (690, 1110), angle=2.5)
    panel(base, (70, 465, 520, 635), "Mese", "cantitate și oră", TEAL, "1")
    panel(base, (70, 675, 520, 845), "Somn", "durate și treziri", BLUE, "2")
    panel(base, (70, 885, 520, 1055), "Scutece", "istoric și stoc", GREEN, "3")
    return base


def scene_fast(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((255, 253, 250), (245, 250, 255), BLUE)
    draw = ImageDraw.Draw(base)
    draw.text((70, 110), "Adaugi rapid.", font=F["b92"], fill=INK, anchor="la")
    draw.text((70, 215), "Revii la copil.", font=F["b78"], fill=BLUE, anchor="la")
    feeding = phone_frame(screens["feeding"], (585, 1265), y_bias=0.08)
    paste_center(base, feeding, (655, 1110), angle=-2.5)
    panel(base, (64, 480, 500, 660), "Hrană", "alăptare, biberon sau formulă", TEAL, "+")
    panel(base, (64, 715, 500, 895), "Temperatură", "valoare și notă", ROSE, "+")
    panel(base, (64, 950, 500, 1130), "Stocuri", "scutece și lapte praf", AMBER, "+")
    return base


def scene_health(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((255, 250, 252), (255, 244, 248), ROSE)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "Când întreabă", font=F["b78"], fill=INK, anchor="la")
    draw.text((70, 200), "medicul.", font=F["b92"], fill=ROSE, anchor="la")
    temp = phone_frame(screens["temperature"], (445, 990), y_bias=0.05)
    treatments = phone_frame(screens["treatments"], (445, 990), y_bias=0.08)
    paste_center(base, temp, (315, 1025), angle=-4)
    paste_center(base, treatments, (765, 1085), angle=4)
    panel(base, (105, 1560, 975, 1755), "Ai datele la îndemână", "temperatură, tratamente, doze și context, fără presupuneri.", ROSE, "OK")
    return base


def scene_stock_report(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((251, 255, 253), (240, 253, 250), GREEN)
    draw = ImageDraw.Draw(base)
    draw.text((70, 108), "Mai puține", font=F["b92"], fill=INK, anchor="la")
    draw.text((70, 215), "surprize.", font=F["b92"], fill=GREEN, anchor="la")
    diapers = framed_screen(screens["diapers"], (390, 680), y_bias=0.18)
    formula = framed_screen(screens["formula"], (390, 680), y_bias=0.10)
    reports = framed_screen(screens["reports"], (390, 680), y_bias=0.13)
    paste_center(base, diapers, (285, 790), angle=-4)
    paste_center(base, formula, (760, 830), angle=4)
    paste_center(base, reports, (530, 1245), angle=0)
    panel(base, (105, 1570, 975, 1760), "Stocuri + raport PDF", "ce folosești zilnic și ce arăți la control, în același jurnal.", GREEN, "PDF")
    return base


def scene_cta(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = cover(screens["dashboard-tools"].filter(ImageFilter.GaussianBlur(14)), (WIDTH, HEIGHT), y_bias=0.28)
    base.alpha_composite(Image.new("RGBA", (WIDTH, HEIGHT), (255, 255, 255, 224)))
    draw = ImageDraw.Draw(base)
    app_logo = logo(260)
    paste(base, app_logo, ((WIDTH - app_logo.width) // 2, 170))
    draw.text((WIDTH // 2, 555), "Bebelul Meu PRO", font=F["b78"], fill=INK, anchor="mm")
    draw_wrapped(draw, (WIDTH // 2 - 405, 680), "Pentru părinți care vor ordine, nu încă o listă de ținut minte.", F["s48"], 810, fill=TEAL_DARK, gap=9)
    panel(base, (145, 940, 935, 1136), "Începi simplu", "adaugi copilul și urmărești rutina din prima zi", TEAL, "+")
    panel(base, (145, 1175, 935, 1371), "Ai PRO activ", "funcțiile avansate sunt gata când ai nevoie", BLUE, "P")
    draw.rounded_rectangle((145, 1505, 935, 1638), radius=46, fill=INK)
    draw.text((WIDTH // 2, 1572), "Deschide bebelulmeu.ro", font=F["b56"], fill=WHITE, anchor="mm")
    draw.text((WIDTH // 2, 1765), "Informațiile din aplicație nu înlocuiesc sfatul medicului.", font=F["r26"], fill=MUTED, anchor="mm")
    return base


def build_scenes(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> list[Scene]:
    spec = [
        ("hook", 0.0, 4.0, scene_hook, "Cât a mâncat? Când a dormit? Nu mai scrola prin chat la trei dimineața.", "Facebook thumb-stopping night hook."),
        ("solution", 4.0, 8.6, scene_solution, "Bebelul Meu PRO pune rutina bebelușului într-un singur loc.", "One-journal promise."),
        ("fast", 8.6, 13.4, scene_fast, "Adaugi rapid hrană, temperatură, scutece și stocuri.", "Fast everyday actions."),
        ("health", 13.4, 18.2, scene_health, "Când întreabă medicul, ai datele la îndemână.", "Doctor context."),
        ("stock-report", 18.2, 23.2, scene_stock_report, "Stocuri și raport PDF, fără calcule în plus.", "Inventory and reporting."),
        ("cta", 23.2, 28.0, scene_cta, "Bebelul Meu PRO. Ordine pentru primele luni.", "CTA."),
    ]
    return [Scene(slug, start, end, builder(screens, assets), caption, notes) for slug, start, end, builder, caption, notes in spec]


def zoomed(scene: Image.Image, progress: float, strength: float = 0.018) -> Image.Image:
    p = ease(progress)
    z = 1.0 + strength * p
    resized = scene.resize((int(WIDTH * z), int(HEIGHT * z)), Image.Resampling.BICUBIC)
    x = int((resized.width - WIDTH) * 0.5)
    y = int((resized.height - HEIGHT) * (0.48 + 0.09 * math.sin(p * math.pi)))
    return resized.crop((x, y, x + WIDTH, y + HEIGHT))


def frame_at(t: float, scenes: list[Scene]) -> Image.Image:
    idx = len(scenes) - 1
    for i, scene in enumerate(scenes):
        if scene.start <= t < scene.end:
            idx = i
            break
    scene = scenes[idx]
    frame = zoomed(scene.image, (t - scene.start) / (scene.end - scene.start))
    transition = 0.36
    if idx < len(scenes) - 1 and scene.end - t < transition:
        amount = ease((transition - (scene.end - t)) / transition)
        frame = Image.blend(frame, zoomed(scenes[idx + 1].image, 0.0), amount)
    return frame.convert("RGB")


def render_video(out_dir: Path, scenes: list[Scene], audio_path: Path | None) -> Path:
    tmp = out_dir / "_video_no_audio.mp4"
    final = out_dir / VIDEO_NAME
    total_duration = scenes[-1].end
    total_frames = int(total_duration * FPS)
    writer = cv2.VideoWriter(str(tmp), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (WIDTH, HEIGHT))
    if not writer.isOpened():
        raise RuntimeError("Could not open cv2 video writer")

    for frame_no in range(total_frames):
        frame = frame_at(frame_no / FPS, scenes)
        writer.write(cv2.cvtColor(np.array(frame), cv2.COLOR_RGB2BGR))
        if frame_no % (FPS * 4) == 0:
            print(f"Rendered {frame_no}/{total_frames} frames")
    writer.release()

    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        shutil.copyfile(tmp, final)
        return final

    if audio_path and audio_path.exists():
        fade_out_start = max(0.0, total_duration - 1.3)
        cmd = [
            ffmpeg,
            "-y",
            "-i",
            str(tmp),
            "-stream_loop",
            "-1",
            "-i",
            str(audio_path),
            "-t",
            f"{total_duration:.3f}",
            "-filter_complex",
            f"[1:a]volume=0.18,afade=t=in:st=0:d=0.7,afade=t=out:st={fade_out_start:.2f}:d=1.2[a]",
            "-map",
            "0:v",
            "-map",
            "[a]",
            "-c:v",
            "libx264",
            "-profile:v",
            "high",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "17",
            "-preset",
            "medium",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-movflags",
            "+faststart",
            str(final),
        ]
    else:
        cmd = [
            ffmpeg,
            "-y",
            "-i",
            str(tmp),
            "-an",
            "-c:v",
            "libx264",
            "-profile:v",
            "high",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "17",
            "-preset",
            "medium",
            "-movflags",
            "+faststart",
            str(final),
        ]
    subprocess.run(cmd, check=True)
    tmp.unlink(missing_ok=True)
    return final


def srt_time(seconds: float) -> str:
    ms = int(round((seconds - int(seconds)) * 1000))
    total = int(seconds)
    h = total // 3600
    m = (total % 3600) // 60
    s = total % 60
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_text_assets(out_dir: Path, scenes: list[Scene], video: Path, asset_dir: Path, screens_dir: Path, audio: Path | None) -> dict[str, Path]:
    captions = out_dir / "captions.ro.srt"
    script = out_dir / "script.ro.txt"
    storyboard = out_dir / "storyboard.json"
    primary = out_dir / "facebook-post-copy.ro.txt"

    srt_lines: list[str] = []
    script_lines: list[str] = []
    for index, scene in enumerate(scenes, 1):
        srt_lines.extend([str(index), f"{srt_time(scene.start)} --> {srt_time(scene.end)}", scene.caption, ""])
        script_lines.append(f"{scene.start:04.1f}-{scene.end:04.1f}s | {scene.caption}")
    captions.write_text("\n".join(srt_lines), encoding="utf-8")
    script.write_text("\n".join(script_lines) + "\n", encoding="utf-8")
    primary.write_text(
        "Cât a mâncat? Când a dormit? Ce doză urmează?\n"
        "Bebelul Meu PRO pune rutina bebelușului într-un singur loc: hrană, somn, scutece, temperatură, tratamente, stocuri și rapoarte.\n\n"
        "Deschide bebelulmeu.ro\n",
        encoding="utf-8",
    )
    storyboard.write_text(
        json.dumps(
            {
                "title": "Bebelul Meu PRO - Facebook careflow ad",
                "format": "vertical 9:16, 1080x1920, 30fps",
                "durationSeconds": scenes[-1].end,
                "video": str(video),
                "audio": str(audio) if audio else None,
                "sourceScreens": str(screens_dir),
                "imagegenAssets": str(asset_dir),
                "approach": "Clip nou pentru Facebook Reels/Stories: hook de noapte, problema notitelor/chatului, dovada de produs si CTA.",
                "scenes": [
                    {"slug": scene.slug, "start": scene.start, "end": scene.end, "caption": scene.caption, "notes": scene.notes}
                    for scene in scenes
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    return {"captions": captions, "script": script, "storyboard": storyboard, "postCopy": primary}


def make_contact_sheet(out_dir: Path, scenes: list[Scene]) -> Path:
    cols, rows = 2, 3
    thumb_w, thumb_h = 270, 480
    sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 48)), "white")
    draw = ImageDraw.Draw(sheet)
    for index, scene in enumerate(scenes):
        thumb = scene.image.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x = (index % cols) * thumb_w
        y = (index // cols) * (thumb_h + 48) + 36
        sheet.paste(thumb, (x, y))
        draw.text((x + 12, y - 29), f"{scene.start:04.1f}s  {scene.slug}", font=F["r26"], fill=(20, 31, 54))
    path = out_dir / "contact-sheet.jpg"
    sheet.save(path, quality=92)
    return path


def make_thumbnail(out_dir: Path, scenes: list[Scene]) -> Path:
    path = out_dir / "thumbnail.jpg"
    scenes[0].image.convert("RGB").save(path, quality=94)
    return path


def capture_screens(screens_dir: Path, base_url: str) -> None:
    script = ROOT / "scripts" / "capture-pro-launch-screens.js"
    subprocess.run(["node", str(script), str(screens_dir), base_url], cwd=ROOT, check=True)


def default_out_dir() -> Path:
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M")
    return ROOT / "marketing" / f"facebook-careflow-{stamp}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate a Facebook-ready marketing video for Bebelul Meu PRO.")
    parser.add_argument("--base-url", default="http://127.0.0.1:4200")
    parser.add_argument("--out-dir", default=None)
    parser.add_argument("--asset-dir", default=str(ROOT / "marketing" / "facebook-careflow-assets"))
    parser.add_argument("--skip-capture", action="store_true")
    parser.add_argument("--audio", default=str(ROOT / "marketing-assets" / "audio" / "mixkit-a-happy-child-532.mp3"))
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve() if args.out_dir else default_out_dir()
    screens_dir = out_dir / "source-pro-screens"
    asset_dir = Path(args.asset_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    screens_dir.mkdir(parents=True, exist_ok=True)

    if not args.skip_capture:
        print(f"Capturing fresh PRO screens from {args.base_url}")
        capture_screens(screens_dir, args.base_url)

    screens = load_screens(screens_dir)
    assets = load_assets(asset_dir)
    scenes = build_scenes(screens, assets)
    audio = Path(args.audio).resolve() if args.audio else None
    video = render_video(out_dir, scenes, audio if audio and audio.exists() else None)
    thumbnail = make_thumbnail(out_dir, scenes)
    contact = make_contact_sheet(out_dir, scenes)
    text_assets = write_text_assets(out_dir, scenes, video, asset_dir, screens_dir, audio if audio and audio.exists() else None)

    print(
        json.dumps(
            {
                "video": str(video),
                "thumbnail": str(thumbnail),
                "contactSheet": str(contact),
                **{key: str(value) for key, value in text_assets.items()},
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
