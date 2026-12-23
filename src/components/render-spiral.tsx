"use client";

import { useLenis } from "lenis/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Render } from "@/content/renders";
import { t } from "@/content/textes";
import { asset } from "@/lib/asset";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media";
import { useSiteReady } from "@/lib/site-ready";
import { HOLD, type Item, type Motion } from "@/lib/spiral";
import { useWarmup } from "@/lib/warmup";
import { hasWebGL } from "@/lib/webgl";
import { Scene } from "./scene";

const SpiralScene = dynamic(() => import("./three/spiral-scene"), { ssr: false });

/**
 * Carrousel en spirale : les rendus défilent en diagonale sur des écrans bombés, avec un effet
 * de cassette mal lue pendant le mouvement. Un clic fait entrer dans l'image : elle grandit
 * jusqu'à la place qu'elle occupe dans la visionneuse, qui prend alors le relais.
 */
export function RenderSpiral({
  renders,
  viewing,
  onOpen,
  children,
}: {
  renders: Render[];
  /** Rendu ouvert dans la visionneuse (null quand elle est fermée). */
  viewing: string | null;
  onOpen: (id: string) => void;
  children?: React.ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const motion = useRef<Motion>({ p: 0, target: 0, vel: 0, dragging: false, x: 0, moved: 0, away: true, speed: 0, hold: HOLD, zoomI: -1, zoomDir: 0, zoom: 0, shift: 0, room: 0 });
  const [front, setFront] = useState(0);
  const visible = useInView(stage);
  const still = useReducedMotion();
  // Les images du carrousel attendent l'ouverture du site : elles ne retardent pas l'accueil.
  const siteReady = useSiteReady();
  const warm = useWarmup(1800);
  const lenis = useLenis();

  // Couverture de chaque rendu : sa première image fixe (les vidéos restent dans la visionneuse).
  const items = useMemo<Item[]>(
    () =>
      renders.flatMap((r) => {
        const shot = r.shots.find((s) => s.kind === "image");
        return shot ? [{ id: r.id, title: r.title, note: r.note, views: r.shots.length, src: shot.src, ratio: shot.ratio }] : [];
      }),
    [renders],
  );
  const n = items.length;

  /** Amène le rendu i de face par le chemin le plus court. */
  const bring = (i: number) => {
    const m = motion.current;
    let d = (((i - m.target) % n) + n) % n;
    if (d > n / 2) d -= n;
    m.target += d;
    if (!hasWebGL()) setFront(i);
  };

  const step = (delta: number) => {
    const m = motion.current;
    if (m.zoom > 0) return;
    m.target = Math.round(m.target) + delta;
    m.speed = 0;
    m.hold = HOLD;
    // Sans 3D, aucune scène n'avance le carrousel : on change l'image directement.
    if (!hasWebGL()) setFront(((m.target % n) + n) % n);
  };

  const pick = (i: number) => {
    const m = motion.current;
    if (m.moved > 6 || m.zoom > 0 || m.zoomDir !== 0) return;
    bring(i);
    m.zoomI = i;
    m.zoomDir = 1;
    // Le carrousel vient remplir l'écran pendant que l'image grandit.
    if (stage.current) {
      if (lenis) lenis.scrollTo(stage.current, { duration: 0.6 });
      else stage.current.scrollIntoView();
    }
  };

  // Fermeture de la visionneuse : l'image retourne à sa place dans la spirale.
  // Si on a changé de rendu entre-temps, c'est celui-là qui ressort.
  useEffect(() => {
    const m = motion.current;
    if (m.zoom <= 0) return;
    if (viewing === null) {
      m.zoomDir = -1;
      return;
    }
    const i = items.findIndex((item) => item.id === viewing);
    if (i < 0 || i === m.zoomI) return;
    let d = (((i - m.target) % items.length) + items.length) % items.length;
    if (d > items.length / 2) d -= items.length;
    m.target += d;
    m.p = m.target;
    m.zoomI = i;
  }, [viewing, items]);

  // L'avance automatique ne démarre que lorsque le carrousel remplit au moins la moitié de l'écran :
  // on arrive toujours sur le premier rendu.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => (motion.current.away = !entry.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Glisser : écoute sur la fenêtre pour ne pas perdre le geste hors de la zone.
  useEffect(() => {
    const m = motion.current;
    const onMove = (e: PointerEvent) => {
      if (!m.dragging) return;
      const dx = e.clientX - m.x;
      m.x = e.clientX;
      m.moved += Math.abs(dx);
      m.target -= dx / 260;
    };
    const onUp = () => {
      if (!m.dragging) return;
      m.dragging = false;
      // Au relâchement, le rendu le plus proche vient se placer de face, et y reste un instant.
      if (m.moved > 6) m.target = Math.round(m.target);
      m.hold = HOLD;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // Mesure l'espace libre entre le titre (haut) et la légende (bas) pour y centrer les images.
  useEffect(() => {
    const el = stage.current;
    const box = chrome.current;
    if (!el || !box) return;
    const measure = () => {
      const [head, foot] = Array.from(box.children);
      if (!head || !foot) return;
      const top = el.getBoundingClientRect().top;
      const a = head.getBoundingClientRect().bottom;
      const b = foot.getBoundingClientRect().top;
      motion.current.shift = (a + b) / 2 - top - el.clientHeight / 2;
      motion.current.room = b - a;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    Array.from(box.children).forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, []);

  const getMotion = useCallback(() => motion.current, []);
  const onZoom = useCallback((e: number) => {
    if (chrome.current) chrome.current.style.opacity = String(1 - e);
  }, []);
  const current = items[front];

  return (
    <div
      ref={stage}
      className="relative h-svh min-h-[600px] cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      onPointerDown={(e) => {
        const m = motion.current;
        if (m.zoom > 0) return;
        m.dragging = true;
        m.x = e.clientX;
        m.moved = 0;
      }}
    >
      <Scene
        fallback={
          <button type="button" tabIndex={-1} aria-hidden onClick={() => onOpen(current.id)} className="absolute inset-x-gutter bottom-36 top-56 cursor-zoom-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(current.src)} alt="" draggable={false} className="mx-auto h-full w-full object-contain" />
          </button>
        }
      >
        <SpiralScene items={items} getMotion={getMotion} still={still} visible={visible} warm={warm} siteReady={siteReady} onZoom={onZoom} onFront={setFront} onEnter={onOpen} onPick={pick} />
      </Scene>

      <div ref={chrome} className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-[calc(2rem+env(safe-area-inset-bottom))] pt-24 md:pt-28">
        <div>{children}</div>
        <div className="mx-auto flex w-full max-w-content items-end justify-between gap-6 px-gutter">
          <div aria-live="polite">
            <p className="text-xl font-medium tracking-[-0.02em]">
              <span className="dots strip mr-4 text-base text-fg-3">
                {String(front + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}
              </span>
              {current.title}
            </p>
            <p className="label mt-3 leading-[1.9] text-fg-3">
              <span className="strip">{current.note}</span>
            </p>
          </div>
          <div className="pointer-events-auto flex shrink-0 items-center gap-3">
            <p className="label strip mr-3 hidden text-fg-3 md:block">{t("rendus.aide")}</p>
            <button type="button" onClick={() => step(-1)} className="room-arrow" aria-label={t("aria.rendu.precedent")}>
              ←
            </button>
            <button type="button" onClick={() => step(1)} className="room-arrow" aria-label={t("aria.rendu.suivant")}>
              →
            </button>
          </div>
        </div>
      </div>

      {/* Accès clavier et lecteurs d'écran : les images du carrousel sont dessinées dans un canvas. */}
      <ul className="sr-only">
        {items.map((item, i) => (
          <li key={item.id}>
            <button type="button" onFocus={() => bring(i)} onClick={() => onOpen(item.id)}>
              {t("aria.rendu.voir", { titre: item.title })}{item.views > 1 ? `, ${item.views} ${t("rendus.vues")}` : ""}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
