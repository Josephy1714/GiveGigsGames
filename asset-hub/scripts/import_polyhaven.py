#!/usr/bin/env python3
"""Import small, redistributable Poly Haven CC0 assets.

Dry-run is the default. Model dependency paths are preserved so glTF references
remain valid. A model is rejected rather than partially imported when a
required dependency is too large, unsupported, unsafe, or missing.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
QUEUE = ROOT / "sources" / "polyhaven-candidates.json"
CATALOG = ROOT / "catalog" / "assets.json"
ASSET_ROOT = ROOT / "assets"
PREVIEW_ROOT = ROOT / "previews"
API = "https://api.polyhaven.com"
UA = "GiveGigsAssetHub/0.3 (+https://github.com/Josephy1714/GiveGigsGames)"
MAX_FILE = 2 * 1024 * 1024
MAX_ASSET = 8 * 1024 * 1024
MAX_FILES = 12
MAX_BATCH_BYTES = 40 * 1024 * 1024
MAX_LIBRARY_BYTES = 100 * 1024 * 1024
ALLOWED_HOSTS = {"dl.polyhaven.org", "cdn.polyhaven.com"}
EXTENSIONS = {".gltf", ".glb", ".bin", ".jpg", ".jpeg", ".png", ".webp", ".hdr", ".exr", ".mtlx"}


def checked_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:
        raise ValueError(f"Unapproved Poly Haven URL: {url}")
    return url


def request_bytes(url: str, limit: int) -> bytes:
    checked_url(url)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as response:
        checked_url(response.geturl())
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"File exceeds limit ({limit} bytes)")
    return data


def get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def safe_relative_path(value: str) -> str:
    normal = value.replace("\\", "/")
    path = PurePosixPath(normal)
    if path.is_absolute() or not path.parts or any(part in {"", ".", ".."} for part in path.parts):
        raise ValueError(f"Unsafe dependency path: {value}")
    return path.as_posix()


def terminal_files(node, fallback_name=""):
    """Return (relative path, API file record) pairs, preserving include $path keys."""
    found = []
    if isinstance(node, dict):
        if isinstance(node.get("url"), str) and isinstance(node.get("size"), int):
            url_name = Path(urllib.parse.unquote(urllib.parse.urlparse(node["url"]).path)).name
            relative = safe_relative_path(fallback_name or url_name or "asset-file")
            found.append((relative, node))
            includes = node.get("include") or {}
            if isinstance(includes, dict):
                for include_path, include_node in includes.items():
                    found.extend(terminal_files(include_node, include_path))
            return found
        for value in node.values():
            found.extend(terminal_files(value))
    elif isinstance(node, list):
        for value in node:
            found.extend(terminal_files(value))
    return found


def choose_branch(files_tree, asset_type):
    # Poly Haven API: HDRIs=0, textures=1, models=2.
    return {0: files_tree.get("hdri"), 1: files_tree.get("$map"), 2: files_tree.get("gltf")}.get(asset_type)


def select_files(branch, asset_type):
    if not isinstance(branch, dict):
        return []
    for resolution in ("1k", "2k"):
        node = branch.get(resolution)
        if not isinstance(node, dict):
            continue
        entries = terminal_files(node)
        if not entries:
            continue

        # HDRIs are delivered in one broadly supported format, not duplicate HDR/EXR copies.
        if asset_type == 0:
            hdr = next((pair for pair in entries if Path(pair[0]).suffix.lower() == ".hdr"), None)
            exr = next((pair for pair in entries if Path(pair[0]).suffix.lower() == ".exr"), None)
            preferred = hdr if hdr and hdr[1]["size"] <= MAX_FILE else exr
            entries = [preferred] if preferred else []
        # Every dependency in a model must be retained; never filter a required file away.
        normalised = []
        seen_paths = set()
        valid = True
        for relative, item in entries:
            ext = Path(relative).suffix.lower()
            if ext not in EXTENSIONS or item["size"] < 1 or item["size"] > MAX_FILE:
                valid = False
                break
            safe = safe_relative_path(relative)
            if safe in seen_paths:
                valid = False
                break
            seen_paths.add(safe)
            normalised.append((safe, item))
        if not valid:
            continue
        if len(normalised) > MAX_FILES or sum(item["size"] for _, item in normalised) > MAX_ASSET:
            continue
        if asset_type == 0 and normalised:
            return normalised
        if normalised:
            return normalised
    return []


def safe_name(value):
    value = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return value or "polyhaven-asset"


def author_string(authors):
    if isinstance(authors, dict):
        names = []
        for key, value in authors.items():
            name = value.get("name") if isinstance(value, dict) else None
            names.append(name or key)
        return ", ".join(names)
    return str(authors or "Poly Haven contributors")


def discover_candidates():
    raw = get_json(f"{API}/assets")
    type_map = {0: ("vfx", "vfx"), 1: ("material", "materials"), 2: ("3d", "props")}
    candidates = []
    for source_id, item in raw.items():
        mapped = type_map.get(item.get("type"))
        if not mapped:
            continue
        media_type, category = mapped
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
    return candidates


def balance_candidates(candidates, limit):
    """Interleave models, textures and HDRIs so the starter catalogue is varied."""
    groups = {
        media_type: [item for item in candidates if item.get("mediaType") == media_type]
        for media_type in ("3d", "material", "vfx")
    }
    ordered = []
    while len(ordered) < limit and any(groups.values()):
        for media_type in ("3d", "material", "vfx"):
            if groups[media_type] and len(ordered) < limit:
                ordered.append(groups[media_type].pop(0))
    return ordered

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Download and write files; default is dry-run")
    parser.add_argument("--source-id", help="One exact Poly Haven source asset ID")
    parser.add_argument("--limit", type=int, default=50, help="Maximum candidates to inspect (1-200)")
    parser.add_argument("--max-imports", type=int, default=8, help="Maximum successful imports in one run (1-20)")
    args = parser.parse_args()
    if not 1 <= args.limit <= 200:
        raise SystemExit("--limit must be between 1 and 200")
    if not 1 <= args.max_imports <= 20:
        raise SystemExit("--max-imports must be between 1 and 20")

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    existing = {a["id"] for a in catalog.get("assets", [])}
    existing_library_bytes = sum(a.get("delivery", {}).get("totalSizeBytes", 0) for a in catalog.get("assets", []) if a.get("delivery", {}).get("type") == "hosted")
    if QUEUE.exists():
        queue = json.loads(QUEUE.read_text(encoding="utf-8"))
        candidates = queue.get("candidates", [])
    else:
        print("Candidate queue missing; discovering candidates from the official Poly Haven API.")
        candidates = discover_candidates()

    if args.source_id:
        candidates = [c for c in candidates if c.get("sourceAssetId") == args.source_id]
        if not candidates:
            raise SystemExit(f"Candidate not found: {args.source_id}")
    else:
        candidates = balance_candidates(candidates, args.limit)

    imported = 0
    planned_imports = 0
    planned_batch_bytes = 0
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
            print(f"SKIP {source_id}: no complete eligible 1k/2k file set under 2 MB per file")
            continue
        if len(selected) > MAX_FILES:
            print(f"SKIP {source_id}: {len(selected)} files exceed the {MAX_FILES}-file cap")
            continue
        planned_size = sum(item["size"] for _, item in selected)
        if planned_size > MAX_ASSET:
            print(f"SKIP {source_id}: selected files exceed 8 MB total")
            continue
        if planned_imports >= args.max_imports:
            print(f"STOP: reached the {args.max_imports}-asset batch limit")
            break
        if planned_batch_bytes + planned_size > MAX_BATCH_BYTES:
            print(f"SKIP {source_id}: would exceed the 40 MB batch budget")
            continue
        if existing_library_bytes + planned_batch_bytes + planned_size > MAX_LIBRARY_BYTES:
            print(f"SKIP {source_id}: would exceed the 100 MB total library budget")
            continue
        planned_imports += 1
        planned_batch_bytes += planned_size
        print(f"{'READY' if not args.apply else 'FETCH'} {source_id}: {len(selected)} file(s), {planned_size} bytes")
        if not args.apply:
            continue

        destination = ASSET_ROOT / candidate["mediaType"] / candidate["category"] / asset_id
        if destination.exists():
            raise SystemExit(f"Refusing to overwrite existing asset directory: {destination}")
        destination.mkdir(parents=True, exist_ok=False)
        file_records = []
        total_size = 0
        preview_file = PREVIEW_ROOT / f"{asset_id}.webp"
        try:
            for relative, item in selected:
                url = checked_url(item["url"])
                data = request_bytes(url, MAX_FILE)
                if len(data) != item["size"]:
                    raise ValueError(f"Size mismatch for {relative}: API={item['size']} downloaded={len(data)}")
                expected_md5 = item.get("md5")
                if expected_md5 and hashlib.md5(data).hexdigest().lower() != expected_md5.lower():
                    raise ValueError(f"MD5 mismatch for {relative}")
                out = destination / Path(*PurePosixPath(relative).parts)
                out.parent.mkdir(parents=True, exist_ok=True)
                if out.exists():
                    raise ValueError(f"Duplicate output path: {relative}")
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
                    if not preview_data.startswith((b"RIFF", b"\x89PNG", b"\xff\xd8", b"GIF8")):
                        raise ValueError("Thumbnail response is not a recognised image")
                    PREVIEW_ROOT.mkdir(parents=True, exist_ok=True)
                    preview_file.write_bytes(preview_data)
                    preview_path = preview_file.relative_to(ROOT).as_posix()
                except Exception as exc:
                    print(f"PREVIEW SKIP {source_id}: {exc}")

            authors = info.get("authors") or candidate.get("source", {}).get("authors") or {}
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
                    "author": author_string(authors),
                    "retrievedAt": datetime.now(timezone.utc).date().isoformat()
                },
                "license": {
                    "name": "CC0 1.0",
                    "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                    "redistributionVerified": True,
                    "attributionRequired": False,
                    "attributionText": "",
                    "notes": "Asset files are CC0. GiveGigs Asset Hub credits Poly Haven in its interface as required by the live API terms."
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
                "changes": [
                    "Selected low-resolution API variant",
                    "Preserved model dependency paths",
                    "Verified API file sizes and MD5 checksums when supplied",
                    "Recorded SHA-256 checksums"
                ]
            }
            (destination / "manifest.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
            catalog.setdefault("assets", []).append(record)
            existing.add(asset_id)
            imported += 1
            print(f"ADDED {asset_id}: {len(file_records)} files, {total_size} bytes")
        except Exception:
            shutil.rmtree(destination, ignore_errors=True)
            preview_file.unlink(missing_ok=True)
            raise

    if args.apply and imported:
        catalog["updatedAt"] = datetime.now(timezone.utc).isoformat()
        CATALOG.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    if not args.apply:
        print("DRY RUN complete. No files or catalogue entries changed.")


if __name__ == "__main__":
    main()
