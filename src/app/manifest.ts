import type { MetadataRoute } from "next";

// The manifest is constant and must be emitted during `next build` for static PWA export.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NeuroDesk — Aurora Studio",
    short_name: "NeuroDesk",
    id: "/",
    description: "A mobile-first personal AI workspace.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    categories: ["productivity", "utilities"],
    background_color: "#090d18",
    theme_color: "#090d18",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
