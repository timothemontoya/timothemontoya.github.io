"use client";

import { useSyncExternalStore } from "react";
import { asset } from "@/lib/asset";
import { hasWebGL } from "@/lib/webgl";

// ─── Suivi du chargement des modèles ─────────────────────────────────────────
// `progress` : part téléchargée du fichier (0 → 1). `ready` : modèle affiché au moins une fois.
// Sert à l'écran de chargement et à la petite barre de la salle de projection.
// Ce fichier ne dépend pas de three.js : la 3D est chargée à part (three/fetch.ts).

const progress = new Map<string, number>();
const ready = new Set<string>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
export const subscribeModels = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Télécharge un modèle (une seule fois) et suit sa progression. Résolue quand le fichier est arrivé. */
export function fetchModel(url: string): Promise<void> {
  if (!hasWebGL()) return Promise.resolve();
  const full = asset(url);
  const known = pending.get(full);
  if (known) return known;
  if (!progress.has(full)) progress.set(full, 0);
  const done = import("@/components/three/fetch")
    .then(({ download }) =>
      download(full, (p) => {
        progress.set(full, Math.min(0.99, p));
        notify();
      }),
    )
    .catch(() => {})
    .then(() => {
      progress.set(full, 1);
      notify();
    });
  pending.set(full, done);
  return done;
}

/** Le modèle est monté dans une scène. */
export function markModelReady(url: string) {
  const full = asset(url);
  if (ready.has(full)) return;
  ready.add(full);
  progress.set(full, 1);
  notify();
}

/** Résolue quand le modèle a été affiché (téléchargé, lu et monté dans la scène). */
export function whenModelReady(url: string): Promise<void> {
  const full = asset(url);
  if (ready.has(full)) return Promise.resolve();
  return new Promise((resolve) => {
    const off = subscribeModels(() => {
      if (!ready.has(full)) return;
      off();
      resolve();
    });
  });
}

/** État de chargement d'un modèle : `null` s'il est prêt, sinon la part téléchargée (ou -1 si inconnue). */
export function useModelLoading(url: string): number | null {
  const full = asset(url);
  return useSyncExternalStore(
    subscribeModels,
    () => (ready.has(full) ? null : (progress.get(full) ?? -1)),
    () => -1,
  );
}

/** Part téléchargée d'un modèle (0 → 1), ou -1 tant qu'on ne la connaît pas. */
export const modelProgress = (url: string) => {
  const full = asset(url);
  return ready.has(full) ? 1 : (progress.get(full) ?? -1);
};
