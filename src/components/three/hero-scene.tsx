"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { easing } from "maath";
import type { MotionValue } from "motion/react";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { heroSlug, models } from "@/content/models";
import { fitDistance } from "@/lib/fit-distance";
import { usePointer } from "@/lib/use-pointer";
import { Dust } from "./dust";
import { Model } from "./model";
import { Studio } from "./studio";

const hero = models.find((m) => m.slug === heroSlug) ?? models[0];

/**
 * Trajectoire du modèle selon l'avancement du scroll (0 → 1) :
 * position x, position y, rotation y. Interpolée entre les étapes.
 */
const path = [
  { at: 0, x: 0.9, y: 0.05, ry: -0.5, s: 1 },
  { at: 0.45, x: 1.45, y: -0.05, ry: 1.2, s: 0.9 },
  { at: 1, x: -1.35, y: 0.1, ry: 3.4, s: 0.95 },
];

function sample(t: number) {
  const i = Math.max(0, path.findIndex((p) => p.at >= t) - 1);
  const a = path[i];
  const b = path[Math.min(i + 1, path.length - 1)];
  const k = b.at === a.at ? 0 : THREE.MathUtils.smootherstep(t, a.at, b.at);
  const lerp = (u: number, v: number) => u + (v - u) * k;
  return { x: lerp(a.x, b.x), y: lerp(a.y, b.y), ry: lerp(a.ry, b.ry), s: lerp(a.s, b.s) };
}

function Flying({ progress, still }: { progress: MotionValue<number>; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const pointer = usePointer();
  const idle = useRef(0);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const p = sample(still ? 0 : progress.get());
    const m = still ? { x: 0, y: 0 } : pointer.current;
    if (!still) idle.current += delta;
    // Sur un écran étroit, le modèle reste centré et passe derrière le texte.
    const narrow = state.size.width < 768;
    // Sur téléphone, la caméra recule pour que le modèle tienne en largeur.
    state.camera.position.z = fitDistance(state.size.width / state.size.height, 30, 3.2);
    const x = narrow ? p.x * 0.25 : p.x;
    easing.damp3(g.position, [x + m.x * 0.15, p.y + Math.sin(idle.current * 0.8) * 0.06 + m.y * 0.1, 0], 0.35, delta);
    easing.dampE(g.rotation, [0.12 - m.y * 0.25, p.ry + m.x * 0.45, Math.sin(idle.current * 0.6) * 0.05], 0.4, delta);
    easing.damp3(g.scale, [p.s, p.s, p.s], 0.4, delta);
  });

  return (
    <group ref={ref} position={[0.9, 0.05, 0]}>
      <Model url={hero.file} studio finish={hero.finish} />
    </group>
  );
}

/** Scène 3D de l'accueil (chargée à part du reste de la page). */
export default function HeroScene({ progress, still, visible }: { progress: MotionValue<number>; still: boolean; visible: boolean }) {
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={visible ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.2, 7], fov: 30 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      aria-hidden
    >
      <Studio keyColor={hero.key} shadow={false} />
      <Dust progress={progress} still={still} />
      <Suspense fallback={null}>
        <Flying progress={progress} still={still} />
      </Suspense>
    </Canvas>
  );
}
