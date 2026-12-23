"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { asset } from "@/lib/asset";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media";
import { Scene } from "./scene";

const CloudScene = dynamic(() => import("./three/cloud-scene"), { ssr: false });

export function AnomalyCloud({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const still = useReducedMotion();
  return (
    <div ref={ref} className="screen absolute inset-0" role="img" aria-label={label}>
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 60% 60% at 50% 50%, rgb(139 124 246 / 0.16), transparent 70%), #08080a" }}
      />
      <Scene
        fallback={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset("/rnd/anomalies3d.jpg")} alt="" className="absolute inset-0 h-full w-full bg-white object-contain" />
        }
      >
        <CloudScene still={still} visible={visible} />
      </Scene>
      <div className="label pointer-events-none absolute bottom-5 left-5 flex gap-5 text-fg-2">
        <span className="flex items-center gap-2">
          <i className="size-2 rounded-full bg-[#d9dbe6]" /> Normal
        </span>
        <span className="flex items-center gap-2">
          <i className="size-2 rounded-full bg-accent" /> Anomalie
        </span>
      </div>
    </div>
  );
}
