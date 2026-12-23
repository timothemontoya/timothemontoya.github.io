"use client";

import { useSyncExternalStore } from "react";

// La 3D peut manquer (navigateur bridé, machine virtuelle, carte graphique désactivée) ou tomber
// en panne en cours de route. Le site reste alors complet, avec des images fixes à la place.

let ok: boolean | undefined;
const listeners = new Set<() => void>();

export function hasWebGL(): boolean {
  if (ok === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      ok = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** À appeler quand une scène plante : tout le site passe aux images fixes. */
export function reportWebGLFailure() {
  if (ok === false) return;
  ok = false;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Résolue si la 3D tombe en panne (jamais sinon). */
export const whenWebGLFails = () =>
  new Promise<void>((resolve) => {
    if (!hasWebGL()) return resolve();
    const off = subscribe(() => {
      off();
      resolve();
    });
  });

/** « pending » côté serveur et au tout premier affichage, puis « yes » ou « no ». */
export const useWebGL = () => useSyncExternalStore<"pending" | "yes" | "no">(subscribe, () => (hasWebGL() ? "yes" : "no"), () => "pending");
