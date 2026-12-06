#!/usr/bin/env python3
"""Verify and inventory the tiny-town CC0 pack from a public Kenney mirror."""
import hashlib
import io
import urllib.request
import zipfile

URL = "https://raw.githubusercontent.com/bill2432/kenney-2d-mirror/main/packs/tiny-town.zip"
EXPECTED_BYTES = 182243
EXPECTED_SHA256 = "9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977"
MAX_ARCHIVE = 5 * 1024 * 1024
UA = "GiveGigsAssetHub-KenneyInspector/0.2 (+https://github.com/Josephy1714/GiveGigsGames)"

request = urllib.request.Request(URL, headers={"User-Agent": UA})
with urllib.request.urlopen(request, timeout=45) as response:
    if response.geturl().split("/")[2] != "raw.githubusercontent.com":
        raise SystemExit("Unexpected Kenney mirror redirect host")
    data = response.read(MAX_ARCHIVE + 1)
if len(data) > MAX_ARCHIVE:
    raise SystemExit("Kenney starter archive exceeds inspection limit")
if len(data) != EXPECTED_BYTES:
    raise SystemExit(f"Archive size mismatch: expected {EXPECTED_BYTES}, received {len(data)}")
digest = hashlib.sha256(data).hexdigest()
if digest != EXPECTED_SHA256:
    raise SystemExit(f"Archive SHA-256 mismatch: {digest}")
with zipfile.ZipFile(io.BytesIO(data)) as archive:
    files = [item for item in archive.infolist() if not item.is_dir()]
    print(f"Verified Tiny Town archive: {len(data)} bytes, SHA-256 {digest}")
    print(f"Archive contains {len(files)} files:")
    for item in files:
        print(f"{item.file_size:>8} bytes | {item.filename}")
