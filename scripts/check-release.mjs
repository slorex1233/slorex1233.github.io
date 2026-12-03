import { access, readFile, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

const root = resolve(process.cwd(), "out");
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "offline.html",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];
const failures = [];
const pass = [];

for (const relativePath of required) {
  try {
    const info = await stat(join(root, relativePath));
    if (!info.isFile() || info.size === 0) throw new Error("not a non-empty file");
    pass.push(`file: ${relativePath}`);
  } catch {
    failures.push(`missing or empty required file: ${relativePath}`);
  }
}

if (failures.length) {
  console.error("PWA release validation failed:");
  for (const item of failures) console.error(` - ${item}`);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(await readFile(join(root, "manifest.webmanifest"), "utf8"));
} catch {
  console.error("PWA release validation failed: manifest.webmanifest is not valid JSON.");
  process.exit(1);
}

if (!manifest.name || !manifest.short_name) failures.push("manifest name / short_name is missing");
if (manifest.id !== "/") failures.push('manifest id must be "/"');
if (manifest.display !== "standalone") failures.push('manifest display must be "standalone"');
if (manifest.start_url !== "/") failures.push('manifest start_url must be "/"');
if (manifest.scope !== "/") failures.push('manifest scope must be "/"');
if (!Array.isArray(manifest.icons) || manifest.icons.length < 3) {
  failures.push("manifest must define regular 192/512 and maskable icons");
} else {
  const iconSummary = manifest.icons.map((icon) => `${icon.sizes || "unknown"}:${icon.purpose || "any"}`);
  if (!manifest.icons.some((icon) => icon.sizes === "192x192")) failures.push("manifest has no 192x192 icon");
  if (!manifest.icons.some((icon) => icon.sizes === "512x512")) failures.push("manifest has no 512x512 icon");
  if (!manifest.icons.some((icon) => icon.purpose === "maskable" && icon.sizes === "512x512")) {
    failures.push("manifest has no 512x512 maskable icon");
  }
  pass.push(`manifest icons: ${iconSummary.join(", ")}`);
}

async function verifyPng(relativePath, expectedWidth, expectedHeight) {
  const file = await readFile(join(root, relativePath));
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (file.length < 24 || !file.subarray(0, 8).equals(signature)) {
    failures.push(`${relativePath} is not a valid PNG file`);
    return;
  }
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  if (width !== expectedWidth || height !== expectedHeight) {
    failures.push(`${relativePath} dimensions are ${width}x${height}; expected ${expectedWidth}x${expectedHeight}`);
  } else {
    pass.push(`PNG dimensions: ${relativePath} (${width}x${height})`);
  }
}

await verifyPng("icons/icon-192.png", 192, 192);
await verifyPng("icons/icon-512.png", 512, 512);
await verifyPng("icons/icon-maskable-512.png", 512, 512);
await verifyPng("icons/apple-touch-icon.png", 180, 180);

const html = await readFile(join(root, "index.html"), "utf8");
if (!html.includes("NeuroDesk")) failures.push("index.html does not contain the app title");
const staticReferences = [...html.matchAll(/(?:src|href)="([^\"]+)"/g)]
  .map((match) => match[1])
  .filter((value) => value.startsWith("/_next/"));
if (!staticReferences.length) failures.push("index.html has no Next.js static asset references");

for (const reference of new Set(staticReferences)) {
  const pathname = reference.split(/[?#]/, 1)[0];
  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    failures.push(`invalid URL encoding in static asset reference: ${reference}`);
    continue;
  }
  const target = resolve(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    failures.push(`static asset escapes export directory: ${reference}`);
    continue;
  }
  try {
    await access(target);
  } catch {
    failures.push(`referenced static asset is missing: ${reference}`);
  }
}
if (staticReferences.length) pass.push(`static asset references: ${new Set(staticReferences).size} checked`);

const serviceWorker = await readFile(join(root, "sw.js"), "utf8");
for (const requiredToken of ["neurodesk-", "offline.html", "manifest.webmanifest", "request.mode === \"navigate\""]) {
  if (!serviceWorker.includes(requiredToken)) failures.push(`service worker missing expected behavior marker: ${requiredToken}`);
}
pass.push("service worker: versioned app shell and offline fallback markers present");

if (failures.length) {
  console.error("PWA release validation failed:");
  for (const item of failures) console.error(` - ${item}`);
  process.exit(1);
}

console.log("PWA release validation passed:");
for (const item of pass) console.log(` - ${item}`);
console.log(` - manifest: ${manifest.name}`);
console.log(" - root start URL, standalone display and maskable icon confirmed");
console.log(" - all referenced Next.js static assets exist in ./out");
console.log("\nNote: this validates the static PWA export, not an Android APK.");
