// Génère src/data/panneaux-catalogue.ts à partir du dossier public/panneaux :
// chaque SVG y est décrit par sa famille, son sous-groupe et son code.
// Régénérer après toute mise à jour des assets (node scripts/generate-panneaux-catalogue.mjs).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const ASSETS = path.join(ROOT, "public", "panneaux");

/** Métadonnées des familles : préfixe de code, nom, encre d'intercalaire. */
const FAMILIES = [
  { dir: "danger-ab", prefix: /^AB/i, name: "Intersections (danger)", ink: "--grenat" },
  { dir: "danger", prefix: /^A(?!K)/i, name: "Panneaux de danger", ink: "--grenat" },
  { dir: "divers", prefix: /^AK/i, name: "Autres signaux", ink: "--ink-soft" },
  { dir: "priorite", prefix: /^B/i, name: "Priorité, obligations et fins", ink: "--outremer" },
  { dir: "interdiction", prefix: /^C/i, name: "Interdictions et indications", ink: "--grenat" },
  { dir: "obligation", prefix: /^D/i, name: "Direction et guidage", ink: "--outremer" },
  { dir: "indication", prefix: /^E/i, name: "Localisation", ink: "--foret" },
  { dir: "interdiction", prefix: /^ID1a$/i, name: "Interdictions et indications", ink: "--grenat" },
  { dir: "ideogrammes", prefix: /^ID/i, name: "Idéogrammes", ink: "--brule" },
  { dir: "balises", prefix: /^J/i, name: "Balises J", ink: "--foret" },
  { dir: "divers", prefix: /./, name: "Autres signaux", ink: "--ink-soft" },
];

function scan(dir, famille) {
  const entries = [];
  if (!fs.existsSync(dir)) return entries;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) entries.push(...scan(full, famille));
    else if (name.toLowerCase().endsWith(".svg")) {
      const code = name.replace(/\.svg$/i, "");
      const family = FAMILIES.find((f) => f.prefix.test(code)) ?? FAMILIES[FAMILIES.length - 1];
      entries.push({
        code,
        famille: family.name,
        ink: family.ink,
        url: `/${path.relative(path.join(ROOT, "public"), full).replace(/\\/g, "/")}`,
      });
    }
  }
  return entries;
}

const all = scan(ASSETS).sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));

const outDir = path.join(ROOT, "src", "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "panneaux-catalogue.ts"),
  `// Fichier généré par scripts/generate-panneaux-catalogue.mjs — ne pas éditer.\n` +
    `// Index des panneaux SVG disponibles (${all.length} panneaux).\n` +
    `export interface PanneauCatalogue {\n  code: string;\n  famille: string;\n  ink: string;\n  url: string;\n}\n\n` +
    `export const CATALOGUE: PanneauCatalogue[] = ${JSON.stringify(all, null, 2)};\n`,
  "utf8"
);
console.log(`Catalogue : ${all.length} panneaux indexés.`);
