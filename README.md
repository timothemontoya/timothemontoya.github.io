# Portfolio — Timothé Montoya

Site personnel : modèles 3D en temps réel, rendus Blender et projets.
Next.js (export statique), React Three Fiber, Tailwind, Lenis.

## Développer

```bash
npm install
npm run dev        # version française : http://localhost:3000
npm run dev:en     # version anglaise : http://localhost:3001/en/
npm run build      # les deux langues, dans out/
```

## Modifier les textes

**Tous les textes du site sont dans [`TEXTES.txt`](TEXTES.txt)**, rangés sous des balises
`[comme.ceci]`. On change le texte sous une balise, on enregistre : avec `npm run dev` la page
se met à jour toute seule. Les règles sont rappelées en haut du fichier.

**La version anglaise est dans [`TEXTES.en.txt`](TEXTES.en.txt)**, avec les mêmes balises. Si une
balise manque dans l'un des deux fichiers, `npm run build` s'arrête et dit laquelle.

## Modifier le reste du contenu

La structure (images, fichiers 3D, dates, couleurs) est dans `src/content/` :

- `site.ts` : liens de contact
- `models.ts` : modèles de la salle de projection
- `renders.ts` : rendus de la galerie et de la frise
- `projects.ts` : projets et leurs images (une page est générée par projet). Le lien YouTube
  de UNIT - 218 se colle dans `film.youtube`.

Après avoir ajouté un rendu dans `public/renders/`, lancer `npm run images` : il le convertit en
`.webp` et crée sa vignette. Un nouveau projet demande aussi un aperçu `public/og/<slug>.jpg`
(1200 × 630), et un nouveau modèle 3D une image de secours `public/repli/<slug>.webp`.

Les fichiers (images, vidéos, `.glb`) vont dans `public/`.
Pour ajouter un modèle Blender : `./scripts/export-model.sh chemin/vers/modele.blend`.

Ne pas mettre de fichiers `.blend` dans ce dossier : les sources restent dans `../eportfolio-sources/`.

## Mettre en ligne

Chaque `git push` sur `main` construit et publie le site sur GitHub Pages
(`.github/workflows/deploy.yml`). Le design est décrit dans `DESIGN.md`.

## Droits

© Timothé Montoya, tous droits réservés : voir [`LICENSE`](LICENSE).
