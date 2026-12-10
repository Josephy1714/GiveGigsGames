#!/usr/bin/env python3
"""Verify checksum-pinned Kenney CC0 mirrors and inventory curated 2D packs."""
import hashlib
import io
import urllib.request
import zipfile

PACKS = [
    ("tiny-town", 182243, "9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977"),
    ("tiny-dungeon", 98530, "c109438ab06f65fd80f9b2686a4cf9c7c11dc64444b47333ec71d602f8bb5fc7"),
    ("micro-roguelike", 182076, "e90f4588718cced640f274e8017370835a2ad59833c8eb5ca5e8c4b7a02d0626"),
    ("1-bit-pack", 657579, "129a0e74e1dc9091a769d5118be5c88780484c7a3771ee33ac9ef0df02583a9a"),
    ("pixel-platformer", 260312, "d01a196dbe3cc964e00d83ba3b987df62f332dc9260c9f941b4fbcc9047130f4"),
]
MAX_ARCHIVE = 5 * 1024 * 1024
UA = "GiveGigsAssetHub-KenneyInspector/0.3 (+https://github.com/Josephy1714/GiveGigsGames)"

for pack, expected_bytes, expected_sha in PACKS:
    url = f"https://raw.githubusercontent.com/bill2432/kenney-2d-mirror/main/packs/{pack}.zip"
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=45) as response:
        if response.geturl().split("/")[2] != "raw.githubusercontent.com":
            raise SystemExit(f"{pack}: unexpected mirror redirect host")
        data = response.read(MAX_ARCHIVE + 1)
    if len(data) > MAX_ARCHIVE:
        raise SystemExit(f"{pack}: archive exceeds inspection limit")
    if len(data) != expected_bytes:
        raise SystemExit(f"{pack}: size mismatch: expected {expected_bytes}, got {len(data)}")
    digest = hashlib.sha256(data).hexdigest()
    if digest != expected_sha:
        raise SystemExit(f"{pack}: SHA-256 mismatch: {digest}")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        files = [item for item in archive.infolist() if not item.is_dir()]
        print(f"\nVERIFIED {pack}: {len(data)} bytes, {len(files)} files, SHA-256 {digest}")
        for item in files[:55]:
            print(f"{item.file_size:>8} bytes | {item.filename}")
        if len(files) > 55:
            print(f"... {len(files) - 55} additional entries omitted")
