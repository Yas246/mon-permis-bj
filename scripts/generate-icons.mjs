import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Image source, hors de public/ : elle ne doit être ni servie ni mise en cache
// par le service worker (elle faisait 761 Ko).
const HERE = path.dirname(fileURLToPath(import.meta.url));
const inputFile = path.join(HERE, "../assets/app-icon.png");
const outputDir = path.join(HERE, "../public/icons");

// PNG en palette : mêmes visuels, fichiers 5 à 10 fois plus légers.
const pngOptions = { palette: true, colors: 128, compressionLevel: 9 };

const targets = [
  ...[72, 96, 128, 144, 152, 192, 384, 512].map((size) => ({
    file: `icon-${size}x${size}.png`,
    size,
  })),
  { file: "apple-touch-icon.png", size: 180 },
];

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

Promise.all(
  targets.map(({ file, size }) =>
    sharp(inputFile)
      .resize(size, size)
      .png(pngOptions)
      .toFile(path.join(outputDir, file))
      .then((info) => {
        console.log(`Generated ${file} (${Math.round(info.size / 1024)} Ko)`);
      })
  )
).catch((err) => {
  console.error(err);
  process.exit(1);
});
