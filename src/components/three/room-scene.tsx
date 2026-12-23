"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { type RefObject, Suspense, useRef } from "react";
import * as THREE from "three";
import type { Model as ModelInfo } from "@/content/models";
import { t } from "@/content/textes";
import { fitDistance } from "@/lib/fit-distance";
import { type Poses, poseOf } from "@/lib/poses";
import { usePointer } from "@/lib/use-pointer";
import { Model } from "./model";
import { Studio } from "./studio";
import { Warmup } from "./warmup";

/** Vitesse de la rotation automatique, tant que le visiteur n'a pas touché au modèle. */
const IDLE_SPIN = 0.18;

function Exhibit({ model, leaving, still, poses }: { model: ModelInfo; leaving: boolean; still: boolean; poses: RefObject<Poses> }) {
  const ref = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const pose = poseOf(poses.current, model.slug);
    if (!still && !pose.touched) pose.yaw += delta * IDLE_SPIN;
    const target = leaving ? 0.001 : 1;
    easing.damp3(g.scale, [target, target, target], leaving ? 0.12 : 0.28, delta);
    easing.damp(g.position, "y", leaving ? -0.6 : 0, 0.25, delta);
    easing.damp(g.rotation, "x", pose.pitch, 0.18, delta);
    easing.damp(g.rotation, "y", pose.yaw, 0.18, delta);
  });

  // Deux groupes : l'orientation de présentation (fixe) sous la rotation du visiteur,
  // pour que « glisser vers la droite » tourne toujours le modèle autour de l'axe vertical.
  return (
    <group ref={ref} scale={0.001} position-y={-0.6}>
      <group rotation={model.rotation ?? [0, 0, 0]}>
        <Model url={model.file} studio={model.studio} finish={model.finish} />
      </group>
    </group>
  );
}

function CameraRig({ still }: { still: boolean }) {
  const pointer = usePointer();
  useFrame((state, delta) => {
    const p = still ? { x: 0, y: 0 } : pointer.current;
    const z = fitDistance(state.size.width / state.size.height);
    easing.damp3(state.camera.position, [p.x * 0.35, 0.35 + p.y * 0.2, z], 0.6, delta);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

type Props = { model: ModelInfo; leaving: boolean; still: boolean; visible: boolean; poses: RefObject<Poses>; onWarm: () => void };

/** Scène 3D de la salle de projection (chargée à part du reste de la page). */
export default function RoomScene({ model, leaving, still, visible, poses, onWarm }: Props) {
  return (
    <Canvas
      frameloop={visible ? "always" : "demand"}
      dpr={[1, 1.75]}
      shadows
      camera={{ position: [0, 0.35, 7], fov: 30 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
      aria-label={t("aria.salle.modele", { nom: model.name })}
    >
      <Studio keyColor={model.key} />
      <Suspense fallback={null}>
        <Exhibit key={model.slug} model={model} leaving={leaving} still={still} poses={poses} />
        <Warmup active onDone={onWarm} />
      </Suspense>
      <CameraRig still={still} />
    </Canvas>
  );
}
