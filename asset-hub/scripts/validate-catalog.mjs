import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");
const catalogPath = path.join(root, "catalog", "assets.json");
const taxonomyPath = path.join(root, "catalog", "taxonomy.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));

const errors = [];
const seen = new Set();
const categories = new Set(Object.values(taxonomy.categories).flat());
const MAX_FILE = 2 * 1024 * 1024;
const MAX_ASSET = 8 * 1024 * 1024;
const MAX_FILES = 12;
const MAX_LIBRARY = 100 * 1024 * 1024;
const isHttpsUrl = (value) => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};

if (!Array.isArray(catalog.assets)) errors.push("catalog.assets must be an array");

for (const [index, asset] of (catalog.assets ?? []).entries()) {
  const label = asset?.id || `assets[${index}]`;
  if (!asset.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(asset.id)) errors.push(`${label}: invalid or missing kebab-case id`);
  if (seen.has(asset.id)) errors.push(`${label}: duplicate asset id`);
  seen.add(asset.id);

  if (!asset.name) errors.push(`${label}: missing name`);
  if (!taxonomy.mediaTypes.includes(asset.mediaType)) errors.push(`${label}: unsupported mediaType`);
  if (!categories.has(asset.category)) errors.push(`${label}: category is not in taxonomy`);
  if (!asset.source?.name || !asset.source?.url || !asset.source?.author || !asset.source?.retrievedAt) errors.push(`${label}: incomplete source provenance`);
  if (asset.source?.url && !isHttpsUrl(asset.source.url)) errors.push(`${label}: source URL must use HTTPS`);
  if (!asset.license?.name || !asset.license?.url) errors.push(`${label}: missing licence details`);
  if (asset.license?.url && !isHttpsUrl(asset.license.url)) errors.push(`${label}: licence URL must use HTTPS`);
  if (asset.license?.redistributionVerified !== true) errors.push(`${label}: redistribution must be explicitly verified before publication`);
  if (!asset.delivery?.type || !["hosted", "external"].includes(asset.delivery.type)) errors.push(`${label}: invalid delivery type`);
  if (!Array.isArray(asset.files) || asset.files.length === 0) errors.push(`${label}: at least one file record is required`);
  if ((asset.files ?? []).length > MAX_FILES) errors.push(`${label}: exceeds the ${MAX_FILES}-file limit`);

  let total = 0;
  for (const file of asset.files ?? []) {
    if (!file.path || !file.format || !Number.isInteger(file.sizeBytes) || file.sizeBytes < 1) {
      errors.push(`${label}: each file needs path, format and positive sizeBytes`);
      continue;
    }
    total += file.sizeBytes;
    if (asset.delivery?.type === "hosted") {
      if (file.sizeBytes > MAX_FILE) errors.push(`${label}: ${file.path} exceeds the 2 MB per-file limit`);
      const normal = file.path.replaceAll(String.fromCharCode(92), "/");
      if (normal.startsWith("/") || normal.split("/").includes("..")) errors.push(`${label}: unsafe hosted file path ${file.path}`);
      const resolved = path.resolve(root, normal);
      if (!resolved.startsWith(root + path.sep)) errors.push(`${label}: hosted file escapes Asset Hub root`);
      else if (!fs.existsSync(resolved)) errors.push(`${label}: hosted file is missing: ${file.path}`);
      else {
        const actualSize = fs.statSync(resolved).size;
        if (actualSize !== file.sizeBytes) errors.push(`${label}: recorded size does not match ${file.path}`);
        if (actualSize > MAX_FILE) errors.push(`${label}: actual file exceeds the 2 MB limit: ${file.path}`);
        if (asset.delivery?.path) {
          const assetDirectory = path.resolve(root, asset.delivery.path);
          const relativeToAsset = path.relative(assetDirectory, resolved);
          if (relativeToAsset.startsWith("..") || path.isAbsolute(relativeToAsset)) errors.push(`${label}: file is outside its asset directory: ${file.path}`);
        }
        if (file.sha256) {
          const digest = crypto.createHash("sha256").update(fs.readFileSync(resolved)).digest("hex");
          if (digest.toLowerCase() !== file.sha256.toLowerCase()) errors.push(`${label}: SHA-256 mismatch for ${file.path}`);
        }
      }
    }
    if (file.sha256 && !/^[a-f0-9]{64}$/i.test(file.sha256)) errors.push(`${label}: invalid SHA-256 for ${file.path}`);
  }
  if (asset.delivery?.type === "external" && asset.delivery.url && !isHttpsUrl(asset.delivery.url)) errors.push(`${label}: external delivery URL must use HTTPS`);
  if (asset.delivery?.type === "hosted") {
    if (total > MAX_ASSET) errors.push(`${label}: hosted asset exceeds the 8 MB total asset ceiling`);
    if (asset.delivery.totalSizeBytes !== total) errors.push(`${label}: delivery.totalSizeBytes does not match the sum of files`);
    if (!asset.delivery.path) errors.push(`${label}: hosted asset is missing its directory path`);
    else {
      const directory = asset.delivery.path.replaceAll(String.fromCharCode(92), "/");
      const resolvedDirectory = path.resolve(root, directory);
      if (directory.startsWith("/") || directory.split("/").includes("..") || !resolvedDirectory.startsWith(root + path.sep)) {
        errors.push(`${label}: unsafe hosted asset directory path`);
      } else if (!fs.existsSync(resolvedDirectory) || !fs.statSync(resolvedDirectory).isDirectory()) {
        errors.push(`${label}: hosted asset directory is missing`);
      } else {
        const manifestPath = path.join(resolvedDirectory, "manifest.json");
        if (!fs.existsSync(manifestPath)) errors.push(`${label}: hosted asset manifest is missing`);
        else {
          try {
            const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
            if (manifest.id !== asset.id) errors.push(`${label}: manifest id does not match catalogue id`);
            if (!Array.isArray(manifest.files) || manifest.files.length !== (asset.files ?? []).length) errors.push(`${label}: manifest file list does not match catalogue`);
          } catch {
            errors.push(`${label}: hosted asset manifest is invalid JSON`);
          }
        }
      }
    }
    if (asset.preview) {
      const preview = asset.preview.replaceAll(String.fromCharCode(92), "/");
      const resolvedPreview = path.resolve(root, preview);
      if (preview.startsWith("/") || preview.split("/").includes("..") || !resolvedPreview.startsWith(root + path.sep)) errors.push(`${label}: unsafe preview path`);
      else if (!fs.existsSync(resolvedPreview) || !fs.statSync(resolvedPreview).isFile()) errors.push(`${label}: preview file is missing`);
      else if (path.extname(resolvedPreview).toLowerCase() === ".webp") {
        const header = fs.readFileSync(resolvedPreview).subarray(0, 12).toString("ascii");
        if (!header.startsWith("RIFF") || header.slice(8, 12) !== "WEBP") errors.push(`${label}: preview is not a valid WebP image`);
      }
    }
  }
}

const hostedLibraryBytes = (catalog.assets ?? []).reduce((sum, asset) => {
  return sum + (asset.delivery?.type === "hosted" ? (asset.delivery.totalSizeBytes || 0) : 0);
}, 0);
if (hostedLibraryBytes > MAX_LIBRARY) errors.push(`Hosted library exceeds the 100 MB repository budget (${hostedLibraryBytes} bytes)`);

if (errors.length) {
  console.error("Asset catalogue validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Asset catalogue valid (${catalog.assets.length} assets).`);
}
