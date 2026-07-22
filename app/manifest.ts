import type { MetadataRoute } from "next";

const appIcon = "/icons/stages/stage-01-morning-mist-192.webp";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "序日",
    short_name: "序日",
    description: "留一格時間，給自己。以安靜的節奏完成五章數獨旅程。",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf8f1",
    theme_color: "#fbf8f1",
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
