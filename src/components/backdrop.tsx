"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useCoarsePointer, useReducedMotion } from "@/lib/use-media";

/** Nombre de points gardés en mémoire pour la traînée d'encre de la souris. */
const TRAIL = 28;

const vertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

// Le fond est dessiné en deux temps (voir Field) :
// 1. « fieldShader » calcule l'encre (bruit, flaques, traînée), à demi-résolution : c'est le
//    calcul lourd, et ces taches sont très douces, rien ne se perd.
// 2. « fragmentShader » relit cette encre, lissée, et pose la trame et le grain à pleine
//    résolution : le dessin reste net, identique à avant, pour bien moins de calcul.

/** `trail` : avec la traînée de la souris (absente sur écran tactile, où elle coûte sans servir). */
const fieldShader = (trail: boolean) => /* glsl */ `
  uniform vec2 uRes;
  // Taille d'un texel de l'encre en pixels CSS, et hauteur de l'encre en texels.
  uniform vec2 uScale;
  uniform float uLowH;
  uniform float uTime;
  uniform float uScroll;
  uniform float uFocus;
  // Flaque de la salle de projection : centre (pixels), rayon (pixels), force.
  uniform vec4 uPool;
  // Traînée de la souris : position (pixels) et force de chaque point, du plus récent au plus ancien.
  uniform vec3 uTrail[${TRAIL}];

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + 17.0;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Position en pixels CSS, origine en haut à gauche.
    vec2 p = vec2(gl_FragCoord.x, uLowH - gl_FragCoord.y) * uScale;
    vec2 uv = p / uRes.y;
    uv.y += uScroll;

    // Taches : un bruit fractal déformé par lui-même. Coulures : le même bruit étiré vers le bas.
    vec2 warp = vec2(fbm(uv * 1.1 + vec2(0.0, uTime * 0.012)), fbm(uv * 1.1 + vec2(5.2, 1.3 - uTime * 0.01)));
    float stain = fbm(uv * 1.35 + warp * 1.6);
    float drip = fbm(vec2(uv.x * 7.0 + warp.x * 2.0, uv.y * 0.5 - uTime * 0.015));
    float v = stain * 0.74 + drip * 0.34;

    // À l'accueil, une flaque se forme derrière le modèle 3D : il a l'air d'en sortir.
    vec2 pool = (p - vec2(uRes.x * 0.66, uRes.y * 0.47)) / uRes.y;
    v += uFocus * 0.06 * exp(-dot(pool, pool) * 5.0);
    // Et une tache très légère en haut à gauche, pour que ce coin ne reste pas vide.
    // Ses bords suivent le bruit, comme les autres taches.
    vec2 corner = (p - vec2(uRes.x * 0.16, uRes.y * 0.36)) / uRes.y + (warp - 0.5) * 0.35;
    v += uFocus * 0.12 * exp(-dot(corner, corner) * 9.0);

    // Salle de projection : l'encre se concentre derrière le modèle, jusqu'au magenta au centre,
    // pour qu'un modèle clair s'en détache. Les bords suivent le bruit, comme les autres taches.
    vec2 room = (p - uPool.xy) / uPool.z + (warp - 0.5) * 0.55;
    v += uPool.w * 0.42 * exp(-dot(room, room) * 1.7);

    // La souris remue l'encre : un trait fin qui fonce légèrement la tache puis s'évapore.
    // Le bruit le déforme à peine, pour qu'il reste fluide.
    ${
      trail
        ? `float ink = 0.0;
    for (int i = 0; i < ${TRAIL}; i++) {
      vec2 d = (p - uTrail[i].xy) / uRes.y + (warp - 0.5) * 0.03;
      ink += uTrail[i].z * exp(-dot(d, d) * 900.0);
    }
    v += smoothstep(0.5, 5.0, ink) * 0.24;`
        : ""
    }

    // Encre rangée sur deux canaux 8 bits (partie haute, partie basse) : assez précis pour
    // que les seuils de la trame ne fassent pas d'escaliers.
    float e = clamp(v * 0.5, 0.0, 0.99998);
    float hi = floor(e * 255.0) / 255.0;
    gl_FragColor = vec4(hi, fract(e * 255.0), 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec2 uRes;
  uniform float uDpr;
  uniform sampler2D uField;
  // Taille de l'encre en texels.
  uniform vec2 uLow;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  // Matrice de Bayer 4 × 4 : le seuil qui donne la trame du tramage.
  float bayer2(vec2 a) {
    a = floor(a);
    return fract(a.x / 2.0 + a.y * a.y * 0.75);
  }
  float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
  }

  float ink(vec2 c) {
    vec4 t = texture2D(uField, c);
    return (t.r + t.g / 255.0) * 2.0;
  }

  void main() {
    // Position en pixels, origine en haut à gauche.
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;

    // Encre lissée entre les quatre texels voisins (lissage fait ici : celui de la carte
    // graphique mélangerait les deux canaux).
    vec2 st = gl_FragCoord.xy / (uRes * uDpr) * uLow - 0.5;
    vec2 i = floor(st);
    vec2 f = fract(st);
    vec2 a = (i + 0.5) / uLow;
    vec2 dx = vec2(1.0 / uLow.x, 0.0);
    vec2 dy = vec2(0.0, 1.0 / uLow.y);
    float v = mix(mix(ink(a), ink(a + dx), f.x), mix(ink(a + dy), ink(a + dx + dy), f.x), f.y);
    v = smoothstep(0.50, 0.82, v);

    // Réduction à quelques teintes, tramée.
    float levels = 4.0;
    float vq = clamp(floor(v * levels + bayer4(p / 3.0)) / levels, 0.0, 1.0);

    vec3 col = vec3(0.957, 0.941, 0.906);
    col = mix(col, vec3(0.890, 0.835, 0.950), step(0.25, vq));
    col = mix(col, vec3(0.745, 0.560, 0.985), step(0.50, vq));
    col = mix(col, vec3(0.610, 0.240, 0.960), step(0.75, vq));
    col = mix(col, vec3(0.790, 0.130, 0.900), step(1.00, vq));

    // Grain fixe, pour le côté imprimé.
    col += (hash(floor(p)) - 0.5) * 0.035;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** L'encre est calculée sur une grille de LOW pixels CSS de côté (voir les shaders). */
const LOW = 2;

type Ink = ReturnType<typeof makeInk>;

/** Passe d'encre : sa propre scène, rendue dans une texture avant l'image affichée. */
function makeInk(trail: boolean) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uScale: { value: new THREE.Vector2(LOW, LOW) },
    uLowH: { value: 1 },
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uFocus: { value: 0 },
    uPool: { value: new THREE.Vector4(-9999, -9999, 1, 0) },
    uTrail: { value: Array.from({ length: TRAIL }, () => new THREE.Vector3(-9999, -9999, 0)) },
  };
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader: fieldShader(trail), uniforms, depthTest: false, depthWrite: false });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const dispose = () => {
    target.dispose();
    material.dispose();
    geometry.dispose();
  };
  return { target, uniforms, scene, camera: new THREE.OrthographicCamera(), dispose };
}

type Point = { x: number; y: number };

/**
 * Traînée : chaque point s'efface vite ; le pinceau rattrape la souris en douceur et pose
 * un point tous les quelques pixels (le plus ancien est recyclé), d'où un trait continu.
 */
function advanceTrail(trail: THREE.Vector3[], dt: number, at: Point | null, brush: { current: Point | null }, head: { current: number }) {
  const fade = Math.exp(-dt * 2.6);
  for (const point of trail) point.z *= fade;
  if (!at) return;
  const b = (brush.current ??= { ...at });
  const k = 1 - Math.exp(-dt * 14);
  b.x += (at.x - b.x) * k;
  b.y += (at.y - b.y) * k;
  const last = trail[head.current];
  const gap = Math.hypot(b.x - last.x, b.y - last.y);
  if (gap > 9) {
    head.current = (head.current + 1) % TRAIL;
    // Plus le geste est rapide, plus le trait est léger : il ne fait plus de grosses flaques.
    trail[head.current].set(b.x, b.y, Math.min(1, 0.55 + 6 / gap));
  }
}

function Field({ still, touch }: { still: boolean; touch: boolean }) {
  const trailOn = !still && !touch;
  const material = useRef<THREE.ShaderMaterial>(null);
  const ink = useRef<Ink | null>(null);
  useEffect(() => {
    const created = makeInk(trailOn);
    ink.current = created;
    return () => {
      ink.current = null;
      created.dispose();
    };
  }, [trailOn]);
  const uniforms = useMemo(
    () => ({
      uRes: { value: new THREE.Vector2(1, 1) },
      uDpr: { value: 1 },
      uField: { value: null as THREE.Texture | null },
      uLow: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  );

  // Dernière position connue de la souris, en pixels.
  const pointer = useRef<Point | null>(null);
  // Pinceau : il suit la souris avec un peu de retard, ce qui arrondit les mouvements brusques.
  const brush = useRef<Point | null>(null);
  const head = useRef(0);
  useEffect(() => {
    if (!trailOn) return;
    const onMove = (e: PointerEvent) => (pointer.current = { x: e.clientX, y: e.clientY });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [trailOn]);

  useFrame((state, delta) => {
    const shown = material.current?.uniforms;
    const k = ink.current;
    if (!shown || !k) return;
    const u = k.uniforms;
    const { width, height } = state.size;
    shown.uRes.value.set(width, height);
    shown.uDpr.value = state.viewport.dpr;
    shown.uField.value = k.target.texture;
    u.uRes.value.set(width, height);
    const lw = Math.max(1, Math.ceil(width / LOW));
    const lh = Math.max(1, Math.ceil(height / LOW));
    if (k.target.width !== lw || k.target.height !== lh) k.target.setSize(lw, lh);
    u.uScale.value.set(width / lw, height / lh);
    u.uLowH.value = lh;
    shown.uLow.value.set(lw, lh);
    // Le décor suit la page, un peu moins vite qu'elle : il a l'air posé derrière.
    u.uScroll.value = (window.scrollY / height) * 0.35;
    // La flaque derrière le modèle n'existe qu'en haut de la page d'accueil, sur grand écran.
    const home = window.location.pathname === "/" && width >= 768;
    u.uFocus.value = home ? Math.max(0, 1 - window.scrollY / (height * 0.9)) : 0;

    // Flaque de la salle : suit la salle à l'écran et se répand quand sa lampe s'allume.
    const dt = Math.min(0.05, delta);
    const pool = u.uPool.value;
    const room = document.querySelector<HTMLElement>("[data-ink-pool]");
    const r = room?.getBoundingClientRect();
    const onScreen = !!r && r.bottom > 0 && r.top < height;
    const target = onScreen && room!.dataset.inkPool === "on" ? 1 : 0;
    pool.w = still ? target : pool.w + (target - pool.w) * (1 - Math.exp(-dt * 1.4));
    if (r) {
      const radius = Math.min(r.height * 0.36, r.width * 0.4);
      pool.set(r.left + r.width / 2, r.top + r.height * 0.5, radius * (0.55 + 0.45 * pool.w), pool.w);
    }
    if (!still) u.uTime.value += dt;
    if (trailOn) advanceTrail(u.uTrail.value, dt, pointer.current, brush, head);

    // Passe d'encre, puis r3f dessine l'image affichée (trame et grain).
    state.gl.setRenderTarget(k.target);
    state.gl.render(k.scene, k.camera);
    state.gl.setRenderTarget(null);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

/**
 * Fond de tout le site : un papier crème taché de violet, réduit à quelques teintes et tramé
 * comme une impression. Fixe derrière le contenu, il dérive très lentement, et la souris y
 * laisse un fin trait d'encre qui s'évapore.
 */
export function Backdrop() {
  const still = useReducedMotion();
  const touch = useCoarsePointer();
  return (
    // Hauteur « grand écran » (100lvh) et non celle de la fenêtre. Sur téléphone, Safari ne
    // dessine les éléments fixes que jusqu'au-dessus de sa barre flottante : le décor déborde
    // en dessous (9rem) pour qu'on le voie aussi à travers la barre au lieu d'une bande unie.
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[calc(100lvh+env(safe-area-inset-bottom))] min-h-dvh pointer-coarse:h-[calc(100lvh+9rem)]">
      <Canvas dpr={[1, 1.5]} flat gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}>
        <Field still={still} touch={touch} />
      </Canvas>
    </div>
  );
}
