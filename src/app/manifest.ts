import type { MetadataRoute } from "next";
import { APP_NAME } from "@/i18n/config";
import { PWA_BACKGROUND } from "@/lib/pwa/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: APP_NAME, short_name: APP_NAME,
    description: "Track your income and expenses.",
    start_url: "/", scope: "/", display: "standalone",
    background_color: PWA_BACKGROUND, theme_color: PWA_BACKGROUND,
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
