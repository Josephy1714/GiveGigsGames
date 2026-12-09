#!/usr/bin/env python3
"""Fetch selected Microsoft Rocketbox avatars into a game project.

Dry-run by default. Use --apply to clone the upstream repository and copy only
selected avatar folders. The upstream MIT licence is copied alongside assets.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_URL = "https://github.com/microsoft/Microsoft-Rocketbox.git"
DEFAULT_AVATARS = ["Female_Adult_01", "Male_Adult_01"]


def run(command: list[str], cwd: Path | None = None) -> None:
    print("+", " ".join(command))
    subprocess.run(command, cwd=cwd, check=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--avatars", default=",".join(DEFAULT_AVATARS),
                        help="Comma-separated upstream avatar folder IDs under Assets/Avatars (default: two adults).")
    parser.add_argument("--destination", required=True,
                        help="Destination folder inside the current game project.")
    parser.add_argument("--apply", action="store_true",
                        help="Actually clone and copy files. Without this flag, only show the plan.")
    parser.add_argument("--overwrite", action="store_true",
                        help="Replace destination avatar folders if they already exist.")
    args = parser.parse_args()

    names = [item.strip() for item in args.avatars.split(",") if item.strip()]
    if not names or any("/" in item or "\\" in item or item in {".", ".."} for item in names):
        parser.error("--avatars must contain simple folder IDs, not paths.")

    destination = Path(args.destination).expanduser().resolve()
    source_paths = [f"Assets/Avatars/Adults/{name}" for name in names]
    print("Source:", REPO_URL)
    print("Licence: MIT — the upstream LICENSE.md notice will be copied.")
    print("Avatar folders:")
    for name, source in zip(names, source_paths):
        target = destination / name
        print(f"  {source}  ->  {target}")
        if target.exists() and not args.overwrite:
            print(f"    SKIP (already exists; pass --overwrite to replace)")
    if not args.apply:
        print("\nDry run only. Re-run with --apply to fetch these files.")
        return 0

    if shutil.which("git") is None:
        print("ERROR: git is required.", file=sys.stderr)
        return 2

    with tempfile.TemporaryDirectory(prefix="givegigs-rocketbox-") as temp:
        checkout = Path(temp) / "rocketbox"
        run(["git", "clone", "--depth", "1", "--filter=blob:none", "--sparse", REPO_URL, str(checkout)])
        sparse_paths = ["README.md", "LICENSE.md", *source_paths]
        run(["git", "sparse-checkout", "set", *sparse_paths], cwd=checkout)

        destination.mkdir(parents=True, exist_ok=True)
        for name, source in zip(names, source_paths):
            source_dir = checkout / source
            target_dir = destination / name
            if not source_dir.is_dir():
                raise FileNotFoundError(f"Upstream avatar folder not found: {source}")
            if target_dir.exists():
                if not args.overwrite:
                    print(f"Skip existing: {target_dir}")
                    continue
                shutil.rmtree(target_dir)
            shutil.copytree(source_dir, target_dir)

        for filename in ("LICENSE.md", "README.md"):
            source_file = checkout / filename
            if source_file.exists():
                shutil.copy2(source_file, destination / f"ROCKETBOX_{filename}")

        notice = destination / "THIRD_PARTY_ASSETS.md"
        lines = [
            "# Third-party character assets",
            "",
            "Source: Microsoft Rocketbox Avatar Library",
            "Repository: https://github.com/microsoft/Microsoft-Rocketbox",
            "Licence: MIT; see ROCKETBOX_LICENSE.md in this folder.",
            "Upstream copyright: Copyright (c) 2020 Microsoft.",
            "",
            "Imported avatar folders:",
            *[f"- {name}" for name in names],
            "",
            "Review the upstream README and licence before redistribution.",
            "Rigged models still require engine import, material checks, and animation setup.",
            "",
        ]
        notice.write_text("\n".join(lines), encoding="utf-8")
        print(f"Imported selected avatars to: {destination}")
        print("Preserved MIT notice and wrote THIRD_PARTY_ASSETS.md.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
