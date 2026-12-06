#!/usr/bin/env python3
"""Inspect the official Kenney New Platformer Pack for a curated small subset."""
import io
import urllib.request
import zipfile

URL = "https://kenney.nl/media/pages/assets/new-platformer-pack/1896103897-1764756702/kenney_new-platformer-pack-1.1.zip"
UA = "GiveGigsAssetHub-KenneyInspector/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"
MAX_ARCHIVE = 10 * 1024 * 1024
MAX_FILE = 2 * 1024 * 1024
SELECT = (
    "Spritesheets/spritesheet-tiles-default.png",
    "Spritesheets/spritesheet-tiles-default.xml",
    "Spritesheets/spritesheet-characters-default.png",
    "Spritesheets/spritesheet-characters-default.xml",
    "Spritesheets/spritesheet-enemies-default.png",
    "Spritesheets/spritesheet-enemies-default.xml",
    "Spritesheets/spritesheet-backgrounds-default.png",
    "Spritesheets/spritesheet-backgrounds-default.xml",
    "Sounds/sfx_jump.ogg",
    "Sounds/sfx_coin.ogg",
    "Sounds/sfx_hurt.ogg",
    "Sounds/sfx_bump.ogg",
)

request = urllib.request.Request(URL, headers={"User-Agent": UA})
with urllib.request.urlopen(request, timeout=45) as response:
    data = response.read(MAX_ARCHIVE + 1)
if len(data) > MAX_ARCHIVE:
    raise SystemExit("Kenney archive exceeds 10 MB inspection limit")
with zipfile.ZipFile(io.BytesIO(data)) as archive:
    entries = {item.filename: item for item in archive.infolist() if not item.is_dir()}
    print(f"Archive bytes: {len(data)}; entries: {len(entries)}")
    total = 0
    missing = []
    for name in SELECT:
        item = entries.get(name)
        if item is None:
            missing.append(name)
            continue
        total += item.file_size
        print(f"{item.file_size:>9} bytes | {'OK' if item.file_size <= MAX_FILE else 'TOO LARGE'} | {name}")
    print(f"Selected files: {len(SELECT) - len(missing)} / {len(SELECT)}")
    print(f"Selected uncompressed total: {total} bytes")
    if missing:
        print("MISSING:")
        for name in missing:
            print(" - " + name)
    if missing or total > 8 * 1024 * 1024 or any(entries[n].file_size > MAX_FILE for n in SELECT if n in entries):
        raise SystemExit("Curated subset does not meet Asset Hub limits")
    print("Curated subset meets the 2 MB per-file / 8 MB total limits.")
