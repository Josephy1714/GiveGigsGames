#!/usr/bin/env python3
"""Fetch and catalogue explicitly approved asset archives.

Safe by default: --dry-run is the default. Only direct HTTPS archive URLs from
allowlisted source domains are fetched. Every archive is size-limited, safely
extracted, and filtered to supported game-asset formats. This script does not
override a source licence or infer redistribution permission.
"""
from __future__ import annotations

import argparse
import hashlib
from html.parser import HTMLParser
import json
import mimetypes
import os
import re
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "sources" / "source-registry.json"
CATALOG = ROOT / "catalog" / "assets.json"
ASSET_ROOT = ROOT / "assets"
PREVIEW_ROOT = ROOT / "previews"

ALLOWED_DOMAINS = {"kenney.nl", "www.kenney.nl", "github.com", "raw.githubusercontent.com"}
ALLOWED_EXTENSIONS = {
    ".png", ".webp", ".jpg", ".jpeg", ".svg",
    ".glb", ".gltf", ".bin", ".obj", ".mtl",
    ".wav", ".ogg", ".mp3",
}
MAX_ARCHIVE_BYTES = 50 * 1024 * 1024
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_TOTAL_EXTRACTED_BYTES = 8 * 1024 * 1024
MAX_LIBRARY_BYTES = 100 * 1024 * 1024
MAX_FILES_PER_SOURCE = 12
USER_AGENT = "GiveGigsAssetHub-Collector/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def safe_id(value: str) -> str:
    value = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    if not value or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
        raise ValueError(f"Invalid asset id: {value!r}")
    return value


def check_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_DOMAINS:
        raise ValueError(f"URL must use HTTPS and an approved source domain: {url}")



class DownloadLinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href", "")
        if href:
            self.links.append(href)


def discover_archive_url(page_url: str):
    check_url(page_url)
    request = urllib.request.Request(page_url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        final_url = response.geturl()
        check_url(final_url)
        html = response.read(2 * 1024 * 1024).decode("utf-8", errors="replace")
    parser = DownloadLinkParser()
    parser.feed(html)
    candidates = []
    for href in parser.links:
        absolute = urllib.parse.urljoin(final_url, href)
        parsed = urllib.parse.urlparse(absolute)
        if parsed.scheme == "https" and parsed.hostname in ALLOWED_DOMAINS and parsed.path.lower().endswith(".zip"):
            candidates.append(absolute)
    return candidates[0] if len(candidates) == 1 else None


def fetch_archive(url: str, destination: Path) -> int:
    check_url(url)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    total = 0
    with urllib.request.urlopen(request, timeout=45) as response, destination.open("wb") as out:
        final_url = response.geturl()
        check_url(final_url)
        while True:
            chunk = response.read(1024 * 128)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_ARCHIVE_BYTES:
                raise ValueError("Archive exceeds 50 MB safety limit")
            out.write(chunk)
    return total


def safe_extract(archive: Path, target: Path, include_files=None, max_files=None, max_total_bytes=None):
    max_files = MAX_FILES_PER_SOURCE if max_files is None else max_files
    max_total_bytes = MAX_TOTAL_EXTRACTED_BYTES if max_total_bytes is None else max_total_bytes
    extracted = []
    seen_paths = set()
    total = 0
    expected = {PurePosixPath(name.replace(chr(92), "/")).as_posix() for name in include_files or []}
    found_expected = set()
    with zipfile.ZipFile(archive) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            raw = info.filename.replace(chr(92), "/")
            rel = PurePosixPath(raw)
            if rel.is_absolute() or ".." in rel.parts:
                raise ValueError(f"Unsafe archive path: {info.filename}")
            safe_path = rel.as_posix()
            if expected and safe_path not in expected:
                continue
            if expected:
                found_expected.add(safe_path)
            name = rel.name
            if not name:
                continue
            suffix = Path(name).suffix.lower()
            is_license = name.lower() in {"license", "license.txt", "license.md", "copying", "readme", "readme.txt"}
            if not is_license and suffix not in ALLOWED_EXTENSIONS:
                continue
            if info.file_size > MAX_FILE_BYTES:
                raise ValueError(f"Archive contains a file above the 2 MB per-file limit: {info.filename}")
            if info.file_size < 1:
                continue
            if len(extracted) >= max_files:
                raise ValueError(f"Archive exceeds the configured {max_files}-file per-asset limit; refusing a partial import")
            total += info.file_size
            if total > max_total_bytes:
                raise ValueError(f"Archive exceeds the configured {max_total_bytes} byte per-asset limit; refusing a partial import")
            if safe_path in seen_paths:
                raise ValueError(f"Archive contains duplicate file paths: {safe_path}")
            seen_paths.add(safe_path)
            out_path = target / Path(*rel.parts)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, out_path.open("wb") as dst:
                shutil.copyfileobj(src, dst)
            extracted.append((out_path, is_license))
    missing = expected - found_expected
    if missing:
        raise ValueError("Archive is missing required allowlisted files: " + ", ".join(sorted(missing)))
    return extracted

def create_optimised_derivative(source: Path):
    """Return a smaller optimised derivative when a supported tool is available."""
    suffix = source.suffix.lower()
    if suffix in {".png", ".jpg", ".jpeg"}:
        try:
            from PIL import Image
            candidate = source.with_name(source.stem + ".optimized.webp")
            with Image.open(source) as image:
                image.save(candidate, "WEBP", quality=82, method=6)
            if candidate.stat().st_size < source.stat().st_size:
                return candidate
            candidate.unlink(missing_ok=True)
        except Exception:
            return None
    if suffix == ".glb" and shutil.which("gltf-transform"):
        candidate = source.with_name(source.stem + ".optimized.glb")
        try:
            subprocess.run(
                ["gltf-transform", "optimize", str(source), str(candidate)],
                check=True, capture_output=True, timeout=120
            )
            if candidate.exists() and candidate.stat().st_size < source.stat().st_size:
                return candidate
            candidate.unlink(missing_ok=True)
        except Exception:
            candidate.unlink(missing_ok=True)
    return None


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 128), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_archive(archive: Path, source: dict):
    expected_size = source.get("expectedArchiveSizeBytes")
    if expected_size is not None and archive.stat().st_size != expected_size:
        raise ValueError(f"{source['id']}: archive size mismatch")
    expected_hash = source.get("expectedArchiveSha256")
    if expected_hash and sha256(archive).lower() != expected_hash.lower():
        raise ValueError(f"{source['id']}: archive SHA-256 mismatch")
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Actually download and write assets; otherwise perform a dry run")
    parser.add_argument("--source", help="Collect only one source id")
    args = parser.parse_args()

    registry = load_json(REGISTRY)
    catalog = load_json(CATALOG)
    existing = {item["id"] for item in catalog.get("assets", [])}
    existing_library_bytes = sum(item.get("delivery", {}).get("totalSizeBytes", 0) for item in catalog.get("assets", []) if item.get("delivery", {}).get("type") == "hosted")
    sources = [s for s in registry["sources"] if not args.source or s["id"] == args.source]
    if args.source and not sources:
        raise SystemExit(f"Unknown source id: {args.source}")

    eligible = []
    for source in sources:
        if source.get("status") not in {"approved", "approved-source-awaiting-archive-url"}:
            print(f"SKIP {source['id']}: source is discovery-only / not approved")
            continue
        license_info = source.get("license", {})
        if license_info.get("redistributionVerified") is not True:
            print(f"SKIP {source['id']}: redistribution permission is not verified")
            continue
        url = source.get("downloadUrl")
        if not url:
            try:
                url = discover_archive_url(source["sourcePage"])
            except Exception as exc:
                print(f"WAIT {source['id']}: could not inspect source page ({exc})")
                continue
        if not url:
            print(f"WAIT {source['id']}: no unambiguous direct ZIP link found on the official source page")
            continue
        source["_resolvedDownloadUrl"] = url
        check_url(url)
        eligible.append(source)

    if not args.apply:
        print(f"DRY RUN: {len(eligible)} source(s) ready to fetch; no files changed.")
        return

    for source in eligible:
        asset_id = safe_id(source["id"])
        if asset_id in existing:
            print(f"SKIP {asset_id}: already present in catalogue")
            continue
        with tempfile.TemporaryDirectory(prefix="ggh-") as tmp:
            tmp_path = Path(tmp)
            archive = tmp_path / "source.zip"
            size = fetch_archive(source.get("_resolvedDownloadUrl") or source.get("downloadUrl"), archive)
            verify_archive(archive, source)
            if not zipfile.is_zipfile(archive):
                raise ValueError(f"{source['id']}: downloaded file is not a ZIP archive")
            staged = tmp_path / "extracted"
            staged.mkdir()
            source_file_limit = min(int(source.get("maxFiles", MAX_FILES_PER_SOURCE)), 200)
            source_total_limit = min(int(source.get("maxTotalExtractedBytes", MAX_TOTAL_EXTRACTED_BYTES)), 32 * 1024 * 1024)
            try:
                extracted = safe_extract(archive, staged, source.get("includeFiles"), source_file_limit, source_total_limit)
            except ValueError as exc:
                print(f"SKIP {asset_id}: {exc}")
                continue
            if not extracted:
                print(f"SKIP {asset_id}: no supported files within size limits")
                continue
            if source.get("requireLicenseFile") and not any(is_license for _, is_license in extracted):
                print(f"SKIP {asset_id}: source requires an included licence/readme file, but none was found")
                continue

            destination = ASSET_ROOT / source["mediaType"] / source["category"] / asset_id
            if destination.exists():
                raise ValueError(f"Refusing to overwrite existing asset directory: {destination}")
            destination.mkdir(parents=True, exist_ok=False)
            file_records = []
            license_files = []
            total_size = 0
            for file_index, (path, is_license) in enumerate(extracted):
                rel = path.relative_to(staged)
                out = destination / Path(*rel.parts)
                out.parent.mkdir(parents=True, exist_ok=True)
                if out.exists():
                    raise ValueError(f"Duplicate output path would break asset references: {rel}")
                shutil.copy2(path, out)
                record = {
                    "path": out.relative_to(ROOT).as_posix(),
                    "format": out.suffix.lower().lstrip(".") or "text",
                    "sizeBytes": out.stat().st_size,
                    "sha256": sha256(out),
                }
                file_records.append(record)
                total_size += record["sizeBytes"]
                derivative = None if is_license else create_optimised_derivative(out)
                if derivative and len(file_records) + (len(extracted) - file_index - 1) < source_file_limit and total_size + derivative.stat().st_size <= source_total_limit:
                    derivative_record = {
                        "path": derivative.relative_to(ROOT).as_posix(),
                        "format": derivative.suffix.lower().lstrip("."),
                        "sizeBytes": derivative.stat().st_size,
                        "sha256": sha256(derivative),
                    }
                    file_records.append(derivative_record)
                    total_size += derivative_record["sizeBytes"]
                elif derivative:
                    derivative.unlink(missing_ok=True)
                if is_license:
                    license_files.append(out.name)

            if total_size > source_total_limit or len(file_records) > source_file_limit:
                shutil.rmtree(destination, ignore_errors=True)
                print(f"SKIP {asset_id}: final asset exceeds its configured {source_total_limit} byte / {source_file_limit}-file limit")
                continue
            if existing_library_bytes + total_size > MAX_LIBRARY_BYTES:
                shutil.rmtree(destination, ignore_errors=True)
                print(f"SKIP {asset_id}: would exceed the 100 MB total library budget")
                continue

            if not any(Path(f["path"]).suffix.lower() in {".png", ".webp", ".jpg", ".jpeg", ".svg", ".glb", ".gltf", ".wav", ".ogg", ".mp3"} for f in file_records):
                shutil.rmtree(destination, ignore_errors=True)
                print(f"SKIP {asset_id}: no previewable game asset files")
                continue

            record = {
                "id": asset_id,
                "name": source["name"],
                "description": source.get("description") or f"Curated source pack from {source['publisher']}.",
                "mediaType": source["mediaType"],
                "category": source["category"],
                "tags": source.get("tags", []),
                "formats": sorted({f["format"] for f in file_records}),
                "engines": ["engine-neutral"],
                "source": {
                    "name": source["publisher"],
                    "url": source["sourcePage"],
                    "author": source["publisher"],
                    "retrievedAt": datetime.now(timezone.utc).date().isoformat(),
                },
                "license": {
                    "name": source["license"]["name"],
                    "url": source["license"]["url"],
                    "redistributionVerified": True,
                    "attributionRequired": bool(source["license"].get("attributionRequired")),
                    "attributionText": source["publisher"] if source["license"].get("attributionRequired") else "",
                    "notes": f"Source archive size: {size} bytes. Included licence/readme files: {', '.join(license_files) or 'none found; source-page evidence recorded.'} {source.get('notes', '')}".strip(),
                },
                "delivery": {
                    "type": "hosted",
                    "path": destination.relative_to(ROOT).as_posix(),
                    "totalSizeBytes": total_size,
                },
                "files": file_records,
                "technical": {"fileCount": len(file_records), "sourceArchiveSha256": source.get("expectedArchiveSha256", ""), "downloadMirror": source.get("downloadUrl", "")},
                "dependencies": [],
                "preview": next((f["path"] for f in file_records if Path(f["path"]).name.lower() == "preview.png"), next((f["path"] for f in file_records if Path(f["path"]).suffix.lower() in {".wav", ".ogg", ".mp3"}), "")),
                "changes": ["Filtered supported files", "Excluded files above the 2 MB per-file limit", "Recorded SHA-256 checksums"],
            }
            manifest = destination / "manifest.json"
            manifest.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
            catalog.setdefault("assets", []).append(record)
            existing.add(asset_id)
            existing_library_bytes += total_size
            print(f"ADDED {asset_id}: {len(file_records)} files, {total_size} bytes")

    catalog["updatedAt"] = datetime.now(timezone.utc).isoformat()
    CATALOG.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
