import { t } from "./textes";

// Library de rendus Blender. Titre et note de chaque rendu : TEXTES.txt ([rendu.<id>.titre], [rendu.<id>.note], [rendu.<id>.alt]).
// Un rendu peut avoir plusieurs vues (`shots`) : la première sert de couverture dans la galerie,
// les autres se parcourent en plein écran. Fichiers dans public/renders/ ou public/videos/.

export type Shot = {
  src: string;
  kind: "image" | "video";
  /** Vignette légère, pour la frise (créée par scripts/images.mjs). */
  thumb: string;
  /** Rapport largeur / hauteur, pour réserver la place avant chargement. */
  ratio: number;
};

export type Render = {
  id: string;
  title: string;
  note: string;
  /** Description de l'image, pour les lecteurs d'écran et Google. */
  alt: string;
  /** Mois de réalisation « AAAA-MM », d'après la date du fichier d'origine (.blend ou rendu). */
  date: string;
  /** Vrai quand seule une date de copie est connue : le rendu peut être plus ancien. */
  approx?: boolean;
  shots: Shot[];
};

const thumb = (src: string) => src.replace(/^.*\/([^/]+)\.\w+$/, "/renders/vignettes/$1.webp");
const img = (src: string, ratio: number): Shot => ({ src, kind: "image", ratio, thumb: thumb(src) });
const vid = (src: string, ratio: number): Shot => ({ src, kind: "video", ratio, thumb: thumb(src) });

type RenderData = Omit<Render, "title" | "note" | "alt">;

const withText = (r: RenderData): Render => ({ ...r, title: t(`rendu.${r.id}.titre`), note: t(`rendu.${r.id}.note`), alt: t(`rendu.${r.id}.alt`) });

/**
 * Rendus mis en avant dans le carrousel en spirale (leur `id`, dans l'ordre d'apparition).
 * Tous les rendus restent visibles dans la frise « Évolution ».
 */
export const spiral = ["unit218", "evaslayer", "nebuleuse", "seuil", "chambre", "chaudron", "egouts", "liminal", "comptoir", "gameboy"];

/** Format large du film (1920 × 804). */
const CINE = 1920 / 804;

export const renders: Render[] = ([
  {
    id: "unit218", date: "2026-12",
    shots: [
      img("/renders/unit218-buste.webp", CINE),
      img("/renders/unit218-yeux.webp", CINE),
      img("/renders/unit218-visage.webp", CINE),
      img("/renders/unit218-rangs.webp", CINE),
      img("/renders/unit218-armee.webp", CINE),
    ],
  },
  { id: "evaslayer", date: "2026-12", approx: true, shots: [img("/renders/eva-slayer.webp", 1080 / 1920)] },
  {
    id: "nebuleuse", date: "2026-09", approx: true,
    shots: [
      img("/renders/helmet-dark2.webp", 16 / 9),
      img("/renders/helmet-nebula.webp", 16 / 9),
      img("/renders/helmet-scan.webp", 16 / 9),
      img("/renders/helmet-dark1.webp", 16 / 9),
    ],
  },
  { id: "seuil", date: "2026-06", approx: true, shots: [img("/renders/donjon.webp", 1168 / 1652)] },
  { id: "chambre", date: "2026-09", approx: true, shots: [img("/renders/chambre-retro.webp", 1)] },
  { id: "chaudron", date: "2021-10", shots: [img("/renders/chaudron.webp", 1)] },
  { id: "egouts", date: "2021-09", shots: [img("/renders/egouts.webp", 1)] },
  {
    id: "liminal", date: "2026-09", approx: true,
    shots: [vid("/videos/liminal-corridor.webm", 540 / 640), img("/renders/liminal-champ.webp", 1000 / 1350)],
  },
  { id: "ecran", date: "2021-05", shots: [vid("/videos/ecran-cinema.webm", 16 / 9)] },
  { id: "particules", date: "2021-10", shots: [vid("/videos/particules.webm", 16 / 9)] },
  { id: "gameboy", date: "2023-01", shots: [img("/renders/gameboy.webp", 16 / 9)] },
  { id: "sanctuaire", date: "2023-01", shots: [img("/renders/maison.webp", 16 / 9)] },
  { id: "comptoir", date: "2026-09", approx: true, shots: [img("/renders/bar-nuit.webp", 1)] },
  { id: "prise", date: "2021-06", shots: [img("/renders/prise.webp", 16 / 9)] },
  { id: "pigeon", date: "2026-06", shots: [vid("/videos/cityrender-turntable.webm", 1)] },
  { id: "popcorn", date: "2021-08", shots: [img("/renders/popcorn.webp", 16 / 9)] },
] satisfies RenderData[]).map(withText);
