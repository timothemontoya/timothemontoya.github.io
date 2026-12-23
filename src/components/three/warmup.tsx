"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/**
 * Prépare une scène hors écran : compile ses shaders et dessine quelques images (ombres,
 * reflets du studio, envoi des modèles et textures à la carte graphique). Sans cela, tout
 * ce travail tombe sur la première image affichée et la page accroche à l'entrée de la scène.
 * Le Canvas doit être en frameloop « demand » (ou « always ») pendant ce temps.
 */
export function Warmup({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    if (!active) return;
    gl.compile(scene, camera);
    let n = 0;
    let id = 0;
    const tick = () => {
      invalidate();
      if (++n < 4) id = requestAnimationFrame(tick);
      else onDone?.();
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, gl, scene, camera, invalidate, onDone]);
  return null;
}
