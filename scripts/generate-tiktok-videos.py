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
}


def relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT.resolve())).replace("\\", "/")
    except ValueError:
        return str(path.resolve())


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
    }
    return by_feature.get(feature["key"], ["friendly", "positive", "demo"])


def ensure_audio_assets() -> None:
    manifest_path = ROOT / "marketing" / "tiktok" / "audio" / "manifest.json"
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
    print(f"Downloading TikTok audio assets ({len(missing)} missing)", flush=True)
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

CREATIVE_VARIANT_NAMES = ["problem-solution", "two-methods", "speed-run", "checklist", "daily-story"]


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
        items.append(shot)
    return items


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


def creative_variants(feature: dict, lang: str = "ro") -> list[dict]:
    angle = angle_for(feature, lang)
    first_screens = feature["screens"][:2]
    second_screens = feature["screens"][2:] or feature["screens"][:1]
    first_labels = " + ".join(item["label"] for item in first_screens)
    second_labels = " + ".join(item["label"] for item in second_screens)
    voice_prefix = "Voice-over optional" if lang == "en" else "Voice-over optional"

    return [
        {
            "name": "problem-solution",
            "format": "pain-point",
            "caption": f"{angle['pain']} {feature['caption']}",
            "script": f'{voice_prefix}:\n"{angle["pain"]} {angle["promise"]} {angle["quickWin"]}"',
            "shotList": "Problem hook, comparison, app proof, short flow, CTA." if lang == "en" else "Hook cu problema reala, comparatie, app in actiune, flux scurt, CTA.",
            "scenes": [
                title_scene(f"{feature['key']}-problem", angle["pain"], angle["promise"], [text_for(lang, "real_situation"), feature["badges"][0], text_for(lang, "less_to_remember")], 1.9, "question", lang=lang),
                compare_scene(f"{feature['key']}-compare", feature, first_screens, 2.65, lang),
                screenshot_scene(f"{feature['key']}-app-proof", text_for(lang, "app_proof"), first_screens[:1], first_screens[0]["label"], 2.35, "hero"),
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
                screenshot_scene(f"{feature['key']}-two-ways", text_for(lang, "two_ways"), first_screens, first_labels, 2.55, "tilted-pair"),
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
                timeline_scene(f"{feature['key']}-speed", text_for(lang, "few_seconds"), angle["steps"], first_screens, angle["promise"], 2.45, lang),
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
                screenshot_scene(f"{feature['key']}-proof", text_for(lang, "not_just_note"), second_screens, second_labels, 2.35, "hero"),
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
                screenshot_scene(f"{feature['key']}-story-screen", text_for(lang, "note_now"), first_screens, first_labels, 2.4, "tilted-pair"),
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
    config = {
        "slug": feature["slug"],
        "lang": lang,
        "platform": platform,
        "outputRoot": defaults["outputRoot"],
        "uniqueOutput": True,
        "freshScreenshots": {
            "enabled": True,
            "lang": lang,
            "childProfile": feature.get("childProfile", "auto"),
            "keys": [item["key"] for item in feature["screens"]],
        },
        "width": 1080,
        "height": 1920,
        "fps": 24,
        "transition": 0.24,
        "brand": brand_config(),
        "colors": color_config(),
        "audio": audio_config(feature_audio_moods(feature)),
        "caption": feature["caption"],
        "hashtags": defaults["hashtags"],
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
            config = feature_config(feature, platform=platform, lang=lang)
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
    return {
        "runDir": relative(run_dir),
        "video": relative(video),
        "cover": relative(run_dir / f"cover.{lang}.jpg"),
        "contactSheet": relative(run_dir / f"contact-sheet.{lang}.jpg"),
        "metadata": relative(run_dir / "run-metadata.json"),
    }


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


def select_jobs(args: argparse.Namespace, batch_dir: Path) -> list[dict[str, str]]:
    variants_per_feature = max(1, int(args.variants))
    defaults = platform_defaults(args.platform, args.lang)
    platform = args.platform
    lang = defaults["lang"]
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
    parser.add_argument("--variants", type=int, default=1, help="Generate multiple creative variants for each selected feature.")
    args = parser.parse_args()

    defaults = platform_defaults(args.platform, args.lang)
    batch_id = datetime.now().strftime("%Y%m%d-%H%M%S")
    batch_root = ROOT / defaults["outputRoot"] / "auto-batches"
    batch_dir = batch_root / batch_id
    batch_dir.mkdir(parents=True, exist_ok=True)
    ensure_audio_assets()
    jobs = select_jobs(args, batch_dir)
    server = start_server()
    outputs: list[dict] = []

    try:
        for job in jobs:
            outputs.append(run_job(job))
    finally:
        stop_server(server)

    manifest = {
        "batchId": batch_id,
        "createdAt": datetime.now().isoformat(timespec="seconds"),
        "baseUrl": BASE_URL,
        "platform": args.platform,
        "platformLabel": defaults["label"],
        "language": defaults["lang"],
        "set": args.set,
        "feature": args.feature,
        "variantsPerFeature": max(1, int(args.variants)),
        "jobs": outputs,
    }
    manifest_path = batch_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (batch_root / "latest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    (batch_dir / "videos.txt").write_text(
        "\n".join(item["video"] for item in outputs) + "\n",
        encoding="utf-8",
    )

    print(f"\nGenerated {defaults['label']} videos:")
    for item in outputs:
        print(f"- {item['name']}: {item['video']}")
    print(f"Batch manifest: {relative(manifest_path)}")


if __name__ == "__main__":
    main()
