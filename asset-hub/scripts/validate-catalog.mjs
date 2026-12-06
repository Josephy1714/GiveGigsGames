import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const catalogPath = path.join(root, "catalog", "assets.json");
const taxonomyPath = path.join(root, "catalog", "taxonomy.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));

const errors = [];
const seen = new Set();
const categories = new Set(Object.values(taxonomy.categories).flat());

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
  if (!asset.license?.name || !asset.license?.url) errors.push(`${label}: missing licence details`);
  if (asset.license?.redistributionVerified !== true) errors.push(`${label}: redistribution must be explicitly verified before publication`);
  if (!asset.delivery?.type || !["hosted", "external"].includes(asset.delivery.type)) errors.push(`${label}: invalid delivery type`);
  if (!Array.isArray(asset.files) || asset.files.length === 0) errors.push(`${label}: at least one file record is required`);
  for (const file of asset.files ?? []) {
    if (!file.path || !file.format || !Number.isInteger(file.sizeBytes) || file.sizeBytes < 0) errors.push(`${label}: each file needs path, format and non-negative sizeBytes`);
  }
  if (asset.delivery?.type === "hosted" && asset.delivery.totalSizeBytes > 2 * 1024 * 1024) {
    errors.push(`${label}: hosted asset exceeds the 2 MB default ceiling; request an exception`);
  }
}

if (errors.length) {
  console.error("Asset catalogue validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Asset catalogue valid (${catalog.assets.length} assets).`);
}
