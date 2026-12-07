#!/usr/bin/env python3
"""Discover CC0 Poly Haven models, textures and HDRIs into a review queue.

This uses Poly Haven's documented public API, not website scraping. It does not
download or mirror binaries; candidates must be size-checked and approved for
the lightweight collection before they enter the public catalogue.
"""
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "sources" / "polyhaven-candidates.json"
API = "https://api.polyhaven.com/assets"
HEADERS = {"User-Agent": "GiveGigsAssetHub/0.1 (open asset discovery; https://github.com/Josephy1714/GiveGigsGames)"}
TYPE_MAP = {0: "hdri", 1: "texture", 2: "model"}
MAX_CANDIDATES_PER_TYPE = 2000


def get_json(url):
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def main():
    raw = get_json(API)
    candidates = []
    for asset_id, item in raw.items():
        asset_type = TYPE_MAP.get(item.get("type"))
        if asset_type not in {"model", "texture", "hdri"}:
            continue
        authors = item.get("authors") or {}
        candidates.append({
            "id": "polyhaven-" + asset_id.replace("_", "-"),
            "sourceAssetId": asset_id,
            "name": item.get("name", asset_id.replace("_", " ").title()),
            "description": item.get("description", ""),
            "mediaType": "3d" if asset_type == "model" else "material" if asset_type == "texture" else "vfx",
            "category": "props" if asset_type == "model" else "materials" if asset_type == "texture" else "vfx",
            "source": {
                "name": "Poly Haven",
                "url": "https://polyhaven.com/a/" + asset_id,
                "authors": authors
            },
            "license": {
                "name": "CC0 1.0",
                "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                "redistributionVerified": True,
                "attributionRequired": False
            },
            "tags": item.get("tags", []),
            "thumbnail": item.get("thumbnail_url"),
            "maxResolution": item.get("max_resolution"),
            "polycount": item.get("polycount"),
            "downloadCount": item.get("download_count", 0),
            "status": "candidate-size-and-quality-review"
        })
    candidates.sort(key=lambda x: x.get("downloadCount", 0), reverse=True)
    total_available = len(candidates)
    candidates = [
        item
        for media_type in ("3d", "material", "vfx")
        for item in [c for c in candidates if c["mediaType"] == media_type][:MAX_CANDIDATES_PER_TYPE]
    ]
    payload = {
        "schemaVersion": "1.0.0",
        "source": "Poly Haven public API",
        "discoveredAt": datetime.now(timezone.utc).isoformat(),
        "candidateCount": len(candidates),
        "totalAvailable": total_available,
        "maxPerMediaType": MAX_CANDIDATES_PER_TYPE,
        "selectionPolicy": "Top candidates by download count, capped per media type so models, materials and HDRIs remain represented.",
        "candidates": candidates
    }
    OUTPUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Discovered {len(candidates)} Poly Haven candidates into {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
