import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "دانش برای ساختن | دوره جامع کارآفرینی", template: "%s | دانش برای ساختن" },
  description: "یک مجموعه آموزشی مستقل و رایگان برای یادگیری کارآفرینی؛ از شناخت فرصت تا طراحی و اداره یک کسب‌وکار پایدار.",
  applicationName: "دوره جامع کارآفرینی",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", locale: "fa_IR", siteName: "دوره جامع کارآفرینی",
    title: "دانش برای ساختن", description: "دانش آزاد، یادگیری و امکان ساختن آینده‌ای بهتر.",
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f5f0" };
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="fa" dir="rtl"><body className="font-sans"><SiteHeader /><main>{children}</main><SiteFooter /></body></html>;
}
