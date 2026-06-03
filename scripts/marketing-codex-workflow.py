# -*- coding: utf-8 -*-
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]

PLATFORM_OUTPUT_ROOTS = {
    "tiktok": "marketing/tiktok",
    "instagram": "marketing/instagram",
    "facebook": "marketing/facebook",
    "twitter": "marketing/twitter",
}


def resolve_path(value: str | Path) -> Path:
    path = Path(value)
    return path if path.is_absolute() else ROOT / path


def relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        return str(path)


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def stop_process_tree(process: subprocess.Popen[str]) -> None:
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/pid", str(process.pid), "/T", "/F"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        process.kill()


def run(
    command: list[str],
    *,
    stdin: str | None = None,
    timeout: float | None = None,
) -> subprocess.CompletedProcess[str]:
    print("$ " + " ".join(command), flush=True)
    process = subprocess.Popen(
        command,
        cwd=ROOT,
        text=True,
        stdin=subprocess.PIPE if stdin is not None else None,
        env=os.environ.copy(),
    )
    try:
        process.communicate(input=stdin, timeout=timeout)
    except subprocess.TimeoutExpired as exc:
        stop_process_tree(process)
        raise RuntimeError(f"Command timed out after {timeout:.0f}s: {' '.join(command)}") from exc
    if process.returncode != 0:
        raise subprocess.CalledProcessError(process.returncode, command)
    return subprocess.CompletedProcess(command, process.returncode)


def command_output(command: list[str]) -> str:
    result = subprocess.run(
        command,
        cwd=ROOT,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        check=False,
        env=os.environ.copy(),
    )
    return result.stdout or ""


def latest_config_manifest(platform: str) -> Path:
    output_root = ROOT / PLATFORM_OUTPUT_ROOTS[platform]
    latest = output_root / "auto-batches" / "latest-configs.json"
    if not latest.exists():
        raise FileNotFoundError(f"Config manifest was not created: {latest}")
    latest_manifest = load_json(latest)
    batch_id = latest_manifest.get("batchId")
    manifest = output_root / "auto-batches" / str(batch_id) / "manifest.json" if batch_id else latest
    if not manifest.exists():
        raise FileNotFoundError(f"Config manifest was not created: {manifest}")
    return manifest


def write_codex_prompt(manifest_path: Path, manifest: dict[str, Any]) -> Path:
    batch_dir = manifest_path.parent
    jobs = manifest.get("sourceJobs") or manifest.get("jobs", [])
    config_paths = [str(job["config"]) for job in jobs if isinstance(job, dict) and job.get("config")]
    prompt_path = batch_dir / "codex-marketing-prompt.md"
    prompt = f"""# Marketing Video Config Review

You are Codex running inside the Bebelul Meu repository.

Goal: improve the generated short-form marketing video config files before rendering.

Platform: {manifest.get("platform")}
Language: {manifest.get("language")}
Feature: {manifest.get("feature") or "batch"}
Generated at: {datetime.now().isoformat(timespec="seconds")}

Only edit these JSON config files:
{chr(10).join(f"- `{path}`" for path in config_paths)}

Rules:
- Keep the existing JSON schema accepted by `scripts/generate-promo-video.py`.
- Preserve `playwright-demo`/`hands-on-demo` behavior; do not turn demos back into screenshot slideshows.
- Make every headline, subheadline, footer, caption, script and shot list match the exact UI action being shown.
- Keep the demo natural: no fast-forward copy, no random unrelated text, no impossible user action.
- Keep real background audio enabled through the existing `audio` block.
- Do not inspect repository code or run broad searches. Use only the JSON files listed above.
- Do not call network tools, browser tools, Playwright, video generation or social publishing.
- Do not run video generation and do not publish to social networks.
- Do not edit unrelated files.
- After editing, validate the JSON files with a direct JSON parser only.

Return a short summary of what changed.
"""
    prompt_path.write_text(prompt, encoding="utf-8")
    return prompt_path


def run_codex(manifest_path: Path, model: str | None = None, timeout: float | None = 300.0) -> Path:
    manifest = load_json(manifest_path)
    prompt_path = write_codex_prompt(manifest_path, manifest)
    summary_path = manifest_path.parent / "codex-summary.md"
    codex_bin = os.environ.get("CODEX_BIN") or shutil.which("codex")
    if not codex_bin:
        raise FileNotFoundError("Codex CLI not found. Install Codex CLI or set CODEX_BIN.")

    help_text = command_output([codex_bin, "exec", "--help"])
    command = [
        codex_bin,
        "exec",
        "--ignore-user-config",
        "--cd",
        str(ROOT),
        "--sandbox",
        "workspace-write",
        "-c",
        'reasoning_effort="low"',
        "--output-last-message",
        str(summary_path),
        "-",
    ]
    if "--ask-for-approval" in help_text:
        insert_at = command.index("--output-last-message")
        command[insert_at:insert_at] = ["--ask-for-approval", "never"]
    else:
        insert_at = command.index("--output-last-message")
        command[insert_at:insert_at] = ["--dangerously-bypass-approvals-and-sandbox"]
    if model:
        command[2:2] = ["--model", model]

    run(command, stdin=prompt_path.read_text(encoding="utf-8"), timeout=timeout)
    return summary_path


def prepare_configs(args: argparse.Namespace) -> Path:
    command = [
        sys.executable,
        str(ROOT / "scripts" / "generate-tiktok-videos.py"),
        "--platform",
        args.platform,
        "--set",
        args.set,
        "--variants",
        str(args.variants),
        "--configs-only",
    ]
    if args.lang:
        command.extend(["--lang", args.lang])
    if args.feature:
        command.extend(["--feature", args.feature])
    run(command)
    return latest_config_manifest(args.platform)


def render_from_manifest(manifest_path: Path) -> None:
    run(
        [
            sys.executable,
            str(ROOT / "scripts" / "generate-tiktok-videos.py"),
            "--from-manifest",
            relative(manifest_path),
        ]
    )


def publish_plan(manifest_path: Path, args: argparse.Namespace) -> None:
    if args.publish_mode == "none":
        return
    if args.publish_mode == "browser":
        command = [
            "node",
            str(ROOT / "scripts" / "publish-social-browser.js"),
            "--manifest",
            relative(manifest_path),
        ]
        if args.publish_click:
            command.append("--publish-click")
        if args.no_browser_hold:
            command.append("--no-hold")
    else:
        command = [
            sys.executable,
            str(ROOT / "scripts" / "publish-social-video.py"),
            "--manifest",
            relative(manifest_path),
        ]
        if args.public_video_url_template:
            command.extend(["--public-video-url-template", args.public_video_url_template])
        if args.publish:
            command.append("--publish")
    run(command)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Codex -> render -> social publish queue for marketing videos.")
    parser.add_argument("--platform", choices=sorted(PLATFORM_OUTPUT_ROOTS), default="facebook")
    parser.add_argument("--lang", choices=["ro", "en"])
    parser.add_argument("--set", choices=["all", "campaign", "features"], default="features")
    parser.add_argument("--feature")
    parser.add_argument("--variants", type=int, default=1)
    parser.add_argument("--manifest", help="Use an existing configs-only manifest instead of creating one.")
    parser.add_argument("--skip-codex", action="store_true", help="Render the generated configs without running Codex first.")
    parser.add_argument("--skip-render", action="store_true", help="Stop after Codex prepares the config files.")
    parser.add_argument("--skip-publish-plan", action="store_true", help="Do not open the publishing step after rendering.")
    parser.add_argument("--publish-mode", choices=["browser", "api", "none"], default="browser", help="Use Playwright browser publishing by default; API mode keeps the old queue/API publisher.")
    parser.add_argument("--publish", action="store_true", help="In API mode, actually call platform APIs after rendering. Default only writes a queue.")
    parser.add_argument("--publish-click", action="store_true", help="In browser mode, click the final Publish/Post/Share button. Default stops before final publish.")
    parser.add_argument("--no-browser-hold", action="store_true", help="In browser mode, close the browser after staging.")
    parser.add_argument("--public-video-url-template", default="", help="Template for already-hosted rendered videos, required by Instagram/TikTok publishing.")
    parser.add_argument("--codex-model", help="Optional model passed to Codex CLI.")
    parser.add_argument(
        "--codex-timeout",
        type=float,
        default=float(os.environ.get("MARKETING_CODEX_TIMEOUT", "300")),
        help="Seconds to wait for Codex config refinement. Use 0 to disable the timeout.",
    )
    args = parser.parse_args()

    manifest_path = resolve_path(args.manifest) if args.manifest else prepare_configs(args)
    if not args.skip_codex:
        codex_timeout = args.codex_timeout if args.codex_timeout > 0 else None
        summary_path = run_codex(manifest_path, args.codex_model, codex_timeout)
        print(f"Codex summary: {relative(summary_path)}", flush=True)

    if args.skip_render:
        print(f"Prepared config manifest: {relative(manifest_path)}", flush=True)
        return

    render_from_manifest(manifest_path)

    if not args.skip_publish_plan:
        publish_plan(manifest_path, args)


if __name__ == "__main__":
    main()
