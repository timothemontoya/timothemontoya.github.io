// État du carrousel en spirale, partagé entre la page (gestes) et sa scène 3D.

/** Après un geste, temps de pose sur le rendu recentré avant que la rotation reprenne (s). */
export const HOLD = 1.5;

export type Item = { id: string; title: string; note: string; views: number; src: string; ratio: number };

export type Motion = {
  p: number;
  target: number;
  vel: number;
  dragging: boolean;
  x: number;
  moved: number;
  /** Vrai tant que le carrousel n'occupe pas l'écran : il attend alors sur le premier rendu. */
  away: boolean;
  /** Vitesse actuelle de la rotation automatique, et temps de pose restant avant qu'elle reprenne. */
  speed: number;
  hold: number;
  /** Zoom dans une image : index, sens (1 entre, -1 ressort, 0 au repos) et avancement 0 → 1. */
  zoomI: number;
  zoomDir: number;
  zoom: number;
  /** Marge du bas de Safari, mesurée au premier zoom. */
  safe?: number;
  /** Décalage vertical (px) du centre de l'espace libre entre le titre et le bas, par rapport au centre. */
  shift: number;
  /** Hauteur (px) de cet espace libre : les images n'en débordent pas. */
  room: number;
};
