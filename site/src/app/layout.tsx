import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["SOFT", "opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} – ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: "Vind een pilatesstudio bij jou in de buurt. Alle pilates- en reformerstudio's van Nederland met openingstijden, contactgegevens, foto's en beoordelingen.",
  applicationName: SITE.name,
  openGraph: { type: "website", locale: "nl_NL", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-image-preview": "large" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#fdf6f7", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Whole site is static. This also makes unknown URLs return a real 404 instead of a streamed 200.
export const ensureStatic = "navigation";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Naar de inhoud
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <JsonLd
          data={[
            { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, inLanguage: "nl-NL" },
            { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: SITE.url, email: SITE.contactEmail },
          ]}
        />
      </body>
    </html>
  );
}
