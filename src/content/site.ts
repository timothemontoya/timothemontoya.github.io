import { t } from "./textes";

// Informations générales du site. Les textes sont dans TEXTES.txt (section « Informations générales »).
export const site = {
  /** Adresse publique, sans barre à la fin (liens canoniques, plan du site, aperçus). */
  url: "https://timothemontoya.github.io",
  /** Code donné par Google Search Console (balise HTML, valeur de « content »). Vide = rien. */
  googleVerification: "dcIIjqIkF1kwfmjDjK7L45clunvOY8iONt4Q8SJzpRg",
  name: t("site.nom"),
  role: t("site.metier"),
  city: t("site.ville"),
  pitch: t("site.presentation"),
  links: {
    email: "timothemontoya@gmail.com",
    github: "https://github.com/timothemontoya",
    linkedin: "https://www.linkedin.com/in/timoth%C3%A9-montoya-0761b5387",
    artstation: "", // optionnel
    // Page de dons (Ko-fi, PayPal.me, GitHub Sponsors…). Vide = aucun bouton de don affiché.
    don: "",
  },
};
