import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "دانشی برای ساختن | دوره جامع کارآفرینی", template: "%s | دانشی برای ساختن" },
  description: " مجموعه آموزشی مستقل و رایگان کارآفرینی؛ از شناخت فرصت تا طراحی و اداره یک کسب‌وکار پایدار.",
  applicationName: "دوره جامع کارآفرینی",

  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "دوره جامع کارآفرینی",
    title: "دانشی برای ساختن",
    description: "دانش آزاد، یادگیری و امکان ساختن آینده‌.",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#101c2b" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      {/* Anti-FOUC: set data-theme before first paint */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var t=localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}`,
        }}
      />
      <body className="font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:rounded focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          برو به محتوا
        </a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
