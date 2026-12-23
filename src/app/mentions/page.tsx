import type { Metadata } from "next";
import { ContactSection } from "@/components/contact-section";
import { numbered, t } from "@/content/textes";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ path: "/mentions/", title: t("mentions.titre"), description: t("mentions.description") });

export default function MentionsPage() {
  return (
    <>
      <article className="mx-auto max-w-content px-gutter pb-32 pt-36 md:pt-48">
        <h1 className="display text-[clamp(2.5rem,7vw,6rem)]">{t("mentions.titre")}</h1>
        <div className="mt-20 flex flex-col gap-14">
          {numbered("mentions.partie", "titre").map((i) => (
            <section key={i} className="grid gap-4 border-t border-line pt-6 md:grid-cols-12 md:gap-10">
              <h2 className="riso text-xl font-medium tracking-[-0.02em] md:col-span-4">{t(`mentions.partie${i}.titre`)}</h2>
              <div className="riso flex max-w-2xl flex-col gap-4 text-fg-2 text-pretty md:col-span-8">
                {t(`mentions.partie${i}.texte`)
                  .split("\n\n")
                  .map((p) => (
                    <p key={p}>{p}</p>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </article>
      <ContactSection />
    </>
  );
}
