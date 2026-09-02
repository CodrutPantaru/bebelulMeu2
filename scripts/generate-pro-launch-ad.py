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
FPS = 24
VIDEO_NAME = "bebelul-meu-pro-launch-ad-ro.mp4"

INK = (14, 24, 44, 255)
MUTED = (86, 99, 121, 255)
WHITE = (255, 255, 255, 255)
TEAL = (0, 148, 136, 255)
TEAL_DARK = (0, 112, 103, 255)
BLUE = (39, 104, 238, 255)
ROSE = (224, 40, 120, 255)
AMBER = (232, 145, 31, 255)
GREEN = (28, 157, 91, 255)
PURPLE = (130, 62, 225, 255)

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
    "r28": font("regular", 28),
    "r30": font("regular", 30),
    "r34": font("regular", 34),
    "r38": font("regular", 38),
    "r42": font("regular", 42),
    "s30": font("semibold", 30),
    "s34": font("semibold", 34),
    "s40": font("semibold", 40),
    "s48": font("semibold", 48),
    "s56": font("semibold", 56),
    "b54": font("bold", 54),
    "b64": font("bold", 64),
    "b74": font("bold", 74),
    "b86": font("bold", 86),
    "b96": font("bold", 96),
    "b112": font("bold", 112),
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


def mask_round(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def rounded(img: Image.Image, radius: int) -> Image.Image:
    out = img.copy().convert("RGBA")
    out.putalpha(mask_round(out.size, radius))
    return out


def shadow(base: Image.Image, box: tuple[int, int, int, int], radius: int = 36, blur: int = 24, alpha: int = 36) -> None:
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    x1, y1, x2, y2 = box
    draw.rounded_rectangle((x1, y1 + 10, x2, y2 + 10), radius=radius, fill=(0, 0, 0, alpha))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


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
            stroke_fill=(255, 255, 255, 170),
        )
        cursor += text_size(draw, line, fnt)[1] + gap
    return cursor


def draw_wrapped(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    width: int,
    fill=INK,
    gap: int = 10,
    stroke: int = 0,
) -> int:
    return draw_lines(draw, xy, wrap(draw, text, fnt, width), fnt, fill=fill, gap=gap, stroke=stroke)


def soft_background(top=(253, 253, 255), bottom=(239, 248, 248), accent=TEAL) -> Image.Image:
    y = np.linspace(0, 1, HEIGHT, dtype=np.float32)[:, None]
    top_arr = np.array([*top, 255], dtype=np.float32)
    bottom_arr = np.array([*bottom, 255], dtype=np.float32)
    arr = (top_arr * (1 - y) + bottom_arr * y).astype(np.uint8)
    img = Image.fromarray(np.repeat(arr[:, None, :], WIDTH, axis=1), "RGBA")
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    draw.polygon([(0, 1160), (WIDTH, 930), (WIDTH, HEIGHT), (0, HEIGHT)], fill=accent[:3] + (24,))
    draw.line((90, 350, 990, 120), fill=accent[:3] + (42,), width=6)
    draw.line((130, 1660, 940, 1465), fill=(255, 255, 255, 155), width=5)
    img.alpha_composite(layer)
    return img


def add_photo_readability(base: Image.Image, top_alpha: int = 235, bottom_alpha: int = 76) -> None:
    overlay = Image.new("RGBA", base.size, (255, 255, 255, 0))
    arr = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    for y in range(HEIGHT):
        t = y / max(1, HEIGHT - 1)
        alpha = int(top_alpha * max(0, 1 - t * 1.35) + bottom_alpha * max(0, t - 0.35))
        arr[y, :, :] = [255, 255, 255, max(0, min(255, alpha))]
    overlay = Image.fromarray(arr, "RGBA")
    base.alpha_composite(overlay)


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


def pill(base: Image.Image, xy: tuple[int, int], text: str, color=TEAL, fill=(255, 255, 255, 232), fnt=F["s34"]) -> None:
    draw = ImageDraw.Draw(base)
    tw, th = text_size(draw, text, fnt)
    x, y = xy
    w, h = tw + 48, th + 28
    shadow(base, (x, y, x + w, y + h), radius=h // 2, blur=14, alpha=22)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=fill, outline=color, width=2)
    draw.text((x + w // 2, y + h // 2 - 1), text, font=fnt, fill=color, anchor="mm")


def panel(base: Image.Image, box: tuple[int, int, int, int], title: str, body: str, color, label: str = "") -> None:
    draw = ImageDraw.Draw(base)
    x1, y1, x2, y2 = box
    shadow(base, box, radius=28, blur=22, alpha=30)
    draw.rounded_rectangle(box, radius=28, fill=(255, 255, 255, 242), outline=(225, 232, 240, 255), width=2)
    if label:
        draw.rounded_rectangle((x1 + 28, y1 + 30, x1 + 84, y1 + 86), radius=18, fill=color)
        draw.text((x1 + 56, y1 + 58), label, font=F["s30"], fill=WHITE, anchor="mm")
        tx = x1 + 108
    else:
        tx = x1 + 30
    draw.text((tx, y1 + 28), title, font=F["s40"], fill=INK, anchor="la")
    draw_wrapped(draw, (tx, y1 + 80), body, F["r30"], x2 - tx - 30, fill=MUTED, gap=5)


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
    assets = {}
    for name in ["hero-lifestyle", "trust-reporting"]:
        path = asset_dir / f"{name}.png"
        if not path.exists():
            raise FileNotFoundError(f"Missing generated image asset: {path}")
        assets[name] = load_rgba(path)
    return assets


def load_screens(screens_dir: Path) -> dict[str, Image.Image]:
    required = [
        "dashboard",
        "dashboard-tools",
        "feeding",
        "temperature",
        "treatments",
        "measurements",
        "reports",
        "diversificare",
        "teething",
        "development",
        "diapers",
        "formula",
    ]
    screens = {}
    for name in required:
        path = screens_dir / f"{name}.png"
        if not path.exists():
            raise FileNotFoundError(f"Missing screenshot: {path}")
        screens[name] = load_rgba(path)
    return screens


def scene_hook(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = cover(assets["hero-lifestyle"], (WIDTH, HEIGHT), y_bias=0.46)
    add_photo_readability(base, top_alpha=244, bottom_alpha=48)
    draw = ImageDraw.Draw(base)
    paste(base, logo(118), (70, 78))
    draw.text((210, 106), "Bebelul Meu", font=F["s48"], fill=INK, anchor="la")
    pill(base, (210, 170), "PRO activ", TEAL, fill=(255, 255, 255, 214), fnt=F["s30"])
    draw_lines(draw, (70, 320), ["Nu mai ține", "minte tot."], F["b96"], fill=INK, gap=16, stroke=1)
    draw_wrapped(
        draw,
        (74, 560),
        "Ține totul organizat: rutina, sănătatea și etapele care se schimbă repede.",
        F["s48"],
        780,
        fill=(39, 52, 75, 255),
        gap=8,
        stroke=1,
    )
    pill(base, (70, 745), "mese", TEAL, fill=(255, 255, 255, 228), fnt=F["s34"])
    pill(base, (255, 745), "somn", BLUE, fill=(255, 255, 255, 228), fnt=F["s34"])
    pill(base, (430, 745), "tratamente", ROSE, fill=(255, 255, 255, 228), fnt=F["s34"])
    return base


def scene_problem(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((255, 252, 252), (244, 250, 255), TEAL)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "Detaliile mici", font=F["b86"], fill=INK, anchor="la")
    draw.text((70, 205), "se adună repede.", font=F["b86"], fill=TEAL_DARK, anchor="la")

    questions = [
        ("03:10", "Cât a mâncat?"),
        ("06:50", "Când s-a trezit?"),
        ("08:00", "Ce doză urmează?"),
    ]
    for i, (time, question) in enumerate(questions):
        x = 70 + (i % 2) * 130
        y = 410 + i * 150
        panel(base, (x, y, x + 495, y + 124), time, question, [ROSE, BLUE, AMBER][i], "")

    phone = phone_frame(screens["dashboard"], (505, 1090), y_bias=0.10)
    paste_center(base, phone, (735, 1185), angle=3)
    panel(base, (78, 1125, 575, 1335), "Bebelul Meu PRO", "le pune în ordine, fără foi, chat-uri sau calcule separate.", TEAL, "OK")
    return base


def scene_daily(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((252, 255, 254), (238, 249, 248), BLUE)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "Rutina de azi,", font=F["b86"], fill=INK, anchor="la")
    draw.text((70, 205), "clară dintr-o privire.", font=F["b74"], fill=BLUE, anchor="la")
    phone = phone_frame(screens["feeding"], (580, 1250), y_bias=0.08)
    paste_center(base, phone, (665, 1110), angle=-2)
    panel(base, (62, 430, 495, 598), "Hrană", "alăptare, biberon și formulă", TEAL, "1")
    panel(base, (62, 635, 495, 803), "Somn", "durate, calitate și tipare", BLUE, "2")
    panel(base, (62, 840, 495, 1008), "Scutece", "istoric și stocuri", GREEN, "3")
    panel(base, (62, 1045, 495, 1213), "Temperatură", "valori și context", ROSE, "4")
    return base


def scene_health(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((255, 250, 252), (255, 243, 248), ROSE)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "Când contează", font=F["b86"], fill=INK, anchor="la")
    draw.text((70, 205), "exactitatea.", font=F["b86"], fill=ROSE, anchor="la")
    temp = phone_frame(screens["temperature"], (455, 1005), y_bias=0.05)
    treatments = phone_frame(screens["treatments"], (455, 1005), y_bias=0.08)
    paste_center(base, temp, (310, 1040), angle=-4)
    paste_center(base, treatments, (775, 1110), angle=4)
    panel(base, (104, 1560, 976, 1768), "Sănătate fără notițe pierdute", "doze, temperatură, vaccinuri și tratamente pe același fir.", ROSE, "i")
    return base


def scene_stages(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = soft_background((252, 252, 255), (244, 245, 255), PURPLE)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "PRO pentru etapele", font=F["b74"], fill=INK, anchor="la")
    draw.text((70, 195), "care se schimbă repede.", font=F["b64"], fill=PURPLE, anchor="la")
    diversification = framed_screen(screens["diversificare"], (360, 610), y_bias=0.02)
    teething = framed_screen(screens["teething"], (360, 610), y_bias=0.02)
    development = framed_screen(screens["development"], (360, 610), y_bias=0.02)
    paste_center(base, diversification, (285, 730), angle=-4)
    paste_center(base, teething, (780, 760), angle=4)
    paste_center(base, development, (535, 1238), angle=0)
    panel(base, (96, 1575, 984, 1768), "Diversificare, dentiție, dezvoltare", "tot ce apare treptat rămâne ușor de revăzut.", PURPLE, "P")
    return base


def scene_reports(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = cover(assets["trust-reporting"], (WIDTH, HEIGHT), y_bias=0.46)
    add_photo_readability(base, top_alpha=238, bottom_alpha=118)
    draw = ImageDraw.Draw(base)
    draw.text((70, 105), "La control,", font=F["b96"], fill=INK, anchor="la")
    draw.text((70, 215), "ai istoricul.", font=F["b96"], fill=TEAL_DARK, anchor="la")
    draw_wrapped(draw, (75, 355), "Raport PDF cu datele relevante, pregătit pentru discuții mai clare.", F["s48"], 820, fill=(43, 57, 80, 255), gap=8)
    reports = phone_frame(screens["reports"], (510, 1095), y_bias=0.14)
    paste_center(base, reports, (690, 1210), angle=3)
    panel(base, (74, 1190, 500, 1370), "Export", "istoric pentru hrană, somn, tratamente și măsurători", GREEN, "PDF")
    panel(base, (74, 1410, 500, 1590), "Clar", "nu presupuneri din memorie", BLUE, "OK")
    return base


def scene_cta(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> Image.Image:
    base = cover(screens["dashboard-tools"].filter(ImageFilter.GaussianBlur(14)), (WIDTH, HEIGHT), y_bias=0.28)
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (255, 255, 255, 222))
    base.alpha_composite(overlay)
    draw = ImageDraw.Draw(base)
    app_logo = logo(260)
    paste(base, app_logo, ((WIDTH - app_logo.width) // 2, 180))
    draw.text((WIDTH // 2, 555), "Bebelul Meu PRO", font=F["b86"], fill=INK, anchor="mm")
    draw_wrapped(
        draw,
        (WIDTH // 2 - 390, 680),
        "Jurnal complet pentru primele luni: rapid, organizat, pregătit pentru viața reală.",
        F["s48"],
        780,
        fill=TEAL_DARK,
        gap=9,
    )
    panel(base, (145, 930, 935, 1128), "Pornești simplu", "adaugi copilul și urmărești rutina din prima zi", TEAL, "+")
    panel(base, (145, 1165, 935, 1363), "Ai PRO activ", "funcțiile avansate sunt gata când ai nevoie de ele", BLUE, "P")
    draw.rounded_rectangle((145, 1500, 935, 1634), radius=46, fill=INK)
    draw.text((WIDTH // 2, 1567), "Deschide bebelulmeu.ro", font=F["b54"], fill=WHITE, anchor="mm")
    draw.text(
        (WIDTH // 2, 1762),
        "Informațiile din aplicație nu înlocuiesc sfatul medicului.",
        font=F["r28"],
        fill=MUTED,
        anchor="mm",
    )
    return base


def build_scenes(screens: dict[str, Image.Image], assets: dict[str, Image.Image]) -> list[Scene]:
    spec = [
        ("hook", 0.0, 4.6, scene_hook, "Când ai dormit puțin, nu trebuie să ții minte tot.", "Imagegen lifestyle hook."),
        ("problem", 4.6, 9.1, scene_problem, "Bebelul Meu PRO pune rutina copilului într-un singur loc.", "Problem-to-solution bridge."),
        ("daily", 9.1, 14.0, scene_daily, "Hrană, somn, scutece și temperatură, clare dintr-o privire.", "Daily tracking proof."),
        ("health", 14.0, 18.8, scene_health, "Tratamente, doze și vaccinuri rămân în istoricul corect.", "Health and accuracy."),
        ("stages", 18.8, 24.1, scene_stages, "Diversificare, dentiție și dezvoltare, pentru etapele care se schimbă repede.", "Pro growth features."),
        ("reports", 24.1, 30.0, scene_reports, "La control, vii cu raportul pregătit.", "Reports and trust."),
        ("cta", 30.0, 36.0, scene_cta, "Bebelul Meu PRO. Jurnal complet pentru primele luni.", "Final CTA."),
    ]
    return [Scene(slug, start, end, builder(screens, assets), caption, notes) for slug, start, end, builder, caption, notes in spec]


def zoomed(scene: Image.Image, progress: float, strength: float = 0.018) -> Image.Image:
    p = ease(progress)
    z = 1.0 + strength * p
    resized = scene.resize((int(WIDTH * z), int(HEIGHT * z)), Image.Resampling.BICUBIC)
    max_x = resized.width - WIDTH
    max_y = resized.height - HEIGHT
    x = int(max_x * 0.5)
    y = int(max_y * (0.46 + 0.10 * math.sin(p * math.pi)))
    return resized.crop((x, y, x + WIDTH, y + HEIGHT))


def frame_at(t: float, scenes: list[Scene]) -> Image.Image:
    idx = len(scenes) - 1
    for i, scene in enumerate(scenes):
        if scene.start <= t < scene.end:
            idx = i
            break
    scene = scenes[idx]
    frame = zoomed(scene.image, (t - scene.start) / (scene.end - scene.start))
    transition = 0.42
    if idx < len(scenes) - 1 and scene.end - t < transition:
        amount = ease((transition - (scene.end - t)) / transition)
        incoming = zoomed(scenes[idx + 1].image, 0)
        frame = Image.blend(frame, incoming, amount)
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
        fade_out_start = max(0.0, total_duration - 1.5)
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
            f"[1:a]volume=0.18,afade=t=in:st=0:d=0.8,afade=t=out:st={fade_out_start:.2f}:d=1.4[a]",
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
    srt = out_dir / "captions.ro.srt"
    script = out_dir / "script.ro.txt"
    storyboard = out_dir / "storyboard.json"

    srt_lines: list[str] = []
    script_lines: list[str] = []
    for index, scene in enumerate(scenes, 1):
        srt_lines.extend([str(index), f"{srt_time(scene.start)} --> {srt_time(scene.end)}", scene.caption, ""])
        script_lines.append(f"{scene.start:04.1f}-{scene.end:04.1f}s | {scene.caption}")

    srt.write_text("\n".join(srt_lines), encoding="utf-8")
    script.write_text("\n".join(script_lines) + "\n", encoding="utf-8")
    storyboard.write_text(
        json.dumps(
            {
                "title": "Bebelul Meu PRO - spot marketing refacut de la zero",
                "format": "vertical 9:16, 1080x1920, 24fps",
                "durationSeconds": scenes[-1].end,
                "video": str(video),
                "audio": str(audio) if audio else None,
                "sourceScreens": str(screens_dir),
                "imagegenAssets": str(asset_dir),
                "approach": "Concept nou: spot premium, hook emotional, PRO activ, dovezi reale din aplicatie si CTA clar.",
                "scenes": [
                    {
                        "slug": scene.slug,
                        "start": scene.start,
                        "end": scene.end,
                        "caption": scene.caption,
                        "notes": scene.notes,
                    }
                    for scene in scenes
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    return {"captions": srt, "script": script, "storyboard": storyboard}


def make_contact_sheet(out_dir: Path, scenes: list[Scene]) -> Path:
    cols, rows = 2, 4
    thumb_w, thumb_h = 270, 480
    sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 48)), "white")
    draw = ImageDraw.Draw(sheet)
    for index, scene in enumerate(scenes):
        thumb = scene.image.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x = (index % cols) * thumb_w
        y = (index // cols) * (thumb_h + 48) + 36
        sheet.paste(thumb, (x, y))
        draw.text((x + 12, y - 29), f"{scene.start:04.1f}s  {scene.slug}", font=F["r28"], fill=(20, 31, 54))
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
    return ROOT / "marketing" / f"pro-launch-zero-{stamp}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate a from-scratch PRO marketing launch ad for Bebelul Meu.")
    parser.add_argument("--base-url", default="http://127.0.0.1:4200")
    parser.add_argument("--out-dir", default=None)
    parser.add_argument("--asset-dir", default=str(ROOT / "marketing" / "pro-launch-zero-assets"))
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
