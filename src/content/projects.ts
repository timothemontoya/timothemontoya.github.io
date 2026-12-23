import { list, optional, t } from "./textes";

// Projets. Les textes sont dans TEXTES.txt ([projet.<slug>.…]) ; ici ne restent que
// les images, l'année et la structure. Pour ajouter un projet : copier une entrée,
// puis ajouter ses balises dans TEXTES.txt. La page /projets/<slug> est générée automatiquement.

export type Media =
  | { type: "image"; src: string; alt: string; ratio: number; fit?: "contain"; pixel?: boolean }
  | { type: "video"; src: string; alt: string; ratio: number }
  /** Scène 3D temps réel codée dans le site (voir components/media.tsx). */
  | { type: "scene"; scene: "anomalies" | "recul"; alt: string; ratio: number };

export type Film = {
  src: string;
  poster: string;
  ratio: number;
  /** Lien de la vidéo sur YouTube. Vide = pas de bouton. */
  youtube: string;
};

export type Project = {
  slug: string;
  /** Description courte pour Google et les partages de lien. */
  seo: string;
  /** Image des partages de lien (1200 × 630, dans public/og/). */
  og: string;
  /** Film affiché en tête de la page, à la place de la couverture. */
  film?: Film;
  title: string;
  kicker: string;
  year: string;
  status?: string;
  summary: string;
  role: string;
  stack: string[];
  cover: Media;
  /** Chiffres ou faits marquants, affichés en grand. */
  facts: { value: string; label: string }[];
  sections: { title: string; body: string; media?: Media; demo?: "2048" }[];
  /** Bloc « Télécharger » : `url` vide tant que le fichier n'est pas publié. */
  download?: { url: string; title: string; text: string };
};

/** Média sans sa description : elle est dans TEXTES.txt ([projet.<slug>.alt], [projet.<slug>.partieN.alt]). */
type WithoutAlt<M> = M extends Media ? Omit<M, "alt"> : never;
type MediaData = WithoutAlt<Media>;

type ProjectData = {
  slug: string;
  year: string;
  cover: MediaData;
  film?: Film;
  /** Nombre de chiffres clés ([projet.<slug>.chiffreN] dans TEXTES.txt). */
  facts: number;
  /** Une entrée par partie ([projet.<slug>.partieN.…]), avec son image éventuelle. */
  sections: { media?: MediaData; demo?: "2048" }[];
  /**
   * Lien de téléchargement du projet (installeur, zip…). Laisser "" tant que ce n'est pas prêt :
   * la page affiche alors « Bientôt disponible ». Textes : [projet.<slug>.telechargement.…].
   */
  download?: string;
};

function withText({ slug, year, cover, film, facts, sections, download }: ProjectData): Project {
  const k = (key: string) => `projet.${slug}.${key}`;
  return {
    slug,
    year,
    cover: { ...cover, alt: t(k("alt")) } as Media,
    film,
    seo: t(k("seo")),
    og: `/og/${slug}.jpg`,
    title: t(k("titre")),
    kicker: t(k("sous-titre")),
    status: optional(k("statut")),
    summary: t(k("resume")),
    role: t(k("role")),
    stack: list(k("technologies")),
    facts: Array.from({ length: facts }, (_, i) => ({ value: t(k(`chiffre${i + 1}`)), label: t(k(`chiffre${i + 1}.texte`)) })),
    sections: sections.map((s, i) => ({
      ...s,
      media: s.media && ({ ...s.media, alt: t(k(`partie${i + 1}.alt`)) } as Media),
      title: t(k(`partie${i + 1}.titre`)),
      body: t(k(`partie${i + 1}.texte`)),
    })),
    download: download === undefined ? undefined : { url: download, title: t(k("telechargement.titre")), text: t(k("telechargement.texte")) },
  };
}

export const projects: Project[] = (
  [
    {
      slug: "unit-218",
      year: "2026",
      cover: { type: "image", src: "/renders/unit218-visage.webp", ratio: 1920 / 804 },
      film: {
        src: "/projects/unit-218/unit-218.mp4",
        poster: "/renders/unit218-visage.webp",
        ratio: 1920 / 804,
        // Colle ici le lien YouTube une fois le film en ligne : le bouton « Voir sur YouTube » apparaît.
        youtube: "",
      },
      facts: 3,
      sections: [
        { media: { type: "image", src: "/projects/unit-218/masque.webp", ratio: 1525 / 864 } },
        { media: { type: "image", src: "/projects/unit-218/armee.webp", ratio: 3 / 2 } },
        { media: { type: "image", src: "/renders/unit218-buste.webp", ratio: 1920 / 804 } },
        { media: { type: "image", src: "/projects/unit-218/titre.webp", ratio: 1920 / 804 } },
      ],
    },
    {
      slug: "aimpex",
      year: "2026",
      cover: { type: "scene", scene: "recul", ratio: 16 / 9 },
      facts: 3,
      sections: [
        { media: { type: "image", src: "/projects/aimpex/menu.jpg", ratio: 16 / 9 } },
        { media: { type: "image", src: "/projects/aimpex/calibrage.jpg", ratio: 16 / 9 } },
        { media: { type: "image", src: "/projects/aimpex/recul-bilan.jpg", ratio: 16 / 9 } },
        { media: { type: "image", src: "/projects/aimpex/wall-bounce.jpg", ratio: 16 / 9 } },
      ],
      // Lien de l'installeur quand il sera prêt (ex : une « release » GitHub).
      download: "",
    },
    {
      slug: "maintenance-predictive",
      year: "2025",
      cover: { type: "scene", scene: "anomalies", ratio: 16 / 9 },
      facts: 3,
      sections: [
        { media: { type: "image", src: "/rnd/turbine.jpg", ratio: 674 / 384 } },
        { media: { type: "image", src: "/rnd/vibrations.jpg", ratio: 1964 / 714 } },
        { media: { type: "image", src: "/rnd/anomalies3d.jpg", ratio: 1224 / 1016 } },
      ],
    },
    {
      slug: "bullies",
      year: "2026",
      cover: { type: "image", src: "/projects/bullies/cour.png", ratio: 16 / 9, pixel: true },
      facts: 3,
      sections: [
        { media: { type: "image", src: "/projects/bullies/hall.png", ratio: 16 / 9, pixel: true } },
        { media: { type: "image", src: "/projects/bullies/debug.png", ratio: 16 / 9, pixel: true } },
        { media: { type: "image", src: "/projects/bullies/cm1.png", ratio: 16 / 9, pixel: true } },
        { media: { type: "image", src: "/projects/bullies/pnj.png", ratio: 1, pixel: true } },
      ],
    },
    {
      slug: "2048",
      year: "2022",
      cover: { type: "image", src: "/projects/2048/logo.png", ratio: 1, fit: "contain" },
      facts: 3,
      sections: [
        { media: { type: "image", src: "/projects/2048/terminal.jpg", ratio: 1120 / 460 } },
        {},
        { demo: "2048" },
      ],
    },
  ] satisfies ProjectData[]
).map(withText);

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
