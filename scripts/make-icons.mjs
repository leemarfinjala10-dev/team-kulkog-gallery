/**
 * Dev helper: rasterises the badge SVG into the PWA PNG icons.
 * Runs automatically on `npm run dev` and `npm run build` (predev/prebuild),
 * so the PNGs never need to be committed.
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import sharp from "sharp";

const base = await readFile("app/icon.svg", "utf8");

await mkdir("public/icons", { recursive: true });

const targets = [
  { file: "public/icons/icon-192.png", size: 192, svg: base },
  { file: "public/icons/icon-512.png", size: 512, svg: base },
  { file: "public/icons/maskable-512.png", size: 512, svg: base, padding: 0.1 },
  { file: "app/apple-icon.png", size: 180, svg: base },
];

for (const target of targets) {
  if (target.padding) {
    const inner = Math.round(target.size * (1 - target.padding * 2));
    const scaled = await sharp(Buffer.from(target.svg), { density: 384 })
      .resize(inner, inner)
      .png()
      .toBuffer();
    const buffer = await sharp({
      create: {
        width: target.size,
        height: target.size,
        channels: 4,
        background: "#121212",
      },
    })
      .composite([{ input: scaled, gravity: "centre" }])
      .png()
      .toBuffer();
    await writeFile(target.file, buffer);
  } else {
    const buffer = await sharp(Buffer.from(target.svg), { density: 384 })
      .resize(target.size, target.size)
      .png()
      .toBuffer();
    await writeFile(target.file, buffer);
  }
  console.log("wrote", target.file);
}
