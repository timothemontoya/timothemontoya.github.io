import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Backdrop } from "@/components/backdrop";
import { Nav } from "@/components/nav";
import { Preloader } from "@/components/preloader";
import { SmoothScroll } from "@/components/smooth-scroll";
import { site } from "@/content/site";
import { locale, t } from "@/content/textes";
import "./globals.css";

// Polices livrées avec le site (src/fonts/, licence SIL Open Font) : rien n'est demandé à Google.
const geistSans = localFont({ src: "../fonts/Geist.woff2", variable: "--font-geist-sans", weight: "100 900" });
const geistMono = localFont({ src: "../fonts/GeistMono.woff2", variable: "--font-geist-mono", weight: "100 900" });
// Police à points pour les numéros et les très courts libellés (classe « dots »).
const doto = localFont({ src: "../fonts/Doto.woff2", variable: "--font-doto", weight: "100 900", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: t("seo.titre"),
  description: t("seo.description"),
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  verification: site.googleVerification ? { google: site.googleVerification } : undefined,
  // Nom sous l'icône quand le site est ajouté à l'écran d'accueil de l'iPhone
  // (l'icône elle-même : app/apple-icon.png).
  appleWebApp: { title: site.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f4f0e7",
  colorScheme: "light",
  // La page s'étend sous les barres de Safari (iPhone) : le décor tramé va jusqu'au bord de l'écran.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} ${doto.variable} antialiased`}>
      <body className="min-h-dvh">
        <Backdrop />
        <Preloader />
        {/* Sans JavaScript, les animations d'entrée ne doivent pas rester en attente du chargement. */}
        <noscript>
          <style>{".rise,.hud-in{animation-play-state:running!important}"}</style>
        </noscript>
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded focus:bg-fg focus:px-3 focus:py-2 focus:text-ink-0">
          {t("aria.contenu")}
        </a>
        <SmoothScroll>
          <Nav />
          <main id="contenu">{children}</main>
        </SmoothScroll>
      </body>
    </html>
  );
}
