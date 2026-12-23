"use client";

import { usePathname } from "next/navigation";
import { locale, t } from "@/content/textes";

const root = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * FR / EN : mène à la même page dans l'autre langue, au même endroit de la page.
 * Un vrai lien (et non next/link) : chaque langue est un site construit à part.
 */
export function LangSwitch() {
  const pathname = usePathname();
  const other = locale === "en" ? "fr" : "en";
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return (
    <a
      href={other === "en" ? `${root}/en${path}` : `${root}${path}`}
      hrefLang={other}
      lang={other}
      aria-label={t("langue.autre")}
      onClick={(e) => {
        if (window.location.hash) e.currentTarget.hash = window.location.hash;
      }}
      className="label group flex gap-1.5 text-fg-3"
    >
      {(["fr", "en"] as const).map((l, i) => (
        <span key={l} className="flex gap-1.5">
          {i > 0 && <span aria-hidden>/</span>}
          <span className={l === locale ? "text-fg" : "transition-colors duration-300 group-hover:text-accent"}>{l}</span>
        </span>
      ))}
    </a>
  );
}
