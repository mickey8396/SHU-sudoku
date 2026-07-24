import type { MetadataRoute } from "next";

const appIcon = "/icons/stages/stage-01-morning-mist-192.webp";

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
        src: appIcon,
        sizes: "192x192",
        type: "image/webp",
        purpose: "any",
      },
    ],
  };
}
