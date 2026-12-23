"use client";

import { useEffect } from "react";
import { t } from "@/content/textes";
import { markSiteReady } from "@/lib/site-ready";

/** Dernier filet : si une page plante, le visiteur garde un message clair. */
export default function ErrorPage() {
  useEffect(() => markSiteReady(), []);
  return (
    <section className="mx-auto flex min-h-dvh max-w-content flex-col justify-center px-gutter py-36">
      <h1 className="display text-[clamp(2.5rem,8vw,7rem)]">{t("erreur.titre")}</h1>
      <p className="mt-6 text-lg text-fg-2">{t("erreur.texte")}</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-10 self-start rounded-md bg-fg px-6 py-3.5 text-sm font-medium text-ink-0">
        {t("erreur.recharger")}
      </button>
    </section>
  );
}
