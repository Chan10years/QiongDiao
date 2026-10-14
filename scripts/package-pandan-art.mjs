import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// Packaging only: preserve generated alpha and separate the six atlas cells.
const source = process.argv[2];
if (!source) throw new Error("Pass the generated atlas PNG path.");
const output = "public/art/agriculture/pandan";
await mkdir(output, { recursive: true });
const cells = [
  ["plant", 0, 0, 512, 555],
  ["leaves", 512, 0, 512, 555],
  ["palm", 1024, 0, 512, 555],
  ["coconut", 0, 555, 512, 469],
  ["halves", 512, 555, 512, 469],
  ["flesh", 1024, 555, 512, 469],
];
for (const [name, left, top, width, height] of cells) {
  const cell = await sharp(source).extract({ left, top, width, height }).toBuffer();
  await sharp(cell).trim().webp({ quality: 92 }).toFile(`${output}/${name}.webp`);
}
