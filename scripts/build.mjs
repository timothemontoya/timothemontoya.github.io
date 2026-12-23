// Construit le site dans ses deux langues et les réunit dans out/ :
//   out/      français (TEXTES.txt)
//   out/en/   anglais (TEXTES.en.txt) ; les images, vidéos et modèles restent ceux de la racine
import { execSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";

// Les deux fichiers de textes doivent avoir les mêmes balises.
const tags = (file) => new Set([...readFileSync(file, "utf8").matchAll(/^\s*\[([^\]]+)\]\s*$/gm)].map((m) => m[1]));
const [fr, en] = [tags("TEXTES.txt"), tags("TEXTES.en.txt")];
const missing = [...fr].filter((k) => !en.has(k)).map((k) => `TEXTES.en.txt : il manque [${k}]`);
const extra = [...en].filter((k) => !fr.has(k)).map((k) => `TEXTES.txt : il manque [${k}]`);
if (missing.length || extra.length) {
  console.error([...missing, ...extra].join("\n"));
  process.exit(1);
}

const build = (locale) => {
  rmSync("out", { recursive: true, force: true });
  rmSync(".next", { recursive: true, force: true });
  execSync("npx next build", { stdio: "inherit", env: { ...process.env, SITE_LOCALE: locale } });
};

rmSync(".out-en", { recursive: true, force: true });
build("en");
for (const name of [...readdirSync("public"), "sitemap.xml", "robots.txt"]) rmSync(`out/${name}`, { recursive: true, force: true });
renameSync("out", ".out-en");
build("fr");
cpSync(".out-en", "out/en", { recursive: true });
rmSync(".out-en", { recursive: true, force: true });
if (!existsSync("out/index.html") || !existsSync("out/en/index.html")) throw new Error("Construction incomplète");
console.log("Site construit : out/ (français) et out/en/ (anglais)");
