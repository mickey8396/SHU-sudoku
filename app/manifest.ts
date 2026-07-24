import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SITE 81 數獨",
    short_name: "SITE 81",
    description: "Designer for Designer。81 格，不接受差不多。",
    start_url: "/",
    display: "standalone",
    background_color: "#e9e6dc",
    theme_color: "#e9e6dc",
    lang: "zh-Hant",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/site81/site81-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/site81/site81-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
