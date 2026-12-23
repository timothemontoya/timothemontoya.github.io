"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { models } from "@/content/models";
import { asset } from "@/lib/asset";
import { fetchModel, useModelLoading } from "@/lib/models-loading";
import { type Poses, poseOf } from "@/lib/poses";
import { holdLoading } from "@/lib/warmup";
import { useWebGL } from "@/lib/webgl";
import { cn } from "@/lib/utils";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media";
import { useSiteReady } from "@/lib/site-ready";
import { Scene } from "./scene";
import { SectionLabel } from "./section-label";
import { t } from "@/content/textes";

/** Durée de la sortie d'un modèle avant l'entrée du suivant, en secondes. */
const SWAP = 0.45;
const RoomScene = dynamic(() => import("./three/room-scene"), { ssr: false });

type Props = {
  className?: string;
  /** Titre affiché en haut de la salle (absent sur la page /salle, plein écran). */
  heading?: { index?: string; kicker: string; title: string; text: string; id: string };
};

/**
 * Entrée dans la salle, comme un début de séance : la lampe s'allume et le titre se met au point
 * dès que la salle arrive à l'écran. Renvoie vrai une fois allumée.
 */
function useRoomIntro(ref: RefObject<HTMLElement | null>, still: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setOpen(true);
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return still || open;
}

export function ProjectionRoom({ className, heading }: Props) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const poses = useRef<Poses>(new Map());
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const visible = useInView(container);
  const still = useReducedMotion();
  const webgl = useWebGL();
  const lit = useRoomIntro(container, still);
  const current = models[shown];
  const info = models[index];

  const select = useCallback(
    (next: number) => {
      const i = (next + models.length) % models.length;
      if (i === index) return;
      setIndex(i);
      void fetchModel(models[i].file);
      setLeaving(true);
    },
    [index],
  );

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => {
      setShown(index);
      setLeaving(false);
    }, SWAP * 1000);
    return () => clearTimeout(t);
  }, [leaving, index]);

  // Garde le bouton actif centré dans la liste qui défile horizontalement
  // (sans scrollIntoView, qui ferait aussi défiler la page).
  useEffect(() => {
    const ul = list.current;
    const el = ul?.children[index] as HTMLElement | undefined;
    if (ul && el) ul.scrollTo({ left: el.offsetLeft - ul.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  // Précharge les modèles un par un quand la salle approche (à moins d'un écran et demi),
  // une fois le site ouvert : le premier arrive vite au lieu de partager le réseau avec tous
  // les autres, et le changement de modèle est ensuite instantané.
  const siteReady = useSiteReady();
  const near = useInView(container, "150% 0px");
  const preloading = useRef(false);
  useEffect(() => {
    if (!siteReady || !near || preloading.current) return;
    preloading.current = true;
    (async () => {
      for (const m of models) await fetchModel(m.file);
    })();
  }, [siteReady, near]);

  // Scène préparée pendant l'écran de chargement (voir warmup.tsx) : pas d'accroc à la première
  // entrée dans la salle. Au-delà de quelques secondes, l'écran de chargement n'attend plus.
  const release = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const free = holdLoading();
    release.current = free;
    const t = setTimeout(free, 5000);
    return () => {
      clearTimeout(t);
      free();
    };
  }, []);
  // Pas de 3D : rien à attendre.
  useEffect(() => {
    if (webgl === "no") release.current?.();
  }, [webgl]);
  const warmed = useCallback(() => release.current?.(), []);

  // Modèle choisi encore en route : petite barre de chargement, sans pourcentage (null quand il est prêt).
  const loading = useModelLoading(info.file);

  // Flèches du clavier quand la salle est à l'écran.
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=application]")) return;
      if (e.key === "ArrowRight") select(index + 1);
      if (e.key === "ArrowLeft") select(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, index, select]);

  // Rotation à la main. `touch-action: pan-y` laisse le défilement vertical au navigateur
  // sur mobile : seuls les glissements horizontaux font tourner le modèle.
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const pose = poseOf(poses.current, current.slug);
    pose.touched = true;
    pose.yaw += (e.clientX - d.x) * 0.009;
    pose.pitch = Math.min(0.8, Math.max(-0.8, pose.pitch + (e.clientY - d.y) * 0.006));
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const endDrag = () => (drag.current = null);

  return (
    <div
      ref={container}
      // Le fond du site (backdrop.tsx) concentre ses taches violettes derrière le modèle quand la lampe s'allume.
      data-ink-pool={lit ? "on" : "off"}
      className={cn("relative isolate flex h-svh min-h-[560px] flex-col overflow-hidden", className)}>
      {/* Halo de projecteur derrière le modèle */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 transition-[background] duration-1000"
        style={{
          background: `radial-gradient(ellipse 55% 45% at 50% 50%, color-mix(in oklab, ${info.key} 16%, transparent), transparent 70%), radial-gradient(ellipse 40% 12% at 50% 80%, rgb(255 255 255 / 0.05), transparent 70%)`,
        }}
      />

      <div
        className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <Scene
          fallback={
            <div className="grid h-full place-items-center pb-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/repli/${info.slug}.webp`)} alt={`${info.name}. ${info.caption}`} draggable={false} className="max-h-[50%] w-[min(90vw,44rem)] object-contain" />
            </div>
          }
        >
          <RoomScene model={current} leaving={leaving} still={still} visible={visible} poses={poses} onWarm={warmed} />
        </Scene>
      </div>

      {/* Titre de la salle */}
      <div className="pointer-events-none relative z-10 px-gutter pt-24 md:pt-28">
        {heading && (
          <div className="mx-auto flex max-w-content items-end justify-between gap-8">
            <div>
              <SectionLabel n={heading.index}>{heading.kicker}</SectionLabel>
              {/* Mise au point : le titre arrive flou, comme une image qu'on règle au projecteur. */}
              <h2
                id={heading.id}
                className={cn(
                  "riso mt-3 text-[clamp(2rem,4.5vw,4rem)] font-medium leading-[0.95] tracking-[-0.035em] transition-[filter,opacity,letter-spacing] delay-500 duration-[1500ms] ease-out-cine",
                  !lit && "tracking-[0.14em] opacity-0 blur-[14px]",
                )}
              >
                {heading.title}
              </h2>
            </div>
            <p className="hidden max-w-sm text-fg-2 text-pretty md:block">{heading.text}</p>
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* Cartouche, façon fiche de musée */}
      <div className="pointer-events-none relative z-10 px-gutter pb-6">
        <div className="mx-auto flex max-w-content items-end justify-between gap-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={info.slug}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
              className="max-w-md"
            >
              <p className="label text-fg-3">
                <span className="strip">
                  {String(index + 1).padStart(2, "0")} / {String(models.length).padStart(2, "0")} · {info.year}
                </span>
              </p>
              <h3 className="riso mt-2 text-[clamp(1.75rem,3.5vw,3rem)] font-medium leading-[0.95] tracking-[-0.035em]">{info.name}</h3>
              <p className="mt-2 text-sm text-fg-2 text-pretty md:text-base">
                <span className="strip">{info.caption}</span>
              </p>
            </motion.div>
          </AnimatePresence>
          <p className="label strip hidden shrink-0 text-fg-3 md:block">{webgl === "no" ? "← →" : t("salle.aide")}</p>
        </div>
      </div>

      {/* Chargement du modèle choisi (les plus lourds, comme le chaudron, prennent quelques secondes) */}
      {loading !== null && webgl === "yes" && (
        <div
          key={info.slug}
          role="status"
          className="load-hint pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-3 text-fg-2"
        >
          <span className="load-track">
            <span className="load-indeterminate" />
          </span>
          <span className="label">{t("chargement")}</span>
        </div>
      )}

      {/* Faisceau du projecteur, qui s'allume à l'ouverture */}
      <div aria-hidden className={cn("room-beam pointer-events-none absolute inset-0 -z-10 opacity-0", lit && "room-beam-on")} />

      {/* Sélecteur de modèles */}
      <nav aria-label={t("aria.salle.choisir")} className="relative z-20 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-8">
        <div className="mx-auto flex max-w-content items-center gap-3 px-gutter">
          <button type="button" onClick={() => select(index - 1)} className="room-arrow" aria-label={t("aria.salle.precedent")}>
            ←
          </button>
          <ul ref={list} className="no-scrollbar flex flex-1 gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)] px-6">
            {models.map((m, i) => (
              <li key={m.slug} className="shrink-0">
                <button
                  type="button"
                  onClick={() => select(i)}
                  aria-pressed={i === index}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition-colors duration-300",
                    i === index ? "border-fg/70 bg-fg text-ink-0" : "border-line text-fg-2 hover:border-fg-3 hover:text-fg",
                  )}
                >
                  {m.name}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => select(index + 1)} className="room-arrow" aria-label={t("aria.salle.suivant")}>
            →
          </button>
        </div>
      </nav>
    </div>
  );
}
