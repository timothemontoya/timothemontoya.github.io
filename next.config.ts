import type { NextConfig } from "next";

/**
 * Sous-dossier du site en ligne. Sur GitHub Pages (https://<pseudo>.github.io/<dépôt>/),
 * le workflow de déploiement le fournit via BASE_PATH ; en local il est vide.
 */
const basePath = process.env.BASE_PATH ?? "";

/**
 * Langue construite : le français à la racine, l'anglais sous /en (voir scripts/build.mjs).
 * Seuls le fichier de textes et l'adresse des pages changent ; images et modèles sont partagés.
 */
const locale = process.env.SITE_LOCALE === "en" ? "en" : "fr";

const nextConfig: NextConfig = {
  // Export en fichiers statiques (dossier out/) : GitHub Pages n'exécute pas de serveur.
  output: "export",
  basePath: locale === "en" ? `${basePath}/en` : basePath,
  // Chaque page devient dossier/index.html, ce que GitHub Pages sert directement.
  trailingSlash: true,
  // L'optimisation d'images de Next.js demande un serveur : les images sont servies telles quelles.
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_LOCALE: locale },
  // En développement : autorise l'accès depuis le réseau local (ex : http://192.168.1.96:3000,
  // ou un téléphone sur le même Wi-Fi). Sans effet sur le site en ligne.
  allowedDevOrigins: ["192.168.1.*"],
  turbopack: {
    resolveAlias: { "@textes": locale === "en" ? "./TEXTES.en.txt" : "./TEXTES.txt" },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // TEXTES.txt est lu comme une simple chaîne de caractères (voir src/content/textes.ts).
      "*.txt": {
        loaders: ["raw-loader"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
