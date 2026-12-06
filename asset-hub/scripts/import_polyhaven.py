#!/usr/bin/env python3
"""Import carefully selected, small Poly Haven CC0 assets.

Dry-run is the default. Uses the documented /files/{id} API, selects low
resolution variants, enforces per-file and per-asset limits, verifies MD5,
keeps source attribution and creates a local preview when possible.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "sources" / "polyhaven-candidates.json"
CATALOG = ROOT / "catalog" / "assets.json"
ASSET_ROOT = ROOT / "assets"
PREVIEW_ROOT = ROOT / "previews"
API = "https://api.polyhaven.com"
UA = "GiveGigsAssetHub/0.2 (+https://github.com/Josephy1714/GiveGigsGames)"
MAX_FILE = 2 * 1024 * 1024
MAX_ASSET = 8 * 1024 * 1024
MAX_FILES = 12
ALLOWED_HOSTS = {"dl.polyhaven.org", "cdn.polyhaven.com"}
EXTENSIONS = {".gltf", ".bin", ".jpg", ".jpeg", ".png", ".webp", ".hdr", ".exr", ".mtlx"}


def request_bytes(url: str, limit: int) -> bytes:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:
        raise ValueError(f"Unapproved download URL: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as response:
        final = urllib.parse.urlparse(response.geturl())
        if final.scheme != "https" or final.hostname not in ALLOWED_HOSTS:
            raise ValueError("Download redirected outside approved Poly Haven hosts")
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"File exceeds limit ({limit} bytes)")
    return data


def get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def terminal_files(node, prefix=""):
    """Flatten nested API file trees, including explicitly listed dependencies."""
    found = []
    if isinstance(node, dict):
        if isinstance(node.get("url"), str) and isinstance(node.get("size"), int):
            found.append((prefix, node))
            includes = node.get("include")
            if includes:
                found.extend(terminal_files(includes, prefix + "/dependencies"))
            return found
        for key, value in node.items():
            found.extend(terminal_files(value, f"{prefix}/{key}".strip("/")))
    elif isinstance(node, list):
        for index, value in enumerate(node):
            found.extend(terminal_files(value, f"{prefix}/{index}".strip("/")))
    return found


def choose_branch(files_tree, asset_type):
    if asset_type == 2:
        return files_tree.get("gltf")
    if asset_type == 1:
        return files_tree.get("$map")
    if asset_type == 0:
        return files_tree.get("hdri")
    return None


def includes_within_limit(node):
    """Reject a main asset when any required dependency exceeds the file ceiling."""
    if isinstance(node, dict):
        if isinstance(node.get("url"), str) and isinstance(node.get("size"), int):
            includes = node.get("include")
            if includes:
                return all(item.get("size", MAX_FILE + 1) <= MAX_FILE
                           for _, item in terminal_files(includes))
            return True
        return all(includes_within_limit(value) for value in node.values())
    if isinstance(node, list):
        return all(includes_within_limit(value) for value in node)
    return True


def select_files(branch, asset_type):
    if not isinstance(branch, dict):
        return []
    for resolution in ("1k", "2k"):
        node = branch.get(resolution)
        if not isinstance(node, dict):
            continue
        if not includes_within_limit(node):
            print(f"SKIP: required dependency exceeds {MAX_FILE} bytes at {resolution}")
            continue
        entries = terminal_files(node)
        # Never keep only part of a texture set or a model plus missing files.
        if any(item.get("size", MAX_FILE + 1) > MAX_FILE for _, item in entries):
            continue
        selected = []
        for label, item in entries:
            url = item["url"]
            ext = Path(urllib.parse.urlparse(url).path).suffix.lower()
            if ext not in EXTENSIONS:
                continue
            if asset_type == 0 and ext not in {".hdr", ".exr"}:
                continue
            if asset_type == 1 and ext not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            if item["size"] <= MAX_FILE:
                selected.append((label, item))
        if selected:
            return selected
    return []


def safe_name(value):
    value = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return value or "polyhaven-asset"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Download and write files; default is dry-run")
    parser.add_argument("--source-id", help="One exact Poly Haven source asset ID")
    parser.add_argument("--limit", type=int, default=12, help="Maximum candidates to inspect (1-50)")
    args = parser.parse_args()
    if not 1 <= args.limit <= 50:
        raise SystemExit("--limit must be between 1 and 50")

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    existing = {a["id"] for a in catalog.get("assets", [])}
    if QUEUE.exists():
        queue = json.loads(QUEUE.read_text(encoding="utf-8"))
        candidates = queue.get("candidates", [])
    else:
        print("Candidate queue missing; discovering candidates from the official Poly Haven API.")
        raw = get_json(f"{API}/assets")
        type_map = {0: ("vfx", "vfx"), 1: ("material", "materials"), 2: ("3d", "props")}
        candidates = []
        for source_id, item in raw.items():
            media_category = type_map.get(item.get("type"))
            if not media_category:
                continue
            media_type, category = media_category
            candidates.append({
                "id": "polyhaven-" + source_id.replace("_", "-"),
                "sourceAssetId": source_id,
                "name": item.get("name", source_id.replace("_", " ").title()),
                "description": item.get("description", ""),
                "mediaType": media_type,
                "category": category,
                "tags": item.get("tags", []),
                "thumbnail": item.get("thumbnail_url"),
                "source": {"authors": item.get("authors", {})},
                "downloadCount": item.get("download_count", 0)
            })
        candidates.sort(key=lambda item: item.get("downloadCount", 0), reverse=True)
    if args.source_id:
        candidates = [c for c in candidates if c.get("sourceAssetId") == args.source_id]
        if not candidates:
            raise SystemExit(f"Candidate not found: {args.source_id}")
    else:
        candidates = candidates[:args.limit]

    imported = 0
    for candidate in candidates:
        asset_id = safe_name(candidate["id"])
        if asset_id in existing:
            print(f"SKIP {asset_id}: already catalogued")
            continue
        source_id = candidate["sourceAssetId"]
        info = get_json(f"{API}/info/{urllib.parse.quote(source_id)}")
        asset_type = info.get("type")
        files_tree = get_json(f"{API}/files/{urllib.parse.quote(source_id)}")
        branch = choose_branch(files_tree, asset_type)
        selected = select_files(branch, asset_type)
        if not selected:
            print(f"SKIP {source_id}: no eligible 1k/2k files under 2 MB")
            continue
        if len(selected) > MAX_FILES:
            print(f"SKIP {source_id}: {len(selected)} files exceed the {MAX_FILES}-file cap")
            continue
        planned_size = sum(item["size"] for _, item in selected)
        if planned_size > MAX_ASSET:
            print(f"SKIP {source_id}: selected files exceed 8 MB total")
            continue
        print(f"{'READY' if not args.apply else 'FETCH'} {source_id}: {len(selected)} file(s), {planned_size} bytes")
        if not args.apply:
            continue

        destination = ASSET_ROOT / candidate["mediaType"] / candidate["category"] / asset_id
        destination.mkdir(parents=True, exist_ok=True)
        file_records = []
        total_size = 0
        try:
            for index, (label, item) in enumerate(selected):
                url = item["url"]
                filename = Path(urllib.parse.unquote(urllib.parse.urlparse(url).path)).name
                if not filename:
                    filename = f"asset-{index}{Path(url).suffix}"
                data = request_bytes(url, MAX_FILE)
                if len(data) != item["size"]:
                    raise ValueError(f"Size mismatch for {filename}: API={item['size']} downloaded={len(data)}")
                expected_md5 = item.get("md5")
                if expected_md5 and hashlib.md5(data).hexdigest().lower() != expected_md5.lower():
                    raise ValueError(f"MD5 mismatch for {filename}")
                out = destination / filename
                if out.exists():
                    out = destination / f"{index}-{filename}"
                out.write_bytes(data)
                total_size += len(data)
                file_records.append({
                    "path": out.relative_to(ROOT).as_posix(),
                    "format": out.suffix.lower().lstrip("."),
                    "sizeBytes": len(data),
                    "sha256": hashlib.sha256(data).hexdigest()
                })
            preview_path = ""
            thumbnail = info.get("thumbnail_url") or candidate.get("thumbnail")
            if thumbnail:
                try:
                    preview_data = request_bytes(thumbnail, 256 * 1024)
                    PREVIEW_ROOT.mkdir(parents=True, exist_ok=True)
                    preview_file = PREVIEW_ROOT / f"{asset_id}.webp"
                    preview_file.write_bytes(preview_data)
                    preview_path = preview_file.relative_to(ROOT).as_posix()
                except Exception as exc:
                    print(f"PREVIEW SKIP {source_id}: {exc}")

            authors = info.get("authors") or candidate.get("source", {}).get("authors") or {}
            author_text = ", ".join(authors.keys()) if isinstance(authors, dict) else str(authors)
            record = {
                "id": asset_id,
                "name": info.get("name") or candidate["name"],
                "description": info.get("description") or candidate.get("description", ""),
                "mediaType": candidate["mediaType"],
                "category": candidate["category"],
                "tags": info.get("tags") or candidate.get("tags", []),
                "formats": sorted({f["format"] for f in file_records}),
                "engines": ["engine-neutral"],
                "source": {
                    "name": "Poly Haven",
                    "url": f"https://polyhaven.com/a/{source_id}",
                    "author": author_text or "Poly Haven contributors",
                    "retrievedAt": datetime.now(timezone.utc).date().isoformat()
                },
                "license": {
                    "name": "CC0 1.0",
                    "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                    "redistributionVerified": True,
                    "attributionRequired": False,
                    "attributionText": "",
                    "notes": "Asset files are CC0. GiveGigs Asset Hub uses the live Poly Haven API and credits Poly Haven in its interface as required by the API terms."
                },
                "delivery": {
                    "type": "hosted",
                    "path": destination.relative_to(ROOT).as_posix(),
                    "totalSizeBytes": total_size
                },
                "files": file_records,
                "technical": {
                    "fileCount": len(file_records),
                    "polyhavenSourceAssetId": source_id,
                    "selectedResolution": "1k preferred, 2k fallback"
                },
                "dependencies": [],
                "preview": preview_path,
                "changes": ["Selected low-resolution API variant", "Excluded files above 2 MB", "Verified API file sizes and MD5 checksums", "Recorded SHA-256 checksums"]
            }
            (destination / "manifest.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
            catalog.setdefault("assets", []).append(record)
            existing.add(asset_id)
            imported += 1
            print(f"ADDED {asset_id}: {len(file_records)} files, {total_size} bytes")
        except Exception:
            import shutil
            shutil.rmtree(destination, ignore_errors=True)
            raise

    if args.apply and imported:
        catalog["updatedAt"] = datetime.now(timezone.utc).isoformat()
        CATALOG.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    if not args.apply:
        print("DRY RUN complete. No files or catalogue entries changed.")


if __name__ == "__main__":
    main()
