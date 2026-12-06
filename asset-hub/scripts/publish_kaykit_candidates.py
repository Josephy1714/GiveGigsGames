#!/usr/bin/env python3
"""Promote explicitly approved KayKit review derivatives into the hosted catalogue.

This script is deliberately opt-in. It never publishes every successful
optimisation automatically: every candidate ID must be supplied via --approve.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CANDIDATES = ROOT / "sources" / "kaykit-character-candidates.json"
REPORT = ROOT / "staging" / "kaykit-review" / "review-report.json"
STAGING = ROOT / "staging" / "kaykit-review"
CATALOG = ROOT / "catalog" / "assets.json"
ASSETS = ROOT / "assets" / "3d" / "characters"
PREVIEWS = ROOT / "previews"
MAX_FILE = 2 * 1024 * 1024
MAX_ASSET = 8 * 1024 * 1024
MAX_LIBRARY = 100 * 1024 * 1024


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(128 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--approve", required=True,
                        help="Comma-separated exact candidate IDs explicitly approved for publication")
    args = parser.parse_args()
    approved = {item.strip() for item in args.approve.split(",") if item.strip()}
    if not approved:
        raise SystemExit("No candidate IDs supplied for approval")
    for path in (CANDIDATES, REPORT, CATALOG):
        if not path.is_file():
            raise SystemExit(f"Required input is missing: {path.relative_to(ROOT)}")

    candidate_index = json.loads(CANDIDATES.read_text(encoding="utf-8"))
    candidates = {item["id"]: item for item in candidate_index.get("candidates", [])}
    report = json.loads(REPORT.read_text(encoding="utf-8"))
    results = {item["id"]: item for item in report.get("results", [])}
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    existing = {item["id"] for item in catalog.get("assets", [])}

    unknown = approved - candidates.keys()
    if unknown:
        raise SystemExit("Unknown candidate ID(s): " + ", ".join(sorted(unknown)))
    already = approved & existing
    if already:
        raise SystemExit("Already published; refusing duplicate import: " + ", ".join(sorted(already)))

    selected = []
    for asset_id in sorted(approved):
        candidate = candidates[asset_id]
        result = results.get(asset_id)
        if not result or result.get("status") != "optimised-awaiting-human-review":
            raise SystemExit(f"{asset_id}: no successful review derivative; cannot publish")
        if candidate.get("license", {}).get("redistributionVerified") is not True:
            raise SystemExit(f"{asset_id}: redistribution permission is not verified")
        source_dir = STAGING / asset_id
        model = source_dir / "model.glb"
        preview = source_dir / "preview.webp"
        if not model.is_file() or not preview.is_file():
            raise SystemExit(f"{asset_id}: staged model or preview is missing")
        if model.stat().st_size > MAX_FILE or preview.stat().st_size > MAX_FILE:
            raise SystemExit(f"{asset_id}: a file exceeds the 2 MiB limit")
        if model.stat().st_size + preview.stat().st_size > MAX_ASSET:
            raise SystemExit(f"{asset_id}: bundle exceeds the 8 MiB limit")
        if sha256(model) != result.get("modelSha256") or sha256(preview) != result.get("previewSha256"):
            raise SystemExit(f"{asset_id}: staged file checksum does not match review report")
        if shutil.which("gltf-transform"):
            subprocess.run(["gltf-transform", "validate", str(model)], check=True,
                           capture_output=True, text=True, timeout=180)
        else:
            raise SystemExit("gltf-transform is required for final validation")
        selected.append((candidate, result, model, preview))

    existing_bytes = sum(
        item.get("delivery", {}).get("totalSizeBytes", 0)
        for item in catalog.get("assets", [])
        if item.get("delivery", {}).get("type") == "hosted"
    )
    new_bytes = sum(model.stat().st_size + preview.stat().st_size
                    for _, _, model, preview in selected)
    if existing_bytes + new_bytes > MAX_LIBRARY:
        raise SystemExit("Publishing would exceed the 100 MiB hosted-library budget")

    now = datetime.now(timezone.utc).isoformat()
    for candidate, result, model, preview in selected:
        asset_id = candidate["id"]
        asset_dir = ASSETS / asset_id
        preview_dest = PREVIEWS / f"{asset_id}.webp"
        if asset_dir.exists() or preview_dest.exists():
            raise SystemExit(f"{asset_id}: destination already exists; refusing overwrite")
        asset_dir.mkdir(parents=True, exist_ok=False)
        shutil.copy2(model, asset_dir / "model.glb")
        PREVIEWS.mkdir(parents=True, exist_ok=True)
        shutil.copy2(preview, preview_dest)
        model_path = (asset_dir / "model.glb").relative_to(ROOT).as_posix()
        preview_path = preview_dest.relative_to(ROOT).as_posix()
        model_size = (asset_dir / "model.glb").stat().st_size
        preview_size = preview_dest.stat().st_size
        model_hash = sha256(asset_dir / "model.glb")
        preview_hash = sha256(preview_dest)

        manifest = {
            "schemaVersion": "1.0.0",
            "id": asset_id,
            "name": candidate["name"],
            "source": candidate["source"],
            "license": candidate["license"],
            "files": [{
                "path": model_path, "format": "glb", "sizeBytes": model_size,
                "sha256": model_hash
            }],
            "preview": {"path": preview_path, "format": "webp",
                        "sizeBytes": preview_size, "sha256": preview_hash},
            "technical": {
                "primaryFormat": "glb",
                "animationCount": result.get("after", {}).get("animationCount"),
                "textureResolution": result.get("textureResolution"),
                "optimisation": report.get("optimizationProfile"),
                "validation": result.get("validation"),
            },
            "publishedAt": now,
        }
        (asset_dir / "manifest.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8"
        )

        tags = list(dict.fromkeys(candidate.get("tags", []) + ["kaykit", "cc0", "gltf", "game-ready"]))
        animation_count = result.get("after", {}).get("animationCount")
        catalog["assets"].append({
            "id": asset_id,
            "name": f"KayKit {candidate['name']}",
            "description": (
                f"{candidate.get('description', '').strip()} Official KayKit rigged character "
                f"with {animation_count} embedded animation entries. Optimised GLB with "
                f"{result.get('textureResolution')}px texture ceiling."
            ),
            "mediaType": "3d",
            "category": "characters",
            "tags": tags,
            "formats": ["glb"],
            "engines": ["engine-neutral", "threejs", "godot", "unity", "unreal"],
            "source": {
                "name": "KayKit",
                "url": candidate["source"]["url"],
                "author": "Kay Lousberg",
                "retrievedAt": now[:10],
            },
            "license": {
                "name": candidate["license"]["name"],
                "url": candidate["license"]["url"],
                "redistributionVerified": True,
                "attributionRequired": False,
                "attributionText": "",
                "notes": "Official KayKit repository includes CC0 1.0 licence evidence; source repository and commit are recorded in the asset manifest.",
            },
            "delivery": {
                "type": "hosted",
                "path": asset_dir.relative_to(ROOT).as_posix(),
                "totalSizeBytes": model_size,
            },
            "files": [{
                "path": model_path, "format": "glb",
                "sizeBytes": model_size, "sha256": model_hash,
            }],
            "technical": {
                "fileCount": 1,
                "animationCount": animation_count,
                "textureResolution": result.get("textureResolution"),
                "rigged": True,
                "optimisationValidated": True,
            },
            "dependencies": [],
            "preview": preview_path,
            "changes": [
                "Verified official CC0 licence evidence",
                "Verified original model Git blob SHA before optimisation",
                "Optimised textures and geometry without changing protected rig/animation structure",
                "Validated final GLB and recorded SHA-256 checksums",
            ],
        })

    catalog["assets"].sort(key=lambda item: item["id"])
    catalog["updatedAt"] = now
    CATALOG.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8")
    print(f"Published {len(selected)} explicitly approved KayKit character(s): " +
          ", ".join(item[0]["id"] for item in selected))


if __name__ == "__main__":
    main()
