#!/usr/bin/env python3
"""Build review-only, size-bounded KayKit GLB derivatives.

The source GLB is downloaded to temporary storage (max 10 MiB), verified
against its Git blob SHA, optimised without mesh simplification or scene
flattening, then structurally checked for nodes, skins and animation tracks.
Only outputs below the Asset Hub limits are written to staging. Nothing is
published to the catalogue automatically.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CANDIDATES = ROOT / "sources" / "kaykit-character-candidates.json"
STAGING = ROOT / "staging" / "kaykit-review"
MAX_SOURCE_BYTES = 10 * 1024 * 1024
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_ASSET_BYTES = 8 * 1024 * 1024
UA = "GiveGigsAssetHub/0.1 (+https://github.com/Josephy1714/GiveGigsGames)"
ALLOWED_HOSTS = {"raw.githubusercontent.com"}


def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def fetch_limited(url: str, limit: int) -> bytes:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:
        raise ValueError(f"Unapproved download URL: {url}")
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    chunks, total = [], 0
    with urllib.request.urlopen(request, timeout=60) as response:
        final = urllib.parse.urlparse(response.geturl())
        if final.scheme != "https" or final.hostname not in ALLOWED_HOSTS:
            raise ValueError("Download redirected outside the approved raw GitHub host")
        while True:
            chunk = response.read(128 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > limit:
                raise ValueError(f"Download exceeds safety limit ({limit} bytes)")
            chunks.append(chunk)
    return b"".join(chunks)


def glb_json(path: Path) -> dict:
    data = path.read_bytes()
    if len(data) < 20 or data[:4] != b"glTF":
        raise ValueError(f"Not a valid GLB header: {path.name}")
    version = int.from_bytes(data[4:8], "little")
    declared_length = int.from_bytes(data[8:12], "little")
    if version != 2 or declared_length != len(data):
        raise ValueError(f"Invalid GLB version or declared length: {path.name}")
    offset = 12
    while offset + 8 <= len(data):
        chunk_length = int.from_bytes(data[offset:offset + 4], "little")
        chunk_type = int.from_bytes(data[offset + 4:offset + 8], "little")
        offset += 8
        chunk = data[offset:offset + chunk_length]
        if len(chunk) != chunk_length:
            raise ValueError("Truncated GLB chunk")
        if chunk_type == 0x4E4F534A:
            return json.loads(chunk.decode("utf-8").rstrip(" \t\r\n\0"))
        offset += chunk_length
    raise ValueError("GLB JSON chunk is missing")


def structural_signature(doc: dict) -> dict:
    nodes = doc.get("nodes", [])
    skins = doc.get("skins", [])
    animations = doc.get("animations", [])
    skin_bindings = []
    for node_index, node in enumerate(nodes):
        skin_index = node.get("skin")
        if skin_index is None:
            skin_bindings.append(None)
        elif 0 <= skin_index < len(skins):
            skin = skins[skin_index]
            skin_bindings.append({"node": node_index, "joints": skin.get("joints", []), "skeleton": skin.get("skeleton")})
        else:
            skin_bindings.append({"node": node_index, "invalidSkinIndex": skin_index})
    return {
        "nodeCount": len(nodes),
        "nodeNames": [node.get("name") for node in nodes],
        "nodeChildren": [node.get("children", []) for node in nodes],
        "skinCount": len(skins),
        "skinBindingCount": sum(binding is not None for binding in skin_bindings),
        "skinBindings": skin_bindings,
        "animationCount": len(animations),
        "animationNames": [animation.get("name") for animation in animations],
        "animationChannels": [len(animation.get("channels", [])) for animation in animations],
        "animationSamplers": [len(animation.get("samplers", [])) for animation in animations],
        "meshCount": len(doc.get("meshes", [])),
        "meshNames": [mesh.get("name") for mesh in doc.get("meshes", [])],
        "meshPrimitiveAttributes": [[sorted(primitive.get("attributes", {}).keys()) for primitive in mesh.get("primitives", [])] for mesh in doc.get("meshes", [])],
        "nodeSkins": [node.get("skin") for node in nodes],
        "animationTargets": [[(channel.get("target", {}).get("node"), channel.get("target", {}).get("path")) for channel in animation.get("channels", [])] for animation in animations],
    }


def run_checked(command: list[str], timeout: int = 240) -> None:
    result = subprocess.run(command, capture_output=True, text=True, timeout=timeout)
    if result.returncode:
        detail = (result.stderr or result.stdout)[-5000:]
        raise RuntimeError(f"Command failed ({result.returncode}): {' '.join(command)}\n{detail}")


def optimise_model(source: Path, output: Path, workdir: Path, expected: dict) -> int:
    if not shutil.which("gltf-transform"):
        raise RuntimeError("gltf-transform CLI is not installed")
    # Prefer 1K textures; fall back to 512 only when needed to meet the hard
    # per-file cap. Each isolated stage is checked for rig/animation integrity.
    protected = ("nodeCount", "nodeNames", "nodeChildren", "skinBindingCount",
                 "skinBindings", "animationCount", "animationNames",
                 "animationChannels", "animationSamplers", "animationTargets",
                 "meshCount", "meshNames", "meshPrimitiveAttributes")
    def check_stage(path: Path, stage: str) -> None:
        actual = structural_signature(glb_json(path))
        for key in protected:
            if expected[key] != actual[key]:
                raise ValueError(f"{stage} changed protected rig/animation structure: {key} ({expected[key]} -> {actual[key]})")
    copied = workdir / "copied.glb"
    run_checked(["gltf-transform", "copy", str(source), str(copied)])
    check_stage(copied, "copy")
    for resolution in (1024, 512):
        resized = workdir / f"resized-{resolution}.glb"
        webp = workdir / f"webp-{resolution}.glb"
        run_checked(["gltf-transform", "resize", str(copied), str(resized),
                     "--width", str(resolution), "--height", str(resolution)])
        check_stage(resized, f"resize-{resolution}")
        run_checked(["gltf-transform", "webp", str(resized), str(webp), "--slots", "*"])
        check_stage(webp, f"WebP-{resolution}")
        run_checked(["gltf-transform", "quantize", str(webp), str(output)])
        check_stage(output, f"quantize-{resolution}")
        meshopted = workdir / f"meshopt-{resolution}.glb"
        run_checked(["gltf-transform", "meshopt", str(output), str(meshopted), "--level", "high"])
        check_stage(meshopted, f"meshopt-{resolution}")
        run_checked(["gltf-transform", "validate", str(meshopted)])
        if meshopted.stat().st_size < output.stat().st_size:
            shutil.copy2(meshopted, output)
        if output.stat().st_size > MAX_FILE_BYTES:
            draco = workdir / f"draco-{resolution}.glb"
            run_checked(["gltf-transform", "draco", str(output), str(draco), "--method", "edgebreaker"])
            check_stage(draco, f"draco-{resolution}")
            run_checked(["gltf-transform", "validate", str(draco)])
            if draco.stat().st_size < output.stat().st_size:
                shutil.copy2(draco, output)
        if output.stat().st_size <= MAX_FILE_BYTES:
            return resolution
    return 512


def optimise_preview(data: bytes, destination: Path) -> int:
    try:
        from PIL import Image
        import io
        with Image.open(io.BytesIO(data)) as image:
            image.thumbnail((1024, 1024))
            has_alpha = image.mode in ("RGBA", "LA") or "transparency" in image.info
            image = image.convert("RGBA" if has_alpha else "RGB")
            image.save(destination, "WEBP", quality=82, method=6)
    except Exception as exc:
        raise RuntimeError(f"Could not create a WebP preview: {exc}") from exc
    return destination.stat().st_size


def process_candidate(candidate: dict, apply: bool) -> dict:
    files = candidate.get("files", [])
    model = next((item for item in files if item.get("role") == "model"), None)
    preview = next((item for item in files if item.get("role") == "preview"), None)
    if not model or not model.get("downloadUrl") or not model.get("gitBlobSha"):
        raise ValueError("Candidate is missing model URL or Git blob SHA")
    if candidate.get("license", {}).get("redistributionVerified") is not True:
        raise ValueError("Candidate does not have verified redistribution permission")
    if not candidate.get("license", {}).get("evidenceUrl"):
        raise ValueError("Candidate is missing its official licence evidence URL")
    if not preview or not preview.get("downloadUrl") or not preview.get("gitBlobSha"):
        raise ValueError("Candidate has no checksum-pinned preview image")
    report = {
        "id": candidate["id"],
        "name": candidate["name"],
        "source": candidate.get("source", {}).get("url"),
        "license": candidate.get("license", {}),
        "sourceModelBytes": model.get("sizeBytes"),
        "status": "dry-run-ready" if not apply else "processing",
    }
    if not apply:
        return report

    with tempfile.TemporaryDirectory(prefix="kaykit-glb-") as tmp:
        temp = Path(tmp)
        source_path = temp / "source.glb"
        output_path = temp / "optimised.glb"
        source_data = fetch_limited(model["downloadUrl"], MAX_SOURCE_BYTES)
        actual_git_sha = git_blob_sha(source_data)
        if actual_git_sha.lower() != model["gitBlobSha"].lower():
            raise ValueError("Downloaded model Git blob SHA does not match discovery metadata")
        source_path.write_bytes(source_data)
        before = structural_signature(glb_json(source_path))
        has_skin_attributes = any("JOINTS_0" in attributes and "WEIGHTS_0" in attributes for mesh in before["meshPrimitiveAttributes"] for attributes in mesh)
        if before["skinCount"] < 1 or not has_skin_attributes:
            raise ValueError("Source GLB does not contain a verifiable skinned character mesh")
        texture_resolution = optimise_model(source_path, output_path, temp, before)
        after = structural_signature(glb_json(output_path))
        for key in ("nodeCount", "nodeNames", "nodeChildren", "skinBindingCount",
                    "skinBindings", "animationCount", "animationNames",
                    "animationChannels", "animationSamplers", "animationTargets",
                    "meshCount", "meshNames", "meshPrimitiveAttributes"):
            if before[key] != after[key]:
                raise ValueError(f"Optimisation changed protected rig/animation structure: {key}")
        model_bytes = output_path.stat().st_size
        if model_bytes > MAX_FILE_BYTES:
            raise ValueError(f"Optimised GLB remains above 2 MiB ({model_bytes} bytes)")

        preview_bytes = None
        preview_path = None
        if preview:
            preview_data = fetch_limited(preview["downloadUrl"], MAX_SOURCE_BYTES)
            if git_blob_sha(preview_data).lower() != preview["gitBlobSha"].lower():
                raise ValueError("Preview Git blob SHA does not match discovery metadata")
            preview_path = temp / "preview.webp"
            preview_bytes = optimise_preview(preview_data, preview_path)
            if preview_bytes > MAX_FILE_BYTES:
                raise ValueError(f"Optimised preview remains above 2 MiB ({preview_bytes} bytes)")
        total = model_bytes + (preview_bytes or 0)
        if total > MAX_ASSET_BYTES:
            raise ValueError(f"Optimised bundle exceeds 8 MiB ({total} bytes)")

        destination = STAGING / candidate["id"]
        if destination.exists():
            shutil.rmtree(destination)
        destination.mkdir(parents=True, exist_ok=False)
        shutil.copy2(output_path, destination / "model.glb")
        if preview_path:
            shutil.copy2(preview_path, destination / "preview.webp")
        report.update({
            "status": "optimised-awaiting-human-review",
            "modelBytes": model_bytes,
            "textureResolution": texture_resolution,
            "previewBytes": preview_bytes,
            "bundleBytes": total,
            "modelSha256": hashlib.sha256(output_path.read_bytes()).hexdigest(),
            "previewSha256": hashlib.sha256(preview_path.read_bytes()).hexdigest() if preview_path else None,
            "before": before,
            "after": after,
            "validation": "gltf-transform validate passed; protected rig/animation structure unchanged",
            "stagingPath": destination.relative_to(ROOT).as_posix(),
        })
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidate-id", help="Process one exact candidate ID; default is all discovered candidates")
    parser.add_argument("--apply", action="store_true", help="Download, optimise and write review-only staging files")
    args = parser.parse_args()
    if not CANDIDATES.exists():
        raise SystemExit("Candidate index is missing. Run discover_kaykit_characters.py first.")
    index = json.loads(CANDIDATES.read_text(encoding="utf-8"))
    candidates = index.get("candidates", [])
    if args.candidate_id:
        candidates = [item for item in candidates if item.get("id") == args.candidate_id]
        if not candidates:
            raise SystemExit(f"Unknown candidate ID: {args.candidate_id}")
    reports = []
    for candidate in candidates:
        try:
            result = process_candidate(candidate, args.apply)
        except Exception as exc:
            result = {"id": candidate.get("id"), "status": "rejected-or-needs-manual-review", "reason": str(exc)}
        reports.append(result)
        print(f"{result['status']}: {result['id']}" + (f" — {result['reason']}" if result.get("reason") else ""))
    output = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "mode": "apply-review-only" if args.apply else "dry-run",
        "optimizationProfile": "copy, 1024/512 texture resize + WebP, geometry quantization, Meshopt high, then Draco fallback; rig/animation structure checked at every stage",
        "limits": {"sourceModelBytes": MAX_SOURCE_BYTES, "fileBytes": MAX_FILE_BYTES, "assetBytes": MAX_ASSET_BYTES},
        "results": reports,
    }
    STAGING.mkdir(parents=True, exist_ok=True)
    report_path = STAGING / "review-report.json"
    report_path.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Review report: {report_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
