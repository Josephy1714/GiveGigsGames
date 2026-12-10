#!/usr/bin/env python3
"""Mirror selected Kenney CC0 2D packs as compact, verified ZIP assets.

The upstream mirror manifest records the original Kenney page, archive size and
SHA-256. Only a fixed allowlist of packs is imported. ZIPs remain compressed in
the hub so coding agents can extract only the files a game actually needs.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "catalog" / "assets.json"
ASSET_ROOT = ROOT / "assets"
PREVIEW_ROOT = ROOT / "previews"
MIRROR = "https://raw.githubusercontent.com/bill2432/kenney-2d-mirror/main"
MANIFEST_URL = MIRROR + "/manifest.json"
UA = "GiveGigsAssetHub-KenneyImporter/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"
MAX_FILE = 2 * 1024 * 1024
MAX_ASSET = 8 * 1024 * 1024
ALLOWED_PACKS = {
    "kenney_tiny_dungeon": {
        "id": "kenney-tiny-dungeon", "name": "Tiny Dungeon", "category": "environments",
        "description": "Compact dungeon tiles, characters, weapons, items and a sample Tiled map.",
    },
    "kenney_tiny_town": {
        "id": "kenney-tiny-town", "name": "Tiny Town", "category": "environments",
        "description": "A compact 16x16 RPG town tileset with buildings and overworld elements.",
    },
    "kenney_micro_roguelike": {
        "id": "kenney-micro-roguelike", "name": "Micro Roguelike", "category": "complete-packs",
        "description": "Monochrome and coloured 8x8 roguelike tiles, enemies, items and interface sprites.",
    },
    "kenney_1_bit_pack": {
        "id": "kenney-1-bit-pack", "name": "1-Bit Pack", "category": "complete-packs",
        "description": "A broad monochrome and transparent-background pixel-art pack for RPGs and prototypes.",
    },
    "kenney_pixel_platformer": {
        "id": "kenney-pixel-platformer", "name": "Pixel Platformer", "category": "environments",
        "description": "Pixel-art platformer tiles, characters and backgrounds.",
    },
    "kenney_ui_pack": {
        "id": "kenney-ui-pack", "name": "UI Pack", "category": "ui",
        "description": "Interface panels, buttons, sliders and other game UI elements.",
    },
}


def get_bytes(url: str, limit: int) -> bytes:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "raw.githubusercontent.com":
        raise ValueError(f"Unapproved mirror URL: {url}")
    expected_prefix = "/bill2432/kenney-2d-mirror/main/packs/"
    if not parsed.path.startswith(expected_prefix) and parsed.path != "/bill2432/kenney-2d-mirror/main/manifest.json":
        raise ValueError(f"URL is outside the approved mirror paths: {url}")
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=45) as response:
        final = urllib.parse.urlparse(response.geturl())
        if final.scheme != "https" or final.hostname != "raw.githubusercontent.com":
            raise ValueError("Mirror download redirected to an unapproved host")
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"Download exceeds {limit} bytes")
    return data


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def create_preview(data: bytes, asset_id: str) -> str:
    try:
        from PIL import Image
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            image_name = next(
                (name for name in archive.namelist()
                 if name.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))
                 and not name.endswith("/")),
                None
            )
            if not image_name:
                return ""
            with Image.open(io.BytesIO(archive.read(image_name))) as image:
                image.thumbnail((512, 512))
                PREVIEW_ROOT.mkdir(parents=True, exist_ok=True)
                output = PREVIEW_ROOT / f"{asset_id}.webp"
                image.convert("RGBA" if "A" in image.getbands() else "RGB").save(
                    output, "WEBP", quality=82, method=6
                )
                return output.relative_to(ROOT).as_posix()
    except Exception as exc:
        print(f"PREVIEW SKIP {asset_id}: {exc}")
        return ""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Download and write files; default is dry-run")
    args = parser.parse_args()

    manifest = json.loads(get_bytes(MANIFEST_URL, 512 * 1024).decode("utf-8"))
    if manifest.get("license") != "CC0-1.0" or manifest.get("commercial_use") is not True:
        raise SystemExit("Mirror manifest does not confirm CC0 commercial redistribution")
    if manifest.get("attribution_required") is not False:
        raise SystemExit("Unexpected attribution requirement in mirror manifest")

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    existing = {asset["id"]: asset for asset in catalog.get("assets", [])}
    packs = {pack["pack_id"]: pack for pack in manifest.get("packs", [])}
    imported = 0

    for pack_id, config in ALLOWED_PACKS.items():
        pack = packs.get(pack_id)
        if not pack:
            print(f"SKIP {pack_id}: not present in mirror manifest")
            continue
        asset_id = config["id"]
        if asset_id in existing and existing[asset_id].get("delivery", {}).get("type") == "hosted":
            print(f"SKIP {asset_id}: already hosted")
            continue
        source_url = pack.get("source_url", "")
        source_parsed = urllib.parse.urlparse(source_url)
        if source_parsed.scheme != "https" or source_parsed.hostname != "kenney.nl":
            raise ValueError(f"Unexpected upstream source URL for {pack_id}: {source_url}")

        expected_size = int(pack.get("filesize", 0))
        expected_hash = str(pack.get("sha256", "")).lower()
        if expected_size < 1 or expected_size > MAX_FILE or len(expected_hash) != 64:
            print(f"SKIP {asset_id}: archive does not meet 2 MB file ceiling")
            continue
        filename = pack["filename"]
        download_url = MIRROR + "/packs/" + urllib.parse.quote(filename)
        data = get_bytes(download_url, MAX_FILE)
        if len(data) != expected_size:
            raise ValueError(f"Size mismatch for {asset_id}: manifest={expected_size}, download={len(data)}")
        actual_hash = sha256(data)
        if actual_hash != expected_hash:
            raise ValueError(f"SHA-256 mismatch for {asset_id}")
        if not zipfile.is_zipfile(io.BytesIO(data)):
            raise ValueError(f"Downloaded archive is not a ZIP: {asset_id}")
        if len(data) > MAX_ASSET:
            print(f"SKIP {asset_id}: archive exceeds 8 MB asset ceiling")
            continue

        print(f"{'READY' if not args.apply else 'FETCH'} {asset_id}: {len(data)} bytes, SHA-256 verified")
        if not args.apply:
            continue

        destination = ASSET_ROOT / "2d" / config["category"] / asset_id
        if destination.exists():
            raise SystemExit(f"Refusing to overwrite existing directory: {destination}")
        destination.mkdir(parents=True, exist_ok=False)
        archive_path = destination / filename
        preview_path = ""
        try:
            archive_path.write_bytes(data)
            preview_path = create_preview(data, asset_id)
            file_record = {
                "path": archive_path.relative_to(ROOT).as_posix(),
                "format": "zip",
                "sizeBytes": len(data),
                "sha256": actual_hash
            }
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                infos = [item for item in archive.infolist() if not item.is_dir()]
                uncompressed_size = sum(item.file_size for item in infos)
                file_types = sorted({
                    Path(item.filename).suffix.lower().lstrip(".")
                    for item in infos if Path(item.filename).suffix
                })
            record = {
                "id": asset_id,
                "name": config["name"],
                "description": config["description"],
                "mediaType": "2d",
                "category": config["category"],
                "tags": pack.get("tags", []),
                "formats": ["zip"],
                "engines": ["engine-neutral"],
                "source": {
                    "name": "Kenney",
                    "url": source_url,
                    "author": "Kenney",
                    "retrievedAt": datetime.now(timezone.utc).date().isoformat()
                },
                "license": {
                    "name": "CC0 1.0",
                    "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                    "redistributionVerified": True,
                    "attributionRequired": False,
                    "attributionText": "",
                    "notes": "Original Kenney pack page confirms CC0. Archive retrieved from a public CC0 mirror and verified against its published SHA-256 and file-size manifest."
                },
                "delivery": {
                    "type": "hosted",
                    "path": destination.relative_to(ROOT).as_posix(),
                    "totalSizeBytes": len(data)
                },
                "files": [file_record],
                "technical": {
                    "archiveEntryCount": len(infos),
                    "uncompressedSizeBytes": uncompressed_size,
                    "archiveFormats": file_types,
                    "mirrorManifestSha256": expected_hash,
                    "mirrorRepository": "bill2432/kenney-2d-mirror"
                },
                "dependencies": [],
                "preview": preview_path,
                "changes": [
                    "Stored the original ZIP pack without modifying its contents",
                    "Verified archive byte size and SHA-256 against the mirror manifest",
                    "Preserved the original Kenney source page and CC0 licence"
                ]
            }
            (destination / "manifest.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
            if asset_id in existing:
                catalog["assets"] = [a for a in catalog["assets"] if a["id"] != asset_id]
            catalog.setdefault("assets", []).append(record)
            existing[asset_id] = record
            imported += 1
            print(f"ADDED {asset_id}: {len(data)} bytes, {len(infos)} archive entries")
        except Exception:
            import shutil
            shutil.rmtree(destination, ignore_errors=True)
            (PREVIEW_ROOT / f"{asset_id}.webp").unlink(missing_ok=True)
            raise

    if args.apply and imported:
        catalog["updatedAt"] = datetime.now(timezone.utc).isoformat()
        CATALOG.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    if not args.apply:
        print("DRY RUN complete. No files or catalogue entries changed.")


if __name__ == "__main__":
    main()
