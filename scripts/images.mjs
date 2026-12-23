// Prépare les images des rendus : convertit les .jpg/.png de public/renders en .webp (plus légers),
// et crée les vignettes de la frise « Évolution » dans public/renders/vignettes/.
// À lancer après avoir ajouté un rendu :  node scripts/images.mjs
import { existsSync, readdirSync, statSync, unlinkSync } from "node:fs";
import sharp from "sharp";

const dir = "public/renders/";
for (const file of readdirSync(dir)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const out = dir + file.replace(/\.\w+$/, ".webp");
  if (!existsSync(out)) await sharp(dir + file).webp({ quality: 88 }).toFile(out);
  unlinkSync(dir + file);
}
for (const file of readdirSync(dir)) {
  if (!file.endsWith(".webp")) continue;
  const out = `${dir}vignettes/${file}`;
  if (existsSync(out) && statSync(out).mtimeMs > statSync(dir + file).mtimeMs) continue;
  await sharp(dir + file).resize({ width: 560, height: 560, fit: "outside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
}
