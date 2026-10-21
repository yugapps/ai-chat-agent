import type { Metadata, Viewport } from "next";
import { Archivo, Bodoni_Moda, JetBrains_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppFab } from "@/components/whatsapp-fab";
import { site } from "@/lib/site";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-bodoni",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-jb",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Biblioteca de relojería`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  keywords: [
    "biblioteca de relojería",
    "catálogo de relojes",
    "guía de relojería",
    "historia del reloj",
    "tipos de movimiento",
    "distinguir un reloj falso",
    "Kala Bhairava",
  ],
  openGraph: {
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Kala Bhairava — Biblioteca de relojería" }],
    locale: "es_CO",
    url: site.url,
    siteName: site.name,
    title: `${site.name} — Biblioteca de relojería`,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#0e0b09",
  width: "device-width",
  initialScale: 1,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  legalName: site.legalName,
  url: site.url,
  inLanguage: "es-CO",
  description: site.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={`${bodoni.variable} ${archivo.variable} ${mono.variable}`}>
      <body className="relative min-h-screen antialiased">
        <div className="relative z-10 flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
        <WhatsAppFab />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </body>
    </html>
  );
}
