import { SerwistProvider } from "@serwist/next/react";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site";
import { brandSocialImage } from "@/lib/brand";
import { getSiteOrigin } from "@/lib/site-origin";
import { PwaInstallProvider } from "@/components/pwa/install-provider";
import { Analytics } from "@/components/analytics";
import { NavigationReturnPosition } from "@/components/navigation-return-position";
import { StructuredData } from "@/components/structured-data";
import { CONTACT_EMAIL, PROJECT_REPOSITORY } from "@/lib/site-identity";
import { absoluteUrl, searchRobots, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  title: { default: "آموزش رایگان کارآفرینی | دانشی برای ساختن", template: "%s | دانشی برای ساختن" },
  description: SITE_DESCRIPTION,
  robots: searchRobots(),
  applicationName: "دوره جامع کارآفرینی",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.svg?v=hope-1", sizes: "any", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "دانشی برای ساختن", statusBarStyle: "default" },

  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: SITE_NAME,
    title: "آموزش رایگان کارآفرینی | دانشی برای ساختن",
    description: SITE_DESCRIPTION,
    images: [brandSocialImage],
  },
  twitter: { card: "summary_large_image", images: [brandSocialImage] },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfcfb" },
    { media: "(prefers-color-scheme: dark)", color: "#101f21" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" data-scroll-behavior="smooth" suppressHydrationWarning>
      {/* Anti-FOUC: set data-theme before first paint */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var t=localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}`,
        }}
      />
      <body className="font-sans">
        <StructuredData data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': absoluteUrl('/#website'),
          url: absoluteUrl('/'),
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          inLanguage: 'fa',
          isAccessibleForFree: true,
          publisher: { '@id': absoluteUrl('/#organization') },
        }} />
        <StructuredData data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': absoluteUrl('/#organization'),
          name: SITE_NAME,
          description: 'مجموعه‌ی آموزشی مستقل و رایگان کارآفرینی',
          url: absoluteUrl('/'),
          logo: absoluteUrl('/icons/icon-512.png'),
          email: CONTACT_EMAIL,
          sameAs: [PROJECT_REPOSITORY],
        }} />
        <SerwistProvider
          swUrl="/sw.js"
          disable={process.env.NODE_ENV === "development"}
          cacheOnNavigation={false}
          reloadOnOnline={false}
          options={{ type: "classic" }}
        >
          <PwaInstallProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:rounded focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
            >
              برو به محتوا
            </a>
            <SiteHeader />
            <main id="main-content">{children}</main>
            <NavigationReturnPosition />
            <SiteFooter />
            <Analytics />
          </PwaInstallProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
