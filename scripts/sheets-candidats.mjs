// Chantier 2 — étape 2 : planches de vérification visuelle.
// Pour chaque image des questions ayant un candidat SVG crédible (distance <= 8),
// compose une rangée : image originale + ses 3 candidats SVG, avec étiquettes.
// Sortie : .impeccable/review/match-sheets/sheet-<n>.png
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const results = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src", "data", "image-match-results.json"), "utf8")
);

const THUMB = 160;
const rows = [];
for (const [url, r] of Object.entries(results)) {
  const best = r.candidats[0];
  if (!best || best.distance > 8) continue;
  rows.push({ url, questions: r.questions, candidats: r.candidats });
}
console.log("Paires à vérifier :", rows.length);

const outDir = path.join(ROOT, ".impeccable", "review", "match-sheets");
fs.mkdirSync(outDir, { recursive: true });

const cell = THUMB + 8;
const rowHeight = cell + 26;
const cols = 4; // 1 original + 3 candidats
const perSheet = 6;
const sheetCount = Math.ceil(rows.length / perSheet);

for (let sheet = 0; sheet < sheetCount; sheet += 1) {
  const sheetRows = rows.slice(sheet * perSheet, (sheet + 1) * perSheet);
  const width = cols * cell + 20;
  const height = sheetRows.length * rowHeight + 20;
  const composites = [];
  const svgOverlays = [];
  const labels = [];

  for (let rowIndex = 0; rowIndex < sheetRows.length; rowIndex += 1) {
    const row = sheetRows[rowIndex];
    const y = 10 + rowIndex * rowHeight;
    const cells = [{ url: row.url, label: `Q${row.questions.join(",")} (original)`, dist: 0 }];
    row.candidats.forEach((c, i) => {
      cells.push({ url: c.svg, label: c.svg.replace("/panneaux/", "").replace(".svg", ""), dist: c.distance });
    });
    for (let col = 0; col < cols; col += 1) {
      const x = 10 + col * cell;
      const cellImage = cells[col];
      try {
        const rendered = sharp(path.join(ROOT, "public", cellImage.url.replace(/^\//, "")))
          .flatten({ background: "#ffffff" })
          .resize(THUMB, THUMB, { fit: "inside", background: "#ffffff" });
        composites.push({ input: await rendered.toBuffer(), left: x, top: y });
        svgOverlays.push({
          input: Buffer.from(
            `<svg width="${cell}" height="22"><text x="4" y="16" font-size="13" font-family="sans-serif" fill="#111">${col === 0 ? "ORIGINAL" : "d=${cellImage.dist} "}${cellImage.label.slice(0, 34)}</text></svg>`
          ),
          left: x,
          top: y + THUMB + 2,
        });
      } catch {
        labels.push(`<text x="${x}" y="${y + 60}" font-size="12" fill="red">erreur ${cellImage.url}</text>`);
      }
    }
  }

  await sharp({
    create: { width, height, channels: 3, background: "#fafafa" },
  })
    .composite([...composites, ...svgOverlays])
    .png()
    .toFile(path.join(outDir, `sheet-${sheet + 1}.png`));
  console.log(`sheet-${sheet + 1}.png : ${sheetRows.length} rangées`);
}
