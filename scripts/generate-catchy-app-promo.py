#!/usr/bin/env python3
"""Build a fresh, product-led social promo for Bebelul Meu."""

from __future__ import annotations

import argparse
import json
import math
import os
import subprocess
import wave
from datetime import datetime
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


WIDTH = 1080
HEIGHT = 1920
FPS = 30
TRANSITION = 0.35
SCENE_DURATIONS = [4.0, 4.2, 4.1, 4.3, 5.1, 5.05]
TOTAL_DURATION = round(sum(SCENE_DURATIONS) - TRANSITION * (len(SCENE_DURATIONS) - 1), 2)

NAVY = "#102A43"
INK = "#183B56"
TEAL = "#169C99"
MINT = "#63D3A5"
CORAL = "#FF6B6B"
YELLOW = "#F6C85F"
BLUE = "#4D8DFF"
OFF_WHITE = "#F7FAFC"
WHITE = "#FFFFFF"
SOFT_BLUE = "#EAF2FF"
SOFT_CORAL = "#FFF0EE"

FONT_REGULAR = Path(r"C:\Windows\Fonts\segoeui.ttf")
FONT_BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens-dir", required=True, type=Path)
    parser.add_argument("--output-dir", required=True, type=Path)
    parser.add_argument(
        "--hero",
        default=Path("marketing/catchy-app-promo-assets/parent-baby-hero.png"),
        type=Path,
    )
    parser.add_argument(
        "--logo", default=Path("src/assets/icons/appHeader.png"), type=Path
    )
    parser.add_argument(
        "--audio",
        default=Path("marketing-assets/audio/mixkit-driving-ambition-32.mp3"),
        type=Path,
    )
    return parser.parse_args()


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_BOLD if bold else FONT_REGULAR), size)


def rgba(color: str, alpha: int = 255) -> tuple[int, int, int, int]:
    value = color.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def cover(image: Image.Image, size: tuple[int, int], centering=(0.5, 0.5)) -> Image.Image:
    return ImageOps.fit(image.convert("RGB"), size, Image.Resampling.LANCZOS, centering=centering)


def add_vertical_overlay(
    image: Image.Image,
    top: tuple[int, int, int, int],
    bottom: tuple[int, int, int, int],
) -> Image.Image:
    overlay = Image.new("RGBA", image.size)
    pixels = np.zeros((image.height, image.width, 4), dtype=np.uint8)
    for y in range(image.height):
        ratio = y / max(1, image.height - 1)
        pixels[y, :, :] = [
            int(top[channel] * (1 - ratio) + bottom[channel] * ratio)
            for channel in range(4)
        ]
    overlay = Image.fromarray(pixels, "RGBA")
    return Image.alpha_composite(image.convert("RGBA"), overlay)


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0], size[1]), radius=radius, fill=255)
    return mask


def paste_rounded(
    canvas: Image.Image,
    image: Image.Image,
    box: tuple[int, int, int, int],
    radius: int,
) -> None:
    x0, y0, x1, y1 = box
    fitted = cover(image, (x1 - x0, y1 - y0), centering=(0.5, 0.0)).convert("RGBA")
    canvas.paste(fitted, (x0, y0), rounded_mask(fitted.size, radius))


def draw_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    size: int,
    fill: str,
    *,
    bold: bool = False,
    spacing: int = 10,
    anchor: str | None = None,
    align: str = "left",
    stroke_width: int = 0,
    stroke_fill: str | None = None,
) -> None:
    draw.multiline_text(
        xy,
        text,
        font=font(size, bold),
        fill=fill,
        spacing=spacing,
        anchor=anchor,
        align=align,
        stroke_width=stroke_width,
        stroke_fill=stroke_fill,
    )


def fit_text_size(text: str, max_width: int, start: int, minimum: int, bold=True) -> int:
    probe = ImageDraw.Draw(Image.new("RGB", (4, 4)))
    for size in range(start, minimum - 1, -2):
        current = font(size, bold)
        if max(probe.textlength(line, font=current) for line in text.split("\n")) <= max_width:
            return size
    return minimum


def pill(
    canvas: Image.Image,
    xy: tuple[int, int],
    text: str,
    bg: str,
    fg: str,
    *,
    size: int = 30,
    pad_x: int = 24,
    pad_y: int = 13,
    border: str | None = None,
) -> tuple[int, int, int, int]:
    draw = ImageDraw.Draw(canvas)
    fnt = font(size, True)
    bounds = draw.textbbox((0, 0), text, font=fnt)
    width = bounds[2] - bounds[0] + pad_x * 2
    height = bounds[3] - bounds[1] + pad_y * 2
    x, y = xy
    draw.rounded_rectangle(
        (x, y, x + width, y + height),
        radius=height // 2,
        fill=bg,
        outline=border,
        width=2 if border else 0,
    )
    draw.text((x + width // 2, y + height // 2 - 1), text, font=fnt, fill=fg, anchor="mm")
    return (x, y, x + width, y + height)


def metric_callout(
    canvas: Image.Image,
    xy: tuple[int, int],
    eyebrow: str,
    value: str,
    accent: str,
    width: int = 330,
) -> None:
    x, y = xy
    height = 126
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((x + 8, y + 10, x + width + 8, y + height + 10), 24, fill=(16, 42, 67, 48))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(shadow)
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle((x, y, x + width, y + height), 24, fill=WHITE)
    draw.rounded_rectangle((x, y, x + 10, y + height), 5, fill=accent)
    draw_text(draw, (x + 32, y + 26), eyebrow.upper(), 22, "#587286", bold=True)
    draw_text(draw, (x + 32, y + 58), value, 39, NAVY, bold=True)


def make_phone(
    screenshot: Image.Image,
    inner_width: int,
    inner_height: int,
    *,
    crop_top: float = 0.0,
) -> Image.Image:
    outer_width = inner_width + 34
    outer_height = inner_height + 54
    phone = Image.new("RGBA", (outer_width, outer_height), (0, 0, 0, 0))
    pd = ImageDraw.Draw(phone)
    pd.rounded_rectangle((0, 0, outer_width - 1, outer_height - 1), 45, fill="#12212C")
    pd.rounded_rectangle((8, 8, outer_width - 9, outer_height - 9), 38, fill="#304454")

    src_ratio = screenshot.width / screenshot.height
    target_ratio = inner_width / inner_height
    if src_ratio > target_ratio:
        resized_height = inner_height
        resized_width = int(resized_height * src_ratio)
    else:
        resized_width = inner_width
        resized_height = int(resized_width / src_ratio)
    resized = screenshot.convert("RGB").resize((resized_width, resized_height), Image.Resampling.LANCZOS)
    max_y = max(0, resized_height - inner_height)
    y0 = min(max_y, int(max_y * crop_top))
    x0 = max(0, (resized_width - inner_width) // 2)
    visible = resized.crop((x0, y0, x0 + inner_width, y0 + inner_height)).convert("RGBA")
    phone.paste(visible, (17, 27), rounded_mask(visible.size, 31))
    notch_width = max(96, inner_width // 4)
    pd.rounded_rectangle(
        ((outer_width - notch_width) // 2, 13, (outer_width + notch_width) // 2, 31),
        10,
        fill="#12212C",
    )
    return phone


def place_phone(
    canvas: Image.Image,
    screenshot: Image.Image,
    xy: tuple[int, int],
    inner_width: int,
    inner_height: int,
    *,
    rotation: float = 0,
    crop_top: float = 0.0,
) -> None:
    phone = make_phone(screenshot, inner_width, inner_height, crop_top=crop_top)
    if rotation:
        phone = phone.rotate(rotation, Image.Resampling.BICUBIC, expand=True)
    x, y = xy
    shadow = Image.new("RGBA", phone.size, (0, 0, 0, 0))
    shadow.alpha_composite(phone)
    alpha = shadow.getchannel("A").filter(ImageFilter.GaussianBlur(24))
    shadow_color = Image.new("RGBA", phone.size, (10, 31, 45, 90))
    shadow_color.putalpha(alpha.point(lambda value: int(value * 0.38)))
    canvas.alpha_composite(shadow_color, (x + 12, y + 22))
    canvas.alpha_composite(phone, (x, y))


def load_screens(path: Path) -> dict[str, Image.Image]:
    required = [
        "dashboard",
        "dashboard-tools",
        "feeding",
        "temperature",
        "reports",
        "diversificare",
        "teething",
        "development",
    ]
    screens: dict[str, Image.Image] = {}
    missing: list[str] = []
    for name in required:
        file = path / f"{name}.png"
        if not file.exists():
            missing.append(str(file))
        else:
            screens[name] = Image.open(file).convert("RGB")
    if missing:
        raise FileNotFoundError("Missing screenshots:\n" + "\n".join(missing))
    return screens


def scene_hook(hero: Image.Image, logo: Image.Image) -> Image.Image:
    canvas = cover(hero, (WIDTH, HEIGHT), centering=(0.5, 0.42)).convert("RGBA")
    canvas = add_vertical_overlay(canvas, (7, 27, 42, 174), (7, 27, 42, 72))
    draw = ImageDraw.Draw(canvas)

    logo_small = cover(logo, (112, 112)).convert("RGBA")
    canvas.paste(logo_small, (72, 255), rounded_mask((112, 112), 56))
    draw_text(draw, (208, 276), "BEBELUL MEU", 35, WHITE, bold=True)
    draw_text(draw, (208, 323), "Jurnalul care ține pasul cu voi", 25, "#D8EEF0")

    title = "Ai 100 de lucruri\nde ținut minte."
    title_size = fit_text_size(title, 920, 88, 70)
    draw_text(draw, (72, 432), title, title_size, WHITE, bold=True, spacing=8)

    draw.rounded_rectangle((70, 690, 868, 786), 26, fill=rgba(CORAL, 238))
    draw_text(draw, (469, 738), "Ține minte o singură aplicație.", 38, WHITE, bold=True, anchor="mm")

    x = 72
    for label, bg, fg in [
        ("HRĂNIRE", YELLOW, NAVY),
        ("SOMN", MINT, NAVY),
        ("TEMPERATURĂ", BLUE, WHITE),
    ]:
        bounds = pill(canvas, (x, 1550), label, bg, fg, size=25, pad_x=20, pad_y=12)
        x = bounds[2] + 12

    draw_text(draw, (72, 1640), "Tot ce contează azi. Clar, la un loc.", 34, WHITE, bold=True)
    return canvas


def scene_dashboard(screens: dict[str, Image.Image]) -> Image.Image:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), rgba(OFF_WHITE))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, WIDTH, 32), fill=TEAL)
    draw_text(draw, (70, 248), "Ziua ei,\nîntr-o privire.", 78, NAVY, bold=True, spacing=2)
    draw_text(draw, (72, 432), "Fără foi. Fără mesaje căutate în grabă.", 31, "#587286")

    place_phone(canvas, screens["dashboard"], (246, 520), 554, 1200)
    metric_callout(canvas, (56, 1030), "Ultima masă", "acum 42 min", CORAL, 304)
    metric_callout(canvas, (716, 1265), "Somn", "10h 05m", BLUE, 300)
    metric_callout(canvas, (62, 1502), "Scutec", "acum 1h", TEAL, 294)
    return canvas


def scene_quick(screens: dict[str, Image.Image]) -> Image.Image:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), rgba(SOFT_CORAL))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, 176, HEIGHT), fill=CORAL)
    draw_text(draw, (232, 245), "O vezi.\nO notezi. Gata.", 76, NAVY, bold=True, spacing=2)
    draw_text(draw, (234, 430), "Activitățile intră în jurnal în câteva secunde.", 30, "#587286")

    place_phone(canvas, screens["feeding"], (394, 575), 516, 1117, rotation=-1.2)

    steps = [("1", "ALEGI"), ("2", "NOTEZI"), ("3", "SALVAT")]
    y = 820
    for number, label in steps:
        draw.ellipse((56, y, 142, y + 86), fill=YELLOW)
        draw_text(draw, (99, y + 43), number, 38, NAVY, bold=True, anchor="mm")
        draw_text(draw, (205, y + 43), label, 28, NAVY, bold=True, anchor="lm")
        if number != "3":
            draw.rounded_rectangle((95, y + 100, 103, y + 142), 4, fill=rgba(NAVY, 90))
        y += 206

    pill(canvas, (230, 1700), "HRĂNIRE • SOMN • SCUTEC", NAVY, WHITE, size=27, pad_x=26, pad_y=16)
    return canvas


def scene_history(screens: dict[str, Image.Image]) -> Image.Image:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), rgba(NAVY))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, WIDTH, 32), fill=YELLOW)
    pill(canvas, (72, 238), "ISTORIC CLAR", YELLOW, NAVY, size=24, pad_x=22, pad_y=12)
    draw_text(draw, (70, 328), "Când ceva se schimbă,\nai datele la îndemână.", 67, WHITE, bold=True, spacing=4)
    draw_text(draw, (72, 507), "Temperaturi, evoluție și rapoarte organizate.", 29, "#C6DCE8")

    place_phone(canvas, screens["temperature"], (40, 650), 448, 970, rotation=-1.8)
    place_phone(canvas, screens["reports"], (555, 650), 448, 970, rotation=1.8)

    pill(canvas, (92, 1645), "TEMPERATURĂ", WHITE, NAVY, size=25, pad_x=22, pad_y=13)
    pill(canvas, (650, 1645), "RAPOARTE PRO", CORAL, WHITE, size=25, pad_x=22, pad_y=13)
    draw_text(draw, (70, 1750), "Urmărești. Compari. Explici mai ușor.", 33, WHITE, bold=True)
    return canvas


def scene_growth(screens: dict[str, Image.Image]) -> Image.Image:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), rgba(OFF_WHITE))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, WIDTH, 32), fill=CORAL)
    pill(canvas, (72, 238), "CU PRO", CORAL, WHITE, size=24, pad_x=22, pad_y=12)
    draw_text(draw, (70, 328), "Nu urmărești doar ziua.\nVezi cum crește.", 70, NAVY, bold=True, spacing=4)
    draw_text(draw, (72, 510), "Diversificare, dentiție și dezvoltare, în ritmul ei.", 30, "#587286")

    place_phone(canvas, screens["diversificare"], (4, 690), 326, 706, rotation=-5.0)
    place_phone(canvas, screens["development"], (356, 628), 340, 736, rotation=0.0)
    place_phone(canvas, screens["teething"], (710, 690), 326, 706, rotation=5.0)

    pill(canvas, (68, 1510), "DIVERSIFICARE", MINT, NAVY, size=23, pad_x=20, pad_y=12)
    pill(canvas, (401, 1510), "DEZVOLTARE", BLUE, WHITE, size=23, pad_x=20, pad_y=12)
    pill(canvas, (735, 1510), "DENTIȚIE", YELLOW, NAVY, size=23, pad_x=20, pad_y=12)
    draw_text(draw, (540, 1694), "Mai puține presupuneri.\nMai multă claritate.", 48, NAVY, bold=True, anchor="mm", align="center", spacing=4)
    return canvas


def scene_cta(logo: Image.Image) -> Image.Image:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), rgba(OFF_WHITE))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, WIDTH, 130), fill=TEAL)
    draw.rectangle((0, 1710, WIDTH, HEIGHT), fill=NAVY)

    logo_large = cover(logo, (315, 315)).convert("RGBA")
    shadow_alpha = rounded_mask(logo_large.size, 158).filter(ImageFilter.GaussianBlur(20))
    shadow_alpha = shadow_alpha.point(lambda value: int(value * 0.23))
    shadow = Image.new("RGBA", logo_large.size, (12, 42, 67, 0))
    shadow.putalpha(shadow_alpha)
    canvas.alpha_composite(shadow, (395, 270))
    canvas.paste(logo_large, (382, 250), rounded_mask((315, 315), 158))

    draw_text(draw, (540, 640), "BEBELUL MEU", 76, NAVY, bold=True, anchor="mm")
    draw_text(
        draw,
        (540, 805),
        "Tot ce contează,\nîntr-un singur loc.",
        68,
        NAVY,
        bold=True,
        anchor="mm",
        align="center",
        spacing=6,
    )
    draw_text(
        draw,
        (540, 1015),
        "Începe cu funcțiile gratuite.\nDescoperă opțiunile PRO.",
        34,
        "#587286",
        anchor="mm",
        align="center",
        spacing=8,
    )

    draw.rounded_rectangle((118, 1160, 962, 1285), 34, fill=CORAL)
    draw_text(draw, (540, 1222), "DESCHIDE BEBELULMEU.RO", 39, WHITE, bold=True, anchor="mm")
    draw_text(draw, (540, 1380), "Direct din browser. Mereu la îndemână.", 31, NAVY, bold=True, anchor="mm")

    x = 163
    for label, color in [("HRĂNIRE", YELLOW), ("SOMN", MINT), ("CREȘTERE", BLUE)]:
        bounds = pill(canvas, (x, 1500), label, color, NAVY if color != BLUE else WHITE, size=24, pad_x=18, pad_y=12)
        x = bounds[2] + 14

    draw_text(draw, (540, 1815), "bebelulmeu.ro", 46, WHITE, bold=True, anchor="mm")
    return canvas


def write_sfx(path: Path) -> None:
    sample_rate = 44100
    total_samples = int(TOTAL_DURATION * sample_rate)
    audio = np.zeros(total_samples, dtype=np.float32)
    transition_times = []
    elapsed = 0.0
    for duration in SCENE_DURATIONS[:-1]:
        elapsed += duration - TRANSITION
        transition_times.append(elapsed)

    rng = np.random.default_rng(20260827)
    for index, start in enumerate(transition_times):
        begin = int(start * sample_rate)
        length = int(0.12 * sample_rate)
        t = np.arange(length) / sample_rate
        frequency = 980 + index * 85
        click = np.sin(2 * math.pi * frequency * t) * np.exp(-t * 28)
        noise = rng.normal(0, 1, length) * np.exp(-t * 34) * 0.18
        end = min(total_samples, begin + length)
        audio[begin:end] += (click + noise)[: end - begin] * 0.24

    audio = np.clip(audio, -0.95, 0.95)
    pcm = (audio * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(pcm.tobytes())


def run(command: list[str]) -> None:
    print(" ".join(command))
    subprocess.run(command, check=True)


def render_video(scene_paths: list[Path], audio: Path, sfx: Path, output: Path) -> None:
    command = ["ffmpeg", "-y"]
    for scene in scene_paths:
        command.extend(["-i", str(scene)])
    command.extend(["-i", str(audio), "-i", str(sfx)])

    filters: list[str] = []
    for index, duration in enumerate(SCENE_DURATIONS):
        frames = int(math.ceil(duration * FPS))
        drift_x = 8 if index % 2 == 0 else -8
        filters.append(
            f"[{index}:v]scale={WIDTH}:{HEIGHT},"
            f"zoompan=z='min(zoom+0.00028,1.035)':"
            f"x='iw/2-(iw/zoom/2)+{drift_x}*sin(on/35)':"
            f"y='ih/2-(ih/zoom/2)+5*cos(on/41)':"
            f"d={frames}:s={WIDTH}x{HEIGHT}:fps={FPS},"
            f"trim=duration={duration},setpts=PTS-STARTPTS[v{index}]"
        )

    transitions = ["fade", "smoothleft", "slideup", "smoothleft", "fade"]
    current = "v0"
    cumulative = SCENE_DURATIONS[0]
    for index in range(1, len(SCENE_DURATIONS)):
        offset = cumulative - TRANSITION * index
        out_label = f"vx{index}"
        filters.append(
            f"[{current}][v{index}]xfade=transition={transitions[index - 1]}:"
            f"duration={TRANSITION}:offset={offset:.3f}[{out_label}]"
        )
        current = out_label
        cumulative += SCENE_DURATIONS[index]

    music_index = len(scene_paths)
    sfx_index = music_index + 1
    filters.append(
        f"[{music_index}:a]atrim=0:{TOTAL_DURATION},asetpts=PTS-STARTPTS,"
        f"volume=0.19,afade=t=in:st=0:d=0.7,"
        f"afade=t=out:st={TOTAL_DURATION - 1.4}:d=1.4[music]"
    )
    filters.append(
        f"[{sfx_index}:a]atrim=0:{TOTAL_DURATION},asetpts=PTS-STARTPTS,volume=0.8[sfx]"
    )
    filters.append("[music][sfx]amix=inputs=2:duration=first:normalize=0[aout]")

    command.extend(
        [
            "-filter_complex",
            ";".join(filters),
            "-map",
            f"[{current}]",
            "-map",
            "[aout]",
            "-t",
            str(TOTAL_DURATION),
            "-r",
            str(FPS),
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "17",
            "-pix_fmt",
            "yuv420p",
            "-profile:v",
            "high",
            "-level",
            "4.1",
            "-movflags",
            "+faststart",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            str(output),
        ]
    )
    run(command)


def render_feed_variant(master: Path, output: Path) -> None:
    video_filter = (
        "[0:v]split=2[bg][fg];"
        "[bg]scale=1080:1350:force_original_aspect_ratio=increase,"
        "crop=1080:1350,gblur=sigma=26[blur];"
        "[fg]scale=-2:1350[front];"
        "[blur][front]overlay=(W-w)/2:0,format=yuv420p[v]"
    )
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(master),
            "-filter_complex",
            video_filter,
            "-map",
            "[v]",
            "-map",
            "0:a?",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "17",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(output),
        ]
    )


def make_contact_sheet(scenes: list[Image.Image], output: Path) -> None:
    thumb_w, thumb_h = 300, 533
    margin, gap = 40, 28
    sheet = Image.new("RGB", (margin * 2 + thumb_w * 3 + gap * 2, margin * 2 + thumb_h * 2 + gap), OFF_WHITE)
    draw = ImageDraw.Draw(sheet)
    for index, scene in enumerate(scenes):
        row, col = divmod(index, 3)
        x = margin + col * (thumb_w + gap)
        y = margin + row * (thumb_h + gap)
        thumb = scene.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (x, y))
        draw.rounded_rectangle((x + 10, y + 10, x + 58, y + 58), 16, fill=NAVY)
        draw.text((x + 34, y + 34), str(index + 1), font=font(23, True), fill=WHITE, anchor="mm")
    sheet.save(output, quality=92)


def write_support_files(output_dir: Path) -> None:
    scenes = [
        ("00:00:00,000", "00:00:04,000", "Ai 100 de lucruri de ținut minte."),
        ("00:00:03,650", "00:00:07,850", "Ziua ei, într-o privire."),
        ("00:00:07,500", "00:00:11,600", "O vezi. O notezi. Gata."),
        ("00:00:11,250", "00:00:15,550", "Când ceva se schimbă, ai datele la îndemână."),
        ("00:00:15,200", "00:00:20,300", "Nu urmărești doar ziua. Vezi cum crește."),
        ("00:00:19,950", "00:00:25,000", "Bebelul Meu. Tot ce contează, într-un singur loc."),
    ]
    srt = []
    for index, (start, end, text) in enumerate(scenes, 1):
        srt.extend([str(index), f"{start} --> {end}", text, ""])
    (output_dir / "captions.ro.srt").write_text("\n".join(srt), encoding="utf-8")

    caption = (
        "Câte lucruri ai de ținut minte într-o singură zi cu bebe? 🍼\n\n"
        "Cu Bebelul Meu urmărești hrănirea, somnul, scutecele, temperatura și creșterea "
        "într-un singur loc. Iar cu PRO ai și diversificare, dentiție, dezvoltare și rapoarte.\n\n"
        "Începe pe https://bebelulmeu.ro\n\n"
        "#BebelulMeu #ViațaCuBebe #Părinți #JurnalBebe #BabyTracker"
    )
    (output_dir / "facebook-caption.ro.txt").write_text(caption, encoding="utf-8")

    storyboard = {
        "campaign": "catchy-app-promo-from-scratch",
        "createdAt": datetime.now().isoformat(timespec="seconds"),
        "format": {"width": WIDTH, "height": HEIGHT, "fps": FPS, "durationSeconds": TOTAL_DURATION},
        "creativeIdea": "Din 100 de lucruri de ținut minte într-o singură aplicație.",
        "scenes": [
            {"id": 1, "purpose": "hook", "copy": "Ai 100 de lucruri de ținut minte."},
            {"id": 2, "purpose": "dashboard benefit", "copy": "Ziua ei, într-o privire."},
            {"id": 3, "purpose": "speed", "copy": "O vezi. O notezi. Gata."},
            {"id": 4, "purpose": "history and trust", "copy": "Când ceva se schimbă, ai datele la îndemână."},
            {"id": 5, "purpose": "PRO depth", "copy": "Nu urmărești doar ziua. Vezi cum crește."},
            {"id": 6, "purpose": "CTA", "copy": "Tot ce contează, într-un singur loc."},
        ],
        "sourceScreens": "Fresh captures from the current application build",
        "generatedAsset": "parent-baby-hero.png via built-in image generation",
        "music": "Driving Ambition - Ahjay Stelino (Mixkit Stock Music Free License)",
    }
    (output_dir / "storyboard.json").write_text(
        json.dumps(storyboard, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def main() -> None:
    args = parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    scenes_dir = args.output_dir / "scenes"
    scenes_dir.mkdir(exist_ok=True)

    screens = load_screens(args.screens_dir)
    hero = Image.open(args.hero).convert("RGB")
    logo = Image.open(args.logo).convert("RGB")

    scenes = [
        scene_hook(hero, logo),
        scene_dashboard(screens),
        scene_quick(screens),
        scene_history(screens),
        scene_growth(screens),
        scene_cta(logo),
    ]
    scene_paths: list[Path] = []
    for index, scene in enumerate(scenes, 1):
        path = scenes_dir / f"scene_{index:02d}.png"
        scene.convert("RGB").save(path, quality=96)
        scene_paths.append(path)

    scenes[0].convert("RGB").save(args.output_dir / "cover.jpg", quality=94)
    make_contact_sheet(scenes, args.output_dir / "contact-sheet.jpg")
    write_support_files(args.output_dir)

    sfx = args.output_dir / "ui-sfx.wav"
    write_sfx(sfx)
    master = args.output_dir / "bebelul-meu-catchy-promo-reel-9x16.mp4"
    feed = args.output_dir / "bebelul-meu-catchy-promo-feed-4x5.mp4"
    render_video(scene_paths, args.audio, sfx, master)
    render_feed_variant(master, feed)

    result = {
        "master": str(master.resolve()),
        "feed": str(feed.resolve()),
        "cover": str((args.output_dir / "cover.jpg").resolve()),
        "contactSheet": str((args.output_dir / "contact-sheet.jpg").resolve()),
        "durationSeconds": TOTAL_DURATION,
    }
    (args.output_dir / "render-result.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
