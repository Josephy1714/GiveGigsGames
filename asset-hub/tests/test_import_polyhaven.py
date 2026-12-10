import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "import_polyhaven.py"
SPEC = importlib.util.spec_from_file_location("import_polyhaven", SCRIPT)
IMPORTER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(IMPORTER)


class PolyHavenImporterTests(unittest.TestCase):
    def test_safe_relative_path_preserves_nested_paths(self):
        self.assertEqual(
            IMPORTER.safe_relative_path("textures/wood/basecolor.jpg"),
            "textures/wood/basecolor.jpg",
        )

    def test_safe_relative_path_rejects_traversal_and_absolute_paths(self):
        for value in ("../secret.txt", "/root/file.bin", "textures/../../secret"):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    IMPORTER.safe_relative_path(value)

    def test_terminal_files_preserves_dependency_paths(self):
        tree = {
            "1k": {
                "gltf": {
                    "url": "https://dl.polyhaven.org/model.gltf",
                    "size": 100,
                    "include": {
                        "textures/basecolor.jpg": {
                            "url": "https://dl.polyhaven.org/basecolor.jpg",
                            "size": 50,
                        },
                        "mesh.bin": {
                            "url": "https://dl.polyhaven.org/mesh.bin",
                            "size": 80,
                        },
                    },
                }
            }
        }
        files = IMPORTER.terminal_files(tree)
        paths = {path for path, _ in files}
        self.assertEqual(paths, {"model.gltf", "textures/basecolor.jpg", "mesh.bin"})

    def test_choose_branch_matches_documented_polyhaven_types(self):
        tree = {"hdri": {"1k": {}}, "$map": {"1k": {}}, "gltf": {"1k": {}}}
        self.assertIs(IMPORTER.choose_branch(tree, 0), tree["hdri"])
        self.assertIs(IMPORTER.choose_branch(tree, 1), tree["$map"])
        self.assertIs(IMPORTER.choose_branch(tree, 2), tree["gltf"])

    def test_select_files_prefers_one_k_and_keeps_dependencies(self):
        tree = {
            "1k": {
                "gltf": {
                    "url": "https://dl.polyhaven.org/model.gltf",
                    "size": 100,
                    "include": {
                        "textures/basecolor.jpg": {
                            "url": "https://dl.polyhaven.org/basecolor.jpg",
                            "size": 50,
                        }
                    },
                }
            },
            "2k": {"gltf": {"url": "https://dl.polyhaven.org/model2.gltf", "size": 100}},
        }
        selected = IMPORTER.select_files(tree, 2)
        self.assertEqual({path for path, _ in selected}, {"model.gltf", "textures/basecolor.jpg"})

    def test_select_files_falls_back_when_one_k_file_is_oversized(self):
        tree = {
            "1k": {"hdr": {"url": "https://dl.polyhaven.org/large.hdr", "size": IMPORTER.MAX_FILE + 1}},
            "2k": {"hdr": {"url": "https://dl.polyhaven.org/small.hdr", "size": 100}},
        }
        selected = IMPORTER.select_files(tree, 0)
        self.assertEqual(selected[0][0], "small.hdr")

    def test_select_files_rejects_oversized_required_dependency(self):
        tree = {
            "1k": {
                "gltf": {
                    "url": "https://dl.polyhaven.org/model.gltf",
                    "size": 100,
                    "include": {
                        "textures/huge.jpg": {
                            "url": "https://dl.polyhaven.org/huge.jpg",
                            "size": IMPORTER.MAX_FILE + 1,
                        }
                    },
                }
            }
        }
        self.assertEqual(IMPORTER.select_files(tree, 2), [])

    def test_rejects_dependency_path_traversal(self):
        tree = {
            "gltf": {
                "url": "https://dl.polyhaven.org/model.gltf",
                "size": 100,
                "include": {
                    "../outside.bin": {
                        "url": "https://dl.polyhaven.org/outside.bin",
                        "size": 50,
                    }
                },
            }
        }
        with self.assertRaises(ValueError):
            IMPORTER.terminal_files(tree)

    def test_rejects_more_than_twelve_required_files(self):
        includes = {
            f"textures/{index}.jpg": {
                "url": f"https://dl.polyhaven.org/{index}.jpg",
                "size": 100,
            }
            for index in range(12)
        }
        tree = {
            "1k": {
                "gltf": {
                    "url": "https://dl.polyhaven.org/model.gltf",
                    "size": 100,
                    "include": includes,
                }
            }
        }
        self.assertEqual(IMPORTER.select_files(tree, 2), [])

    def test_rejects_total_asset_size_over_eight_mb(self):
        includes = {
            f"textures/{index}.jpg": {
                "url": f"https://dl.polyhaven.org/{index}.jpg",
                "size": 840_000,
            }
            for index in range(10)
        }
        tree = {
            "1k": {
                "gltf": {
                    "url": "https://dl.polyhaven.org/model.gltf",
                    "size": 100,
                    "include": includes,
                }
            }
        }
        self.assertEqual(IMPORTER.select_files(tree, 2), [])
    def test_balances_candidate_media_types(self):
        candidates = [
            {"id": "h1", "mediaType": "vfx"},
            {"id": "h2", "mediaType": "vfx"},
            {"id": "t1", "mediaType": "material"},
            {"id": "m1", "mediaType": "3d"},
            {"id": "m2", "mediaType": "3d"},
        ]
        ordered = IMPORTER.balance_candidates(candidates, 5)
        self.assertEqual([item["id"] for item in ordered], ["m1", "t1", "h1", "m2", "h2"])
    def test_download_hosts_are_allowlisted(self):
        self.assertEqual(
            IMPORTER.checked_url("https://dl.polyhaven.org/file.bin"),
            "https://dl.polyhaven.org/file.bin",
        )
        with self.assertRaises(ValueError):
            IMPORTER.checked_url("https://example.com/file.bin")
        with self.assertRaises(ValueError):
            IMPORTER.checked_url("http://dl.polyhaven.org/file.bin")


if __name__ == "__main__":
    unittest.main()
