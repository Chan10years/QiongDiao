import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const directory = new URL("../public/art/agriculture/coffee/cartoon/", import.meta.url);
const { assets } = JSON.parse(await readFile(new URL("generation.json", directory), "utf8"));
for (const { name, source } of assets) {
  const target = new URL(`${name}.webp`, directory);
  // Preserve the generated canvas/alpha; scene placement uses its original proportions.
  const info = await sharp(source)
    .resize({ width: 1100, withoutEnlargement: true })
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(fileURLToPath(target));
  console.log(`${name}: ${info.width}x${info.height}, ${info.size} bytes`);
}
