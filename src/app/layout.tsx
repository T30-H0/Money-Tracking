import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { LanguageProvider } from "@/context/language-context";
import { getServerTranslator } from "@/i18n/server";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { PWA_BACKGROUND, STARTUP_IMAGES } from "@/lib/pwa/config";
import { APP_NAME } from "@/i18n/config";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const viewport: Viewport = {
  colorScheme: "light",
  interactiveWidget: "resizes-content",
  themeColor: PWA_BACKGROUND,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return {
    title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
    description: t("meta.app.description"),
    applicationName: APP_NAME,
    // Next emits mobile-web-app-capable; retain the Apple alias for older iOS.
    other: { "apple-mobile-web-app-capable": "yes" },
    icons: {
      icon: [{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" }],
      apple: [{ url: "/pwa/icon-180.png", sizes: "180x180", type: "image/png" }],
    },
    appleWebApp: {
      capable: true, title: APP_NAME, statusBarStyle: "default",
      startupImage: STARTUP_IMAGES.map(({ url, media }) => ({ url, media })),
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerTranslator();
  return (
    <html lang={locale} className={cn("min-h-screen bg-background font-sans [color-scheme:light]", geist.variable)}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <LanguageProvider initialLocale={locale}><PwaProvider>{children}</PwaProvider></LanguageProvider>
      </body>
    </html>
  );
}
