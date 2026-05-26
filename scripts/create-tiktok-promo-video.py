# -*- coding: utf-8 -*-
from __future__ import annotations

import math
import shutil
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "marketing" / "tiktok" / "00-bebelulmeu-promo"
WIDTH = 1080
HEIGHT = 1920
FPS = 24
DURATION = 15.6
TRANSITION = 0.32

TMP_VIDEO = OUT_DIR / "bebelulmeu_promo_ro_tmp.mp4"
VIDEO_OUT = OUT_DIR / "bebelulmeu_promo_ro.mp4"
COVER_OUT = OUT_DIR / "cover.ro.jpg"
CONTACT_OUT = OUT_DIR / "contact-sheet.ro.jpg"

ASSETS = {
    "logo": ROOT / "src" / "assets" / "icons" / "appHeader.png",
    "overview": ROOT / "marketing" / "tiktok" / "01-overview" / "cover.ro.png",
    "sleep": ROOT / "marketing" / "tiktok" / "02-somn" / "cover.ro.png",
    "medicine": ROOT / "marketing" / "tiktok" / "03-medicamente" / "cover.ro.png",
    "diapers": ROOT / "marketing" / "tiktok" / "04-stocuri" / "cover.ro.png",
    "temperature": ROOT / "marketing" / "tiktok" / "05-temperatura" / "cover.ro.png",
    "growth": ROOT / "marketing" / "tiktok" / "06-crestere" / "cover.ro.png",
}

FONT_CANDIDATES = {
    "regular": [
        Path("C:/Windows/Fonts/segoeui.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
    ],
    "semibold": [
        Path("C:/Windows/Fonts/seguisb.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
    ],
    "bold": [
        Path("C:/Windows/Fonts/segoeuib.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf"),
    ],
}


def font_path(kind: str) -> Path:
    for candidate in FONT_CANDIDATES[kind]:
        if candidate.exists():
            return candidate
    return FONT_CANDIDATES["regular"][0]


def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(font_path(kind)), size=size)


F = {
    "r34": font("regular", 34),
    "r40": font("regular", 40),
    "r44": font("regular", 44),
    "r50": font("regular", 50),
    "s44": font("semibold", 44),
    "s52": font("semibold", 52),
    "s60": font("semibold", 60),
    "b60": font("bold", 60),
    "b72": font("bold", 72),
    "b84": font("bold", 84),
    "b96": font("bold", 96),
}

INK = (20, 31, 54, 255)
MUTED = (88, 104, 130, 255)
TEAL = (12, 173, 174, 255)
MINT = (91, 217, 181, 255)
PINK = (238, 23, 139, 255)
BLUE = (37, 99, 235, 255)
AMBER = (245, 158, 11, 255)
RED = (229, 57, 53, 255)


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


def alpha_paste(base: Image.Image, img: Image.Image, xy: tuple[int, int]) -> None:
    base.alpha_composite(img, xy)


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def rounded(img: Image.Image, radius: int) -> Image.Image:
    out = img.copy().convert("RGBA")
    out.putalpha(rounded_mask(out.size, radius))
    return out


def shadow(base: Image.Image, box: tuple[int, int, int, int], radius: int, blur: int, alpha: int) -> None:
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.rounded_rectangle(box, radius=radius, fill=(0, 0, 0, alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(layer)


def background(accent: tuple[int, int, int, int], second: tuple[int, int, int, int] = (255, 250, 252, 255)) -> Image.Image:
    y = np.linspace(0.0, 1.0, HEIGHT, dtype=np.float32)[:, None]
    top = np.array([255, 255, 255, 255], dtype=np.float32)
    bottom = np.array(second, dtype=np.float32)
    grad = top * (1 - y) + bottom * y
    arr = np.repeat(grad[:, None, :], WIDTH, axis=1).astype(np.uint8)
    img = Image.fromarray(arr, "RGBA")
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    draw.ellipse((-260, 260, 500, 1030), fill=accent[:3] + (38,))
    draw.ellipse((610, 980, 1320, 1770), fill=(130, 223, 205, 40))
    draw.ellipse((650, 60, 1250, 660), fill=(116, 182, 255, 28))
    layer = layer.filter(ImageFilter.GaussianBlur(34))
    img.alpha_composite(layer)
    return img


def draw_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill=INK,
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
        stroke_fill=(255, 255, 255, 210),
    )


def draw_multiline(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    lines: list[str],
    fnt: ImageFont.FreeTypeFont,
    fill=INK,
    line_gap: int = 12,
    anchor_center: bool = True,
) -> None:
    heights = [draw.textbbox((0, 0), line, font=fnt)[3] for line in lines]
    total = sum(heights) + line_gap * (len(lines) - 1)
    y = xy[1] - total // 2 if anchor_center else xy[1]
    for line, h in zip(lines, heights):
        anchor = "mt" if anchor_center else "lt"
        x = xy[0] if anchor_center else xy[0]
        draw_text(draw, (x, y), line, fnt, fill=fill, anchor=anchor)
        y += h + line_gap


def pill(
    base: Image.Image,
    xy: tuple[int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill=(255, 255, 255, 240),
    outline=(220, 229, 242, 255),
    text_fill=INK,
    pad_x=30,
    pad_y=16,
) -> None:
    draw = ImageDraw.Draw(base)
    bbox = draw.textbbox((0, 0), text, font=fnt)
    w = bbox[2] - bbox[0] + pad_x * 2
    h = bbox[3] - bbox[1] + pad_y * 2
    x = xy[0] - w // 2
    y = xy[1] - h // 2
    shadow(base, (x, y, x + w, y + h), h // 2, 14, 35)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=fill, outline=outline, width=3)
    draw_text(draw, xy, text, fnt, fill=text_fill)


def feature_card(base: Image.Image, x: int, y: int, title: str, body: str, color) -> None:
    draw = ImageDraw.Draw(base)
    w, h = 850, 180
    shadow(base, (x, y, x + w, y + h), 34, 18, 42)
    draw.rounded_rectangle((x, y, x + w, y + h), radius=34, fill=(255, 255, 255, 245), outline=(225, 232, 244, 255), width=3)
    draw.ellipse((x + 34, y + 46, x + 108, y + 120), fill=color)
    draw.line((x + 56, y + 86, x + 72, y + 104, x + 98, y + 66), fill=(255, 255, 255, 255), width=10, joint="curve")
    draw_text(draw, (x + 140, y + 66), title, F["s52"], anchor="lm")
    draw_text(draw, (x + 140, y + 124), body, F["r40"], fill=MUTED, anchor="lm")


def phone(base: Image.Image, source: Image.Image, box: tuple[int, int, int, int], crop_y=0.45, radius=58) -> None:
    x1, y1, x2, y2 = box
    w = x2 - x1
    h = y2 - y1
    shadow(base, (x1 - 4, y1 - 4, x2 + 4, y2 + 4), radius, 22, 75)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((x1, y1, x2, y2), radius=radius, fill=(12, 22, 41, 255))
    draw.rounded_rectangle((x1 + 13, y1 + 13, x2 - 13, y2 - 13), radius=radius - 16, fill=(255, 255, 255, 255))
    inner = cover(source, (w - 36, h - 36), y_bias=crop_y, zoom=1.0)
    alpha_paste(base, rounded(inner, radius - 20), (x1 + 18, y1 + 18))


def logo_image(size: int) -> Image.Image:
    logo = load_rgba(ASSETS["logo"])
    return contain(logo, (size, size))


def scene_hook() -> Image.Image:
    bg = cover(load_rgba(ASSETS["overview"]), (WIDTH, HEIGHT), y_bias=0.2, zoom=1.08).filter(ImageFilter.GaussianBlur(12))
    veil = Image.new("RGBA", (WIDTH, HEIGHT), (255, 249, 252, 205))
    bg.alpha_composite(veil)
    draw = ImageDraw.Draw(bg)
    logo = logo_image(255)
    alpha_paste(bg, logo, ((WIDTH - logo.width) // 2, 165))
    draw_multiline(
        draw,
        (WIDTH // 2, 565),
        ["Încă notezi totul", "în conversații?"],
        F["b84"],
        fill=INK,
        line_gap=18,
    )
    pill(bg, (WIDTH // 2, 800), "Bebelul Meu", F["b72"], fill=(255, 255, 255, 245), outline=(181, 237, 226, 255), text_fill=TEAL)
    draw_multiline(
        draw,
        (WIDTH // 2, 990),
        ["Un loc calm pentru", "rutina bebelușului."],
        F["s52"],
        fill=(46, 62, 88, 255),
        line_gap=10,
    )
    pill(bg, (WIDTH // 2, 1280), "bebelulmeu.ro", F["s52"], fill=(20, 31, 54, 255), outline=(20, 31, 54, 255), text_fill=(255, 255, 255, 255))
    return bg


def scene_overview() -> Image.Image:
    bg = background(PINK, (255, 241, 248, 255))
    draw = ImageDraw.Draw(bg)
    draw_text(draw, (70, 145), "Mese, somn, scutece,", F["b72"], anchor="lm")
    draw_text(draw, (70, 226), "temperatură.", F["b72"], fill=PINK, anchor="lm")
    phone(bg, load_rgba(ASSETS["overview"]), (165, 350, 915, 1695), crop_y=0.2)
    pill(bg, (270, 1760), "azi", F["s44"], fill=(255, 255, 255, 245), outline=(255, 195, 226, 255), text_fill=PINK)
    pill(bg, (540, 1760), "rapid", F["s44"], fill=(255, 255, 255, 245), outline=(188, 236, 228, 255), text_fill=TEAL)
    pill(bg, (810, 1760), "clar", F["s44"], fill=(255, 255, 255, 245), outline=(191, 215, 255, 255), text_fill=BLUE)
    return bg


def scene_patterns() -> Image.Image:
    bg = background(BLUE, (241, 247, 255, 255))
    draw = ImageDraw.Draw(bg)
    draw_text(draw, (WIDTH // 2, 140), "Vezi tipare,", F["b84"], fill=INK)
    draw_text(draw, (WIDTH // 2, 230), "nu doar cifre.", F["b72"], fill=BLUE)
    phone(bg, load_rgba(ASSETS["sleep"]), (60, 405, 520, 1485), crop_y=0.27, radius=44)
    phone(bg, load_rgba(ASSETS["temperature"]), (560, 405, 1020, 1485), crop_y=0.24, radius=44)
    feature_card(bg, 115, 1585, "Somn + temperatură", "istoric util când întreabă medicul", BLUE)
    return bg


def scene_care() -> Image.Image:
    bg = background(MINT, (241, 255, 250, 255))
    draw = ImageDraw.Draw(bg)
    draw_multiline(
        draw,
        (WIDTH // 2, 165),
        ["Stocuri și tratamente", "în același loc."],
        F["b72"],
        fill=INK,
        line_gap=12,
    )
    phone(bg, load_rgba(ASSETS["medicine"]), (90, 370, 535, 1520), crop_y=0.35, radius=42)
    phone(bg, load_rgba(ASSETS["diapers"]), (545, 370, 990, 1520), crop_y=0.33, radius=42)
    feature_card(bg, 115, 1620, "Mai puține căutări", "doze, scutece, lapte praf, note", TEAL)
    return bg


def scene_growth() -> Image.Image:
    bg = background(AMBER, (255, 250, 239, 255))
    draw = ImageDraw.Draw(bg)
    draw_text(draw, (WIDTH // 2, 145), "Creșterea urmărită", F["b84"], fill=INK)
    draw_text(draw, (WIDTH // 2, 232), "cu grafice OMS.", F["b72"], fill=AMBER)
    phone(bg, load_rgba(ASSETS["growth"]), (155, 365, 925, 1565), crop_y=0.28)
    pill(bg, (WIDTH // 2, 1685), "greutate • înălțime • evoluție", F["s44"], fill=(255, 255, 255, 245), outline=(251, 213, 146, 255), text_fill=(149, 83, 12, 255))
    draw_text(draw, (WIDTH // 2, 1805), "Informațiile nu înlocuiesc sfatul medicului.", F["r34"], fill=MUTED)
    return bg


def scene_cta() -> Image.Image:
    bg = background(TEAL, (241, 255, 253, 255))
    draw = ImageDraw.Draw(bg)
    logo = logo_image(330)
    alpha_paste(bg, logo, ((WIDTH - logo.width) // 2, 170))
    draw_text(draw, (WIDTH // 2, 610), "Bebelul Meu", F["b96"], fill=INK)
    draw_multiline(
        draw,
        (WIDTH // 2, 800),
        ["Jurnalul calm", "al bebelușului."],
        F["b72"],
        fill=TEAL,
        line_gap=14,
    )
    feature_card(bg, 115, 1030, "Rutina de azi", "mese, somn, scutece, temperatură", PINK)
    feature_card(bg, 115, 1265, "Context pentru mâine", "creștere, tratamente, resurse", BLUE)
    pill(bg, (WIDTH // 2, 1645), "Deschide bebelulmeu.ro", F["b60"], fill=(20, 31, 54, 255), outline=(20, 31, 54, 255), text_fill=(255, 255, 255, 255), pad_x=42, pad_y=18)
    return bg


SCENE_BUILDERS = [
    (0.0, 2.5, scene_hook),
    (2.5, 5.1, scene_overview),
    (5.1, 7.7, scene_patterns),
    (7.7, 10.3, scene_care),
    (10.3, 12.9, scene_growth),
    (12.9, DURATION, scene_cta),
]


def zoomed(scene: Image.Image, local_t: float, strength: float = 0.018) -> Image.Image:
    z = 1.0 + strength * ease(local_t)
    nw = int(WIDTH * z)
    nh = int(HEIGHT * z)
    resized = scene.resize((nw, nh), Image.Resampling.BICUBIC)
    x = (nw - WIDTH) // 2
    y = (nh - HEIGHT) // 2
    return resized.crop((x, y, x + WIDTH, y + HEIGHT))


def frame_at(t: float, scenes: list[Image.Image]) -> Image.Image:
    index = 0
    for i, (start, end, _) in enumerate(SCENE_BUILDERS):
        if start <= t < end or i == len(SCENE_BUILDERS) - 1:
            index = i
            break
    start, end, _ = SCENE_BUILDERS[index]
    current = zoomed(scenes[index], (t - start) / (end - start))
    if index < len(scenes) - 1 and end - t < TRANSITION:
        next_start, next_end, _ = SCENE_BUILDERS[index + 1]
        amount = ease((TRANSITION - (end - t)) / TRANSITION)
        incoming = zoomed(scenes[index + 1], (t - next_start) / (next_end - next_start))
        current = Image.blend(current, incoming, amount)
    return current.convert("RGB")


def encode_video() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    scenes = [builder() for _, _, builder in SCENE_BUILDERS]
    scenes[0].convert("RGB").save(COVER_OUT, quality=94)

    writer = cv2.VideoWriter(
        str(TMP_VIDEO),
        cv2.VideoWriter_fourcc(*"mp4v"),
        FPS,
        (WIDTH, HEIGHT),
    )
    if not writer.isOpened():
        raise RuntimeError("Could not open video writer.")

    total_frames = int(DURATION * FPS)
    for frame_no in range(total_frames):
        t = frame_no / FPS
        frame = frame_at(t, scenes)
        bgr = cv2.cvtColor(np.array(frame), cv2.COLOR_RGB2BGR)
        writer.write(bgr)
    writer.release()


def transcode() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        shutil.copyfile(TMP_VIDEO, VIDEO_OUT)
        return
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(TMP_VIDEO),
        "-an",
        "-c:v",
        "libx264",
        "-profile:v",
        "high",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-preset",
        "medium",
        "-r",
        str(FPS),
        str(VIDEO_OUT),
    ]
    subprocess.run(cmd, check=True)


def make_contact_sheet() -> None:
    cap = cv2.VideoCapture(str(VIDEO_OUT))
    fps = cap.get(cv2.CAP_PROP_FPS) or FPS
    times = [0.5, 3.0, 5.7, 8.4, 11.0, 13.8]
    thumbs: list[tuple[float, Image.Image]] = []
    for t in times:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(t * fps))
        ok, frame = cap.read()
        if not ok:
            continue
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        thumbs.append((t, Image.fromarray(rgb).resize((270, 480), Image.Resampling.LANCZOS)))
    cap.release()

    sheet = Image.new("RGB", (810, 1012), "white")
    draw = ImageDraw.Draw(sheet)
    for i, (t, thumb) in enumerate(thumbs):
        x = (i % 3) * 270
        y = (i // 3) * 506 + 26
        sheet.paste(thumb, (x, y))
        draw.text((x + 10, y - 21), f"{t:.1f}s", fill=(20, 31, 54))
    sheet.save(CONTACT_OUT, quality=92)


def main() -> None:
    encode_video()
    transcode()
    make_contact_sheet()
    print(VIDEO_OUT)
    print(COVER_OUT)
    print(CONTACT_OUT)


if __name__ == "__main__":
    main()
