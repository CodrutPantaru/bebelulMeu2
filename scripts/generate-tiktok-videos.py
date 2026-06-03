# -*- coding: utf-8 -*-
from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
import time
import argparse
import random
from datetime import datetime
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
BASE_URL = os.environ.get("MARKETING_BASE_URL", "http://127.0.0.1:4300")
PORT = BASE_URL.rsplit(":", 1)[-1].rstrip("/") if ":" in BASE_URL else "4300"
BATCH_ROOT = ROOT / "marketing" / "tiktok" / "auto-batches"

PLATFORM_DEFAULTS = {
    "tiktok": {
        "label": "TikTok",
        "outputRoot": "marketing/tiktok",
        "lang": "ro",
        "hashtags": "#BebelulMeu #bebelusi #parentingromania #jurnalbebelus #aplicatiebebelusi",
    },
    "instagram": {
        "label": "Instagram Reels",
        "outputRoot": "marketing/instagram",
        "lang": "ro",
        "hashtags": "#BebelulMeu #bebelusi #parentingromania #reelsromania #jurnalbebelus #aplicatiebebelusi",
    },
    "facebook": {
        "label": "Facebook Reels",
        "outputRoot": "marketing/facebook",
        "lang": "ro",
        "hashtags": "#BebelulMeu #bebelusi #parentingromania #facebookreels #jurnalbebelus #aplicatiebebelusi",
    },
    "twitter": {
        "label": "Twitter/X",
        "outputRoot": "marketing/twitter",
        "lang": "en",
        "hashtags": "#BabyTracker #NewParents #BabyCare #Parenting #BabyLog",
    },
}

AUTO_JOBS = [
    {
        "name": "promo-general",
        "config": "marketing/tiktok/promo-bebelulmeu.generated.ro.json",
        "childProfile": "auto",
    },
    {
        "name": "functionalitati-naturale",
        "config": "marketing/tiktok/demo-functionalitati.generated.ro.json",
        "childProfile": "boy",
    },
]

FEATURE_DEMOS = [
    {
        "key": "feeding",
        "name": "feature-hranire",
        "slug": "00-feature-hranire",
        "childProfile": "auto",
        "title": ["Hranirea,", "notata rapid."],
        "subtitle": ["Alaptare, lapte muls", "sau lapte praf."],
        "badges": ["alaptare", "lapte muls", "lapte praf", "istoric"],
        "screens": [
            {"key": "feeding-quick", "label": "card rapid din acasa"},
            {"key": "feeding-add", "label": "adaugare din pagina Hrana"},
            {"key": "feeding", "label": "istoric si grafic"},
        ],
        "cards": [
            {"title": "Din homepage", "body": "pornesti rapid alaptarea sau notezi o masa", "icon": "bottle", "color": "blue"},
            {"title": "Din pagina Hrana", "body": "adaugi cantitati, tipul mesei si note", "icon": "chart", "color": "green"},
        ],
        "caption": "Hranirea bebelusului poate fi notata rapid: alaptare, lapte muls sau lapte praf, din homepage sau din pagina dedicata.",
    },
    {
        "key": "sleep",
        "name": "feature-somn",
        "slug": "00-feature-somn",
        "childProfile": "auto",
        "title": ["Somnul ramane", "usor de urmarit."],
        "subtitle": ["Intervale, calitate", "si istoric zilnic."],
        "badges": ["somn", "treziri", "istoric", "grafic"],
        "screens": [
            {"key": "sleep-add", "label": "adaugare somn"},
            {"key": "sleep", "label": "istoric si grafic"},
        ],
        "cards": [
            {"title": "Adaugi intervalul", "body": "ora de start, ora de final si calitatea somnului", "icon": "moon", "color": "blue"},
            {"title": "Vezi tipare", "body": "totalul zilei si evolutia pe grafic", "icon": "chart", "color": "green"},
        ],
        "caption": "Somnul poate fi urmarit prin intervale clare, calitate si istoric zilnic.",
    },
    {
        "key": "diapers",
        "name": "feature-scutece",
        "slug": "00-feature-scutece",
        "childProfile": "auto",
        "title": ["Scutece si stocuri", "fara calcule."],
        "subtitle": ["Notezi rapid schimbarea", "si vezi cate raman."],
        "badges": ["scutece", "stoc", "rapid", "istoric"],
        "screens": [
            {"key": "diapers-quick", "label": "schimbare rapida"},
            {"key": "diapers-add", "label": "adaugi un pachet"},
            {"key": "diapers", "label": "stoc si consum"},
        ],
        "cards": [
            {"title": "Schimbare rapida", "body": "notezi ud, murdar sau uscat din homepage", "icon": "shield", "color": "green"},
            {"title": "Stocuri clare", "body": "adaugi pachete si vezi cate scutece raman", "icon": "chart", "color": "blue"},
        ],
        "caption": "Scutecele pot fi notate rapid, iar stocul ramane usor de verificat.",
    },
    {
        "key": "temperature",
        "name": "feature-temperatura",
        "slug": "00-feature-temperatura",
        "childProfile": "auto",
        "title": ["Temperatura", "cu istoric clar."],
        "subtitle": ["Valori, ora, note", "si evolutie."],
        "badges": ["temperatura", "istoric", "note", "grafic"],
        "screens": [
            {"key": "temperature-add", "label": "adaugare valoare"},
            {"key": "temperature", "label": "istoric temperatura"},
        ],
        "cards": [
            {"title": "Adaugi masurarea", "body": "valoare, data, ora si note utile", "icon": "thermometer", "color": "red"},
            {"title": "Pastrezi contextul", "body": "vezi istoricul cand ai nevoie", "icon": "chart", "color": "green"},
        ],
        "caption": "Temperatura ramane intr-un istoric clar, cu valoare, ora si note.",
    },
    {
        "key": "medicine",
        "name": "feature-medicamente",
        "slug": "00-feature-medicamente",
        "childProfile": "auto",
        "title": ["Medicamentele", "raman ordonate."],
        "subtitle": ["Stoc, termen", "si tratamente active."],
        "badges": ["medicamente", "stoc", "tratament", "doze"],
        "screens": [
            {"key": "medicine-add", "label": "adaugi medicament"},
            {"key": "medicine", "label": "cabinet medicamente"},
            {"key": "treatments", "label": "tratamente active"},
        ],
        "cards": [
            {"title": "Cabinet simplu", "body": "cantitate, unitate si termen dupa deschidere", "icon": "pills", "color": "green"},
            {"title": "Legat de tratamente", "body": "folosesti medicamentele in scheme active", "icon": "shield", "color": "blue"},
        ],
        "caption": "Medicamentele, stocurile si tratamentele pot sta impreuna, usor de verificat.",
    },
    {
        "key": "treatments",
        "name": "feature-tratamente",
        "slug": "00-feature-tratamente",
        "childProfile": "auto",
        "title": ["Tratamente", "cu doze urmarite."],
        "subtitle": ["Program, doze", "si status."],
        "badges": ["tratament", "doze", "program", "istoric"],
        "screens": [
            {"key": "treatments-add", "label": "adaugi tratament"},
            {"key": "dose-quick", "label": "doza rapida"},
            {"key": "treatments", "label": "tratamente active"},
        ],
        "cards": [
            {"title": "Creezi schema", "body": "medicament, frecventa si durata", "icon": "pills", "color": "blue"},
            {"title": "Notezi dozele", "body": "direct din homepage sau din pagina tratamentului", "icon": "shield", "color": "green"},
        ],
        "caption": "Tratamentele pot fi urmarite prin program, durata si doze notate la timp.",
    },
    {
        "key": "formula",
        "name": "feature-lapte-praf",
        "slug": "00-feature-lapte-praf",
        "childProfile": "auto",
        "title": ["Lapte praf", "si portii clare."],
        "subtitle": ["Stoc, cutii", "si consum zilnic."],
        "badges": ["lapte praf", "stoc", "portii", "hranire"],
        "screens": [
            {"key": "formula-add", "label": "adaugi lotul"},
            {"key": "formula", "label": "stoc lapte praf"},
            {"key": "feeding-add", "label": "folosit la hranire"},
        ],
        "cards": [
            {"title": "Adaugi lotul", "body": "brand, etapa, gramaj si portii estimate", "icon": "bottle", "color": "amber"},
            {"title": "Se leaga de mese", "body": "consumul poate fi urmarit in hranire", "icon": "chart", "color": "blue"},
        ],
        "caption": "Lapte praf, portii si stocuri intr-un singur loc, legate de mesele copilului.",
    },
    {
        "key": "growth",
        "name": "feature-crestere",
        "slug": "00-feature-crestere",
        "childProfile": "auto",
        "title": ["Cresterea", "ramane in ordine."],
        "subtitle": ["Greutate, inaltime", "si evolutie."],
        "badges": ["greutate", "inaltime", "percentile", "grafic"],
        "screens": [
            {"key": "growth-add", "label": "adaugi masuratoare"},
            {"key": "growth", "label": "grafic crestere"},
        ],
        "cards": [
            {"title": "Adaugi masuratori", "body": "greutate, inaltime sau circumferinta", "icon": "chart", "color": "blue"},
            {"title": "Vezi evolutia", "body": "datele raman ordonate in timp", "icon": "shield", "color": "green"},
        ],
        "caption": "Masuratorile de crestere raman ordonate in timp, cu grafic si istoric.",
    },
    {
        "key": "timeline",
        "name": "feature-vaccinuri",
        "slug": "00-feature-vaccinuri",
        "childProfile": "auto",
        "title": ["Vaccinurile", "pe timeline."],
        "subtitle": ["Schema, status", "si urmatoarele date."],
        "badges": ["vaccinuri", "timeline", "optional", "status"],
        "screens": [
            {"key": "timeline", "label": "timeline vaccinuri"},
            {"key": "overview", "label": "context din acasa"},
        ],
        "cards": [
            {"title": "Vezi ce urmeaza", "body": "datele importante raman pe timeline", "icon": "shield", "color": "blue"},
            {"title": "Marchezi statusul", "body": "vaccin facut, optional sau programat", "icon": "chart", "color": "green"},
        ],
        "caption": "Vaccinurile pot fi urmarite intr-un timeline clar, cu status si datele urmatoare.",
    },
    {
        "key": "diversification",
        "name": "feature-diversificare",
        "slug": "00-feature-diversificare",
        "childProfile": "auto",
        "title": ["Diversificarea", "fara haos."],
        "subtitle": ["Alimente, alergeni", "si reactii notate."],
        "badges": ["diversificare", "alergeni", "alimente", "reactii"],
        "screens": [
            {"key": "diversification", "label": "alimente introduse"},
            {"key": "feeding", "label": "legatura cu mesele"},
        ],
        "cards": [
            {"title": "Pastrezi alimentele", "body": "ce a placut, ce a fost refuzat si cand", "icon": "bottle", "color": "amber"},
            {"title": "Notezi alergeni", "body": "context util cand introduci ceva nou", "icon": "shield", "color": "green"},
        ],
        "caption": "Diversificarea devine mai usor de urmarit cand alimentele, alergeni si reactiile stau impreuna.",
    },
    {
        "key": "teething",
        "name": "feature-dentitie",
        "slug": "00-feature-dentitie",
        "childProfile": "auto",
        "title": ["Dentitia", "cu calendar clar."],
        "subtitle": ["Dinti aparuti,", "estimari si note."],
        "badges": ["dentitie", "calendar", "dinti", "igiena"],
        "screens": [
            {"key": "teething", "label": "calendar dentitie"},
            {"key": "overview", "label": "context copil"},
        ],
        "cards": [
            {"title": "Vezi progresul", "body": "dinti aparuti si ce urmeaza", "icon": "shield", "color": "blue"},
            {"title": "Pastrezi notele", "body": "data aparitiei si observatii", "icon": "chart", "color": "green"},
        ],
        "caption": "Dentitia poate fi urmarita cu progres, calendar si note pentru fiecare dinte.",
    },
    {
        "key": "development",
        "name": "feature-dezvoltare",
        "slug": "00-feature-dezvoltare",
        "childProfile": "auto",
        "title": ["Dezvoltarea", "pe etape."],
        "subtitle": ["Achizitii, varste", "si note personale."],
        "badges": ["dezvoltare", "motor", "limbaj", "progres"],
        "screens": [
            {"key": "development", "label": "achizitii dezvoltare"},
            {"key": "reports", "label": "inclus in rapoarte"},
        ],
        "cards": [
            {"title": "Urmaresti achizitii", "body": "motor, limbaj si social-cognitiv", "icon": "chart", "color": "blue"},
            {"title": "Adaugi note", "body": "ce observi la copil in timp", "icon": "shield", "color": "green"},
        ],
        "caption": "Achizitiile de dezvoltare raman organizate pe varste, categorii si note personale.",
    },
    {
        "key": "reports",
        "name": "feature-rapoarte",
        "slug": "00-feature-rapoarte",
        "childProfile": "auto",
        "title": ["Rapoarte", "pentru context."],
        "subtitle": ["Hrana, somn,", "temperatura si evolutie."],
        "badges": ["rapoarte", "export", "istoric", "pediatru"],
        "screens": [
            {"key": "reports", "label": "selectie raport"},
            {"key": "temperature", "label": "date incluse"},
        ],
        "cards": [
            {"title": "Alegi sectiunile", "body": "hranire, scutece, somn, temperatura", "icon": "chart", "color": "blue"},
            {"title": "Ai context", "body": "util pentru discutii si verificari", "icon": "shield", "color": "green"},
        ],
        "caption": "Rapoartele aduna istoricul relevant intr-un format mai usor de verificat.",
    },
]

FEATURE_DEMOS_EN = {
    "feeding": {
        "name": "feature-feeding",
        "slug": "00-feature-feeding",
        "title": ["Feeding,", "logged fast."],
        "subtitle": ["Nursing, pumped milk", "or formula."],
        "badges": ["nursing", "pumped milk", "formula", "history"],
        "screens": [
            {"key": "feeding-quick", "label": "quick card from home"},
            {"key": "feeding-add", "label": "add from Feeding page"},
            {"key": "feeding", "label": "history and chart"},
        ],
        "cards": [
            {"title": "From home", "body": "start nursing or log a feed quickly", "icon": "bottle", "color": "blue"},
            {"title": "From Feeding", "body": "add amounts, meal type and notes", "icon": "chart", "color": "green"},
        ],
        "caption": "Log nursing, pumped milk or formula from home or the Feeding page, with history kept together.",
    },
    "sleep": {
        "name": "feature-sleep",
        "slug": "00-feature-sleep",
        "title": ["Sleep stays", "easy to track."],
        "subtitle": ["Intervals, quality", "and daily history."],
        "badges": ["sleep", "wake-ups", "history", "chart"],
        "screens": [
            {"key": "sleep-add", "label": "add sleep interval"},
            {"key": "sleep", "label": "sleep history and chart"},
        ],
        "cards": [
            {"title": "Add the interval", "body": "start, end and sleep quality", "icon": "moon", "color": "blue"},
            {"title": "See patterns", "body": "daily totals and chart history", "icon": "chart", "color": "green"},
        ],
        "caption": "Track baby sleep with clear intervals, quality notes and daily history.",
    },
    "diapers": {
        "name": "feature-diapers",
        "slug": "00-feature-diapers",
        "title": ["Diapers and stock", "without math."],
        "subtitle": ["Log a change", "and see what is left."],
        "badges": ["diapers", "stock", "quick", "history"],
        "screens": [
            {"key": "diapers-quick", "label": "quick diaper change"},
            {"key": "diapers-add", "label": "add a pack"},
            {"key": "diapers", "label": "stock and usage"},
        ],
        "cards": [
            {"title": "Quick change", "body": "wet, dirty or dry from home", "icon": "shield", "color": "green"},
            {"title": "Clear stock", "body": "add packs and see diapers left", "icon": "chart", "color": "blue"},
        ],
        "caption": "Log diaper changes quickly and keep diaper stock easy to check.",
    },
    "temperature": {
        "name": "feature-temperature",
        "slug": "00-feature-temperature",
        "title": ["Temperature", "with clear history."],
        "subtitle": ["Values, time, notes", "and trend."],
        "badges": ["temperature", "history", "notes", "chart"],
        "screens": [
            {"key": "temperature-add", "label": "add temperature"},
            {"key": "temperature", "label": "temperature history"},
        ],
        "cards": [
            {"title": "Add a reading", "body": "value, date, time and notes", "icon": "thermometer", "color": "red"},
            {"title": "Keep context", "body": "check the history when needed", "icon": "chart", "color": "green"},
        ],
        "caption": "Keep baby temperature readings in one clear history, with values, time and notes.",
    },
    "medicine": {
        "name": "feature-medicine",
        "slug": "00-feature-medicine",
        "title": ["Medicine", "stays organized."],
        "subtitle": ["Stock, expiry", "and active treatments."],
        "badges": ["medicine", "stock", "treatment", "doses"],
        "screens": [
            {"key": "medicine-add", "label": "add medicine"},
            {"key": "medicine", "label": "medicine cabinet"},
            {"key": "treatments", "label": "active treatments"},
        ],
        "cards": [
            {"title": "Simple cabinet", "body": "amount, unit and after-opening expiry", "icon": "pills", "color": "green"},
            {"title": "Linked to treatments", "body": "use medicines in active schedules", "icon": "shield", "color": "blue"},
        ],
        "caption": "Keep medicines, stock and active treatments organized in one place.",
    },
    "treatments": {
        "name": "feature-treatments",
        "slug": "00-feature-treatments",
        "title": ["Treatments", "with tracked doses."],
        "subtitle": ["Schedule, doses", "and status."],
        "badges": ["treatment", "doses", "schedule", "history"],
        "screens": [
            {"key": "treatments-add", "label": "add treatment"},
            {"key": "dose-quick", "label": "quick dose"},
            {"key": "treatments", "label": "active treatments"},
        ],
        "cards": [
            {"title": "Create the plan", "body": "medicine, frequency and duration", "icon": "pills", "color": "blue"},
            {"title": "Log doses", "body": "from home or the treatment page", "icon": "shield", "color": "green"},
        ],
        "caption": "Track treatment schedules, duration and doses without keeping everything in your head.",
    },
    "formula": {
        "name": "feature-formula",
        "slug": "00-feature-formula",
        "title": ["Formula stock", "and clear portions."],
        "subtitle": ["Cans, servings", "and daily use."],
        "badges": ["formula", "stock", "servings", "feeding"],
        "screens": [
            {"key": "formula-add", "label": "add the batch"},
            {"key": "formula", "label": "formula stock"},
            {"key": "feeding-add", "label": "used in feeding"},
        ],
        "cards": [
            {"title": "Add the batch", "body": "brand, stage, grams and servings", "icon": "bottle", "color": "amber"},
            {"title": "Connected to feeds", "body": "usage can be tracked with feeding", "icon": "chart", "color": "blue"},
        ],
        "caption": "Keep formula stock, servings and baby feeds connected in one simple tracker.",
    },
    "growth": {
        "name": "feature-growth",
        "slug": "00-feature-growth",
        "title": ["Growth", "stays in order."],
        "subtitle": ["Weight, height", "and progress."],
        "badges": ["weight", "height", "percentiles", "chart"],
        "screens": [
            {"key": "growth-add", "label": "add measurement"},
            {"key": "growth", "label": "growth chart"},
        ],
        "cards": [
            {"title": "Add measurements", "body": "weight, height or head circumference", "icon": "chart", "color": "blue"},
            {"title": "See progress", "body": "data stays organized over time", "icon": "shield", "color": "green"},
        ],
        "caption": "Keep baby growth measurements organized over time, with charts and history.",
    },
    "timeline": {
        "name": "feature-vaccines",
        "slug": "00-feature-vaccines",
        "title": ["Vaccines", "on a timeline."],
        "subtitle": ["Schedule, status", "and upcoming dates."],
        "badges": ["vaccines", "timeline", "optional", "status"],
        "screens": [
            {"key": "timeline", "label": "vaccine timeline"},
            {"key": "overview", "label": "home context"},
        ],
        "cards": [
            {"title": "See what is next", "body": "important dates stay visible", "icon": "shield", "color": "blue"},
            {"title": "Track status", "body": "done, optional or scheduled", "icon": "chart", "color": "green"},
        ],
        "caption": "Keep vaccines in a clear timeline, with status and upcoming dates.",
    },
    "diversification": {
        "name": "feature-solid-foods",
        "slug": "00-feature-solid-foods",
        "title": ["Solid foods", "without chaos."],
        "subtitle": ["Foods, allergens", "and reactions."],
        "badges": ["solids", "allergens", "foods", "reactions"],
        "screens": [
            {"key": "diversification", "label": "introduced foods"},
            {"key": "feeding", "label": "connected to meals"},
        ],
        "cards": [
            {"title": "Keep foods together", "body": "liked, rejected and tried dates", "icon": "bottle", "color": "amber"},
            {"title": "Track allergens", "body": "context when introducing something new", "icon": "shield", "color": "green"},
        ],
        "caption": "Solid foods are easier to track when foods, allergens and reactions stay together.",
    },
    "teething": {
        "name": "feature-teething",
        "slug": "00-feature-teething",
        "title": ["Teething", "with a calendar."],
        "subtitle": ["Erupted teeth,", "estimates and notes."],
        "badges": ["teething", "calendar", "teeth", "hygiene"],
        "screens": [
            {"key": "teething", "label": "teething calendar"},
            {"key": "overview", "label": "child context"},
        ],
        "cards": [
            {"title": "See progress", "body": "erupted teeth and what comes next", "icon": "shield", "color": "blue"},
            {"title": "Keep notes", "body": "date and observations for each tooth", "icon": "chart", "color": "green"},
        ],
        "caption": "Track teething with progress, calendar and notes for each tooth.",
    },
    "development": {
        "name": "feature-development",
        "slug": "00-feature-development",
        "title": ["Development", "by stages."],
        "subtitle": ["Milestones, ages", "and personal notes."],
        "badges": ["development", "motor", "language", "progress"],
        "screens": [
            {"key": "development", "label": "development milestones"},
            {"key": "reports", "label": "included in reports"},
        ],
        "cards": [
            {"title": "Track milestones", "body": "motor, language and social-cognitive", "icon": "chart", "color": "blue"},
            {"title": "Add notes", "body": "what you observe over time", "icon": "shield", "color": "green"},
        ],
        "caption": "Keep development milestones organized by age, category and personal notes.",
    },
    "reports": {
        "name": "feature-reports",
        "slug": "00-feature-reports",
        "title": ["Reports", "for context."],
        "subtitle": ["Feeds, sleep,", "temperature and trends."],
        "badges": ["reports", "export", "history", "doctor"],
        "screens": [
            {"key": "reports", "label": "report selection"},
            {"key": "temperature", "label": "included data"},
        ],
        "cards": [
            {"title": "Choose sections", "body": "feeding, diapers, sleep, temperature", "icon": "chart", "color": "blue"},
            {"title": "Keep context", "body": "useful for checkups and reviews", "icon": "shield", "color": "green"},
        ],
        "caption": "Reports collect relevant history in a format that is easier to review.",
    },
}


def relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT.resolve())).replace("\\", "/")
    except ValueError:
        return str(path.resolve())


def has_command(command: str, args: list[str] | None = None) -> bool:
    try:
        result = subprocess.run(
            [command, *(args or ["-version"])],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        return result.returncode == 0
    except FileNotFoundError:
        return False


def video_dimensions(video_path: Path) -> tuple[int, int] | None:
    if not has_command("ffprobe"):
        return None

    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height",
            "-of",
            "csv=s=x:p=0",
            str(video_path),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        return None

    raw = result.stdout.strip()
    if "x" not in raw:
        return None
    width_raw, height_raw = raw.split("x", 1)
    try:
        return int(width_raw), int(height_raw)
    except ValueError:
        return None


def create_meta_crosspost_video(video_path: Path) -> Path | None:
    dimensions = video_dimensions(video_path)
    if not dimensions or not has_command("ffmpeg"):
        return None

    width, height = dimensions
    if height <= 0:
        return None

    aspect_ratio = width / height
    if 0.8 <= aspect_ratio <= (16 / 9):
        return None

    output_path = video_path.with_name(f"{video_path.stem}.meta-4x5.mp4")
    if output_path.exists() and output_path.stat().st_mtime >= video_path.stat().st_mtime:
        return output_path

    filter_graph = (
        "[0:v]scale=1080:1350:force_original_aspect_ratio=increase,"
        "crop=1080:1350,boxblur=28:2,setsar=1[bg];"
        "[0:v]scale=1080:1350:force_original_aspect_ratio=decrease,setsar=1[fg];"
        "[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p"
    )
    result = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video_path),
            "-filter_complex",
            filter_graph,
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "18",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-movflags",
            "+faststart",
            str(output_path),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if result.returncode != 0 or not output_path.exists():
        return None
    return output_path


def request_url(url: str, timeout: float = 3.0) -> bool:
    try:
        with urlopen(url, timeout=timeout) as response:
            return response.status < 500
    except (OSError, URLError):
        return False


def wait_for_server(url: str, timeout: float = 90.0) -> bool:
    started_at = time.time()
    while time.time() - started_at < timeout:
        if request_url(url):
            return True
        time.sleep(1.5)
    return False


def stream_server_output(process: subprocess.Popen[str]) -> None:
    if process.stdout is None:
        return
    for line in process.stdout:
        if any(marker in line for marker in ("Local", "Application bundle generation complete", "Error")):
            print(line, end="", flush=True)


def start_server() -> subprocess.Popen[str] | None:
    if request_url(BASE_URL):
        print(f"Using existing Angular server at {BASE_URL}", flush=True)
        return None

    print(f"Starting Angular server at {BASE_URL}", flush=True)
    if os.name == "nt":
        command = [
            "cmd.exe",
            "/c",
            "npx",
            "ng",
            "serve",
            "--configuration",
            "development",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
        ]
        creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    else:
        command = [
            "npx",
            "ng",
            "serve",
            "--configuration",
            "development",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
        ]
        creationflags = 0

    process = subprocess.Popen(
        command,
        cwd=ROOT,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        creationflags=creationflags,
    )
    threading.Thread(target=stream_server_output, args=(process,), daemon=True).start()

    if not wait_for_server(BASE_URL):
        stop_server(process)
        raise RuntimeError(f"Angular server did not become ready at {BASE_URL}")

    return process


def stop_server(process: subprocess.Popen[str] | None) -> None:
    if process is None:
        return
    if process.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/pid", str(process.pid), "/T", "/F"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def audio_config(moods: list[str] | None = None, volume: float = 0.16) -> dict:
    return {
        "enabled": True,
        "tracksFromManifest": True,
        "downloadMissing": True,
        "moods": moods or ["friendly", "positive", "demo", "warm"],
        "volume": volume,
        "randomStart": True,
    }


def feature_audio_moods(feature: dict) -> list[str]:
    by_feature = {
        "sleep": ["calm", "soft", "sleep"],
        "growth": ["calm", "soft", "growth"],
        "temperature": ["calm", "clean", "warm"],
        "medicine": ["clean", "modern", "demo"],
        "treatments": ["clean", "modern", "feature"],
        "feeding": ["friendly", "light", "warm"],
        "formula": ["friendly", "positive", "warm"],
        "diapers": ["positive", "friendly", "feature"],
        "timeline": ["clean", "modern", "feature"],
        "diversification": ["friendly", "positive", "warm"],
        "teething": ["friendly", "light", "warm"],
        "development": ["calm", "soft", "growth"],
        "reports": ["clean", "modern", "demo"],
    }
    return by_feature.get(feature["key"], ["friendly", "positive", "demo"])


def ensure_audio_assets() -> None:
    manifest_path = ROOT / "marketing-assets" / "audio" / "manifest.json"
    if not manifest_path.exists():
        return
    manifest = load_json(manifest_path)
    missing = [
        track["file"]
        for track in manifest.get("tracks", [])
        if not (manifest_path.parent / track["file"]).exists()
    ]
    if not missing:
        return
    print(f"Downloading marketing audio assets ({len(missing)} missing)", flush=True)
    subprocess.run([sys.executable, str(ROOT / "scripts" / "download-tiktok-audio.py")], cwd=ROOT, check=True)


FEATURE_ANGLES = {
    "feeding": {
        "pain": "Ai uitat cand a fost ultima masa?",
        "promise": "O notezi imediat, din doua locuri.",
        "moment": "Noaptea, in parc sau intre doua plansete.",
        "quickWin": "Tipul mesei, cantitatea si notele raman impreuna.",
        "before": ["ora tinuta in minte", "cantitate in mesaj", "istoric greu de gasit"],
        "after": ["masa notata rapid", "formular complet cand ai timp", "grafic si istoric"],
        "steps": [
            {"title": "Apesi cardul rapid", "body": "cand vrei doar sa notezi repede", "icon": "bottle", "color": "blue"},
            {"title": "Completezi detaliile", "body": "din pagina Hrana, cand ai context", "icon": "chart", "color": "green"},
            {"title": "Verifici istoricul", "body": "fara sa cauti prin mesaje", "icon": "shield", "color": "accent2"},
        ],
    },
    "sleep": {
        "pain": "Cat a dormit azi, de fapt?",
        "promise": "Intervalele raman clare pe zile.",
        "moment": "Cand se termina somnul, notezi si mergi mai departe.",
        "quickWin": "Ora, durata si calitatea somnului stau in acelasi loc.",
        "before": ["somn notat pe bucati", "treziri uitate", "totalul zilei ghicit"],
        "after": ["intervale clare", "istoric zilnic", "tipare mai usor de vazut"],
        "steps": [
            {"title": "Adaugi intervalul", "body": "start, final si calitate", "icon": "moon", "color": "blue"},
            {"title": "Vezi totalul zilei", "body": "fara calcule manuale", "icon": "chart", "color": "green"},
            {"title": "Pastrezi ritmul", "body": "cand zilele se amesteca", "icon": "shield", "color": "amber"},
        ],
    },
    "diapers": {
        "pain": "Cate scutece mai sunt in casa?",
        "promise": "Notezi schimbarea si vezi stocul.",
        "moment": "La schimbare rapida sau cand adaugi un pachet nou.",
        "quickWin": "Schimbari, pachete si consum intr-un loc.",
        "before": ["schimbari uitate", "stoc estimat", "pachete notate separat"],
        "after": ["schimbare rapida", "pachet adaugat", "stoc si consum"],
        "steps": [
            {"title": "Notezi schimbarea", "body": "ud, murdar sau uscat", "icon": "shield", "color": "green"},
            {"title": "Adaugi pachetul", "body": "cand cumperi scutece", "icon": "chart", "color": "blue"},
            {"title": "Vezi cate raman", "body": "fara calcule pe fuga", "icon": "shield", "color": "amber"},
        ],
    },
    "temperature": {
        "pain": "Cand apare febra, conteaza istoricul.",
        "promise": "Pastrezi valoarea, ora si notele.",
        "moment": "La fiecare masurare importanta.",
        "quickWin": "Vezi evolutia fara sa cauti poza termometrului.",
        "before": ["poza in galerie", "ora uitata", "note in alta parte"],
        "after": ["valoare salvata", "ora si context", "evolutie vizibila"],
        "steps": [
            {"title": "Adaugi valoarea", "body": "temperatura si ora", "icon": "thermometer", "color": "red"},
            {"title": "Pui o nota", "body": "daca vrei context", "icon": "shield", "color": "amber"},
            {"title": "Urmaresti evolutia", "body": "cand ai nevoie de istoric", "icon": "chart", "color": "green"},
        ],
    },
    "medicine": {
        "pain": "Unde ai notat medicamentul?",
        "promise": "Stocul si termenul raman organizate.",
        "moment": "Cand deschizi un sirop sau adaugi ceva in cabinet.",
        "quickWin": "Medicament, cantitate si termen intr-un singur loc.",
        "before": ["cutii prin casa", "termen uitat", "stoc greu de verificat"],
        "after": ["cabinet clar", "cantitate salvata", "legat de tratamente"],
        "steps": [
            {"title": "Adaugi medicamentul", "body": "nume, unitate si cantitate", "icon": "pills", "color": "green"},
            {"title": "Pastrezi termenul", "body": "util dupa deschidere", "icon": "shield", "color": "amber"},
            {"title": "Il folosesti in tratamente", "body": "cand ai o schema activa", "icon": "chart", "color": "blue"},
        ],
    },
    "treatments": {
        "pain": "Doza urmatoare nu trebuie tinuta in minte.",
        "promise": "Schema si dozele raman usor de urmarit.",
        "moment": "Cand incepe un tratament sau notezi o doza.",
        "quickWin": "Program, durata si doze intr-un flux clar.",
        "before": ["schema pe hartie", "doze tinute minte", "status neclar"],
        "after": ["tratament creat", "doza notata rapid", "status verificabil"],
        "steps": [
            {"title": "Creezi schema", "body": "medicament, frecventa si durata", "icon": "pills", "color": "blue"},
            {"title": "Notezi doza", "body": "din homepage cand esti pe fuga", "icon": "shield", "color": "green"},
            {"title": "Verifici statusul", "body": "fara calcule manuale", "icon": "chart", "color": "accent2"},
        ],
    },
    "formula": {
        "pain": "Cate portii mai ai din cutie?",
        "promise": "Stocul de lapte praf ramane clar.",
        "moment": "Cand deschizi o cutie sau pregatesti mesele.",
        "quickWin": "Lot, gramaj, portii si consum legate de hranire.",
        "before": ["cutie aproape goala", "portii estimate", "consum separat"],
        "after": ["lot adaugat", "portii urmarite", "legat de mese"],
        "steps": [
            {"title": "Adaugi lotul", "body": "brand, etapa si gramaj", "icon": "bottle", "color": "amber"},
            {"title": "Urmaresti portiile", "body": "fara estimari pe fuga", "icon": "chart", "color": "blue"},
            {"title": "Legi de hranire", "body": "cand notezi mesele", "icon": "shield", "color": "green"},
        ],
    },
    "growth": {
        "pain": "Masuratorile nu trebuie pierdute prin poze.",
        "promise": "Greutatea si inaltimea raman in ordine.",
        "moment": "Dupa cantarire sau vizita de control.",
        "quickWin": "Masuratori si evolutie intr-un grafic usor de verificat.",
        "before": ["poze cu cantarul", "date in notite", "evolutie greu de vazut"],
        "after": ["masuratoare salvata", "istoric curat", "grafic de crestere"],
        "steps": [
            {"title": "Adaugi masuratoarea", "body": "greutate, inaltime sau circumferinta", "icon": "chart", "color": "blue"},
            {"title": "Pastrezi data", "body": "ca sa vezi evolutia reala", "icon": "shield", "color": "green"},
            {"title": "Verifici graficul", "body": "cand ai nevoie de context", "icon": "chart", "color": "accent2"},
        ],
    },
    "timeline": {
        "pain": "Vaccinurile nu sunt doar o lista de date.",
        "promise": "Vezi ce urmeaza, ce e facut si ce e optional.",
        "moment": "Inainte de programare sau cand verifici schema.",
        "quickWin": "Statusul, datele si contextul raman pe acelasi timeline.",
        "before": ["date prin poze", "status neclar", "optional uitat"],
        "after": ["timeline vizibil", "status pe fiecare vaccin", "urmatoarele date clare"],
        "steps": [
            {"title": "Deschizi timeline-ul", "body": "vezi rapid ce urmeaza", "icon": "shield", "color": "blue"},
            {"title": "Verifici statusul", "body": "facut, programat sau optional", "icon": "chart", "color": "green"},
            {"title": "Pastrezi contextul", "body": "util la discutia cu medicul", "icon": "shield", "color": "amber"},
        ],
    },
    "diversification": {
        "pain": "La diversificare se aduna multe incercari mici.",
        "promise": "Alimentele, reactiile si alergeni raman organizate.",
        "moment": "Cand introduci ceva nou sau verifici ce a mers bine.",
        "quickWin": "Vezi ce a fost acceptat, refuzat si ce merita urmarit.",
        "before": ["alimente in notite", "reactii uitate", "alergeni separati"],
        "after": ["alimente organizate", "reactii vizibile", "istoric pe introduceri"],
        "steps": [
            {"title": "Verifici alimentul", "body": "cand l-ai introdus si cum a mers", "icon": "bottle", "color": "green"},
            {"title": "Urmaresti reactia", "body": "placut, refuzat sau observatii", "icon": "shield", "color": "amber"},
            {"title": "Revii la istoric", "body": "fara sa cauti prin poze", "icon": "chart", "color": "blue"},
        ],
    },
    "teething": {
        "pain": "Dentitia vine cu intrebari si detalii mici.",
        "promise": "Progresul, calendarul si notele stau impreuna.",
        "moment": "Cand apare un dinte sau verifici ce ar putea urma.",
        "quickWin": "Calendarul dentitiei devine usor de verificat.",
        "before": ["date tinute minte", "progres neclar", "note separate"],
        "after": ["dinte marcat", "calendar vizibil", "note langa progres"],
        "steps": [
            {"title": "Vezi progresul", "body": "dintii aparuti si estimarile", "icon": "chart", "color": "blue"},
            {"title": "Deschizi detaliile", "body": "calendar, igiena si recomandari", "icon": "shield", "color": "green"},
            {"title": "Pastrezi notele", "body": "ce ai observat in perioada aceea", "icon": "shield", "color": "amber"},
        ],
    },
    "development": {
        "pain": "Achizitiile nu apar toate intr-un singur moment.",
        "promise": "Le urmaresti pe varste, categorii si note.",
        "moment": "Cand observi ceva nou sau pregatesti o discutie.",
        "quickWin": "Progresul devine mai usor de vazut in timp.",
        "before": ["observatii uitate", "categorii amestecate", "progres greu de urmarit"],
        "after": ["achizitii bifate", "categorii clare", "note pe varsta"],
        "steps": [
            {"title": "Verifici categoria", "body": "motor, limbaj sau social", "icon": "chart", "color": "blue"},
            {"title": "Urmaresti progresul", "body": "ce e observat si ce urmeaza", "icon": "shield", "color": "green"},
            {"title": "Pastrezi nota", "body": "context util mai tarziu", "icon": "shield", "color": "accent2"},
        ],
    },
    "reports": {
        "pain": "Cand vrei context, nu ai timp sa cauti in cinci locuri.",
        "promise": "Rapoartele aduna istoricul relevant intr-un singur flux.",
        "moment": "Inainte de control, discutie sau verificare.",
        "quickWin": "Alegi sectiunile si vezi datele importante impreuna.",
        "before": ["istoric imprastiat", "date cautate manual", "context incomplet"],
        "after": ["sectiuni alese", "date centralizate", "raport usor de verificat"],
        "steps": [
            {"title": "Alegi sectiunile", "body": "hranire, somn, scutece, temperatura", "icon": "chart", "color": "blue"},
            {"title": "Verifici contextul", "body": "ce intra in raport", "icon": "shield", "color": "green"},
            {"title": "Pastrezi imaginea de ansamblu", "body": "util la urmatoarea discutie", "icon": "chart", "color": "accent2"},
        ],
    },
}

FEATURE_ANGLES_EN = {
    "feeding": {
        "pain": "Forgot when the last feed happened?",
        "promise": "Log it right away, from two places.",
        "moment": "At night, outside, or between two busy moments.",
        "quickWin": "Meal type, amount and notes stay together.",
        "before": ["time kept in memory", "amount in a message", "history hard to find"],
        "after": ["feed logged fast", "full form when you have time", "chart and history"],
        "steps": [
            {"title": "Tap the quick card", "body": "when you just need to log fast", "icon": "bottle", "color": "blue"},
            {"title": "Add details", "body": "from Feeding when you have context", "icon": "chart", "color": "green"},
            {"title": "Check history", "body": "without searching through messages", "icon": "shield", "color": "accent2"},
        ],
    },
    "sleep": {
        "pain": "How much did baby sleep today?",
        "promise": "Sleep intervals stay clear by day.",
        "moment": "When a nap ends, log it and move on.",
        "quickWin": "Time, duration and quality stay in one place.",
        "before": ["sleep notes split up", "wake-ups forgotten", "daily total guessed"],
        "after": ["clear intervals", "daily history", "patterns easier to see"],
        "steps": [
            {"title": "Add the interval", "body": "start, end and quality", "icon": "moon", "color": "blue"},
            {"title": "See daily total", "body": "without manual math", "icon": "chart", "color": "green"},
            {"title": "Keep the rhythm", "body": "when days blend together", "icon": "shield", "color": "amber"},
        ],
    },
    "diapers": {
        "pain": "How many diapers are left?",
        "promise": "Log changes and keep stock visible.",
        "moment": "During a quick change or when adding a new pack.",
        "quickWin": "Changes, packs and usage stay together.",
        "before": ["changes forgotten", "stock estimated", "packs tracked separately"],
        "after": ["quick change logged", "pack added", "stock and usage"],
        "steps": [
            {"title": "Log the change", "body": "wet, dirty or dry", "icon": "shield", "color": "green"},
            {"title": "Add the pack", "body": "when you buy diapers", "icon": "chart", "color": "blue"},
            {"title": "See what is left", "body": "without quick math", "icon": "shield", "color": "amber"},
        ],
    },
    "temperature": {
        "pain": "When fever shows up, history matters.",
        "promise": "Save the value, time and notes.",
        "moment": "For every reading you may need later.",
        "quickWin": "See the trend without searching your camera roll.",
        "before": ["photo in gallery", "time forgotten", "notes elsewhere"],
        "after": ["reading saved", "time and context", "visible trend"],
        "steps": [
            {"title": "Add the value", "body": "temperature and time", "icon": "thermometer", "color": "red"},
            {"title": "Add a note", "body": "when context matters", "icon": "shield", "color": "amber"},
            {"title": "Track the trend", "body": "when you need history", "icon": "chart", "color": "green"},
        ],
    },
    "medicine": {
        "pain": "Where did you note that medicine?",
        "promise": "Stock and expiry stay organized.",
        "moment": "When you open a bottle or add something to the cabinet.",
        "quickWin": "Medicine, amount and expiry in one place.",
        "before": ["boxes around the house", "expiry forgotten", "stock hard to check"],
        "after": ["clear cabinet", "amount saved", "linked to treatments"],
        "steps": [
            {"title": "Add medicine", "body": "name, unit and quantity", "icon": "pills", "color": "green"},
            {"title": "Save expiry", "body": "useful after opening", "icon": "shield", "color": "amber"},
            {"title": "Use in treatments", "body": "when a schedule is active", "icon": "chart", "color": "blue"},
        ],
    },
    "treatments": {
        "pain": "The next dose should not live in your head.",
        "promise": "Plans and doses stay easy to track.",
        "moment": "When treatment starts or a dose is given.",
        "quickWin": "Schedule, duration and doses in one clear flow.",
        "before": ["plan on paper", "doses kept in memory", "status unclear"],
        "after": ["treatment created", "dose logged fast", "status easy to check"],
        "steps": [
            {"title": "Create the plan", "body": "medicine, frequency and duration", "icon": "pills", "color": "blue"},
            {"title": "Log the dose", "body": "from home when you are busy", "icon": "shield", "color": "green"},
            {"title": "Check status", "body": "without manual math", "icon": "chart", "color": "accent2"},
        ],
    },
    "formula": {
        "pain": "How many servings are left?",
        "promise": "Formula stock stays clear.",
        "moment": "When you open a can or prepare feeds.",
        "quickWin": "Batch, grams, servings and feeding stay connected.",
        "before": ["can almost empty", "servings guessed", "usage tracked separately"],
        "after": ["batch added", "servings tracked", "connected to feeds"],
        "steps": [
            {"title": "Add the batch", "body": "brand, stage and grams", "icon": "bottle", "color": "amber"},
            {"title": "Track servings", "body": "without quick estimates", "icon": "chart", "color": "blue"},
            {"title": "Connect feeds", "body": "when meals are logged", "icon": "shield", "color": "green"},
        ],
    },
    "growth": {
        "pain": "Measurements should not get lost in photos.",
        "promise": "Weight and height stay organized.",
        "moment": "After weighing or a checkup.",
        "quickWin": "Measurements and progress in an easy chart.",
        "before": ["scale photos", "dates in notes", "progress hard to see"],
        "after": ["measurement saved", "clean history", "growth chart"],
        "steps": [
            {"title": "Add measurement", "body": "weight, height or head size", "icon": "chart", "color": "blue"},
            {"title": "Keep the date", "body": "so progress stays real", "icon": "shield", "color": "green"},
            {"title": "Check the chart", "body": "when you need context", "icon": "chart", "color": "accent2"},
        ],
    },
    "timeline": {
        "pain": "Vaccines are not just a list of dates.",
        "promise": "See what is next, what is done and what is optional.",
        "moment": "Before an appointment or when checking the schedule.",
        "quickWin": "Status, dates and context stay on the same timeline.",
        "before": ["dates in photos", "status unclear", "optional items forgotten"],
        "after": ["visible timeline", "status per vaccine", "upcoming dates clear"],
        "steps": [
            {"title": "Open timeline", "body": "quickly see what is next", "icon": "shield", "color": "blue"},
            {"title": "Check status", "body": "done, scheduled or optional", "icon": "chart", "color": "green"},
            {"title": "Keep context", "body": "useful for doctor visits", "icon": "shield", "color": "amber"},
        ],
    },
    "diversification": {
        "pain": "Solid foods create many small trials.",
        "promise": "Foods, reactions and allergens stay organized.",
        "moment": "When introducing something new or checking what worked.",
        "quickWin": "See what was accepted, refused and worth watching.",
        "before": ["foods in notes", "reactions forgotten", "allergens separate"],
        "after": ["foods organized", "reactions visible", "history by introduction"],
        "steps": [
            {"title": "Check the food", "body": "when it was introduced and how it went", "icon": "bottle", "color": "green"},
            {"title": "Review reaction", "body": "liked, refused or notes", "icon": "shield", "color": "amber"},
            {"title": "Return to history", "body": "without searching photos", "icon": "chart", "color": "blue"},
        ],
    },
    "teething": {
        "pain": "Teething comes with small questions and details.",
        "promise": "Progress, calendar and notes stay together.",
        "moment": "When a tooth appears or you check what may come next.",
        "quickWin": "The teething calendar becomes easy to review.",
        "before": ["dates kept in memory", "progress unclear", "notes separate"],
        "after": ["tooth marked", "calendar visible", "notes near progress"],
        "steps": [
            {"title": "See progress", "body": "erupted teeth and estimates", "icon": "chart", "color": "blue"},
            {"title": "Open details", "body": "calendar, hygiene and guidance", "icon": "shield", "color": "green"},
            {"title": "Keep notes", "body": "what you noticed then", "icon": "shield", "color": "amber"},
        ],
    },
    "development": {
        "pain": "Milestones do not arrive all at once.",
        "promise": "Track them by age, category and notes.",
        "moment": "When you notice something new or prepare a discussion.",
        "quickWin": "Progress becomes easier to see over time.",
        "before": ["observations forgotten", "categories mixed", "progress hard to track"],
        "after": ["milestones checked", "clear categories", "notes by age"],
        "steps": [
            {"title": "Check category", "body": "motor, language or social", "icon": "chart", "color": "blue"},
            {"title": "Review progress", "body": "what is observed and what follows", "icon": "shield", "color": "green"},
            {"title": "Keep the note", "body": "useful context later", "icon": "shield", "color": "accent2"},
        ],
    },
    "reports": {
        "pain": "When you need context, you cannot search five places.",
        "promise": "Reports collect relevant history in one flow.",
        "moment": "Before a checkup, discussion or review.",
        "quickWin": "Choose sections and see important data together.",
        "before": ["history scattered", "data searched manually", "context incomplete"],
        "after": ["sections selected", "data centralized", "report easy to review"],
        "steps": [
            {"title": "Choose sections", "body": "feeding, sleep, diapers, temperature", "icon": "chart", "color": "blue"},
            {"title": "Check context", "body": "what goes into the report", "icon": "shield", "color": "green"},
            {"title": "Keep the overview", "body": "useful for the next discussion", "icon": "chart", "color": "accent2"},
        ],
    },
}

L10N = {
    "ro": {
        "real_situation": "situatie reala",
        "less_to_remember": "mai putin de tinut minte",
        "before_vs": ["Inainte vs", "dupa Bebelul Meu"],
        "without_app": "fara app",
        "with_app": "cu app",
        "app_proof": ["Asa arata", "in aplicatie."],
        "short_flow": ["Un flux scurt", "pentru ziua reala."],
        "less_things": ["Mai putine lucruri", "de tinut minte."],
        "two_ways": ["Doua moduri", "de a nota."],
        "history_context": ["Istoric si context", "cand ai nevoie."],
        "meals_linked": ["Totul ramane", "legat de mese."],
        "treatment_check": ["Tratamentul ramane", "usor de verificat."],
        "wins": ["Ce castigi", "in fiecare zi."],
        "clear_journal": ["Un jurnal mai clar", "pentru fiecare zi."],
        "few_seconds": ["In cateva secunde", "ai contextul salvat."],
        "first_step": ["Primul pas", "direct in app."],
        "then_check": ["Apoi verifici", "ce conteaza."],
        "quick_cta": ["Noteaza rapid.", "Verifica usor."],
        "what_keep": ["Ce poti pastra", "intr-un singur loc?"],
        "three_things": ["Trei lucruri", "care raman clare."],
        "not_just_note": ["Nu e doar o nota.", "E istoric."],
        "busy_days": ["Bebelul Meu", "pentru zile pline."],
        "normal_day": ["O zi normala.", "Detalii multe."],
        "what_do": ["Ce faci", "cand apare momentul?"],
        "note_now": ["Notezi acum.", "Verifici mai tarziu."],
        "less_memory": ["Mai putina memorie", "folosita pe detalii."],
        "keep_context": ["Pastreaza contextul", "in bebelulmeu.ro"],
        "cta_default": ["Incearca", "bebelulmeu.ro"],
        "cta_open": "Deschide bebelulmeu.ro",
        "quick_card_title": "Rapid de notat",
        "quick_card_body": "din homepage sau pagina dedicata",
        "check_card_title": "Usor de verificat",
        "check_card_body": "istoric si context intr-un singur loc",
        "timeline_sub": "un flux scurt, fara sa schimbi contextul",
        "script_tail": "Mai putine lucruri de tinut minte, mai mult context intr-un singur loc.",
        "shot_list": "Generatorul alege automat intre formate: problema, doua metode, speed-run, checklist sau mini poveste.",
    },
    "en": {
        "real_situation": "real-life moment",
        "less_to_remember": "less to remember",
        "before_vs": ["Before vs", "after Bebelul Meu"],
        "without_app": "without app",
        "with_app": "with app",
        "app_proof": ["This is how it", "looks in the app."],
        "short_flow": ["A short flow", "for a real day."],
        "less_things": ["Less to keep", "in your head."],
        "two_ways": ["Two ways", "to log it."],
        "history_context": ["History and context", "when you need it."],
        "meals_linked": ["Everything stays", "connected to feeds."],
        "treatment_check": ["Treatment stays", "easy to check."],
        "wins": ["What you gain", "every day."],
        "clear_journal": ["A clearer log", "for every day."],
        "few_seconds": ["In a few seconds", "context is saved."],
        "first_step": ["First step", "right in the app."],
        "then_check": ["Then check", "what matters."],
        "quick_cta": ["Log fast.", "Check easily."],
        "what_keep": ["What can stay", "in one place?"],
        "three_things": ["Three things", "that stay clear."],
        "not_just_note": ["Not just a note.", "It is history."],
        "busy_days": ["Bebelul Meu", "for busy days."],
        "normal_day": ["A normal day.", "A lot to remember."],
        "what_do": ["What do you do", "when it happens?"],
        "note_now": ["Log it now.", "Check it later."],
        "less_memory": ["Less mental load", "for small details."],
        "keep_context": ["Keep context", "in bebelulmeu.ro"],
        "cta_default": ["Try", "bebelulmeu.ro"],
        "cta_open": "Open bebelulmeu.ro",
        "quick_card_title": "Quick to log",
        "quick_card_body": "from home or a dedicated page",
        "check_card_title": "Easy to check",
        "check_card_body": "history and context in one place",
        "timeline_sub": "a short flow without switching context",
        "script_tail": "Less to remember, more context in one place.",
        "shot_list": "The generator picks between: problem, two methods, speed-run, checklist or routine story.",
    },
}

CREATIVE_VARIANT_NAMES = [
    "full-flow-demo",
    "retention-demo",
    "hands-on-demo",
    "problem-solution",
    "two-methods",
    "speed-run",
    "checklist",
    "daily-story",
]

RANDOM_FEATURE_VARIANTS = ["full-flow-demo"]


def text_for(lang: str, key: str):
    return L10N.get(lang, L10N["ro"])[key]


def localize_feature(feature: dict, lang: str) -> dict:
    if lang != "en":
        return json.loads(json.dumps(feature, ensure_ascii=False))
    localized = json.loads(json.dumps(feature, ensure_ascii=False))
    localized.update(FEATURE_DEMOS_EN[feature["key"]])
    localized["key"] = feature["key"]
    localized["childProfile"] = feature.get("childProfile", "auto")
    return localized


def platform_defaults(platform: str, lang_override: str | None = None) -> dict:
    defaults = dict(PLATFORM_DEFAULTS[platform])
    if lang_override:
        defaults["lang"] = lang_override
    return defaults


def angle_for(feature: dict, lang: str = "ro") -> dict:
    fallback = {
        "pain": f"Prea multe detalii pentru {feature['badges'][0]}?",
        "promise": "Le pastrezi intr-un loc clar.",
        "moment": "Cand ai nevoie sa notezi rapid.",
        "quickWin": "Istoric si context fara cautari.",
        "before": ["notite separate", "detalii uitate", "istoric greu de gasit"],
        "after": ["notare rapida", "istoric clar", "context intr-un loc"],
        "steps": feature["cards"],
    }
    if lang == "en":
        fallback = {
            "pain": f"Too many details for {feature['badges'][0]}?",
            "promise": "Keep them in one clear place.",
            "moment": "When you need to log something fast.",
            "quickWin": "History and context without searching.",
            "before": ["separate notes", "forgotten details", "history hard to find"],
            "after": ["quick logging", "clear history", "context in one place"],
            "steps": feature["cards"],
        }
        return {**fallback, **FEATURE_ANGLES_EN.get(feature["key"], {})}
    return {**fallback, **FEATURE_ANGLES.get(feature["key"], {})}


def brand_config() -> dict:
    return {
        "name": "Bebelul Meu",
        "url": "bebelulmeu.ro",
        "logo": "src/assets/icons/appHeader.png",
    }


def color_config() -> dict:
    return {
        "ink": "#142036",
        "muted": "#586882",
        "accent": "#0cadad",
        "accent2": "#ee178b",
        "blue": "#2563eb",
        "amber": "#f59e0b",
        "green": "#10b981",
        "red": "#ef4444",
    }


def screenshot_items(screens: list[dict], layout: str = "pair") -> list[dict]:
    items: list[dict] = []
    if layout == "live-demo":
        selected = screens[:4]
    else:
        selected = screens[:1] if layout in {"hero", "phone-right"} else screens[:2]
    for index, item in enumerate(selected):
        shot = {
            "freshKey": item["key"],
            "path": "marketing/tiktok/01-overview/cover.ro.png",
            "cropY": item.get("cropY", 0.24),
        }
        if layout == "hero":
            shot.update({"box": [160, 385, 920, 1650], "radius": 58})
        elif layout == "phone-right":
            shot.update({"box": [585, 430, 1010, 1305], "radius": 44, "rotation": -2.0})
        elif layout == "tilted-pair":
            boxes = [[45, 500, 515, 1515], [565, 460, 1035, 1475]]
            rotations = [-3.2, 2.6]
            shot.update({"box": boxes[index], "radius": 44, "rotation": rotations[index]})
        elif layout == "live-demo":
            shot.update({"radius": 58})
        items.append(shot)
    return items


def live_demo_screen_sequence(feature: dict, screens: list[dict]) -> list[dict]:
    if not screens:
        return screens

    base_by_action = {
        "feeding-quick": {"key": "overview", "label": "acasa"},
        "diapers-quick": {"key": "overview", "label": "acasa"},
        "dose-quick": {"key": "overview", "label": "acasa"},
        "feeding-add": {"key": "feeding", "label": "pagina Hrana"},
        "sleep-add": {"key": "sleep", "label": "pagina Somn"},
        "diapers-add": {"key": "diapers", "label": "pagina Scutece"},
        "temperature-add": {"key": "temperature", "label": "pagina Temperatura"},
        "medicine-add": {"key": "medicine", "label": "pagina Medicamente"},
        "formula-add": {"key": "formula", "label": "pagina Lapte praf"},
        "growth-add": {"key": "growth", "label": "pagina Crestere"},
        "treatments-add": {"key": "treatments", "label": "pagina Tratamente"},
    }
    first_key = screens[0]["key"]
    base = base_by_action.get(first_key)
    if not base:
        return screens[:4]

    result = screens[1] if len(screens) > 1 else base
    review = screens[2] if len(screens) > 2 else result
    if review["key"] == first_key:
        review = result
    sequence = [base, screens[0], result]
    if review["key"] != result["key"]:
        sequence.append(review)
    return sequence[:4]


def title_scene(
    name: str,
    headline: str | list[str],
    subheadline: str | list[str],
    badges: list[str],
    duration: float = 2.1,
    layout: str = "center",
    screens: list[dict] | None = None,
    lang: str = "ro",
) -> dict:
    scene = {
        "type": "title",
        "name": name,
        "duration": duration,
        "randomize": {"shuffleBadges": layout not in {"diary"}, "accent": True, "motion": True, "duration": True},
        "logoSize": 220,
        "layout": layout,
        "headline": headline,
        "headlineSize": 72,
        "subheadline": subheadline,
        "subheadlineSize": 42,
        "badges": badges,
        "url": "bebelulmeu.ro",
    }
    if layout == "question":
        scene.update({"logoSize": 130, "headlineSize": 68, "subheadlineSize": 40})
    elif layout == "app-preview":
        scene.update({"logoSize": 88, "headlineSize": 66, "subheadlineSize": 38})
    elif layout == "checklist":
        scene.update({
            "logoSize": 150,
            "headlineSize": 66,
            "subheadlineSize": 36,
            "checkBody": "stays in history" if lang == "en" else "ramane in istoric",
        })
    elif layout == "diary":
        scene.update({"logoSize": 96, "headlineSize": 70, "subheadlineSize": 38})
    if screens:
        scene["screenshots"] = screenshot_items(screens, "app-preview" if layout == "app-preview" else "hero")
    return scene


def screenshot_scene(
    name: str,
    headline: str | list[str],
    screens: list[dict],
    footer: str,
    duration: float = 2.45,
    layout: str = "pair",
) -> dict:
    return {
        "type": "screenshot",
        "name": name,
        "duration": duration,
        "randomize": {"accent": True, "motion": True, "screenshotCrop": True, "duration": True},
        "headline": headline,
        "headlineSize": 62 if layout != "hero" else 58,
        "screenshots": screenshot_items(screens, layout),
        "footer": footer,
        "footerY": 1705,
    }


def timeline_scene(
    name: str,
    headline: str | list[str],
    steps: list[dict],
    screens: list[dict],
    footer: str,
    duration: float = 2.7,
    lang: str = "ro",
) -> dict:
    return {
        "type": "timeline",
        "name": name,
        "duration": duration,
        "randomize": {"accent": True, "motion": True, "duration": True},
        "headline": headline,
        "headlineSize": 62,
        "subheadline": text_for(lang, "timeline_sub"),
        "screenshots": screenshot_items(screens[:1], "phone-right"),
        "steps": steps[:3],
        "footer": footer,
        "footerY": 1705,
    }


def demo_action_labels(feature: dict, lang: str) -> list[str]:
    ro = {
        "feeding": ["Deschizi hranirea rapida", "Verifici formularul complet", "Salvezi masa", "Verifici istoricul"],
        "sleep": ["Deschizi formularul de somn", "Verifici intervalul", "Salvezi somnul", "Urmaresti totalul zilei"],
        "diapers": ["Notezi schimbarea rapida", "Adaugi un pachet", "Verifici stocul", "Urmaresti consumul"],
        "temperature": ["Adaugi temperatura", "Verifici data si ora", "Salvezi masurarea", "Revii la istoric"],
        "medicine": ["Adaugi medicamentul", "Verifici stocul si termenul", "Salvezi in cabinet", "Verifici tratamentele"],
        "treatments": ["Creezi tratamentul", "Verifici schema de doze", "Notezi o doza", "Revii la program"],
        "formula": ["Adaugi lotul", "Verifici portiile", "Salvezi stocul", "Folosesti la hranire"],
        "growth": ["Deschizi masuratorile", "Verifici graficul", "Derulezi istoricul", "Revii la trend"],
        "timeline": ["Deschizi timeline-ul", "Verifici urmatoarea data", "Te uiti la status", "Revii la context"],
        "diversification": ["Deschizi diversificarea", "Verifici alimentul", "Te uiti la reactie", "Revii la istoric"],
        "teething": ["Deschizi dentitia", "Verifici progresul", "Te uiti la calendar", "Revii la note"],
        "development": ["Deschizi dezvoltarea", "Verifici achizitiile", "Te uiti pe categorii", "Revii la progres"],
        "reports": ["Deschizi rapoartele", "Alegi sectiunile", "Verifici datele incluse", "Revii la export"],
    }
    en = {
        "feeding": ["Open quick feeding", "Check the full form", "Save the feed", "Check history"],
        "sleep": ["Open the sleep form", "Check the interval", "Save sleep", "Review daily total"],
        "diapers": ["Log a quick change", "Add a pack", "Check stock", "Review usage"],
        "temperature": ["Add temperature", "Check date and time", "Save reading", "Return to history"],
        "medicine": ["Add medicine", "Check stock and expiry", "Save to cabinet", "Check treatments"],
        "treatments": ["Create treatment", "Check dose schedule", "Log a dose", "Return to schedule"],
        "formula": ["Add the batch", "Check servings", "Save stock", "Use it in feeding"],
        "growth": ["Open measurements", "Check the chart", "Scroll history", "Return to trend"],
        "timeline": ["Open timeline", "Check the next date", "Review status", "Return to context"],
        "diversification": ["Open solid foods", "Check the food", "Review reaction", "Return to history"],
        "teething": ["Open teething", "Check progress", "Review calendar", "Return to notes"],
        "development": ["Open development", "Review milestones", "Check categories", "Return to progress"],
        "reports": ["Open reports", "Choose sections", "Check included data", "Return to export"],
    }
    fallback = (
        ["Deschizi actiunea", "Verifici detaliile", "Salvezi", "Verifici istoricul"]
        if lang == "ro"
        else ["Open action", "Check details", "Save", "Check history"]
    )
    return (en if lang == "en" else ro).get(feature["key"], fallback)


def live_demo_actions(feature: dict, action_screens: list[dict], lang: str) -> list[dict]:
    labels = demo_action_labels(feature, lang)
    last_screen = max(0, len(action_screens) - 1)
    form_screen = min(1, last_screen)
    result_screen = min(2, last_screen) if len(action_screens) > 2 else last_screen
    review_screen = last_screen
    add_point = {
        "feeding": [0.58, 0.42],
        "sleep": [0.54, 0.44],
        "diapers": [0.56, 0.46],
        "temperature": [0.54, 0.46],
        "medicine": [0.55, 0.44],
        "treatments": [0.55, 0.44],
        "formula": [0.55, 0.44],
        "growth": [0.55, 0.44],
    }.get(feature["key"], [0.56, 0.44])
    save_point = {
        "temperature": [0.52, 0.89],
        "growth": [0.52, 0.88],
        "sleep": [0.52, 0.88],
        "feeding": [0.52, 0.88],
    }.get(feature["key"], [0.52, 0.86])

    return [
        {
            "kind": "tap",
            "label": labels[0],
            "point": add_point,
            "screen": 0,
            "resultScreen": form_screen,
            "switchAt": 0.72,
            "pressStart": 0.44,
            "pressEnd": 0.68,
            "weight": 0.9,
        },
        {
            "kind": "form",
            "label": labels[1],
            "point": [0.52, 0.58],
            "screen": form_screen,
            "resultScreen": form_screen,
            "switchAt": 1.0,
            "showPointer": False,
            "weight": 1.25,
        },
        {
            "kind": "tap",
            "label": labels[2],
            "point": save_point,
            "screen": form_screen,
            "resultScreen": result_screen,
            "switchAt": 0.74,
            "pressStart": 0.46,
            "pressEnd": 0.7,
            "weight": 0.95,
        },
        {
            "kind": "scroll",
            "label": labels[3],
            "point": [0.54, 0.58],
            "screen": review_screen,
            "resultScreen": review_screen,
            "scroll": 0.06,
            "switchAt": 1.0,
            "pressStart": 0.22,
            "pressEnd": 0.78,
            "weight": 1.1,
        },
    ]


def live_demo_scene(
    name: str,
    feature: dict,
    headline: str | list[str],
    screens: list[dict],
    footer: str,
    duration: float = 3.35,
    lang: str = "ro",
    subheadline: str | None = None,
) -> dict:
    demo_screens = live_demo_screen_sequence(feature, screens)
    action_screens = screenshot_items(demo_screens, "live-demo")
    actions = live_demo_actions(feature, action_screens, lang)
    duration = max(duration, len(actions) * 1.1)
    return {
        "type": "live-demo",
        "name": name,
        "duration": duration,
        "randomize": {"accent": True, "duration": True},
        "headline": headline,
        "headlineSize": 58,
        "subheadline": subheadline or ("demo live, pas cu pas" if lang == "ro" else "live demo, step by step"),
        "subheadlineSize": 34,
        "screenshots": action_screens,
        "footer": footer,
        "box": [138, 370, 942, 1612],
        "actionBox": [102, 1642, 978, 1808],
        "actionBarStyle": "subtitle",
        "footerY": 1850,
        "actions": actions,
    }


def playwright_demo_scene(
    name: str,
    feature: dict,
    headline: str | list[str],
    footer: str,
    duration: float = 12.0,
    lang: str = "ro",
    subheadline: str | None = None,
) -> dict:
    return {
        "type": "playwright-demo",
        "name": name,
        "duration": duration,
        "randomize": {"accent": True},
        "headline": headline,
        "headlineSize": 58,
        "subheadline": subheadline or ("context, actiune, rezultat, legatura" if lang == "ro" else "context, action, result, connected flow"),
        "subheadlineSize": 34,
        "freshRecordingKey": feature["key"],
        "syncDurationToRecording": True,
        "recordingDurationPadding": 0.75,
        "playbackRate": 1.0,
        "path": "marketing/tiktok/recordings/placeholder.mp4",
        "footer": footer,
        "box": [222, 335, 858, 1668],
        "fitMode": "contain",
        "footerY": 1850,
    }


def compare_scene(name: str, feature: dict, screens: list[dict], duration: float = 2.65, lang: str = "ro") -> dict:
    angle = angle_for(feature, lang)
    shots = screenshot_items(screens[:1], "hero")
    if shots:
        shots[0].update({"box": [280, 1225, 800, 1745], "radius": 44})
    return {
        "type": "compare",
        "name": name,
        "duration": duration,
        "randomize": {"accent": True, "motion": True, "duration": True},
        "headline": text_for(lang, "before_vs"),
        "headlineSize": 62,
        "leftTitle": text_for(lang, "without_app"),
        "rightTitle": text_for(lang, "with_app"),
        "leftItems": angle["before"],
        "rightItems": angle["after"],
        "screenshots": shots,
        "footer": angle["quickWin"],
    }


def cards_scene(name: str, headline: str | list[str], cards: list[dict], duration: float = 2.35, visual: str = "none") -> dict:
    return {
        "type": "cards",
        "name": name,
        "duration": duration,
        "randomize": {"shuffleCards": True, "accent": True, "motion": True, "duration": True},
        "headline": headline,
        "headlineSize": 64,
        "visual": visual,
        "cardsY": 525 if visual == "none" else 1160,
        "cards": cards,
    }


def cta_scene(feature: dict, headline: str | list[str] | None = None, duration: float = 2.25, lang: str = "ro") -> dict:
    return {
        "type": "cta",
        "name": f"{feature['key']}-cta",
        "duration": duration,
        "randomize": {"shuffleCards": True, "motion": True, "duration": True},
        "headline": headline or text_for(lang, "cta_default"),
        "headlineSize": 66,
        "cards": [
            {
                "title": text_for(lang, "quick_card_title"),
                "body": text_for(lang, "quick_card_body"),
                "icon": "shield",
                "color": "green",
            },
            {
                "title": text_for(lang, "check_card_title"),
                "body": text_for(lang, "check_card_body"),
                "icon": "chart",
                "color": "blue",
            },
        ],
        "cta": text_for(lang, "cta_open"),
    }


def second_headline(feature: dict, lang: str = "ro") -> list[str]:
    if feature["key"] in {"feeding", "formula"}:
        return text_for(lang, "meals_linked")
    if feature["key"] in {"medicine", "treatments"}:
        return text_for(lang, "treatment_check")
    return text_for(lang, "history_context")


def demo_flow_copy(feature: dict, lang: str = "ro") -> dict[str, str | list[str]]:
    ro = {
        "feeding": {
            "headline": ["Notezi o masa", "cu volum real."],
            "subheadline": "alegi biberonul, scrii 120 ml, verifici istoricul",
            "footer": "masa se leaga natural de stocuri si istoric",
            "script": "Verifici ecranul, alegi Lapte matern biberon, introduci 120 ml, salvezi, apoi vezi istoricul si legatura cu laptele praf.",
            "shotList": "Demo complet hranire: context, actiune rapida, tip masa, 120 ml, salvare, istoric, legatura cu stocul de lapte praf.",
        },
        "sleep": {
            "headline": ["Adaugi un somn", "cu interval si nota."],
            "subheadline": "verifici istoricul, scrii nota, revii la grafic",
            "footer": "somnul ramane in lista, totaluri si grafic",
            "script": "Verifici istoricul de somn, adaugi un somn cu nota, salvezi si revii la lista si grafic.",
            "shotList": "Demo complet somn: istoric, formular, interval, nota, salvare, lista, grafic.",
        },
        "diapers": {
            "headline": ["Schimbi scutecul", "si notezi starea."],
            "subheadline": "notezi schimbarea si verifici stocul",
            "footer": "jurnalul si stocul raman impreuna",
            "script": "Notezi rapid schimbarea, salvezi in jurnal, apoi verifici pagina de scutece si deschizi adaugarea unui pachet.",
            "shotList": "Demo complet scutece: context, actiune rapida, tip scutec, nota, salvare, istoric, stoc, pachet nou.",
        },
        "temperature": {
            "headline": ["Salvezi temperatura", "cu ora si context."],
            "subheadline": "scrii 37.4, notezi contextul, verifici graficul",
            "footer": "valoarea intra in istoric si evolutie",
            "script": "Verifici istoricul, adaugi temperatura 37.4 cu nota dupa somn, salvezi si revii la grafic.",
            "shotList": "Demo complet temperatura: istoric, formular, valoare 37.4, nota, salvare, card rezultat, grafic.",
        },
        "medicine": {
            "headline": ["Adaugi medicamentul", "cu stoc si nota."],
            "subheadline": "completezi stocul si verifici tratamentele",
            "footer": "cabinetul se leaga de scheme active",
            "script": "Verifici cabinetul, completezi medicamentul cu stoc si nota, il salvezi, apoi vezi cum se leaga de tratamente.",
            "shotList": "Demo complet medicamente: cabinet, formular, nume, cantitate, termen, nota, salvare, tratamente active.",
        },
        "treatments": {
            "headline": ["Creezi tratamentul", "de la afectiune la doza."],
            "subheadline": "adaugi schema si verifici doza rapida",
            "footer": "programul apare in tratamente si doze",
            "script": "Verifici tratamentele, creezi afectiunea, adaugi medicamentul, doza si durata, apoi testezi fluxul de doza rapida.",
            "shotList": "Demo complet tratament: lista, afectiune, medicament, cantitate, doza, durata, salvare, tratament activ, doza rapida.",
        },
        "formula": {
            "headline": ["Adaugi cutia", "de lapte praf."],
            "subheadline": "adaugi stocul si il folosesti la hranire",
            "footer": "stocul, portiile si mesele se conecteaza",
            "script": "Verifici stocul, adaugi cutia Aptamil, alegi gramajul si mesele, apoi mergi in hranire si deschizi o masa cu formula.",
            "shotList": "Demo complet formula: stoc, formular, marca, etapa, gramaj, portii, salvare, pagina hrana, masa cu formula.",
        },
        "growth": {
            "headline": ["Verifici cresterea", "in grafic si istoric."],
            "subheadline": "vezi ultima masurare, istoricul si trendul",
            "footer": "masuratorile raman in grafic si istoric",
            "script": "Verifici evolutia, vezi ultima masurare, derulezi prin istoric si revii la graficul de crestere.",
            "shotList": "Demo complet crestere: grafic, ultima masurare, istoric, trend, context.",
        },
        "timeline": {
            "headline": ["Verifici vaccinurile", "ca un timeline real."],
            "subheadline": "vezi ce urmeaza, statusul si optionalul",
            "footer": "schema devine mai usor de verificat",
            "script": "Deschizi timeline-ul, verifici urmatoarele vaccinuri, derulezi prin statusuri si revii la contextul util pentru programare.",
            "shotList": "Demo complet vaccinuri: timeline, urmatoarea data, status, optional, derulare, context pentru medic.",
        },
        "diversification": {
            "headline": ["Urmaresti un aliment", "de la introducere la reactie."],
            "subheadline": "verifici alimentul, reactia si istoricul",
            "footer": "alimentele si observatiile raman impreuna",
            "script": "Deschizi diversificarea, verifici alimentele introduse, derulezi la reactii si revii la istoricul util pentru urmatoarea incercare.",
            "shotList": "Demo complet diversificare: alimente, alergeni, reactie, placut/refuzat, istoric, recomandari.",
        },
        "teething": {
            "headline": ["Verifici dentitia", "cu progres si detalii."],
            "subheadline": "calendar, dinti aparuti si note",
            "footer": "progresul dentitiei ramane usor de vazut",
            "script": "Deschizi dentitia, verifici calendarul, derulezi prin detalii si revii la notele si recomandarile de igiena.",
            "shotList": "Demo complet dentitie: calendar, dinte aparut, progres, detalii, igiena, recomandari.",
        },
        "development": {
            "headline": ["Verifici achizitiile", "pe categorii."],
            "subheadline": "motor, limbaj, progres si note",
            "footer": "dezvoltarea se vede mai clar in timp",
            "script": "Deschizi dezvoltarea, verifici progresul pe categorii, derulezi prin sfaturi si revii la notele utile.",
            "shotList": "Demo complet dezvoltare: progres, categorii, motor, limbaj, sfaturi, note.",
        },
        "reports": {
            "headline": ["Pregatesti raportul", "din datele salvate."],
            "subheadline": "alegi sectiuni si verifici ce intra",
            "footer": "contextul pentru discutii sta intr-un singur loc",
            "script": "Deschizi rapoartele, alegi sectiunile importante, verifici datele incluse si revii la imaginea de ansamblu.",
            "shotList": "Demo complet rapoarte: sectiuni, hranire, somn, temperatura, dezvoltare, export.",
        },
    }
    en = {
        "feeding": {
            "headline": ["Log a feed", "with a real amount."],
            "subheadline": "choose bottle, type 120 ml, review history",
            "footer": "feeding connects with stock and history",
            "script": "Review the screen, choose pumped milk, enter 120 ml, save, then check history and formula stock.",
            "shotList": "Full feeding demo: context, quick action, feed type, 120 ml, save, history, formula stock.",
        },
        "sleep": {
            "headline": ["Add sleep", "with time and note."],
            "subheadline": "review history, type note, return to chart",
            "footer": "sleep stays in history and totals",
            "script": "Review sleep history, add a sleep note, save and return to the list and chart.",
            "shotList": "Full sleep demo: history, form, interval, note, save, list, chart.",
        },
        "diapers": {
            "headline": ["Log a diaper", "with status."],
            "subheadline": "log the change and check stock",
            "footer": "log and stock stay together",
            "script": "Log a diaper change, save it, then review diaper stock and open a new pack action.",
            "shotList": "Full diaper demo: context, quick action, type, note, save, history, stock, new pack.",
        },
        "temperature": {
            "headline": ["Save temperature", "with time and context."],
            "subheadline": "type 37.4, add context, check chart",
            "footer": "the value goes into history and trend",
            "script": "Review history, add a 37.4 temperature reading with context, save and return to the chart.",
            "shotList": "Full temperature demo: history, form, value 37.4, note, save, result card, chart.",
        },
        "medicine": {
            "headline": ["Add medicine", "with stock and note."],
            "subheadline": "fill stock and review treatments",
            "footer": "the cabinet connects to active plans",
            "script": "Review the cabinet, fill medicine stock and note, save it, then check how it connects to treatments.",
            "shotList": "Full medicine demo: cabinet, form, name, quantity, shelf life, note, save, active treatments.",
        },
        "treatments": {
            "headline": ["Create treatment", "from condition to dose."],
            "subheadline": "add the plan and check quick dose",
            "footer": "the schedule appears in treatments and doses",
            "script": "Review treatments, create the condition, add medicine, dose and duration, then test the quick dose flow.",
            "shotList": "Full treatment demo: list, condition, medicine, quantity, dose, duration, save, active treatment, quick dose.",
        },
        "formula": {
            "headline": ["Add formula", "stock."],
            "subheadline": "add stock and use it in feeding",
            "footer": "stock, portions and meals connect",
            "script": "Review stock, add the Aptamil box, choose package size and meals, then go to feeding and open a formula meal.",
            "shotList": "Full formula demo: stock, form, brand, stage, package, portions, save, feeding page, formula meal.",
        },
        "growth": {
            "headline": ["Review growth", "in chart and history."],
            "subheadline": "see latest measurement, history and trend",
            "footer": "measurements stay in chart and history",
            "script": "Review progress, check the latest measurement, scroll through history and return to the growth chart.",
            "shotList": "Full growth demo: chart, latest measurement, history, trend, context.",
        },
        "timeline": {
            "headline": ["Review vaccines", "as a real timeline."],
            "subheadline": "see what is next, status and optional items",
            "footer": "the schedule becomes easier to review",
            "script": "Open the timeline, check upcoming vaccines, scroll through status and return to appointment context.",
            "shotList": "Full vaccine demo: timeline, next date, status, optional, scroll, doctor context.",
        },
        "diversification": {
            "headline": ["Track a food", "from trial to reaction."],
            "subheadline": "check food, reaction and history",
            "footer": "foods and observations stay together",
            "script": "Open solid foods, review introduced foods, scroll to reactions and return to useful history for the next trial.",
            "shotList": "Full solids demo: foods, allergens, reaction, liked/refused, history, recommendations.",
        },
        "teething": {
            "headline": ["Review teething", "with progress and details."],
            "subheadline": "calendar, erupted teeth and notes",
            "footer": "teething progress stays easy to see",
            "script": "Open teething, check the calendar, scroll through details and return to notes and hygiene guidance.",
            "shotList": "Full teething demo: calendar, erupted tooth, progress, details, hygiene, guidance.",
        },
        "development": {
            "headline": ["Review milestones", "by category."],
            "subheadline": "motor, language, progress and notes",
            "footer": "development becomes easier to see over time",
            "script": "Open development, review category progress, scroll through guidance and return to useful notes.",
            "shotList": "Full development demo: progress, categories, motor, language, guidance, notes.",
        },
        "reports": {
            "headline": ["Prepare a report", "from saved data."],
            "subheadline": "choose sections and check what is included",
            "footer": "discussion context stays in one place",
            "script": "Open reports, choose important sections, check included data and return to the overview.",
            "shotList": "Full reports demo: sections, feeding, sleep, temperature, development, export.",
        },
    }
    fallback = {
        "headline": feature["title"],
        "subheadline": "deschizi, completezi, salvezi" if lang == "ro" else "open, fill, save",
        "footer": angle_for(feature, lang)["quickWin"],
        "script": feature["caption"],
        "shotList": "Demo complet in aplicatie." if lang == "ro" else "Full in-app demo.",
    }
    copies = ro if lang == "ro" else en
    return {**fallback, **copies.get(feature["key"], {})}


def retention_hook_copy(feature: dict, lang: str = "ro") -> dict[str, str | list[str]]:
    angle = angle_for(feature, lang)
    if lang == "en":
        by_key = {
            "feeding": {
                "headline": ["Last feed?", "No guessing."],
                "subheadline": "open the app and log the amount",
                "caption": "Forgot the last feed? This is the exact flow I would use to log it fast.",
            },
            "sleep": {
                "headline": ["How much sleep", "today?"],
                "subheadline": "check the day before it turns into a guess",
                "caption": "When naps blur together, this keeps the day readable.",
            },
            "diapers": {
                "headline": ["How many diapers", "are left?"],
                "subheadline": "log the change, then check stock",
                "caption": "Diaper changes and stock in one flow, so you stop doing math in your head.",
            },
            "temperature": {
                "headline": ["Fever history", "matters."],
                "subheadline": "save value, time and context",
                "caption": "When temperature changes, the useful thing is the timeline, not a random photo.",
            },
            "medicine": {
                "headline": ["Where is that", "medicine note?"],
                "subheadline": "stock, expiry and treatment context",
                "caption": "Medicine stock is easier to trust when it is connected to the treatment plan.",
            },
            "treatments": {
                "headline": ["Next dose?", "Don't guess."],
                "subheadline": "create the plan, then log doses",
                "caption": "The treatment flow is built for the moments when you cannot keep every dose in your head.",
            },
            "formula": {
                "headline": ["Formula stock", "without guessing."],
                "subheadline": "add the box, then use it in feeds",
                "caption": "Formula stock and feeds should be connected, not tracked in two separate places.",
            },
            "growth": {
                "headline": ["Growth notes", "need a trend."],
                "subheadline": "save the measurement and check the chart",
                "caption": "Growth measurements are more useful when they become a clear trend.",
            },
            "timeline": {
                "headline": ["Next vaccine?", "See the timeline."],
                "subheadline": "status, optional items and dates",
                "caption": "Vaccine context works better as a timeline than scattered dates.",
            },
            "diversification": {
                "headline": ["New food?", "Track the reaction."],
                "subheadline": "foods, allergens and notes together",
                "caption": "Solid foods get easier when each trial has history and context.",
            },
            "teething": {
                "headline": ["Which tooth", "came next?"],
                "subheadline": "calendar, progress and notes",
                "caption": "Teething progress is much easier to review when the calendar and notes stay together.",
            },
            "development": {
                "headline": ["New milestone?", "Keep context."],
                "subheadline": "age, category and personal notes",
                "caption": "Development notes are more useful when they stay organized by category and age.",
            },
            "reports": {
                "headline": ["Need context?", "Build a report."],
                "subheadline": "choose sections and review history",
                "caption": "Reports turn scattered baby history into something easier to review.",
            },
        }
        fallback = {
            "headline": angle["pain"],
            "subheadline": angle["promise"],
            "caption": f"{angle['pain']} {angle['quickWin']}",
        }
        return {**fallback, **by_key.get(feature["key"], {})}

    by_key = {
        "feeding": {
            "headline": ["Ultima masa?", "Nu ghici."],
            "subheadline": "deschizi aplicatia si notezi cantitatea",
            "caption": "Ai uitat ultima masa? Asta e fluxul exact pentru notare rapida.",
        },
        "sleep": {
            "headline": ["Cat a dormit", "azi?"],
            "subheadline": "verifici ziua inainte sa devina estimare",
            "caption": "Cand somnurile se amesteca, istoricul face ziua citibila.",
        },
        "diapers": {
            "headline": ["Cate scutece", "mai sunt?"],
            "subheadline": "notezi schimbarea, apoi verifici stocul",
            "caption": "Schimbari si stoc in acelasi flux, ca sa nu mai calculezi pe fuga.",
        },
        "temperature": {
            "headline": ["La febra,", "istoricul conteaza."],
            "subheadline": "salvezi valoarea, ora si contextul",
            "caption": "Cand temperatura se schimba, conteaza cronologia, nu o poza pierduta in galerie.",
        },
        "medicine": {
            "headline": ["Unde ai notat", "medicamentul?"],
            "subheadline": "stoc, termen si legatura cu tratamentul",
            "caption": "Stocul de medicamente e mai util cand e legat de tratamentul activ.",
        },
        "treatments": {
            "headline": ["Doza urmatoare?", "Nu ghici."],
            "subheadline": "creezi schema si notezi dozele",
            "caption": "Fluxul de tratament e pentru momentele in care nu vrei sa tii dozele in minte.",
        },
        "formula": {
            "headline": ["Lapte praf", "fara estimari."],
            "subheadline": "adaugi cutia, apoi o folosesti la hranire",
            "caption": "Stocul de lapte praf si mesele trebuie sa fie conectate, nu tinute separat.",
        },
        "growth": {
            "headline": ["Masuratorile", "au nevoie de trend."],
            "subheadline": "salvezi valoarea si verifici graficul",
            "caption": "Masuratorile de crestere sunt mai utile cand devin un trend clar.",
        },
        "timeline": {
            "headline": ["Urmatorul vaccin?", "Vezi timeline-ul."],
            "subheadline": "status, optional si date importante",
            "caption": "Vaccinurile sunt mai usor de urmarit ca timeline, nu ca date imprastiate.",
        },
        "diversification": {
            "headline": ["Aliment nou?", "Urmaresti reactia."],
            "subheadline": "alimente, alergeni si note impreuna",
            "caption": "Diversificarea devine mai clara cand fiecare incercare are istoric si context.",
        },
        "teething": {
            "headline": ["Ce dinte", "a aparut?"],
            "subheadline": "calendar, progres si note",
            "caption": "Dentitia e mai usor de verificat cand progresul si notele stau impreuna.",
        },
        "development": {
            "headline": ["Achizitie noua?", "Pastrezi context."],
            "subheadline": "varsta, categorie si note personale",
            "caption": "Dezvoltarea e mai usor de urmarit cand observatiile raman pe categorii si varste.",
        },
        "reports": {
            "headline": ["Ai nevoie", "de context?"],
            "subheadline": "alegi sectiuni si verifici istoricul",
            "caption": "Rapoartele transforma istoricul imprastiat intr-un context usor de verificat.",
        },
    }
    fallback = {
        "headline": angle["pain"],
        "subheadline": angle["promise"],
        "caption": f"{angle['pain']} {angle['quickWin']}",
    }
    return {**fallback, **by_key.get(feature["key"], {})}


def social_caption_hook(feature: dict, lang: str = "ro") -> str:
    ro = {
        "feeding": "Ai uitat cand a mancat ultima data?",
        "sleep": "Cat a dormit azi, fara sa faci calcule din memorie?",
        "diapers": "Cate scutece mai sunt si cate ai schimbat azi?",
        "temperature": "Cand apare febra, ai nevoie de istoric, nu de poze pierdute.",
        "medicine": "Unde ai notat stocul, termenul si tratamentul?",
        "treatments": "Doza urmatoare nu ar trebui sa stea in capul tau.",
        "formula": "Cate portii mai ai din cutia de lapte praf?",
        "growth": "Pozele cu cantarul nu iti arata trendul.",
        "timeline": "Urmatorul vaccin nu ar trebui cautat prin poze si mesaje.",
        "diversification": "Aliment nou, reactie noua, inca o nota de tinut minte?",
        "teething": "Ce dinte a aparut si ce urmeaza?",
        "development": "Achizitiile apar treptat. Contextul se pierde repede.",
        "reports": "Cand mergi la control, nu vrei sa cauti istoricul in cinci locuri.",
    }
    en = {
        "feeding": "Forgot when the last feed happened?",
        "sleep": "How much did baby sleep today without doing memory math?",
        "diapers": "How many diapers are left, and how many changed today?",
        "temperature": "When fever shows up, you need history, not lost photos.",
        "medicine": "Where did you note stock, expiry and treatment context?",
        "treatments": "The next dose should not live in your head.",
        "formula": "How many servings are left in the formula box?",
        "growth": "Scale photos do not show the trend.",
        "timeline": "The next vaccine should not be hidden in photos and messages.",
        "diversification": "New food, new reaction, one more thing to remember?",
        "teething": "Which tooth appeared, and what comes next?",
        "development": "Milestones arrive gradually. Context disappears fast.",
        "reports": "Before a checkup, you should not search baby history in five places.",
    }
    return (en if lang == "en" else ro).get(feature["key"], angle_for(feature, lang)["pain"])


def caption_variants(feature: dict, lang: str = "ro") -> list[str]:
    angle = angle_for(feature, lang)
    hook = retention_hook_copy(feature, lang)
    demo = demo_flow_copy(feature, lang)
    opener = social_caption_hook(feature, lang)
    if lang == "en":
        return [
            (
                f"{opener}\n\n"
                f"{hook['caption']}\n\n"
                f"In this demo: {demo['script']}\n\n"
                f"Why it matters: {angle['quickWin']}\n\n"
                "Save this for the next busy baby-care day."
            ),
            (
                f"{opener}\n\n"
                f"This is the flow: {angle['promise']} The demo shows the screen, the relevant action and the place where you check it later.\n\n"
                f"{angle['quickWin']}\n\n"
                "Try it when the small details start living in your head."
            ),
            (
                f"Small baby-care detail, big mental load.\n\n"
                f"{hook['caption']} The point is not to log more things. The point is to have context when you need it.\n\n"
                f"{angle['quickWin']}\n\n"
                "Follow for practical baby-tracking flows."
            ),
        ]
    return [
        (
            f"{opener}\n\n"
            f"{hook['caption']}\n\n"
            f"In demo: {demo['script']}\n\n"
            f"De ce conteaza: {angle['quickWin']}\n\n"
            "Salveaza postarea pentru urmatoarea zi in care ai prea multe detalii de tinut minte."
        ),
        (
            f"{opener}\n\n"
            f"Flow-ul e simplu: {angle['promise']} In clip vezi ecranul, actiunea relevanta si locul in care verifici informatia mai tarziu.\n\n"
            f"{angle['quickWin']}\n\n"
            "Incearca-l cand tracking-ul bebelusului incepe sa stea prea mult in capul tau."
        ),
        (
            f"Un detaliu mic, dar usor de uitat intr-o zi plina.\n\n"
            f"{hook['caption']} Ideea nu e sa notezi mai mult, ci sa ai context cand chiar ai nevoie.\n\n"
            f"{angle['quickWin']}\n\n"
            "Urmareste pentru flow-uri practice din Bebelul Meu."
        ),
    ]


def hashtag_variants(platform: str, feature: dict, lang: str = "ro") -> list[str]:
    feature_tags_ro = {
        "feeding": "#alaptare #hranirebebelus #laptematern",
        "sleep": "#somnbebelus #rutinabebelus #parenting",
        "diapers": "#scutece #bebelusi #stocuribebelus",
        "temperature": "#temperaturabebelus #febra #sanatatebebelus",
        "medicine": "#medicamente #tratamentecopii #parinti",
        "treatments": "#tratament #doze #sanatatecopii",
        "formula": "#laptepraf #hranirebebelus #stocuri",
        "growth": "#cresterebebelus #masuratori #graficcrestere",
        "timeline": "#vaccinuribebelus #schemaVaccinare #sanatatebebelus",
        "diversification": "#diversificare #alimentatiebebelus #alergeni",
        "teething": "#dentitiebebelus #dintisori #bebelusi",
        "development": "#dezvoltarebebelus #achizitiibebelus #parenting",
        "reports": "#jurnalbebelus #rapoarte #sanatatebebelus",
    }
    feature_tags_en = {
        "feeding": "#babyfeeding #breastfeeding #babytracker",
        "sleep": "#babysleep #newparents #babytracker",
        "diapers": "#diapers #babycare #newparents",
        "temperature": "#babyhealth #fever #babytracker",
        "medicine": "#medicine #babyhealth #parenting",
        "treatments": "#treatment #babyhealth #newparents",
        "formula": "#formula #babyfeeding #babytracker",
        "growth": "#babygrowth #babytracker #newparents",
        "timeline": "#vaccines #babyhealth #babytracker",
        "diversification": "#solidfoods #babyfeeding #allergens",
        "teething": "#teething #babycare #newparents",
        "development": "#babymilestones #babydevelopment #parenting",
        "reports": "#babytracker #babyhealth #parenting",
    }
    if lang == "en":
      base = "#BabyTracker #NewParents #BabyCare"
      return [
          f"{base} {feature_tags_en.get(feature['key'], '#Parenting')}",
          f"#Parenting #BabyApp {feature_tags_en.get(feature['key'], '#BabyLog')}",
          f"#NewParents #BabyLog {feature_tags_en.get(feature['key'], '#BabyCare')}",
      ]
    platform_ro = {
        "tiktok": "#BebelulMeu #bebelusi #parentingromania",
        "instagram": "#BebelulMeu #bebelusi #reelsromania",
        "facebook": "#BebelulMeu #bebelusi #parentingromania",
        "twitter": "#BebelulMeu #bebelusi #parenting",
    }.get(platform, "#BebelulMeu #bebelusi")
    specific = feature_tags_ro.get(feature["key"], "#jurnalbebelus")
    return [
        f"{platform_ro} {specific}",
        f"{specific} #jurnalbebelus #aplicatiebebelusi",
        f"#parinti #bebelusi {specific}",
    ]


def creative_variants(feature: dict, lang: str = "ro") -> list[dict]:
    angle = angle_for(feature, lang)
    demo_copy = demo_flow_copy(feature, lang)
    hook_copy = retention_hook_copy(feature, lang)
    first_screens = feature["screens"][:2]
    second_screens = feature["screens"][2:] or feature["screens"][1:] or feature["screens"][:1]
    first_labels = " + ".join(item["label"] for item in first_screens)
    second_labels = " + ".join(item["label"] for item in second_screens)
    voice_prefix = "Voice-over optional" if lang == "en" else "Voice-over optional"

    return [
        {
            "name": "full-flow-demo",
            "format": "complete-human-flow",
            "caption": f"{angle['pain']} {feature['caption']}",
            "script": f'{voice_prefix}:\n"{angle["pain"]} {demo_copy["script"]} {angle["quickWin"]}"',
            "shotList": (
                "Hook, context map, complete browser flow, connected result, benefit proof, CTA."
                if lang == "en"
                else "Hook, harta contextului, flow complet in browser, rezultat conectat, dovada beneficiu, CTA."
            ),
            "scenes": [
                title_scene(
                    f"{feature['key']}-full-hook",
                    hook_copy["headline"],
                    str(hook_copy["subheadline"]),
                    [feature["badges"][0], text_for(lang, "real_situation"), text_for(lang, "less_to_remember")],
                    1.35,
                    "question",
                    lang=lang,
                ),
                timeline_scene(
                    f"{feature['key']}-full-context",
                    text_for(lang, "what_do"),
                    angle["steps"],
                    first_screens,
                    angle["moment"],
                    2.85,
                    lang,
                ),
                playwright_demo_scene(
                    f"{feature['key']}-full-browser-flow",
                    feature,
                    demo_copy["headline"],
                    str(demo_copy["footer"]),
                    16.0,
                    lang,
                    str(demo_copy["subheadline"]),
                ),
                live_demo_scene(
                    f"{feature['key']}-full-review",
                    feature,
                    text_for(lang, "then_check"),
                    first_screens + second_screens[:2],
                    angle["quickWin"],
                    4.8,
                    lang,
                    "rezultatul ramane verificabil" if lang == "ro" else "the result stays reviewable",
                ),
                compare_scene(f"{feature['key']}-full-before-after", feature, first_screens, 2.5, lang),
                cards_scene(f"{feature['key']}-full-benefits", text_for(lang, "wins"), angle["steps"], 2.65, "chart"),
                cta_scene(feature, text_for(lang, "quick_cta"), 1.9, lang),
            ],
        },
        {
            "name": "retention-demo",
            "format": "hook-first-demo",
            "caption": str(hook_copy["caption"]),
            "script": f'{voice_prefix}:\n"{hook_copy["caption"]} {demo_copy["script"]}"',
            "shotList": "Hook in primele secunde, demo real, rezultat, CTA." if lang == "ro" else "First-seconds hook, real demo, result, CTA.",
            "scenes": [
                title_scene(
                    f"{feature['key']}-retention-hook",
                    hook_copy["headline"],
                    str(hook_copy["subheadline"]),
                    [feature["badges"][0], text_for(lang, "real_situation"), text_for(lang, "less_to_remember")],
                    0.95,
                    "question",
                    lang=lang,
                ),
                playwright_demo_scene(
                    f"{feature['key']}-retention-demo",
                    feature,
                    demo_copy["headline"],
                    str(demo_copy["footer"]),
                    12.0,
                    lang,
                    str(demo_copy["subheadline"]),
                ),
                cards_scene(f"{feature['key']}-retention-payoff", angle["quickWin"], angle["steps"][:2], 1.9, "none"),
                cta_scene(feature, text_for(lang, "quick_cta"), 1.75, lang),
            ],
        },
        {
            "name": "hands-on-demo",
            "format": "human-demo",
            "caption": feature["caption"],
            "script": f'{voice_prefix}:\n"{demo_copy["script"]}"',
            "shotList": str(demo_copy["shotList"]),
            "scenes": [
                title_scene(
                    f"{feature['key']}-hook",
                    feature["title"],
                    feature["subtitle"],
                    feature["badges"],
                    1.45,
                    "center",
                    None,
                    lang=lang,
                ),
                playwright_demo_scene(
                    f"{feature['key']}-hands-on",
                    feature,
                    demo_copy["headline"],
                    str(demo_copy["footer"]),
                    12.0,
                    lang,
                    str(demo_copy["subheadline"]),
                ),
                cta_scene(feature, text_for(lang, "quick_cta"), 2.0, lang),
            ],
        },
        {
            "name": "problem-solution",
            "format": "pain-point",
            "caption": f"{angle['pain']} {feature['caption']}",
            "script": f'{voice_prefix}:\n"{angle["pain"]} {angle["promise"]} {angle["quickWin"]}"',
            "shotList": "Problem hook, comparison, app proof, short flow, CTA." if lang == "en" else "Hook cu problema reala, comparatie, app in actiune, flux scurt, CTA.",
            "scenes": [
                title_scene(f"{feature['key']}-problem", angle["pain"], angle["promise"], [text_for(lang, "real_situation"), feature["badges"][0], text_for(lang, "less_to_remember")], 1.9, "question", lang=lang),
                compare_scene(f"{feature['key']}-compare", feature, first_screens, 2.65, lang),
                live_demo_scene(f"{feature['key']}-app-proof", feature, text_for(lang, "app_proof"), first_screens + second_screens[:1], first_screens[0]["label"], 3.35, lang),
                timeline_scene(f"{feature['key']}-short-flow", text_for(lang, "short_flow"), angle["steps"], first_screens, angle["moment"], 2.65, lang),
                cta_scene(feature, text_for(lang, "less_things"), 2.15, lang),
            ],
        },
        {
            "name": "two-methods",
            "format": "feature-demo",
            "caption": feature["caption"],
            "script": f'{voice_prefix}:\n"{angle["promise"]} {feature["caption"]}"',
            "shotList": "Hook, two usage methods, history, benefits, CTA." if lang == "en" else "Hook, doua metode de folosire, istoric, beneficii, CTA.",
            "scenes": [
                title_scene(f"{feature['key']}-hook", feature["title"], feature["subtitle"], feature["badges"], 2.15, "app-preview", first_screens[:1], lang=lang),
                live_demo_scene(f"{feature['key']}-two-ways", feature, text_for(lang, "two_ways"), first_screens + second_screens[:1], first_labels, 3.35, lang),
                screenshot_scene(f"{feature['key']}-history", second_headline(feature, lang), second_screens, second_labels, 2.35, "hero"),
                cards_scene(f"{feature['key']}-benefits", text_for(lang, "wins"), feature["cards"], 2.45, "none"),
                cta_scene(feature, text_for(lang, "clear_journal"), 2.25, lang),
            ],
        },
        {
            "name": "speed-run",
            "format": "fast-demo",
            "caption": f"{angle['promise']} {angle['quickWin']}",
            "script": f'{voice_prefix}:\n"{angle["moment"]} {angle["promise"]}"',
            "shotList": "Fast flow, main screen, result, short CTA." if lang == "en" else "Flow rapid, ecran principal, rezultat, CTA scurt.",
            "scenes": [
                live_demo_scene(f"{feature['key']}-speed", feature, text_for(lang, "few_seconds"), first_screens + second_screens[:1], angle["promise"], 3.25, lang),
                screenshot_scene(f"{feature['key']}-screen-a", text_for(lang, "first_step"), first_screens[:1], first_screens[0]["label"], 2.15, "hero"),
                screenshot_scene(f"{feature['key']}-screen-b", text_for(lang, "then_check"), second_screens, second_labels, 2.15, "tilted-pair"),
                cta_scene(feature, text_for(lang, "quick_cta"), 2.05, lang),
            ],
        },
        {
            "name": "checklist",
            "format": "benefit-list",
            "caption": f"{angle['quickWin']} {feature['caption']}",
            "script": f'{voice_prefix}:\n"{angle["quickWin"]} {"Useful when days get busy." if lang == "en" else "Asta e util cand zilele se amesteca."}"',
            "shotList": "Benefit checklist, proof screen, comparison, CTA." if lang == "en" else "Checklist de beneficii, ecran de dovada, comparatie, CTA.",
            "scenes": [
                title_scene(f"{feature['key']}-checklist-hook", text_for(lang, "what_keep"), angle["quickWin"], feature["badges"], 2.0, "checklist", lang=lang),
                cards_scene(f"{feature['key']}-checklist", text_for(lang, "three_things"), angle["steps"], 2.55, "none"),
                live_demo_scene(f"{feature['key']}-proof", feature, text_for(lang, "not_just_note"), first_screens + second_screens[:1], second_labels, 3.25, lang),
                compare_scene(f"{feature['key']}-before-after", feature, first_screens, 2.45, lang),
                cta_scene(feature, text_for(lang, "busy_days"), 2.15, lang),
            ],
        },
        {
            "name": "daily-story",
            "format": "routine-story",
            "caption": f"{angle['moment']} {feature['caption']}",
            "script": f'{voice_prefix}:\n"{angle["moment"]} {angle["promise"]} {"In the end, history is easy to check." if lang == "en" else "La final, ai istoricul la indemana."}"',
            "shotList": "Short day story, first screen, second screen, conclusion, CTA." if lang == "en" else "Mini poveste de zi, primul ecran, al doilea ecran, concluzie, CTA.",
            "scenes": [
                title_scene(f"{feature['key']}-story-hook", text_for(lang, "normal_day"), angle["moment"], (["morning", "evening", feature["badges"][0]] if lang == "en" else ["dimineata", "seara", feature["badges"][0]]), 2.0, "diary", lang=lang),
                timeline_scene(f"{feature['key']}-story-flow", text_for(lang, "what_do"), angle["steps"], first_screens, angle["quickWin"], 2.7, lang),
                live_demo_scene(f"{feature['key']}-story-screen", feature, text_for(lang, "note_now"), first_screens + second_screens[:1], first_labels, 3.25, lang),
                cards_scene(f"{feature['key']}-story-benefits", text_for(lang, "less_memory"), feature["cards"], 2.35, "phone"),
                cta_scene(feature, text_for(lang, "keep_context"), 2.15, lang),
            ],
        },
    ]


def feature_config(
    feature: dict,
    forced_variant: str | None = None,
    platform: str = "tiktok",
    lang: str = "ro",
) -> dict:
    feature = localize_feature(feature, lang)
    defaults = platform_defaults(platform, lang)
    variants = creative_variants(feature, lang)
    captions = caption_variants(feature, lang)
    config = {
        "slug": feature["slug"],
        "lang": lang,
        "platform": platform,
        "outputRoot": defaults["outputRoot"],
        "uniqueOutput": True,
        "freshScreenshots": {
            "enabled": forced_variant != "hands-on-demo",
            "lang": lang,
            "childProfile": feature.get("childProfile", "auto"),
            "keys": [item["key"] for item in feature["screens"]],
        },
        "freshRecordings": {
            "enabled": True,
            "lang": lang,
            "childProfile": feature.get("childProfile", "auto"),
        },
        "width": 1080,
        "height": 1920,
        "fps": 30 if forced_variant == "full-flow-demo" else 24,
        "crf": 16 if forced_variant == "full-flow-demo" else 18,
        "transition": 0.0,
        "brand": brand_config(),
        "colors": color_config(),
        "audio": audio_config(feature_audio_moods(feature)),
        "caption": captions[0],
        "captionVariants": captions,
        "hashtags": defaults["hashtags"],
        "hashtagVariants": hashtag_variants(platform, feature, lang),
        "script": (
            'Voice-over optional:\n"'
            + feature["caption"]
            + f' {text_for(lang, "script_tail")}"'
        ),
        "shotList": text_for(lang, "shot_list"),
        "scenes": variants[0]["scenes"],
        "creativeVariants": variants,
    }
    if forced_variant:
        config["forceCreativeVariant"] = forced_variant
    return config


def write_feature_configs(
    batch_dir: Path,
    features: list[dict],
    variants_per_feature: int = 1,
    platform: str = "tiktok",
    lang: str = "ro",
) -> list[dict[str, str]]:
    config_dir = batch_dir / "generated-configs"
    config_dir.mkdir(parents=True, exist_ok=True)
    jobs: list[dict[str, str]] = []
    rng = random.Random(time.time_ns())
    for feature in features:
        localized = localize_feature(feature, lang)
        if variants_per_feature <= 1:
            config = feature_config(feature, "full-flow-demo", platform=platform, lang=lang)
            config_path = config_dir / f"{feature['key']}.json"
            config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            jobs.append(
                {
                    "name": localized["name"],
                    "config": relative(config_path),
                    "childProfile": feature.get("childProfile", "auto"),
                }
            )
            continue

        forced_variants = CREATIVE_VARIANT_NAMES[:]
        rng.shuffle(forced_variants)
        for index in range(variants_per_feature):
            forced_variant = forced_variants[index % len(forced_variants)]
            config = feature_config(feature, forced_variant, platform=platform, lang=lang)
            config_path = config_dir / f"{feature['key']}-{index + 1:02d}-{forced_variant}.json"
            config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            jobs.append(
                {
                    "name": f"{localized['name']}-{forced_variant}",
                    "config": relative(config_path),
                    "childProfile": feature.get("childProfile", "auto"),
                }
            )
    return jobs


def write_random_feature_config(
    batch_dir: Path,
    platform: str = "tiktok",
    lang: str = "ro",
) -> list[dict[str, str]]:
    config_dir = batch_dir / "generated-configs"
    config_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(time.time_ns())
    feature = rng.choice(FEATURE_DEMOS)
    forced_variant = rng.choice(RANDOM_FEATURE_VARIANTS)
    localized = localize_feature(feature, lang)
    config = feature_config(feature, forced_variant, platform=platform, lang=lang)
    config["randomFeature"] = True
    config["randomSeed"] = time.time_ns()
    config_path = config_dir / f"random-{feature['key']}-{forced_variant}.json"
    config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return [
        {
            "name": f"random-{localized['name']}-{forced_variant}",
            "config": relative(config_path),
            "childProfile": feature.get("childProfile", "auto"),
            "randomFeature": feature["key"],
            "creativeVariant": forced_variant,
        }
    ]


def newest_video(slug: str, output_root: str, lang: str) -> dict[str, str]:
    root = ROOT / output_root / slug
    candidates = []
    if root.exists():
        for child in root.iterdir():
            video = child / f"{slug}.mp4"
            if child.is_dir() and video.exists():
                candidates.append((child.stat().st_mtime, child, video))
    if not candidates:
        raise FileNotFoundError(f"No generated MP4 found for slug {slug}")

    _, run_dir, video = max(candidates, key=lambda item: item[0])
    meta_crosspost_video = create_meta_crosspost_video(video)
    output = {
        "runDir": relative(run_dir),
        "video": relative(video),
        "cover": relative(run_dir / f"cover.{lang}.jpg"),
        "contactSheet": relative(run_dir / f"contact-sheet.{lang}.jpg"),
        "metadata": relative(run_dir / "run-metadata.json"),
    }
    if meta_crosspost_video:
        output["metaCrosspostVideo"] = relative(meta_crosspost_video)
    return output


def run_job(job: dict[str, str]) -> dict:
    config_path = ROOT / job["config"]
    config = load_json(config_path)
    slug = config["slug"]
    settings = config.get("freshScreenshots", {})
    lang = str(config.get("lang") or (settings.get("lang") if isinstance(settings, dict) else None) or "ro")
    output_root = str(config.get("outputRoot", "marketing/tiktok"))
    command = [
        sys.executable,
        str(ROOT / "scripts" / "generate-promo-video.py"),
        "--config",
        job["config"],
        "--child-profile",
        job["childProfile"],
    ]

    print(f"\nGenerating {job['name']} ({job['childProfile']})", flush=True)
    started_at = datetime.now().isoformat(timespec="seconds")
    subprocess.run(command, cwd=ROOT, env={**os.environ, "MARKETING_BASE_URL": BASE_URL}, check=True)
    output = newest_video(slug, output_root, lang)
    return {
        "name": job["name"],
        "config": job["config"],
        "childProfile": job["childProfile"],
        "startedAt": started_at,
        "completedAt": datetime.now().isoformat(timespec="seconds"),
        **output,
    }


def write_batch_manifest(
    batch_dir: Path,
    defaults: dict,
    args: argparse.Namespace,
    jobs: list[dict],
    outputs: list[dict] | None = None,
    configs_only: bool = False,
) -> Path:
    batch_root = batch_dir.parent
    manifest = {
        "batchId": batch_dir.name,
        "createdAt": datetime.now().isoformat(timespec="seconds"),
        "baseUrl": BASE_URL,
        "platform": args.platform,
        "platformLabel": defaults["label"],
        "language": defaults["lang"],
        "set": args.set,
        "feature": args.feature,
        "variantsPerFeature": max(1, int(args.variants)),
        "configsOnly": configs_only,
        "sourceJobs": jobs,
        "jobs": outputs if outputs is not None else jobs,
    }
    manifest_path = batch_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    latest_name = "latest-configs.json" if configs_only else "latest.json"
    (batch_root / latest_name).write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    if outputs:
        (batch_dir / "videos.txt").write_text(
            "\n".join(item["video"] for item in outputs) + "\n",
            encoding="utf-8",
        )
        meta_crosspost_videos = [item["metaCrosspostVideo"] for item in outputs if item.get("metaCrosspostVideo")]
        if meta_crosspost_videos:
            (batch_dir / "videos-meta-crosspost.txt").write_text(
                "\n".join(meta_crosspost_videos) + "\n",
                encoding="utf-8",
            )
    return manifest_path


def jobs_from_manifest(manifest_path: Path) -> tuple[dict, list[dict[str, str]]]:
    manifest = load_json(manifest_path)
    jobs = manifest.get("sourceJobs") or [
        item for item in manifest.get("jobs", []) if isinstance(item, dict) and item.get("config")
    ]
    if not jobs:
        raise ValueError(f"No source jobs found in manifest: {manifest_path}")
    return manifest, jobs


def select_jobs(args: argparse.Namespace, batch_dir: Path) -> list[dict[str, str]]:
    variants_per_feature = max(1, int(args.variants))
    defaults = platform_defaults(args.platform, args.lang)
    platform = args.platform
    lang = defaults["lang"]
    if args.random_feature:
        return write_random_feature_config(batch_dir, platform, lang)

    if args.feature:
        features = [feature for feature in FEATURE_DEMOS if feature["key"] == args.feature]
        if not features:
            known = ", ".join(feature["key"] for feature in FEATURE_DEMOS)
            raise ValueError(f"Unknown feature {args.feature!r}. Known features: {known}")
        return write_feature_configs(batch_dir, features, variants_per_feature, platform, lang)

    if args.set == "campaign":
        if platform != "tiktok":
            raise ValueError("Campaign presets are currently available only for TikTok. Use --set features for Reels/Twitter videos.")
        return AUTO_JOBS
    if args.set == "features":
        return write_feature_configs(batch_dir, FEATURE_DEMOS, variants_per_feature, platform, lang)
    if platform != "tiktok":
        return write_feature_configs(batch_dir, FEATURE_DEMOS, variants_per_feature, platform, lang)
    return AUTO_JOBS + write_feature_configs(batch_dir, FEATURE_DEMOS, variants_per_feature, platform, lang)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate short-form campaign and feature videos without interactive input.")
    parser.add_argument("--platform", choices=sorted(PLATFORM_DEFAULTS), default="tiktok")
    parser.add_argument("--lang", choices=["ro", "en"], help="Override platform language. Defaults to RO except Twitter/X, which uses EN.")
    parser.add_argument("--set", choices=["all", "campaign", "features"], default="all")
    parser.add_argument("--feature", choices=[feature["key"] for feature in FEATURE_DEMOS])
    parser.add_argument("--random-feature", action="store_true", help="Generate one random feature with a complete demo flow.")
    parser.add_argument("--variants", type=int, default=1, help="Generate multiple creative variants for each selected feature.")
    parser.add_argument("--configs-only", action="store_true", help="Write video config JSON files and stop before rendering.")
    parser.add_argument("--from-manifest", help="Render jobs from an existing configs-only batch manifest.")
    args = parser.parse_args()

    ensure_audio_assets()

    if args.from_manifest:
        manifest_path = ROOT / args.from_manifest
        if not manifest_path.exists():
            manifest_path = Path(args.from_manifest)
        manifest_path = manifest_path.resolve()
        manifest, jobs = jobs_from_manifest(manifest_path)
        args.platform = str(manifest.get("platform", args.platform))
        args.lang = str(manifest.get("language") or args.lang or platform_defaults(args.platform, None)["lang"])
        args.set = str(manifest.get("set", args.set))
        args.feature = manifest.get("feature")
        args.variants = int(manifest.get("variantsPerFeature", args.variants))
        defaults = platform_defaults(args.platform, args.lang)
        batch_dir = manifest_path.parent
    else:
        defaults = platform_defaults(args.platform, args.lang)
        batch_id = datetime.now().strftime("%Y%m%d-%H%M%S")
        batch_root = ROOT / defaults["outputRoot"] / "auto-batches"
        batch_dir = batch_root / batch_id
        batch_dir.mkdir(parents=True, exist_ok=True)
        jobs = select_jobs(args, batch_dir)

    if args.configs_only:
        manifest_path = write_batch_manifest(batch_dir, defaults, args, jobs, configs_only=True)
        print(f"Config manifest: {relative(manifest_path)}")
        for job in jobs:
            print(f"- {job['name']}: {job['config']}")
        return

    server = start_server()
    outputs: list[dict] = []

    try:
        for job in jobs:
            outputs.append(run_job(job))
    finally:
        stop_server(server)

    manifest_path = write_batch_manifest(batch_dir, defaults, args, jobs, outputs=outputs)

    print(f"\nGenerated {defaults['label']} videos:")
    for item in outputs:
        print(f"- {item['name']}: {item['video']}")
        if item.get("metaCrosspostVideo"):
            print(f"  Meta FB+IG: {item['metaCrosspostVideo']}")
    print(f"Batch manifest: {relative(manifest_path)}")


if __name__ == "__main__":
    main()
