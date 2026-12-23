import type { Metadata } from "next";
import type { Film, Project } from "@/content/projects";
import { site } from "@/content/site";
import { locale, t } from "@/content/textes";

/** Adresse complète d'une page dans une langue. `path` commence et finit par « / ». */
export const pageUrl = (path: string, lang = locale) => `${site.url}${lang === "en" ? "/en" : ""}${path}`;
const fileUrl = (path: string) => `${site.url}${path}`;

/** Les deux langues d'une page : Google propose alors la bonne à chacun. */
export const languages = (path: string) => ({ fr: pageUrl(path, "fr"), en: pageUrl(path, "en"), "x-default": pageUrl(path, "fr") });

type Page = { path: string; title?: string; description: string; image?: string; imageAlt?: string };

/** Tout ce que Google et les réseaux lisent d'une page : titre, description, adresse officielle, langues, aperçu. */
export function pageMeta({ path, title, description, image = "/og/accueil.jpg", imageAlt = t("seo.image.alt") }: Page): Metadata {
  const shown = title ? `${title} · ${site.name}` : t("seo.titre");
  const images = [{ url: fileUrl(image), width: 1200, height: 630, alt: imageAlt }];
  return {
    title: { absolute: shown },
    description,
    alternates: { canonical: pageUrl(path), languages: languages(path) },
    openGraph: {
      type: "website",
      url: pageUrl(path),
      siteName: site.name,
      title: shown,
      description,
      images,
      locale: locale === "en" ? "en_GB" : "fr_FR",
      alternateLocale: locale === "en" ? "fr_FR" : "en_GB",
    },
    twitter: { card: "summary_large_image", title: shown, description, images },
  };
}

/** Fiche « personne » lue par Google (données structurées schema.org). */
export const personData = () => ({
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: pageUrl("/"),
  jobTitle: site.role,
  description: t("seo.description"),
  affiliation: { "@type": "CollegeOrUniversity", name: "INP-ENSEEIHT", address: site.city },
  sameAs: [site.links.github, site.links.linkedin, site.links.artstation].filter(Boolean),
});

/** Fiche « vidéo » d'un projet qui a un film. */
export const videoData = (p: Project, film: Film) => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: p.title,
  description: p.seo,
  thumbnailUrl: fileUrl(p.og),
  contentUrl: fileUrl(film.src),
  uploadDate: "2026-12-23T12:00:00+01:00",
  duration: "PT29S",
  creator: { "@type": "Person", name: site.name },
  ...(film.youtube ? { sameAs: film.youtube } : {}),
});
