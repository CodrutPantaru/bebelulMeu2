# -*- coding: utf-8 -*-
from __future__ import annotations

import argparse
import json
import os
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
GRAPH_VERSION = os.environ.get("META_GRAPH_VERSION", "v24.0")
QUEUE_ROOT = ROOT / "marketing" / "publish-queue"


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


def read_text_if_exists(path: Path) -> str:
    return path.read_text(encoding="utf-8").strip() if path.exists() else ""


def form_request(method: str, url: str, fields: dict[str, Any], headers: dict[str, str] | None = None) -> dict[str, Any]:
    encoded = urllib.parse.urlencode({k: v for k, v in fields.items() if v is not None})
    data = None
    if method.upper() == "GET":
        separator = "&" if "?" in url else "?"
        url = f"{url}{separator}{encoded}" if encoded else url
    else:
        data = encoded.encode("utf-8")
    request = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    with urllib.request.urlopen(request, timeout=120) as response:
        body = response.read().decode("utf-8")
    return json.loads(body) if body else {}


def json_request(method: str, url: str, payload: dict[str, Any], headers: dict[str, str]) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={**headers, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        body = response.read().decode("utf-8")
    return json.loads(body) if body else {}


def graph_url(path: str) -> str:
    return f"https://graph.facebook.com/{GRAPH_VERSION}/{path.lstrip('/')}"


def env_value(*names: str) -> str:
    for name in names:
        value = os.environ.get(name)
        if value:
            return value
    return ""


def caption_for_run(run_dir: Path, lang: str) -> str:
    caption = read_text_if_exists(run_dir / f"caption.{lang}.txt")
    hashtags = read_text_if_exists(run_dir / f"hashtags.{lang}.txt")
    if caption and hashtags and hashtags not in caption:
        return f"{caption}\n\n{hashtags}"
    return caption or hashtags


def public_url_for_video(template: str, video: Path) -> str:
    if not template:
        return ""
    return template.format(
        video=relative(video),
        filename=video.name,
        stem=video.stem,
    )


def item_from_output(output: dict[str, Any], platform: str, lang: str, public_url_template: str) -> dict[str, Any]:
    video = resolve_path(output["video"])
    run_dir = resolve_path(output.get("runDir") or video.parent)
    caption = caption_for_run(run_dir, lang)
    return {
        "name": output.get("name") or video.stem,
        "platform": platform,
        "video": relative(video),
        "runDir": relative(run_dir),
        "caption": caption,
        "metadata": output.get("metadata"),
        "publicVideoUrl": output.get("publicVideoUrl") or public_url_for_video(public_url_template, video),
        "status": "planned",
    }


def items_from_manifest(manifest_path: Path, public_url_template: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    manifest = load_json(manifest_path)
    platform = str(manifest.get("platform", "facebook"))
    lang = str(manifest.get("language", "ro"))
    outputs = [item for item in manifest.get("jobs", []) if isinstance(item, dict) and item.get("video")]
    items = [item_from_output(output, platform, lang, public_url_template) for output in outputs]
    return manifest, items


def missing_requirements(item: dict[str, Any]) -> list[str]:
    platform = item["platform"]
    missing: list[str] = []
    if platform == "facebook":
        if not env_value("FACEBOOK_PAGE_ID", "META_FACEBOOK_PAGE_ID"):
            missing.append("FACEBOOK_PAGE_ID")
        if not env_value("FACEBOOK_PAGE_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN"):
            missing.append("FACEBOOK_PAGE_ACCESS_TOKEN")
    elif platform == "instagram":
        if not env_value("INSTAGRAM_USER_ID", "META_INSTAGRAM_USER_ID"):
            missing.append("INSTAGRAM_USER_ID")
        if not env_value("INSTAGRAM_ACCESS_TOKEN", "META_INSTAGRAM_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN"):
            missing.append("INSTAGRAM_ACCESS_TOKEN")
        if not item.get("publicVideoUrl"):
            missing.append("publicVideoUrl")
    elif platform == "tiktok":
        if not env_value("TIKTOK_ACCESS_TOKEN"):
            missing.append("TIKTOK_ACCESS_TOKEN")
        if not item.get("publicVideoUrl"):
            missing.append("publicVideoUrl")
    else:
        missing.append(f"unsupported platform: {platform}")
    return missing


def publish_facebook_reel(item: dict[str, Any]) -> dict[str, Any]:
    page_id = env_value("FACEBOOK_PAGE_ID", "META_FACEBOOK_PAGE_ID")
    token = env_value("FACEBOOK_PAGE_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN")
    video = resolve_path(item["video"])
    caption = item.get("caption", "")

    start = form_request(
        "POST",
        graph_url(f"{page_id}/video_reels"),
        {"upload_phase": "start", "access_token": token},
    )
    video_id = start["video_id"]
    upload_url = start["upload_url"]

    file_bytes = video.read_bytes()
    upload_request = urllib.request.Request(
        upload_url,
        data=file_bytes,
        method="POST",
        headers={
            "Authorization": f"OAuth {token}",
            "Content-Type": "application/octet-stream",
            "offset": "0",
            "file_size": str(len(file_bytes)),
        },
    )
    with urllib.request.urlopen(upload_request, timeout=600) as response:
        upload_body = response.read().decode("utf-8")
    upload = json.loads(upload_body) if upload_body else {}

    finish = form_request(
        "POST",
        graph_url(f"{page_id}/video_reels"),
        {
            "access_token": token,
            "upload_phase": "finish",
            "video_id": video_id,
            "video_state": "PUBLISHED",
            "description": caption,
        },
    )
    return {"start": start, "upload": upload, "finish": finish, "videoId": video_id}


def publish_instagram_reel(item: dict[str, Any]) -> dict[str, Any]:
    ig_user_id = env_value("INSTAGRAM_USER_ID", "META_INSTAGRAM_USER_ID")
    token = env_value("INSTAGRAM_ACCESS_TOKEN", "META_INSTAGRAM_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN")
    create = form_request(
        "POST",
        graph_url(f"{ig_user_id}/media"),
        {
            "access_token": token,
            "media_type": "REELS",
            "video_url": item["publicVideoUrl"],
            "caption": item.get("caption", ""),
        },
    )
    creation_id = create["id"]
    status = {}
    for _ in range(18):
        status = form_request(
            "GET",
            graph_url(creation_id),
            {"access_token": token, "fields": "status_code,status"},
        )
        if status.get("status_code") in {"FINISHED", "ERROR", "EXPIRED"}:
            break
        time.sleep(10)
    if status.get("status_code") != "FINISHED":
        raise RuntimeError(f"Instagram media container was not ready: {status}")
    publish = form_request(
        "POST",
        graph_url(f"{ig_user_id}/media_publish"),
        {"access_token": token, "creation_id": creation_id},
    )
    return {"create": create, "status": status, "publish": publish}


def publish_tiktok_video(item: dict[str, Any]) -> dict[str, Any]:
    token = env_value("TIKTOK_ACCESS_TOKEN")
    privacy = os.environ.get("TIKTOK_PRIVACY_LEVEL", "SELF_ONLY")
    payload = {
        "post_info": {
            "title": item.get("caption", "")[:2200],
            "privacy_level": privacy,
            "disable_duet": False,
            "disable_comment": False,
            "disable_stitch": False,
            "brand_content_toggle": False,
            "brand_organic_toggle": True,
            "is_aigc": False,
        },
        "source_info": {
            "source": "PULL_FROM_URL",
            "video_url": item["publicVideoUrl"],
        },
    }
    return json_request(
        "POST",
        "https://open.tiktokapis.com/v2/post/publish/video/init/",
        payload,
        {"Authorization": f"Bearer {token}"},
    )


def publish_item(item: dict[str, Any]) -> dict[str, Any]:
    platform = item["platform"]
    if platform == "facebook":
        return publish_facebook_reel(item)
    if platform == "instagram":
        return publish_instagram_reel(item)
    if platform == "tiktok":
        return publish_tiktok_video(item)
    raise ValueError(f"Unsupported platform: {platform}")


def write_queue(items: list[dict[str, Any]], manifest: dict[str, Any] | None = None) -> Path:
    QUEUE_ROOT.mkdir(parents=True, exist_ok=True)
    queue_path = QUEUE_ROOT / f"{datetime.now().strftime('%Y%m%d-%H%M%S')}.json"
    queue = {
        "createdAt": datetime.now().isoformat(timespec="seconds"),
        "sourceManifest": manifest,
        "items": items,
    }
    queue_path.write_text(json.dumps(queue, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return queue_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare or publish generated social videos.")
    parser.add_argument("--manifest", help="Batch manifest produced by generate-tiktok-videos.py.")
    parser.add_argument("--platform", choices=["facebook", "instagram", "tiktok"], help="Platform for --video mode.")
    parser.add_argument("--video", help="Single video path to publish or plan.")
    parser.add_argument("--caption", default="", help="Caption for --video mode.")
    parser.add_argument("--public-video-url", default="", help="Public HTTPS URL for platforms that pull videos by URL.")
    parser.add_argument("--public-video-url-template", default="", help="Template used for manifest items, e.g. https://cdn.example.com/{filename}.")
    parser.add_argument("--publish", action="store_true", help="Actually call the platform API. Default is dry-run queue only.")
    args = parser.parse_args()

    manifest: dict[str, Any] | None = None
    if args.manifest:
        manifest_path = resolve_path(args.manifest)
        manifest, items = items_from_manifest(manifest_path, args.public_video_url_template)
    elif args.video and args.platform:
        video = resolve_path(args.video)
        items = [
            {
                "name": video.stem,
                "platform": args.platform,
                "video": relative(video),
                "runDir": relative(video.parent),
                "caption": args.caption,
                "publicVideoUrl": args.public_video_url,
                "status": "planned",
            }
        ]
    else:
        raise SystemExit("Use --manifest or both --platform and --video.")

    for item in items:
        missing = missing_requirements(item)
        item["missingRequirements"] = missing
        if missing:
            item["status"] = "blocked"
            continue
        if args.publish:
            try:
                item["publishResponse"] = publish_item(item)
                item["status"] = "published"
                item["publishedAt"] = datetime.now().isoformat(timespec="seconds")
            except Exception as exc:
                item["status"] = "error"
                item["error"] = str(exc)

    queue_path = write_queue(items, manifest)
    print(f"Publish queue: {relative(queue_path)}")
    for item in items:
        print(f"- {item['platform']} {item['name']}: {item['status']}")
        if item.get("missingRequirements"):
            print(f"  missing: {', '.join(item['missingRequirements'])}")


if __name__ == "__main__":
    main()
