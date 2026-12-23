import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { languages, pageUrl } from "@/lib/seo";

export const dynamic = "force-static";

/** Plan du site pour Google : chaque page, dans ses deux langues. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", ...projects.map((p) => `/projets/${p.slug}/`), "/salle/", "/mentions/"];
  return paths.flatMap((path) => (["fr", "en"] as const).map((lang) => ({ url: pageUrl(path, lang), alternates: { languages: languages(path) } })));
}
