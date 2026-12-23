import type { Metadata } from "next";
import { ProjectionRoom } from "@/components/projection-room";
import { t } from "@/content/textes";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ path: "/salle/", title: t("salle.titre"), description: t("salle.texte") });

export default function SallePage() {
  return (
    <>
      <h1 className="sr-only">{t("salle.titre")}</h1>
      <ProjectionRoom />
    </>
  );
}
