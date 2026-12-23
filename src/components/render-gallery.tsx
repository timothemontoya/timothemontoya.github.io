"use client";

import Image from "next/image";
import { useLenis } from "lenis/react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { renders, spiral, type Render, type Shot } from "@/content/renders";
import { list, t } from "@/content/textes";
import { asset } from "@/lib/asset";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media";
import { cn } from "@/lib/utils";
import { RenderSpiral } from "./render-spiral";
import { SectionLabel } from "./section-label";

/** Toutes les vues à la suite, pour naviguer de l'une à l'autre en plein écran. */
const slides = renders.flatMap((r, ri) => r.shots.map((shot, si) => ({ render: r, shot, ri, si })));

function ShotMedia({
  shot,
  alt,
  sizes,
  priority,
  className,
  onReady,
}: {
  shot: Shot;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Appelé quand l'image (ou la première image de la vidéo) est affichable. */
  onReady?: () => void;
}) {
  return shot.kind === "image" ? (
    <Image src={asset(shot.src)} alt={alt} fill sizes={sizes} priority={priority} className={className} onLoad={onReady} onError={onReady} />
  ) : (
    <video
      src={asset(shot.src)}
      aria-label={alt}
      className={className}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      onLoadedData={onReady}
      onError={onReady}
    />
  );
}

/** Vignette de la frise : image légère ; une vidéo ne se charge et ne tourne que si elle est à l'écran. */
function Thumb({ shot, alt, className }: { shot: Shot; alt: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, "100px");
  const still = useReducedMotion();
  return (
    <span ref={ref} className="absolute inset-0">
      <Image src={asset(shot.thumb)} alt={alt} fill sizes="280px" className={className} />
      {shot.kind === "video" && visible && !still && (
        <video src={asset(shot.src)} aria-hidden className={cn("absolute inset-0", className)} autoPlay muted loop playsInline />
      )}
    </span>
  );
}

/** Visionneuse plein écran : flèches pour naviguer, Échap ou clic à côté pour fermer. */
function Lightbox({ at, instant, onClose, onMove }: { at: number; instant?: boolean; onClose: () => void; onMove: (delta: number) => void }) {
  const { render, shot, si } = slides[at];
  const close = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  // Vue déjà affichée : tant que ce n'est pas celle en cours, une petite barre indique le chargement.
  const [shownSrc, setShownSrc] = useState<string | null>(null);
  const loading = shownSrc !== shot.src;

  // Sur téléphone : balayer à gauche ou à droite pour changer d'image.
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) onMove(dx < 0 ? 1 : -1);
  };

  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onMove(1);
      if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onMove]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={render.title}
      className="screen fixed inset-0 z-[150] flex flex-col"
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      data-lenis-prevent
    >
      {/* Le fond arrive en fondu derrière l'image : quand on vient de la spirale, l'image du
          carrousel reste visible dessous jusqu'à ce que celle de la visionneuse la recouvre. */}
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-10 bg-ink-0/95 backdrop-blur-md"
        initial={instant ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      />
      <div className="flex h-[72px] shrink-0 items-center justify-between gap-6 px-gutter">
        <p className="label text-fg-3">
          {String(at + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
        </p>
        <button ref={close} type="button" onClick={onClose} className="label rounded-md border border-line px-3 py-2 text-fg-2 transition-colors hover:border-fg-3 hover:text-fg">
          {t("visionneuse.fermer")}
          <span className="hidden md:inline"> · {t("visionneuse.touche")}</span>
        </button>
      </div>

      <div
        className="relative flex-1"
        onClick={onClose}
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={onTouchEnd}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={shot.src}
            className="absolute inset-x-gutter inset-y-0"
            initial={instant ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0.7, 0.1, 1] }}
          >
            <ShotMedia
              shot={shot}
              alt={render.alt}
              sizes="100vw"
              className="h-full w-full object-contain"
              onReady={() => setShownSrc(shot.src)}
            />
          </motion.div>
        </AnimatePresence>
        {loading && (
          <div key={shot.src} role="status" className="load-hint pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 text-fg-2">
            <span className="load-track">
              <span className="load-indeterminate" />
            </span>
            <span className="label">{t("chargement")}</span>
          </div>
        )}
        <button
          type="button"
          aria-label={t("aria.image.precedente")}
          onClick={(e) => {
            e.stopPropagation();
            onMove(-1);
          }}
          className="room-arrow absolute left-gutter top-1/2 -translate-y-1/2 bg-ink-0/60 backdrop-blur-sm"
        >
          ←
        </button>
        <button
          type="button"
          aria-label={t("aria.image.suivante")}
          onClick={(e) => {
            e.stopPropagation();
            onMove(1);
          }}
          className="room-arrow absolute right-gutter top-1/2 -translate-y-1/2 bg-ink-0/60 backdrop-blur-sm"
        >
          →
        </button>
      </div>

      <div className="flex h-[76px] shrink-0 items-center justify-between gap-6 px-gutter mb-[env(safe-area-inset-bottom)]">
        <p className="text-xl font-medium tracking-[-0.02em]">
          {render.title}
          {render.shots.length > 1 && (
            <span className="ml-3 text-fg-3">
              {si + 1}/{render.shots.length}
            </span>
          )}
        </p>
        <p className="label text-fg-3">{render.note}</p>
      </div>
    </motion.div>
  );
}

const MONTHS = list("mois");

/** Rendus regroupés par année, du plus ancien au plus récent. */
const years = Object.entries(
  renders
    .map((r, ri) => ({ r, ri }))
    .sort((a, b) => a.r.date.localeCompare(b.r.date))
    .reduce<Record<string, { r: Render; ri: number }[]>>((acc, item) => {
      (acc[item.r.date.slice(0, 4)] ??= []).push(item);
      return acc;
    }, {}),
);

/**
 * Frise chronologique : les mêmes rendus, rangés par date, pour voir la progression.
 * Clic sur une vignette : ouverture dans la visionneuse.
 */
function Timeline({ onOpen }: { onOpen: (ri: number) => void }) {
  return (
    <section aria-labelledby="evolution-titre" className="mx-auto max-w-content px-gutter py-32 md:py-40">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="label text-fg-3">
            {years[0][0]} → {years[years.length - 1][0]}
          </p>
          <h2 id="evolution-titre" className="mt-4 text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.035em] riso">
            {t("evolution.titre")}
          </h2>
        </div>
        <p className="max-w-sm text-fg-2 text-pretty">
          {t("evolution.texte")}
        </p>
      </div>

      <ol className="relative mt-16 md:mt-24">
        {/* Le fil de la frise */}
        <span aria-hidden className="absolute bottom-0 left-[5px] top-2 w-px bg-gradient-to-b from-line via-fg-3 to-accent md:left-[calc(16.666%-1px)]" />
        {years.map(([year, items]) => (
          <li key={year} className="relative grid gap-6 pb-16 pl-8 last:pb-0 md:grid-cols-6 md:gap-10 md:pl-0">
            <span aria-hidden className="absolute left-0 top-2.5 size-[11px] rounded-full border border-fg-3 bg-ink-0 md:left-[calc(16.666%-6px)]" />
            <h3 className="text-[clamp(2rem,4vw,3.5rem)] font-medium leading-none tracking-[-0.04em] md:col-span-1 md:pr-8 md:text-right">{year}</h3>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:col-span-5 md:grid-cols-4 md:pl-10">
              {items.map(({ r, ri }) => {
                const cover = r.shots[0];
                const month = MONTHS[Number(r.date.slice(5, 7)) - 1];
                return (
                  <li key={r.title}>
                    <button type="button" onClick={() => onOpen(ri)} className="group block w-full cursor-zoom-in text-left" aria-label={t("aria.rendu.voir", { titre: r.title })}>
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-[8px] bg-ink-1">
                        <Thumb
                          shot={cover}
                          alt={r.alt}
                          className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out-cine group-hover:scale-[1.05]"
                        />
                      </span>
                      <span className="mt-3 block text-sm font-medium tracking-[-0.01em]">{r.title}</span>
                      <span className="label mt-1 block text-fg-3">
                        {r.approx ? `${t("evolution.avant")} ${month}` : month} {r.date.slice(0, 4)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Rendus du carrousel en spirale, dans l'ordre choisi dans renders.ts. */
const featured = spiral.map((id) => renders.find((r) => r.id === id)).filter((r): r is Render => Boolean(r));

/** Les rendus préférés en spirale, puis la frise de tous les rendus. Clic : on entre dans l'image. */
export function RenderGallery() {
  const [open, setOpen] = useState<number | null>(null);
  // Vrai quand la visionneuse s'ouvre à la fin du zoom de la spirale : elle apparaît alors sans fondu.
  const [fromSpiral, setFromSpiral] = useState(false);
  const lenis = useLenis();

  // La page ne défile pas derrière la visionneuse.
  useEffect(() => {
    if (open === null) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [open, lenis]);

  const onClose = useCallback(() => {
    setOpen(null);
    setFromSpiral(false);
  }, []);
  const onMove = useCallback((delta: number) => {
    setFromSpiral(false);
    setOpen((o) => (o === null ? o : (o + delta + slides.length) % slides.length));
  }, []);
  // La spirale montre la première image fixe de chaque rendu : c'est sur elle que la visionneuse s'ouvre.
  const openRender = useCallback((id: string) => {
    setFromSpiral(true);
    setOpen(slides.findIndex((s) => s.render.id === id && s.shot.kind === "image"));
  }, []);

  return (
    <>
      <section id="rendus" data-snap aria-labelledby="rendus-titre">
        <RenderSpiral renders={featured} viewing={open === null ? null : slides[open].render.id} onOpen={openRender}>
          <div className="mx-auto flex w-full max-w-content flex-wrap items-end justify-between gap-x-8 gap-y-4 px-gutter">
            <div>
              <SectionLabel n="02">{t("rendus.etiquette")}</SectionLabel>
              <h2 id="rendus-titre" className="mt-4 text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.035em] riso">
                {t("rendus.titre")}
              </h2>
              {/* Sur téléphone, rappel des deux gestes possibles, sous le titre (le bas reste léger). */}
              <p className="label mt-4 flex items-center gap-2 text-accent md:hidden">
                <i aria-hidden className="hud-blink size-1.5 rounded-full bg-accent" />
                {t("rendus.aide.mobile")}
              </p>
            </div>
            <p className="hidden max-w-sm text-fg-2 text-pretty md:block">{t("rendus.texte")}</p>
          </div>
        </RenderSpiral>
      </section>

      <Timeline onOpen={(ri) => setOpen(slides.findIndex((sl) => sl.ri === ri))} />

      <AnimatePresence>{open !== null && <Lightbox at={open} instant={fromSpiral} onClose={onClose} onMove={onMove} />}</AnimatePresence>
    </>
  );
}
