#!/usr/bin/env python3
"""Fetch a small, named subset of MIT-licensed Rocketbox animation FBXs.

Uses Git's blob filtering and extracts only matching files; it does not check out
the entire 417-clip animation library. Run from the target game project.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

REPO_URL = "https://github.com/microsoft/Microsoft-Rocketbox.git"
PROFILES = {
    "locomotion": re.compile(r"(^|_)(idle|walk|run|turn|crouch|waiting_walk)(_|\\.| )", re.I),
    "interaction": re.compile(r"(phone|door|sit_|sit\\.|stand_up|wave|gestic|talk|listen|cheer|clap|work|document|drink|newspaper|umbrella|picture|trolley|moderate)", re.I),
    "all": re.compile(r".*"),
}


def run(args: list[str], cwd: Path, stdout=None) -> str:
    result = subprocess.run(args, cwd=cwd, check=True, stdout=stdout or subprocess.PIPE,
                            stderr=subprocess.PIPE, text=stdout is None)
    return result.stdout.strip() if stdout is None else ""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", choices=PROFILES, default="locomotion")
    parser.add_argument("--destination", required=True)
    parser.add_argument("--apply", action="store_true", help="Write files; default is a dry run.")
    args = parser.parse_args()

    if shutil.which("git") is None:
        parser.error("git is required")
    destination = Path(args.destination).expanduser().resolve()
    with tempfile.TemporaryDirectory(prefix="givegigs-rocketbox-anims-") as tmp:
        repo = Path(tmp) / "repo"
        repo.mkdir()
        run(["git", "init"], repo)
        run(["git", "remote", "add", "origin", REPO_URL], repo)
        run(["git", "fetch", "--depth=1", "--filter=blob:none", "origin", "master"], repo)
        commit = run(["git", "rev-parse", "FETCH_HEAD"], repo)
        paths = run(["git", "ls-tree", "-r", "--name-only", "FETCH_HEAD", "--", "Assets/Animations"], repo).splitlines()
        selected = [p for p in paths if p.lower().endswith(".fbx") and PROFILES[args.profile].search(Path(p).name)]
        print(f"Upstream commit: {commit}")
        print(f"Profile: {args.profile}; selected {len(selected)} of {len(paths)} animation files.")
        for p in selected:
            print(" -", Path(p).name)
        if not args.apply:
            print("Dry run only. Add --apply to download these clips.")
            return 0
        destination.mkdir(parents=True, exist_ok=True)
        records = []
        for rel in selected:
            out = destination / Path(rel).name
            with out.open("wb") as handle:
                run(["git", "show", f"FETCH_HEAD:{rel}"], repo, stdout=handle)
            data = out.read_bytes()
            records.append({"name": out.name, "path": out.name, "sourcePath": rel,
                            "format": "fbx", "sizeBytes": len(data),
                            "sha256": hashlib.sha256(data).hexdigest()})
        license_data = subprocess.check_output(["git", "show", "FETCH_HEAD:LICENSE.md"], cwd=repo)
        (destination / "ROCKETBOX_LICENSE.md").write_bytes(license_data)
        manifest = {
            "schemaVersion": "1.0.0",
            "source": "Microsoft Rocketbox Avatar Library",
            "sourceUrl": "https://github.com/microsoft/Microsoft-Rocketbox",
            "sourceCommit": commit,
            "license": "MIT",
            "licenseEvidence": "https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md",
            "licenseFile": "ROCKETBOX_LICENSE.md",
            "profile": args.profile,
            "retrievedAt": datetime.now(timezone.utc).isoformat(),
            "clipCount": len(records),
            "clips": records,
            "limitations": [
                "These are FBX animation clips; retarget and test them against the target character skeleton.",
                "This library does not provide a complete modern action-game set; use Mixamo or Quaternius Universal Animation Library for missing combat, jump, hit-reaction or death clips."
            ]
        }
        (destination / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print(f"Downloaded {len(records)} clips into {destination}")
        print("Retargeting and in-game validation are still required.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
