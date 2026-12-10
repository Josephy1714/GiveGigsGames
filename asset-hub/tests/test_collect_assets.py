import importlib.util
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "collect_assets.py"
SPEC = importlib.util.spec_from_file_location("collect_assets", SCRIPT)
COLLECTOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(COLLECTOR)


class ArchiveCollectorTests(unittest.TestCase):
    def make_zip(self, entries):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        archive = Path(temp.name) / "fixture.zip"
        with zipfile.ZipFile(archive, "w") as zf:
            for name, data in entries:
                zf.writestr(name, data)
        target = Path(temp.name) / "out"
        target.mkdir()
        return archive, target

    def test_curated_allowlist_extracts_only_requested_files(self):
        archive, target = self.make_zip([("Preview.png", b"preview"), ("Tiles/tile_0001.png", b"tile"), ("ignore.png", b"ignore")])
        files = COLLECTOR.safe_extract(archive, target, ["Preview.png", "Tiles/tile_0001.png"])
        self.assertEqual({p.relative_to(target).as_posix() for p, _ in files}, {"Preview.png", "Tiles/tile_0001.png"})

    def test_curated_allowlist_fails_when_a_required_file_is_missing(self):
        archive, target = self.make_zip([("Preview.png", b"preview")])
        with self.assertRaises(ValueError):
            COLLECTOR.safe_extract(archive, target, ["Preview.png", "Missing.png"])

    def test_archive_checksum_and_size_are_verified(self):
        archive, _ = self.make_zip([("Preview.png", b"preview")])
        COLLECTOR.verify_archive(archive, {"id": "fixture", "expectedArchiveSizeBytes": archive.stat().st_size, "expectedArchiveSha256": COLLECTOR.sha256(archive)})
        with self.assertRaises(ValueError):
            COLLECTOR.verify_archive(archive, {"id": "fixture", "expectedArchiveSha256": "0" * 64})
    def test_preserves_archive_folder_structure(self):
        archive, target = self.make_zip([("sprites/hero.png", b"image-data")])
        files = COLLECTOR.safe_extract(archive, target)
        self.assertEqual(files[0][0].relative_to(target).as_posix(), "sprites/hero.png")

    def test_rejects_path_traversal(self):
        archive, target = self.make_zip([("../escape.png", b"bad")])
        with self.assertRaises(ValueError):
            COLLECTOR.safe_extract(archive, target)

    def test_rejects_duplicate_paths(self):
        archive, target = self.make_zip([("same.png", b"one"), ("same.png", b"two")])
        with self.assertRaises(ValueError):
            COLLECTOR.safe_extract(archive, target)

    def test_rejects_more_than_twelve_files_instead_of_partial_import(self):
        entries = [(f"sprites/{index}.png", b"x") for index in range(13)]
        archive, target = self.make_zip(entries)
        with self.assertRaises(ValueError):
            COLLECTOR.safe_extract(archive, target)

    def test_rejects_pack_over_total_size_ceiling(self):
        archive, target = self.make_zip([("a.png", b"123456"), ("b.png", b"123456")])
        with patch.object(COLLECTOR, "MAX_FILE_BYTES", 10), patch.object(COLLECTOR, "MAX_TOTAL_EXTRACTED_BYTES", 10):
            with self.assertRaises(ValueError):
                COLLECTOR.safe_extract(archive, target)


if __name__ == "__main__":
    unittest.main()
