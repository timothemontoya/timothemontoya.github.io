"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { asset } from "@/lib/asset";
import { useCoarsePointer, useReducedMotion } from "@/lib/use-media";
import { Scene } from "./scene";

const BackdropScene = dynamic(() => import("./three/backdrop-scene"), { ssr: false });

/**
 * Fond de tout le site : un papier crème taché de violet, réduit à quelques teintes et tramé
 * comme une impression. Fixe derrière le contenu, il dérive très lentement, et la souris y
 * laisse un fin trait d'encre qui s'évapore.
 */
export function Backdrop() {
  const still = useReducedMotion();
  const touch = useCoarsePointer();
  const home = usePathname() === "/";
  return (
    // Hauteur « grand écran » (100lvh) et non celle de la fenêtre. Sur téléphone, Safari ne
    // dessine les éléments fixes que jusqu'au-dessus de sa barre flottante : le décor déborde
    // en dessous (9rem) pour qu'on le voie aussi à travers la barre au lieu d'une bande unie.
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[calc(100lvh+env(safe-area-inset-bottom))] min-h-dvh pointer-coarse:h-[calc(100lvh+9rem)]">
      {/* Image fixe du même décor : visible en attendant la 3D, et seule si la 3D manque. */}
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${asset("/repli/fond.webp")})` }} />
      <Scene>
        <BackdropScene still={still} touch={touch} home={home} />
      </Scene>
    </div>
  );
}
