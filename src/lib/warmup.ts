"use client";

import { useEffect, useState } from "react";
import { useSiteReady } from "@/lib/site-ready";

// ─── Préparation des scènes pendant l'écran de chargement ───────────────────
// Une scène qui doit être prête à l'ouverture du site le signale avec holdLoading() ;
// l'écran de chargement attend whenWarm() avant de se retirer.

let pending = 0;
const waiters = new Set<() => void>();

/** Retient l'écran de chargement. Renvoie la fonction qui le libère (sans effet au deuxième appel). */
export function holdLoading(): () => void {
  pending++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--pending > 0) return;
    waiters.forEach((w) => w());
    waiters.clear();
  };
}

/** Résolue quand plus aucune scène ne retient l'écran de chargement. */
export function whenWarm(): Promise<void> {
  return pending === 0 ? Promise.resolve() : new Promise((r) => waiters.add(r));
}

/**
 * Vrai un peu après l'ouverture du site, quand le navigateur souffle : moment choisi pour
 * préparer les scènes dont le contenu n'arrive qu'après le chargement (le carrousel).
 */
export function useWarmup(delay = 1200) {
  const siteReady = useSiteReady();
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (!siteReady) return;
    const t = setTimeout(() => {
      // Safari n'a pas requestIdleCallback : simple délai dans ce cas.
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => setWarm(true), { timeout: 1500 });
      else setWarm(true);
    }, delay);
    return () => clearTimeout(t);
  }, [siteReady, delay]);
  return warm;
}
