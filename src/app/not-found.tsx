import Link from "next/link";
import { t } from "@/content/textes";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-dvh max-w-content flex-col justify-center px-gutter py-36">
      <p className="dots text-lg text-accent">404</p>
      <h1 className="display mt-5 text-[clamp(2.5rem,8vw,7rem)]">{t("introuvable.titre")}</h1>
      <p className="mt-6 text-lg text-fg-2">{t("introuvable.texte")}</p>
      <Link href="/" className="mt-10 self-start rounded-md bg-fg px-6 py-3.5 text-sm font-medium text-ink-0">
        {t("introuvable.retour")}
      </Link>
    </section>
  );
}
