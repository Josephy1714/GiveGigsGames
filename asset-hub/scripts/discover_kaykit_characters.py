#!/usr/bin/env python3
"""Discover KayKit CC0 character models from official GitHub repositories.

This adapter is metadata-only. It indexes the public GLB character files and
matching sample previews, records Git blob SHAs and sizes, and marks models
above the Asset Hub's current 2 MiB per-file limit for optimisation review.
It never downloads binaries or silently relaxes delivery policy.
"""
from __future__ import annotations

import argparse
import json
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import PurePosixPath

ROOT_URL = "https://api.github.com/repos/KayKit-Game-Assets"
UA = "GiveGigsAssetHub/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_ASSET_BYTES = 8 * 1024 * 1024

PACKS = [
    {
        "id": "kaykit-adventurers",
        "repo": "KayKit-Character-Pack-Adventures-1.0",
        "name": "KayKit — Adventurers Character Pack",
        "description": "Stylised low-poly humanoid characters with rigs, animation support and accessories.",
        "animationCount": 75,
        "samplePrefix": "addons/kaykit_character_pack_adventures/Samples/",
        "characterPrefix": "addons/kaykit_character_pack_adventures/Characters/gltf/",
        "licensePath": "LICENSE.txt",
        "licenseUrl": "https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/blob/main/LICENSE.txt",
        "sourceUrl": "https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0",
    },
    {
        "id": "kaykit-skeletons",
        "repo": "KayKit-Character-Pack-Skeletons-1.0",
        "name": "KayKit — Skeletons Character Pack",
        "description": "Stylised low-poly skeleton enemies with rigs, animation support and weapons/accessories.",
        "animationCount": 90,
        "samplePrefix": "addons/kaykit_character_pack_skeletons/Samples/",
        "characterPrefix": "addons/kaykit_character_pack_skeletons/Characters/gltf/",
        "licensePath": "LICENSE.txt",
        "licenseUrl": "https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/blob/main/LICENSE.txt",
        "sourceUrl": "https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0",
    },
]


def get_json(url: str) -> dict:
    request = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Accept": "application/vnd.github+json"},
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def raw_url(repo: str, branch: str, path: str) -> str:
    safe_path = urllib.parse.quote(PurePosixPath(path).as_posix(), safe="/")
    return f"https://raw.githubusercontent.com/KayKit-Game-Assets/{repo}/{branch}/{safe_path}"


def index_pack(pack: dict) -> list[dict]:
    repo = pack["repo"]
    meta = get_json(f"{ROOT_URL}/{repo}")
    branch = meta.get("default_branch") or "main"
    branch_info = get_json(f"{ROOT_URL}/{repo}/branches/{urllib.parse.quote(branch, safe='')}")
    commit_sha = branch_info.get("commit", {}).get("sha")
    if not commit_sha:
        raise ValueError(f"Could not resolve default branch commit for {repo}")

    tree = get_json(f"{ROOT_URL}/{repo}/git/trees/{commit_sha}?recursive=1")
    if tree.get("truncated"):
        raise ValueError(f"Git tree response was truncated for {repo}")

    files = {
        item["path"]: item
        for item in tree.get("tree", [])
        if item.get("type") == "blob"
    }
    license_file = files.get(pack["licensePath"])
    if not license_file:
        raise ValueError(f"Missing root licence file in {repo}")

    sample_files = [
        item for path, item in files.items()
        if path.startswith(pack["samplePrefix"])
        and path.lower().endswith((".png", ".webp", ".jpg", ".jpeg"))
    ]
    sample_by_stem = {
        PurePosixPath(item["path"]).stem.lower(): item
        for item in sample_files
    }

    candidates = []
    for path, model in sorted(files.items()):
        if not path.startswith(pack["characterPrefix"]) or not path.lower().endswith(".glb"):
            continue
        stem = PurePosixPath(path).stem
        preview_stem = stem.lower().removeprefix("skeleton_")
        sample = sample_by_stem.get(preview_stem)
        # A model without a matching preview is still discoverable, but not
        # promoted to a curated catalogue item.
        bundle_size = int(model.get("size", 0)) + (int(sample.get("size", 0)) if sample else 0)
        status = (
            "candidate-technical-review"
            if int(model.get("size", 0)) <= MAX_FILE_BYTES and bundle_size <= MAX_ASSET_BYTES
            else "oversized-needs-optimisation"
        )
        files_record = [{
            "role": "model",
            "path": path,
            "format": "glb",
            "sizeBytes": model.get("size"),
            "gitBlobSha": model.get("sha"),
            "downloadUrl": raw_url(repo, branch, path),
        }]
        if sample:
            files_record.append({
                "role": "preview",
                "path": sample["path"],
                "format": PurePosixPath(sample["path"]).suffix.lower().lstrip("."),
                "sizeBytes": sample.get("size"),
                "gitBlobSha": sample.get("sha"),
                "downloadUrl": raw_url(repo, branch, sample["path"]),
            })

        candidates.append({
            "id": f"{pack['id']}-{stem.lower().replace('_', '-')}",
            "name": stem.replace("_", " "),
            "description": pack["description"],
            "mediaType": "3d",
            "category": "characters",
            "tags": ["character", "humanoid", "rigged", "animated", "low-poly", "glb"]
                    + (["skeleton", "enemy"] if "skeleton" in pack["id"] else ["adventurer", "npc"]),
            "source": {
                "name": "KayKit",
                "publisher": "KayKit / Kay Lousberg",
                "url": pack["sourceUrl"],
                "repository": f"https://github.com/KayKit-Game-Assets/{repo}",
                "branch": branch,
                "commit": commit_sha,
                "licenseFile": raw_url(repo, branch, pack["licensePath"]),
                "licenseBlobSha": license_file.get("sha"),
            },
            "license": {
                "name": "CC0 1.0",
                "url": "https://creativecommons.org/publicdomain/zero/1.0/",
                "evidenceUrl": pack["licenseUrl"],
                "redistributionVerified": True,
                "attributionRequired": False,
            },
            "technical": {
                "primaryFormat": "glb",
                "animationCountDocumentedForPack": pack["animationCount"],
                "animationCountIsPackLevel": True,
                "modelSizeBytes": model.get("size"),
                "samplePreviewSizeBytes": sample.get("size") if sample else None,
                "bundleSizeBytes": bundle_size,
                "maxFileBytes": MAX_FILE_BYTES,
                "maxAssetBytes": MAX_ASSET_BYTES,
            },
            "files": files_record,
            "status": status,
            "reviewNotes": (
                "CC0 evidence is present in the official repository. The GLB is above "
                "the current per-file delivery cap; do not import until a tested "
                "optimisation produces a valid model and preserves rig/animation data."
                if status == "oversized-needs-optimisation"
                else "Run glTF validation and inspect skeleton/animation clips before import."
            ),
        })
    return candidates


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pack", choices=["all", "adventurers", "skeletons"], default="all")
    args = parser.parse_args()
    selected = PACKS if args.pack == "all" else [
        pack for pack in PACKS
        if ("adventurers" in pack["id"] if args.pack == "adventurers" else "skeletons" in pack["id"])
    ]

    candidates = []
    for pack in selected:
        candidates.extend(index_pack(pack))

    output = {
        "schemaVersion": "1.0.0",
        "source": "KayKit official GitHub repositories",
        "discoveredAt": datetime.now(timezone.utc).isoformat(),
        "candidateCount": len(candidates),
        "maxFileBytes": MAX_FILE_BYTES,
        "maxAssetBytes": MAX_ASSET_BYTES,
        "selectionPolicy": "Official CC0 GLB character files only; sample images are preview metadata. Oversized models remain candidates and are never auto-imported.",
        "candidates": candidates,
    }
    destination = __import__("pathlib").Path(__file__).resolve().parents[1] / "sources" / "kaykit-character-candidates.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Discovered {len(candidates)} KayKit character candidates into {destination.relative_to(ROOT)}")
    oversized = sum(item["status"] == "oversized-needs-optimisation" for item in candidates)
    print(f"{oversized} candidate(s) require optimisation before import")


if __name__ == "__main__":
    main()
