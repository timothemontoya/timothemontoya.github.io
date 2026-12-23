"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { HOLD, type Item, type Motion } from "@/lib/spiral";
import { Warmup } from "./warmup";

/** Vitesse de la rotation continue du carrousel (rendus par seconde). */
const DRIFT = 0.28;
/** Durée du zoom d'entrée dans une image (s). */
const ZOOM = 0.9;
/** Marge de la géométrie autour de l'image : les lignes décalées par le glitch peuvent en déborder. */
const MARGIN = 1.3;

const vertexShader = /* glsl */ `
  uniform float uBend;
  uniform float uVel;
  varying vec2 vUv;

  void main() {
    vUv = vec2(position.x + 0.5, position.y + 0.5);
    vec3 p = position;
    // Écran bombé : le centre avance, les bords reculent.
    p.z -= uBend * (p.x * p.x + p.y * p.y);
    // Retard : le haut et le bas de l'image traînent derrière le mouvement.
    p.x += uVel * 0.55 * p.y * p.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uVel;
  uniform float uGlitch;
  uniform float uIdle;
  uniform float uSeed;
  uniform float uTime;
  uniform float uAlpha;
  varying vec2 vUv;

  float hash(float n) {
    return fract(sin(n) * 43758.5453);
  }

  void main() {
    // Au repos : un frémissement à peine visible, et de temps en temps un court décrochage.
    float burst = step(0.9, hash(floor(uTime * 2.5) + uSeed));
    float idle = uIdle * (0.035 + 0.22 * burst);
    // En mouvement, le glitch suit la vitesse du carrousel.
    float g = clamp(abs(uVel) + uGlitch + idle, 0.0, 1.0);
    vec2 uv = vUv;
    float t = floor(uTime * 22.0);
    float row = floor(uv.y * 110.0);
    // Quelques bandes horizontales se déchirent, comme une cassette mal lue.
    float band = step(0.62, hash(floor(uv.y * 9.0) + t * 1.7));
    uv.x += (hash(row + t * 7.1) - 0.5) * 0.22 * g * band;
    uv.x += (hash(row * 0.37 + t) - 0.5) * 0.014 * g;

    float split = 0.014 * g;
    vec3 c = vec3(
      texture2D(uMap, uv + vec2(split, 0.0)).r,
      texture2D(uMap, uv).g,
      texture2D(uMap, uv - vec2(split, 0.0)).b
    );
    c *= 1.0 - 0.22 * g * step(0.5, fract(uv.y * 150.0));

    float inside = step(0.0, uv.x) * step(uv.x, 1.0);
    gl_FragColor = vec4(c, uAlpha * inside);
    #include <colorspace_fragment>
  }
`;

const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Marge du bas réservée à la barre de Safari sur iPhone (env(safe-area-inset-bottom)), en pixels. */
function safeBottom() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;height:env(safe-area-inset-bottom)";
  document.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h;
}

function Planes({
  items,
  getMotion,
  still,
  onZoom,
  onFront,
  onEnter,
  onPick,
}: {
  items: Item[];
  /** État du mouvement, tenu par le parent (gestes) et avancé ici à chaque image. */
  getMotion: () => Motion;
  still: boolean;
  /** Avancement du zoom (0 → 1), pour estomper les textes posés sur le carrousel. */
  onZoom: (e: number) => void;
  onFront: (i: number) => void;
  onEnter: (id: string) => void;
  onPick: (i: number) => void;
}) {
  // useLoader et non useTexture de drei : ce dernier envoie toutes les images d'un coup.
  const textures = useLoader(THREE.TextureLoader, items.map((item) => asset(item.src)));
  // Envoie les images à la carte graphique dès leur arrivée plutôt qu'au premier passage à
  // l'écran. Une par une, chacune décodée en arrière-plan d'abord (decode()) : sinon le
  // navigateur la décode d'un bloc au moment de l'envoi, et la page accroche.
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    let stop = false;
    (async () => {
      for (const tex of textures) {
        const img = tex.image as HTMLImageElement | undefined;
        await img?.decode?.().catch(() => {});
        await new Promise((r) => requestAnimationFrame(r));
        if (stop) return;
        gl.initTexture(tex);
      }
    })();
    return () => {
      stop = true;
    };
  }, [textures, gl]);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const shown = useRef(-1);
  const n = items.length;

  const uniforms = useMemo(
    () =>
      textures.map((map) => ({
        uMap: { value: map },
        uBend: { value: 0 },
        uVel: { value: 0 },
        uGlitch: { value: 0 },
        uIdle: { value: 0 },
        uSeed: { value: 0 },
        uTime: { value: 0 },
        uAlpha: { value: 0 },
      })),
    [textures],
  );

  useFrame((state, delta) => {
    const m = getMotion();
    const dt = Math.min(0.05, delta);

    // Rotation continue, arrêtée pendant un geste ou un zoom. Après un geste, le rendu choisi
    // se recentre, reste HOLD secondes de face, puis la rotation repart en douceur.
    if (still || m.away || m.dragging || m.zoom > 0 || m.zoomDir !== 0) {
      m.speed = 0;
      m.hold = HOLD;
    } else if (m.hold > 0) {
      m.speed = 0;
      if (Math.abs(m.target - m.p) < 0.03) m.hold -= dt;
    } else {
      m.speed += (DRIFT - m.speed) * (1 - Math.exp(-dt * 1.2));
      m.target += m.speed * dt;
    }
    const before = m.p;
    m.p += (m.target - m.p) * (still ? 1 : 1 - Math.exp(-dt * (m.dragging ? 14 : 3.4)));
    const speed = dt > 0 ? (m.p - before) / dt : 0;
    m.vel += (speed - m.vel) * (1 - Math.exp(-dt * 9));

    if (m.zoomDir !== 0) {
      m.zoom = Math.min(1, Math.max(0, m.zoom + (m.zoomDir * dt) / (still ? 0.01 : ZOOM)));
      if (m.zoom >= 1 && m.zoomDir > 0) {
        m.zoomDir = 0;
        onEnter(items[m.zoomI].id);
      } else if (m.zoom <= 0) m.zoomDir = 0;
    }
    const e = m.zoom < 0.5 ? 4 * m.zoom ** 3 : 1 - (-2 * m.zoom + 2) ** 3 / 2;
    onZoom(e);

    const { width: vw, height: vh } = state.viewport;
    const rect = state.gl.domElement.getBoundingClientRect();
    const unit = vw / rect.width;
    // Le glitch suit les gestes, pas la rotation automatique (sinon il ne s'arrêterait jamais).
    const lag = still ? 0 : THREE.MathUtils.clamp((m.vel - m.speed) * 0.45, -1, 1);

    for (let i = 0; i < n; i++) {
      const mesh = meshes.current[i];
      if (!mesh) continue;
      const u = (mesh.material as THREE.ShaderMaterial).uniforms;
      const ratio = items[i].ratio;
      const zooming = i === m.zoomI && e > 0;
      // Rang le long de la spirale, ramené entre -n/2 et n/2 : elle boucle sans fin.
      let k = (((i - m.p) % n) + n) % n;
      if (k > n / 2) k -= n;

      let h = Math.min(vh * 0.62, m.room > 0 ? m.room * 0.94 * unit : vh, (vw * 0.9) / ratio);
      let w = h * ratio;
      let x = k * vw * 0.56;
      // Centré dans l'espace laissé libre par le titre et la légende, pas sur tout l'écran.
      let y = -k * vh * 0.7 - m.shift * unit;
      let z = -Math.abs(k) * 0.7;
      let ry = -k * 0.32;
      let rz = -k * 0.42;
      // Les voisins sont estompés : seul le rendu de face est en pleine lumière.
      let alpha = (1 - smooth((Math.abs(k) - 1.4) / 0.9)) * mix(1, 0.5, smooth(Math.abs(k)));
      let bend = 1.7;

      if (zooming) {
        // Entrée dans l'image : elle vient occuper exactement la place qu'elle aura dans la visionneuse.
        // Mêmes mesures que la visionneuse (render-gallery.tsx) : bandeau de 72px, pied de 76px,
        // largeur sans la barre de défilement, marge de Safari en bas. Sans cela l'image sauterait
        // de quelques pixels au relais.
        const gutter = Math.min(48, Math.max(16, window.innerWidth * 0.04));
        const page = document.documentElement.clientWidth;
        const top = 72;
        const bottom = window.innerHeight - 76 - (m.safe ??= safeBottom());
        const tw = Math.min(page - gutter * 2, (bottom - top) * ratio);
        w = mix(w, tw * unit, e);
        h = mix(h, (tw / ratio) * unit, e);
        x = mix(x, (page / 2 - rect.left - rect.width / 2) * unit, e);
        y = mix(y, -((top + bottom) / 2 - rect.top - rect.height / 2) * unit, e);
        z = mix(z, 0, e);
        ry = mix(ry, 0, e);
        rz = mix(rz, 0, e);
        bend = mix(bend, 0, e);
        alpha = mix(alpha, 1, e);
      } else alpha *= 1 - e;

      mesh.position.set(x, y, z);
      mesh.rotation.set(0, ry, rz);
      mesh.scale.set(w, h, 1);
      mesh.visible = alpha > 0.01;
      mesh.renderOrder = zooming ? 100 : 50 - Math.round(Math.abs(k) * 10);
      u.uBend.value = bend;
      u.uVel.value = zooming ? lag * (1 - e) : lag;
      u.uGlitch.value = zooming && !still ? Math.sin(Math.PI * Math.min(1, m.zoom * 1.4)) * 0.7 : 0;
      // Le frémissement s'éteint pendant l'entrée dans l'image : elle arrive nette dans la visionneuse.
      u.uIdle.value = still ? 0 : zooming ? 1 - e : 1;
      u.uSeed.value = i * 7.3;
      u.uAlpha.value = alpha;
      u.uTime.value = state.clock.elapsedTime;
    }

    const nearest = ((Math.round(m.p) % n) + n) % n;
    if (nearest !== shown.current) {
      shown.current = nearest;
      onFront(nearest);
    }
  });

  return (
    <>
      {items.map((item, i) => (
        <mesh
          key={item.id}
          ref={(node) => {
            meshes.current[i] = node;
          }}
          onClick={(ev) => {
            ev.stopPropagation();
            onPick(i);
          }}
        >
          <planeGeometry args={[MARGIN, 1, 28, 20]} />
          <shaderMaterial
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            uniforms={uniforms[i]}
            transparent
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

type Props = React.ComponentProps<typeof Planes> & { visible: boolean; warm: boolean; siteReady: boolean };

/** Scène 3D du carrousel (chargée à part du reste de la page). */
export default function SpiralScene({ visible, warm, siteReady, items, getMotion, still, onZoom, onFront, onEnter, onPick }: Props) {
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={visible ? "always" : warm ? "demand" : "never"}
      dpr={[1, 1.75]}
      flat
      camera={{ position: [0, 0, 9], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <Suspense fallback={null}>
        {siteReady && <Planes items={items} getMotion={getMotion} still={still} onZoom={onZoom} onFront={onFront} onEnter={onEnter} onPick={onPick} />}
        {siteReady && <Warmup active={warm && !visible} />}
      </Suspense>
    </Canvas>
  );
}
