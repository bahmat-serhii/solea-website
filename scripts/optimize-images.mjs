// Creates an optimized .webp copy next to every PNG/JPEG in assets/images.
// Originals are never modified. Re-run safely: existing .webp files are overwritten.
import { readdir, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../assets/images', import.meta.url));
const QUALITY = 82;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(png|jpe?g)$/i.test(entry.name)) yield full;
  }
}

let before = 0;
let after = 0;
for await (const file of walk(root)) {
  const out = file.slice(0, -extname(file).length) + '.webp';
  await sharp(file).webp({ quality: QUALITY, alphaQuality: 90, effort: 6 }).toFile(out);
  const [a, b] = await Promise.all([stat(file), stat(out)]);
  before += a.size;
  after += b.size;
  console.log(`${file.slice(root.length + 1).padEnd(34)} ${(a.size / 1024).toFixed(0).padStart(6)} KB -> ${(b.size / 1024).toFixed(0).padStart(5)} KB`);
}
console.log(`\nTotal: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
