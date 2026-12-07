#!/usr/bin/env python3
"""Discover game-audio packs and optional per-sound Freesound metadata.

Kenney pack records are sourced from official CC0 pack pages. The collector
separately resolves official download links and verifies included licence files.
Freesound indexing is disabled unless commercial API permission and an API key
are explicitly configured. Freesound previews remain external; this script
never mirrors community recordings.
"""
from __future__ import annotations

import json
import os
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "sources" / "source-registry.json"
OUTPUT = ROOT / "sources" / "audio-candidates.json"
FREESOUND_API = "https://freesound.org/apiv2/search/"
USER_AGENT = "GiveGigsAssetHub-AudioDiscovery/1.0 (+https://github.com/Josephy1714/GiveGigsGames)"

QUERIES = [
    "game footsteps", "zombie monster growl", "car engine vehicle",
    "game combat impact", "environment ambience", "game music loop",
    "ui sound effect", "weapon reload"
]


def get_json(url: str, token: str):
    request = urllib.request.Request(
        url,
        headers={"Authorization": f"Token {token}", "User-Agent": USER_AGENT},
    )
    with urllib.request.urlopen(request, timeout=40) as response:
        return json.loads(response.read().decode("utf-8"))


def discover_freesound():
    token = os.getenv("FREESOUND_API_TOKEN", "").strip()
    approved = os.getenv("FREESOUND_COMMERCIAL_API_APPROVED", "").lower() == "true"
    if not token or not approved:
        print("Freesound skipped: requires FREESOUND_API_TOKEN and explicit commercial API approval.")
        return []
    candidates = []
    fields = "id,name,username,license,url,previews,duration,tags,type,filesize,description"
    for query in QUERIES:
        params = {
            "query": query,
            "filter": 'license:"Creative Commons 0"',
            "fields": fields,
            "page_size": "50",
            "page": "1",
        }
        url = FREESOUND_API + "?" + urllib.parse.urlencode(params)
        try:
            payload = get_json(url, token)
        except Exception as exc:
            print(f"Freesound query failed ({query}): {exc}")
            continue
        for sound in payload.get("results", []):
            previews = sound.get("previews") or {}
            preview_url = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3") or previews.get("preview-hq-ogg")
            if not preview_url:
                continue
            candidates.append({
                "id": f"freesound-{sound['id']}",
                "name": sound.get("name") or f"Freesound {sound['id']}",
                "mediaType": "audio",
                "category": "audio",
                "tags": sound.get("tags") or [],
                "description": sound.get("description") or "",
                "source": {"name": "Freesound", "url": sound.get("url"), "author": sound.get("username")},
                "license": {
                    "name": "CC0",
                    "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                    "redistributionVerified": False,
                    "attributionRequired": False,
                    "notes": "External preview only. Re-check exact item terms before any download or redistribution."
                },
                "delivery": {"type": "external", "url": sound.get("url")},
                "previewAudioUrl": preview_url,
                "durationSeconds": sound.get("duration"),
                "format": sound.get("type"),
                "fileSizeBytes": sound.get("filesize"),
                "status": "external-preview-review",
            })
    unique = {item["id"]: item for item in candidates}
    return list(unique.values())


def main():
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    packs = []
    for source in registry.get("sources", []):
        if source.get("mediaType") != "audio" or not source["id"].startswith("kenney-"):
            continue
        packs.append({
            "id": source["id"],
            "name": source["name"],
            "mediaType": "audio",
            "category": source.get("category", "audio"),
            "tags": source.get("tags", []),
            "source": {"name": source["publisher"], "url": source["sourcePage"]},
            "license": source["license"],
            "delivery": {"type": "official-source-pending-fetch", "url": source["sourcePage"]},
            "expectedFiles": source.get("expectedFiles"),
            "status": source["status"],
        })
    freesound = discover_freesound()
    payload = {
        "schemaVersion": "1.0.0",
        "source": "Kenney official pack pages and optional Freesound API",
        "discoveredAt": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "kenneyPacks": len(packs),
            "freesoundExternalPreviews": len(freesound),
            "totalCandidates": len(packs) + len(freesound),
        },
        "policy": "Only verified CC0 Kenney archives may be mirrored. Freesound records are external previews and require exact item review; no files are downloaded by this script.",
        "candidates": packs + freesound,
    }
    OUTPUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Indexed {len(packs)} Kenney audio packs and {len(freesound)} optional Freesound candidates.")


if __name__ == "__main__":
    main()
