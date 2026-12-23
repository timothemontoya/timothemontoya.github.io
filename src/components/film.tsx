import type { Film as FilmType } from "@/content/projects";
import { t } from "@/content/textes";
import { asset } from "@/lib/asset";

/** Lecteur du film : rien n'est téléchargé avant l'appui sur lecture. */
export function Film({ film }: { film: FilmType }) {
  return (
    <div>
      <video
        src={asset(film.src)}
        poster={asset(film.poster)}
        controls
        playsInline
        preload="none"
        aria-label={t("film.lecture")}
        className="block w-full rounded-[10px] bg-black"
        style={{ aspectRatio: String(film.ratio) }}
      />
      {film.youtube && (
        <a href={film.youtube} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm text-fg transition-[gap] duration-500 hover:gap-4">
          {t("film.youtube")} <span aria-hidden>↗</span>
        </a>
      )}
    </div>
  );
}
