import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import "./globals.css";

const sans = Noto_Sans_TC({
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  fallback: ["PingFang TC", "Microsoft JhengHei", "sans-serif"],
});

const serif = Noto_Serif_TC({
  variable: "--font-serif",
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  fallback: ["Songti TC", "STSong", "serif"],
});

const origin = process.env.URL ?? "https://shu-sudoku-mickey8396.netlify.app";
const appIcon = "/icons/stages/stage-01-morning-mist-192.webp";
const title = "序日｜安靜地玩一題數獨";
const description =
  "一款為手機設計的低飽和數獨遊戲，提供五級難度、個人積分、成績紀錄與舒適的過關回饋。";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title,
  description,
  applicationName: "序日",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: appIcon, sizes: "192x192", type: "image/webp" }],
    shortcut: [{ url: appIcon, sizes: "192x192", type: "image/webp" }],
    apple: [{ url: appIcon, sizes: "192x192", type: "image/webp" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "序日",
  },
  keywords: ["數獨", "Sudoku", "益智遊戲", "專注", "手機遊戲"],
  openGraph: {
    title,
    description: "留一格時間，給自己。五級難度與低飽和大地色的手機數獨。",
    type: "website",
    locale: "zh_TW",
    url: origin,
    images: [{ url: `${origin}/og.png`, width: 1536, height: 1024, alt: "序日分享預覽" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [`${origin}/og.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#fbf8f1",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body className={`${sans.variable} ${serif.variable}`}>{children}</body>
    </html>
  );
}
