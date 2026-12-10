#!/usr/bin/env python3
"""Discover ambientCG CC0 candidates through the official v3 API.

Metadata-only: this script never downloads asset archives. Candidates are queued
for human review and a later size/dependency-aware importer. The API is read-only
and its operator cautions that it is not an enterprise-SLA service.
"""
from __future__ import annotations

import argparse
import json
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "sources" / "ambientcg-candidates.json"
API = "https://ambientCG.com/api/v3/assets"
UA = "GiveGigsAssetHub/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"
LICENSE_URL = "https://docs.ambientcg.com/license/"
CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/"
INCLUDE = "type,releaseDate,shortDescription,title,url,tags,downloads,previews,thumbnails"
TYPE_MAP = {
    "material": ("material", "materials"),
    "hdri": ("vfx", "vfx"),
    "3d-model": ("3d", "props"),
    "decal": ("2d", "decals"),
    "atlas": ("2d", "textures"),
    "terrain": ("3d", "environments"),
}
MAX_PER_TYPE = 100


def get_json(url: str) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def candidate_from(item: dict) -> dict | None:
    asset_id = str(item.get("id") or "").strip()
    if not asset_id:
        return None
    raw_type = str(item.get("type") or "").lower()
    mapped = TYPE_MAP.get(raw_type)
    if not mapped:
        return None
    media_type, category = mapped
    title = item.get("title") or asset_id
    page_url = item.get("url") or ("https://ambientcg.com/view?id=" + urllib.parse.quote(asset_id))
    downloads = item.get("downloads") or []
    # Keep only metadata needed for review; never treat a download URL as approval.
    download_options = []
    for option in downloads:
        if not isinstance(option, dict):
            continue
        download_options.append({
            "attributes": option.get("attributes"),
            "extension": option.get("extension"),
            "sizeBytes": option.get("size"),
            "url": option.get("url"),
        })
    previews = item.get("previews") or item.get("thumbnails") or []
    return {
        "id": "ambientcg-" + asset_id.lower(),
        "sourceAssetId": asset_id,
        "name": title,
        "description": item.get("shortDescription") or "",
        "mediaType": media_type,
        "category": category,
        "tags": item.get("tags") or [],
        "source": {"name": "ambientCG", "url": page_url},
        "license": {
            "name": "CC0 1.0",
            "url": CC0_URL,
            "evidenceUrl": LICENSE_URL,
            "redistributionVerified": True,
            "attributionRequired": False,
        },
        "downloadOptions": download_options,
        "previews": previews,
        "releaseDate": item.get("releaseDate"),
        "status": "candidate-size-format-and-dependency-review",
        "notes": "Discovered through ambientCG API v3. Metadata discovery is not import approval; select a supported archive/format, inspect required maps and dependencies, enforce size limits, and preserve source provenance before mirroring.",
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit-per-type", type=int, default=MAX_PER_TYPE,
                        help="Candidates to request per media type (1-500)")
    parser.add_argument("--types", default="material,hdri,3d-model",
                        help="Comma-separated ambientCG API types")
    args = parser.parse_args()
    if not 1 <= args.limit_per_type <= 500:
        raise SystemExit("--limit-per-type must be between 1 and 500")

    requested = [value.strip().lower() for value in args.types.split(",") if value.strip()]
    invalid = [value for value in requested if value not in TYPE_MAP]
    if invalid:
        raise SystemExit("Unsupported ambientCG types: " + ", ".join(invalid))

    candidates = []
    seen = set()
    for asset_type in requested:
        params = urllib.parse.urlencode({
            "type": asset_type,
            "sort": "popular",
            "limit": args.limit_per_type,
            "include": INCLUDE,
        })
        payload = get_json(API + "?" + params)
        for item in payload.get("assets", []):
            candidate = candidate_from(item)
            if candidate and candidate["id"] not in seen:
                seen.add(candidate["id"])
                candidates.append(candidate)

    result = {
        "schemaVersion": "1.0.0",
        "source": "ambientCG API v3",
        "sourceUrl": "https://docs.ambientcg.com/api/v3/assets/",
        "discoveredAt": datetime.now(timezone.utc).isoformat(),
        "candidateCount": len(candidates),
        "requestedTypes": requested,
        "limitPerType": args.limit_per_type,
        "selectionPolicy": "Popular metadata candidates by requested type; no binary files are downloaded or approved by this discovery step.",
        "candidates": candidates,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Discovered {len(candidates)} ambientCG candidates into {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
