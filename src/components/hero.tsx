"use client";

import { type MotionValue, motion, useMotionValueEvent, useScroll } from "motion/react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { heroSlug, models } from "@/content/models";
import { site } from "@/content/site";
import { asset } from "@/lib/asset";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media";
import { LetterRise } from "./effects";
import { HeroHud } from "./hero-hud";
import { Scene } from "./scene";
import { t } from "@/content/textes";

const hero = models.find((m) => m.slug === heroSlug) ?? models[0];

const HeroScene = dynamic(() => import("./three/hero-scene"), { ssr: false });

const ease = [0.2, 0.7, 0.1, 1] as const;

/** Limites des trois temps de l'accueil (avancement du scroll) : le nom, puis la phrase 1, puis la phrase 2. */
const STAGES = [0.14, 0.58];
/** Durée de sortie d'un texte : le suivant attend qu'elle soit finie, ils ne se superposent jamais. */
const OUT = 0.25;

/**
 * Temps de l'accueil où l'on se trouve (0, 1 ou 2). Un seul texte est affiché à la fois,
 * en entier, avec un fondu en temps (et non au pixel près) : un geste rapide ne les fait
 * ni clignoter ni se chevaucher, et il n'y a pas de position précise à trouver pour les lire.
 */
function useStage(progress: MotionValue<number>) {
  const stageOf = (v: number) => STAGES.filter((s) => v >= s).length;
  const [stage, setStage] = useState(() => stageOf(progress.get()));
  useMotionValueEvent(progress, "change", (v) => setStage(stageOf(v)));
  return stage;
}

/** Bloc de texte affiché seulement pendant son temps. Il entre une fois le précédent sorti. */
function Beat({ on, className, children, rise = 24 }: { on: boolean; className?: string; children: React.ReactNode; rise?: number }) {
  return (
    <motion.div
      initial={false}
      animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: -rise }}
      transition={on ? { duration: 0.6, ease, delay: OUT } : { duration: OUT, ease: "easeIn" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const visible = useInView(section, "0px");
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const stage = useStage(scrollYProgress);
  const intro = stage === 0;

  return (
    <section ref={section} id="accueil" aria-label={t("aria.presentation")} className="relative h-[320vh]">
      <div className="sticky top-0 h-dvh overflow-hidden">
        <Scene
          fallback={
            <div aria-hidden className="absolute inset-0 flex items-center justify-center md:left-[46%] md:top-[17%] md:h-[60%] md:w-[40%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/repli/${hero.slug}.webp`)} alt="" className="max-h-full w-full object-contain" />
            </div>
          }
        >
          <HeroScene progress={scrollYProgress} still={still} visible={visible} />
        </Scene>

        <motion.div initial={false} animate={{ opacity: intro ? 1 : 0 }} transition={{ duration: 0.5 }} className="absolute inset-0">
          <HeroHud model={hero.name} year={hero.year} />
        </motion.div>

        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-content flex-col justify-end px-gutter pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-20">
          <Beat on={intro} rise={40}>
            <p className="hud-in label text-fg-2" style={{ animationDelay: "0.4s" }}>
              <span className="strip">
                {site.role} · {site.city}
              </span>
            </p>
            {/* Le nom monte lettre par lettre dès que l'écran de chargement se retire. */}
            <h1 className="display mt-5 text-[clamp(3.5rem,11vw,10rem)]" aria-label={site.name}>
              {site.name.split(" ").map((word, i) => (
                <span key={i} className="block">
                  <LetterRise text={word} delay={0.15 + i * 0.22} />
                </span>
              ))}
            </h1>
          </Beat>

          <Beat on={stage === 1} className="absolute inset-x-gutter bottom-[22vh] max-w-xl">
            <p className="label text-accent">{t("accueil.phrase1.etiquette")}</p>
            <p className="mt-4 text-[clamp(2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.035em]">
              {t("accueil.phrase1")}
            </p>
          </Beat>

          <Beat on={stage === 2} className="absolute bottom-[22vh] right-gutter max-w-xl text-right">
            <p className="label text-accent">{t("accueil.phrase2.etiquette")}</p>
            <p className="mt-4 text-[clamp(2rem,4.6vw,4rem)] font-medium leading-[0.98] tracking-[-0.035em]">
              {t("accueil.phrase2")}
            </p>
          </Beat>

          <motion.p
            initial={false}
            animate={{ opacity: intro ? 1 : 0 }}
            transition={{ duration: 0.4 }}
            className="dots absolute bottom-[calc(2rem+env(safe-area-inset-bottom))] right-gutter text-sm text-fg-2"
          >
            <span className="strip">{t("accueil.defiler")}</span>
          </motion.p>
        </div>
      </div>
    </section>
  );
}
